#!/bin/bash

# Integration Commands for Nginx

set -e

echo "🔧 Integrating Ticketing Service with Nginx..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() { echo -e "${BLUE}[INFO]${NC} $1"; }
print_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Check if running as root/sudo
if [ "$EUID" -ne 0 ]; then
    print_error "Please run with sudo: sudo ./nginx-integration-commands.sh"
    exit 1
fi

print_status "Step 1: Backup existing Nginx configuration..."
mkdir -p /tmp/nginx-backup-$(date +%Y%m%d-%H%M%S)
cp -r /etc/nginx/ /tmp/nginx-backup-$(date +%Y%m%d-%H%M%S)/
print_success "Backup created in /tmp/nginx-backup-*"

print_status "Step 2: Add rate limiting zones to nginx.conf..."
# Check if rate limiting zones exist
if ! grep -q "zone=ticketing_api" /etc/nginx/nginx.conf; then
    # Add rate limiting zones after the http { line
    sed -i '/^http {/a\\n    # Rate limiting zones for ticketing service\n    limit_req_zone $binary_remote_addr zone=ticketing_api:10m rate=10r/s;\n    limit_req_zone $binary_remote_addr zone=ticketing_rfid:10m rate=100r/s;' /etc/nginx/nginx.conf
    print_success "Rate limiting zones added to nginx.conf"
else
    print_warning "Rate limiting zones already exist"
fi

print_status "Step 3: Copy sonnetix configuration..."
cp /home/teamuser/project/Ticketing/sonnetix.izcy.tech.conf /etc/nginx/sites-available/
print_success "Configuration copied to sites-available"

print_status "Step 4: Enable the site..."
ln -sf /etc/nginx/sites-available/sonnetix.izcy.tech.conf /etc/nginx/sites-enabled/
print_success "Site enabled"

print_status "Step 5: Generate SSL certificate for sonnetix.izcy.tech..."
if [ ! -f "/etc/letsencrypt/live/sonnetix.izcy.tech/fullchain.pem" ]; then
    print_warning "SSL certificate not found. You need to generate it:"
    echo ""
    echo "Run this command:"
    echo "sudo certbot --nginx -d sonnetix.izcy.tech"
    echo ""
    print_warning "For now, using temporary self-signed certificate..."

    # Create temporary SSL directory
    mkdir -p /etc/nginx/ssl/

    # Generate temporary self-signed certificate
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout /etc/nginx/ssl/sonnetix.izcy.tech.key \
        -out /etc/nginx/ssl/sonnetix.izcy.tech.crt \
        -subj "/C=IN/ST=State/L=City/O=SonneTix/CN=sonnetix.izcy.tech"

    # Update config to use temporary certificate
    sed -i 's|/etc/letsencrypt/live/sonnetix.izcy.tech/fullchain.pem|/etc/nginx/ssl/sonnetix.izcy.tech.crt|g' /etc/nginx/sites-available/sonnetix.izcy.tech.conf
    sed -i 's|/etc/letsencrypt/live/sonnetix.izcy.tech/privkey.pem|/etc/nginx/ssl/sonnetix.izcy.tech.key|g' /etc/nginx/sites-available/sonnetix.izcy.tech.conf
    sed -i 's|include /etc/letsencrypt/options-ssl-nginx.conf;|# include /etc/letsencrypt/options-ssl-nginx.conf;|g' /etc/nginx/sites-available/sonnetix.izcy.tech.conf
    sed -i 's|ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;|# ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;|g' /etc/nginx/sites-available/sonnetix.izcy.tech.conf

    print_success "Temporary self-signed certificate created"
fi

print_status "Step 6: Testing Nginx configuration..."
if nginx -t; then
    print_success "Nginx configuration is valid"
else
    print_error "Nginx configuration test failed"
    exit 1
fi

print_status "Step 7: Reloading Nginx..."
systemctl reload nginx
print_success "Nginx reloaded"

print_status "Step 8: Testing ticketing service integration..."
sleep 2

# Test local service first
if curl -f http://localhost:3003/api/v1/health &>/dev/null; then
    print_success "Local ticketing service is responding"
else
    print_error "Local ticketing service is not responding on port 3003"
    echo "Make sure to run: sudo docker compose -f docker-compose.simple.yml up -d"
    exit 1
fi

# Test through Nginx
print_status "Testing through Nginx..."
if curl -k -f https://sonnetix.izcy.tech/ticketing/api/v1/health &>/dev/null; then
    print_success "Integration successful! Ticketing service accessible through Nginx"
else
    print_warning "Integration may need DNS propagation or additional configuration"
fi

echo ""
echo "🎉 ============================================================================"
echo "🎉 NGINX INTEGRATION COMPLETED!"
echo "🎉 ============================================================================"
echo ""
print_success "Service URLs:"
echo "  - Health Check: https://sonnetix.izcy.tech/ticketing/api/v1/health"
echo "  - API Docs: https://sonnetix.izcy.tech/ticketing/api/v1/docs"
echo "  - Service Status: https://sonnetix.izcy.tech/ticketing/api/v1/status"
echo ""
print_warning "Next Steps:"
echo "1. Generate proper SSL certificate: sudo certbot --nginx -d sonnetix.izcy.tech"
echo "2. Update DNS if needed to point sonnetix.izcy.tech to this server"
echo "3. Test RFID endpoints: https://sonnetix.izcy.tech/ticketing/api/v1/validations/rfid/"
echo ""
print_status "Configuration files:"
echo "  - Main config: /etc/nginx/sites-available/sonnetix.izcy.tech.conf"
echo "  - Backup: /tmp/nginx-backup-*"
echo ""