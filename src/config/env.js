const path = require("node:path");

require("dotenv").config({ path: path.resolve(process.cwd(), ".env"), quiet: true });


function asInt(value, fallback) {
  const n = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(n) ? n : fallback;
}

function asFloat(value, fallback) {
  const n = Number.parseFloat(String(value ?? ""));
  return Number.isFinite(n) ? n : fallback;
}

function asBool(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  return String(value).toLowerCase() === "true";
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: asInt(process.env.PORT, 3000),
  logLevel: process.env.LOG_LEVEL || "info",
  
  db: {
    dialect: process.env.DB_DIALECT || "mysql",
    host: process.env.DB_HOST || "127.0.0.1",
    port: asInt(process.env.DB_PORT, 3306),
    name: process.env.DB_NAME || "payments_db",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    storage: process.env.DB_STORAGE || "./dev.sqlite",
  },

  processing: {
    maxAttempts: asInt(process.env.MAX_ATTEMPTS, 3),
    retryBaseDelayMs: asInt(process.env.RETRY_BASE_DELAY_MS, 1000),
    retryPollIntervalMs: asInt(process.env.RETRY_POLL_INTERVAL_MS, 2000),
    enableRetryWorker: asBool(process.env.ENABLE_RETRY_WORKER, true),
  },

  gateway: {
    successRate: asFloat(process.env.GATEWAY_SUCCESS_RATE, 0.7),
    timeoutRate: asFloat(process.env.GATEWAY_TIMEOUT_RATE, 0.1),
    minDelayMs: asInt(process.env.GATEWAY_MIN_DELAY_MS, 200),
    maxDelayMs: asInt(process.env.GATEWAY_MAX_DELAY_MS, 1500),
  },
};

module.exports = { env };
