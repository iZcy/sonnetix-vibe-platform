const RFIDReader = require('./rfidReader');
const Ticket = require('../models/Ticket');
const TicketValidation = require('../models/TicketValidation');
const EventEmitter = require('events');

class RFIDManager extends EventEmitter {
  constructor() {
    super();
    this.reader = null;
    this.isActive = false;
    this.validationQueue = [];
    this.processing = false;
    this.rfidToTicketMap = new Map();
  }

  async initialize() {
    try {
      this.reader = new RFIDReader();

      this.reader.on('cardRead', async (cardData) => {
        await this.handleCardRead(cardData);
      });

      this.reader.on('invalidCard', (data) => {
        this.emit('invalidCard', data);
        console.log('Invalid RFID card detected:', data.error);
      });

      this.reader.on('error', (error) => {
        this.emit('error', error);
        console.error('RFID Reader error:', error);
      });

      this.reader.on('disconnected', () => {
        this.emit('disconnected');
        console.log('RFID Reader disconnected');
      });

      await this.reader.connect();
      console.log('✅ RFID Manager initialized successfully');

      return true;
    } catch (error) {
      console.error('Failed to initialize RFID Manager:', error);
      throw error;
    }
  }

  async handleCardRead(cardData) {
    try {
      console.log(`Processing RFID card: ${cardData.formatted}`);

      const validation = await this.reader.validateCard(cardData);

      if (!validation.success) {
        this.emit('validationFailed', {
          cardData,
          error: validation.error,
          details: validation.details
        });
        return;
      }

      const ticket = await this.findTicketByRFID(cardData.cardId);

      if (!ticket) {
        this.emit('ticketNotFound', {
          cardId: cardData.cardId,
          timestamp: cardData.timestamp
        });

        await TicketValidation.create({
          ticket_id: null,
          validated_by: `rfid_${cardData.cardId}`,
          result: 'invalid',
          notes: `RFID card not associated with any ticket: ${cardData.cardId}`
        });

        return;
      }

      const validationResult = await this.validateTicketWithRFID(ticket, cardData);
      this.emit('ticketValidated', validationResult);

    } catch (error) {
      console.error('Error handling card read:', error);
      this.emit('error', error);
    }
  }

  async findTicketByRFID(cardId) {
    try {
      const cachedTicketId = this.rfidToTicketMap.get(cardId);
      if (cachedTicketId) {
        return await Ticket.findById(cachedTicketId);
      }

      const query = `
        SELECT t.* FROM tickets t
        WHERE t.qr_code LIKE '%${cardId}%'
        OR t.ticket_number LIKE '%${cardId.substring(-8)}%'
        LIMIT 1
      `;

      return null;
    } catch (error) {
      console.error('Error finding ticket by RFID:', error);
      return null;
    }
  }

  async associateRFIDWithTicket(cardId, ticketId) {
    try {
      const ticket = await Ticket.findById(ticketId);
      if (!ticket) {
        throw new Error('Ticket not found');
      }

      this.rfidToTicketMap.set(cardId, ticketId);

      console.log(`Associated RFID ${cardId} with ticket ${ticketId}`);

      return {
        success: true,
        cardId,
        ticketId,
        ticket
      };

    } catch (error) {
      console.error('Error associating RFID with ticket:', error);
      throw error;
    }
  }

  async validateTicketWithRFID(ticket, cardData) {
    try {
      const deviceId = `rfid_reader_${process.env.RFID_DEVICE_ID || 'default'}`;

      const validationResult = await TicketValidation.validateTicket(
        ticket.id,
        deviceId,
        {
          cardId: cardData.cardId,
          timestamp: cardData.timestamp,
          formatted: cardData.formatted
        }
      );

      return {
        ...validationResult,
        cardData,
        ticket,
        timestamp: new Date()
      };

    } catch (error) {
      console.error('Error validating ticket with RFID:', error);

      await TicketValidation.create({
        ticket_id: ticket.id,
        validated_by: `rfid_reader_${process.env.RFID_DEVICE_ID || 'default'}`,
        result: 'invalid',
        notes: `Validation error: ${error.message}`
      });

      return {
        success: false,
        result: 'invalid',
        message: 'Validation failed due to system error',
        ticket,
        cardData,
        error: error.message
      };
    }
  }

  async manualValidation(ticketIdentifier, deviceId, rfidData = null) {
    try {
      let ticket;

      if (ticketIdentifier.length === 36) {
        ticket = await Ticket.findById(ticketIdentifier);
      } else if (ticketIdentifier.startsWith('TKT-')) {
        ticket = await Ticket.findByTicketNumber(ticketIdentifier);
      } else {
        const qrValidation = await Ticket.validateQRCode(ticketIdentifier);
        if (qrValidation.valid) {
          ticket = qrValidation.ticket;
        }
      }

      if (!ticket) {
        return {
          success: false,
          result: 'invalid',
          message: 'Ticket not found'
        };
      }

      const validationResult = await TicketValidation.validateTicket(
        ticket.id,
        deviceId,
        rfidData
      );

      return {
        ...validationResult,
        ticket,
        timestamp: new Date()
      };

    } catch (error) {
      console.error('Manual validation error:', error);
      throw error;
    }
  }

  async startReading() {
    try {
      if (!this.reader || !this.reader.isConnected) {
        await this.initialize();
      }

      this.reader.startReading();
      this.isActive = true;

      console.log('🔄 RFID validation started');
      this.emit('readingStarted');

      return true;
    } catch (error) {
      console.error('Failed to start RFID reading:', error);
      throw error;
    }
  }

  async stopReading() {
    try {
      if (this.reader) {
        this.reader.stopReading();
      }

      this.isActive = false;
      console.log('⏹️  RFID validation stopped');
      this.emit('readingStopped');

      return true;
    } catch (error) {
      console.error('Error stopping RFID reading:', error);
      throw error;
    }
  }

  async shutdown() {
    try {
      await this.stopReading();

      if (this.reader) {
        await this.reader.disconnect();
      }

      this.rfidToTicketMap.clear();
      console.log('RFID Manager shutdown complete');

    } catch (error) {
      console.error('Error during RFID Manager shutdown:', error);
      throw error;
    }
  }

  getStatus() {
    return {
      active: this.isActive,
      reader: this.reader ? this.reader.getStatus() : null,
      queueSize: this.validationQueue.length,
      mappedCards: this.rfidToTicketMap.size,
      processing: this.processing
    };
  }

  async testSystem() {
    try {
      if (!this.reader) {
        await this.initialize();
      }

      const readerTest = await this.reader.testConnection();

      return {
        success: readerTest.success,
        manager: this.getStatus(),
        reader: readerTest,
        timestamp: new Date()
      };

    } catch (error) {
      return {
        success: false,
        error: error.message,
        manager: this.getStatus(),
        timestamp: new Date()
      };
    }
  }

  clearMappings() {
    this.rfidToTicketMap.clear();
    console.log('RFID to ticket mappings cleared');
  }

  getMappings() {
    return Array.from(this.rfidToTicketMap.entries()).map(([cardId, ticketId]) => ({
      cardId,
      ticketId
    }));
  }

  async getValidationHistory(limit = 50) {
    return await TicketValidation.getValidationHistory({
      validated_by: `rfid_reader_%`,
      limit
    });
  }
}

module.exports = new RFIDManager();