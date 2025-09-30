const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const crypto = require('crypto');

class Ticket {
  static async create(ticketData) {
    const {
      event_id,
      venue_id,
      seat_id,
      owner_id,
      ticket_type = 'standard',
      price_paid,
      currency = 'IDR'
    } = ticketData;

    const id = uuidv4();
    const ticket_number = await this.generateTicketNumber();
    const qr_code = await this.generateQRCode(id, ticket_number);

    const query = `
      INSERT INTO tickets (
        id, event_id, venue_id, seat_id, owner_id, ticket_number,
        ticket_type, price_paid, currency, qr_code
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      id, event_id, venue_id, seat_id, owner_id, ticket_number,
      ticket_type, price_paid, currency, qr_code
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM tickets WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByTicketNumber(ticket_number) {
    const query = 'SELECT * FROM tickets WHERE ticket_number = $1';
    const result = await pool.query(query, [ticket_number]);
    return result.rows[0];
  }

  static async findByQRCode(qr_code) {
    const query = 'SELECT * FROM tickets WHERE qr_code = $1';
    const result = await pool.query(query, [qr_code]);
    return result.rows[0];
  }

  static async findByOwner(owner_id, options = {}) {
    const { limit = 50, offset = 0, status } = options;

    let query = 'SELECT * FROM tickets WHERE owner_id = $1';
    const values = [owner_id];

    if (status) {
      query += ' AND status = $2';
      values.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (values.length + 1) + ' OFFSET $' + (values.length + 2);
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async findByEvent(event_id, options = {}) {
    const { limit = 50, offset = 0, status } = options;

    let query = 'SELECT * FROM tickets WHERE event_id = $1';
    const values = [event_id];

    if (status) {
      query += ' AND status = $2';
      values.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (values.length + 1) + ' OFFSET $' + (values.length + 2);
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    values.push(id);
    const query = `
      UPDATE tickets
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM tickets WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async transfer(id, new_owner_id) {
    const query = `
      UPDATE tickets
      SET owner_id = $1, status = 'transferred'
      WHERE id = $2 AND status = 'active'
      RETURNING *
    `;
    const result = await pool.query(query, [new_owner_id, id]);
    return result.rows[0];
  }

  static async markAsUsed(id, validated_by) {
    const query = `
      UPDATE tickets
      SET status = 'used', used_at = datetime('now'), validated_by = $1
      WHERE id = $2 AND status = 'active'
      RETURNING *
    `;
    const result = await pool.query(query, [validated_by, id]);
    return result.rows[0];
  }

  static async cancel(id) {
    const query = `
      UPDATE tickets
      SET status = 'cancelled'
      WHERE id = $1 AND status IN ('active', 'transferred')
      RETURNING *
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async generateTicketNumber() {
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `TKT-${timestamp}-${random}`;
  }

  static async generateQRCode(ticketId, ticketNumber) {
    const secret = process.env.QR_CODE_SECRET || 'default_secret';
    const payload = {
      ticket_id: ticketId,
      ticket_number: ticketNumber,
      timestamp: Date.now()
    };

    const signature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    const qrData = {
      ...payload,
      signature
    };

    return await QRCode.toDataURL(JSON.stringify(qrData));
  }

  static async validateQRCode(qrCodeData) {
    try {
      const data = JSON.parse(qrCodeData);
      const { ticket_id, ticket_number, timestamp, signature } = data;

      const secret = process.env.QR_CODE_SECRET || 'default_secret';
      const payload = { ticket_id, ticket_number, timestamp };

      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(payload))
        .digest('hex');

      if (signature !== expectedSignature) {
        return { valid: false, error: 'Invalid signature' };
      }

      const ticket = await this.findById(ticket_id);
      if (!ticket) {
        return { valid: false, error: 'Ticket not found' };
      }

      if (ticket.ticket_number !== ticket_number) {
        return { valid: false, error: 'Ticket number mismatch' };
      }

      return { valid: true, ticket };
    } catch (error) {
      return { valid: false, error: 'Invalid QR code format' };
    }
  }

  static async getStatistics(event_id) {
    const query = `
      SELECT
        COUNT(*) as total_tickets,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_tickets,
        COUNT(CASE WHEN status = 'used' THEN 1 END) as used_tickets,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_tickets,
        COUNT(CASE WHEN status = 'transferred' THEN 1 END) as transferred_tickets,
        SUM(price_paid) as total_revenue
      FROM tickets
      WHERE event_id = $1
    `;

    const result = await pool.query(query, [event_id]);
    return result.rows[0];
  }

  static async getTicketStatistics() {
    const query = `
      SELECT
        COUNT(*) as total_tickets,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_tickets,
        COUNT(CASE WHEN status = 'used' THEN 1 END) as used_tickets,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_tickets,
        COUNT(CASE WHEN status = 'transferred' THEN 1 END) as transferred_tickets,
        SUM(price_paid) as total_revenue,
        COUNT(DISTINCT event_id) as unique_events,
        COUNT(DISTINCT owner_id) as unique_customers
      FROM tickets
    `;

    const result = await pool.query(query);
    return result.rows[0];
  }

  // New methods for integration endpoints
  static async getAvailability(filters = {}) {
    let query = `
      SELECT
        COUNT(*) as total_capacity,
        COUNT(CASE WHEN status = 'active' OR status = 'used' THEN 1 END) as sold_tickets,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as available_tickets
      FROM tickets
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (filters.event_id) {
      query += ` AND event_id = $${paramIndex}`;
      params.push(filters.event_id);
      paramIndex++;
    }

    if (filters.venue_id) {
      query += ` AND venue_id = $${paramIndex}`;
      params.push(filters.venue_id);
      paramIndex++;
    }

    if (filters.ticket_type) {
      query += ` AND ticket_type = $${paramIndex}`;
      params.push(filters.ticket_type);
      paramIndex++;
    }

    const result = await pool.query(query, params);
    const stats = result.rows[0];

    // Get breakdown by ticket type
    const typeQuery = `
      SELECT
        ticket_type,
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as available
      FROM tickets
      WHERE event_id = $1
      GROUP BY ticket_type
    `;

    const typeResult = await pool.query(typeQuery, [filters.event_id]);

    return {
      total_capacity: parseInt(stats.total_capacity) || 0,
      sold_tickets: parseInt(stats.sold_tickets) || 0,
      available_tickets: parseInt(stats.available_tickets) || 0,
      by_type: typeResult.rows
    };
  }

  static async getPriceRange(filters = {}) {
    let query = `
      SELECT
        MIN(price_paid) as min_price,
        MAX(price_paid) as max_price,
        currency
      FROM tickets
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (filters.event_id) {
      query += ` AND event_id = $${paramIndex}`;
      params.push(filters.event_id);
      paramIndex++;
    }

    const result = await pool.query(query, params);
    return result.rows[0] || { min_price: 0, max_price: 0, currency: 'USD' };
  }

  static async getVenueAnalytics(filters = {}) {
    let query = `
      SELECT
        venue_id,
        COUNT(*) as total_tickets,
        COUNT(CASE WHEN status = 'used' THEN 1 END) as validated_tickets,
        SUM(price_paid) as total_revenue,
        AVG(price_paid) as avg_price
      FROM tickets
      WHERE venue_id = $1
    `;
    const params = [filters.venue_id];
    let paramIndex = 2;

    if (filters.start_date) {
      query += ` AND created_at >= $${paramIndex}`;
      params.push(filters.start_date);
      paramIndex++;
    }

    if (filters.end_date) {
      query += ` AND created_at <= $${paramIndex}`;
      params.push(filters.end_date);
      paramIndex++;
    }

    query += ` GROUP BY venue_id`;

    const result = await pool.query(query, params);
    return result.rows[0] || {
      venue_id: filters.venue_id,
      total_tickets: 0,
      validated_tickets: 0,
      total_revenue: 0,
      avg_price: 0
    };
  }

  static async findByOwner(ownerId, filters = {}) {
    let query = `
      SELECT * FROM tickets
      WHERE owner_id = $1
    `;
    const params = [ownerId];
    let paramIndex = 2;

    if (filters.status) {
      query += ` AND status = $${paramIndex}`;
      params.push(filters.status);
      paramIndex++;
    }

    if (filters.event_id) {
      query += ` AND event_id = $${paramIndex}`;
      params.push(filters.event_id);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC`;

    if (filters.limit) {
      query += ` LIMIT $${paramIndex}`;
      params.push(filters.limit);
    }

    const result = await pool.query(query, params);
    return result.rows;
  }

  static async bulkCancel(filters = {}) {
    let query = `
      UPDATE tickets
      SET status = 'cancelled', updated_at = datetime('now')
      WHERE status = 'active'
    `;
    const params = [];
    let paramIndex = 1;

    if (filters.event_id) {
      query += ` AND event_id = $${paramIndex}`;
      params.push(filters.event_id);
      paramIndex++;
    }

    if (filters.venue_id) {
      query += ` AND venue_id = $${paramIndex}`;
      params.push(filters.venue_id);
      paramIndex++;
    }

    const result = await pool.query(query, params);
    return { affectedCount: result.rowCount || 0 };
  }

  static async bulkTransfer(filters = {}, newOwnerId) {
    let query = `
      UPDATE tickets
      SET owner_id = $1, updated_at = datetime('now')
      WHERE status = 'active'
    `;
    const params = [newOwnerId];
    let paramIndex = 2;

    if (filters.event_id) {
      query += ` AND event_id = $${paramIndex}`;
      params.push(filters.event_id);
      paramIndex++;
    }

    const result = await pool.query(query, params);
    return { affectedCount: result.rowCount || 0, newOwnerId };
  }

  static async bulkUpdateStatus(filters = {}, status) {
    let query = `
      UPDATE tickets
      SET status = $1, updated_at = datetime('now')
      WHERE 1=1
    `;
    const params = [status];
    let paramIndex = 2;

    if (filters.event_id) {
      query += ` AND event_id = $${paramIndex}`;
      params.push(filters.event_id);
      paramIndex++;
    }

    const result = await pool.query(query, params);
    return { affectedCount: result.rowCount || 0, newStatus: status };
  }
}

module.exports = Ticket;