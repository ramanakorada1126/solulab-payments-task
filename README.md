# Payment Processing System (Node.js + Express + Joi + Sequelize + MySQL)

Implements a payment lifecycle with retries, idempotency, concurrency control, gateway simulation, and webhook handling.

## API Documentation

### Interactive API Docs (Swagger UI)

Open `http://localhost:3000/api-docs` for full API documentation & testing


## Project Structure

```
src/
├── app.js                 # Express app setup & middleware
├── server.js              # Entry point, database sync, worker startup
├── config/
│   └── env.js            # Environment variables & config loader
├── controllers/           # Request handlers (business logic extraction)
│   ├── paymentController.js
│   └── webhookController.js
├── services/              # Business logic & database operations
│   ├── paymentService.js
│   └── gatewaySimulator.js
├── routes/                # Route definitions (delegated to controllers)
│   ├── payments.js
│   └── webhooks.js
├── validators/            # Joi schema validation rules
│   ├── payments.js
│   └── webhooks.js
├── middleware/            # Express middleware
│   ├── errorHandler.js
│   └── validate.js
├── db/
│   ├── sequelize.js       # Database connection
│   └── models/            # Data models
│       ├── index.js
│       ├── payment.js
│       ├── webhookEvent.js
│       └── orphanWebhookEvent.js
└── workers/               # Background jobs
    └── retryWorker.js
```

## Architecture

- **Controllers**: Handle HTTP requests/responses, call services
- **Services**: Contains all business logic, database queries
- **Validators**: Centralized validation schemas (Joi)
- **Middleware**: Cross-cutting concerns (error handling, logging)
- **Routes**: Clean route definitions, delegated to controllers
- **Models**: Sequelize ORM models

## Requirements

- Node.js 20+
- MySQL 8+ (optional for local run; tests use sqlite in-memory)

## Setup

1. `npm install`
2. `copy .env.example .env` or create `.env`
3. Update `.env` for your MySQL credentials (or set `DB_DIALECT=sqlite` for quick local run)

## Run

- `npm run dev` — Start with nodemon (auto-reload)
- `npm start` — Start normally
- `npm test` — Run tests


### Create Payment (Idempotent)

```bash
POST /payments
Header: Idempotency-Key: <unique-string>
Body: {
  "amount": 99.99,
  "currency": "USD"
}
```

### Process Payment

```bash
POST /payments/:id/process
```

State flow: `pending` → `processing` → `success/failed` (via webhook)

### Get Payment

```bash
GET /payments/:id
```

### Webhook Callback (Idempotent)

```bash
POST /webhooks/payments
Body: {
  "eventId": "evt_unique_id",
  "paymentId": 1,
  "status": "success",  // or "failed"
  "providerRef": "ref_optional"
}
```

## Key Features

✅ **Idempotency** — Duplicate requests return cached responses  
✅ **Retries** — Exponential backoff with configurable max attempts  
✅ **Webhook Handling** — Processes payment status from gateway  
✅ **Orphan Webhooks** — Handles early-arriving webhooks (race conditions)  
✅ **Duplicate Detection** — Ignores duplicate webhook events  
✅ **Transaction Safety** — Database locks prevent race conditions  
✅ **Gateway Simulation** — Realistic success/timeout/failure rates  
✅ **Production Architecture** — MVC pattern with separation of concerns  

## Environment Variables

```env
# Server
PORT=3000
NODE_ENV=development
LOG_LEVEL=info

# Database (MySQL)
DB_DIALECT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=payments_db
DB_USER=root
DB_PASSWORD=

# Or use SQLite (auto-create)
DB_DIALECT=sqlite
DB_STORAGE=./dev.sqlite

# Processing
MAX_ATTEMPTS=3
RETRY_BASE_DELAY_MS=1000
RETRY_POLL_INTERVAL_MS=2000
ENABLE_RETRY_WORKER=true

# Gateway Simulator
GATEWAY_SUCCESS_RATE=0.7      # 70% success
GATEWAY_TIMEOUT_RATE=0.1      # 10% timeout
GATEWAY_MIN_DELAY_MS=200
GATEWAY_MAX_DELAY_MS=1500
```

## Curl Examples

**Health Check:**
```bash
curl http://localhost:3000/health
```

**Create Payment:**
```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: idem_12345678" \
  -d '{"amount":99.99,"currency":"USD"}'
```

**Get Payment:**
```bash
curl http://localhost:3000/payments/1
```

**Process Payment:**
```bash
curl -X POST http://localhost:3000/payments/1/process
```

**Send Webhook:**
```bash
curl -X POST http://localhost:3000/webhooks/payments \
  -H "Content-Type: application/json" \
  -d '{
    "eventId":"evt_12345678",
    "paymentId":1,
    "status":"success",
    "providerRef":"prov_demo"
  }'
```

## Testing

```bash
npm test
```

Uses Jest + Supertest with in-memory SQLite database
