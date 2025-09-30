const Joi = require('joi');

const createSaleSchema = Joi.object({
  ticket_id: Joi.string().uuid().required(),
  buyer_id: Joi.string().uuid().required(),
  amount: Joi.number().positive().precision(2).required(),
  currency: Joi.string().length(3).default('IDR'),
  payment_method: Joi.string().valid('mock', 'card', 'bank').default('mock')
});

const refundSaleSchema = Joi.object({
  reason: Joi.string().max(500).optional()
});

const salesReportSchema = Joi.object({
  start_date: Joi.date().iso(),
  end_date: Joi.date().iso().min(Joi.ref('start_date')),
  event_id: Joi.string().uuid(),
  payment_method: Joi.string().valid('mock', 'card', 'bank'),
  limit: Joi.number().integer().min(1).max(1000).default(100),
  offset: Joi.number().integer().min(0).default(0)
});

const revenueReportSchema = Joi.object({
  period: Joi.string().valid('hour', 'day', 'week', 'month').default('day'),
  start_date: Joi.date().iso(),
  end_date: Joi.date().iso().min(Joi.ref('start_date')),
  event_id: Joi.string().uuid()
});

module.exports = {
  createSaleSchema,
  refundSaleSchema,
  salesReportSchema,
  revenueReportSchema
};