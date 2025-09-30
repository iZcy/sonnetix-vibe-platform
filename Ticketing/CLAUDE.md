# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Architecture Overview

This is the SonneTix Ticketing Service - a microservice for ticket management with RFID card-based validation support. It's part of the larger SonneTix platform ecosystem which includes:

- **Event Service** (port 3001): Event management
- **Venue Service**: Venue management (Laravel/Filament)
- **Payment Service** (port 3003): Midtrans payment processing
- **User Service**: User management

The Ticketing Service provides ticket creation, validation (QR and RFID), sales tracking, and real-time validation with hardware RFID readers via SerialPort integration.

## Common Development Commands

### Development
```bash
# Start development server with auto-reload
npm run dev

# Start production server
npm start

# Run tests
npm test
```

### Database Operations
```bash
# Run database migrations
npm run migrate

# Seed sample data for development
npm run seed
```

### Docker Deployment
```bash
# Start full stack with database and nginx
docker-compose up -d

# Start simple stack (service + database only)
docker-compose -f docker-compose.simple.yml up -d

# View logs
docker-compose logs -f ticketing-service

# Run migrations in container
docker-compose exec ticketing-service npm run migrate
```

## Project Structure

```
src/
├── config/          # Database configuration and connection pool
├── controllers/     # Request handlers for tickets, validations, sales
├── database/        # Migrations (migrate.js), seeding (seed.js), init SQL
├── middleware/      # Authentication, validation, error handling
├── models/          # Data access layer for PostgreSQL
├── rfid/           # RFID reader integration and hardware communication
├── routes/          # API route definitions (/api/v1/*)
├── services/        # External service integration (Event, Venue, User services)
├── validators/      # Joi input validation schemas
└── server.js        # Main application entry point
```

## Key Technologies & Dependencies

- **Node.js 18+** with Express.js framework
- **PostgreSQL** for primary data storage
- **RFID Integration** via `serialport` package for hardware readers
- **QR Code** generation using `qrcode` package
- **Input Validation** with Joi schemas
- **Caching** using `node-cache` for external service data
- **Docker** with multi-container setup (app, database, nginx)

## API Architecture

Base URL: `/api/v1/`

### Core Endpoints
- **Tickets**: `/tickets` - CRUD operations, transfer, cancellation
- **Validations**: `/validations` - QR/RFID validation, history, statistics
- **RFID**: `/validations/rfid` - Hardware reader control, card association
- **Sales**: `/sales` - Purchase tracking, refunds, revenue reports
- **Health**: `/health`, `/status` - Service monitoring

### External Service Integration
The service caches data from external services in database tables:
- `event_cache` - Event Service data
- `venue_cache` - Venue Service data
- `user_cache` - User Service data

## RFID Hardware Integration

### Requirements
- USB RFID reader connected to `/dev/ttyUSB0`
- SerialPort configuration in environment variables
- Docker device mapping: `"/dev/ttyUSB0:/dev/ttyUSB0"`

### RFID Workflow
1. Service auto-detects RFID reader on startup
2. Cards are associated with tickets via API
3. Real-time validation when cards are scanned
4. Validation history and statistics tracked

## Environment Configuration

Key variables in `.env`:
- `PORT=3003` - Service port
- `DB_*` - PostgreSQL connection settings
- `RFID_PORT=/dev/ttyUSB0` - RFID reader device
- `*_SERVICE_URL` - External service endpoints
- `ALLOWED_ORIGINS` - CORS configuration

## Database Schema

Primary tables:
- `tickets` - Main ticket records with QR codes (UUID PKs)
- `sales` - Purchase and refund tracking
- `ticket_validations` - Validation history and results
- `*_cache` - Cached external service data for offline operation

## Testing

Currently uses Jest testing framework. Test files should follow `*.test.js` naming convention in `src/` directories alongside source files.

## Nginx Integration

Service runs behind Nginx proxy with path `/ticketing/` routing to the service. Key considerations:
- RFID endpoints need high rate limits (`/ticketing/api/v1/validations/rfid/`)
- SSL termination at Nginx level
- Upstream health checks configured

## Security Features

- Joi schema validation for all inputs
- Rate limiting per endpoint type
- Bearer token authentication
- RFID-specific token authentication
- HMAC-signed QR codes with timestamps