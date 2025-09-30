# Deployment Guide for Ticketing Service

## Problem Analysis
The error you're seeing indicates that `sonnetix.izcy.tech` is already handled by a Laravel application with custom domain routing. This Laravel app is catching all requests before they reach our ticketing service.

## Solution: Integrate with Existing Nginx

Since there's already an Nginx instance handling `sonnetix.izcy.tech`, we need to integrate our ticketing service into the existing configuration rather than creating a separate one.

### Step 1: Deploy Ticketing Service Only (No Nginx)

Use the simple deployment without Nginx reverse proxy:

```bash
cd Ticketing
docker-compose -f docker-compose.simple.yml up -d
```

This will start:
- Ticketing service on port 3003
- PostgreSQL database on port 5434

### Step 2: Integrate with Existing Nginx

The existing Nginx configuration needs to be updated to route `/ticketing/*` requests to our service.

#### Option A: Add to existing nginx.conf

1. **Add upstream block** (in the `http` section):
```nginx
upstream ticketing_backend {
    least_conn;
    server 127.0.0.1:3003 max_fails=3 fail_timeout=30s;
    keepalive 32;
}
```

2. **Add rate limiting zones** (in the `http` section if not already present):
```nginx
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=rfid:10m rate=100r/s;
```

3. **Add location blocks** (in the `server` block for `sonnetix.izcy.tech`, **BEFORE** the Laravel catch-all location):
```nginx
# Ticketing service routes - HIGH PRIORITY
location /ticketing/ {
    limit_req zone=api burst=20 nodelay;

    rewrite ^/ticketing/(.*) /$1 break;

    proxy_pass http://ticketing_backend;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Service-Path "/ticketing";

    proxy_connect_timeout 30s;
    proxy_send_timeout 30s;
    proxy_read_timeout 30s;
}

# RFID validation endpoints - HIGHER RATE LIMIT
location /ticketing/api/v1/validations/rfid/ {
    limit_req zone=rfid burst=200 nodelay;

    rewrite ^/ticketing/(.*) /$1 break;

    proxy_pass http://ticketing_backend;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Service-Path "/ticketing";

    proxy_connect_timeout 5s;
    proxy_send_timeout 5s;
    proxy_read_timeout 5s;
}
```

#### Option B: Use include directive

1. Copy the `nginx-integration.conf` file to `/etc/nginx/conf.d/` or your includes directory
2. Add this line to your existing server block:
```nginx
include /etc/nginx/conf.d/nginx-integration.conf;
```

### Step 3: Test Configuration

1. **Test Nginx configuration**:
```bash
sudo nginx -t
```

2. **Reload Nginx**:
```bash
sudo systemctl reload nginx
```

3. **Test the ticketing service**:
```bash
curl https://sonnetix.izcy.tech/ticketing/api/v1/health
```

### Step 4: Verify Service

Check that all endpoints work:
```bash
# Health check
curl https://sonnetix.izcy.tech/ticketing/api/v1/health

# Service status
curl https://sonnetix.izcy.tech/ticketing/api/v1/status

# API documentation
curl https://sonnetix.izcy.tech/ticketing/api/v1/docs
```

## Important Notes

1. **Location Order Matters**: The ticketing locations must be placed BEFORE any catch-all Laravel location (typically `location / { ... }`)

2. **Rate Limiting**: RFID endpoints have higher rate limits (100 req/s vs 10 req/s) for real-time validation

3. **CORS Headers**: Added for frontend integration

4. **Health Monitoring**: The service includes comprehensive health checks

## Troubleshooting

If you still get errors:

1. **Check Nginx error logs**:
```bash
sudo tail -f /var/log/nginx/error.log
```

2. **Check if ticketing service is running**:
```bash
curl http://localhost:3003/api/v1/health
```

3. **Verify location priority**:
```bash
# This should show ticketing service, not Laravel
curl -I https://sonnetix.izcy.tech/ticketing/
```

## Alternative: Subdomain Approach

If path-based routing continues to cause issues, we can use a subdomain:

1. **Create DNS record**: `ticketing.sonnetix.izcy.tech`
2. **Use subdomain configuration** from our original setup
3. **Deploy with SSL certificate** for the subdomain

Would you like me to help you implement any of these approaches?