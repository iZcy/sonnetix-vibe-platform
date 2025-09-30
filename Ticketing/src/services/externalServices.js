const axios = require('axios');
const NodeCache = require('node-cache');
const pool = require('../config/database');

const cache = new NodeCache({ stdTTL: process.env.CACHE_TTL || 3600 });

class ExternalServices {
  static async getEventDetails(event_id) {
    const cacheKey = `event_${event_id}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const dbResult = await pool.query('SELECT * FROM event_cache WHERE event_id = $1', [event_id]);

      if (dbResult.rows.length > 0) {
        const cachedEvent = dbResult.rows[0];
        const cacheAge = Date.now() - new Date(cachedEvent.last_updated).getTime();

        if (cacheAge < (process.env.CACHE_TTL || 3600) * 1000) {
          cache.set(cacheKey, cachedEvent);
          return cachedEvent;
        }
      }

      const eventServiceUrl = process.env.EVENT_SERVICE_URL || 'http://localhost:3001';
      const response = await axios.get(`${eventServiceUrl}/api/v1/events/${event_id}`, {
        timeout: 5000
      });

      if (response.data.success && response.data.data) {
        const eventData = {
          event_id: response.data.data.id,
          event_name: response.data.data.title,
          event_date: response.data.data.start_time,
          venue_id: response.data.data.venue_id,
          status: response.data.data.status,
          last_updated: new Date()
        };

        await pool.query(`
          INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status, last_updated)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (event_id) DO UPDATE SET
            event_name = EXCLUDED.event_name,
            event_date = EXCLUDED.event_date,
            venue_id = EXCLUDED.venue_id,
            status = EXCLUDED.status,
            last_updated = EXCLUDED.last_updated
        `, [eventData.event_id, eventData.event_name, eventData.event_date, eventData.venue_id, eventData.status, eventData.last_updated]);

        cache.set(cacheKey, eventData);
        return eventData;
      }

      throw new Error('Event not found in external service');

    } catch (error) {
      console.error(`Failed to fetch event ${event_id}:`, error.message);

      const fallbackResult = await pool.query('SELECT * FROM event_cache WHERE event_id = $1', [event_id]);
      if (fallbackResult.rows.length > 0) {
        return fallbackResult.rows[0];
      }

      const customError = new Error('Event not found');
      customError.name = 'ExternalServiceError';
      throw customError;
    }
  }

  static async getVenueDetails(venue_id) {
    const cacheKey = `venue_${venue_id}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const dbResult = await pool.query('SELECT * FROM venue_cache WHERE venue_id = $1', [venue_id]);

      if (dbResult.rows.length > 0) {
        const cachedVenue = dbResult.rows[0];
        const cacheAge = Date.now() - new Date(cachedVenue.last_updated).getTime();

        if (cacheAge < (process.env.CACHE_TTL || 3600) * 1000) {
          cache.set(cacheKey, cachedVenue);
          return cachedVenue;
        }
      }

      const venueServiceUrl = process.env.VENUE_SERVICE_URL || 'http://localhost:3002';
      const response = await axios.get(`${venueServiceUrl}/api/v1/venues/${venue_id}`, {
        timeout: 5000
      });

      if (response.data.success && response.data.data) {
        const venueData = {
          venue_id: response.data.data.id,
          name: response.data.data.name,
          capacity: response.data.data.capacity,
          last_updated: new Date()
        };

        await pool.query(`
          INSERT INTO venue_cache (venue_id, name, capacity, last_updated)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (venue_id) DO UPDATE SET
            name = EXCLUDED.name,
            capacity = EXCLUDED.capacity,
            last_updated = EXCLUDED.last_updated
        `, [venueData.venue_id, venueData.name, venueData.capacity, venueData.last_updated]);

        cache.set(cacheKey, venueData);
        return venueData;
      }

