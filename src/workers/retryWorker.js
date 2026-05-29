const { env } = require("../config/env");
const { findDueRetries, processPayment } = require("../services/paymentService");

function startRetryWorker(logger) {
  if (!env.processing.enableRetryWorker) return { stop: () => {} };

  let stopped = false;
  const timer = setInterval(async () => {
    if (stopped) return;
    try {
      const due = await findDueRetries(10);
      for (const p of due) await processPayment(p.id, logger);
    } catch (err) {
      logger?.error({ err }, "retry_worker_error");
    }
  }, env.processing.retryPollIntervalMs);

  timer.unref?.();

  return {
    stop: () => {
      stopped = true;
      clearInterval(timer);
    },
  };
}

module.exports = { startRetryWorker };

