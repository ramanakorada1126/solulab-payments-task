const { DataTypes } = require("sequelize");

function defineOrphanWebhookEvent(sequelize) {
  const OrphanWebhookEvent = sequelize.define(
    "OrphanWebhookEvent",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      eventId: { type: DataTypes.STRING(128), allowNull: false, unique: true },
      paymentId: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.ENUM("success", "failed"), allowNull: false },
      providerRef: { type: DataTypes.STRING(128), allowNull: true },
      raw: { type: DataTypes.JSON, allowNull: true },
    },
    { tableName: "orphan_webhook_events", underscored: true },
  );

  return OrphanWebhookEvent;
}

module.exports = { defineOrphanWebhookEvent };
