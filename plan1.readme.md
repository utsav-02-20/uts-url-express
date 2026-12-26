# URL Shortener: Implementation Plan

**Stack:** Node.js, Express 5, React (Vite), MySQL 8, Redis 7, JWT, Zod, Vitest, Supertest, Testcontainers, Docker.

**Rule:** finish and commit each phase before starting the next. Don't copy a line you can't explain.

---

## 1. Scope

**In:** register, login, logout, create, list and delete short links, expiry, click count, rate limiting.

**Out (name these as future work):** custom aliases, analytics dashboard, OAuth, microservices, Kubernetes.

## 2. Architecture

```mermaid
flowchart LR
  B[React / Browser] --> N[Nginx]
  N --> A[Express API]
  A --> R[(Redis: cache, limits, clicks)]
  A --> M[(MySQL: source of truth)]
```

| Layer | Does | Must not |
|---|---|---|
| Route | Maps URL to middleware and controller | Hold logic |
| Controller | Reads request, sends response | Run SQL |
| Service | Business rules | Know about `req` or `res` |
| Repository | SQL only | Make decisions |

## 3. Folder structure

```
url-shortener/
├── server/
│   ├── src/
│   │   ├── config/        env.js db.js redis.js
│   │   ├── routes/        auth.routes.js url.routes.js redirect.routes.js
│   │   ├── controllers/   auth.controller.js url.controller.js
│   │   ├── services/      auth.service.js url.service.js click.service.js
│   │   ├── repositories/  user.repo.js url.repo.js token.repo.js
│   │   ├── middleware/    auth.js validate.js rateLimit.js error.js
│   │   ├── schemas/       auth.schema.js url.schema.js
│   │   ├── utils/         code.js AppError.js
│   │   ├── app.js         builds the app (used by tests)
│   │   └── server.js      listens, starts click flush
│   ├── db/schema.sql
│   ├── tests/             unit/ integration/
│   └── Dockerfile
├── client/                src/ nginx.conf Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

## 4. Database

```sql
CREATE TABLE users (
  id            BIGINT PRIMARY KEY AUTO_INCREMENT,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE urls (
  id         BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id    BIGINT NOT NULL,
  code       VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  long_url   VARCHAR(2048) NOT NULL,
  clicks     BIGINT NOT NULL DEFAULT 0,
  expires_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_created (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE refresh_tokens (
  id         BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id    BIGINT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

Store times in UTC and set `timezone: 'Z'` in the `mysql2` pool.

## 5. API contract

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | No | email, password | 201 | 400, 409, 429 |
| POST | `/auth/login` | No | email, password | 200 + access token + cookie | 400, 401, 429 |
| POST | `/auth/refresh` | Cookie | none | 200 + new pair | 401 |
| POST | `/auth/logout` | Cookie | none | 204 | none |
| POST | `/api/urls` | Bearer | longUrl, expiresAt? | 201 | 400, 401, 429 |
| GET | `/api/urls?page=1` | Bearer | none | 200, 20 per page | 401 |
| DELETE | `/api/urls/:id` | Bearer | none | 204 | 401, 404 |
| GET | `/:code` | No | none | 302 | 404, 410 |

Error format: `{ "error": { "code": "VALIDATION_ERROR", "message": "..." } }`

## 6. Environment variables

```
PORT=3000
BASE_URL=http://localhost:3000
DB_HOST=localhost
DB_USER=app
DB_PASSWORD=change-me
DB_NAME=shortener
REDIS_URL=redis://localhost:6379
ACCESS_SECRET=long-random-string
REFRESH_SECRET=different-long-random-string
```

Commit `.env.example`, never `.env`.

---

## Phase 1: Core shortening

**Tasks**
- [ ] Set up Express, the `mysql2` connection pool and `schema.sql`.
- [ ] Add `AppError` and the error handler.
- [ ] Build create and redirect through all layers, with a temporary seeded user.

```js
// utils/code.js
import { randomInt } from 'node:crypto';
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const makeCode = (n = 7) =>
  Array.from({ length: n }, () => ABC[randomInt(62)]).join('');
```

```js
// services/url.service.js
export async function createUrl(userId, longUrl, expiresAt) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = makeCode();
    try {
      await urlRepo.insert({ userId, code, longUrl, expiresAt });
      return { code, shortUrl: `${env.BASE_URL}/${code}` };
    } catch (err) {
      if (err.code !== 'ER_DUP_ENTRY') throw err;
    }
  }
  throw new AppError(503, 'CODE_GENERATION_FAILED');
}
```

**Done when:** a short link opens the site and an unknown code returns 404.

**Interview:** 62^7 gives about 3.5 trillion codes. The `UNIQUE` index, not a prior lookup, prevents duplicates, so two requests can't race.

## Phase 2: Authentication

**Tasks**
- [ ] Hash passwords with bcrypt (cost 10 to 12).
- [ ] Access token: JWT, 15 minutes, sent as `Authorization: Bearer`.
- [ ] Refresh token: JWT, 7 days, with a random `jwtid`, in an `httpOnly`, `sameSite=strict`, `path=/auth` cookie (`secure` in production).
- [ ] Store only the SHA-256 hash of the refresh token.
- [ ] Rotate on every refresh. If a revoked token is reused, revoke all of that user's tokens.
- [ ] Delete and list only the current user's links.

```js
// services/auth.service.js
export async function refresh(token) {
  const { sub } = verifyRefresh(token);          // bad or expired -> 401
  const claimed = await tokenRepo.revokeIfActive(sha256(token));
  if (!claimed) {                                // reused or logged out
    await tokenRepo.revokeAll(sub);
    throw new AppError(401, 'TOKEN_REUSED');
  }
  return issueTokens(sub);
}
```

```sql
-- revokeIfActive: true when affectedRows = 1
UPDATE refresh_tokens SET revoked_at = UTC_TIMESTAMP()
WHERE token_hash = ? AND revoked_at IS NULL;
```

**Done when:** logout blocks further refresh, and user A gets 404 deleting user B's link.

**Interview:** access tokens are checked without a database call, so they stay short-lived. Logout does not cancel an access token already issued; it lasts until expiry.

## Phase 3: Validation and rate limiting

**Tasks**
- [ ] One `validate(schema)` middleware for all bodies.
- [ ] Allow only `http` and `https`, up to 2048 characters.
- [ ] Limit login and register by IP (10 per minute), link creation by user (30 per minute).
- [ ] Set `app.set('trust proxy', 1)` for the Nginx setup.

```js
export const createUrlSchema = z.object({
  longUrl: z.url({ protocol: /^https?$/ }).max(2048),
  expiresAt: z.iso.datetime().optional(),
});
```

```js
// middleware/rateLimit.js
export const rateLimit = (name, max, sec) => async (req, res, next) => {
  const key = `rl:${name}:${req.userId ?? req.ip}`;
  try {
    const [[, count]] = await redis.multi().incr(key).expire(key, sec, 'NX').exec();
    if (count > max) return res.set('Retry-After', String(sec)).status(429)
      .json({ error: { code: 'RATE_LIMITED' } });
  } catch { /* Redis down: allow the request */ }
  next();
};
```

**Done when:** bad input returns 400 and request 11 to login returns 429.

**Interview:** this is a fixed window. It is simple but allows bursts at window edges. A sliding window or token bucket fixes that.

## Phase 4: Caching and click counting

**Tasks**
- [ ] Configure `ioredis` to fail fast: `maxRetriesPerRequest: 1`, `enableOfflineQueue: false`, `commandTimeout: 200`. Add an `error` listener.
- [ ] Cache-aside on redirect, TTL up to 1 hour, never past expiry.
- [ ] Delete `url:{code}` after deleting a link.
- [ ] Count clicks with `HINCRBY clicks:pending {code} 1`.
- [ ] Flush to MySQL every 10 seconds.

```js
export async function resolve(code) {
  const cached = await redis.get(`url:${code}`).catch(() => null);
  if (cached) return cached;

  const row = await urlRepo.findByCode(code);
  if (!row) throw new AppError(404, 'NOT_FOUND');

  const left = row.expires_at ? Math.floor((row.expires_at - Date.now()) / 1000) : 3600;
  if (row.expires_at && row.expires_at <= new Date()) throw new AppError(410, 'EXPIRED');
  if (left > 0) await redis.set(`url:${code}`, row.long_url, 'EX', Math.min(left, 3600)).catch(() => {});
  return row.long_url;
}
```

**Flush steps**
1. Take a lock with `SET flush:lock 1 NX EX 30`, so only one instance flushes. Release it at the end.
2. If `clicks:flushing` is left from a failed run, process it first. Otherwise `RENAME clicks:pending clicks:flushing`.
3. Read it with `HGETALL`, add the counts in one MySQL transaction, then delete the key.

**Done when:** a second visit skips MySQL, and redirects still work with Redis stopped.

**Interview (trade-offs):**
- A Redis crash can lose recent clicks.
- A crash between the MySQL commit and the key deletion can count a batch twice.
- Clicks made while Redis is down are not counted.
- A redirect racing with a delete can leave a stale cache entry until its TTL ends.

## Phase 5: React client

**Tasks**
- [ ] Pages: Login/Register and Dashboard (create form, table, copy, delete).
- [ ] Keep the access token in memory, not `localStorage`.
- [ ] On page load, call `/auth/refresh` to restore the session.
- [ ] On 401, refresh once and retry. Share one refresh promise, because parallel refreshes would look like token reuse.
- [ ] Use the Vite proxy for `/api` and `/auth` in development.

```js
let pending;
export const refreshOnce = () =>
  (pending ??= doRefresh().finally(() => (pending = null)));
```

This covers one tab. Two tabs refreshing at once can still log the user out; mention it as a known limit.

**Done when:** the full flow works and survives a page reload.

## Phase 6: Tests

| Type | Cases |
|---|---|
| Unit (Vitest) | Code length and characters, retry on duplicate, schema rejects `javascript:` URLs |
| Integration (Supertest + Testcontainers) | Register to redirect, expired link 410, other user's delete 404, refresh reuse 401, rate limit 429, delete clears cache |

In test setup, start the MySQL and Redis containers, set the environment variables, load `schema.sql`, and only then import `app.js`.

**Done when:** `npm test` passes on a clean machine with Docker running.

## Phase 7: Docker and proof

**Tasks**
- [ ] Compose services: `mysql`, `redis`, `api`, `web` (Nginx serving React).
- [ ] Mount `schema.sql` into `/docker-entrypoint-initdb.d/`.
- [ ] Add health checks and `depends_on: condition: service_healthy`.
- [ ] In Compose, set `BASE_URL=http://localhost:8080`, `DB_HOST=mysql` and `REDIS_URL=redis://redis:6379`.
- [ ] Route `/api/`, `/auth/` and 7-character codes to the API; serve React for the rest.

```nginx
location /api/  { proxy_pass http://api:3000; }
location /auth/ { proxy_pass http://api:3000; }
location ~ "^/[0-9A-Za-z]{7}$" { proxy_pass http://api:3000; }
location / { root /usr/share/nginx/html; try_files $uri /index.html; }
```

Add the `X-Forwarded-For` header to the proxied locations so rate limiting sees the real IP.

- [ ] Load test with `npx autocannon -c 50 -d 20 http://localhost:8080/<code>`. It reports 302 as non-2xx, which is expected.
- [ ] Compare with cache on and off, and record requests per second and p99 latency.
- [ ] README: diagram, setup, API table, trade-offs, load test results.

**Done when:** `docker compose up --build` starts everything.

---

## Interview cheat sheet

| Question | Short answer |
|---|---|
| Why MySQL? | Unique constraints, relations and simple indexed lookups |
| Why 302? | Browsers return to the server, so clicks, expiry and deletes work |
| Why not hash the long URL? | Users may want separate links, and truncated hashes collide |
| What if Redis fails? | Redirects use MySQL; rate limiting is off until it returns |
| How to scale? | More API instances, then read replicas, a click queue, and sharding by code |
| Biggest weakness? | Approximate click counts and a fixed-window limiter |
| Security gaps? | No malicious-link scanning or email verification |

## Commit order

1. `chore: project setup and schema`
2. `feat: create and redirect short links`
3. `feat: jwt auth with refresh rotation`
4. `feat: validation and rate limiting`
5. `feat: redis cache and click batching`
6. `feat: react dashboard`
7. `test: unit and integration tests`
8. `chore: docker compose and readme`
