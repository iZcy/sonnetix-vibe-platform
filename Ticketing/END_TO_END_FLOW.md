# SonneTix Platform - End-to-End Flow Documentation

## 🎯 Overview

This document outlines the complete end-to-end user journey for the SonneTix event ticketing platform, from event discovery to venue entry validation.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Marketplace   │    │  Event Service  │    │  Venue Service  │
│   (Port 3004)   │◄──►│   (Port 3001)   │◄──►│   (Port 8000)   │
│   FastAPI       │    │   Node.js       │    │   Laravel       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                        │                        │
         │                        ▼                        │
         │              ┌─────────────────┐                │
         │              │ Ticketing Service│                │
         │              │   (Port 3003)   │                │
         │              │   Node.js + RFID│                │
         │              └─────────────────┘                │
         │                        │                        │
         │                        ▼                        │
         │              ┌─────────────────┐                │
         └─────────────►│ Payment Service │◄───────────────┘
                        │   (Port 3002)   │
                        │ Node.js+Midtrans│
                        └─────────────────┘
```

## 🔄 Complete User Journey

### Phase 1: Event Discovery & Selection
```
User Journey: Event Discovery
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│   User      │───►│ Marketplace  │───►│ Event Info  │
│ Browses     │    │ Frontend     │    │ Display     │
│ Events      │    │             │    │             │
└─────────────┘    └──────────────┘    └─────────────┘
                           │
                           ▼
                   ┌──────────────┐
                   │ Event Service│
                   │ API Call     │
                   │ GET /events  │
                   └──────────────┘
```

**API Flow:**
1. `GET /marketplace/events` → Marketplace Service
2. Marketplace → `GET /events/api/v1/events` → Event Service
3. Event Service → `GET /venues/api/venues/{id}` → Venue Service
4. Aggregated response with event + venue data

### Phase 2: Ticket Selection & Configuration
```
Ticket Configuration Flow
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│ User Selects│───►│ Venue Layout │───►│ Seat/Type   │
│ Event       │    │ & Seating    │    │ Selection   │
└─────────────┘    └──────────────┘    └─────────────┘
                           │
                           ▼
                   ┌──────────────┐
                   │ Availability │
                   │ Check        │
                   │ (Real-time)  │
                   └──────────────┘
```

**API Flow:**
1. `GET /venues/api/venues/{id}/layout` → Venue Service
2. `GET /ticketing/api/v1/tickets/availability?event_id={id}` → Ticketing Service
3. Real-time seat availability updates

### Phase 3: Purchase Process
```
Purchase Flow
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│ User Clicks │───►│ User Auth    │───►│ Payment     │
│ Purchase    │    │ Verification │    │ Processing  │
└─────────────┘    └──────────────┘    └─────────────┘
                           │                    │
                           ▼                    ▼
                   ┌──────────────┐    ┌─────────────┐
                   │ Create       │───►│ Generate    │
                   │ Ticket       │    │ QR + RFID   │
                   └──────────────┘    └─────────────┘
```

**API Flow:**
1. `POST /payment/api/create-transaction` → Payment Service
2. Payment Service → Midtrans payment gateway
3. Payment webhook → `POST /ticketing/api/v1/tickets` → Ticket creation
4. Automatic QR code generation and RFID assignment

### Phase 4: Ticket Management
```
Ticket Management Flow
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│ Ticket      │───►│ User         │───►│ Transfer/   │
│ Generated   │    │ Dashboard    │    │ Cancel      │
└─────────────┘    └──────────────┘    └─────────────┘
                           │
                           ▼
                   ┌──────────────┐
                   │ QR Code &    │
                   │ RFID Display │
                   └──────────────┘
```

### Phase 5: Event Entry & Validation
```
Entry Validation Flow
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│ User Arrives│───►│ Scan QR or   │───►│ Validation  │
│ at Venue    │    │ Tap RFID     │    │ Result      │
└─────────────┘    └──────────────┘    └─────────────┘
                           │
                           ▼
                   ┌──────────────┐
                   │ Entry Log &  │
                   │ Analytics    │
                   └──────────────┘
```

**Validation API Flow:**
1. `POST /ticketing/api/v1/validations/validate` (QR)
2. `POST /ticketing/api/v1/validations/rfid/validate` (RFID)
3. Real-time validation response + entry logging

## 📊 Database Schema Relationships

### Core Tables Across Services

```sql
-- Event Service
events (id, name, date, venue_id, status)
event_tickets_config (id, event_id, type, price, capacity)

-- Venue Service
venues (id, name, capacity, layout_data)
venue_seats (id, venue_id, section, row, number)

-- Ticketing Service
tickets (id, event_id, venue_id, seat_id, owner_id, qr_code, status)
ticket_validations (id, ticket_id, validated_at, method, result)
sales (id, ticket_id, buyer_id, amount, payment_id)

