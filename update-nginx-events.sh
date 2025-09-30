#!/bin/bash

# Script to update nginx configuration for Event service frontend

CONFIG_FILE="/etc/nginx/sites-available/sonnetix.izcy.tech.conf"
BACKUP_FILE="/etc/nginx/sites-available/sonnetix.izcy.tech.conf.backup"

echo "Updating nginx configuration for Event service..."

# Create backup
sudo cp "$CONFIG_FILE" "$BACKUP_FILE"

# Add Event service configuration before the ticketing service
sudo sed -i '/# Ticketing service general routes - HIGH PRIORITY/i\
    # Event service API routes - MEDIUM PRIORITY\
    location /events/api/ {\
        limit_req zone=ticketing_api burst=20 nodelay;\
\
        # Handle preflight requests\
        if ($request_method = '\''OPTIONS'\'') {\
            add_header Access-Control-Allow-Origin "https://sonnetix.izcy.tech";\
            add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, PATCH, OPTIONS";\
            add_header Access-Control-Allow-Headers "Content-Type, Authorization, X-Requested-With";\
            add_header Access-Control-Allow-Credentials true;\
            add_header Content-Length 0;\
            add_header Content-Type text/plain;\
            return 204;\
        }\
\
        # Remove /events prefix before proxying\
        rewrite ^/events/(.*) /$1 break;\
\
        # Proxy to Event service backend\
        proxy_pass http://127.0.0.1:3001;\
        proxy_http_version 1.1;\
        proxy_set_header Upgrade $http_upgrade;\
        proxy_set_header Connection '\''upgrade'\'';\
        proxy_set_header Host $host;\
        proxy_set_header X-Real-IP $remote_addr;\
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\
        proxy_set_header X-Forwarded-Proto $scheme;\
        proxy_set_header X-Service-Path "/events";\
        proxy_cache_bypass $http_upgrade;\
\
        # Standard timeouts\
        proxy_connect_timeout 30s;\
        proxy_send_timeout 30s;\
        proxy_read_timeout 30s;\
    }\
\
    # Event service static assets\
    location /events/assets/ {\
        alias /home/teamuser/project/Event/public/dist/assets/;\
        expires 1y;\
        add_header Cache-Control "public, immutable";\
    }\
\
    # Event service frontend - serve React app\
    location = /events/ {\
        alias /home/teamuser/project/Event/public/dist/;\
        try_files /index.html =404;\
        add_header Cache-Control "no-cache";\
    }\
\
    # Handle React Router routes for Event service\
    location ~ ^/events/(?!api/) {\
        alias /home/teamuser/project/Event/public/dist/;\
        try_files /index.html =404;\
        add_header Cache-Control "no-cache";\
    }\
' "$CONFIG_FILE"

echo "Configuration updated. Testing nginx configuration..."
sudo nginx -t

if [ $? -eq 0 ]; then
    echo "Configuration test passed. Reloading nginx..."
    sudo systemctl reload nginx
    echo "Nginx reloaded successfully!"
    echo "Event service frontend should now be accessible at https://sonnetix.izcy.tech/events/"
else
    echo "Configuration test failed. Restoring backup..."
    sudo cp "$BACKUP_FILE" "$CONFIG_FILE"
    echo "Backup restored."
fi