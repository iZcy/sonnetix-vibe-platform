const TicketValidation = require('../models/TicketValidation');
const Ticket = require('../models/Ticket');
const rfidManager = require('../rfid/rfidManager');
const ExternalServices = require('../services/externalServices');
const { asyncHandler } = require('../middleware/errorHandler');

const validationController = {
  validateTicket: asyncHandler(async (req, res) => {
    const { ticket_id, ticket_number, qr_code, validated_by, rfid_data } = req.body;

    let ticket;

    if (ticket_id) {
      ticket = await Ticket.findById(ticket_id);
    } else if (ticket_number) {
      ticket = await Ticket.findByTicketNumber(ticket_number);
    } else if (qr_code) {
      const qrValidation = await Ticket.validateQRCode(qr_code);
      if (qrValidation.valid) {
        ticket = qrValidation.ticket;
      }
    }

    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    const validationResult = await TicketValidation.validateTicket(
      ticket.id,
      validated_by,
      rfid_data
    );

    const enrichedTickets = await ExternalServices.enrichTicketData([validationResult.ticket]);

    res.json({
      success: validationResult.success,
      message: validationResult.message,
      data: {
        result: validationResult.result,
        ticket: enrichedTickets[0],
        validation_time: new Date()
      }
    });
  }),

  manualValidation: asyncHandler(async (req, res) => {
    const { ticket_identifier, device_id, rfid_data } = req.body;

    const validationResult = await rfidManager.manualValidation(
      ticket_identifier,
      device_id,
      rfid_data
    );

    let enrichedTicket = null;
    if (validationResult.ticket) {
      const enrichedTickets = await ExternalServices.enrichTicketData([validationResult.ticket]);
      enrichedTicket = enrichedTickets[0];
    }

    res.json({
      success: validationResult.success,
      message: validationResult.message,
      data: {
        result: validationResult.result,
        ticket: enrichedTicket,
        validation_time: validationResult.timestamp || new Date()
      }
    });
  }),

  getValidationHistory: asyncHandler(async (req, res) => {
    const options = req.query;
    const history = await TicketValidation.getValidationHistory(options);

    res.json({
      success: true,
      data: history,
      pagination: {
        limit: parseInt(options.limit || 100),
        offset: parseInt(options.offset || 0),
        count: history.length
      }
    });
  }),

  getValidationStatistics: asyncHandler(async (req, res) => {
    const options = req.query;
    const statistics = await TicketValidation.getValidationStatistics(options);

    res.json({
      success: true,
      data: statistics
    });
  }),

  getValidationsByPeriod: asyncHandler(async (req, res) => {
    const { period = 'hour' } = req.query;
    const options = req.query;

    const validations = await TicketValidation.getValidationsByPeriod(period, options);

    res.json({
      success: true,
      data: {
        period,
        validations
      }
    });
  }),

  getRecentValidations: asyncHandler(async (req, res) => {
    const { limit = 10 } = req.query;
    const recent = await TicketValidation.getRecentValidations(parseInt(limit));

    res.json({
      success: true,
      data: recent
    });
  }),

  getRFIDStatus: asyncHandler(async (req, res) => {
    const status = rfidManager.getStatus();

    res.json({
      success: true,
      data: status
    });
  }),

  startRFIDReading: asyncHandler(async (req, res) => {
    await rfidManager.startReading();

    res.json({
      success: true,
      message: 'RFID reading started',
      data: rfidManager.getStatus()
    });
  }),

  stopRFIDReading: asyncHandler(async (req, res) => {
    await rfidManager.stopReading();

    res.json({
      success: true,
      message: 'RFID reading stopped',
      data: rfidManager.getStatus()
    });
  }),

  testRFIDSystem: asyncHandler(async (req, res) => {
    const testResult = await rfidManager.testSystem();

    res.json({
      success: testResult.success,
      message: testResult.success ? 'RFID system test passed' : 'RFID system test failed',
      data: testResult
    });
  }),

  associateRFIDWithTicket: asyncHandler(async (req, res) => {
    const { card_id, ticket_id } = req.body;

    const result = await rfidManager.associateRFIDWithTicket(card_id, ticket_id);

    res.json({
      success: true,
      message: 'RFID card associated with ticket successfully',
      data: result
    });
  }),

  getRFIDMappings: asyncHandler(async (req, res) => {
    const mappings = rfidManager.getMappings();

    res.json({
      success: true,
      data: mappings
    });
  }),

  clearRFIDMappings: asyncHandler(async (req, res) => {
    rfidManager.clearMappings();

    res.json({
      success: true,
      message: 'RFID mappings cleared successfully'
    });
  }),

  getRFIDValidationHistory: asyncHandler(async (req, res) => {
    const { limit = 50 } = req.query;
    const history = await rfidManager.getValidationHistory(parseInt(limit));

    res.json({
      success: true,
      data: history
    });
  }),

  validateTicketByRFID: asyncHandler(async (req, res) => {
    const { card_id, device_id } = req.body;

    try {
      const cardData = {
        cardId: card_id,
        timestamp: Date.now(),
        formatted: card_id
      };

      const ticket = await rfidManager.findTicketByRFID(card_id);

      if (!ticket) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'No ticket associated with this RFID card'
        });
      }

      const validationResult = await rfidManager.validateTicketWithRFID(ticket, cardData);

      let enrichedTicket = null;
      if (validationResult.ticket) {
        const enrichedTickets = await ExternalServices.enrichTicketData([validationResult.ticket]);
        enrichedTicket = enrichedTickets[0];
      }

      res.json({
        success: validationResult.success,
        message: validationResult.message,
        data: {
          result: validationResult.result,
          ticket: enrichedTicket,
          card_data: cardData,
          validation_time: validationResult.timestamp
        }
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Validation Error',
        message: error.message
      });
    }
  })
};

module.exports = validationController;