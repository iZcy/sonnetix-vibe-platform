#!/bin/bash

# Deploy SonneTix Landing Page
# This script copies the nginx configuration and restarts nginx

echo "🚀 Deploying SonneTix Landing Page..."

# Check if running as root or with sudo
if [ "$EUID" -ne 0 ]; then
    echo "⚠️  This script needs to be run with sudo to update nginx configuration"
    echo "Usage: sudo ./deploy-sonnetix-landing.sh"
    exit 1
fi

# Backup existing nginx configuration
NGINX_SITES_DIR="/etc/nginx/sites-available"
NGINX_SITES_ENABLED="/etc/nginx/sites-enabled"
CONFIG_NAME="sonnetix.izcy.tech"

echo "📁 Backing up existing configuration..."
if [ -f "$NGINX_SITES_DIR/$CONFIG_NAME" ]; then
    cp "$NGINX_SITES_DIR/$CONFIG_NAME" "$NGINX_SITES_DIR/$CONFIG_NAME.backup.$(date +%Y%m%d_%H%M%S)"
    echo "✅ Backup created"
fi

# Copy new configuration
echo "📝 Installing new nginx configuration..."
cp "/home/teamuser/project/nginx-sonnetix.izcy.tech-cleaned.conf" "$NGINX_SITES_DIR/$CONFIG_NAME"

# Enable site if not already enabled
if [ ! -L "$NGINX_SITES_ENABLED/$CONFIG_NAME" ]; then
    echo "🔗 Enabling site..."
    ln -s "$NGINX_SITES_DIR/$CONFIG_NAME" "$NGINX_SITES_ENABLED/$CONFIG_NAME"
fi

# Test nginx configuration
echo "🧪 Testing nginx configuration..."
if nginx -t; then
    echo "✅ Configuration test passed"

    # Reload nginx
    echo "🔄 Reloading nginx..."
    systemctl reload nginx

    if [ $? -eq 0 ]; then
        echo "🎉 SonneTix landing page deployed successfully!"
        echo "🌐 Visit: https://sonnetix.izcy.tech/"
        echo ""
        echo "📋 Landing page features:"
        echo "   • Events: https://sonnetix.izcy.tech/events/"
        echo "   • Venues: https://sonnetix.izcy.tech/venues/"
        echo "   • Ticketing: https://sonnetix.izcy.tech/ticketing/"
        echo "   • Marketplace: https://sonnetix.izcy.tech/marketplace/"
    else
        echo "❌ Failed to reload nginx"
        exit 1
    fi
else
    echo "❌ Nginx configuration test failed"
    echo "Please check the configuration file"
    exit 1
fi