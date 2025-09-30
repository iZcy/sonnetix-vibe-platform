const express = require('express');
const ticketController = require('../controllers/ticketController');
const { validate, rateLimiter } = require('../middleware/validation');
const {
  createTicketSchema,
  updateTicketSchema,
  transferTicketSchema,
  bulkCreateTicketsSchema,
  queryParamsSchema
} = require('../validators/ticketValidators');

const router = express.Router();

router.post('/',
  rateLimiter(50, 60000),
  validate(createTicketSchema, 'body'),
  ticketController.createTicket
);

router.post('/bulk',
  rateLimiter(10, 60000),
  validate(bulkCreateTicketsSchema, 'body'),
  ticketController.bulkCreateTickets
);

router.get('/',
  validate(queryParamsSchema, 'query'),
  ticketController.getTickets
);

router.get('/owner/:owner_id',
  validate(queryParamsSchema, 'query'),
  ticketController.getTicketsByOwner
);

router.get('/event/:event_id',
  validate(queryParamsSchema, 'query'),
  ticketController.getTicketsByEvent
);

router.get('/event/:event_id/statistics',
  ticketController.getTicketStatistics
);

router.get('/number/:ticket_number',
  ticketController.getTicketByNumber
);

router.get('/:id',
  ticketController.getTicketById
);

router.put('/:id',
  validate(updateTicketSchema, 'body'),
  ticketController.updateTicket
);

router.delete('/:id',
  ticketController.deleteTicket
);

router.post('/:id/transfer',
  validate(transferTicketSchema, 'body'),
  ticketController.transferTicket
);

router.post('/:id/cancel',
  ticketController.cancelTicket
);

router.get('/:id/qr',
  ticketController.generateQRCode
);

router.post('/validate/qr',
  ticketController.validateQRCode
);

module.exports = router;