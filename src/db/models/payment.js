const { DataTypes } = require("sequelize");

const PAYMENT_STATUSES = {
  PENDING: "pending",
  PROCESSING: "processing",
  SUCCESS: "success",
  FAILED: "failed",
};

function definePayment(sequelize) {
  const Payment = sequelize.define(
    "Payment",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      currency: { type: DataTypes.STRING(3), allowNull: false },

      status: {
        type: DataTypes.ENUM(...Object.values(PAYMENT_STATUSES)),
        allowNull: false,
        defaultValue: PAYMENT_STATUSES.PENDING,
      },

      idempotencyKey: {
        type: DataTypes.STRING(128),
        allowNull: false,
        unique: true,
      },
      attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      nextRetryAt: { type: DataTypes.DATE, allowNull: true },

      providerRef: { type: DataTypes.STRING(128), allowNull: true },
      lastError: { type: DataTypes.TEXT, allowNull: true },
      processingStartedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
      tableName: "payments",
      underscored: true,
      indexes: [{ unique: true, fields: ["idempotency_key"] }],
    },
  );

  return Payment;
}

module.exports = { definePayment, PAYMENT_STATUSES };
