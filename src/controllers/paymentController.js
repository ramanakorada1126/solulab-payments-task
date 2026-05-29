const { createPayment, getPaymentById, processPayment, reconcileOrphanWebhooks } = require("../services/paymentService");

/**
 * POST /payments
 * Create a new payment with idempotency support
 */
async function createPaymentHandler(req, res, next) {
  try {
    const idempotencyKey = req.headers["idempotency-key"];
    const { amount, currency } = req.body;

    const { payment, created } = await createPayment({ idempotencyKey, amount, currency });
    await reconcileOrphanWebhooks(payment.id, req.log);

    res.status(created ? 201 : 200).json({ payment });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /payments/:id
 * Retrieve payment details by ID
 */
async function getPaymentHandler(req, res, next) {
  try {
    const payment = await getPaymentById(req.params.id);
    if (!payment) {
      return res.status(404).json({ error: "NotFound", message: "Payment not found" });
    }
    res.json({ payment });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /payments/:id/process
 * Initiate payment processing
 */
async function processPaymentHandler(req, res, next) {
  try {
    const result = await processPayment(req.params.id, req.log);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createPaymentHandler,
  getPaymentHandler,
  processPaymentHandler,
};
