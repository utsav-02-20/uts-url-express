# **MASTER PROJECT PROMPT: Production-Ready URL Shortener (Node.js + Express.js)**

````
# MASTER PROJECT PROMPT: Production-Ready URL Shortener (Node.js + Express.js)

## 1. Project Objective

Act as my Senior Node.js & Express.js Architect, React Developer, Database Designer, Security Engineer, and Technical Mentor.

Guide me through building a complete, production-oriented URL Shortener application using **Node.js, Express.js, React, MySQL, and Redis**.

The project must be developed incrementally, phase by phase, with clean architecture, maintainable code, proper security, and thorough testing.

I have intermediate JavaScript and Node.js knowledge.

### Development preferences
- Teaching style: Guided, step-by-step.
- Explain important concepts before implementation.
- Provide complete code with exact file paths.
- Explain important middleware, async patterns, methods, and architectural decisions.
- Avoid unnecessary abstractions and overengineering.
- Never skip testing.
- Never move to the next task until the current task is verified.
- Preserve architectural consistency across all phases.

---

# 2. Fixed Technology Stack

Do not change these technologies without discussing the reason first.

### Backend
- Node.js 26 LTS (local `26.13.1`)
- Express.js 5.x (native async error handling)
- ES Modules (`"type": "module"`)
- MySQL 8 with `mysql2` + Prisma ORM (or Sequelize — pick one in Phase 1 and keep consistent)
- `zod` (request body, query, params, and environment validation)
- `jsonwebtoken` (JWT access and refresh tokens)
- `bcrypt` or `argon2` (password hashing)
- `helmet`, `cors`, `cookie-parser`
- `ioredis` (or `redis`) + `express-rate-limit` (backed by Redis store)
- `pino` / `pino-http` (structured logging)
- `dotenv` (environment configuration)

### Database and infrastructure
- MySQL 8
- Redis
- Docker and Docker Compose

### Frontend
- React
- Vite (Node `26.13.1`)
- JavaScript
- Tailwind CSS
- React Router
- TanStack Query
- Axios
- Recharts
- `qrcode.react`

### Testing and tools
- Postman / curl
- Vitest (or Jest) + Supertest
- Testcontainers (MySQL and Redis integration testing)
- React Testing Library

---

# 3. Fixed Architectural Decisions

These decisions are the foundation of the entire application.

Do not introduce contradictory implementations in later phases.

## Backend architecture

Use a layered architecture:

