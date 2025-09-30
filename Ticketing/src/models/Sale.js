const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Sale {
  static async create(saleData) {
    const {
      ticket_id,
      buyer_id,
      amount,
      currency = 'IDR',
      payment_method = 'mock'
    } = saleData;

    const id = uuidv4();

    const query = `
      INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [id, ticket_id, buyer_id, amount, currency, payment_method];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM sales WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByTicket(ticket_id) {
    const query = 'SELECT * FROM sales WHERE ticket_id = $1 ORDER BY created_at DESC';
    const result = await pool.query(query, [ticket_id]);
    return result.rows;
  }

  static async findByBuyer(buyer_id, options = {}) {
    const { limit = 50, offset = 0, status } = options;

    let query = `
      SELECT s.*, t.ticket_number, t.event_id, t.venue_id, t.status as ticket_status
      FROM sales s
      JOIN tickets t ON s.ticket_id = t.id
      WHERE s.buyer_id = $1
    `;
    const values = [buyer_id];

    if (status) {
      query += ' AND s.status = $2';
      values.push(status);
    }

    query += ' ORDER BY s.created_at DESC LIMIT $' + (values.length + 1) + ' OFFSET $' + (values.length + 2);
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async refund(id, reason = null) {
    const query = `
      UPDATE sales
      SET status = 'refunded'
      WHERE id = $1 AND status = 'completed'
      RETURNING *
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getSalesReport(options = {}) {
    const { start_date, end_date, event_id, payment_method } = options;

    let query = `
      SELECT
        s.*,
        t.ticket_number,
        t.event_id,
        t.venue_id,
        ec.event_name
      FROM sales s
      JOIN tickets t ON s.ticket_id = t.id
      LEFT JOIN event_cache ec ON t.event_id = ec.event_id
      WHERE 1=1
    `;
    const values = [];
    let paramCount = 1;

    if (start_date) {
      query += ` AND s.created_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND s.created_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    if (event_id) {
      query += ` AND t.event_id = $${paramCount}`;
      values.push(event_id);
      paramCount++;
    }

    if (payment_method) {
      query += ` AND s.payment_method = $${paramCount}`;
      values.push(payment_method);
      paramCount++;
    }

    query += ' ORDER BY s.created_at DESC';

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async getSalesStatistics(options = {}) {
    const { start_date, end_date, event_id } = options;

    let query = `
      SELECT
        COUNT(*) as total_sales,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_sales,
        COUNT(CASE WHEN status = 'refunded' THEN 1 END) as refunded_sales,
        SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END) as total_revenue,
        SUM(CASE WHEN status = 'refunded' THEN amount ELSE 0 END) as refunded_amount,
        AVG(CASE WHEN status = 'completed' THEN amount ELSE NULL END) as average_sale_amount,
        COUNT(DISTINCT buyer_id) as unique_buyers
      FROM sales s
      JOIN tickets t ON s.ticket_id = t.id
      WHERE 1=1
    `;
    const values = [];
    let paramCount = 1;

    if (start_date) {
      query += ` AND s.created_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND s.created_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    if (event_id) {
      query += ` AND t.event_id = $${paramCount}`;
      values.push(event_id);
      paramCount++;
    }

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async getRevenueByPeriod(period = 'day', options = {}) {
    const { start_date, end_date, event_id } = options;

    let dateFormat;
    switch (period) {
      case 'hour':
        dateFormat = 'YYYY-MM-DD HH24:00:00';
        break;
      case 'day':
        dateFormat = 'YYYY-MM-DD';
        break;
      case 'week':
        dateFormat = 'YYYY-WW';
        break;
      case 'month':
        dateFormat = 'YYYY-MM';
        break;
      default:
        dateFormat = 'YYYY-MM-DD';
    }

    let query = `
      SELECT
        TO_CHAR(s.created_at, '${dateFormat}') as period,
        COUNT(*) as sale_count,
        SUM(CASE WHEN s.status = 'completed' THEN s.amount ELSE 0 END) as revenue,
        COUNT(CASE WHEN s.status = 'completed' THEN 1 END) as completed_sales
      FROM sales s
      JOIN tickets t ON s.ticket_id = t.id
      WHERE 1=1
    `;
    const values = [];
    let paramCount = 1;

    if (start_date) {
      query += ` AND s.created_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND s.created_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    if (event_id) {
      query += ` AND t.event_id = $${paramCount}`;
      values.push(event_id);
      paramCount++;
    }

    query += ' GROUP BY period ORDER BY period';

    const result = await pool.query(query, values);
    return result.rows;
  }
}

module.exports = Sale;