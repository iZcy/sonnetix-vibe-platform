const Joi = require('joi');

const validationHistorySchema = Joi.object({
  ticket_id: Joi.string().uuid(),
  event_id: Joi.string().uuid(),
  validated_by: Joi.string(),
  result: Joi.string().valid('success', 'invalid', 'already_used'),
  start_date: Joi.date().iso(),
  end_date: Joi.date().iso().min(Joi.ref('start_date')),
  limit: Joi.number().integer().min(1).max(1000).default(100),
  offset: Joi.number().integer().min(0).default(0)
});

const validationStatsSchema = Joi.object({
  event_id: Joi.string().uuid(),
  validated_by: Joi.string(),
  start_date: Joi.date().iso(),
  end_date: Joi.date().iso().min(Joi.ref('start_date'))
});

const validationsByPeriodSchema = Joi.object({
  period: Joi.string().valid('hour', 'day', 'week', 'month').default('hour'),
  event_id: Joi.string().uuid(),
  validated_by: Joi.string(),
  start_date: Joi.date().iso(),
  end_date: Joi.date().iso().min(Joi.ref('start_date'))
});

module.exports = {
  validationHistorySchema,
  validationStatsSchema,
  validationsByPeriodSchema
};