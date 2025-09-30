const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const path = require('path');
require('dotenv').config();

const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const pool = require('./config/database');
const rfidManager = require('./rfid/rfidManager');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(helmet({
  contentSecurityPolicy: false // Allow inline styles and scripts for the demo
}));
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));

app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files
app.use(express.static(path.join(__dirname, '../public')));

app.use('/api/v1', routes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'SonneTix Ticketing Management Service with RFID Support',
    version: '1.0.0',
    features: [
      'Ticket Creation & Management',
      'RFID Card Validation',
      'QR Code Generation & Validation',
      'Sales Tracking & Reporting',
      'Real-time Ticket Validation',
      'Inter-service Communication',
      'Event & Venue Integration'
    ],
    endpoints: {
      tickets: '/api/v1/tickets',
      validations: '/api/v1/validations',
      sales: '/api/v1/sales',
      health: '/api/v1/health',
      status: '/api/v1/status',
      docs: '/api/v1/docs'
    }
  });
});

app.get('/api/v1/docs', (req, res) => {
  res.json({
    success: true,
    service: 'Ticketing Management Service',
    version: '1.0.0',
    description: 'Complete ticketing solution with RFID support for event management',
    features: {
      ticket_management: 'Create, update, transfer, and cancel tickets',
      rfid_validation: 'Real-time RFID card-based ticket validation',
      qr_codes: 'Generate and validate secure QR codes for tickets',
      sales_tracking: 'Track sales, refunds, and generate reports',
      external_integration: 'Integration with Event, Venue, and User services'
    },
    endpoints: [
      {
        group: 'Tickets',
        routes: [
          { method: 'POST', path: '/api/v1/tickets', description: 'Create a new ticket' },
          { method: 'POST', path: '/api/v1/tickets/bulk', description: 'Create multiple tickets' },
          { method: 'GET', path: '/api/v1/tickets', description: 'Get all tickets with filters' },
          { method: 'GET', path: '/api/v1/tickets/:id', description: 'Get ticket by ID' },
          { method: 'GET', path: '/api/v1/tickets/number/:ticket_number', description: 'Get ticket by number' },
          { method: 'GET', path: '/api/v1/tickets/owner/:owner_id', description: 'Get tickets by owner' },
          { method: 'GET', path: '/api/v1/tickets/event/:event_id', description: 'Get tickets by event' },
          { method: 'PUT', path: '/api/v1/tickets/:id', description: 'Update ticket' },
          { method: 'DELETE', path: '/api/v1/tickets/:id', description: 'Delete ticket' },
          { method: 'POST', path: '/api/v1/tickets/:id/transfer', description: 'Transfer ticket ownership' },
          { method: 'POST', path: '/api/v1/tickets/:id/cancel', description: 'Cancel ticket' },
          { method: 'POST', path: '/api/v1/tickets/validate/qr', description: 'Validate QR code' }
        ]
      },
      {
        group: 'Validations',
        routes: [
          { method: 'POST', path: '/api/v1/validations/validate', description: 'Validate ticket manually' },
          { method: 'POST', path: '/api/v1/validations/manual', description: 'Manual ticket validation' },
          { method: 'GET', path: '/api/v1/validations/history', description: 'Get validation history' },
          { method: 'GET', path: '/api/v1/validations/statistics', description: 'Get validation statistics' },
          { method: 'GET', path: '/api/v1/validations/recent', description: 'Get recent validations' },
          { method: 'GET', path: '/api/v1/validations/rfid/status', description: 'Get RFID system status' },
          { method: 'POST', path: '/api/v1/validations/rfid/start', description: 'Start RFID reading' },
          { method: 'POST', path: '/api/v1/validations/rfid/stop', description: 'Stop RFID reading' },
          { method: 'POST', path: '/api/v1/validations/rfid/test', description: 'Test RFID system' },
          { method: 'POST', path: '/api/v1/validations/rfid/validate', description: 'Validate via RFID' }
        ]
      },
      {
        group: 'Sales',
        routes: [
          { method: 'POST', path: '/api/v1/sales', description: 'Create a sale record' },
          { method: 'GET', path: '/api/v1/sales', description: 'Get all sales' },
          { method: 'GET', path: '/api/v1/sales/:id', description: 'Get sale by ID' },
          { method: 'GET', path: '/api/v1/sales/buyer/:buyer_id', description: 'Get sales by buyer' },
          { method: 'GET', path: '/api/v1/sales/event/:event_id', description: 'Get sales by event' },
          { method: 'POST', path: '/api/v1/sales/:id/refund', description: 'Refund a sale' },
          { method: 'GET', path: '/api/v1/sales/reports/sales', description: 'Generate sales report' },
          { method: 'GET', path: '/api/v1/sales/reports/revenue', description: 'Generate revenue report' }
        ]
      }
    ],
    rfid_integration: {
      description: 'Real-time RFID card validation system',
      features: [
        'Automatic card detection and validation',
        'Card-to-ticket association',
        'Real-time validation logging',
        'Device management and monitoring'
      ],
      configuration: {
        port: process.env.RFID_PORT || '/dev/ttyUSB0',
        baudrate: process.env.RFID_BAUDRATE || '9600',
        timeout: process.env.RFID_TIMEOUT || '5000ms'
      }
    }
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

async function testDatabaseConnection() {
  try {
    await pool.query('SELECT datetime("now")');
    console.log('✅ Database connection successful');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
}

async function initializeRFIDSystem() {
  try {
    console.log('🔄 Initializing RFID system...');
    await rfidManager.initialize();
    console.log('✅ RFID system initialized');

    rfidManager.on('ticketValidated', (result) => {
      console.log(`✅ Ticket validated via RFID: ${result.ticket.ticket_number}`);
    });

    rfidManager.on('ticketNotFound', (data) => {
      console.log(`❌ RFID card not associated with ticket: ${data.cardId}`);
    });

    rfidManager.on('validationFailed', (data) => {
      console.log(`❌ RFID validation failed: ${data.error}`);
    });

    rfidManager.on('error', (error) => {
      console.error('🔥 RFID Error:', error.message);
    });

  } catch (error) {
    console.warn('⚠️  RFID system initialization failed:', error.message);
    console.warn('📝 RFID features will be disabled. Manual validation still available.');
  }
}

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await rfidManager.shutdown();
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await rfidManager.shutdown();
  await pool.end();
  process.exit(0);
});

async function startServer() {
  try {
    await testDatabaseConnection();
    await initializeRFIDSystem();

    app.listen(PORT, () => {
      console.log('🎫 =====================================');
      console.log('🎫 SonneTix Ticketing Service Started');
      console.log('🎫 =====================================');
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📖 API Documentation: http://localhost:${PORT}/api/v1/docs`);
      console.log(`❤️  Health Check: http://localhost:${PORT}/api/v1/health`);
      console.log(`📊 Service Status: http://localhost:${PORT}/api/v1/status`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log('🎫 =====================================');
      console.log('🔧 Features:');
      console.log('   ✓ Ticket Management');
      console.log('   ✓ RFID Validation');
      console.log('   ✓ QR Code Generation');
      console.log('   ✓ Sales Tracking');
      console.log('   ✓ External Service Integration');
      console.log('🎫 =====================================');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;