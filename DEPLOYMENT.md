# Vercel deployment

Deploy the frontend and backend as **two Vercel projects** from this repository.
Set each project's Root Directory to the corresponding subfolder.

## Frontend

- Root Directory: `frontend`
- Framework preset: Vite (auto-detected)
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

`frontend/vercel.json` rewrites client-side routes such as `/dashboard` and
`/agents/:agentId` to the Vite entry point so they also work after a refresh.

## Backend

- Root Directory: `backend`
- Framework preset: Express (pinned by `backend/vercel.json`)
- Build command: leave the Vercel default
- Install command: `npm install`

`backend/vercel.json` is at the Vercel project's root when the project's Root
Directory is set to `backend`. Vercel uses the Express app exported from
`app.js` as a serverless function; the API health check is available at
`/api/v1/health`. Do not use `main.js` as the Vercel entry point; it starts a
long-lived HTTP server for local and conventional Node.js hosting.

API requests are limited per client IP using a token bucket with a capacity of
60 requests and a refill rate of one request per second. Production bucket
state is stored atomically in MongoDB and expires after inactivity, so the
limit is shared across Vercel instances.

Set these environment variables in the backend Vercel project:

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | MongoDB Atlas connection URI for the production cluster |
| `DATABASE_NAME` | The production database name |
| `CORS_ORIGIN` | The exact deployed frontend origin, e.g. `https://your-frontend.vercel.app` |
| `TRUST_PROXY_HOPS` | `1` when Vercel is the single trusted proxy in front of the function |
| `GOOGLE_CLIENT_ID` | The Google OAuth web client ID used by the frontend |
| `ACCESS_TOKEN_SECRET` | A random secret of at least 32 bytes |
| `REFRESH_TOKEN_SECRET` | A different random secret of at least 32 bytes |
| `ACCESS_TOKEN_EXPIRATION` | Access lifetime, e.g. `15m` |
| `REFRESH_TOKEN_EXPIRATION` | Refresh lifetime longer than access, e.g. `7d` |

`CORS_ORIGIN` accepts comma-separated exact origins. Add any preview or custom
frontend origins that need to call the API; credentialed CORS is enabled for
the secure, HttpOnly refresh cookie. Allow the deployed backend to reach the
MongoDB cluster using the database provider's supported network access rules.
The Express app connects to MongoDB on request and reuses the connection while
the serverless instance remains warm. `PORT` is only used by the local HTTP
server and does not need to be set on Vercel.

Set these environment variables in the frontend Vercel project:

| Variable | Production value |
| --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | The same Google OAuth web client ID |
| `VITE_API_BASE_URL` | The deployed backend URL ending in `/api/v1` |

Add the frontend's local and deployed origins to the Google OAuth client's
authorized JavaScript origins.

## Current application scope

Google sign-in verifies the credential and upserts the user in MongoDB.
Agent journeys, sales, and expenses are also stored in MongoDB and scoped to
the verified account email. The frontend calls the deployed API using
`VITE_API_BASE_URL`; no production record data should be stored only in browser
`localStorage`.