-- Payment Service
transactions (id, ticket_id, amount, status, midtrans_id)
```

### Relationships
- `tickets.event_id` → `events.id`
- `tickets.venue_id` → `venues.id`
- `tickets.seat_id` → `venue_seats.id`
- `sales.ticket_id` → `tickets.id`
- `transactions.ticket_id` → `tickets.id`

## 🔌 Service Integration Points

### 1. Event-Venue Integration
```javascript
// Event Service calls Venue Service
const venueData = await fetch(`${VENUE_SERVICE_URL}/api/venues/${venue_id}`);
const seatingLayout = await fetch(`${VENUE_SERVICE_URL}/api/venues/${venue_id}/layout`);
```

### 2. Payment-Ticketing Integration
```javascript
// Payment webhook triggers ticket creation
app.post('/payment/webhook', async (req, res) => {
  if (req.body.transaction_status === 'settlement') {
    await fetch(`${TICKETING_SERVICE_URL}/api/v1/tickets`, {
      method: 'POST',
      body: JSON.stringify(ticketData)
    });
  }
});
```

### 3. Marketplace Aggregation
```javascript
// Marketplace aggregates data from all services
const events = await fetch(`${EVENT_SERVICE_URL}/api/v1/events`);
const venues = await fetch(`${VENUE_SERVICE_URL}/api/venues`);
const availability = await fetch(`${TICKETING_SERVICE_URL}/api/v1/tickets/availability`);
```

## 🎫 Ticket Lifecycle States

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│   PENDING   │───►│   ACTIVE     │───►│    USED     │
│ (Payment)   │    │ (Confirmed)  │    │ (Validated) │
└─────────────┘    └──────────────┘    └─────────────┘
                           │
                           ▼
                   ┌──────────────┐
                   │  CANCELLED   │
                   │ (Refunded)   │
                   └──────────────┘
```

## 🔐 Authentication & Authorization Flow

### User Authentication
1. User login via Marketplace/Event frontend
2. JWT token generation
3. Token validation across all services
4. Role-based access control (Customer, Venue Manager, Admin)

### Service-to-Service Auth
```javascript
// Internal service authentication
const serviceToken = jwt.sign(
  { service: 'ticketing', permissions: ['read', 'write'] },
  SERVICE_SECRET
);
```

## 📱 Frontend Integration Points

### Marketplace Frontend
- Event browsing and search
- User registration/login
- Event detail pages with ticket options

### Event Management Frontend
- Event creation and management
- Venue selection and configuration
- Ticket type and pricing setup

### Ticketing Frontend
- Ticket purchase flow
- QR code display and management
- Validation interface for venue staff

### Venue Management Frontend
- Venue configuration and layout
- Seat management
- Entry validation dashboard

## 🔍 Monitoring & Analytics Points

### User Journey Tracking
```javascript
// Track user actions across services
const trackEvent = (userId, action, service, metadata) => {
  analytics.track({
    userId,
    event: action,
    properties: {
      service,
      timestamp: new Date(),
      ...metadata
    }
  });
};
```

### Key Metrics
- **Conversion Rate**: Browse → Purchase
- **Payment Success Rate**: Payment attempts → Successful transactions
- **Validation Rate**: Tickets sold → Tickets validated
- **Service Performance**: Response times, error rates per service

## 🚨 Error Handling & Fallbacks

### Service Unavailability
```javascript
// Graceful degradation when services are down
const getEventWithFallback = async (eventId) => {
  try {
    return await eventService.getEvent(eventId);
  } catch (error) {
    // Return cached data or basic info
    return await cache.get(`event:${eventId}`) || { id: eventId, status: 'unavailable' };
  }
};
```

### Payment Failures
1. Midtrans timeout → Retry mechanism
2. Payment failed → User notification + retry option
3. Partial payment → Manual reconciliation process

### Validation Failures
1. Network issues → Offline validation mode
2. RFID reader failure → QR code fallback
3. Database issues → Local validation cache

## 🎯 Success Criteria

### Technical Metrics
- < 2s page load time for event browsing
- > 99% payment processing availability
- < 1s ticket validation response time
- Zero data loss during service failures

### Business Metrics
- > 95% successful payment completion rate
- < 1% ticket fraud/duplicate validation
- > 90% user satisfaction with booking flow
- Real-time capacity management accuracy

## 🔄 Deployment & Scaling

### Load Balancing Strategy
- Event Service: High read traffic during event announcements
- Payment Service: Burst traffic during ticket releases
- Ticketing Service: Steady validation traffic during events
- Venue Service: Low, consistent admin traffic

### Database Scaling
- Read replicas for event/venue data
- Sharded ticketing data by event_id
- Payment transaction logging with archival strategy

This comprehensive flow ensures a seamless, production-ready event ticketing platform with robust error handling, monitoring, and scalability.