# SonneTix Platform Domain Integration

All SonneTix services have been integrated with domain routing under `sonnetix.izcy.tech`.

## Service Endpoints

| Service | Path | Port | Description |
|---------|------|------|-------------|
| Event Service | `/events/` | 3001 | Event management and discovery |
| Payment Service | `/payments/` | 3003 | Midtrans payment processing |
| Ticketing Service | `/ticketing/` | 3003 | Ticket management with RFID |
| Venue Service | `/venues/` | 8000 | Laravel venue management |

## Deployment Options

### 1. Individual Service Deployment

Each service can be deployed independently:

```bash
# Event Service
cd Event && docker-compose up -d

# Payment Service
cd Payment && docker-compose up -d

# Ticketing Service
cd Ticketing && docker-compose up -d

# Venue Service
cd Vendor/sonnetix-venue-system && docker-compose up -d
```

### 2. Unified Deployment (Recommended)

Deploy all services together:

```bash
# Deploy entire platform
docker-compose -f docker-compose-unified.yml up -d

# Check status
docker-compose -f docker-compose-unified.yml ps
```

## SSL Setup

### Development (Self-Signed)

```bash
# Create SSL certificates directory
mkdir -p ssl

# Generate self-signed certificate
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout ssl/sonnetix.izcy.tech.key \
  -out ssl/sonnetix.izcy.tech.crt \
  -subj "/C=US/ST=State/L=City/O=SonneTix/CN=sonnetix.izcy.tech"

# Set permissions
chmod 600 ssl/sonnetix.izcy.tech.key
chmod 644 ssl/sonnetix.izcy.tech.crt
```

### Production (Let's Encrypt)

```bash
# Install certbot
sudo apt-get install certbot

# Generate certificate
sudo certbot certonly --standalone -d sonnetix.izcy.tech

# Copy to ssl directory
sudo cp /etc/letsencrypt/live/sonnetix.izcy.tech/fullchain.pem ssl/sonnetix.izcy.tech.crt
sudo cp /etc/letsencrypt/live/sonnetix.izcy.tech/privkey.pem ssl/sonnetix.izcy.tech.key
```

## Configuration Files Created

### Nginx Configurations
- `nginx-unified.conf` - Single nginx config for all services
- `Payment/nginx.conf` - Payment service standalone
- `Event/nginx.conf` - Event service standalone
- `Ticketing/nginx.conf` - Ticketing service standalone
- `Vendor/sonnetix-venue-system/nginx.conf` - Venue service standalone

### Docker Compose Files
- `docker-compose-unified.yml` - All services together
- Individual `docker-compose.yml` files updated with domain configs

## Features Implemented

### Rate Limiting
- API endpoints: 10 requests/second
- RFID validation: 100 requests/second
- Payment webhooks: 50 requests/second
- Admin panels: 5 requests/second
- Search endpoints: 30 requests/second

### Security
- SSL/TLS termination
- Security headers (HSTS, XSS protection, etc.)
- CORS configuration
- Rate limiting per endpoint type

### Load Balancing
- Upstream configurations with health checks
- Least connections algorithm
- Connection keepalive

### Monitoring
- Health check endpoints for each service
- Nginx status page
- Docker health checks
- Centralized logging

## API Testing

After deployment, test the endpoints:

```bash
# Platform status
curl https://sonnetix.izcy.tech/health

# Service health checks
curl https://sonnetix.izcy.tech/events/api/v1/health
curl https://sonnetix.izcy.tech/payments/api/health
curl https://sonnetix.izcy.tech/ticketing/api/v1/health

# Service discovery
curl https://sonnetix.izcy.tech/
```

## Environment Variables

Key environment variables for domain integration:

```bash
# Common for all Node.js services
DOMAIN=sonnetix.izcy.tech
API_BASE_URL=https://sonnetix.izcy.tech/{service}
SERVICE_PATH=/{service}
ALLOWED_ORIGINS=https://sonnetix.izcy.tech,https://admin.sonnetix.izcy.tech

# Laravel venue service
APP_URL=https://sonnetix.izcy.tech/venues
APP_DOMAIN=sonnetix.izcy.tech
APP_SERVICE_PATH=/venues
```

## Troubleshooting

### Common Issues

1. **SSL Certificate Errors**
   - Ensure certificates exist in `ssl/` directory
   - Check file permissions (key: 600, cert: 644)
   - Verify certificate validity and expiration

2. **Service Communication**
   - Check service URLs in environment variables
   - Verify internal service connectivity
   - Review nginx upstream configurations

3. **CORS Issues**
   - Verify `ALLOWED_ORIGINS` environment variables
   - Check nginx CORS headers configuration
   - Test with OPTIONS preflight requests

4. **Rate Limiting**
   - Monitor nginx error logs for rate limit hits
   - Adjust rate limits in nginx configurations if needed
   - Consider different zones for different client types

### Log Locations

```bash
# Nginx logs
docker-compose logs nginx

# Service logs
docker-compose logs event-service
docker-compose logs payment-service
docker-compose logs ticketing-service
docker-compose logs venue-service

# Database logs
docker-compose logs event-db
docker-compose logs payment-db
docker-compose logs ticketing-db
docker-compose logs venue-db
```