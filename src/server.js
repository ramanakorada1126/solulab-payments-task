const { createApp } = require("./app");
const { connectDb } = require("./db/sequelize");
const { sequelize } = require("./db/models");
const { env } = require("./config/env");
const { startRetryWorker } = require("./workers/retryWorker");

async function main() {
  const { app, logger } = createApp();

  await connectDb();
  // logger.info({ dialect: env.db.dialect }, "db_connected");
  

  // For assignment simplicity: auto-create tables.
  await sequelize.sync({ force: true });

  const worker = startRetryWorker(logger);
  const server = app.listen(env.port, () => logger.info({ port: env.port }, "server_listening"));

  const shutdown = async () => {
    worker.stop();
    server.close();
    await sequelize.close();
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (require.main === module) {
  main().catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  });
}

module.exports = { main };