      throw new Error('Venue not found in external service');

    } catch (error) {
      console.error(`Failed to fetch venue ${venue_id}:`, error.message);

      const fallbackResult = await pool.query('SELECT * FROM venue_cache WHERE venue_id = $1', [venue_id]);
      if (fallbackResult.rows.length > 0) {
        return fallbackResult.rows[0];
      }

      const customError = new Error('Venue not found');
      customError.name = 'ExternalServiceError';
      throw customError;
    }
  }

  static async getUserDetails(user_id) {
    const cacheKey = `user_${user_id}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const dbResult = await pool.query('SELECT * FROM user_cache WHERE user_id = $1', [user_id]);

      if (dbResult.rows.length > 0) {
        const cachedUser = dbResult.rows[0];
        const cacheAge = Date.now() - new Date(cachedUser.last_updated).getTime();

        if (cacheAge < (process.env.CACHE_TTL || 3600) * 1000) {
          cache.set(cacheKey, cachedUser);
          return cachedUser;
        }
      }

      const userServiceUrl = process.env.USER_SERVICE_URL || 'http://localhost:3000';
      const response = await axios.get(`${userServiceUrl}/api/v1/users/${user_id}`, {
        timeout: 5000
      });

      if (response.data.success && response.data.data) {
        const userData = {
          user_id: response.data.data.id,
          full_name: response.data.data.full_name || response.data.data.name,
          email: response.data.data.email,
          last_updated: new Date()
        };

        await pool.query(`
          INSERT INTO user_cache (user_id, full_name, email, last_updated)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (user_id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            email = EXCLUDED.email,
            last_updated = EXCLUDED.last_updated
        `, [userData.user_id, userData.full_name, userData.email, userData.last_updated]);

        cache.set(cacheKey, userData);
        return userData;
      }

      throw new Error('User not found in external service');

    } catch (error) {
      console.error(`Failed to fetch user ${user_id}:`, error.message);

      const fallbackResult = await pool.query('SELECT * FROM user_cache WHERE user_id = $1', [user_id]);
      if (fallbackResult.rows.length > 0) {
        return fallbackResult.rows[0];
      }

      const customError = new Error('User not found');
      customError.name = 'ExternalServiceError';
      throw customError;
    }
  }

  static async validateEventAndVenue(event_id, venue_id) {
    try {
      const [eventDetails, venueDetails] = await Promise.all([
        this.getEventDetails(event_id),
        this.getVenueDetails(venue_id)
      ]);

      if (eventDetails.venue_id !== venue_id) {
        throw new Error('Venue does not match event venue');
      }

      if (eventDetails.status === 'CANCELLED') {
        throw new Error('Cannot create tickets for cancelled event');
      }

      return { event: eventDetails, venue: venueDetails };
    } catch (error) {
      throw error;
    }
  }

  static async enrichTicketData(tickets) {
    const enrichedTickets = [];

    for (const ticket of tickets) {
      try {
        const [eventData, venueData, userData] = await Promise.all([
          this.getEventDetails(ticket.event_id).catch(() => null),
          this.getVenueDetails(ticket.venue_id).catch(() => null),
          this.getUserDetails(ticket.owner_id).catch(() => null)
        ]);

        enrichedTickets.push({
          ...ticket,
          event_name: eventData?.event_name || null,
          event_date: eventData?.event_date || null,
          venue_name: venueData?.name || null,
          owner_name: userData?.full_name || null,
          owner_email: userData?.email || null
        });
      } catch (error) {
        enrichedTickets.push(ticket);
      }
    }

    return enrichedTickets;
  }

  static async updateEventTicketCount(event_id, ticket_count_change) {
    try {
      const eventServiceUrl = process.env.EVENT_SERVICE_URL || 'http://localhost:3001';
      await axios.patch(`${eventServiceUrl}/api/v1/events/${event_id}/tickets`, {
        ticket_count_change
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.API_SECRET_KEY}`
        },
        timeout: 5000
      });
    } catch (error) {
      console.error(`Failed to update event ticket count for ${event_id}:`, error.message);
    }
  }

  static clearCache(type, id) {
    if (type && id) {
      cache.del(`${type}_${id}`);
    } else {
      cache.flushAll();
    }
  }

  static getCacheStats() {
    return {
      keys: cache.keys().length,
      stats: cache.getStats()
    };
  }

  // New methods for integration endpoints
  static async getEvents(filters = {}) {
    try {
      const eventServiceUrl = process.env.EVENT_SERVICE_URL || 'http://localhost:3001';
      const params = new URLSearchParams();

      if (filters.status) params.append('status', filters.status);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.offset) params.append('offset', filters.offset);

      const response = await axios.get(`${eventServiceUrl}/api/v1/events?${params}`, {
        timeout: 10000,
        headers: {
          'Authorization': `Bearer ${process.env.API_SECRET_KEY}`
        }
      });

      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    } catch (error) {
      console.error('Failed to fetch events:', error.message);
      return [];
    }
  }

  static async getEvent(eventId) {
    const cacheKey = `event_${eventId}`;
    let cached = cache.get(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const eventServiceUrl = process.env.EVENT_SERVICE_URL || 'http://localhost:3001';
      const response = await axios.get(`${eventServiceUrl}/api/v1/events/${eventId}`, {
        timeout: 5000,
        headers: {
          'Authorization': `Bearer ${process.env.API_SECRET_KEY}`
        }
      });

      if (response.data.success && response.data.data) {
        const eventData = response.data.data;
        cache.set(cacheKey, eventData, 1800); // 30 minutes cache
        return eventData;
      }
      return null;
    } catch (error) {
      console.error(`Failed to fetch event ${eventId}:`, error.message);
      return null;
    }
  }

  static async getVenue(venueId) {
    const cacheKey = `venue_${venueId}`;
    let cached = cache.get(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const venueServiceUrl = process.env.VENUE_SERVICE_URL || 'http://localhost:8000';
      const response = await axios.get(`${venueServiceUrl}/api/venues/${venueId}`, {
        timeout: 5000,
        headers: {
          'Authorization': `Bearer ${process.env.API_SECRET_KEY}`
        }
      });

      if (response.data.success && response.data.data) {
        const venueData = response.data.data;
        cache.set(cacheKey, venueData, 3600); // 1 hour cache
        return venueData;
      }
      return null;
    } catch (error) {
      console.error(`Failed to fetch venue ${venueId}:`, error.message);
      return null;
    }
  }

  static async healthCheck(service) {
    const services = {
      event: process.env.EVENT_SERVICE_URL || 'http://localhost:3001',
      venue: process.env.VENUE_SERVICE_URL || 'http://localhost:8000',
      user: process.env.USER_SERVICE_URL || 'http://localhost:3000',
      payment: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3002'
    };

    const serviceUrl = services[service];
    if (!serviceUrl) {
      throw new Error(`Unknown service: ${service}`);
    }

    const healthEndpoints = {
      event: '/api/v1/health',
      venue: '/api/health',
      user: '/api/health',
      payment: '/api/health'
    };

    const endpoint = healthEndpoints[service] || '/health';

    try {
      const response = await axios.get(`${serviceUrl}${endpoint}`, {
        timeout: 5000
      });

      if (response.status === 200) {
        return { status: 'healthy', data: response.data };
      }
      throw new Error(`Service returned status ${response.status}`);
    } catch (error) {
      throw new Error(`Health check failed: ${error.message}`);
    }
  }
}

module.exports = ExternalServices;