const Sale = require('../models/Sale');
const Ticket = require('../models/Ticket');
const ExternalServices = require('../services/externalServices');
const { asyncHandler } = require('../middleware/errorHandler');

const saleController = {
  createSale: asyncHandler(async (req, res) => {
    const { ticket_id, buyer_id } = req.body;

    const ticket = await Ticket.findById(ticket_id);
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
        message: `Cannot create sale for ${ticket.status} ticket`
      });
    }

    await ExternalServices.getUserDetails(buyer_id);

    const sale = await Sale.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Sale created successfully',
      data: sale
    });
  }),

  getSales: asyncHandler(async (req, res) => {
    const { limit, offset, buyer_id, status } = req.query;

    let sales;

    if (buyer_id) {
      sales = await Sale.findByBuyer(buyer_id, { limit, offset, status });
    } else {
      const pool = require('../config/database');
      let query = `
        SELECT s.*, t.ticket_number, t.event_id, t.venue_id
        FROM sales s
        JOIN tickets t ON s.ticket_id = t.id
      `;
      const values = [];
      let paramCount = 1;

      if (status) {
        query += ` WHERE s.status = $${paramCount}`;
        values.push(status);
        paramCount++;
      }

      query += ` ORDER BY s.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
      values.push(limit, offset);

      const result = await pool.query(query, values);
      sales = result.rows;
    }

    res.json({
      success: true,
      data: sales,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        count: sales.length
      }
    });
  }),

  getSaleById: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const sale = await Sale.findById(id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Sale not found'
      });
    }

    res.json({
      success: true,
      data: sale
    });
  }),

  getSalesByBuyer: asyncHandler(async (req, res) => {
    const { buyer_id } = req.params;
    const { limit, offset, status } = req.query;

    await ExternalServices.getUserDetails(buyer_id);

    const sales = await Sale.findByBuyer(buyer_id, { limit, offset, status });

    res.json({
      success: true,
      data: sales,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        count: sales.length
      }
    });
  }),

  getSalesByTicket: asyncHandler(async (req, res) => {
    const { ticket_id } = req.params;

    const ticket = await Ticket.findById(ticket_id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Ticket not found'
      });
    }

    const sales = await Sale.findByTicket(ticket_id);

    res.json({
      success: true,
      data: sales
    });
  }),

  refundSale: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;

    const sale = await Sale.findById(id);
    if (!sale) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Sale not found'
      });
    }

    if (sale.status === 'refunded') {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'Sale already refunded'
      });
    }

    const ticket = await Ticket.findById(sale.ticket_id);
    if (ticket && ticket.status === 'used') {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'Cannot refund sale for used ticket'
      });
    }

    const refundedSale = await Sale.refund(id, reason);

    if (!refundedSale) {
      return res.status(400).json({
        success: false,
        error: 'Refund Failed',
        message: 'Sale refund failed'
      });
    }

    if (ticket) {
      await Ticket.cancel(ticket.id);
    }

    res.json({
      success: true,
      message: 'Sale refunded successfully',
      data: refundedSale
    });
  }),

  getSalesReport: asyncHandler(async (req, res) => {
    const options = req.query;
    const report = await Sale.getSalesReport(options);

    res.json({
      success: true,
      data: report,
      filters: options
    });
  }),

  getSalesStatistics: asyncHandler(async (req, res) => {
    const options = req.query;
    const statistics = await Sale.getSalesStatistics(options);

    res.json({
      success: true,
      data: statistics,
      filters: options
    });
  }),

  getRevenueReport: asyncHandler(async (req, res) => {
    const { period = 'day' } = req.query;
    const options = req.query;

    const revenue = await Sale.getRevenueByPeriod(period, options);

    res.json({
      success: true,
      data: {
        period,
        revenue
      },
      filters: options
    });
  }),

  getSalesByEvent: asyncHandler(async (req, res) => {
    const { event_id } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    await ExternalServices.getEventDetails(event_id);

    const pool = require('../config/database');
    const query = `
      SELECT s.*, t.ticket_number, t.owner_id
      FROM sales s
      JOIN tickets t ON s.ticket_id = t.id
      WHERE t.event_id = $1
      ORDER BY s.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [event_id, limit, offset]);
    const sales = result.rows;

    res.json({
      success: true,
      data: sales,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        count: sales.length
      }
    });
  }),

  getEventSalesStatistics: asyncHandler(async (req, res) => {
    const { event_id } = req.params;

    await ExternalServices.getEventDetails(event_id);

    const statistics = await Sale.getSalesStatistics({ event_id });

    res.json({
      success: true,
      data: {
        event_id,
        statistics
      }
    });
  })
};

module.exports = saleController;