#!/bin/bash

# ============================================================================
# DEPLOYMENT SCRIPT FOR TICKETING SERVICE
# ============================================================================

set -e  # Exit on any error

echo "🎫 Starting SonneTix Ticketing Service Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is available
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed or not available"
    exit 1
fi

# Check if we can access Docker
if ! docker ps &> /dev/null; then
    print_error "Cannot access Docker. You may need to run with sudo or add user to docker group"
    print_warning "Try: sudo ./deploy.sh"
    exit 1
fi

print_status "Checking current directory..."
if [ ! -f "docker-compose.simple.yml" ]; then
    print_error "Please run this script from the Ticketing directory"
    exit 1
fi

print_status "Stopping any existing containers..."
docker compose -f docker-compose.simple.yml down 2>/dev/null || true

print_status "Building and starting ticketing service..."
docker compose -f docker-compose.simple.yml up -d --build

print_status "Waiting for services to start..."
sleep 10

# Check if database is ready
print_status "Checking database connection..."
for i in {1..30}; do
    if docker compose -f docker-compose.simple.yml exec -T ticketing-db pg_isready -U postgres &>/dev/null; then
        print_success "Database is ready"
        break
    fi
    if [ $i -eq 30 ]; then
        print_error "Database failed to start after 30 attempts"
        exit 1
    fi
    echo -n "."
    sleep 2
done

# Run database migrations
print_status "Running database migrations..."
if docker compose -f docker-compose.simple.yml exec -T ticketing-service npm run migrate; then
    print_success "Database migrations completed"
else
    print_warning "Migration failed, but continuing..."
fi

# Test if service is responding
print_status "Testing service health..."
sleep 5
if curl -f http://localhost:3003/api/v1/health &>/dev/null; then
    print_success "Ticketing service is responding on port 3003"
else
    print_error "Service is not responding on port 3003"
    print_status "Checking container logs..."
    docker compose -f docker-compose.simple.yml logs ticketing-service
    exit 1
fi

echo ""
echo "🎉 ============================================================================"
echo "🎉 TICKETING SERVICE DEPLOYED SUCCESSFULLY!"
echo "🎉 ============================================================================"
echo ""
print_success "Service URL: http://localhost:3003"
print_success "Health Check: http://localhost:3003/api/v1/health"
print_success "API Docs: http://localhost:3003/api/v1/docs"
echo ""
print_warning "NEXT STEPS:"
echo "1. Integrate with your existing Nginx configuration"
echo "2. Copy content from 'nginx-ticketing-integration.conf' to your nginx config"
echo "3. Test with: sudo nginx -t"
echo "4. Reload with: sudo systemctl reload nginx"
echo "5. Test integration: curl https://sonnetix.izcy.tech/ticketing/api/v1/health"
echo ""
print_status "Service logs: docker compose -f docker-compose.simple.yml logs -f"
print_status "Stop service: docker compose -f docker-compose.simple.yml down"
echo ""