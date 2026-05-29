const { sequelize } = require("../sequelize");
const { definePayment } = require("./payment");
const { defineWebhookEvent } = require("./webhookEvent");
const { defineOrphanWebhookEvent } = require("./orphanWebhookEvent");

const Payment = definePayment(sequelize);
const WebhookEvent = defineWebhookEvent(sequelize);
const OrphanWebhookEvent = defineOrphanWebhookEvent(sequelize);

module.exports = { sequelize, Payment, WebhookEvent, OrphanWebhookEvent };

