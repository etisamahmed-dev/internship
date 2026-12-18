# Dispatch — Service Booking Platform (React + Node.js)

Customers book local services, providers manage jobs, and an admin approves providers.

```
dispatch-platform/
├── client/   React 18 + Vite + React Router (talks to the API, live chat via Socket.io)
└── server/   Node.js + Express + MongoDB + JWT + Socket.io  (REST API, unchanged)
```

## Run it

You need Node 18+ and a MongoDB instance (local or Atlas).

**1. API**
```bash
cd server
npm install
cp .env.example .env      # set MONGO_URI and the two JWT secrets
npm run seed              # demo data
npm run dev               # http://localhost:5000/api/health
```

**2. React app**
```bash
cd client
npm install
npm run dev               # http://localhost:5173
```
In development Vite proxies `/api` and `/socket.io` to `localhost:5000`, so there is nothing to configure.

### Demo accounts (created by `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Customer | customer@demo.com | demo123 |
| Provider | provider@demo.com | demo123 |
| Admin | admin@dispatch.io | admin123 |

New providers stay **pending** until the admin approves them.

## Production
```bash
cd client && VITE_API_URL=https://your-api.example.com npm run build   # outputs client/dist
```
Set `CLIENT_URL` in `server/.env` to the URL where `client/dist` is hosted (needed for CORS and Socket.io).

## How the old HTML/JS client maps to React

| Before (vanilla) | Now (React) |
|---|---|
| `index.html`, `auth.html`, `*-dashboard.html` | routes `/`, `/auth`, `/dashboard`, `/business`, `/admin` (`src/App.jsx`) |
| `store.js` (localStorage "database") | `src/api.js` — `fetch` wrapper with JWT + automatic refresh |
| `Store.me()`, `UI.guard(role)` | `AuthContext` + `ProtectedRoute` |
| `UI.toast`, `UI.open/close` | `ToastContext`, `<Modal>` |
| `UI.initShell` sidebar | `<DashboardShell>` + `useView()` (hash-synced) |
| `renderX()` + `innerHTML` strings | function components (JSX escapes output, so `UI.esc` is no longer needed) |
| polling `storage` event | Socket.io (`useConversations`) for chat |

`src/pages/` holds one file per screen; each dashboard keeps its views (Browse, Bookings, Services…) as small components in the same file.

## Behaviour differences worth knowing
- **Real data & rules.** Booking status transitions, roles and ratings are now enforced by the server, not the browser.
- **"Reset demo data" button removed** from the admin overview — there is no API for it. Re-run `npm run seed` instead.
- Providers' **business description** is the server's `description` field (was `about`).
- Customers now have an optional **default address** on their profile; it pre-fills bookings.
- The server's review-reply endpoint (`PATCH /api/reviews/:id/reply`) exists but the original UI never had a screen for it, so it isn't in the client yet.
