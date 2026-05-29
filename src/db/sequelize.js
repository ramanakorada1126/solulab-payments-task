const { Sequelize } = require("sequelize");
const { env } = require("../config/env");

function createSequelize() {
  const dialect = env.db.dialect;
  if (dialect === "sqlite") {
    return new Sequelize({
      dialect: "sqlite",
      storage: env.db.storage,
      logging: false,
    });
  }

  return new Sequelize(env.db.name, env.db.user, env.db.password, {
    dialect: "mysql",
    host: env.db.host,
    port: env.db.port,
    logging: false,
    pool: { max: 10, min: 0, idle: 10_000 },
  });
}

const sequelize = createSequelize();

async function connectDb() {
  await sequelize.authenticate();
}

module.exports = { sequelize, connectDb };

