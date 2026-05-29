const request = require("supertest");

process.env.DB_DIALECT = "sqlite";
process.env.DB_STORAGE = ":memory:";
process.env.ENABLE_RETRY_WORKER = "false";

const { createApp } = require("../src/app");
const { sequelize } = require("../src/db/models");

let app;

beforeAll(async () => {
  ({ app } = createApp());
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

test("create payment is idempotent", async () => {
  const key = "idem_12345678";
  const first = await request(app)
    .post("/payments")
    .set("Idempotency-Key", key)
    .send({ amount: 10.5, currency: "INR" })
    .expect(201);

  const second = await request(app)
    .post("/payments")
    .set("Idempotency-Key", key)
    .send({ amount: 10.5, currency: "INR" })
    .expect(200);

  expect(first.body.payment.id).toBe(second.body.payment.id);
});