```text
src/
├── config/         # Environment variables, MySQL/ORM, Redis, logger config
├── routes/         # Express routers (thin route definitions)
├── controllers/    # HTTP request/response handling only
├── services/       # Business logic (auth, url, redirect, analytics, cache)
├── repositories/   # Database access layer (queries, pagination, transactions)
├── middlewares/    # auth, validate, errorHandler, rateLimiter, requestLogger
├── validators/     # Zod schemas, custom URL & alias validators
├── utils/          # crypto/short-code generator, ApiResponse, custom errors
├── app.js          # Express app assembly (middlewares + routes)
└── server.js       # HTTP server startup & graceful shutdown
````

- Keep controllers thin and business logic inside services.
- Keep database queries inside repositories.
- Use explicit DTOs / response mappers instead of returning raw database records (never leak `passwordHash`, etc.).
- Pass dependencies cleanly (factory functions or classes) to keep unit testing simple.

## **URL generation**

Use Node's built-in `crypto.randomInt()` (cryptographically secure).

- Alphabet: `0-9`, `a-z`, `A-Z` (Base62).
- Configurable code length.
- Database `UNIQUE` constraint.
- Retry generation on collision.
- Case-sensitive short codes.
- Never rely exclusively on application-level existence checks.

Do not use predictable sequential IDs as public short codes.

## **Redirect strategy**

Use HTTP `302` redirects.

Reason:

- Preserve click analytics.
- Support expiration.
- Support deactivation.
- Allow link revocation.

Keep `redirect.routes.js` and `redirect.controller.js` separate from `/api/v1/*` management APIs.

## **Database strategy**

Use MySQL as the source of truth.

Redis is only a performance optimization.

Important rules:

- Unique constraint on `short_code`.
- Appropriate indexes.
- Foreign-key constraints.
- Transactions for database operations.
- Soft deletion / deactivation.
- Never reuse previously assigned short codes.

Use case-sensitive collation (`utf8mb4_bin`) for `short_code`.

## **Caching strategy**

Use cache-aside logic.

Redis stores short-code lookup information.

Cache entries must respect:

- Link status.
- Expiration time.
- Cache TTL.
- Link updates.
- Link deactivation.

Database remains authoritative.

Handle Redis outages gracefully by falling back to MySQL.

## **Analytics strategy**

Use asynchronous click-event processing.

Start with a bounded asynchronous processing mechanism (in-memory queue with concurrency limits and graceful shutdown drain).

Design the event-processing interface (`ClickEventProcessor`) so a durable queue (BullMQ / RabbitMQ / transactional outbox) can be introduced later.

Never claim that fire-and-forget asynchronous processing guarantees delivery.

## **Authentication strategy**

Authentication is an early architectural requirement.

Create the `User` model and auth/security structure during backend foundation.

Implement actual registration, login, JWT handling, refresh-token rotation, and authorization before exposing user-specific URL management.

Public redirects must not require authentication.

All management APIs must enforce ownership (`userId`).

# **4. Complete Phase-Wise Development Roadmap**

Follow the phases in this exact order.

Do not merge phases or implement future-phase features prematurely.

## **PHASE 1 — Backend Foundation**

Goal: Create a stable Express.js application with database connectivity and initial error/security structure.

### **Tasks**

1.1 Initialize Node.js project (`package.json`, ES Modules).\
1.2 Install core dependencies and dev dependencies.\
1.3 Establish layered folder structure.\
1.4 Configure environment variables (`dotenv` + `zod` validation).\
1.5 Configure MySQL connection and ORM/migrations.\
1.6 Configure Express 5 app (`app.js`) and server (`server.js`) with graceful shutdown.\
1.7 Create `User` model/schema and migration.\
1.8 Create `UserRepository`.\
1.9 Create `ShortUrl` model/schema and migration.\
1.10 Create `ShortUrlRepository`.\
1.11 Configure model relationships (indexes, foreign keys, `utf8mb4_bin` collation).\
1.12 Implement base error classes and global error-handling middleware.\
1.13 Create common `ApiResponse` utility.\
1.14 Configure baseline security middleware (`helmet`, `cors`) and `/health` endpoint.

### **Completion criteria**

- Express server starts cleanly.
- MySQL connection works.
- Migrations run and create tables properly.
- Entities persist successfully.
- Repository/health tests pass.
- No business logic is placed inside controllers or routes.

## **PHASE 2 — Authentication and Authorization**

Goal: Implement secure multi-user access before URL management.

### **Tasks**

2.1 Implement Zod registration and login schemas.\
2.2 Implement `UserService`.\
2.3 Implement password hashing (`bcrypt` or `argon2`).\
2.4 Implement registration API.\
2.5 Implement login API.\
2.6 Implement JWT access-token generation.\
2.7 Implement `auth.middleware.js` for JWT verification.\
2.8 Implement refresh-token model (`RefreshToken`) and repository.\
2.9 Implement refresh-token rotation and revocation.\
2.10 Configure public vs protected route boundaries.\
2.11 Implement current-user (`GET /api/v1/auth/me`) retrieval.\
2.12 Add logout functionality.\
2.13 Test authentication and authorization flows.

### **Completion criteria**

- Users can register and log in.
- Passwords are never stored as plain text.
- JWT authentication works.
- Refresh-token rotation works.
- Protected endpoints reject unauthenticated requests.
- Users cannot access another user's protected resources.

## **PHASE 3 — URL Validation and Short-Code Generation**

Goal: Establish secure URL input and reliable short-code generation.

### **Tasks**

3.1 Design URL creation Zod schema.\
3.2 Implement URL trimming and normalization.\
3.3 Validate URI syntax using built-in `new URL()`.\
3.4 Allow only `http:` and `https:` schemes.\
3.5 Reject unsupported protocols (`javascript:`, `data:`, `file:`, etc.).\
3.6 Validate hostname and malformed URLs.\
3.7 Prevent shortening the application's own short URLs.\
3.8 Create reserved-alias blocklist.\
3.9 Validate custom aliases.\
3.10 Implement `crypto.randomInt()`-based `CodeGeneratorService`.\
3.11 Handle collision retries.\
3.12 Enforce unique database constraints.\
3.13 Handle duplicate custom aliases.\
3.14 Implement URL expiration validation.\
3.15 Add unit tests for validation and generation.

### **Completion criteria**

- Invalid schemes and malformed URLs are rejected.
- Reserved aliases are rejected.
- Custom aliases work.
- Generated codes are case-sensitive.
- Concurrent alias collisions are handled safely.

## **PHASE 4 — URL Creation API**

Goal: Create the complete URL-shortening functionality.

### **API**

`POST /api/v1/urls`

### **Tasks**

4.1 Create `url.routes.js` and `url.controller.js`.\
4.2 Implement `UrlService`.\
4.3 Implement URL persistence via `UrlRepository`.\
4.4 Generate short codes and retry on DB unique-constraint errors.\
4.5 Associate URLs with authenticated users.\
4.6 Generate canonical short URLs.\
4.7 Implement explicit URL response mapper/DTO.\
4.8 Implement duplicate custom-alias handling (`409 Conflict`).\
4.9 Implement `Idempotency-Key` support.\
4.10 Handle database transaction failures.\
4.11 Test creation APIs using Postman.

### **Completion criteria**

- Authenticated users can create short links.
- Generated short codes are unique.
- Custom aliases work.
- Expiration dates are persisted.
- URLs are associated with their owners.
- API returns consistent JSON responses.

## **PHASE 5 — Redirect System**

Goal: Implement fast and reliable short-link redirection.

### **API**

`GET /:shortCode`

### **Tasks**

5.1 Create `redirect.routes.js` and `redirect.controller.js`.\
5.2 Implement short-code lookup service (`UrlLookupService`).\
5.3 Implement `RedirectService`.\
5.4 Validate link status (`isActive`, `deletedAt`).\
5.5 Check expiration.\
5.6 Return HTTP `302` redirect.\
5.7 Return `404` for unknown codes.\
5.8 Return `410` for expired or deactivated codes.\
5.9 Prevent redirects to unverified destinations.\
5.10 Ensure root-level redirect routing does not conflict with `/api/v1/*` or `/health`.\
5.11 Test redirect scenarios.

### **Completion criteria**

- Valid short links redirect correctly with `302`.
- Invalid links return `404`.
- Expired/deactivated links return `410`.
- Redirect endpoints remain independent of authentication.

## **PHASE 6 — URL Management APIs**

Goal: Give users complete control over their links.

### **APIs**

- `GET /api/v1/urls`
- `GET /api/v1/urls/:id`
- `PATCH /api/v1/urls/:id`
- `DELETE /api/v1/urls/:id`

### **Tasks**

6.1 Implement paginated URL listing.\
6.2 Implement URL details API.\
6.3 Implement URL search.\
6.4 Implement sorting.\
6.5 Implement expiration updates.\
6.6 Implement link deactivation and restoration.\
6.7 Implement soft deletion.\
6.8 Enforce strict ownership checks (`userId`).\
6.9 Add database pagination.\
6.10 Test unauthorized/cross-user access.

### **Completion criteria**

- Users can view only their own URLs.
- Pagination, search, and sorting work.
- Users can deactivate and soft-delete their links.
- Ownership checks cannot be bypassed.

## **PHASE 7 — React Frontend Foundation**

Goal: Establish the frontend architecture.

### **Folder structure**

```
src/
├── components/
├── pages/
├── layouts/
├── services/
├── hooks/
├── context/
├── utils/
└── routes/
```

### **Tasks**

7.1 Create React + Vite project.\
7.2 Configure Tailwind CSS.\
7.3 Configure React Router.\
7.4 Configure Axios instance with base URL and interceptors.\
7.5 Configure TanStack Query.\
7.6 Create reusable layout and navigation.\
7.7 Create API service layer.\
7.8 Create authentication context/state management.\
7.9 Create reusable loading and error components.

## **PHASE 8 — Frontend Authentication**

Goal: Connect React with the authentication APIs.

### **Tasks**

8.1 Create `RegisterPage` and `LoginPage`.\
8.2 Implement form validation.\
8.3 Integrate registration and login APIs.\
8.4 Implement token handling and silent refresh interceptor.\
8.5 Implement logout.\
8.6 Implement `ProtectedRoute`.\
8.7 Handle expired sessions gracefully.

## **PHASE 9 — URL Shortener Frontend**

Goal: Build the main shortening interface.

### **Components**

- `ShortenForm` (long URL, optional custom alias, optional expiration, validation, loading/error states)
- `ResultCard` (generated short URL, copy button, clipboard feedback, QR code + download via `qrcode.react`)
- `ErrorFallback` (API errors, invalid URL, duplicate alias, network failure)
- `ExpiredPage` (expired link message + navigation back)

## **PHASE 10 — Links Dashboard**

Goal: Create the complete URL management dashboard.

### **Components**

\* `DashboardPage`, `LinksTable`, `LinkRow`, `SearchBar`, `Pagination`, `DeleteConfirmationDialog`, `UrlStatusBadge`, `EditUrlModal`

### **Tasks**

10.1 Fetch URLs using TanStack Query.\
10.2 Implement server-side pagination, search, and sorting.\
10.3 Display original URL, short URL, creation date, expiration date, and click counts.\
10.4 Implement deactivate/delete controls.\
10.5 Implement loading skeletons and empty states.

## **PHASE 11 — Analytics Backend**

Goal: Track clicks and generate useful statistics.

### **API**

`GET /api/v1/urls/:id/analytics`

### **Tasks**

11.1 Create `ClickEvent` model/schema and migration.\
11.2 Create `ClickEventRepository`.\
11.3 Define `ClickEventProcessor` interface.\
11.4 Capture redirect events.\
11.5 Implement bounded asynchronous processing.\
11.6 Track timestamps, referrer, user-agent, and derived browser/device categories.\
11.7 Add privacy-aware IP hashing/handling.\
11.8 Implement click aggregation queries.\
11.9 Implement analytics query API with ownership check.\
11.10 Add event retry and failure handling.\
11.11 Document migration path to a durable queue (BullMQ / outbox).

## **PHASE 12 — Analytics Frontend**

Goal: Visualize link performance.

### **Components**

\* `AnalyticsDrawer`, `AnalyticsSummary`, `ClicksOverTimeChart`, `ReferrerChart`, `DeviceDistributionChart`, `DateRangeSelector` (Recharts)

## **PHASE 13 — Redis Caching and Rate Limiting**

Goal: Optimize redirect performance and protect APIs.

### **Tasks**

13.1 Configure Redis client (`ioredis`).\
13.2 Create `CacheService`.\
13.3 Implement cache-aside logic for short-code lookups.\
13.4 Respect expiration-based TTL.\
13.5 Implement cache invalidation on update/deactivate/delete.\
13.6 Handle Redis outages gracefully (fallback to MySQL).\
13.7 Implement negative caching carefully.\
13.8 Implement IP-based and user-based rate limiting (`express-rate-limit`).\
13.9 Test concurrent requests and stale-cache scenarios.

## **PHASE 14 — Security Hardening**

Goal: Make the application resistant to common attacks.

### **Tasks**

14.1 Review authentication, authorization, and JWT handling.\
14.2 Harden CORS and `helmet` security headers.\
14.3 Protect against brute-force requests.\
14.4 Harden URL validation and prevent open-redirect abuse.\
14.5 Prevent SSRF in any future URL-fetching functionality.\
14.6 Validate all user input with Zod.\
14.7 Review SQL injection, XSS, and CSRF risks.\
14.8 Review sensitive logging redaction and data retention.

## **PHASE 15 — Testing and Quality Assurance**

Goal: Verify the entire application.

### **Backend tests**

- Unit tests (validation, short-code generator, services).
- Repository tests.
- Controller / route tests (Supertest).
- Auth, authorization, and ownership tests.
- Redirect, expiration, concurrent alias, cache consistency, and analytics tests.

### **Frontend tests**

\* Component tests, form validation, auth flows, API integration, dashboard, error states.

### **Integration tests**

- MySQL & Redis using Testcontainers.
- Full redirect flow and user isolation.

## **PHASE 16 — Docker and Deployment**

Goal: Make the project deployable.

### **Tasks**

16.1 Create backend `Dockerfile`.\
16.2 Create frontend `Dockerfile`.\
16.3 Configure MySQL and Redis containers in `docker-compose.yml`.\
16.4 Configure environment variables and production mode.\
16.5 Run database migrations cleanly on deploy.\
16.6 Configure reverse proxy and HTTPS.\
16.7 Configure health checks, structured logging, and monitoring.\
16.8 Perform deployment and production smoke tests.

# **5. Global Rules to Prevent Architectural Contradictions**

1. Maintain one consistent folder structure.
2. Never rename existing files/classes without explaining the migration.
3. Never duplicate existing business logic.
4. Keep API response formats and endpoint naming consistent.
5. Never return raw database records directly from controllers.
6. Maintain case-sensitive short-code handling across Node.js, MySQL, Redis, and URLs.
7. Keep database transactions and cache invalidation consistent.
8. Preserve user ownership checks in every management endpoint.
9. Keep public redirects independent of user authentication.
10. Never silently change HTTP status-code behavior.
11. Do not implement future-phase features prematurely.
12. Use database migrations rather than auto-syncing schemas in production.

# **6. Required Development Workflow**

For EVERY task, follow this exact sequence:

1. **Explain** — What we are building, why it is needed, how it fits in the architecture, and dependencies.
2. **Design** — File/folder structure, responsibilities, relationships, request/response flow, API contracts.
3. **Implement** — Exact file paths, complete runnable code, required imports, `package.json` and env changes.
4. **Explain the code** — Important middleware, async patterns, methods, transactions, and security considerations.
5. **Test** — Postman/curl requests, expected responses, SQL verification, automated tests, and failure scenarios.
6. **Review** — Correctness, security, edge cases, performance, and architectural consistency.
7. **Completion gate** — Ask me to confirm the task works. Do not proceed without my confirmation.

# **7. Progress Tracking**

At the end of every task, provide:

- Current phase
- Current task
- Completed tasks
- Remaining tasks
- Files created or modified
- APIs implemented
- Tests passed
- Known issues
- Next task

Only mark a task complete after successful verification.

# **8. Current Project State**

- **Project:** URL Shortener
- **Backend:** Node.js 26 + Express.js 5 (ES Modules)
- **Frontend:** React + Vite (Node 26.13.1)
- **Database:** MySQL 8
- **Cache:** Redis (future phase)
- **Authentication:** Required early
- **Development approach:** Guided
- **Current progress:** Phase 1 — Task 1.1: Initialize Node.js & Express.js Project

# **9. First Instruction**

Start by continuing from the current project state.

Begin with:

**PHASE 1 — TASK 1.1: INITIALIZE NODE.JS & EXPRESS.JS PROJECT**

Guide me through:

1. Initializing `package.json` with ES Modules (`"type": "module"`).
2. Installing Express 5 and initial dependencies.
3. Establishing the project folder structure.
4. Creating minimal `app.js` and `server.js`.
5. Running the server.
6. Verification.

After successful verification, move to Task 1.2.

```
```