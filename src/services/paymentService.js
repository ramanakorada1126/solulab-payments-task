const { Op } = require("sequelize");
const { env } = require("../config/env");
const { Payment, WebhookEvent, OrphanWebhookEvent, sequelize } = require("../db/models");
const { PAYMENT_STATUSES } = require("../db/models/payment");
const { simulateGatewayCharge, scheduleWebhooks } = require("./gatewaySimulator");

function computeBackoffMs(attemptNumber) {
  const base = env.processing.retryBaseDelayMs;
  const ms = base * Math.pow(2, Math.max(0, attemptNumber - 1));
  const jitter = Math.floor(Math.random() * Math.min(250, base));
  return ms + jitter;
}

async function createPayment({ idempotencyKey, amount, currency }) {
  try {
    const created = await Payment.create({
      idempotencyKey,
      amount,
      currency,
      status: PAYMENT_STATUSES.PENDING,
    });
    return { payment: created, created: true };
  } catch (err) {
    if (err?.name === "SequelizeUniqueConstraintError") {
      const existing = await Payment.findOne({ where: { idempotencyKey } });
      return { payment: existing, created: false };
    }
    throw err;
  }
}

async function getPaymentById(id) {
  return Payment.findByPk(id);
}

async function applyWebhook(payload, logger) {
  try {
    await WebhookEvent.create({
      eventId: payload.eventId,
      paymentId: payload.paymentId,
      status: payload.status,
      providerRef: payload.providerRef || null,
      raw: payload,
    });
  } catch (err) {
    if (err?.name === "SequelizeUniqueConstraintError") {
      logger?.info({ eventId: payload.eventId }, "webhook_duplicate_ignored");
      return { applied: false, duplicate: true };
    }
    throw err;
  }

  const payment = await Payment.findByPk(payload.paymentId);
  if (!payment) {
    try {
      await OrphanWebhookEvent.create({
        eventId: payload.eventId,
        paymentId: payload.paymentId,
        status: payload.status,
        providerRef: payload.providerRef || null,
        raw: payload,
      });
    } catch (err) {
      if (err?.name !== "SequelizeUniqueConstraintError") throw err;
    }
    logger?.warn({ paymentId: payload.paymentId }, "webhook_orphan_stored");
    return { applied: true, orphan: true };
  }

  if (payment.status === PAYMENT_STATUSES.SUCCESS && payload.status !== "success") {
    logger?.info({ paymentId: payment.id }, "webhook_conflict_ignored_success_wins");
    return { applied: true, ignored: true };
  }

  if (payload.status === "success") {
    await payment.update({
      status: PAYMENT_STATUSES.SUCCESS,
      providerRef: payload.providerRef || payment.providerRef,
      nextRetryAt: null,
      lastError: null,
      processingStartedAt: null,
    });
    return { applied: true, updated: true };
  }

  await payment.update({
    status: PAYMENT_STATUSES.FAILED,
    providerRef: payload.providerRef || payment.providerRef,
    lastError: "Webhook reported failure",
    processingStartedAt: null,
  });

  return { applied: true, updated: true };
}

async function reconcileOrphanWebhooks(paymentId, logger) {
  const orphans = await OrphanWebhookEvent.findAll({ where: { paymentId } });
  for (const orphan of orphans) {
    await applyWebhook(
      {
        eventId: orphan.eventId,
        paymentId: orphan.paymentId,
        status: orphan.status,
        providerRef: orphan.providerRef || undefined,
      },
      logger,
    );
    await orphan.destroy();
  }
}

async function processPayment(paymentId, logger) {
  const gate = await sequelize.transaction(async (t) => {
    const payment = await Payment.findByPk(paymentId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!payment) {
      const err = new Error("Payment not found");
      err.statusCode = 404;
      throw err;
    }

    if (payment.status === PAYMENT_STATUSES.SUCCESS) return { payment, state: "already_success" };
    if (payment.status === PAYMENT_STATUSES.PROCESSING) {
      const err = new Error("Payment is already processing");
      err.statusCode = 409;
      throw err;
    }

    if (payment.attempts >= env.processing.maxAttempts) {
      await payment.update({ status: PAYMENT_STATUSES.FAILED, nextRetryAt: null }, { transaction: t });
      return { payment, state: "max_attempts_reached" };
    }

    if (payment.nextRetryAt && payment.nextRetryAt.getTime() > Date.now()) {
      const err = new Error("Payment not ready for retry yet");
      err.statusCode = 409;
      throw err;
    }

    const nextAttempts = payment.attempts + 1;
    await payment.update(
      { status: PAYMENT_STATUSES.PROCESSING, attempts: nextAttempts, processingStartedAt: new Date() },
      { transaction: t },
    );
    return { payment, state: "started" };
  });

  if (gate.state !== "started") return gate;

  const payment = await Payment.findByPk(paymentId);
  try {
    const charge = await simulateGatewayCharge({ paymentId: payment.id });
    logger?.info({ paymentId: payment.id, providerRef: charge.providerRef }, "gateway_sent");

    // Update payment with providerRef - keep status as PROCESSING
    // Final status (SUCCESS/FAILED) will be updated by webhook
    await Payment.update(
      {
        providerRef: charge.providerRef,
      },
      { where: { id: payment.id, status: PAYMENT_STATUSES.PROCESSING } },
    );

    scheduleWebhooks({
      paymentId: payment.id,
      providerRef: charge.providerRef,
      onWebhook: (payload) => applyWebhook(payload, logger).catch((e) => logger?.error({ err: e }, "webhook_apply_err")),
    });

    return { payment: await Payment.findByPk(payment.id), state: "awaiting_webhook" };
  } catch (err) {
    logger?.warn({ paymentId: payment.id, err: { message: err.message, code: err.code } }, "gateway_failure");

    const current = await Payment.findByPk(payment.id);
    const attempts = current.attempts;
    const canRetry = attempts < env.processing.maxAttempts;
    const nextRetryAt = canRetry ? new Date(Date.now() + computeBackoffMs(attempts)) : null;

    await current.update({
      status: canRetry ? PAYMENT_STATUSES.PENDING : PAYMENT_STATUSES.FAILED,
      nextRetryAt,
      lastError: err.message,
      providerRef: err.providerRef || current.providerRef,
      processingStartedAt: null,
    });

    return { payment: current, state: canRetry ? "scheduled_retry" : "failed" };
  }
}

async function findDueRetries(limit = 25) {
  return Payment.findAll({
    where: {
      status: PAYMENT_STATUSES.PENDING,
      attempts: { [Op.lt]: env.processing.maxAttempts },
      nextRetryAt: { [Op.lte]: new Date() },
    },
    order: [["nextRetryAt", "ASC"]],
    limit,
  });
}

module.exports = { createPayment, getPaymentById, processPayment, applyWebhook, reconcileOrphanWebhooks, findDueRetries };

