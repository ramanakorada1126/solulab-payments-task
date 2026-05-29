const express = require("express");
const pinoHttp = require("pino-http");
const pino = require("pino");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("../swagger.json");
const { env } = require("./config/env");
const { paymentsRouter } = require("./routes/payments");
const { webhooksRouter } = require("./routes/webhooks");
const { errorHandler } = require("./middleware/errorHandler");

function createApp() {
  const app = express();
  const logger = pino({ level: env.logLevel });

  app.use(pinoHttp({ logger, redact: ["req.headers.authorization"] }));
  app.use(express.json({ limit: "1mb" }));

  // Swagger UI
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument, { swaggerOptions: { url: "/swagger.json" } }));
  app.get("/swagger.json", (req, res) => res.json(swaggerDocument));

  app.get("/health", (req, res) => res.json({ ok: true }));
  app.use("/payments", paymentsRouter);
  app.use("/webhooks", webhooksRouter);
  app.use(errorHandler);

  return { app, logger };
}

module.exports = { createApp };

