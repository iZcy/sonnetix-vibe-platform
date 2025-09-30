# 🎫 Ticketing Service Integration Steps

## Quick Start

### 1. Deploy the Ticketing Service

```bash
cd /home/teamuser/project/Ticketing
sudo ./deploy.sh
```

This will:
- ✅ Start PostgreSQL database on port 5434
- ✅ Start Ticketing service on port 3003
- ✅ Run database migrations
- ✅ Verify service health

### 2. Integrate with Existing Nginx

Your existing Nginx configuration for `sonnetix.izcy.tech` needs to be updated to route `/ticketing/*` requests to our service.

#### Find Your Nginx Configuration

```bash
# Common locations:
sudo nano /etc/nginx/sites-enabled/sonnetix.izcy.tech
# or
sudo nano /etc/nginx/nginx.conf
# or
sudo nano /etc/nginx/conf.d/sonnetix.izcy.tech.conf
```

#### Add Upstream Configuration

Add this to the `http` section (outside any `server` block):

```nginx
# Ticketing service upstream
upstream ticketing_backend {
    least_conn;
    server 127.0.0.1:3003 max_fails=3 fail_timeout=30s;
    keepalive 32;
}

# Rate limiting for ticketing (if not already present)
limit_req_zone $binary_remote_addr zone=ticketing_api:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=ticketing_rfid:10m rate=100r/s;
```

#### Add Location Blocks

Add these to your `server` block for `sonnetix.izcy.tech`, **BEFORE** any catch-all Laravel location:

```nginx
# RFID validation endpoints - HIGHEST PRIORITY
location /ticketing/api/v1/validations/rfid/ {
    limit_req zone=ticketing_rfid burst=200 nodelay;
    rewrite ^/ticketing/(.*) /$1 break;
    proxy_pass http://ticketing_backend;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Service-Path "/ticketing";
    proxy_connect_timeout 5s;
    proxy_send_timeout 5s;
    proxy_read_timeout 5s;
}

# Ticketing service general routes
location /ticketing/ {
    limit_req zone=ticketing_api burst=20 nodelay;
    rewrite ^/ticketing/(.*) /$1 break;
    proxy_pass http://ticketing_backend;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Service-Path "/ticketing";
    proxy_connect_timeout 30s;
    proxy_send_timeout 30s;
    proxy_read_timeout 30s;
}
```

### 3. Test and Apply Configuration

```bash
# Test Nginx configuration
sudo nginx -t

# If test passes, reload Nginx
sudo systemctl reload nginx

# Test the integration
curl https://sonnetix.izcy.tech/ticketing/api/v1/health
```

## Verification Commands

After integration, test these endpoints:

```bash
# Health check
curl https://sonnetix.izcy.tech/ticketing/api/v1/health

# Service status
curl https://sonnetix.izcy.tech/ticketing/api/v1/status

# API documentation
curl https://sonnetix.izcy.tech/ticketing/api/v1/docs

# Create a test ticket (requires proper headers)
curl -X POST https://sonnetix.izcy.tech/ticketing/api/v1/tickets \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "test-event-id",
    "venue_id": "test-venue-id",
    "owner_id": "test-user-id",
    "price_paid": 1500
  }'
```

## Troubleshooting

### If you get "Internal Server Error"

1. **Check service is running:**
   ```bash
   curl http://localhost:3003/api/v1/health
   ```

2. **Check Nginx error logs:**
   ```bash
   sudo tail -f /var/log/nginx/error.log
   ```

3. **Check service logs:**
   ```bash
   docker compose -f docker-compose.simple.yml logs -f ticketing-service
   ```

### If requests still go to Laravel

1. **Verify location order in Nginx config:**
   - Ticketing locations must be BEFORE any catch-all `location / {` block

2. **Check location specificity:**
   ```bash
   # Test specific path
   curl -I https://sonnetix.izcy.tech/ticketing/api/v1/health
   ```

3. **Verify upstream is working:**
   ```bash
   # Test direct connection
   curl http://127.0.0.1:3003/api/v1/health
   ```

## Service Management

```bash
# View logs
docker compose -f docker-compose.simple.yml logs -f

# Restart service
docker compose -f docker-compose.simple.yml restart

# Stop service
docker compose -f docker-compose.simple.yml down

# Rebuild and restart
docker compose -f docker-compose.simple.yml up -d --build
```

## Production Considerations

1. **Database Backup:**
   ```bash
   docker compose -f docker-compose.simple.yml exec ticketing-db pg_dump -U postgres tickets_db > backup.sql
   ```

2. **Environment Variables:**
   - Copy `.env.example` to `.env`
   - Update production secrets and keys

3. **RFID Device:**
   - Ensure `/dev/ttyUSB0` is available
   - Check device permissions: `ls -la /dev/ttyUSB0`

4. **Monitoring:**
   - Service exposes metrics at `/api/v1/status`
   - Database health at `/api/v1/health`

## Complete Configuration Reference

For the complete configuration, see:
- `nginx-ticketing-integration.conf` - Full Nginx configuration
- `deployment-guide.md` - Detailed deployment guide
- `.env.example` - Environment configuration template

---

🎉 **Once completed, your ticketing service will be available at:**
- **Main API:** `https://sonnetix.izcy.tech/ticketing/api/v1/`
- **RFID Validation:** `https://sonnetix.izcy.tech/ticketing/api/v1/validations/rfid/`
- **Dashboard:** `https://sonnetix.izcy.tech/ticketing/`