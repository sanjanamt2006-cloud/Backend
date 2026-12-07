# FinPoint

## Backend and frontend

The backend provides signup, login, and the authenticated current-user endpoint.
The frontend uses these endpoints for account access and restores sessions with
the returned JWT. After signing in, use the Appointments tab to view, book,
reschedule, or cancel appointments; available times are loaded from the
authenticated appointment API. Portfolio charts and figures are sample data;
the backend does not currently provide portfolio or market-data endpoints.

1. Copy `.env.example` to `.env` and set `MONGODB_URI` and a long random
   `JWT_SECRET`.
2. Start the API:

```bash
bun install
bun run dev
```

The API listens on port 8000 by default. In another terminal, start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:8000`. For a separately hosted
API, set `VITE_API_URL` to the API origin (without `/api`) in the frontend
environment and set `FRONTEND_ORIGIN` on the backend to the frontend's origin.

The previous MongoDB connection string was embedded in source code. Rotate that
database credential, then keep the replacement only in `.env`.

## Checks

```bash
bun check
npm --prefix frontend run build
```
