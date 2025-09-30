const express = require('express');
const ticketRoutes = require('./ticketRoutes');
const validationRoutes = require('./validationRoutes');
const saleRoutes = require('./saleRoutes');
const integrationRoutes = require('./integrationRoutes');
const ExternalServices = require('../services/externalServices');
const rfidManager = require('../rfid/rfidManager');
const Ticket = require('../models/Ticket');
const TicketValidation = require('../models/TicketValidation');
const axios = require('axios');

const router = express.Router();

router.use('/tickets', ticketRoutes);
router.use('/validations', validationRoutes);
router.use('/sales', saleRoutes);
router.use('/integration', integrationRoutes);

router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'Ticketing Service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    rfid: rfidManager.getStatus(),
    cache: ExternalServices.getCacheStats()
  });
});

router.get('/status', (req, res) => {
  res.json({
    success: true,
    service: 'SonneTix Ticketing Service',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    timestamp: new Date().toISOString(),
    features: {
      rfid_validation: true,
      qr_code_generation: true,
      ticket_management: true,
      sales_tracking: true,
      external_service_integration: true
    },
    rfid_status: rfidManager.getStatus(),
    cache_stats: ExternalServices.getCacheStats()
  });
});

router.delete('/cache', (req, res) => {
  const { type, id } = req.query;
  ExternalServices.clearCache(type, id);

  res.json({
    success: true,
    message: type && id ? `Cache cleared for ${type}_${id}` : 'All cache cleared'
  });
});

// Analytics endpoints
router.get('/analytics/stats', async (req, res) => {
  try {
    const stats = await TicketValidation.getValidationStatistics();
    const tickets = await Ticket.getTicketStatistics();

    res.json({
      success: true,
      data: {
        ...stats,
        ...tickets
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to load analytics',
      error: error.message
    });
  }
});

// RFID management endpoints
router.post('/rfid/map', async (req, res) => {
  try {
    const { ticket_id, rfid_card_id } = req.body;

    if (!ticket_id || !rfid_card_id) {
      return res.status(400).json({
        success: false,
        message: 'ticket_id and rfid_card_id are required'
      });
    }

    const result = await rfidManager.mapCardToTicket(rfid_card_id, ticket_id);

    res.json({
      success: true,
      message: 'RFID card mapped successfully',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to map RFID card',
      error: error.message
    });
  }
});

router.get('/validate/history', async (req, res) => {
  try {
    const { limit = 25, offset = 0 } = req.query;
    const history = await TicketValidation.getValidationHistory({
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to load validation history',
      error: error.message
    });
  }
});

// Demo ticket creation endpoint (bypasses external service validation)
router.post('/demo/tickets', async (req, res) => {
  try {
    const ticketData = {
      event_id: req.body.event_id || '550e8400-e29b-41d4-a716-446655440000',
      venue_id: req.body.venue_id || '550e8400-e29b-41d4-a716-446655440001',
      owner_id: req.body.owner_id || '550e8400-e29b-41d4-a716-446655440002',
      ticket_type: req.body.ticket_type || 'general',
      price_paid: req.body.price_paid || req.body.price || 25.00,
      currency: req.body.currency || 'USD'
    };

    const ticket = await Ticket.create(ticketData);

    const qrCode = await ticket.generateQRCode();

    res.status(201).json({
      success: true,
      message: 'Demo ticket created successfully',
      data: {
        ticket: ticket,
        qr_code: qrCode
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create demo ticket',
      error: error.message
    });
  }
});

// AI Agent Proxy Endpoints
router.post('/agent/chat', async (req, res) => {
  try {
    const { message, context, sessionId, userId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    // Enhance context with ticketing-specific data
    const enhancedContext = {
      ...context,
      service: 'ticketing',
      ticketingData: await getTicketingContextData(),
      availableActions: [
        'search_tickets',
        'validate_ticket',
        'create_ticket',
        'transfer_ticket',
        'cancel_ticket',
        'rfid_status',
        'validation_history',
        'ticket_statistics'
      ]
    };

    // Forward request to AgentAI service
    const agentResponse = await axios.post(`${process.env.AGENT_AI_URL || 'http://localhost:3002'}/api/agent/chat`, {
      message,
      context: enhancedContext,
      sessionId,
      userId
    }, {
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    res.json(agentResponse.data);

  } catch (error) {
    console.error('AI Agent proxy error:', error.message);

    // Fallback response if AgentAI is unavailable
    res.json({
      success: true,
      data: {
        message: "I'm currently having trouble connecting to the AI service. However, I can still help you with basic ticketing information. You can use the dashboard to manage tickets, view validation history, and check RFID status.",
        intent: 'fallback',
        actions: ['use_dashboard'],
        sessionId: sessionId || 'fallback-session',
        timestamp: new Date().toISOString()
      }
    });
  }
});

router.post('/agent/speech', async (req, res) => {
  try {
    const { text, language } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Text is required for speech synthesis'
      });
    }

    // Forward to AgentAI speech synthesis
    const response = await axios.post(`${process.env.AGENT_AI_URL || 'http://localhost:3002'}/api/agent/speech`, {
      text,
      language: language || 'en-US'
    }, {
      timeout: 30000,
      responseType: 'stream'
    });

    res.set('Content-Type', 'audio/mpeg');
    response.data.pipe(res);

  } catch (error) {
    console.error('Speech synthesis proxy error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Speech synthesis service unavailable',
      error: error.message
    });
  }
});

// Helper function to get ticketing context data
async function getTicketingContextData() {
  try {
    const [stats, recentValidations, rfidStatus] = await Promise.all([
      Ticket.getTicketStatistics(),
      TicketValidation.getValidationHistory({ limit: 5 }),
      Promise.resolve(rfidManager.getStatus())
    ]);

    return {
      statistics: stats,
      recentValidations: recentValidations,
      rfidStatus: rfidStatus,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error getting ticketing context:', error.message);
    return {
      error: 'Unable to fetch current ticketing data',
      timestamp: new Date().toISOString()
    };
  }
}

// Add a simple docs endpoint
router.get('/docs', (req, res) => {
  res.json({
    success: true,
    message: 'SonneTix Ticketing API Documentation',
    version: '1.0.0',
    endpoints: {
      'GET /health': 'Health check',
      'GET /status': 'Service status with detailed information',
      'POST /tickets': 'Create a new ticket',
      'GET /tickets': 'Get tickets (supports query filters)',
      'GET /tickets/:id': 'Get specific ticket',
      'GET /tickets/:id/qr': 'Generate QR code for ticket',
      'POST /validate/qr': 'Validate ticket using QR code',
      'POST /validate/rfid': 'Validate ticket using RFID card',
      'GET /validate/history': 'Get validation history',
      'POST /rfid/map': 'Map RFID card to ticket',
      'GET /analytics/stats': 'Get analytics and statistics',
      'DELETE /cache': 'Clear service cache',
      'POST /agent/chat': 'AI chat assistant (proxy to AgentAI)',
      'POST /agent/speech': 'Text-to-speech synthesis (proxy to AgentAI)'
    },
    features: [
      'RFID card validation',
      'QR code generation and validation',
      'Ticket lifecycle management',
      'Real-time validation tracking',
      'Analytics and reporting',
      'External service integration',
      'AI-powered assistance'
    ]
  });
});

module.exports = router;