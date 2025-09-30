const express = require('express');
const Ticket = require('../models/Ticket');
const TicketValidation = require('../models/TicketValidation');
const Sale = require('../models/Sale');
const ExternalServices = require('../services/externalServices');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// ================================================================
// SERVICE INTEGRATION ENDPOINTS
// ================================================================

// Event Service Integration
router.get('/events/:eventId/tickets/availability', async (req, res) => {
  try {
    const { eventId } = req.params;
    const { ticketType, venueId } = req.query;

    const availability = await Ticket.getAvailability({
      event_id: eventId,
      ticket_type: ticketType,
      venue_id: venueId
    });

    res.json({
      success: true,
      data: {
        eventId,
        totalCapacity: availability.total_capacity,
        soldTickets: availability.sold_tickets,
        availableTickets: availability.available_tickets,
        ticketTypes: availability.by_type,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get ticket availability',
      error: error.message
    });
  }
});

// Payment Service Integration - Create tickets after successful payment
router.post('/payment/complete', async (req, res) => {
  try {
    const {
      paymentId,
      transactionId,
      eventId,
      venueId,
      userId,
      tickets: ticketOrders,
      paymentAmount,
      currency = 'USD'
    } = req.body;

    if (!paymentId || !transactionId || !eventId || !userId || !ticketOrders) {
      return res.status(400).json({
        success: false,
        message: 'Missing required payment completion data'
      });
    }

    const createdTickets = [];
    const createdSales = [];

    // Create tickets for each order
    for (const order of ticketOrders) {
      const ticketData = {
        event_id: eventId,
        venue_id: venueId || order.venueId,
        seat_id: order.seatId,
        owner_id: userId,
        ticket_type: order.ticketType || 'general',
        price_paid: order.price,
        currency: currency
      };

      const ticket = await Ticket.create(ticketData);
      createdTickets.push(ticket);

      // Create sale record
      const saleData = {
        ticket_id: ticket.id,
        buyer_id: userId,
        amount: order.price,
        currency: currency,
        payment_method: 'midtrans',
        payment_id: paymentId,
        transaction_id: transactionId
      };

      const sale = await Sale.create(saleData);
      createdSales.push(sale);
    }

    // Update event ticket count
    await ExternalServices.updateEventTicketCount(eventId, ticketOrders.length);

    res.status(201).json({
      success: true,
      message: 'Tickets created successfully after payment',
      data: {
        paymentId,
        transactionId,
        tickets: createdTickets,
        sales: createdSales,
        summary: {
          totalTickets: createdTickets.length,
          totalAmount: paymentAmount,
          currency
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create tickets after payment',
      error: error.message
    });
  }
});

// Venue Service Integration - Get venue-specific ticket data
router.get('/venue/:venueId/analytics', async (req, res) => {
  try {
    const { venueId } = req.params;
    const { startDate, endDate } = req.query;

    const analytics = await Ticket.getVenueAnalytics({
      venue_id: venueId,
      start_date: startDate,
      end_date: endDate
    });

    const validationStats = await TicketValidation.getVenueValidationStats({
      venue_id: venueId,
      start_date: startDate,
      end_date: endDate
    });

    res.json({
      success: true,
      data: {
        venueId,
        period: {
          startDate: startDate || 'all-time',
          endDate: endDate || new Date().toISOString().split('T')[0]
        },
        ticketStats: analytics,
        validationStats: validationStats,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get venue analytics',
      error: error.message
    });
  }
});

// Marketplace Service Integration - Get aggregated ticket data
router.get('/marketplace/events', async (req, res) => {
  try {
    const { status, limit = 20, offset = 0 } = req.query;

    // Get events from external service
    const events = await ExternalServices.getEvents({ status, limit, offset });

    // Enhance with ticket availability data
    const eventsWithTickets = await Promise.all(
      events.map(async (event) => {
        try {
          const availability = await Ticket.getAvailability({ event_id: event.id });
          const priceRange = await Ticket.getPriceRange({ event_id: event.id });

          return {
            ...event,
            ticketing: {
              available: availability.available_tickets > 0,
              totalCapacity: availability.total_capacity,
              soldTickets: availability.sold_tickets,
              availableTickets: availability.available_tickets,
              priceRange: {
                min: priceRange.min_price,
                max: priceRange.max_price,
                currency: priceRange.currency
              }
            }
          };
        } catch (error) {
          return {
            ...event,
            ticketing: {
              available: false,
              error: 'Ticketing data unavailable'
            }
          };
        }
      })
    );

    res.json({
      success: true,
      data: {
        events: eventsWithTickets,
        pagination: {
          limit: parseInt(limit),
          offset: parseInt(offset),
          total: events.length
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get marketplace events',
      error: error.message
    });
  }
});

// User Service Integration - Get user's tickets
router.get('/user/:userId/tickets', async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, eventId, limit = 50 } = req.query;

    const tickets = await Ticket.findByOwner(userId, {
      status,
      event_id: eventId,
      limit: parseInt(limit)
    });

    // Enhance with event and venue data
    const enhancedTickets = await Promise.all(
      tickets.map(async (ticket) => {
        try {
          const event = await ExternalServices.getEvent(ticket.event_id);
          const venue = await ExternalServices.getVenue(ticket.venue_id);

          return {
            ...ticket,
            event: event || { id: ticket.event_id, name: 'Unknown Event' },
            venue: venue || { id: ticket.venue_id, name: 'Unknown Venue' }
          };
        } catch (error) {
          return ticket;
        }
      })
    );

    res.json({
      success: true,
      data: {
        userId,
        tickets: enhancedTickets,
        summary: {
          total: tickets.length,
          active: tickets.filter(t => t.status === 'active').length,
          used: tickets.filter(t => t.status === 'used').length,
          cancelled: tickets.filter(t => t.status === 'cancelled').length
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get user tickets',
      error: error.message
    });
  }
});

// Real-time capacity updates for external services
router.post('/events/:eventId/capacity/update', async (req, res) => {
  try {
    const { eventId } = req.params;
    const { action, ticketCount = 1 } = req.body; // action: 'reserve' | 'release' | 'purchase'

    const currentAvailability = await Ticket.getAvailability({ event_id: eventId });

    let updatedAvailability;
    switch (action) {
      case 'reserve':
        // Temporary reservation (could be implemented with Redis/cache)
        updatedAvailability = {
          ...currentAvailability,
          reserved_tickets: (currentAvailability.reserved_tickets || 0) + ticketCount,
          available_tickets: currentAvailability.available_tickets - ticketCount
        };
        break;
      case 'release':
        // Release temporary reservation
        updatedAvailability = {
          ...currentAvailability,
          reserved_tickets: Math.max(0, (currentAvailability.reserved_tickets || 0) - ticketCount),
          available_tickets: currentAvailability.available_tickets + ticketCount
        };
        break;
      case 'purchase':
        // Actual purchase - no change needed as tickets are already created
        updatedAvailability = currentAvailability;
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid action. Use: reserve, release, or purchase'
        });
    }

    res.json({
      success: true,
      data: {
        eventId,
        action,
        ticketCount,
        availability: updatedAvailability,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update capacity',
      error: error.message
    });
  }
});

// Service health check for other services
router.get('/integration/health', async (req, res) => {
  const services = ['event', 'venue', 'user', 'payment'];
  const healthChecks = {};

  for (const service of services) {
    try {
      await ExternalServices.healthCheck(service);
      healthChecks[service] = {
        status: 'healthy',
        lastChecked: new Date().toISOString()
      };
    } catch (error) {
      healthChecks[service] = {
        status: 'unhealthy',
        error: error.message,
        lastChecked: new Date().toISOString()
      };
    }
  }

  const allHealthy = Object.values(healthChecks).every(check => check.status === 'healthy');

  res.status(allHealthy ? 200 : 503).json({
    success: allHealthy,
    service: 'ticketing',
    dependencies: healthChecks,
    timestamp: new Date().toISOString()
  });
});

// Bulk operations for administrative purposes
router.post('/admin/tickets/bulk-update', async (req, res) => {
  try {
    const { eventId, action, filters = {}, updateData = {} } = req.body;

    if (!eventId || !action) {
      return res.status(400).json({
        success: false,
        message: 'eventId and action are required'
      });
    }

    let result;
    switch (action) {
      case 'cancel':
        result = await Ticket.bulkCancel({ event_id: eventId, ...filters });
        break;
      case 'transfer':
        result = await Ticket.bulkTransfer({ event_id: eventId, ...filters }, updateData.newOwnerId);
        break;
      case 'update_status':
        result = await Ticket.bulkUpdateStatus({ event_id: eventId, ...filters }, updateData.status);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid action. Use: cancel, transfer, or update_status'
        });
    }

    res.json({
      success: true,
      message: `Bulk ${action} completed`,
      data: {
        eventId,
        action,
        affectedTickets: result.affectedCount,
        ...result
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: `Bulk ${action} failed`,
      error: error.message
    });
  }
});

module.exports = router;