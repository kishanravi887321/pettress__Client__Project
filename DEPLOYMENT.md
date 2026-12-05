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
- Framework preset: Express (auto-detected from `app.js`)
- Build command: leave the Vercel default
- Install command: `npm install`

Vercel serves the Express application exported by `backend/app.js` as a
serverless function. The API health check is available at
`/api/v1/health`. Do not use `main.js` as the Vercel entry point; it starts a
long-lived HTTP server for local and conventional Node.js hosting.

Set these environment variables in the backend Vercel project:

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `CORS_ORIGIN` | The exact deployed frontend origin, e.g. `https://your-frontend.vercel.app` |
| `TRUST_PROXY_HOPS` | `1` when Vercel is the single trusted proxy in front of the function |
| `GOOGLE_CLIENT_ID` | The Google OAuth web client ID used by the frontend |
| `ACCESS_TOKEN_SECRET` | A random secret of at least 32 bytes |
| `REFRESH_TOKEN_SECRET` | A different random secret of at least 32 bytes |
| `ACCESS_TOKEN_EXPIRATION` | Access lifetime, e.g. `15m` |
| `REFRESH_TOKEN_EXPIRATION` | Refresh lifetime longer than access, e.g. `7d` |

`CORS_ORIGIN` accepts comma-separated exact origins. Add any preview or custom
frontend origins that need to call the API; credentialed CORS is enabled for
the HttpOnly refresh cookie. `PORT` is only used by the local HTTP server and
does not need to be set on Vercel.

Set these environment variables in the frontend Vercel project:

| Variable | Production value |
| --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | The same Google OAuth web client ID |
| `VITE_API_BASE_URL` | The deployed backend URL ending in `/api/v1` |

Add the frontend's local and deployed origins to the Google OAuth client's
authorized JavaScript origins.

## Current application scope

The frontend stores agents and journey records in browser `localStorage`.
Google sign-in calls `POST /api/v1/auth/google`, which verifies the Google
credential and upserts the user's email and profile URL in MongoDB. The backend
currently accepts any Google account with a verified email. It does not yet
provide database-backed agent or journey routes, so those records remain local
to the browser.
