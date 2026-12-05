# Backend

Express 5 API using native ES modules. `main.js` owns the HTTP server and
database lifecycle, `app.js` configures middleware and routes, and requests flow
through routes, controllers, and services. MongoDB connection logic belongs in
`dbs/`; Mongoose models belong in `models/`.

## Setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

Set environment values in `.env` or the deployment environment. Configure
`MONGODB_URI` and `DATABASE_NAME` for the MongoDB server and database;
`main.js` establishes the Mongoose connection before accepting HTTP requests
and closes it during graceful shutdown. When deployed as a Vercel Express
function, the request middleware connects to MongoDB and reuses the warm
instance's connection. `config/env.js` loads dotenv using the
ESM import `dotenv/config` and validates configuration at startup. Set
`CORS_ORIGIN` to a comma-separated list of allowed frontend origins. Set
`TRUST_PROXY_HOPS` only when the service is behind a known number of trusted
reverse proxies. `GOOGLE_CLIENT_ID` must match the OAuth client configured in
the frontend for Google sign-in. Configure distinct random
`ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` values of at least 32 bytes,
plus `ACCESS_TOKEN_EXPIRATION` and `REFRESH_TOKEN_EXPIRATION` durations (for
example, `15m` and `7d`). The refresh token is stored in an HttpOnly cookie and
rotated when `/api/v1/auth/refresh` is called.

## Commands

- `npm run dev` starts the API with nodemon and restarts it when files change.
- `npm start` starts the API for production.
- `npm test` runs the API smoke tests.

The versioned liveness endpoint is `GET /api/v1/health`. Google sign-in uses
`POST /api/v1/auth/google` to verify the credential, upsert the user, and issue
an access token plus an HttpOnly refresh cookie. `POST /api/v1/auth/refresh`
rotates the refresh token; `POST /api/v1/auth/logout` revokes the refresh
session. Rate limiting uses in-memory storage by default; configure a shared
store before deploying multiple backend instances.

Agent data is available through `GET` and `POST /api/v1/agents`, and
`PUT`/`DELETE /api/v1/agents/:agentId`. These routes require the access token
returned by Google sign-in or refresh. The API scopes every query and write to
the normalized email claim in that verified token; clients must not send an
owner email.

For agent directory/profile screens, use `GET /api/v1/agents/summaries` or
`GET /api/v1/agents/:agentId/summary` to retrieve database-calculated totals
without journey records. Journey pages use
`GET /api/v1/agents/:agentId/records?page=1&quota=...` and return up to 20
records. Add or edit a single journey with `POST /api/v1/agents/:agentId/records`
or `PUT /api/v1/agents/:agentId/records/:recordId`; these routes preserve
records outside the current page.
The older `GET /api/v1/agents` response still includes every journey for the
combined transaction dashboard.
Journey records remain embedded in agent documents, so pagination limits API
responses but does not remove MongoDB's per-document size limit. Move journeys
to a separately indexed collection if an agent can accumulate a large history.

Sales and expenses are available through authenticated `GET` and `POST`
requests to `/api/v1/sales` and `/api/v1/expenses`; update a record with
`PUT /api/v1/sales/:recordId` or `PUT /api/v1/expenses/:recordId`. Their
documents use the same verified-email ownership scope. The server derives dues
and paid/remaining status from `totalAmount` and `paidAmount`; clients cannot
override those calculated values. Use `GET /api/v1/sales/summary` and
`GET /api/v1/expenses/summary` for MongoDB-calculated account totals. Summaries
accept an optional `category`, or both `startDate` and `endDate` in `YYYY-MM-DD`
format.
