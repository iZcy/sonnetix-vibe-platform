const Joi = require('joi');

const createTicketSchema = Joi.object({
  event_id: Joi.string().uuid().required(),
  venue_id: Joi.string().uuid().required(),
  seat_id: Joi.string().uuid().allow(null),
  owner_id: Joi.string().uuid().required(),
  ticket_type: Joi.string().valid('standard', 'vip').default('standard'),
  price_paid: Joi.number().positive().precision(2).required(),
  currency: Joi.string().length(3).default('IDR')
});

const updateTicketSchema = Joi.object({
  seat_id: Joi.string().uuid().allow(null),
  owner_id: Joi.string().uuid(),
  ticket_type: Joi.string().valid('standard', 'vip'),
  status: Joi.string().valid('active', 'used', 'cancelled', 'transferred')
}).min(1);

const transferTicketSchema = Joi.object({
  new_owner_id: Joi.string().uuid().required()
});

const validateTicketSchema = Joi.object({
  ticket_id: Joi.string().uuid(),
  ticket_number: Joi.string(),
  qr_code: Joi.string(),
  validated_by: Joi.string().required(),
  rfid_data: Joi.object().optional()
}).xor('ticket_id', 'ticket_number', 'qr_code');

const bulkCreateTicketsSchema = Joi.object({
  event_id: Joi.string().uuid().required(),
  venue_id: Joi.string().uuid().required(),
  tickets: Joi.array().items(
    Joi.object({
      seat_id: Joi.string().uuid().allow(null),
      owner_id: Joi.string().uuid().required(),
      ticket_type: Joi.string().valid('standard', 'vip').default('standard'),
      price_paid: Joi.number().positive().precision(2).required()
    })
  ).min(1).max(100).required()
});

const queryParamsSchema = Joi.object({
  limit: Joi.number().integer().min(1).max(1000).default(50),
  offset: Joi.number().integer().min(0).default(0),
  status: Joi.string().valid('active', 'used', 'cancelled', 'transferred'),
  event_id: Joi.string().uuid(),
  owner_id: Joi.string().uuid(),
  start_date: Joi.date().iso(),
  end_date: Joi.date().iso().min(Joi.ref('start_date'))
});

module.exports = {
  createTicketSchema,
  updateTicketSchema,
  transferTicketSchema,
  validateTicketSchema,
  bulkCreateTicketsSchema,
  queryParamsSchema
};