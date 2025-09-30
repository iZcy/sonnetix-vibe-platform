# SonneTix Ticketing Service

A comprehensive microservice for ticket management with RFID card-based validation support.

## Features

- 🎫 **Ticket Management**: Create, update, transfer, and cancel tickets
- 🔖 **RFID Validation**: Real-time RFID card-based ticket validation
- 📱 **QR Code Support**: Generate and validate secure QR codes
- 💰 **Sales Tracking**: Complete sales management and reporting
- 🔗 **Service Integration**: Seamless integration with Event, Venue, and User services
- 📊 **Analytics**: Comprehensive validation and sales statistics

## Technology Stack

- **Node.js** with Express.js
- **PostgreSQL** for data persistence
- **RFID Reader** integration via SerialPort
- **QR Code** generation and validation
- **Docker** containerization
- **RESTful API** design

## Quick Start

### Using Docker with Nginx (Recommended)

```bash
# Clone and navigate to the project
cd Ticketing

# Set up SSL certificates (see ssl/README.md for details)
# For development, generate self-signed certificates:
cd ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout sonnetix.izcy.tech.key \
  -out sonnetix.izcy.tech.crt \
  -subj "/C=IN/ST=State/L=City/O=SonneTix/CN=sonnetix.izcy.tech"
cd ..

# Start the service with Nginx, database, and RFID support
docker-compose up -d

# Run migrations
docker-compose exec ticketing-service npm run migrate

# Optional: Seed sample data
docker-compose exec ticketing-service npm run seed

# Check service status
curl https://sonnetix.izcy.tech/ticketing/api/v1/health
```

### Manual Setup

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run database migrations
npm run migrate

# Start development server
npm run dev
```

## Environment Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3003 | Service port |
| `DB_HOST` | localhost | PostgreSQL host |
| `DB_PORT` | 5432 | PostgreSQL port |
| `DB_NAME` | tickets_db | Database name |
| `DB_USER` | postgres | Database user |
| `DB_PASSWORD` | password | Database password |
| `RFID_PORT` | /dev/ttyUSB0 | RFID reader serial port |
| `RFID_BAUDRATE` | 9600 | RFID reader baud rate |
| `EVENT_SERVICE_URL` | http://localhost:3001 | Event service URL |
| `VENUE_SERVICE_URL` | http://localhost:3002 | Venue service URL |
| `USER_SERVICE_URL` | http://localhost:3000 | User service URL |

## API Endpoints

### Tickets
- `POST /api/v1/tickets` - Create ticket
- `POST /api/v1/tickets/bulk` - Create multiple tickets
- `GET /api/v1/tickets` - List tickets
- `GET /api/v1/tickets/:id` - Get ticket by ID
- `PUT /api/v1/tickets/:id` - Update ticket
- `DELETE /api/v1/tickets/:id` - Delete ticket
- `POST /api/v1/tickets/:id/transfer` - Transfer ticket
- `POST /api/v1/tickets/:id/cancel` - Cancel ticket

### Validation
- `POST /api/v1/validations/validate` - Validate ticket
- `GET /api/v1/validations/history` - Validation history
- `GET /api/v1/validations/statistics` - Validation stats
- `POST /api/v1/validations/rfid/start` - Start RFID reading
- `POST /api/v1/validations/rfid/validate` - RFID validation

### Sales
- `POST /api/v1/sales` - Create sale
- `GET /api/v1/sales` - List sales
- `POST /api/v1/sales/:id/refund` - Refund sale
- `GET /api/v1/sales/reports/revenue` - Revenue reports

## RFID Integration

### Hardware Setup
1. Connect RFID reader to USB port (typically `/dev/ttyUSB0`)
2. Ensure proper permissions: `sudo chmod 666 /dev/ttyUSB0`
3. Configure environment variables for RFID settings

### RFID Workflow
1. **Initialize**: Service auto-detects and connects to RFID reader
2. **Associate**: Link RFID cards to tickets via API
3. **Validate**: Real-time validation when cards are scanned
4. **Monitor**: Track validation history and statistics

### RFID API Endpoints
```bash
# Start RFID reading
curl -X POST http://localhost:3003/api/v1/validations/rfid/start \
  -H "X-RFID-Token: your-rfid-token"

# Check RFID status
curl http://localhost:3003/api/v1/validations/rfid/status

# Associate card with ticket
curl -X POST http://localhost:3003/api/v1/validations/rfid/associate \
  -H "Content-Type: application/json" \
  -H "X-RFID-Token: your-rfid-token" \
  -d '{"card_id": "ABCD1234", "ticket_id": "ticket-uuid"}'
```

## Database Schema

### Core Tables
- **tickets**: Main ticket records with QR codes
- **sales**: Purchase and refund tracking
- **ticket_validations**: Validation history and results
- **event_cache**: Cached event data from Event service
- **venue_cache**: Cached venue data from Venue service
- **user_cache**: Cached user data from User service

### Key Features
- UUID primary keys
- Audit timestamps
- Foreign key constraints
- Performance indexes
- Data validation checks

## Inter-Service Communication

### External Service Integration
- **Event Service**: Validate events and update ticket counts
- **Venue Service**: Validate venues and seat availability
- **User Service**: Validate ticket owners and buyers

### Caching Strategy
- In-memory caching with configurable TTL
- Database-level cache tables for offline fallback
- Automatic cache invalidation and refresh

## Security Features

- **Input Validation**: Joi schema validation for all endpoints
- **Rate Limiting**: Configurable rate limits per endpoint
- **Authentication**: Bearer token authentication
- **RFID Security**: Separate token for RFID operations
- **QR Code Security**: HMAC-signed QR codes with timestamps

## Monitoring & Health Checks

### Health Endpoints
- `GET /api/v1/health` - Service health status
- `GET /api/v1/status` - Detailed service status
- `GET /api/v1/validations/rfid/status` - RFID system status

### Metrics Available
- Ticket creation and validation counts
- Sales revenue and statistics
- RFID system performance
- Database connection status
- External service connectivity

## Development

### Scripts
```bash
npm run dev          # Start development server
npm run start        # Start production server
npm run test         # Run tests
npm run migrate      # Run database migrations
npm run seed         # Seed sample data
```

### Project Structure
```
src/
├── config/          # Database and service configuration
├── controllers/     # Request handlers
├── database/        # Migrations and database utilities
├── middleware/      # Authentication, validation, error handling
├── models/          # Data access layer
├── rfid/           # RFID reader integration
├── routes/          # API route definitions
├── services/        # External service integration
├── validators/      # Input validation schemas
└── server.js        # Main application entry point
```

## Troubleshooting

### Common Issues

**RFID Reader Not Detected**
```bash
# Check USB devices
lsusb

# Check serial ports
ls -la /dev/ttyUSB*

# Set permissions
sudo chmod 666 /dev/ttyUSB0
```

**Database Connection Issues**
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test connection
psql -h localhost -U postgres -d tickets_db
```

**Service Communication Failures**
- Verify external service URLs in `.env`
- Check network connectivity
- Review service logs for authentication issues

### Logs
- Application logs via console output
- RFID events logged with timestamps
- Database query logging available in development mode
- Validation attempts logged for audit purposes

## Contributing

1. Follow existing code style and patterns
2. Add tests for new features
3. Update documentation for API changes
4. Ensure RFID integration remains functional

## License

MIT License - see LICENSE file for details