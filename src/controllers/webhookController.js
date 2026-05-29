const { applyWebhook } = require("../services/paymentService");

/**
 * POST /webhooks/payments
 * Receive webhook from payment gateway
 */
async function handlePaymentWebhook(req, res, next) {
  try {
    const result = await applyWebhook(req.body, req.log);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  handlePaymentWebhook,
};
