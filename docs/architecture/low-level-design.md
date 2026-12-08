# MarketPulse — Low-Level System Design (LLD)

**Document ID**: `MP-005-LLD`  
**Task**: `MP-005 — Low-Level System Design` (Phase 02 — Batch 02-A)  
**Primary Requirements Authority**: `PROJECT DOCUMENTATION.docx.pdf` (27 pages, Sections 1–18, local-only per `DEC-003`)  
**Supporting Governance & Architecture**: `AGENT.md`, `PROJECT.md`, `docs/AUDIT.md`, `docs/progress.md`, `docs/requirements-traceability.md`, `docs/architecture/high-level-design.md`  
**Approved Architecture & Policy Decisions Applied**: `DEC-008`, `DEC-012` (`UD-11` stack/topology), `DEC-013` (Phase 02 batching), `DEC-014` (`UD-01` registration/admin seed policy), `DEC-015` (`UD-02` `managerId` team & assignment policy), `DEC-016` (`UD-03` Bearer JWT + short expiry + `sessionStorage` + server-side revocation policy), `DEC-017` (`CL-01` Admin settings inside User Management), `DEC-018` (`CL-07` profile self-edit vs Admin-only role/status)  
**Status**: Approved (`Phase 02-G01` Completed & Approved; Decisions `DEC-012`–`DEC-036`; Open Implementation Safeguards `SAFE-03`–`SAFE-06` Tracked)

> [!IMPORTANT]
> **Batch 02-A Scope Boundary**: This document specifies the internal folder structures, layer responsibilities, module dependencies, request pipelines, authentication/revocation/authorization boundaries, Socket.IO lifecycle, and frontend/demo component architecture for `backend/`, `frontend/`, and `demo-website/`. It does **not** initialize code, install packages, or prematurely finalize **`MP-007`** Mongoose schemas/indexes/ERD, **`MP-008`** REST endpoint contracts/JSON envelopes, **`MP-009`** business rules/algorithms, or unresolved implementation parameters (such as exact JWT TTLs or revocation storage mechanisms).

---

## 1. Architectural Alignment & Design Principles

Per `DEC-012` and `docs/architecture/high-level-design.md`, MarketPulse is a **three-tier modular monolith** comprising three independently structured JavaScript applications in one repository:

1. **`backend/`**: Shared Express.js REST + Socket.IO modular monolith connected exclusively to MongoDB Atlas via Mongoose (`REQ-BE-001`–`004`).
2. **`frontend/`**: Private React + Vite SPA for internal staff (`Admin`, `Sales Manager`, `Sales Representative`, `Marketing Manager`), serving the 2 public auth pages and 11 protected application pages (`REQ-FE-001`–`006`, `REQ-UI-001`–`014`).
3. **`demo-website/`**: Public React + Vite SPA for the fictional Jewellery ERP vendor (`Home`, `Product`, `Pricing`, `About`, `Contact`, and functional `Brochure` download), emitting public activity events to `backend/` (`REQ-M4-001`–`009`).

### Core Low-Level Structural Rules

- **Strict Layering (`backend/`)**: `routes/` → `middleware/` & `validators/` → `controllers/` → `services/` → `models/`. Routes never contain business logic or direct Mongoose calls (`REQ-BE-003`). Controllers translate HTTP input/output only. Services own domain rules and cross-module coordination.
- **Testability Isolation**: `backend/app.js` configures Express middleware, routes, and error handlers without calling `app.listen()`, connecting Mongoose, or starting timers (`REQ-BE-004`). `backend/server.js` owns runtime startup, DB connection, HTTP server + Socket.IO binding, provisional reminder sweep startup, and graceful shutdown.
- **Three Non-Overlapping Request Pipelines**:
  - **Pipeline 1 (Public Auth)**: `/api/auth/login`, `/api/auth/register` (no staff JWT; strict auth rate limit + Zod validation; registration restricted to `Sales Representative` per `DEC-014`).
  - **Pipeline 2 (Public Ingestion)**: `POST /api/activities` (no staff JWT or RBAC; dedicated tracking rate limit + Zod payload/size bounds; ignores client-supplied scores; cannot read CRM records).
  - **Pipeline 3 (Protected Staff APIs)**: All private `/api/*` endpoints (Bearer JWT verification + server-side revocation check + active account & current role/scope authorization + Zod/ObjectId/allowlist validation).
- **UI Is Never a Security Boundary**: Frontend route guards and role-aware navigation improve usability only; `backend/` enforces deny-by-default authorization and current access on every private HTTP request and Socket.IO event (`REQ-RBAC-002`).

---

## 2. Backend Design (`backend/`)

### 2.1 Complete Proposed Directory and File Structure

