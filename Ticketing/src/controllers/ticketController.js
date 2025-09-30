const Ticket = require('../models/Ticket');
const Sale = require('../models/Sale');
const ExternalServices = require('../services/externalServices');
const { asyncHandler } = require('../middleware/errorHandler');

const ticketController = {
  createTicket: asyncHandler(async (req, res) => {
    const { event_id, venue_id } = req.body;

    await ExternalServices.validateEventAndVenue(event_id, venue_id);

    const ticket = await Ticket.create(req.body);

    const sale = await Sale.create({
      ticket_id: ticket.id,
      buyer_id: req.body.owner_id,
      amount: req.body.price_paid,
      currency: req.body.currency || 'IDR'
    });

    await ExternalServices.updateEventTicketCount(event_id, 1);

    const enrichedTickets = await ExternalServices.enrichTicketData([ticket]);

    res.status(201).json({
      success: true,
      message: 'Ticket created successfully',
      data: {
        ticket: enrichedTickets[0],
        sale
      }
    });
  }),

  bulkCreateTickets: asyncHandler(async (req, res) => {
    const { event_id, venue_id, tickets } = req.body;

    await ExternalServices.validateEventAndVenue(event_id, venue_id);

    const createdTickets = [];
    const createdSales = [];

    for (const ticketData of tickets) {
      const ticket = await Ticket.create({
        event_id,
        venue_id,
        ...ticketData
      });

      const sale = await Sale.create({
        ticket_id: ticket.id,
        buyer_id: ticketData.owner_id,
        amount: ticketData.price_paid,
        currency: ticketData.currency || 'IDR'
      });

      createdTickets.push(ticket);
      createdSales.push(sale);
    }

    await ExternalServices.updateEventTicketCount(event_id, tickets.length);

    const enrichedTickets = await ExternalServices.enrichTicketData(createdTickets);

    res.status(201).json({
      success: true,
      message: `${tickets.length} tickets created successfully`,
      data: {
        tickets: enrichedTickets,
        sales: createdSales
      }
    });
  }),

  getTickets: asyncHandler(async (req, res) => {
    const { limit, offset, status, event_id, owner_id } = req.query;

    let tickets;

    if (event_id) {
      tickets = await Ticket.findByEvent(event_id, { limit, offset, status });
    } else if (owner_id) {
      tickets = await Ticket.findByOwner(owner_id, { limit, offset, status });
    } else {
      const query = `
        SELECT * FROM tickets
        ${status ? 'WHERE status = $3' : ''}
        ORDER BY created_at DESC
        LIMIT $1 OFFSET $2
      `;
      const values = [limit, offset];
      if (status) values.push(status);

      const pool = require('../config/database');
      const result = await pool.query(query, values);
      tickets = result.rows;
    }

    const enrichedTickets = await ExternalServices.enrichTicketData(tickets);

    res.json({
      success: true,
      data: enrichedTickets,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        count: tickets.length
      }
    });
  }),

  getTicketById: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    const enrichedTickets = await ExternalServices.enrichTicketData([ticket]);

    res.json({
      success: true,
      data: enrichedTickets[0]
    });
  }),

  getTicketByNumber: asyncHandler(async (req, res) => {
    const { ticket_number } = req.params;
    const ticket = await Ticket.findByTicketNumber(ticket_number);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    const enrichedTickets = await ExternalServices.enrichTicketData([ticket]);

    res.json({
      success: true,
      data: enrichedTickets[0]
    });
  }),

  updateTicket: asyncHandler(async (req, res) => {
    const { id } = req.params;

    const existingTicket = await Ticket.findById(id);
    if (!existingTicket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    const updatedTicket = await Ticket.update(id, req.body);

    const enrichedTickets = await ExternalServices.enrichTicketData([updatedTicket]);

    res.json({
      success: true,
      message: 'Ticket updated successfully',
      data: enrichedTickets[0]
    });
  }),

  deleteTicket: asyncHandler(async (req, res) => {
    const { id } = req.params;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    if (ticket.status === 'used') {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'Cannot delete used ticket'
      });
    }

    await Ticket.delete(id);

    await ExternalServices.updateEventTicketCount(ticket.event_id, -1);

    res.json({
      success: true,
      message: 'Ticket deleted successfully'
    });
  }),

  transferTicket: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { new_owner_id } = req.body;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    if (ticket.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: `Cannot transfer ${ticket.status} ticket`
      });
    }

    await ExternalServices.getUserDetails(new_owner_id);

    const transferredTicket = await Ticket.transfer(id, new_owner_id);

    if (!transferredTicket) {
      return res.status(400).json({
        success: false,
        error: 'Transfer Failed',
        message: 'Ticket transfer failed'
      });
    }

    const enrichedTickets = await ExternalServices.enrichTicketData([transferredTicket]);

    res.json({
      success: true,
      message: 'Ticket transferred successfully',
      data: enrichedTickets[0]
    });
  }),

  cancelTicket: asyncHandler(async (req, res) => {
    const { id } = req.params;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    if (ticket.status === 'used') {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'Cannot cancel used ticket'
      });
    }

    if (ticket.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'Ticket already cancelled'
      });
    }

    const cancelledTicket = await Ticket.cancel(id);

    await ExternalServices.updateEventTicketCount(ticket.event_id, -1);

    const enrichedTickets = await ExternalServices.enrichTicketData([cancelledTicket]);

    res.json({
      success: true,
      message: 'Ticket cancelled successfully',
      data: enrichedTickets[0]
    });
  }),

  validateQRCode: asyncHandler(async (req, res) => {
    const { qr_code } = req.body;

    const validation = await Ticket.validateQRCode(qr_code);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: 'Invalid QR Code',
        message: validation.error
      });
    }

    const enrichedTickets = await ExternalServices.enrichTicketData([validation.ticket]);

    res.json({
      success: true,
      message: 'QR Code valid',
      data: {
        ticket: enrichedTickets[0],
        valid: true
      }
    });
  }),

  getTicketStatistics: asyncHandler(async (req, res) => {
    const { event_id } = req.params;

    if (event_id) {
      await ExternalServices.getEventDetails(event_id);
    }

    const stats = await Ticket.getStatistics(event_id);

    res.json({
      success: true,
      data: {
        event_id,
        statistics: stats
      }
    });
  }),

  getTicketsByOwner: asyncHandler(async (req, res) => {
    const { owner_id } = req.params;
    const { limit, offset, status } = req.query;

    await ExternalServices.getUserDetails(owner_id);

    const tickets = await Ticket.findByOwner(owner_id, { limit, offset, status });
    const enrichedTickets = await ExternalServices.enrichTicketData(tickets);

    res.json({
      success: true,
      data: enrichedTickets,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        count: tickets.length
      }
    });
  }),

  getTicketsByEvent: asyncHandler(async (req, res) => {
    const { event_id } = req.params;
    const { limit, offset, status } = req.query;

    await ExternalServices.getEventDetails(event_id);

    const tickets = await Ticket.findByEvent(event_id, { limit, offset, status });
    const enrichedTickets = await ExternalServices.enrichTicketData(tickets);

    res.json({
      success: true,
      data: enrichedTickets,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        count: tickets.length
      }
    });
  }),

  generateQRCode: asyncHandler(async (req, res) => {
    const { id } = req.params;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    // Generate QR Code using the qrcode library
    const QRCode = require('qrcode');

    try {
      // Create QR code data with ticket information
      const qrData = {
        ticketId: ticket.id,
        ticketNumber: ticket.ticket_number,
        eventId: ticket.event_id,
        ownerId: ticket.owner_id,
        qrCode: ticket.qr_code,
        timestamp: new Date().toISOString()
      };

      // Generate QR code as base64 image
      const qrCodeImage = await QRCode.toDataURL(JSON.stringify(qrData), {
        type: 'image/png',
        quality: 0.92,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        width: 200
      });

      // Remove the data URL prefix to get just the base64 data
      const base64Data = qrCodeImage.replace(/^data:image\/png;base64,/, '');

      res.json({
        success: true,
        data: {
          ticket_id: ticket.id,
          ticket_number: ticket.ticket_number,
          qr_code: base64Data,
          format: 'base64_png',
          size: '200x200'
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Failed to generate QR code'
      });
    }
  })
};

module.exports = ticketController;