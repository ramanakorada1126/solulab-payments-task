const Joi = require("joi");

const paymentWebhookSchema = Joi.object({
  eventId: Joi.string().min(8).max(128).required(),
  paymentId: Joi.string().guid({ version: "uuidv4" }).required(),
  status: Joi.string().valid("success", "failed").required(),
  providerRef: Joi.string().max(128).optional(),
}).required();

module.exports = { paymentWebhookSchema };

