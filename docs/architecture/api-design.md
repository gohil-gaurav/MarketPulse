# MarketPulse — REST API & Socket.IO Contract Design (`MP-008`)

**Document ID**: `MP-008-API`  
**Task**: `MP-008 — REST API Design` (Phase 02 — Batch 02-B)  
**Primary Requirements Authority**: `PROJECT DOCUMENTATION.docx.pdf` (§9, pp. 18–19; §14–§15, pp. 24–25, local-only per `DEC-003`)  
**Supporting Governance & Architecture**: `AGENT.md`, `PROJECT.md`, `docs/AUDIT.md`, `docs/architecture/high-level-design.md`, `docs/architecture/low-level-design.md`, `docs/architecture/role-permission-matrix.md`, `docs/architecture/database-design.md`  
**Approved Decisions Applied**: `DEC-012`–`DEC-031` (`UD-01`–`UD-10`, `CL-01`–`CL-07`, `UNC-RBAC-01`–`06`), `MP005-R01`, `MP006-R01`–`R03`  
**Status**: Approved (`Phase 02-G01` Completed & Approved; Decisions `DEC-012`–`DEC-036`; Open Safeguards `SAFE-01`, `SAFE-02`, `SAFE-04`, `SAFE-07` Tracked)

> [!NOTE]
> Design specification only (`REQ-API-001`–`005`). Do **not** implement executable routes or Postman exports until Phase 04+ authorized tasks (`MP-013`, `MP-017`–`MP-058`).

---

## 1. Three Distinct API Routing Pipelines (`MP004-R01`)

All HTTP requests pass through `Helmet`, explicit `CORS` origin allowlists (`frontend/` and `demo-website/`), and JSON body-size limits (`100kb`), and exit through centralized error handling (`error.middleware.js`):

1. **Pipeline 1 — Public Authentication** (`/api/auth/login`, `/api/auth/register`):
   - `authRateLimiter` (e.g., `15` requests / `15 min` per IP) + Zod validation. No staff JWT required.
   - Public registration strictly creates `Sales Representative` accounts (`DEC-014`).
2. **Pipeline 2 — Public Demo Ingestion** (`POST /api/activities/demo-session`, `GET /api/activities/demo-companies`, `POST /api/activities`, `POST /api/activities/link-visitor`):
   - `publicTrackingRateLimiter` (e.g., `120` requests / `1 min` per IP) + strict Zod schema/size bounds + server-issued HMAC `visitorToken` verification (`MP008-R01`).
   - **Never** passes through staff JWT auth or staff RBAC; **never** exposes private CRM company directories or internal MongoDB company `_id`s (`isDemoCompany: true` + `demoPublicKey` only); **cannot** read private CRM records, contacts, leads, notes, or intent scores; strips/rejects client-supplied `intentScore`, point weights (`REQ-M5-006`), or raw `companyId`.
3. **Pipeline 3 — Protected Staff APIs** (all other `/api/*` endpoints):
   - `apiRateLimiter` + `auth.middleware` (30-min Bearer JWT verify, `Users.sessions` lookup for `sessionId`, `isActive: true`) + `rbac.middleware` (current DB `role`, `managerId`, `assignedTo` scope) + Zod / `ObjectId` / allowlist validation.

---

## 2. Shared Response, Pagination & Error Contracts (`REQ-API-003`)

### 2.1 Success & Pagination Envelope

```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "totalPages": 5
  }
}
```

- **Pagination Query Defaults**: `page` (integer `>= 1`, default `1`), `limit` (integer `1..50`, default `10`).
- **List/Sort Allowlists**: Every list endpoint restricts `sortBy` and `sortOrder` (`asc` | `desc`) to an explicit Zod enum; regex searches escape special characters (`utils/sanitize.js`) and reject MongoDB `$` operator objects.

