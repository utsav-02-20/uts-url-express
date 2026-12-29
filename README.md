# URL Shortener

Full-stack URL shortener built with Node.js, Express 5, React (Vite), MySQL 8, Redis 7, Nginx, and Docker Compose.

## Architecture

```mermaid
flowchart LR
  B[React / Browser] --> N[Nginx]
  N --> A[Express API]
  A --> R[(Redis: cache, limits, clicks)]
  A --> M[(MySQL: source of truth)]
```

Backend layers (`server/src/`):

| Layer | Responsibility |
|---|---|
| `routes/` | Maps URLs to middleware and controllers |
| `controllers/` | Reads request data, sets cookies/headers, sends responses |
| `services/` | Business logic (code generation, auth rotation, caching, click flushing) |
| `repositories/` | Parameterized SQL queries only (`mysql2/promise`, UTC `timezone: 'Z'`) |

## Features

- Register, login, refresh rotation with reuse detection, and logout
- Short link creation (7-char base62 via `node:crypto` `randomInt` with duplicate-key retry)
- User-scoped paginated listing (20/page) and deletion
- `302` redirects with expiry (`410`) and not-found (`404`) handling
- Zod v4 request validation (`http`/`https` only, max 2048 chars, optional ISO datetime)
- Redis fixed-window rate limiting (`10/min` per IP on auth, `30/min` per user on link creation, fail-open)
- Cache-aside redirect caching (TTL up to 1 hour, capped at expiry) and invalidation on delete
- Batched click counting (`HINCRBY clicks:pending`) flushed every 10 seconds inside a MySQL transaction
- React dashboard with in-memory access tokens, session restore on load, and single-flight refresh retry

## Quick Start (Docker Compose)

```bash
cp .env.example .env
# Update ACCESS_SECRET, REFRESH_SECRET, and DB_PASSWORD for non-dev use
docker compose up --build
```

Open `http://localhost:8080`. Nginx routes `/api/`, `/auth/`, `/health`, and 7-character short codes to Express (`api:3000`) and serves the built React app for everything else.

> `docker-compose.yml` sets `COOKIE_SECURE=false` by default so refresh cookies work over local `http://localhost:8080`. Set `COOKIE_SECURE=true` behind HTTPS in production.

## Local Development

```bash
# Backend (requires MySQL 8 and Redis 7 matching .env)
cd server
npm install
npm run dev

# Frontend (proxies /api and /auth to http://localhost:3000)
cd client
npm install
npm run dev
```

## Tests

```bash
# Server: all tests (unit + mocked integration + MySQL 8 / Redis 7 Testcontainers)
cd server
npm test

# Server: fast tests without Docker
npm run test:mocked

# Server: Testcontainers e2e suite only (requires Docker running)
npm run test:e2e

# Client: unit tests and production build
cd client
npm test
npm run build
```

## API Contract

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| `POST` | `/auth/register` | No | `email`, `password` | `201` | `400`, `409`, `429` |
| `POST` | `/auth/login` | No | `email`, `password` | `200` + access token + cookie | `400`, `401`, `429` |
| `POST` | `/auth/refresh` | Cookie | none | `200` + rotated cookie & access token | `401` |
| `POST` | `/auth/logout` | Cookie | none | `204` | none |
| `POST` | `/api/urls` | Bearer | `longUrl`, `expiresAt?` | `201` | `400`, `401`, `429` |
| `GET` | `/api/urls?page=1` | Bearer | none | `200` (20/page) | `401` |
| `DELETE` | `/api/urls/:id` | Bearer | none | `204` | `401`, `404` |
| `GET` | `/:code` | No | none | `302` | `404`, `410` |
| `GET` | `/health` | No | none | `200` | — |

Error shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

## Load Test Results

Measured against the Docker Compose stack on Windows using:

```bash
npx autocannon -c 50 -d 20 http://localhost:8080/<code>
```

(`302` responses are reported as non-2xx by `autocannon`, which is expected.)

| Mode | Total `302` (20s) | Avg Req/Sec | Median Req/Sec | Latency p50 | Latency Avg | Latency p99 |
|---|---:|---:|---:|---:|---:|---:|
| Cache **ON** (Redis 7 running) | 19,136 | 956.8 | 946 | 44 ms | 51.73 ms | 196 ms |
| Cache **OFF** (Redis stopped, MySQL 8 fallback) | 12,793 | 639.65 | 648 | 73 ms | 77.5 ms | 159 ms |

With Redis enabled, average throughput increased by **~50%** (`956.8` vs `639.65` req/s) and median latency dropped by **40%** (`44 ms` vs `73 ms`). In this single run, p99 latency was slightly higher with cache on (`196 ms` vs `159 ms`) while serving 50% more requests/sec and running `HINCRBY` on every redirect.

## Trade-offs & Known Limits

- **Click counting:** A Redis crash can lose recent unflushed clicks; a crash between MySQL commit and deleting `clicks:flushing` can count a batch twice; clicks made while Redis is down are not counted.
- **Caching:** A redirect racing with a delete can leave a stale cache entry until its TTL expires.
- **Rate limiting:** Fixed-window counters allow bursts across window boundaries; Redis outages fail open.
- **Auth:** Logout cannot revoke an already-issued access token before its 15-minute expiry. The client shares one refresh promise per tab; two tabs refreshing simultaneously can trigger reuse detection and log the user out.
- **Security gaps:** No malicious-link scanning or email verification.

## Future Work

- Custom aliases
- Analytics dashboard
- OAuth login
- Microservices extraction & Kubernetes deployment
