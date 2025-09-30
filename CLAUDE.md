# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Architecture Overview

This is the SonneTix platform - a microservices-based event ticketing system with the following services:

- **Payment Service** (`/Payment`): Midtrans payment processing microservice (Node.js/Express, port 3003)
- **Event Service** (`/Event`): Event management microservice (Node.js/Express, port 3001)
- **Ticketing Service** (`/Ticketing`): Ticket management with RFID validation (Node.js/Express, port 3003)
- **Venue Service** (`/Vendor/sonnetix-venue-system`): Venue management system (Laravel/Filament)

Each microservice has its own PostgreSQL database and can be run independently via Docker.

## Common Development Commands

### Node.js Services (Payment, Event, Ticketing)

```bash
# Development
cd <service-directory>
npm run dev

# Production
npm start

# Testing
npm test

# Database operations
npm run migrate
npm run seed

# Docker deployment
docker-compose up -d
```

### Laravel Service (Venue)

```bash
cd Vendor/sonnetix-venue-system

# Development server with all services
composer dev

# Individual services
php artisan serve
php artisan queue:listen --tries=1
npm run dev

# Testing
composer test
# OR
php artisan test

# Database operations
php artisan migrate
```

## Service Communication

Services communicate via HTTP APIs:
- Event Service: port 3001 (`/api/v1/events`)
- Payment Service: port 3003 (`/api/payments`)
- Ticketing Service: port 3003 (`/api/v1/tickets`, `/api/v1/validations`)
- Venue Service: Laravel routes

Each service maintains cache tables for external service data to handle downtime gracefully.

## Key Technologies

- **Node.js**: Express.js, PostgreSQL, Jest
- **Laravel**: Filament admin panel, SQLite/PostgreSQL
- **Docker**: Multi-service orchestration
- **RFID**: SerialPort integration in Ticketing service
- **Payment**: Midtrans gateway integration

## Development Notes

- All Node.js services use similar structure: `src/` with controllers, models, routes, middleware
- Environment configuration via `.env` files in each service directory
- Each service has its own `package.json` with consistent scripts
- RFID hardware requires USB device access (`/dev/ttyUSB0`)
- SSL certificates required for Ticketing service Nginx proxy