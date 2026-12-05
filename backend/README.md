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
and closes it during graceful shutdown. `config/env.js` loads dotenv using the
ESM import `dotenv/config` and validates configuration at startup. Set
`CORS_ORIGIN` to a comma-separated list of allowed frontend origins. Set
`TRUST_PROXY_HOPS` only when the service is behind a known number of trusted
reverse proxies. `GOOGLE_CLIENT_ID` must match the OAuth client configured in
the frontend for Google sign-in.

## Commands

- `npm run dev` starts the API with nodemon and restarts it when files change.
- `npm start` starts the API for production.
- `npm test` runs the API smoke tests.

The versioned liveness endpoint is `GET /api/v1/health`. Google sign-in uses
`POST /api/v1/auth/google` to verify the credential and create or update a user.
Rate limiting uses in-memory storage by default; configure a shared store
before deploying multiple backend instances.
