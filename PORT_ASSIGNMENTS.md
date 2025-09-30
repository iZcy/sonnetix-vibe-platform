# SonneTix Platform Port Assignments

To resolve the interface conflicts, here are the corrected port assignments for each service:

## Service Port Mapping

| Service | Internal Port | External Domain Path | Container Name |
|---------|---------------|---------------------|----------------|
| **Event Service** | 3001 | `/events/` | sonnetix-event-service |
| **Payment Service** | 3004 | `/payments/` | sonnetix-payment-service |
| **Ticketing Service** | 3003 | `/ticketing/` | sonnetix-ticketing-service |
| **Venue Service** | 8000 | `/venues/` | sonnetix-venue-service |

## Issue Resolution

### **Problem Identified:**
All services were showing the same interface because:

1. **Port Conflict**: Payment and Ticketing services both used port 3003
2. **Wrong nginx upstreams**: nginx-unified.conf used `127.0.0.1` instead of Docker container names
3. **Routing collision**: nginx was routing multiple services to the same backend

### **Changes Made:**

1. **Payment Service port changed**: `3003` → `3004`
2. **nginx upstreams fixed**: Now use proper Docker container names:
   - `sonnetix-event-service:3001`
   - `sonnetix-payment-service:3004`
   - `sonnetix-ticketing-service:3003`
   - `sonnetix-venue-service:8000`

3. **Updated configurations**:
   - `docker-compose-unified.yml`
   - `Payment/docker-compose.yml`
   - `Payment/nginx.conf`
   - `nginx-unified.conf`

## Database Port Assignments

| Service | Database Port | External Access |
|---------|---------------|-----------------|
| Event DB | 5432 | localhost:5432 |
| Payment DB | 5434 | localhost:5434 |
| Ticketing DB | 5435 | localhost:5435 |
| Venue DB | 5433 | localhost:5433 |

## Testing After Fix

After these changes, each service should show its unique interface:

```bash
# Each should show different responses
curl https://sonnetix.izcy.tech/events/api/v1/health
curl https://sonnetix.izcy.tech/payments/api/health
curl https://sonnetix.izcy.tech/ticketing/api/v1/health
curl https://sonnetix.izcy.tech/venues/api/health
```

## Deployment Commands

To apply these fixes:

```bash
# Redeploy with corrected configurations
docker-compose -f docker-compose-unified.yml down
docker-compose -f docker-compose-unified.yml up -d

# Or rebuild individual services
docker-compose -f docker-compose-unified.yml up -d --force-recreate payment-service
```