Extends the `PDF §9` (p. 19) baseline (`config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `utils/`, `app.js`, `server.js`) with `PROJECT.md §4` layers (`validators/`, `sockets/`, `jobs/`, `tests/`, `.env.example`):

```text
backend/
├── package.json                       # Backend scripts & DEC-012 dependencies (MP-013; VER-01)
├── .env.example                       # Placeholder env vars only, never real secrets (REQ-SEC-005)
├── app.js                             # Pure Express app factory (middleware, routers, errorHandler)
├── server.js                          # HTTP server bootstrap, DB connect, Socket.IO attach, graceful shutdown
├── config/
│   ├── env.js                         # Validates & exports required process.env variables at startup
│   ├── db.js                          # Mongoose Atlas connection lifecycle & error logging (MP-014; VER-02)
│   ├── cors.js                        # Explicit origin allowlist for frontend/ and demo-website/
│   └── constants.js                   # Role enums, intent scoring weights/bands, lead/task/campaign enums
├── models/                            # 9 mandatory PDF §8 Mongoose models (schemas finalized in MP-007)
│   ├── User.js                        # Users collection (credentials, role, status, profile, managerId)
│   ├── Company.js                     # Companies collection (firmographics, intentScore, assignment)
│   ├── Contact.js                     # Contacts collection (person details, companyId ref)
│   ├── Lead.js                        # Leads collection (company/contact/assignee refs, 7 stages, value)
│   ├── Activity.js                    # Activities collection (visitor/company/session/event metadata)
│   ├── Campaign.js                    # Campaigns collection (criteria, dates, status, creator ref)
│   ├── CampaignAccount.js             # CampaignAccounts join collection (campaignId, companyId)
│   ├── Task.js                        # Tasks collection (assignee, company/lead ref, dueDate, status)
│   └── Notification.js                # Notifications collection (recipient, type, entity ref, read state)
├── validators/                        # Zod boundary schemas (finalized alongside MP-008 contracts)
│   ├── common.validator.js            # Reusable ObjectId, pagination, sort/search allowlist schemas
│   ├── auth.validator.js              # Login, public register, profile update, password change schemas
│   ├── user.validator.js              # Admin user CRUD, role/status/managerId, system settings schemas
│   ├── company.validator.js           # Company CRUD, filters, sort allowlists, assignment schemas
│   ├── contact.validator.js           # Contact CRUD and search/filter schemas
│   ├── lead.validator.js              # Lead CRUD, stage update, assignment, note/follow-up schemas
│   ├── activity.validator.js          # Public POST /api/activities & protected GET /api/activities schemas
│   ├── campaign.validator.js          # Campaign CRUD, targeting query, company association schemas
│   ├── analytics.validator.js         # Dashboard/chart query filter allowlists
│   ├── task.validator.js              # Task CRUD and status update schemas
│   └── notification.validator.js      # Notification query and read-state update schemas
├── middleware/
│   ├── security.middleware.js         # Helmet headers & payload size guards
│   ├── rateLimit.middleware.js        # Auth limiter, public tracking limiter, general staff API limiter
│   ├── auth.middleware.js             # Bearer JWT verify + server-side revocation & active-user check
│   ├── rbac.middleware.js             # Deny-by-default role check + current scope/ownership helpers
│   ├── validate.middleware.js         # Executes Zod schemas for body/params/query; strips unknown keys
│   ├── notFound.middleware.js         # 404 handler for unmatched routes
│   └── error.middleware.js            # Centralized error mapper (safe prod responses, no stack traces)
├── routes/
│   ├── index.js                       # Mounts /health and /api/* module routers across the 3 pipelines
│   ├── health.routes.js               # GET /health (liveness & DB readiness check without secrets)
│   ├── auth.routes.js                 # Pipeline 1 public auth + protected logout/me/profile/password
│   ├── user.routes.js                 # Admin user CRUD, settings (DEC-017) & scoped rep-list endpoints
│   ├── company.routes.js              # Protected /api/companies/* endpoints
│   ├── contact.routes.js              # Protected /api/contacts/* endpoints
│   ├── lead.routes.js                 # Protected /api/leads/* endpoints
│   ├── activity.routes.js             # Pipeline 2 public POST /api/activities + Pipeline 3 GET /api/activities
│   ├── campaign.routes.js             # Protected /api/campaigns/* endpoints
│   ├── analytics.routes.js            # Protected /api/analytics/* endpoints
│   ├── task.routes.js                 # Protected /api/tasks/* endpoints
│   └── notification.routes.js         # Protected /api/notifications/* endpoints
├── controllers/
│   ├── auth.controller.js             # Auth, profile, password, and logout HTTP handlers
│   ├── user.controller.js             # Admin user management, settings, and rep-list HTTP handlers
│   ├── company.controller.js          # Company CRUD, assignment, and details HTTP handlers
│   ├── contact.controller.js          # Contact CRUD and search HTTP handlers
│   ├── lead.controller.js             # Lead CRUD, stage, assignment, note, and follow-up HTTP handlers
│   ├── activity.controller.js         # Public ingestion HTTP handler & protected timeline handler
│   ├── campaign.controller.js         # Campaign CRUD, targeting, association, and metrics HTTP handlers
│   ├── analytics.controller.js        # Role-scoped dashboard KPI and chart HTTP handlers
│   ├── task.controller.js             # Task CRUD and completion HTTP handlers
│   └── notification.controller.js     # Notification history and read-state HTTP handlers
├── services/
│   ├── auth.service.js                # bcrypt hashing, login verification, JWT issue, session revocation
│   ├── user.service.js                # Admin user CRUD, managerId checks, system settings logic
│   ├── scope.service.js               # Shared managerId team & assigned-resource query/ownership predicates
│   ├── company.service.js             # Company CRUD, search/filter/sort/pagination, timeline aggregation
│   ├── contact.service.js             # Company-scoped contact CRUD & search
│   ├── lead.service.js                # Lead lifecycle, company/contact checks, assignment, M8 alert triggers
│   ├── activity.service.js            # Public ingestion validation, visitor linking hooks, timeline queries
│   ├── intent.service.js              # Deterministic scoring (+5/+10/+20/+15/+30/+10, cap 100) & recovery
│   ├── campaign.service.js            # Campaign CRUD, audience matching, CampaignAccounts, metrics, M8 alerts
│   ├── analytics.service.js           # MongoDB aggregation pipelines for 8 KPIs and 6 charts
│   ├── task.service.js                # Task lifecycle, overdue evaluation, approaching-due-date scans
│   └── notification.service.js        # Persist-first Notifications service, deduplication & Socket.IO emit
├── sockets/
│   ├── index.js                       # Socket.IO server init, CORS, handshake auth & revocation verification
│   ├── room.service.js                # Server-assigned user:<userId> & session:<sessionId> room binding & scoped eviction
│   └── notification.emitter.js        # Verifies current access before emitting persisted alerts to user rooms
├── jobs/
│   ├── reminder.job.js                # Provisional approaching-due-date reminder sweep (UD-09; Render caveats)
│   ├── intentRecovery.job.js          # Provisional startup/periodic sweep for incomplete activity scoring (UD-06)
│   └── seed.js                        # Safe idempotent initial Admin seed & fictional demo dataset CLI
├── utils/
│   ├── AppError.js                    # Operational HTTP error class (statusCode, errorCode, details)
│   ├── asyncHandler.js                # Express async error forwarding wrapper
│   ├── response.js                    # Response formatting helper (envelope finalized in MP-008)
│   ├── pagination.js                  # Safe page/limit/skip parser with max-limit caps
│   ├── sanitize.js                    # Regex escaping for search terms & safe field allowlist picker
│   └── logger.js                      # Sanitized application logger (redacts tokens, secrets, passwords)
└── tests/
    ├── setup.js                       # Isolated test DB lifecycle & app.js Supertest helpers (REQ-TEST-005)
    ├── unit/                          # Pure unit tests (intent math, scope predicates, validators, pagination)
    └── integration/                   # Supertest + Socket.IO client integration & RBAC/recovery suites
```

> **Collection Governance Note**: The `models/` directory contains strictly the **9 official PDF §8 collections**. No 10th collection is introduced without justification and explicit developer approval (`PROJECT.md §8`).

### 2.2 Layer Responsibilities and Dependency Boundaries

| Layer | Responsibility | Allowed Dependencies | Forbidden Responsibilities |
|---|---|---|---|
| `routes/` | Declares HTTP verb + path, selects request pipeline (`Public Auth`, `Public Ingestion`, or `Protected Staff`), attaches rate limiter, auth/RBAC, Zod validation, and controller handler. | `middleware/`, `validators/`, `controllers/` | Direct Mongoose queries, business calculations, RBAC bypasses. |
| `middleware/` & `validators/` | Enforces Helmet/CORS/rate limits, verifies Bearer JWT & server-side session revocation, enforces current DB account status/role/scope, validates Zod schemas, strips unknown fields, maps errors centrally. | `config/`, `services/auth.service.js`, `services/scope.service.js`, `utils/` | Domain workflow orchestration (scoring, campaign attribution, etc.). |
| `controllers/` | Extracts validated `req.body`/`req.query`/`req.params` and `req.user`, invokes one primary service method, returns structured HTTP response via `utils/response.js`. | `services/`, `utils/` | Direct DB access, raw password hashing, scoring math, raw stack traces. |
| `services/` | Implements domain rules for `M1–M8`, enforces resource-level ownership/team predicates via `scope.service.js`, coordinates cross-module side effects, and orchestrates persistence. | `models/`, sibling `services/` (acyclic), `sockets/notification.emitter.js`, `config/`, `utils/` | Express `req`/`res` objects or HTTP header manipulation. |
| `models/` | Defines Mongoose schemas, field constraints, defaults, references, timestamps, and query/unique indexes (`MP-007`). | `mongoose`, `config/constants.js` | Express HTTP logic, Socket.IO emission, business orchestration. |
| `sockets/` & `jobs/` | Socket.IO handshake auth, user-room isolation, active-session eviction, and provisional background/startup catch-up sweeps (`UD-06`, `UD-09`). | `services/`, `models/`, `config/`, `utils/` | Trusting client-supplied user IDs or room names; bypassing persistence before emit. |

### 2.3 Responsibilities and Dependencies of All Eight Business Modules

```mermaid
flowchart LR
    M1["M1: Auth & User Mgmt"]
    SCOPE["Shared Scope Helper (managerId / Assigned)"]
    M2["M2: Company & Account Mgmt"]
    M3["M3: Contact & Lead Mgmt"]
    M4["M4: Activity Tracking Ingestion"]
    M5["M5: Buying Intent Scoring"]
    M6["M6: Marketing Campaign Mgmt"]
    M7["M7: Analytics Engine"]
    M8["M8: Task & Notification Service"]
    SIO["Socket.IO Delivery Boundary"]

    M1 -->|"Provides current user/role/managerId"| SCOPE
    M1 -->|"Disconnects stale sockets on revoke/role/disable"| SIO
    M2 -->|"Reads scope"| SCOPE
    M3 -->|"Reads scope & validates Company"| SCOPE
    M3 -->|"Lead assigned / status changed"| M8
    M4 -->|"Validates Company & hands eligible activity"| M5
    M5 -->|"Updates Company intentScore & checks >= 70"| M2
    M5 -->|"Crossed into High Intent >= 70"| M8
    M6 -->|"Queries matching Companies via criteria"| M2
    M6 -->|"Campaign target reached"| M8
    M7 -->|"Reads scoped aggregations across M2/M3/M6"| SCOPE
    M8 -->|"Persists Notification first, then emits"| SIO
```

| Module | Primary Services & Files | Core Responsibilities | Dependencies (Acyclic) |
|---|---|---|---|
| **M1 — Auth & User Management** | `auth.service.js`, `user.service.js`, `auth.middleware.js`, `rbac.middleware.js` | Registration (`Sales Representative` only per `DEC-014`), login, bcrypt password verification, short-lived Bearer JWT issuance, logout/revocation (`DEC-016`), profile self-edit (`DEC-018`), password change, Admin user CRUD + role/status/`managerId` assignment + system settings (`DEC-017`). | `User` model, `sockets/room.service.js` (to disconnect revoked/modified user sockets). |
| **M2 — Company & Account Management** | `company.service.js`, `scope.service.js` | Company CRUD & archival (`UD-04`, Admin-only `DELETE`), search by name, filter (`industry`, `location`, `size`, `status`), allowlisted sort (`intentScore`, `annualRevenue`), pagination, rep assignment/reassignment (validating source scope & destination rep eligibility per `MP006-R02`), and aggregated company detail view combining company info + activity timeline + intent breakdown. | `Company`, `Activity` (timeline read), `Contact`/`Lead` (reference checks), `scope.service.js`. |
| **M3 — Contact & Lead Management** | `contact.service.js`, `lead.service.js` | Multiple contacts per company CRUD/search (Rep create/update on assigned companies only; no Rep delete per `UNC-RBAC-03`); lead CRUD, company/contact consistency (`CL-03`), rep assignment/reassignment (source + destination validation per `MP006-R02`), 7-stage progression (`UD-07`), notes, follow-ups, conversion tracking, manual enquiry-to-lead conversion (`CL-04`). | `Contact`, `Lead`, `Company`, `User`, `scope.service.js`, `notification.service.js` (`M8`). |
| **M4 — Website Activity Tracking** | `activity.service.js`, `activity.routes.js` | Public `POST /api/activities` ingestion without staff JWT/RBAC; payload/enum/size validation; visitor/session/company metadata persistence (`UD-05`/`UD-06`); protected `GET /api/activities` timeline retrieval. | `Activity`, `Company`, `intent.service.js` (`M5`), `scope.service.js`. |
| **M5 — Buying Intent Scoring Engine** | `intent.service.js` | Backend-only deterministic rule engine (`+5/+10/+20/+15/+30/+10`, cap `100`, bands `0–39` / `40–69` / `70–100`), ignores client-supplied scores, enforces exact-once eligible contribution & crash/retry recovery (`UD-06`), triggers `M8` high-intent notification when crossing `>= 70`. | `Activity`, `Company`, `notification.service.js` (`M8`). |
| **M6 — Marketing Campaign Management** | `campaign.service.js` | Campaign CRUD (`Draft`, `Active`, `Completed`), target audience matching (`industry`, `location`, `minIntentScore`, provisional `targetCompanySizes` per `CL-02`), `CampaignAccounts` selection, campaign analytics (5 metrics per `UD-08`), triggers `M8` target-reached notification. | `Campaign`, `CampaignAccount`, `Company`, `Contact`, `Lead`, `Activity`, `notification.service.js` (`M8`). |
| **M7 — Dashboard & Analytics** | `analytics.service.js` | Role-scoped MongoDB aggregation pipelines computing all 8 KPIs and 6 required charts (`UD-02`, `UD-07`, `UD-10`); zero hardcoded metrics. | `Company`, `Contact`, `Lead`, `Campaign`, `CampaignAccount`, `User`, `scope.service.js`. |
| **M8 — Tasks & Notifications** | `task.service.js`, `notification.service.js`, `sockets/*`, `jobs/reminder.job.js` | Task CRUD (`Pending`, `In Progress`, `Completed`, `Overdue` per `CL-05`), approaching-due-date scans (`UD-09`), persist-first deduplicated `Notifications` across all 5 triggers, authenticated user-room Socket.IO push, REST notification history & read state. | `Task`, `Notification`, `User`, `Company`, `Lead`, `scope.service.js`, `sockets/notification.emitter.js`. |

### 2.4 Three Request Pipelines, Validation & Centralized Error Handling

```mermaid
flowchart TD
    REQ["Incoming HTTP Request"] --> SEC["security.middleware (Helmet, JSON body limit) + CORS Allowlist"]
    SEC --> ROUTE{"Matched Route Pipeline?"}

    ROUTE -- "1. Public Auth (/api/auth/login, /api/auth/register)" --> RL_AUTH["authRateLimiter (429 on abuse)"]
    RL_AUTH --> VAL_AUTH["validate.middleware (Zod; reject/ignore privileged role)"]
    VAL_AUTH --> C_AUTH["authController -> authService"]

    ROUTE -- "2. Public Ingestion (POST /api/activities)" --> RL_ACT["publicTrackingRateLimiter (429 on flood)"]
    RL_ACT --> VAL_ACT["validate.middleware (Zod event/size bounds; strip client score)"]
    VAL_ACT --> C_ACT["activityController -> activityService -> intentService"]

    ROUTE -- "3. Protected Staff API (/api/*)" --> RL_API["apiRateLimiter"]
    RL_API --> AUTHN["auth.middleware (Bearer JWT + Server Revocation + Active User)"]
    AUTHN --> RBAC["rbac.middleware (Current Role + Team/Ownership Scope)"]
    RBAC --> VAL_PRIV["validate.middleware (Zod body/query + ObjectId + Allowlists)"]
    VAL_PRIV --> C_PRIV["Module Controller -> Service -> Mongoose Model"]

    ROUTE -- "No Route Match" --> NF["notFound.middleware (404)"]

    VAL_AUTH & VAL_ACT & AUTHN & RBAC & VAL_PRIV & C_AUTH & C_ACT & C_PRIV & NF --> ERR["error.middleware (Centralized Safe Error Handler)"]
```

- **Centralized Request Validation (`validate.middleware.js`)**:
  - Validates `req.params` (strict 24-hex MongoDB `ObjectId` check via `common.validator.js`), `req.query` (allowlisted filter/sort/pagination keys only — blocks `$where`, `$gt`, `$ne` operator objects), and `req.body` (Zod strict/strip parsing so unpermitted fields like `role`, `isActive`, `intentScore`, or `managerId` on non-admin routes cannot be mass-assigned).
- **Centralized Error Handling (`error.middleware.js` + `AppError.js` + `asyncHandler.js`)**:
  - All async route handlers wrap promises with `asyncHandler` so rejections flow directly to `error.middleware.js`.
  - Normalizes Zod validation errors (`400`), malformed JSON (`400`), invalid `ObjectId`/Mongoose `CastError` (`400`), authentication/revocation errors (`401`), RBAC/scope denials (`403`), missing documents (`404`), duplicate unique constraint errors such as duplicate email (`409`), rate limits (`429`), and unexpected internal errors (`500`).
  - Never returns stack traces, DB connection strings, JWT secrets, or password hashes in production responses (`REQ-API-004`, `REQ-SEC-004`). Exact JSON response envelope structure (`{ success, data, meta }` / `{ success: false, error }`) remains provisional pending `MP-008`.

### 2.5 Authentication, Current Authorization & Session Revocation Lifecycle (`DEC-014`–`DEC-018`, `UD-03` Refinement, `MP006-R01`)

Per `DEC-016` and the approved `UD-03` refinement, MarketPulse uses **30-minute Bearer JWTs**, **`sessionStorage`** on the frontend, and **persistent revocable session records embedded in `Users.sessions`** (bounded by expiry and cleaned up via application-level pruning—never MongoDB TTL indexes on `Users`). Each JWT embeds a unique `sessionId` (`jti` / `sid`) tied to an entry in `Users.sessions`.

```mermaid
sequenceDiagram
    participant FE as Frontend (sessionStorage)
    participant AuthMW as auth.middleware + rbac.middleware
    participant AuthSvc as auth.service / user.service
    participant DB as MongoDB (Users.sessions)
    participant SIO as Socket.IO Server (user & session rooms)

    Note over FE,SIO: Protected REST Request Lifecycle
    FE->>AuthMW: Authorization Bearer JWT (30-min exp + sessionId)
    AuthMW->>AuthMW: Verify JWT signature & 30-min exp claim
    AuthMW->>DB: Fetch current user (isActive, role, managerId, sessions)
    alt Token invalid/expired OR sessionId missing/revoked OR User inactive/deleted
        AuthMW-->>FE: 401 Unauthorized (FE clears sessionStorage & redirects)
    else Active & Valid Session
        AuthMW->>AuthMW: Attach current DB role, managerId & sessionId to req.user
        AuthMW->>AuthMW: Enforce route role + resource ownership/team scope
        AuthMW-->>FE: 200 Authorized data OR 403 Forbidden if role/assignment lacks access
    end

    Note over AuthSvc,SIO: Single-Session Eviction (POST /api/auth/logout)
    AuthSvc->>DB: Remove only current sessionId from Users.sessions
    AuthSvc->>SIO: Disconnect only session:<sessionId> sockets

    Note over AuthSvc,SIO: All-Session Eviction (Password Change / Deactivate / Delete / Role Change)
    AuthSvc->>DB: Update user status/role/password & clear all Users.sessions
    AuthSvc->>SIO: Disconnect all user:<userId> sockets
```

Required lifecycle guarantees:
1. **XSS Exposure (`sessionStorage` + Bearer)**: `sessionStorage` isolates tokens per browser tab and clears automatically when the tab/window closes (lower persistence than `localStorage`), and Bearer headers avoid cross-origin `*.vercel.app` ↔ `*.onrender.com` third-party cookie failures (`VER-03`). Strict XSS controls (React JSX escaping, prohibition of `dangerouslySetInnerHTML`, Helmet headers, strict Zod validation, 30-minute JWT expiry, and immediate server-side revocation) mitigate token theft.
2. **30-Minute Expiry**: Every JWT carries a `30m` `exp` claim verified on every REST request and Socket.IO handshake (`MP-008`, `MP-017`).
3. **Single-Session Logout (`MP006-R01`)**: Calling `POST /api/auth/logout` removes **only** the caller's active `sessionId` from `Users.sessions`, disconnects **only** sockets in `session:<sessionId>`, and clears `sessionStorage` on the client. Other active sessions of the same user remain valid. Replaying the logged-out JWT fails immediately with `401`. *(An explicit `POST /api/auth/logout-all` endpoint also clears all sessions if requested.)*
4. **All-Session Revocation on Password Change (`MP006-R01`)**: Changing a user's password (`PUT /api/auth/password`) verifies the current password via `bcrypt`, stores the new hash, **clears all entries in `Users.sessions`**, and disconnects **all** sockets in `user:<userId>`, requiring fresh authentication (`401` on all prior tokens).
5. **All-Session Revocation on Account Deactivation / Deletion (`MP006-R01`)**: Disabling (`isActive: false`) or deleting a user sets inactive/deleted state, **clears all `Users.sessions`**, and immediately disconnects all `user:<userId>` sockets. Last-active-Admin lockout (`UNC-RBAC-05`) blocks self/last-Admin deactivation or demotion (`409`).
6. **All-Session Revocation on Role Change (`MP006-R01`)**: Admin role updates persist the new role on `Users`, **clear all `Users.sessions`**, and disconnect all `user:<userId>` sockets so stale JWT role claims and open sockets never retain previous privileges.
7. **Dual-Scope Reassignment Validation (`MP006-R02`)**: `scope.service.js` validates **both** source resource ownership/team scope (a Sales Manager may reassign only unassigned companies or company/lead records currently owned by a rep in their own `managerId` team) and destination representative eligibility (target user is active, has `role === 'Sales Representative'`, and for Managers has `managerId === caller._id`) before executing reassignment.
8. **Session-Scoped & User-Scoped Socket.IO Lifecycle (`MP006-R01`)**: Handshake validates the 30-minute Bearer JWT, active `sessionId` in `Users.sessions`, and `isActive: true`. `room.service.js` binds each socket to both `user:<userId>` and `session:<sessionId>`. Single-session logout evicts `session:<sessionId>`; password change, deactivation, deletion, and role change evict `user:<userId>`. `notification.emitter.js` re-verifies current access before emitting sensitive events.

### 2.6 Recoverable Activity-to-Intent Processing Boundaries (`MP004-R02`, `MP005-R01`, `UD-06`)

```mermaid
sequenceDiagram
    participant Demo as demo-website
    participant ActSvc as M4 activity.service
    participant DB as MongoDB (Activities / Companies / Notifications)
    participant IntentSvc as M5 intent.service
    participant NotifSvc as M8 notification.service
    participant SIO as Socket.IO

    Demo->>ActSvc: POST /api/activities (Pipeline 2, Zod validated, client score ignored)
    ActSvc->>DB: Unique eventId UUID lookup / persist Activity (pending_processing or unlinked)
    alt New Company-Linked Event OR Incomplete Crash-Recovery Retry
        ActSvc->>IntentSvc: evaluateAndApplyIntent(companyId, activity)
        IntentSvc->>DB: MongoDB TX (VER-02 required in MP-014): recompute intentScore (cap 100) + upsert alerts + mark completed
        alt Crossed into High Intent >= 70 AND Persistent Alert Not Yet Accounted For
            IntentSvc->>NotifSvc: persistHighIntentAlerts(companyId) [dedupeKey unique]
            NotifSvc->>DB: Persist Notification records for currently authorized recipients (REQ-M8-007)
        end
        IntentSvc->>DB: Mark Activity processingStatus = completed ONLY after scoring + persistent alert side effects succeed
        opt High-Intent Alert Newly Persisted (Outside Completion Gate)
            NotifSvc->>SIO: Best-effort emit to currently authorized active sockets (failure does NOT roll back or fail completion)
        end
        ActSvc-->>Demo: Honest Ack (201 Completed / 202 Pending Recovery if DB side effect failed)
    else Duplicate Already Completed
        ActSvc-->>Demo: 200 Idempotent Ack (score unchanged, no duplicate alert)
    else Unlinked Visitor
        ActSvc-->>Demo: 201 Recorded Unlinked (await visitor-to-company link per UD-05)
    end
```

- **Boundary Design**: `M4` (`activity.service.js`) handles ingestion validation, rate-limited persistence, and visitor/company linking hooks; `M5` (`intent.service.js`) owns deterministic point weights (`+5/+10/+20/+15/+30/+10`), `0–39`/`40–69`/`70–100` classification, `100` cap, and atomic/recoverable score updates; `M8` (`notification.service.js`) owns persistent `Notifications` creation prior to Socket.IO emission.
- **Completion Gate & Socket.IO Failure Isolation (`MP005-R01`)**: An `Activity` is marked `completed` **only after** both the company intent score update and any required persistent high-intent `Notification` writes (`Notifications` collection) have been safely accounted for in MongoDB. Once `Notifications` are persisted and the `Activity` is marked `completed`, `notification.emitter.js` attempts best-effort Socket.IO delivery to active authorized user rooms: **if Socket.IO emission fails or recipients are offline, notification persistence and activity completion remain valid**, and offline/disconnected users recover persisted alerts via `GET /api/notifications`.
- **Approved `UD-06` Design (`VER-02` Mandatory Gate, `MP009-R02`)**: Uses unique UUID `Activities.eventId` (with `409 EVENT_ID_PAYLOAD_CONFLICT` on differing payload), **MongoDB multi-document transactions** (verified via `VER-02` in `MP-014`; **no silent unverified optimistic fallback** — block affected transactional processing and report alternatives if unavailable), explicit `processingStatus` state tracking (`202` returned only when `Activity` persistence is confirmed and TX recovery genuinely remains pending), Socket.IO emission strictly post-commit outside the transaction, and `jobs/intentRecovery.job.js` startup/periodic recovery without client retries. See `docs/architecture/database-design.md` (`MP-007`) and `docs/architecture/business-logic-design.md` (`MP-009`).

### 2.7 Persistent Notification, Socket.IO & Reminder Boundaries (`MP005-R01`, `UD-09`)

- **Persist-Before-Emit Invariant**: `notification.service.js` always writes the `Notification` document to MongoDB (`REQ-M8-007`) before invoking `sockets/notification.emitter.js`. Failed Socket.IO delivery never invalidates or rolls back persisted `Notifications` (`MP005-R01`).
- **Room Isolation (`MP006-R01`)**: `sockets/room.service.js` places each authenticated connection strictly into `user:<userId>` and `session:<sessionId>` (both derived from verified server auth state, never from client socket payloads). Clients cannot join arbitrary user, session, or role rooms.
- **Reminder Boundary (`jobs/reminder.job.js`, `UD-09`, `CL-05`)**: Scans `Tasks` approaching due date (`status !== 'Completed'`, due within Admin-configured `reminderWindowHours`, default `24` hours) on startup (catch-up sweep) and every **15 minutes**, calling `notification.service.js` with persistent `dedupeKey` uniqueness (`task_due:${taskId}:${dueDateISO}:${recipientId}`). `Overdue` status is computed dynamically from `dueDate < now && status !== 'Completed'`. Per `MP004-R05` (`VER-03`), because Render Free spins down after 15 minutes of inactivity, catch-up sweeps recover missed reminders on wakeup without guaranteeing exact on-time firing while sleeping.

### 2.8 `app.js` and `server.js` Separation

- **`backend/app.js`**: Imports `express`, security/CORS/rate-limit middleware, `routes/index.js`, `notFound.middleware.js`, and `error.middleware.js`; exports the configured Express `app` instance. Performs **zero** `mongoose.connect()`, **zero** `http.Server.listen()`, and **zero** background `setInterval` timers so `Vitest` + `Supertest` tests run cleanly in isolation (`REQ-BE-004`).
- **`backend/server.js`**: Imports `config/env.js`, `config/db.js`, `app.js`, `sockets/index.js`, and `jobs/*`; connects to MongoDB Atlas, creates `http.createServer(app)`, initializes Socket.IO on the HTTP server, triggers startup recovery/reminder hooks, listens on `0.0.0.0:${PORT}`, and closes HTTP/Socket.IO/Mongoose cleanly on `SIGTERM`/`SIGINT`.

---

## 3. Frontend Design (`frontend/`)

### 3.1 Complete Proposed Directory and File Structure

```text
frontend/
├── package.json                       # React, Vite, Tailwind, React Router, Axios, Recharts, Lucide (MP-015)
├── index.html                         # SPA entry HTML
├── vercel.json                        # Catch-all SPA rewrite -> /index.html for deep links (MP-060)
├── .env.example                       # VITE_API_URL, VITE_SOCKET_URL placeholders only (no secrets)
└── src/
    ├── main.jsx                       # React root mount with Router & global providers
    ├── App.jsx                        # Top-level AppRoutes + global ErrorBoundary + ToastContainer
    ├── context/
    │   ├── AuthContext.jsx            # Bearer sessionStorage state, current user hydration, login/logout
    │   ├── SocketContext.jsx          # Authenticated Socket.IO client lifecycle & reconnect state
    │   └── ToastContext.jsx           # Global success/error/info notification banners
    ├── services/
    │   ├── api.js                     # Shared Axios instance, Bearer interceptor, 401/cold-start handling
    │   ├── socket.js                  # Socket.IO client factory (auth token, wss://, reconnect config)
    │   ├── auth.service.js            # Login, register, logout, me, profile, change-password API calls
    │   ├── user.service.js            # Admin user CRUD, settings, and scoped sales-rep list API calls
    │   ├── company.service.js         # Company list (search/filter/sort/paginate), CRUD, details, assign
    │   ├── contact.service.js         # Contact CRUD & search API calls
    │   ├── lead.service.js            # Lead CRUD, stage update, assign, notes, follow-up API calls
    │   ├── activity.service.js        # Protected activity timeline read API calls
    │   ├── campaign.service.js        # Campaign CRUD, audience matching, CampaignAccounts, metrics APIs
    │   ├── analytics.service.js       # Dashboard KPIs and 6 chart dataset API calls
    │   ├── task.service.js            # Task CRUD, status update, pending/overdue API calls
    │   └── notification.service.js    # Notification history GET and read-state PATCH API calls
    ├── routes/
    │   ├── AppRoutes.jsx              # Maps all 13 PDF §7 pages + fallback redirect/404
    │   ├── ProtectedRoute.jsx         # Checks authenticated session; redirects unauthenticated -> /login
    │   ├── RoleRoute.jsx              # UX role guard matching role-permission-matrix.md
    │   └── PublicOnlyRoute.jsx        # Redirects already-logged-in staff away from /login, /register
    ├── layouts/
    │   ├── AuthLayout.jsx             # Clean centered layout for Login and Register pages
    │   ├── DashboardLayout.jsx        # Responsive shell: Sidebar, Topbar, NotificationBell, MainContent
    │   └── navigation.config.js       # Role-aware sidebar navigation definitions
    ├── hooks/
    │   ├── useAuth.js                 # Consumes AuthContext
    │   ├── useDebounce.js             # Debounced search input hook (REQ-FE-005)
    │   ├── usePagination.js           # Server-side page/limit state helper
    │   ├── useApiRequest.js           # Reusable loading/error/data state hook avoiding duplicate fetches
    │   └── useNotifications.js        # Merges Socket.IO live alerts with REST notification recovery
    ├── components/
    │   ├── common/                    # Reusable UI primitives (Design System finalized in MP-010/MP-016)
    │   │   ├── Button.jsx             # Supports loading/disabled state against double-submit
    │   │   ├── Input.jsx / Select.jsx / Textarea.jsx
    │   │   ├── Modal.jsx / ConfirmDialog.jsx
    │   │   ├── Card.jsx / Badge.jsx / StatusBadge.jsx
    │   │   ├── LoadingSpinner.jsx / PageSkeleton.jsx
    │   │   ├── EmptyState.jsx / ErrorAlert.jsx
    │   │   └── ToastContainer.jsx
    │   ├── data/
    │   │   ├── DataTable.jsx          # Reusable responsive table with empty/loading states & sort headers
    │   │   ├── Pagination.jsx         # Server-side pagination controls
    │   │   ├── SearchInput.jsx        # Debounced search field
    │   │   └── FilterBar.jsx          # Reusable multi-filter bar
    │   ├── charts/
    │   │   ├── ChartCard.jsx          # Consistent Recharts ResponsiveContainer + empty/error wrapper
    │   │   ├── BarChartWidget.jsx     # Leads by status, Companies by industry, Campaign/Rep charts
    │   │   └── LineChartWidget.jsx    # Monthly lead generation trend chart
    │   └── notifications/
    │       ├── NotificationBell.jsx   # Header unread badge + quick dropdown
    │       └── NotificationItem.jsx   # Notification row with read toggle and deep link
    ├── features/                      # Domain-specific feature components consumed by pages/
    │   ├── auth/                      # LoginForm, RegisterForm
    │   ├── users/                     # UserTable, UserFormModal, SystemSettingsPanel (DEC-017)
    │   ├── profile/                   # ProfileForm (DEC-018), ChangePasswordForm
    │   ├── companies/                 # CompanyFormModal, CompanyFilters, IntentBadge, IntentBreakdownCard, ActivityTimeline
    │   ├── contacts/                  # ContactFormModal, ContactsTable
    │   ├── leads/                     # LeadFormModal, LeadDetailDrawer, LeadNotesPanel, LeadFollowUpForm
    │   ├── campaigns/                 # CampaignFormModal, AudienceBuilder, CampaignCompanySelector, CampaignMetricsCards
    │   ├── analytics/                 # KpiGrid (8 KPIs), DashboardChartsGrid (6 charts)
    │   └── tasks/                     # TaskFormModal, TaskFilters, TaskList
    ├── pages/                         # Exactly the 13 required PDF §7 application pages
    │   ├── LoginPage.jsx              # 1. Login (Public)
    │   ├── RegisterPage.jsx           # 2. Register (Public — Sales Rep only per DEC-014)
    │   ├── DashboardPage.jsx          # 3. Dashboard (Protected)
    │   ├── CompaniesPage.jsx          # 4. Companies (Protected)
    │   ├── CompanyDetailsPage.jsx     # 5. Company Details (Protected)
    │   ├── ContactsPage.jsx           # 6. Contacts (Protected)
    │   ├── LeadsPage.jsx              # 7. Leads (Protected)
    │   ├── CampaignsPage.jsx          # 8. Campaigns (Protected)
    │   ├── CampaignDetailsPage.jsx    # 9. Campaign Details (Protected)
    │   ├── TasksPage.jsx              # 10. Tasks (Protected)
    │   ├── NotificationsPage.jsx      # 11. Notifications (Protected)
    │   ├── UserManagementPage.jsx     # 12. User Management + Admin System Settings tab (DEC-017)
    │   ├── ProfilePage.jsx            # 13. Profile + Password Change (DEC-018)
    │   └── NotFoundPage.jsx           # Fallback route view
    └── utils/
        ├── formatters.js              # Date, currency (pending UD-10), number formatting
        ├── validators.js              # Client-side form validation helpers (UX complement to Zod)
        └── constants.js               # Role labels, status colors, intent band helpers (display only)
```

### 3.2 All 13 Required Application Pages & Role-Aware Navigation

| # | Page (`PDF §7`) | Route | Layout & Guard | Primary Feature Modules & Services |
|---:|---|---|---|---|
| 1 | **Login** | `/login` | `AuthLayout` + `PublicOnlyRoute` | `auth.service` login → store Bearer JWT in `sessionStorage` |
| 2 | **Register** | `/register` | `AuthLayout` + `PublicOnlyRoute` | `auth.service` register (`Sales Representative` only; no role picker per `DEC-014`) |
| 3 | **Dashboard** | `/dashboard` | `DashboardLayout` + `ProtectedRoute` | `analytics.service` (8 KPIs + 6 Recharts charts scoped to current role) |
| 4 | **Companies** | `/companies` | `DashboardLayout` + `ProtectedRoute` + `RoleRoute` | `company.service` (search, filters, intent/revenue sort, pagination, CRUD per RBAC) |
| 5 | **Company Details** | `/companies/:id` | `DashboardLayout` + `ProtectedRoute` + `RoleRoute` | `company.service`, `contact.service`, `lead.service`, `activity.service` (timeline + intent breakdown) |
| 6 | **Contacts** | `/contacts` | `DashboardLayout` + `ProtectedRoute` + `RoleRoute` | `contact.service` (company-scoped CRUD, search, pagination) |
| 7 | **Leads** | `/leads` | `DashboardLayout` + `ProtectedRoute` + `RoleRoute` | `lead.service` (7 stages, rep assignment, notes, follow-ups, conversion) |
| 8 | **Campaigns** | `/campaigns` | `DashboardLayout` + `ProtectedRoute` + `RoleRoute` (`Admin`, `Marketing Manager`) | `campaign.service` (CRUD, criteria matching, `CampaignAccounts` selection) |
| 9 | **Campaign Details** | `/campaigns/:id` | `DashboardLayout` + `ProtectedRoute` + `RoleRoute` (`Admin`, `Marketing Manager`) | `campaign.service` (5 metrics, associated companies list) |
| 10 | **Tasks** | `/tasks` | `DashboardLayout` + `ProtectedRoute` + `RoleRoute` | `task.service` (create, assign, link company/lead, Pending/In Progress/Completed/Overdue filters) |
| 11 | **Notifications** | `/notifications` | `DashboardLayout` + `ProtectedRoute` | `notification.service` + `SocketContext` (history, unread filter, mark read) |
| 12 | **User Management** | `/user-management` | `DashboardLayout` + `ProtectedRoute` + `RoleRoute` (`Admin` only) | `user.service` (Admin user CRUD, role/`managerId`/status assignment + **Admin System Settings panel** per `DEC-017`) |
| 13 | **Profile** | `/profile` | `DashboardLayout` + `ProtectedRoute` | `auth.service` (edit own name/contact details only per `DEC-018`; read-only role/status; change password) |

### 3.3 Authentication Lifecycle, Axios Integration & Socket.IO Recovery

```mermaid
sequenceDiagram
    actor Staff as Staff User
    participant AuthCtx as AuthContext (sessionStorage)
    participant Axios as services/api.js
    participant API as Backend REST API
    participant SockCtx as SocketContext
    participant SIO as Backend Socket.IO

    Staff->>AuthCtx: Submit Login Form
    AuthCtx->>API: POST /api/auth/login
    API-->>AuthCtx: Bearer JWT + User Summary
    AuthCtx->>AuthCtx: Persist JWT in sessionStorage (never localStorage)
    AuthCtx->>SockCtx: Trigger Socket.IO connect with Bearer token
    SockCtx->>SIO: Connect handshake (auth: { token })
    SIO-->>SockCtx: Connected to user_room
    SockCtx->>Axios: GET /api/notifications (sync missed history)

    Note over AuthCtx,SIO: On Tab Reload
    AuthCtx->>AuthCtx: Read JWT from sessionStorage
    AuthCtx->>Axios: GET /api/auth/me (verify current session, role & active status)
    alt 401 Revoked / Expired / Disabled
        Axios->>AuthCtx: Clear sessionStorage & disconnect Socket.IO -> redirect /login
    end

    Note over Staff,SIO: On Explicit Logout or Socket Reconnect
    Staff->>AuthCtx: Click Logout
    AuthCtx->>Axios: POST /api/auth/logout (server-side revocation)
    AuthCtx->>SockCtx: socket.disconnect()
    AuthCtx->>AuthCtx: Clear sessionStorage & state -> redirect /login
```

- **Axios Client (`services/api.js`)**:
  - Single configured Axios instance (`baseURL: import.meta.env.VITE_API_URL`, sensible timeout tolerating Render ~1-minute cold starts per `VER-03`).
  - **Request Interceptor**: Reads token from `sessionStorage` and attaches `Authorization: Bearer <token>`.
  - **Response Interceptor**: Normalizes backend errors into user-readable messages (`REQ-USA-002`, `REQ-TEST-003`); on `401` (expired, revoked, or deactivated user), clears `sessionStorage`, disconnects Socket.IO, and resets auth context to `/login`; on `403`, displays permission error without dropping valid session.
- **Socket.IO Client (`services/socket.js` & `SocketContext.jsx`)**:
  - Connects only when authenticated; passes Bearer token in Socket.IO `auth` payload; disconnects cleanly on logout, `401`, or unmount.
  - On every `connect` and `reconnect` event (e.g., after Render Free spin-down/deploy), triggers `GET /api/notifications` to reconcile missed alerts from MongoDB (`MP004-R05`).
- **Shared UX & Performance Rules**:
  - Forms use controlled validation + disabled submitting state to prevent duplicate POSTs (`REQ-FE-003`, `REQ-USA-004`).
  - Lists use server-side `Pagination` + `useDebounce` (e.g., 300–400ms) to avoid redundant API calls (`REQ-FE-005`, `REQ-PERF-001`).

---

## 4. ERP Demonstration Website Design (`demo-website/`)

### 4.1 Complete Proposed Directory and File Structure

```text
demo-website/
├── package.json                       # React, Vite, Tailwind, React Router, Axios, Lucide (MP-015/MP-032)
├── index.html                         # Public demo site HTML entry
├── vercel.json                        # Catch-all SPA rewrite -> /index.html (MP-060)
├── .env.example                       # VITE_API_URL placeholder only (zero secrets)
├── public/
│   └── jewellery-erp-brochure.pdf     # Static demo brochure asset served reliably without Render disk
└── src/
    ├── main.jsx                       # React entry point
    ├── App.jsx                        # Public Router + DemoIdentityProvider + page tracking
    ├── context/
    │   └── DemoIdentityContext.jsx    # Holds demo visitorId, sessionId & simulated company selection
    ├── services/
    │   ├── publicApi.js               # Dedicated Axios client calling ONLY public ingestion endpoints
    │   └── tracking.service.js        # Builds event payload + provisional eventId & posts /api/activities
    ├── hooks/
    │   └── usePageTracking.js         # Emits page visit event on mount (Home/Product/Pricing) & repeat check
    ├── layouts/
    │   └── DemoLayout.jsx             # Public header/nav, DemoIdentityBanner, footer with educational notice
    ├── components/
    │   ├── DemoIdentityBar.jsx        # Simulated company selector / demo association control (REQ-M4-006)
    │   ├── BrochureDownloadButton.jsx # Triggers real brochure file download + Brochure Download event
    │   ├── EnquiryForm.jsx            # Validated Contact Form sending Contact Form Submission event
    │   ├── ErpFeatureCard.jsx         # Jewellery ERP feature & pricing tier presentation cards
    │   └── EducationalNotice.jsx      # Explicit label: simulated demo identity, not real IP enrichment
    ├── pages/
    │   ├── HomePage.jsx               # Homepage (tracks Homepage Visit)
    │   ├── ProductPage.jsx            # Jewellery ERP modules showcase (tracks Product Page Visit)
    │   ├── PricingPage.jsx            # ERP plans & brochure CTA (tracks Pricing Page Visit)
    │   ├── AboutPage.jsx              # Fictional ERP vendor background
    │   └── ContactPage.jsx            # Enquiry form + demo association (tracks Contact Form Submission)
    └── utils/
        └── visitorSession.js          # Generates client visitorId/sessionId & provisional retry eventId
```

### 4.2 Public Activity Tracking, Brochure Download & Isolation Boundaries

```mermaid
flowchart LR
    V["External Visitor"] --> PAGES["Home / Product / Pricing / About / Contact / Brochure"]
    PAGES --> ID["DemoIdentityBar / Form (visitorId, visitorToken, sessionId, optional publicCompanyKey)"]
    ID --> TRACK["tracking.service (Axios -> POST /api/activities only)"]
    TRACK -->|"Non-blocking; ignores UI if Render cold-starting"| UX["Visitor continues browsing / downloads brochure"]
    TRACK -->|"HTTPS Public Ingestion (Pipeline 2)"| BE["Shared Express Backend (M4 -> M5 -> M8)"]

    subgraph Isolation["Strict Isolation Rules"]
        NO_JWT["No Staff JWT / No sessionStorage Auth"]
        NO_PRIV["No Calls to /api/companies, /api/leads, /api/users, /api/analytics"]
        NO_SIO["No Socket.IO Client"]
    end
```

- **Five Mandatory Pages + Brochure (`REQ-M4-001`, `REQ-M4-002`)**:
  - `HomePage` (`/`) → emits `Homepage Visit` (`+5`).
  - `ProductPage` (`/product`) → emits `Product Page Visit` (`+10`).
  - `PricingPage` (`/pricing`) → emits `Pricing Page Visit` (`+20`).
  - `AboutPage` (`/about`) → informational vendor overview.
  - `ContactPage` (`/contact`) → validated enquiry form (`EnquiryForm.jsx`) → emits `Contact Form Submission` (`+30`) and passes minimal enquiry metadata (avoiding unnecessary sensitive personal data per `REQ-M4-008`).
  - **Brochure Download (`BrochureDownloadButton.jsx`)**: Available on Product/Pricing/Home; serves the downloadable demo brochure asset (`public/jewellery-erp-brochure.pdf`, avoiding Render ephemeral disk `VER-03`) and emits `Brochure Download` (`+15`).
- **Visitor/Session Identification & Honest Labeling (`REQ-M4-006`, `REQ-M4-009`, `MP008-R01`)**:
  - `visitorSession.js` bootstraps a server-issued `visitorId` + HMAC-SHA256 `visitorToken` via `POST /api/activities/demo-session`, tracks `sessionId` (`30`-minute inactivity threshold), and pairs with `DemoIdentityBar.jsx` / `ContactPage` selecting strictly from `GET /api/activities/demo-companies` (`isDemoCompany: true` + `publicCompanyKey`, never exposing private CRM records).
  - UI explicitly discloses that company association is a simulated educational demonstration (never claiming commercial IP enrichment or verified real-world buyer identity).
  - Exact `Repeated Visit` (`+10`) session-gap rules and retroactive anonymous-visitor-to-company linking rules remain assigned to **`UD-05` (`MP-009` / `MP-033`)**; provisional retry `eventId` generation remains assigned to **`UD-06` (`MP-007` / `MP-009`)**.
- **Strict Separation from Staff Application (`REQ-ROLE-005`)**:
  - `demo-website/` uses a separate Vite build, separate Vercel deployment, zero staff authentication flows, zero `Authorization` bearer tokens, zero access to private CRM endpoints, and zero Socket.IO connections.

---

## 5. Cross-Document Architecture & Requirement Traceability

| Topic | Assigned Design Document | Status in Batch 02-B |
|---|---|---|
| Mongoose schemas, field types, defaults, exact indexes (`managerId`, `sessions`, `eventId`, `dedupeKey`), archival & ERD (`UD-04`, `UD-06`, `UD-07`, `UD-14`, `CL-02`, `DEC-034`, `DEC-036`) | **`docs/architecture/database-design.md` (`MP-007`)** | Approved (`Phase 02-G01`; `VER-02` & `SAFE-05` open) |
| Exact REST routes, request/response JSON envelopes (`REQ-API-003`), HTTP status codes, 30-min JWT + embedded session contract (`UD-03`), Admin `/api/users` & settings endpoints (`CL-01`, `CL-06`, `DEC-032`–`DEC-036`) | **`docs/architecture/api-design.md` (`MP-008`)** | Approved (`Phase 02-G01`; `SAFE-01`, `SAFE-02`, `SAFE-04`, `SAFE-07` open) |
| Intent idempotency/recovery algorithm (`UD-06`), repeated-visit & visitor-linking rules (`UD-05`), lead transition graph (`UD-07`), campaign attribution/target (`UD-08`), reminder timing & notification recipients (`UD-09`), analytics formulas/INR/IST (`UD-10`), `CL-03`–`CL-05`, `DEC-033`–`DEC-036` | **`docs/architecture/business-logic-design.md` (`MP-009`)** | Approved (`Phase 02-G01`; `SAFE-01`–`SAFE-07` open) |
| Exact `package.json` dependency versions & Node `v24.12.0` compatibility (`VER-01`) | **`MP-013`**, **`MP-015`** | Initialization & runtime compatibility verification (`VER-01`) |

### Mandatory Implementation Safeguards (`SAFE-03`, `SAFE-04`, `SAFE-05`, `SAFE-06` — Open for Implementation & Verification)

- **`SAFE-03`** (`MP-037`, `MP-039`): Failed transaction handlers in `intent.service.js` / `intentRecovery.job.js` must not overwrite activities already completed by another worker.
- **`SAFE-04`** (`MP-052`, `MP-053`): `sockets/index.js` and `sockets/room.service.js` / `notification.emitter.js` must ensure expired or revoked socket sessions cannot receive notifications through shared `user:<userId>` rooms.
- **`SAFE-05`** (`MP-014`, `MP-017`, `MP-020`): Services (`auth.service.js`, `user.service.js`, `scope.service.js`, `notification.service.js`, `analytics.service.js`) must pass explicit `recordType: 'user'` filters to exclude `system_settings` documents; generic Mongoose middleware alone is insufficient.
- **`SAFE-06`** (`MP-051`, `MP-053`): `jobs/reminder.job.js` catch-up must handle due dates passed during backend inactivity or explicitly define missed-reminder behavior.

### Key `MP-005` Requirement Coverage

- `REQ-BE-002` (structured backend folder architecture aligned with PDF §9 + `PROJECT.md §4`)
- `REQ-BE-003` (separation of business logic from routes/controllers/UI)
- `REQ-BE-004` (`app.js` / `server.js` testability separation)
- `REQ-FE-002`–`006` (reusable React architecture, validation, API integration, pagination/debounce, protected routes/responsive shell)
- `REQ-M4-001`–`009` (demo site pages, brochure download, public tracking isolation, honest simulation notice)
- `REQ-M5-003`, `REQ-M5-006`, `REQ-M5-007`, `REQ-REL-005` (recoverable backend-only scoring boundary)
- `REQ-M8-004`–`007` (persist-first notifications, user-room Socket.IO, REST recovery)
- `REQ-DEL-002`, `REQ-EVAL-002` (architecture documentation & backend/API architecture design)
