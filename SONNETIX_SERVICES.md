# SonneTix Services Port Configuration & Startup Guide

## Port Allocation

| Service | Port | Technology | Status |
|---------|------|------------|---------|
| **Event Service** | 3001 | Node.js + React | ✅ Ready |
| **Payment Service** | 3002 | Node.js + Midtrans | ✅ Updated |
| **Ticketing Service** | 3003 | Node.js + RFID | ✅ Ready |
| **Marketplace Service** | 3004 | FastAPI + React | ✅ Ready |
| **Venue Service** | 8000 | Laravel + Filament | ✅ Ready |

## Service Startup Commands

### 1. Event Service (Port 3001)
```bash
cd Event/
npm run dev
# Backend API: http://localhost:3001
# Frontend Dev: Uses Vite build in /public/dist
```

### 2. Payment Service (Port 3002) - **UPDATED**
```bash
cd Payment/
# Create .env from updated .env.example
cp .env.example .env
npm run dev
# Service: http://localhost:3002
```

### 3. Ticketing Service (Port 3003)
```bash
cd Ticketing/
npm run dev
# Service: http://localhost:3003
# RFID validation: /api/v1/validations/rfid
```

### 4. Marketplace Service (Port 3004)
```bash
cd Marketplace/
# Use staging environment configuration
cp .env.staging .env
uvicorn app.main:app --reload --port 3004
# API: http://localhost:3004
# Frontend dev server: npm run dev (port 5173)
```

### 5. Venue Service (Port 8000)
```bash
cd Vendor/sonnetix-venue-system/
composer dev
# Service: http://localhost:8000
```

## Nginx Configuration Files

### For staging-roetix.xyz
- **File:** `/home/teamuser/project/nginx-staging-roetix.xyz.conf`
- **Features:**
  - Complete upstream definitions for all 5 services
  - Path-based routing: `/events/`, `/payment/`, `/ticketing/`, `/marketplace/`, `/venues/`
  - CORS headers for cross-origin requests
  - Static file serving for React frontends
  - Comprehensive landing page with service links

### For sonnetix.izcy.tech
- **File:** `/home/teamuser/project/nginx-sonnetix.izcy.tech-cleaned.conf`
- **Features:**
  - Cleaned up duplicate configuration blocks
  - RFID-specific rate limiting
  - Event service React app serving

## Service Access URLs

### On staging-roetix.xyz:
- **Main Platform:** `https://staging-roetix.xyz/`
- **Event Management:** `https://staging-roetix.xyz/events/`
- **Payment System:** `https://staging-roetix.xyz/payment/`
- **Ticketing & RFID:** `https://staging-roetix.xyz/ticketing/`
- **Marketplace:** `https://staging-roetix.xyz/marketplace/`
- **Marketplace UI:** `https://staging-roetix.xyz/marketplace-ui/`
- **Venue Management:** `https://staging-roetix.xyz/venues/`

## Development Workflow

### Start All Services:
```bash
# Terminal 1 - Event Service
cd Event && npm run dev

# Terminal 2 - Payment Service
cd Payment && npm run dev

# Terminal 3 - Ticketing Service
cd Ticketing && npm run dev

# Terminal 4 - Marketplace Service
cd Marketplace && uvicorn app.main:app --reload --port 3004

# Terminal 5 - Venue Service
cd Vendor/sonnetix-venue-system && composer dev
```

### Database Setup:
Each service may need database migrations:
```bash
# Node.js services
npm run migrate
npm run seed

# Laravel service
php artisan migrate

# FastAPI service (Marketplace)
alembic upgrade head
```

## Configuration Changes Made

### Payment Service (Port 3003 → 3002):
- ✅ `/Payment/.env.example` - Updated PORT and notification URL
- ✅ `/Payment/src/server.js` - Updated default port
- ✅ `/Payment/src/config/midtrans.js` - Updated notification URL
- ✅ `/Payment/docker-compose.yml` - Updated port and expose
- ✅ `/Payment/Dockerfile` - Updated EXPOSE and health check

### Marketplace Service:
- ✅ Created `/Marketplace/.env.staging` with port 3004 configuration
- ✅ Updated service URLs to match other services' ports

## Next Steps

1. **Deploy Nginx Configurations:**
   ```bash
   sudo cp /home/teamuser/project/nginx-staging-roetix.xyz.conf /etc/nginx/sites-available/staging-roetix.xyz
   sudo cp /home/teamuser/project/nginx-sonnetix.izcy.tech-cleaned.conf /etc/nginx/sites-available/sonnetix.izcy.tech.conf
   sudo nginx -t && sudo systemctl reload nginx
   ```

2. **Start Services in Order:**
   - Start databases first (PostgreSQL for each service)
   - Start backend services (ports 3001-3004, 8000)
   - Verify each service health endpoint
   - Test through Nginx proxy

3. **Frontend Builds:**
   - Build Event service frontend: `cd Event && npm run frontend:build`
   - Build Marketplace frontend: `cd Marketplace/frontend && npm run build`

## Health Check URLs

- Event: `http://localhost:3001/api/v1/health`
- Payment: `http://localhost:3002/api/health`
- Ticketing: `http://localhost:3003/api/v1/health`
- Marketplace: `http://localhost:3004/health`
- Venue: `http://localhost:8000/` (Laravel welcome)