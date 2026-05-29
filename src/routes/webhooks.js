const express = require("express");
const { validate } = require("../middleware/validate");
const { paymentWebhookSchema } = require("../validators/webhooks");
const { handlePaymentWebhook } = require("../controllers/webhookController");

const router = express.Router();

// Receive payment webhook
router.post(
  "/payments",
  validate(paymentWebhookSchema),
  handlePaymentWebhook,
);

module.exports = { webhooksRouter: router };

