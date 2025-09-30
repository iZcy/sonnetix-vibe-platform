const express = require('express');
const validationController = require('../controllers/validationController');
const { validate, rateLimiter, requireRFIDAccess } = require('../middleware/validation');
const { validateTicketSchema } = require('../validators/ticketValidators');
const {
  validationHistorySchema,
  validationStatsSchema,
  validationsByPeriodSchema
} = require('../validators/validationValidators');

const router = express.Router();

router.post('/validate',
  rateLimiter(100, 60000),
  validate(validateTicketSchema, 'body'),
  validationController.validateTicket
);

router.post('/manual',
  rateLimiter(50, 60000),
  validationController.manualValidation
);

router.get('/history',
  validate(validationHistorySchema, 'query'),
  validationController.getValidationHistory
);

router.get('/statistics',
  validate(validationStatsSchema, 'query'),
  validationController.getValidationStatistics
);

router.get('/by-period',
  validate(validationsByPeriodSchema, 'query'),
  validationController.getValidationsByPeriod
);

router.get('/recent',
  validationController.getRecentValidations
);

router.get('/rfid/status',
  validationController.getRFIDStatus
);

router.post('/rfid/start',
  requireRFIDAccess,
  validationController.startRFIDReading
);

router.post('/rfid/stop',
  requireRFIDAccess,
  validationController.stopRFIDReading
);

router.post('/rfid/test',
  requireRFIDAccess,
  validationController.testRFIDSystem
);

router.post('/rfid/associate',
  requireRFIDAccess,
  validationController.associateRFIDWithTicket
);

router.get('/rfid/mappings',
  validationController.getRFIDMappings
);

router.delete('/rfid/mappings',
  requireRFIDAccess,
  validationController.clearRFIDMappings
);

router.get('/rfid/history',
  validationController.getRFIDValidationHistory
);

router.post('/rfid/validate',
  requireRFIDAccess,
  rateLimiter(200, 60000),
  validationController.validateTicketByRFID
);

module.exports = router;