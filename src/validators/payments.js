const Joi = require("joi");

const createPaymentSchema = Joi.object({
  amount: Joi.number().positive().precision(2).required(),
  currency: Joi.string().length(3).uppercase().required(),
});

const idempotencyHeaderSchema = Joi.object({
  "idempotency-key": Joi.string().min(8).max(128).required(),
}).unknown(true);

module.exports = { createPaymentSchema, idempotencyHeaderSchema };

