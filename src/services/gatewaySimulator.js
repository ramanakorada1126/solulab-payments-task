const { env } = require("../config/env");

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function decideOutcome() {
  const r = Math.random();
  if (r < env.gateway.timeoutRate) return "timeout";
  if (r < env.gateway.timeoutRate + env.gateway.successRate) return "success";
  return "failed";
}

function randomProviderRef() {
  return `prov_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

async function simulateGatewayCharge({ paymentId }) {
  const delay = randBetween(env.gateway.minDelayMs, env.gateway.maxDelayMs);
  const outcome = decideOutcome();
  const providerRef = randomProviderRef();
  await sleep(delay);

  if (outcome === "timeout") {
    const err = new Error("Gateway timeout");
    err.code = "GATEWAY_TIMEOUT";
    throw err;
  }

  if (outcome === "failed") {
    const err = new Error("Gateway declined");
    err.code = "GATEWAY_DECLINED";
    err.providerRef = providerRef;
    throw err;
  }

  return { providerRef, status: "success", paymentId };
}

function scheduleWebhooks({ paymentId, providerRef, onWebhook }) {
  const baseEventId = `evt_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const events = [
    { eventId: `${baseEventId}_early`, paymentId, status: "success", providerRef },
    { eventId: `${baseEventId}_dup`, paymentId, status: "success", providerRef },
  ];

  setTimeout(() => onWebhook(events[0]), randBetween(50, 250));
  setTimeout(() => onWebhook(events[1]), randBetween(250, 800));
}

module.exports = { simulateGatewayCharge, scheduleWebhooks };

