const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class TicketValidation {
  static async create(validationData) {
    const {
      ticket_id,
      validated_by,
      result,
      notes = null
    } = validationData;

    const id = uuidv4();

    const query = `
      INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const values = [id, ticket_id, validated_by, result, notes];
    const result_query = await pool.query(query, values);
    return result_query.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM ticket_validations WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByTicket(ticket_id, options = {}) {
    const { limit = 50, offset = 0 } = options;

    const query = `
      SELECT * FROM ticket_validations
      WHERE ticket_id = $1
      ORDER BY validated_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [ticket_id, limit, offset]);
    return result.rows;
  }

  static async findByValidator(validated_by, options = {}) {
    const { limit = 50, offset = 0, start_date, end_date } = options;

    let query = `
      SELECT tv.*, t.ticket_number, t.event_id, t.owner_id
      FROM ticket_validations tv
      JOIN tickets t ON tv.ticket_id = t.id
      WHERE tv.validated_by = $1
    `;
    const values = [validated_by];
    let paramCount = 2;

    if (start_date) {
      query += ` AND tv.validated_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND tv.validated_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    query += ` ORDER BY tv.validated_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async getValidationHistory(options = {}) {
    const {
      ticket_id,
      event_id,
      validated_by,
      result: validationResult,
      start_date,
      end_date,
      limit = 100,
      offset = 0
    } = options;

    let query = `
      SELECT
        tv.*,
        t.ticket_number,
        t.event_id,
        t.owner_id,
        ec.event_name,
        uc.full_name as owner_name
      FROM ticket_validations tv
      JOIN tickets t ON tv.ticket_id = t.id
      LEFT JOIN event_cache ec ON t.event_id = ec.event_id
      LEFT JOIN user_cache uc ON t.owner_id = uc.user_id
      WHERE 1=1
    `;
    const values = [];
    let paramCount = 1;

    if (ticket_id) {
      query += ` AND tv.ticket_id = $${paramCount}`;
      values.push(ticket_id);
      paramCount++;
    }

    if (event_id) {
      query += ` AND t.event_id = $${paramCount}`;
      values.push(event_id);
      paramCount++;
    }

    if (validated_by) {
      query += ` AND tv.validated_by = $${paramCount}`;
      values.push(validated_by);
      paramCount++;
    }

    if (validationResult) {
      query += ` AND tv.result = $${paramCount}`;
      values.push(validationResult);
      paramCount++;
    }

    if (start_date) {
      query += ` AND tv.validated_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND tv.validated_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    query += ` ORDER BY tv.validated_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async getValidationStatistics(options = {}) {
    const { event_id, validated_by, start_date, end_date } = options;

    let query = `
      SELECT
        COUNT(*) as total_validations,
        COUNT(CASE WHEN tv.result = 'success' THEN 1 END) as successful_validations,
        COUNT(CASE WHEN tv.result = 'invalid' THEN 1 END) as invalid_validations,
        COUNT(CASE WHEN tv.result = 'already_used' THEN 1 END) as already_used_validations,
        COUNT(DISTINCT tv.ticket_id) as unique_tickets_validated,
        COUNT(DISTINCT tv.validated_by) as unique_validators
      FROM ticket_validations tv
      JOIN tickets t ON tv.ticket_id = t.id
      WHERE 1=1
    `;
    const values = [];
    let paramCount = 1;

    if (event_id) {
      query += ` AND t.event_id = $${paramCount}`;
      values.push(event_id);
      paramCount++;
    }

    if (validated_by) {
      query += ` AND tv.validated_by = $${paramCount}`;
      values.push(validated_by);
      paramCount++;
    }

    if (start_date) {
      query += ` AND tv.validated_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND tv.validated_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async getValidationsByPeriod(period = 'hour', options = {}) {
    const { event_id, validated_by, start_date, end_date } = options;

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
        dateFormat = 'YYYY-MM-DD HH24:00:00';
    }

    let query = `
      SELECT
        TO_CHAR(tv.validated_at, '${dateFormat}') as period,
        COUNT(*) as total_validations,
        COUNT(CASE WHEN tv.result = 'success' THEN 1 END) as successful_validations,
        COUNT(CASE WHEN tv.result = 'invalid' THEN 1 END) as invalid_validations,
        COUNT(CASE WHEN tv.result = 'already_used' THEN 1 END) as already_used_validations
      FROM ticket_validations tv
      JOIN tickets t ON tv.ticket_id = t.id
      WHERE 1=1
    `;
    const values = [];
    let paramCount = 1;

    if (event_id) {
      query += ` AND t.event_id = $${paramCount}`;
      values.push(event_id);
      paramCount++;
    }

    if (validated_by) {
      query += ` AND tv.validated_by = $${paramCount}`;
      values.push(validated_by);
      paramCount++;
    }

    if (start_date) {
      query += ` AND tv.validated_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND tv.validated_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    query += ' GROUP BY period ORDER BY period';

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async getRecentValidations(limit = 10) {
    const query = `
      SELECT
        tv.*,
        t.ticket_number,
        t.event_id,
        ec.event_name,
        uc.full_name as owner_name
      FROM ticket_validations tv
      JOIN tickets t ON tv.ticket_id = t.id
      LEFT JOIN event_cache ec ON t.event_id = ec.event_id
      LEFT JOIN user_cache uc ON t.owner_id = uc.user_id
      ORDER BY tv.validated_at DESC
      LIMIT $1
    `;

    const result = await pool.query(query, [limit]);
    return result.rows;
  }

  static async validateTicket(ticket_id, validated_by, rfid_data = null) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const ticketQuery = 'SELECT * FROM tickets WHERE id = $1';
      const ticketResult = await client.query(ticketQuery, [ticket_id]);

      if (ticketResult.rows.length === 0) {
        await client.query('ROLLBACK');

        await this.create({
          ticket_id,
          validated_by,
          result: 'invalid',
          notes: 'Ticket not found'
        });

        return {
          success: false,
          result: 'invalid',
          message: 'Ticket not found',
          ticket: null
        };
      }

      const ticket = ticketResult.rows[0];

      if (ticket.status === 'used') {
        await client.query('ROLLBACK');

        await this.create({
          ticket_id,
          validated_by,
          result: 'already_used',
          notes: `Ticket already used at ${ticket.used_at}`
        });

        return {
          success: false,
          result: 'already_used',
          message: 'Ticket has already been used',
          ticket
        };
      }

      if (ticket.status !== 'active' && ticket.status !== 'transferred') {
        await client.query('ROLLBACK');

        await this.create({
          ticket_id,
          validated_by,
          result: 'invalid',
          notes: `Ticket status: ${ticket.status}`
        });

        return {
          success: false,
          result: 'invalid',
          message: `Ticket is ${ticket.status}`,
          ticket
        };
      }

      const updateQuery = `
        UPDATE tickets
        SET status = 'used', used_at = datetime('now'), validated_by = $1
        WHERE id = $2
        RETURNING *
      `;
      const updateResult = await client.query(updateQuery, [validated_by, ticket_id]);
      const updatedTicket = updateResult.rows[0];

      await this.create({
        ticket_id,
        validated_by,
        result: 'success',
        notes: rfid_data ? `RFID validation: ${JSON.stringify(rfid_data)}` : 'Manual validation'
      });

      await client.query('COMMIT');

      return {
        success: true,
        result: 'success',
        message: 'Ticket validated successfully',
        ticket: updatedTicket
      };

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // New method for venue validation statistics
  static async getVenueValidationStats(filters = {}) {
    let query = `
      SELECT
        COUNT(*) as total_validations,
        COUNT(CASE WHEN tv.result = 'success' THEN 1 END) as successful_validations,
        COUNT(CASE WHEN tv.result = 'invalid' THEN 1 END) as invalid_validations,
        COUNT(CASE WHEN tv.result = 'already_used' THEN 1 END) as already_used_validations,
        COUNT(DISTINCT tv.validated_by) as unique_validators
      FROM ticket_validations tv
      JOIN tickets t ON tv.ticket_id = t.id
      WHERE t.venue_id = $1
    `;

    const params = [filters.venue_id];
    let paramIndex = 2;

    if (filters.start_date) {
      query += ` AND tv.validated_at >= $${paramIndex}`;
      params.push(filters.start_date);
      paramIndex++;
    }

    if (filters.end_date) {
      query += ` AND tv.validated_at <= $${paramIndex}`;
      params.push(filters.end_date);
      paramIndex++;
    }

    const result = await pool.query(query, params);
    return result.rows[0] || {
      total_validations: 0,
      successful_validations: 0,
      invalid_validations: 0,
      already_used_validations: 0,
      unique_validators: 0
    };
  }

  // Enhanced validation history method for integration
  static async getValidationHistory(filters = {}) {
    let query = `
      SELECT
        tv.*,
        t.ticket_number,
        t.event_id,
        t.venue_id,
        t.owner_id
      FROM ticket_validations tv
      JOIN tickets t ON tv.ticket_id = t.id
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 1;

    if (filters.event_id) {
      query += ` AND t.event_id = $${paramIndex}`;
      params.push(filters.event_id);
      paramIndex++;
    }

    if (filters.venue_id) {
      query += ` AND t.venue_id = $${paramIndex}`;
      params.push(filters.venue_id);
      paramIndex++;
    }

    if (filters.validated_by) {
      query += ` AND tv.validated_by = $${paramIndex}`;
      params.push(filters.validated_by);
      paramIndex++;
    }

    if (filters.result) {
      query += ` AND tv.result = $${paramIndex}`;
      params.push(filters.result);
      paramIndex++;
    }

    if (filters.start_date) {
      query += ` AND tv.validated_at >= $${paramIndex}`;
      params.push(filters.start_date);
      paramIndex++;
    }

    if (filters.end_date) {
      query += ` AND tv.validated_at <= $${paramIndex}`;
      params.push(filters.end_date);
      paramIndex++;
    }

    query += ` ORDER BY tv.validated_at DESC`;

    if (filters.limit) {
      query += ` LIMIT $${paramIndex}`;
      params.push(filters.limit);
      paramIndex++;
    }

    if (filters.offset) {
      query += ` OFFSET $${paramIndex}`;
      params.push(filters.offset);
    }

    const result = await pool.query(query, params);
    return result.rows;
  }
}

module.exports = TicketValidation;