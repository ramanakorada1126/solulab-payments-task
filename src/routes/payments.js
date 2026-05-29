const express = require("express");
const { validate } = require("../middleware/validate");
const { createPaymentSchema, idempotencyHeaderSchema } = require("../validators/payments");
const { createPaymentHandler, getPaymentHandler, processPaymentHandler } = require("../controllers/paymentController");

const router = express.Router();

// Create payment
router.post(
  "/",
  validate(idempotencyHeaderSchema, "headers"),
  validate(createPaymentSchema),
  createPaymentHandler,
);

// Get payment by ID
router.get("/:id", getPaymentHandler);

// Process payment
router.post("/:id/process", processPaymentHandler);

module.exports = { paymentsRouter: router };

