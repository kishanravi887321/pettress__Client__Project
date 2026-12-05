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

`CORS_ORIGIN` accepts comma-separated exact origins. Add any preview or custom
frontend origins that need to call the API. `PORT` is only used by the local
HTTP server and does not need to be set on Vercel.

## Current application scope

The frontend currently stores agents and journey records in browser
`localStorage`; it does not call the backend yet. The backend currently exposes
the health endpoint and has no database-backed agent or journey routes. Deploying
both projects makes each app available on Vercel but does not connect them or
provide cross-device persistence.
