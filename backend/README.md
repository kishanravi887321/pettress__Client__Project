# Backend

Express 5 API using native ES modules. `main.js` owns the HTTP server lifecycle,
`app.js` configures middleware and routes, and requests flow through routes,
controllers, and services. Database adapters and models belong in `dbs/` and
`models/`; they are not connected until the project selects a database.

## Setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

Set environment values in `.env` or the deployment environment. `config/env.js`
loads dotenv using the ESM import `dotenv/config` and validates configuration
at startup. Set `CORS_ORIGIN` to a comma-separated list of allowed frontend
origins. Set `TRUST_PROXY_HOPS` only when the service is behind a known number
of trusted reverse proxies.

## Commands

- `npm run dev` starts the API with Node's watch mode.
- `npm start` starts the API for production.
- `npm test` runs the API smoke tests.

The versioned liveness endpoint is `GET /api/v1/health`. Rate limiting uses
in-memory storage by default; configure a shared store before deploying multiple
backend instances.