### 2.2 Error Envelope & Standard HTTP Status Codes

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN_SCOPE",
    "message": "You do not have permission to access or reassign this resource.",
    "details": []
  }
}
```

| HTTP Status | Error `code` | Trigger Condition |
|---:|---|---|
| `200` / `201` | — | Request succeeded (`201` on new resource creation or newly completed/unlinked activity) |
| `202` | — | Returned **only** when `Activity` persistence in MongoDB is confirmed and downstream TX processing genuinely remains pending recovery (`MP009-R02`; never on DB insert failure or Socket.IO emit failure) |
| `400` | `VALIDATION_ERROR`, `INVALID_OBJECT_ID`, `INVALID_TRANSITION`, `CONTACT_COMPANY_MISMATCH`, `INVALID_DEMO_COMPANY`, `INVALID_CAMPAIGN_ATTRIBUTION` | Zod validation failure, malformed 24-hex ObjectId, disallowed lead stage jump, `contact.companyId !== lead.companyId`, unknown/non-demo company key, or ineligible/non-member campaign attribution (`MP008-R01`) |
| `401` | `UNAUTHENTICATED`, `TOKEN_EXPIRED`, `SESSION_REVOKED`, `ACCOUNT_INACTIVE`, `INVALID_VISITOR_TOKEN` | Missing/malformed Bearer JWT, expired `30m` JWT, revoked `sessionId` not in `Users.sessions`, disabled user, or missing/invalid HMAC `visitorToken` (`MP008-R01`) |
| `403` | `FORBIDDEN_ROLE`, `FORBIDDEN_SCOPE`, `CROSS_TEAM_REASSIGN_DENIED` | Valid staff session lacking required role, ownership, or `managerId` team scope (`MP006-R02`, `UNC-RBAC-*`) |
| `404` | `NOT_FOUND` | Valid `ObjectId` does not match an existing record (or cross-user notification ID to avoid leakage) |
| `409` | `DUPLICATE_EMAIL`, `DUPLICATE_CONTACT`, `DUPLICATE_CAMPAIGN_ACCOUNT`, `LAST_ADMIN_LOCKOUT`, `RESOURCE_IN_USE`, `ENQUIRY_ALREADY_CONVERTED`, `EVENT_ID_PAYLOAD_CONFLICT`, `VISITOR_RELINK_FORBIDDEN`, `VISITOR_COMPANY_CONFLICT`, `CAMPAIGN_SNAPSHOT_LOCKED`, `CAMPAIGN_COMPLETED` | Unique constraint violation, concurrency-safe last active Admin protection (`MP007-R02`), deleting Contact linked to Leads, duplicate/concurrent enquiry conversion (`MP007-R01`), duplicate `eventId` with differing payload (`MP009-R02`), unauthorized visitor company relinking (`MP008-R01`), or editing locked campaign snapshot/completed campaign (`MP009-R03`) |
| `429` | `RATE_LIMIT_EXCEEDED` | Auth, public tracking, or API rate limit exceeded |
| `500` | `INTERNAL_SERVER_ERROR` | Unhandled server/DB error (including `Activity` insert failure; stack traces and DB internals suppressed in production) |

---

## 3. Complete REST Endpoint Contract Matrix

### 3.1 Health & Authentication / Profile (`M1`)

| Method & Path | Pipeline & Allowed Roles / Scope | Request Params / Body (Zod Validated) | Key Validation Rules | Response Contract & Status Codes | Req IDs |
|---|---|---|---|---|---|
| `GET /health` | Public liveness | None | None | `200` `{ success: true, data: { status: "ok", db: "connected" \| "disconnected", timestamp } }` | `REQ-BE-004` |
| `POST /api/auth/register` | Pipeline 1 — Public (Unauthenticated) | `{ name, email, password, phone? }` | `name` 2..100; valid `email`; `password` 8..72; **rejects/strips `role`, `isActive`, `managerId`**; forces `role='Sales Representative'` (`DEC-014`) | `201` `{ user, token, expiresIn: 1800 }`; `400`, `409` (`DUPLICATE_EMAIL`), `429` | `REQ-M1-001`, `REQ-RBAC-004` |
| `POST /api/auth/login` | Pipeline 1 — Public (Unauthenticated) | `{ email, password }` | Valid email + non-empty password; checks `recordType: 'user'` & `isActive: true`; verifies bcrypt; atomically `$pull`s expired `sessions` and `$push`/`$slice: -20` new `sessionId` (`30m` TTL, `MP007-R02`) | `200` `{ user, token, expiresIn: 1800 }`; `400`, `401` (`INVALID_CREDENTIALS` / `ACCOUNT_INACTIVE`), `429` | `REQ-M1-002`, `REQ-M1-004`–`005` |
| `POST /api/auth/logout` | Pipeline 3 — All 4 staff roles (`Self-only`) | Header `Authorization: Bearer <jwt>` | Removes **only** caller's `sessionId` from `Users.sessions`; disconnects `session:<sessionId>` sockets (`MP006-R01`) | `200` `{ loggedOut: true, scope: "current_session" }`; `401` | `REQ-M1-003`, `DEC-016` |
| `POST /api/auth/logout-all` | Pipeline 3 — All 4 staff roles (`Self-only`) | Header `Authorization: Bearer <jwt>` | Clears **all** `Users.sessions` for caller; disconnects all `user:<userId>` sockets (`MP006-R01`) | `200` `{ loggedOut: true, scope: "all_sessions" }`; `401` | `REQ-M1-003`, `DEC-016` |
| `GET /api/auth/me` | Pipeline 3 — All 4 staff roles (`Self-only`) | Header `Authorization: Bearer <jwt>` | Validates JWT + `sessionId` + `isActive`; returns current DB `_id, name, email, phone, role, managerId, isActive` | `200` `{ user }`; `401` | `REQ-M1-005`, `REQ-M1-007` |
| `PUT /api/auth/profile` | Pipeline 3 — All 4 staff roles (`Self-only`) | `{ name?, phone? }` | Strict allowlist (`name`, `phone` only); **rejects `email`, `role`, `isActive`, `managerId`** (`DEC-018`, `UNC-RBAC-05`) | `200` `{ user }`; `400`, `401`, `403` | `REQ-M1-009`, `CL-07` |
| `PUT /api/auth/password` | Pipeline 3 — All 4 staff roles (`Self-only`) | `{ currentPassword, newPassword }` | Verifies `currentPassword`; `newPassword` 8..72 & differs from current; **clears all `Users.sessions` & disconnects all `user:<userId>` sockets** (`MP006-R01`) | `200` `{ message: "Password updated. Please sign in again.", allSessionsRevoked: true }`; `400`, `401` | `REQ-M1-010`, `REQ-SEC-001` |

### 3.2 Admin User Management, Team Reps & System Settings (`M1`, `CL-01`, `CL-06`, `UNC-RBAC-04`, `UNC-RBAC-05`)

| Method & Path | Pipeline & Allowed Roles / Scope | Request Params / Body | Key Validation Rules | Response Contract & Status Codes | Req IDs |
|---|---|---|---|---|---|
| `GET /api/users/team-reps` | Pipeline 3 — `Admin` (`All-record` active reps) & `Sales Manager` (`Team` reps where `managerId === currentUser._id`; `UNC-RBAC-04`) | Query: `search?` | Returns active `Sales Representative`s only; minimal safe fields `{ _id, name, email, phone, role, managerId, isActive }` | `200` `{ reps }`; `401`, `403` (Sales Rep / Marketing Manager) | `REQ-ROLE-002`, `UNC-RBAC-04` |
| `GET /api/users/settings` | Pipeline 3 — `Admin` only | None | Reads singleton `system_settings` doc in `Users` + read-only official baseline scoring table | `200` `{ organizationName, reminderWindowHours, baselineScoringRules }`; `401`, `403` | `REQ-M1-012`, `CL-01` |
| `PUT /api/users/settings` | Pipeline 3 — `Admin` only | `{ organizationName?, reminderWindowHours? }` | `organizationName` 2..100; `reminderWindowHours` int `1..168`; rejects scoring rule tampering (`CL-01`) | `200` `{ organizationName, reminderWindowHours, updatedAt }`; `400`, `401`, `403` | `REQ-M1-012`, `DEC-017` |
| `GET /api/users` | Pipeline 3 — `Admin` only (`CL-06`) | Query: `page, limit, role?, isActive?, search?` | Filters `recordType: 'user'`; never exposes `passwordHash` or `sessions` | `200` `{ users, meta }`; `401`, `403` | `REQ-M1-011`, `REQ-API-001` |
| `GET /api/users/:id` | Pipeline 3 — `Admin` only | Param: `id` (`ObjectId`) | Valid `ObjectId` & `recordType: 'user'` | `200` `{ user }`; `400`, `401`, `403`, `404` | `REQ-M1-011`, `CL-06` |
| `POST /api/users` | Pipeline 3 — `Admin` only | `{ name, email, password, role, phone?, managerId?, isActive? }` | Valid role enum; if `managerId` provided, requires `role === 'Sales Representative'` and active `Sales Manager` | `201` `{ user }`; `400`, `401`, `403`, `409` (`DUPLICATE_EMAIL`) | `REQ-M1-011`, `CL-06` |
| `PUT /api/users/:id` | Pipeline 3 — `Admin` only | `{ name?, email?, phone?, role?, managerId?, isActive? }` | Filters `recordType: 'user'`; Admin-controlled `email` change (`UNC-RBAC-05`); **concurrency-safe last-active-Admin protection via MongoDB TX + `systemSettings.adminGuardVersion` `$inc` (`409` `LAST_ADMIN_LOCKOUT`, `MP007-R02`)**; revokes **all sessions** & evicts `user:<id>` sockets if `role`, `isActive`, `email`, or `managerId` changes (`MP006-R01`) | `200` `{ user }`; `400`, `401`, `403`, `404`, `409` | `REQ-M1-011`, `UNC-RBAC-05` |
| `DELETE /api/users/:id` | Pipeline 3 — `Admin` only | Param: `id` (`ObjectId`) | Filters `recordType: 'user'`; blocks self-delete & concurrency-safe TX + `adminGuardVersion` last-active-Admin delete (`409`); blocks with `409` (`RESOURCE_IN_USE`) if user owns active Companies/Leads/Tasks/Campaigns (instructs deactivation instead); clears all sessions & evicts sockets | `200` `{ deleted: true }` or `204`; `400`, `401`, `403`, `404`, `409` | `REQ-M1-011`, `CL-06` |

### 3.3 Companies (`M2`)

| Method & Path | Pipeline & Allowed Roles / Scope | Request Params / Body | Key Validation Rules | Response Contract & Status Codes | Req IDs |
|---|---|---|---|---|---|
| `GET /api/companies` | Pipeline 3 — All 4 roles (`Admin` all; `Sales Manager` team + unassigned `UNC-RBAC-01`; `Sales Rep` assigned; `Marketing Manager` targeting summary only `UNC-RBAC-02`) | Query: `page, limit, search?, industry?, location?, size?, status?, sortBy?` (`intentScore`\|`annualRevenue`\|`createdAt`), `sortOrder?` (`asc`\|`desc`), `includeArchived?` (Admin only) | Allowlisted filters/sorts; Marketing projection omits `assignedTo`/`createdBy`/`archived*`; excludes `isArchived: true` by default | `200` `{ companies, meta }`; `400`, `401` | `REQ-M2-002`, `REQ-M2-007`–`011` |
| `POST /api/companies` | Pipeline 3 — `Admin`, `Sales Manager` (`UNC-RBAC-01`) | `{ name, website?, industry, location, employeeCount, annualRevenue, size, status?, assignedTo? }` | Validates `annualRevenue` INR (`>= 0`, max `2` decimal places, `<= 1e12`, stored `Decimal128` & serialized preserving precision per `SAFE-07`); strips `intentScore`, `isArchived`, `isDemoCompany`, `demoPublicKey` (demo flags Admin/seed-only); if `assignedTo` provided, checks active `Sales Representative` (and `managerId === caller._id` for Manager) | `201` `{ company }`; `400`, `401`, `403` | `REQ-M2-001`, `REQ-M2-006` |
| `GET /api/companies/:id` | Pipeline 3 — `Admin` (all), `Sales Manager` (team/unassigned), `Sales Rep` (assigned). **Marketing Manager Denied (`403` per `UNC-RBAC-02`)** | Param: `id` (`ObjectId`) | Verifies scope before returning `{ company, contacts, leadsSummary, activities, intentBreakdown }` | `200` `{ company, contacts, leads, activities, intentBreakdown }`; `400`, `401`, `403`, `404` | `REQ-M2-003`, `REQ-M5-004` |
| `GET /api/companies/:id/intent` | Pipeline 3 — `Admin`, `Sales Manager` (team/unassigned), `Sales Rep` (assigned) | Param: `id` (`ObjectId`) | Returns backend-computed `intentScore`, `intentLevel`, `intentBreakdown` | `200` `{ intentScore, intentLevel, intentBreakdown }`; `400`, `401`, `403`, `404` | `REQ-M5-004`, `REQ-M5-006` |
| `PUT /api/companies/:id` | Pipeline 3 — `Admin`, `Sales Manager` (team/unassigned; `UNC-RBAC-01`) | `{ name?, website?, industry?, location?, employeeCount?, annualRevenue?, size?, status? }` | Rejects/strips `intentScore`, `assignedTo` (use `/assign`), `isArchived`; source team check (`MP006-R02`) | `200` `{ company }`; `400`, `401`, `403`, `404` | `REQ-M2-004`, `REQ-M5-006` |
| `PATCH /api/companies/:id/assign` | Pipeline 3 — `Admin`, `Sales Manager` (`MP006-R02` dual check) | `{ assignedTo }` (`ObjectId` or `null` for Admin unassign) | **Source check**: Manager can reassign only unassigned or own-team company; **Dest check**: active `Sales Representative` in caller's team | `200` `{ company }`; `400`, `401`, `403`, `404` | `REQ-M2-010`, `MP006-R02` |
| `DELETE /api/companies/:id` | Pipeline 3 — **`Admin` only** (`UNC-RBAC-01`) | Param: `id` (`ObjectId`) | Soft-archives (`isArchived: true`, `status: 'Inactive'`, `archivedAt`, `archivedBy`) preserving historical CRM/analytics integrity (`UD-04`) | `200` `{ company, archived: true }`; `400`, `401`, `403`, `404` | `REQ-M2-005`, `UD-04` |

### 3.4 Contacts & Leads (`M3`)

| Method & Path | Pipeline & Allowed Roles / Scope | Request Params / Body | Key Validation Rules | Response Contract & Status Codes | Req IDs |
|---|---|---|---|---|---|
| `GET /api/contacts` | Pipeline 3 — `Admin`, `Sales Manager` (team/unassigned companies), `Sales Rep` (assigned companies). **Marketing Manager Denied (`403` `UNC-RBAC-02`)** | Query: `page, limit, companyId?, search?` | Scoped by authorized `companyId` set; escaped regex search | `200` `{ contacts, meta }`; `400`, `401`, `403` | `REQ-M3-001`–`002` |
| `POST /api/contacts` | Pipeline 3 — `Admin`, `Sales Manager`, `Sales Rep` (assigned companies only `UNC-RBAC-03`) | `{ firstName, lastName, email, phone, designation, companyId }` | Non-archived `companyId` exists & within caller scope; unique `(companyId, email)` | `201` `{ contact }`; `400`, `401`, `403`, `404`, `409` (`DUPLICATE_CONTACT`) | `REQ-M3-001`–`002` |
| `PUT /api/contacts/:id` | Pipeline 3 — `Admin`, `Sales Manager`, `Sales Rep` (assigned company `UNC-RBAC-03`) | `{ firstName?, lastName?, email?, phone?, designation? }` | Contact's company in caller scope; `companyId` immutable for Reps | `200` `{ contact }`; `400`, `401`, `403`, `404`, `409` | `REQ-M3-001` |
| `DELETE /api/contacts/:id` | Pipeline 3 — `Admin`, `Sales Manager` (team). **Sales Rep Denied (`403` `UNC-RBAC-03`)** | Param: `id` (`ObjectId`) | Blocked (`409` `RESOURCE_IN_USE`) if referenced by any `Leads` record | `200` `{ deleted: true }`; `400`, `401`, `403`, `404`, `409` | `REQ-M3-001` |
| `GET /api/leads` | Pipeline 3 — `Admin`, `Sales Manager` (team), `Sales Rep` (assigned). **Marketing Manager Denied (`403`)** | Query: `page, limit, status?, companyId?, assignedTo?, campaignId?, search?` | Scope filter applied before pagination | `200` `{ leads, meta }`; `400`, `401`, `403` | `REQ-M3-008` |
| `GET /api/leads/:id` | Pipeline 3 — `Admin`, `Sales Manager` (team), `Sales Rep` (assigned) | Param: `id` (`ObjectId`) | Validates `ObjectId` & current ownership/team scope | `200` `{ lead }`; `400`, `401`, `403`, `404` | `REQ-M3-007`–`008` |
| `POST /api/leads` | Pipeline 3 — `Admin`, `Sales Manager`, `Sales Rep` (assigned company & self-assigned only `UNC-RBAC-03`) | `{ title, companyId, contactId, assignedTo?, status?, estimatedValue, campaignId?, nextFollowUpAt? }` | **Enforces `contact.companyId === lead.companyId` (`CL-03`)**; `estimatedValue` INR (`>= 0`, max `2` dp, `<= 1e12`, stored `Decimal128` & precision-preserved on serialization per `SAFE-07`); Sales Rep cannot assign to others (`403`); triggers Notification #2 (`LEAD_ASSIGNED`) | `201` `{ lead }`; `400`, `401`, `403`, `404` | `REQ-M3-003`–`009`, `CL-03` |
| `PUT /api/leads/:id` | Pipeline 3 — `Admin`, `Sales Manager` (team), `Sales Rep` (assigned; cannot mutate `assignedTo` `UNC-RBAC-03`) | `{ title?, status?, estimatedValue?, nextFollowUpAt?, campaignId? }` | Enforces controlled 7-stage transitions (`UD-07`); `estimatedValue` INR (`Decimal128` `>= 0`); triggers Notification #4 (`LEAD_STATUS_CHANGED`) on status change; checks Campaign target (`M6`) if `Converted` | `200` `{ lead }`; `400`, `401`, `403`, `404` | `REQ-M3-006`–`009` |
| `PATCH /api/leads/:id/assign` | Pipeline 3 — `Admin`, `Sales Manager` (`MP006-R02` dual check) | `{ assignedTo }` (`ObjectId`) | **Source check**: lead's current assignee in Manager's team; **Dest check**: active `Sales Representative` in Manager's team; triggers Notification #2 | `200` `{ lead }`; `400`, `401`, `403`, `404` | `REQ-M3-005`, `MP006-R02` |
| `POST /api/leads/:id/notes` | Pipeline 3 — `Admin`, `Sales Manager` (team), `Sales Rep` (assigned) | `{ text }` | `text` 1..2000 chars; appends note with `createdBy: req.user._id` | `201` `{ lead }`; `400`, `401`, `403`, `404` | `REQ-M3-007` |
| `POST /api/leads/from-enquiry/:activityId` | Pipeline 3 — `Admin`, `Sales Manager`, `Sales Rep` (if company assigned) | `{ title?, contactId, assignedTo?, estimatedValue? }` | Manual enquiry-to-lead conversion (`CL-04`, `MP007-R01`): requires `activity.eventType === 'Contact Form Submission'`, `activity.companyId != null`, and `contact.companyId === activity.companyId`; **executes inside MongoDB TX backed by `Leads.sourceActivityId` partial unique index (`$type: 'objectId'`)** to prevent concurrent multi-lead creation; returns **`409 ENQUIRY_ALREADY_CONVERTED`** (with scoped `{ existingLeadId }` if authorized) on duplicate/concurrent attempts | `201` `{ lead }`; `400`, `401`, `403`, `404`, `409` (`ENQUIRY_ALREADY_CONVERTED`) | `REQ-M3-010`, `CL-04` |

### 3.5 Public Activity Tracking & Protected Activity Timelines (`M4`, `M5`, `MP008-R01`, `MP009-R02`)

| Method & Path | Pipeline & Allowed Roles / Scope | Request Params / Body | Key Validation Rules | Response Contract & Status Codes | Req IDs |
|---|---|---|---|---|---|
| `POST /api/activities/demo-session` | Pipeline 2 — Public (`demo-website/` visitor session bootstrap / company-switch reset) | `{ rotateVisitor?: boolean }` (optional) | Rate-limited; issues fresh server-generated UUID `visitorId`, server-signed HMAC-SHA256 `visitorToken`, and `sessionId` so visitors cannot forge or hijack another visitor's `visitorId` (`MP008-R01`) | `201` `{ visitorId, visitorToken, sessionId, isSimulatedDemo: true }`; `429` | `REQ-M4-006`, `MP008-R01` |
| `GET /api/activities/demo-companies` | Pipeline 2 — Public (`demo-website/` simulated company switcher) | None | Rate-limited; queries **`{ isDemoCompany: true, isArchived: false }`** only (never exposes private CRM directory); returns **only** `{ publicCompanyKey, displayName, industry, location, isSimulatedDemo: true }` (zero internal `_id` or CRM fields, `MP008-R01`) | `200` `{ companies }`; `429` | `REQ-M4-006`, `REQ-M4-009`, `UD-05` |
| `POST /api/activities` | Pipeline 2 — Public (`demo-website/` ingestion; no staff JWT) | `{ eventId, visitorId, visitorToken, sessionId, eventType, visitedPage, publicCompanyKey?, campaignId?, metadata? }` | Verifies HMAC `visitorToken` (`401 INVALID_VISITOR_TOKEN`); UUID v4 `eventId`; 6 official `eventType` values; **rejects raw `companyId`/client `intentScore`/weights**; resolves `publicCompanyKey` strictly against `isDemoCompany: true, isArchived: false` (`400 INVALID_DEMO_COMPANY`); atomic visitor-to-company binding prevents simultaneous conflicting associations (`SAFE-01`); blocks mid-session company switch (`409 VISITOR_COMPANY_CONFLICT`); validates `campaignId` (`Active`, non-archived, `[startDate, endDate]`, + `CampaignAccounts` membership when linked -> `400 INVALID_CAMPAIGN_ATTRIBUTION`); compares immutable event fingerprint so valid retries remain idempotent after anonymous linking (`SAFE-02`) and rejects differing payloads (`409 EVENT_ID_PAYLOAD_CONFLICT`); runs `M5`+`M8` inside **MongoDB TX** (`VER-02`, `MP009-R02`, `DEC-036`) | `201` (completed or unlinked), `200` (exact duplicate retry), `202` (**only** if `Activity` persisted & TX recovery genuinely pending); `400`, `401`, `409`, `429`, `500` | `REQ-M4-003`–`007`, `REQ-M5-001`–`007` |
| `POST /api/activities/link-visitor` | Pipeline 2 — Public (`demo-website/` demo association form) | `{ visitorId, visitorToken, publicCompanyKey }` | Verifies HMAC `visitorToken` (`401`); resolves `publicCompanyKey` (`isDemoCompany: true, isArchived: false`, `400`); **atomic visitor-to-company binding (`SAFE-01`)** prevents simultaneous conflicting associations & **prevents relinking** if `visitorId` already linked to a different company (`409 VISITOR_RELINK_FORBIDDEN`); transitions only `unlinked` (`companyId: null`) rows, re-validates provisional `campaignId` against `CampaignAccounts` + dates (clears mismatch), preserves immutable event fingerprint for post-link retries (`SAFE-02`), and executes `M5` scoring inside **MongoDB TX** (`MP008-R01`, `MP009-R02`) | `200` `{ linkedCount, processingStatus, isSimulatedIdentity: true }`; `400`, `401`, `409`, `429` | `REQ-M4-006`, `UD-05`, `MP008-R01` |
| `GET /api/activities` | Pipeline 3 — `Admin`, `Sales Manager` (team/unassigned), `Sales Rep` (assigned). **Marketing Manager Denied (`403`)** | Query: `page, limit, companyId?, eventType?` | Validates scope for `companyId`; returns `identitySource` & `isSimulatedIdentity` labels; chronological sort `timestamp: -1` | `200` `{ activities, meta }`; `400`, `401`, `403` | `REQ-M4-005`, `REQ-M4-009` |

### 3.6 Campaigns, Dashboard Analytics, Tasks & Notifications (`M6`, `M7`, `M8`)

| Method & Path | Pipeline & Allowed Roles / Scope | Request Params / Body | Key Validation Rules | Response Contract & Status Codes | Req IDs |
|---|---|---|---|---|---|
| `GET /api/campaigns/target-companies` | Pipeline 3 — `Admin`, `Marketing Manager` | Query: `industry?, location?, minIntentScore?, sizes?` (`Small,Medium,Large`) | Queries non-archived `Companies`; returns minimal targeting summary (no private notes/contacts per `UNC-RBAC-02`) | `200` `{ companies }`; `400`, `401`, `403` | `REQ-M6-003`, `CL-02` |
| `GET /api/campaigns` | Pipeline 3 — `Admin`, `Marketing Manager` | Query: `page, limit, status?` | Excludes archived unless Admin queries | `200` `{ campaigns, meta }`; `401`, `403` | `REQ-M6-001`, `REQ-M6-005` |
| `POST /api/campaigns` | Pipeline 3 — `Admin`, `Marketing Manager` | `{ name, description, targetIndustry, targetLocation, targetCompanySizes?, minIntentScore, startDate, endDate, status?, targetMetric?, targetGoal?, companyIds? }` | `endDate >= startDate`; `minIntentScore` 0..100; `targetCompanySizes` subset of `Small/Medium/Large` (`CL-02`); creates snapshot `CampaignAccounts` if `companyIds` given | `201` `{ campaign }`; `400`, `401`, `403` | `REQ-M6-001`–`005`, `CL-02`, `UD-08` |
| `GET /api/campaigns/:id` | Pipeline 3 — `Admin`, `Marketing Manager` | Param: `id` (`ObjectId`) | Returns campaign, `CampaignAccounts` snapshot companies, and campaign metrics (`totalTargetedCompanies`, `totalContactsTargeted`, `enquiries`, `totalAttributedLeads`, `convertedLeads`, `campaignConversionRate`, `accountConversionRate` — finalized under `DEC-033` with `0` for zero denominators) | `200` `{ campaign, accounts, metrics }`; `400`, `401`, `403`, `404` | `REQ-M6-004`, `REQ-M6-006` |
| `PUT /api/campaigns/:id` | Pipeline 3 — `Admin`, `Marketing Manager` | Partial campaign fields | Validates date order & status enum (`Draft`/`Active`/`Completed`); blocks mutations on `Completed`/`isArchived` campaigns (`409 CAMPAIGN_COMPLETED`); blocks `startDate` edits once `Active` (`MP009-R03`); re-evaluates target notification if goal met | `200` `{ campaign }`; `400`, `401`, `403`, `404`, `409` | `REQ-M6-001`, `REQ-M6-005` |
| `DELETE /api/campaigns/:id` | Pipeline 3 — `Admin`, `Marketing Manager` | Param: `id` (`ObjectId`) | Soft-archives (`isArchived: true`) or deletes `Draft` without attributed leads | `200` `{ archived: true }`; `400`, `401`, `403`, `404` | `REQ-M6-001` |
| `POST /api/campaigns/:id/accounts` | Pipeline 3 — `Admin`, `Marketing Manager` | `{ companyIds: ObjectId[] }` | Allowed in `Draft` and `Active` only (`409 CAMPAIGN_COMPLETED` if `Completed`/archived); validates active companies; inserts idempotent snapshot rows (`CampaignAccounts`) | `200` `{ addedCount, totalTargetedCompanies }`; `400`, `401`, `403`, `404`, `409` | `REQ-M6-004`, `UD-08` |
| `DELETE /api/campaigns/:id/accounts/:companyId` | Pipeline 3 — `Admin`, `Marketing Manager` | Params: `id`, `companyId` | Allowed in **`Draft` only** (`409 CAMPAIGN_SNAPSHOT_LOCKED` in `Active`/`Completed` to preserve historical attribution denominator per `MP009-R03`) | `200` `{ removed: true }`; `400`, `401`, `403`, `404`, `409` | `REQ-M6-004` |
| `GET /api/analytics/dashboard` | Pipeline 3 — All 4 staff roles (`req.user` scoped) | Query: `months?` (`1..12`, default `6`) | Injects role scope `$match` before MongoDB aggregation; INR currency (preserving `Decimal128` precision through aggregation and API serialization per `SAFE-07`), IST month buckets, zero-denominator `0` | `200` `{ kpis, charts, meta: { currency: "INR", timezone: "Asia/Kolkata", scope } }`; `401` | `REQ-M7-001`–`006`, `UD-10` |
| `GET /api/tasks` | Pipeline 3 — `Admin`, `Sales Manager` (team/self), `Sales Rep` (assigned). **Marketing Manager Denied (`403`)** | Query: `page, limit, status?` (`Pending`\|`In Progress`\|`Completed`\|`Overdue`), `assignedTo?` | Translates `status=Overdue` into `{ status: { $ne: 'Completed' }, dueDate: { $lt: now } }` (`CL-05`) | `200` `{ tasks, meta }`; `400`, `401`, `403` | `REQ-M8-001`–`002`, `CL-05` |
| `POST /api/tasks` | Pipeline 3 — `Admin`, `Sales Manager` (team/self), `Sales Rep` (self-only on assigned company/lead) | `{ title, description?, assignedTo, companyId?, leadId?, dueDate, status? }` | Requires `companyId` or `leadId`; validates assignee scope; `status` stored in `Pending/In Progress/Completed` (`CL-05`) | `201` `{ task }`; `400`, `401`, `403`, `404` | `REQ-M8-001`–`002` |
| `PUT /api/tasks/:id` | Pipeline 3 — `Admin`, `Sales Manager` (team/self), `Sales Rep` (assigned) | `{ title?, description?, assignedTo?, dueDate?, status? }` | Dual validation if Manager reassigns (`MP006-R02`); sets `completedAt` when `Completed` | `200` `{ task }`; `400`, `401`, `403`, `404` | `REQ-M8-002` |
| `DELETE /api/tasks/:id` | Pipeline 3 — `Admin`, `Sales Manager` (team). **Sales Rep Denied (`403`)** | Param: `id` (`ObjectId`) | Validates scope | `200` `{ deleted: true }`; `400`, `401`, `403`, `404` | `REQ-M8-001` |
| `GET /api/notifications` | Pipeline 3 — All 4 staff roles (`Self-only`) | Query: `page, limit, unreadOnly?` | Strictly filters `recipientId: req.user._id`; returns `unreadCount` in `meta` | `200` `{ notifications, meta: { page, limit, total, totalPages, unreadCount } }`; `401` | `REQ-M8-005`–`006` |
| `PATCH /api/notifications/:id/read` | Pipeline 3 — All 4 staff roles (`Self-only`) | Param: `id` (`ObjectId`) | Matches `{ _id: id, recipientId: req.user._id }`; returns `404` on other users' IDs | `200` `{ notification }`; `400`, `401`, `404` | `REQ-M8-005`–`006` |
| `PATCH /api/notifications/read-all` | Pipeline 3 — All 4 staff roles (`Self-only`) | None | Marks all unread notifications for `req.user._id` as read | `200` `{ modifiedCount }`; `401` | `REQ-M8-005` |

---

## 4. Socket.IO Real-Time Contracts (`M8`, `MP005-R01`, `MP006-R01`, `UNC-RBAC-06`)

| Lifecycle / Event | Contract & Security Rule |
|---|---|
| **Handshake Authentication** | Client passes `{ auth: { token: "<30m Bearer JWT>" } }`. Server verifies JWT signature, `30m` `exp`, `Users.isActive === true`, and `sessionId` present and unexpired in `Users.sessions`. Rejects with `Error("UNAUTHORIZED")` on failure. |
| **Authorized Rooms & `SAFE-04` Session Isolation** | Server automatically joins socket to **`user:<userId>`** and **`session:<sessionId>`**; client-emitted room join attempts are ignored/unauthorized. **Open Safeguard `SAFE-04` (`MP-052`, `MP-053`)**: expired or revoked socket sessions MUST NOT receive notifications through shared `user:<userId>` rooms (enforce active/unexpired `sessionId` verification or emit to verified active session rooms / disconnect expired/revoked sockets prior to shared-room emission). |
| **Session-Scoped Eviction (`MP006-R01`)** | - Single-session logout (`POST /api/auth/logout`): `io.in('session:' + sessionId).disconnectSockets(true)`.<br>- All-session revocation (`logout-all`, password change, deactivation, deletion, role/email change): `io.in('user:' + userId).disconnectSockets(true)`. |
| **Server → Client Event (`notification:new`)** | Emitted **only after** `Notifications` document is persisted in MongoDB (`REQ-M8-007`). Payload: `{ _id, type, title, message, entityType, entityId, isRead: false, createdAt }`. Failed Socket.IO delivery never invalidates MongoDB persistence (`MP005-R01`). |
| **Reconnect & History Recovery** | On every `connect` / `reconnect` event (including after Render Free 15-minute spin-down `VER-03`), `frontend/` calls `GET /api/notifications` to reconcile missed alerts and unread badge count. |

---

## 5. Representative Request / Response Examples

### Example 1 — Public Activity Ingestion (`POST /api/activities`)
**Request**:
```json
{
  "eventId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "visitorId": "vis_91b2e0c4-1a2b-4c3d-9e8f-112233445566",
  "visitorToken": "<hmac-sha256-signature-from-demo-session>",
  "sessionId": "sess_a1b2c3d4-5e6f-47a8-9b0c-abcdef123456",
  "eventType": "Pricing Page Visit",
  "visitedPage": "/pricing",
  "publicCompanyKey": "demo-aurum-jewels",
  "campaignId": "675500000000000000000401",
  "metadata": { "referrer": "/product" }
}
```
**Response (`201 Created` — First Successful Processing)**:
```json
{
  "success": true,
  "data": {
    "activityId": "675500000000000000000301",
    "eventId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "processingStatus": "completed",
    "identitySource": "simulated_demo_selector",
    "isSimulatedIdentity": true,
    "duplicate": false
  },
  "meta": {}
}
```

### Example 2 — Dashboard Analytics (`GET /api/analytics/dashboard`)
**Response (`200 OK` — Sales Manager Scoped)**:
```json
{
  "success": true,
  "data": {
    "kpis": {
      "totalCompanies": 18,
      "totalContacts": 41,
      "totalLeads": 12,
      "highIntentAccounts": 5,
      "activeCampaigns": 0,
      "convertedLeads": 3,
      "conversionRate": 25.0,
      "revenuePipeline": 1850000
    },
    "charts": {
      "leadsByStatus": [{ "status": "New", "count": 4 }, { "status": "Converted", "count": 3 }],
      "companiesByIndustry": [{ "industry": "Jewellery", "count": 14 }],
      "monthlyLeadGeneration": [{ "month": "2026-11", "count": 5 }, { "month": "2026-12", "count": 7 }],
      "campaignPerformance": [],
      "highIntentCompanies": [{ "_id": "675500000000000000000101", "name": "ABC Jewellery", "intentScore": 80 }],
      "salesRepPerformance": [{ "repId": "675500000000000000000012", "repName": "Asha Mehta", "totalLeads": 7, "convertedLeads": 2, "pipelineValue": 950000 }]
    }
  },
  "meta": { "currency": "INR", "timezone": "Asia/Kolkata", "scope": "team" }
}
```

---

## 6. Independent Per-Module Postman Test Plan (`REQ-API-005`, `REQ-TEST-001`–`002`)

Before each React integration task, Postman module suites execute against an isolated `marketpulse_test` database (consolidated in `MP-058`):

| Module | Positive Postman Cases | Negative / Security Postman Cases |
|---|---|---|
| **M1 Auth & Users** | Public register (`Sales Rep`), login, `/me`, profile edit (`name`/`phone`), single-session logout, password change, Admin CRUD + `/team-reps` + `/settings`. | Public register with `role: "Admin"` blocked/forced; replay JWT after logout (`401`); replay after password change (`401`); profile edit `email`/`role` rejected (`400`/`403`); last-Admin disable (`409`). |
| **M2 Companies** | Create, search, filter, sort (`intentScore`, `annualRevenue`), paginate, Admin archive (`DELETE`), Manager assign own rep. | Rep delete/create company (`403`); Manager take company from other Manager's team (`403`); Marketing Manager `GET /api/companies/:id` (`403`); malformed ObjectId (`400`); forged `intentScore` stripped. |
| **M3 Contacts & Leads** | Multi-contact CRUD, Lead creation with same-company contact, status updates, notes, manual enquiry conversion. | Lead with mismatched `contact.companyId` (`400`); invalid stage transition (`400`); negative `estimatedValue` (`400`); Rep deleting contact (`403`); cross-team lead reassign (`403`); delete contact in use (`409`); concurrent/repeat enquiry conversion (`409 ENQUIRY_ALREADY_CONVERTED`). |
| **M4 & M5 Tracking & Intent** | Public `POST /api/activities/demo-session`, `GET /api/activities/demo-companies` (demo-only keys), `POST /api/activities` (all 6 events), duplicate UUID retry (`200` no double count), visitor link, company intent breakdown. | Unknown `eventType` (`400`); forged `intentScore: 100` or raw private `companyId` rejected/stripped; forged/missing `visitorToken` (`401`); cross-company visitor relink (`409`); invalid/non-member `campaignId` (`400`); duplicate `eventId` payload conflict (`409`); `GET /api/activities` without JWT (`401`); flood past rate limit (`429`). |
| **M6 Campaigns** | Target query (`Jewellery`, `India`, `>=60`, `Medium,Large`), create campaign, add `CampaignAccounts`, read campaign metrics. | Sales Rep/Manager accessing `/api/campaigns` (`403`); duplicate `CampaignAccount` handled idempotently; removing snapshot account in `Active`/`Completed` (`409`); `endDate < startDate` (`400`). |
| **M7 Analytics** | Admin org-wide, Manager team-scoped, Rep own-scoped, Marketing campaign-scoped, zero-denominator `0%`. | Unauthenticated (`401`); Rep total excludes other reps; Marketing excludes private sales rep breakdown. |
| **M8 Tasks & Notifications** | Task CRUD, `status=Overdue` query, notification list, `PATCH /read`, `PATCH /read-all`. | Rep deleting task (`403`); reading/marking another user's notification (`404`); Marketing accessing `/api/tasks` (`403`). |
