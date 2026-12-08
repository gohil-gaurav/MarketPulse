# MarketPulse — Database Design and ER Diagram (`MP-007`)

**Document ID**: `MP-007-DB`  
**Task**: `MP-007 — Database Design and ER Diagram` (Phase 02 — Batch 02-B)  
**Primary Requirements Authority**: `PROJECT DOCUMENTATION.docx.pdf` (§8, pp. 17–18; §13 Milestone 1, p. 22; §15 Deliverable 3, p. 25, local-only per `DEC-003`)  
**Supporting Governance & Architecture**: `AGENT.md`, `PROJECT.md`, `docs/AUDIT.md`, `docs/progress.md`, `docs/requirements-traceability.md`, `docs/architecture/high-level-design.md`, `docs/architecture/low-level-design.md`, `docs/architecture/role-permission-matrix.md`  
**Approved Decisions Applied**: `DEC-008` (MongoDB + Mongoose), `DEC-012` (MongoDB Atlas), `DEC-014` (`UD-01` registration & Admin bootstrap), `DEC-015` (`UD-02` `managerId` team & assignment scope), `DEC-016` (`UD-03` 30-min Bearer JWT + `sessionStorage` + embedded revocable sessions), `DEC-017` (`CL-01` settings in User Management), `DEC-018` (`CL-07` profile vs Admin-only role/status), `DEC-019`–`DEC-031` (`UD-04`–`UD-10`, `CL-01`–`CL-06`, `UNC-RBAC-01`–`06`)  
**Status**: Approved (`Phase 02-G01` Internal Database Design Approved under `DEC-032`, `DEC-034`, `DEC-036`; `UD-14` Externally Unconfirmed; Open Safeguards `SAFE-01`, `SAFE-02`, `SAFE-05`, `SAFE-07`)

> [!IMPORTANT]
> **Pre-Backend Database Design Gate (`REQ-DB-001`, `REQ-DB-012`, `UD-14`)**:
> - **Internal Gate (`REQ-DB-012`)**: This document (`docs/architecture/database-design.md`) passed independent ChatGPT design review and received explicit internal developer approval in **`Phase 02-G01`** (`DEC-032`, `DEC-034`, `DEC-036`), satisfying the internal database design gate ahead of `MP-013`/`MP-014` (subject to mandatory `VER-02` MongoDB transaction verification in `MP-014` with no silent unverified fallback).
> - **External Submission Clarification (`UD-14`)**: Whether an external/course-portal submission of the database schema/ER diagram is additionally required under `PDF §8` (`REQ-DB-001`) remains **externally unconfirmed**, and the external submission mechanism and timing remain unresolved. Internal database design approval (`REQ-DB-012`) does **not** establish external submission; do **not** claim external submission occurred or is unnecessary, and do **not** impose an unconditional external confirmation blocker unless an external submission requirement is established.
> - **9-Collection Constraint (`DEC-034`)**: **Approved** — strictly retains the **nine official PDF §8 collections** and retains the `system_settings` singleton document inside `Users` with explicit `recordType: 'user'` isolation (`SAFE-05`) and TX + `adminGuardVersion` concurrency guards.

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS |o--o{ USERS : "manages (managerId optional 0..1:N)"
    USERS |o--o{ USERS : "systemSettings.updatedBy optional (0..1:N)"
    USERS |o--o{ COMPANIES : "assignedTo optional (0..1:N)"
    USERS ||--o{ COMPANIES : "createdBy (1:N)"
    USERS |o--o{ COMPANIES : "archivedBy optional (0..1:N)"
    USERS ||--o{ CONTACTS : "createdBy (1:N)"
    USERS ||--o{ LEADS : "assignedTo / createdBy (1:N)"
    USERS ||--o{ CAMPAIGNS : "createdBy (1:N)"
    USERS ||--o{ CAMPAIGN_ACCOUNTS : "addedBy (1:N)"
    USERS ||--o{ TASKS : "assignedTo / createdBy (1:N)"
    USERS ||--o{ NOTIFICATIONS : "recipientId (1:N)"

    COMPANIES ||--o{ CONTACTS : "companyId (1:N)"
    COMPANIES ||--o{ LEADS : "companyId (1:N)"
    COMPANIES |o--o{ ACTIVITIES : "companyId nullable (0..1:N)"
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : "companyId (N:M via join)"
    COMPANIES |o--o{ TASKS : "companyId optional (0..1:N)"

    CONTACTS ||--o{ LEADS : "contactId (1:N)"
    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : "campaignId (N:M via join)"
    CAMPAIGNS |o--o{ LEADS : "campaignId optional (0..1:N)"
    CAMPAIGNS |o--o{ ACTIVITIES : "campaignId optional (0..1:N)"

    LEADS |o--o{ TASKS : "leadId optional (0..1:N)"
    ACTIVITIES |o--o| LEADS : "sourceActivityId optional unique (0..1:0..1)"

    USERS {
        ObjectId _id PK
        string recordType "user | system_settings"
        string name
        string email UK "partial unique (user)"
        string passwordHash "bcrypt, select:false"
        string role "4 staff roles"
        ObjectId managerId FK "self-ref Sales Manager"
        boolean isActive
        array sessions "embedded sessionId, issuedAt, expiresAt"
        object systemSettings "singleton global settings"
        date createdAt
        date updatedAt
    }

    COMPANIES {
        ObjectId _id PK
        string name
        string website
        string industry
        string location
        number employeeCount
        Decimal128 annualRevenue "INR >= 0 (2dp)"
        string size "Small | Medium | Large"
        string status "Prospect | Customer | Inactive"
        number intentScore "0..100 backend-only"
        string intentLevel "Low | Medium | High Intent"
        object intentBreakdown
        boolean isDemoCompany "true only for public demo"
        string demoPublicKey UK "partial unique (demo)"
        ObjectId assignedTo FK "User (optional)"
        ObjectId createdBy FK "User"
        boolean isArchived
        date archivedAt
        ObjectId archivedBy FK "User (optional)"
        date createdAt
        date updatedAt
    }

    CONTACTS {
        ObjectId _id PK
        string firstName
        string lastName
        string email
        string phone
        string designation
        ObjectId companyId FK "Companies"
        ObjectId createdBy FK "User"
        date createdAt
        date updatedAt
    }

    LEADS {
        ObjectId _id PK
        string title
        ObjectId companyId FK "Companies"
        ObjectId contactId FK "Contacts (same company)"
        ObjectId assignedTo FK "User (Sales Rep)"
        string status "7 PDF stages"
        Decimal128 estimatedValue "INR >= 0 (2dp)"
        ObjectId campaignId FK "Campaigns (optional)"
        ObjectId sourceActivityId FK "Activities (optional unique partial)"
        array notes "embedded note subdocs"
        date nextFollowUpAt
        date convertedAt
        date closedAt
        ObjectId createdBy FK "User"
        date createdAt
        date updatedAt
    }

    ACTIVITIES {
        ObjectId _id PK
        string eventId UK "UUID v4 idempotency"
        ObjectId companyId FK "Companies (nullable)"
        string visitorId "server-signed demo visitor UUID"
        string sessionId "30-min inactivity session"
        string eventType "6 PDF events"
        string visitedPage
        date timestamp
        ObjectId campaignId FK "Campaigns (optional)"
        string identitySource "unlinked_anonymous|simulated_demo_selector|demo_association_form"
        boolean isSimulatedIdentity "true only for simulated demo"
        object metadata "allowlisted event data"
        string processingStatus "unlinked|pending_processing|completed|failed_retryable"
        number scoredPoints
        date processedAt
        number processingAttempts
        string lastProcessingError
        date createdAt
        date updatedAt
    }

    CAMPAIGNS {
        ObjectId _id PK
        string name
        string description
        string targetIndustry
        string targetLocation
        array targetCompanySizes "Small|Medium|Large[]"
        number minIntentScore "0..100"
        date startDate
        date endDate
        string status "Draft | Active | Completed"
        string targetMetric "converted_leads | enquiries"
        number targetGoal ">= 1"
        date targetReachedAt
        boolean isArchived
        ObjectId createdBy FK "User"
        date createdAt
        date updatedAt
    }

    CAMPAIGN_ACCOUNTS {
        ObjectId _id PK
        ObjectId campaignId FK "Campaigns"
        ObjectId companyId FK "Companies"
        ObjectId addedBy FK "User"
        date matchedAt
        number intentScoreAtSelection
        date createdAt
        date updatedAt
    }

    TASKS {
        ObjectId _id PK
        string title
        string description
        ObjectId assignedTo FK "User"
        ObjectId companyId FK "Companies (optional)"
        ObjectId leadId FK "Leads (optional)"
        date dueDate
        string status "Pending | In Progress | Completed"
        date completedAt
        ObjectId createdBy FK "User"
        date createdAt
        date updatedAt
    }

    NOTIFICATIONS {
        ObjectId _id PK
        ObjectId recipientId FK "User"
        string type "5 PDF triggers"
        string title
        string message
        string entityType "Company | Lead | Task | Campaign"
        ObjectId entityId
        string dedupeKey UK "unique deduplication key"
        boolean isRead
        date readAt
        date createdAt
        date updatedAt
    }
```

---

## 2. Cross-Collection Standards & Environment Isolation

1. **Timestamps (`REQ-DB-011`, `UD-10`)**: All nine Mongoose schemas enable `{ timestamps: true }`, storing `createdAt` and `updatedAt` in **UTC** `Date` format. Frontend presentation converts UTC timestamps to **IST (`Asia/Kolkata`, UTC+05:30)** (`UD-10`).
2. **Monetary Values (`UD-07`, `UD-10`, `MP007-R02`, `SAFE-07`)**: `Companies.annualRevenue` and `Leads.estimatedValue` are persisted as Mongoose **`Decimal128`** (`mongoose.Schema.Types.Decimal128`) representing non-negative **INR (`₹`)** values (`>= 0`, max `2` decimal places, upper bound `<= 1,000,000,000,000` INR validated via Zod before persistence). Using `Decimal128` avoids IEEE-754 binary floating-point rounding drift in MongoDB `$sum` aggregation pipelines while preserving exact INR fields. **Open Safeguard `SAFE-07` (`MP-029`, `MP-045`)**: implementation must preserve `Decimal128` monetary precision through MongoDB aggregation and API serialization (no premature floating-point drift or raw `{ $numberDecimal }` BSON leakage).
3. **Zero Sensitive Secrets in Persistence (`REQ-SEC-001`, `REQ-SEC-004`)**:
   - Never store plaintext passwords (`passwordHash` uses `bcrypt` and `select: false`).
   - Never store raw JWT strings in `Users.sessions` (store opaque UUID `sessionId` + timestamps only).
   - Never collect unnecessary sensitive personal data in `Activities.metadata` (`REQ-M4-008`).
4. **Environment Separation (`REQ-TEST-005`)**:
   - **Development**: Isolated local or Atlas dev database (e.g., `marketpulse_dev`).
   - **Testing (`Vitest` / `Supertest` / Postman)**: Isolated test database (e.g., `marketpulse_test`), cleared/seeded strictly inside test harnesses; never connects to production URI.
   - **Production**: Dedicated Atlas production database (e.g., `marketpulse_prod`) with TLS (`mongodb+srv://`), least-privilege DB user, and Render regional CIDR allowlist (`VER-02`, `VER-03`).
5. **Transaction Requirement & `VER-02` Verification Gate (`MP009-R02`, `VER-02`, `DEC-036`)**: Activity ingestion (`M4`) → scoring (`M5`) → persistent notification (`M8`) and concurrency-safe Admin mutations (`M1`) **require MongoDB multi-document transactions**. Runtime transaction capability MUST be verified under **`VER-02` during `MP-014`**. There is **no silent unverified fallback** (`DEC-036`); if required transaction capability is unavailable at `MP-014`, **block** the affected transactional processing implementation and report approved alternatives (e.g., local replica-set configuration, Atlas M0 verification, or an explicitly approved alternative) to the developer.

---

## 3. Collection Schemas, Relationships, Indexes & Lifecycle Rules

### 3.1 `Users` Collection (`models/User.js`)

**Purpose**: Stores internal staff accounts, credentials, `managerId` team hierarchy, embedded revocable session records (`UD-03`), and the singleton global Admin system settings record (`CL-01`) inside the **approved 9-collection design (`DEC-034`)** with strict `recordType` isolation (`SAFE-05`) and concurrency guards.

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Referenced by `managerId`, `assignedTo`, `createdBy`, `recipientId` |
| `recordType` | `String` | Yes | Enum: `['user', 'system_settings']`; default `'user'` | Isolates staff accounts from singleton settings doc |
| `name` | `String` | If `user` | Trim; min `2`, max `100` chars; `undefined` if `system_settings` | Staff display name |
| `email` | `String` | If `user` | Lowercase, trim, RFC email regex, max `254` chars; `undefined` if `system_settings` | Admin-controlled login identifier (`UNC-RBAC-05`) |
| `passwordHash` | `String` | If `user` | `select: false`; bcrypt hash (`$2b$` / `$2a$`); `undefined` if `system_settings` | Never returned in API payloads |
| `role` | `String` | If `user` | Enum: `['Admin', 'Sales Manager', 'Sales Representative', 'Marketing Manager']`; conditional default `'Sales Representative'` (`user` only; `undefined` if `system_settings`) | `DEC-014` locks public registration to `'Sales Representative'` |
| `phone` | `String` | No | Trim; max `20` chars; conditional default `''` (`user` only) | Self-editable contact detail (`DEC-018`) |
| `managerId` | `ObjectId` | No | Conditional default `null` (`user` only); valid only when `role === 'Sales Representative'` | Self-reference `ref: 'User'` (active `Sales Manager`, `0..1:N`) (`DEC-015`) |
| `isActive` | `Boolean` | If `user` | Conditional default `true` (`user` only; `undefined` if `system_settings`) | Active account enforcement (`MP004-R03`) |
| `sessions` | `[SessionSubSchema]` | No | Conditional default `[]` (`user` only); `select: false`; max `20` active entries | Embedded revocable sessions (`UD-03`, `MP006-R01`) |
| `sessions[].sessionId` | `String` | Yes (subdoc) | UUID v4 (`36` chars) | Embedded inside JWT `sessionId` claim |
| `sessions[].issuedAt` | `Date` | Yes (subdoc) | UTC `Date` | Session creation time |
| `sessions[].expiresAt` | `Date` | Yes (subdoc) | `issuedAt + 30 minutes` | Bounded by 30-min JWT expiry |
| `sessions[].userAgent` | `String` | No | Trim; max `200` chars; default `''` | Non-sensitive device metadata |
| `sessions[].lastSeenAt` | `Date` | No | Default `Date.now` | Informational activity timestamp |
| `lastLoginAt` | `Date` | No | Conditional default `null` (`user` only) | Updated on successful login |
| `settingsKey` | `String` | If `system_settings` | Enum: `['global']`; `undefined` on `user` docs | Singleton key for Admin settings |
| `systemSettings.organizationName` | `String` | If `system_settings` | Trim; min `2`, max `100`; conditional default `'MarketPulse'` | Admin setting (`CL-01`) |
| `systemSettings.reminderWindowHours` | `Number` | If `system_settings` | Integer; min `1`, max `168`; conditional default `24` | Admin setting (`CL-01`, `UD-09`) |
| `systemSettings.adminGuardVersion` | `Number` | If `system_settings` | Integer `>= 0`; conditional default `0` | Concurrency-safe TX lock counter for last-Admin mutations (`MP007-R02`) |
| `systemSettings.updatedBy` | `ObjectId` | No | `ref: 'User'` | Last Admin who updated settings |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | Audit timestamps |

- **Indexes**:
  1. `{ email: 1 }` — **Unique partial index** (`partialFilterExpression: { recordType: 'user' }`).
  2. `{ settingsKey: 1 }` — **Unique partial index** (`partialFilterExpression: { recordType: 'system_settings' }`).
  3. `{ recordType: 1, role: 1, isActive: 1 }` — Role & last-Admin active count checks.
  4. `{ recordType: 1, managerId: 1, role: 1, isActive: 1 }` — Fast `GET /api/users/team-reps` & manager team lookup.
  5. `{ 'sessions.sessionId': 1 }` — Sparse index for session validation lookup.
- **Conditional Validation, Singleton Enforcement & Mandatory `recordType: 'user'` Filtering (`MP007-R02`)**:
  - **Conditional Validation (`pre('validate')` + Conditional Defaults)**:
    - If `recordType === 'user'`: require `name`, `email`, `passwordHash`, `role`, `isActive`; reject/clear `settingsKey` and `systemSettings`; enforce `managerId === null` whenever `role !== 'Sales Representative'`.
    - If `recordType === 'system_settings'`: require `settingsKey: 'global'` and `systemSettings.organizationName` + `systemSettings.reminderWindowHours`; omit/forbid all user fields (`name`, `email`, `passwordHash`, `role`, `phone`, `managerId`, `isActive`, `sessions`, `lastLoginAt`) via conditional defaults (`default() { return this.recordType === 'user' ? ... : undefined; }`) and `pre('validate')` rejection if supplied.
  - **Singleton Enforcement**: `settingsKey` allows only `'global'`, paired with the unique partial index `{ settingsKey: 1 }` (`partialFilterExpression: { recordType: 'system_settings' }`), enforcing at most one global settings document at the MongoDB engine level.
  - **Mandatory `recordType: 'user'` Filtering (`MP007-R02`, `DEC-034`, `SAFE-05`)**: Every query, update, and aggregation pipeline in authentication (`auth.service.js`, `auth.middleware.js`), user CRUD (`user.service.js`), team rep/scope lookups (`scope.service.js`), notifications (`notification.service.js`), and analytics (`analytics.service.js`) MUST explicitly pass `recordType: 'user'` (and `$match: { recordType: 'user' }`) to exclude `system_settings` documents. **Safeguard `SAFE-05` (`MP-014`, `MP-017`, `MP-020`)**: generic Mongoose middleware alone is insufficient (aggregations, updates, or populated/direct queries can bypass simple `find` hooks); a Mongoose `pre(/^find|count|aggregate/)` hook is defense-in-depth only alongside explicit service-level `recordType: 'user'` filters (`settings.service.js` and `seed.js` explicitly pass `recordType: 'system_settings'`).
- **Safe Expired-Session Cleanup & Bounded Active Sessions (`MP007-R02`)**:
  - MongoDB TTL indexes delete **entire top-level documents**, NOT embedded array items; placing a TTL index on `Users` would accidentally delete staff user accounts.
  - Instead, on `POST /api/auth/login` and `auth.middleware.js` session checks, expired sessions (`expiresAt <= now`) are pruned atomically via `$pull: { sessions: { expiresAt: { $lte: now } } }`. Login then enforces `MAX_ACTIVE_SESSIONS = 20` atomically via `$push: { sessions: { $each: [newSession], $sort: { issuedAt: 1 }, $slice: -20 } }` (preventing unbounded array growth or race lost-updates across concurrent logins).
- **Concurrency-Safe Last-Active-Admin Protection (`MP007-R02`)**:
  - Checking `countDocuments` outside a lock suffers from snapshot write-skew if two Admins concurrently deactivate/demote two different Admin accounts (leaving 0 active Admins).
  - Admin deactivation, demotion (`role !== 'Admin'`), or deletion MUST execute inside a MongoDB transaction (`session.withTransaction`) that first increments `systemSettings.adminGuardVersion` on the singleton `{ recordType: 'system_settings', settingsKey: 'global' }` document (`findOneAndUpdate(..., { $inc: { 'systemSettings.adminGuardVersion': 1 } }, { session })`). Writing to that single shared document forces WiredTiger to serialize concurrent Admin-mutation transactions before counting remaining active Admins (`countDocuments({ recordType: 'user', role: 'Admin', isActive: true, _id: { $ne: targetId } }).session(session)`), guaranteeing `>= 1` active Admin remains (`409 LAST_ADMIN_LOCKOUT`).
- **Initial Admin Bootstrap & Settings Persistence Options**:
  - `backend/jobs/seed.js` idempotently seeds the initial `Admin` from `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and `SEED_ADMIN_NAME` env vars (`DEC-014`) and upserts the singleton `{ recordType: 'system_settings', settingsKey: 'global' }` document.
  - *Approved 9-Collection Retention (`DEC-034`)*: Keeping the `system_settings` singleton inside `Users` is **approved** to retain the exact nine collections in `PDF §8`, guarded by conditional validation/defaults, `{ settingsKey: 1 }` partial unique indexing, explicit `recordType: 'user'` filtering (`SAFE-05`), and TX + `adminGuardVersion` concurrency guards. *(Historical note: extracting a 10th `SystemSettings` collection was evaluated and not adopted.)*

---

### 3.2 `Companies` Collection (`models/Company.js`)

**Purpose**: Central B2B account registry (`REQ-M2-006`), backend-computed buying intent state (`REQ-M5-*`), assignment ownership (`UD-04`), and soft-archival integrity.

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Referenced by `Contacts`, `Leads`, `Activities`, `CampaignAccounts`, `Tasks` |
| `name` | `String` | Yes | Trim; min `2`, max `150` chars | Company Name |
| `website` | `String` | No | Trim; valid `http(s)` URL if non-empty; max `255`; default `''` | Company Website |
| `industry` | `String` | Yes | Trim; min `2`, max `80` chars | Business industry (e.g., `Jewellery`) |
| `location` | `String` | Yes | Trim; min `2`, max `120` chars | City or country |
| `employeeCount` | `Number` | Yes | Integer; `min: 1` | Approximate employee strength |
| `annualRevenue` | `Decimal128` | Yes | Finite decimal `>= 0`, max `2` decimal places, `<= 1e12` (INR `₹` per `UD-10`, `MP007-R02`) | Estimated annual revenue |
| `size` | `String` | Yes | Enum: `['Small', 'Medium', 'Large']` | Company Size (`REQ-M2-006`) |
| `status` | `String` | Yes | Enum: `['Prospect', 'Customer', 'Inactive']`; default `'Prospect'` | Account Status (`REQ-M2-006`) |
| `intentScore` | `Number` | Yes | Integer; `min: 0`, `max: 100`; default `0` | Backend-only (`M5`); never client-writable |
| `intentLevel` | `String` | Yes | Enum: `['Low Intent', 'Medium Intent', 'High Intent']`; default `'Low Intent'` | Derived from `intentScore` (`0–39`, `40–69`, `70–100`) |
| `intentBreakdown` | `Object` | Yes | Subfields default `0` (`homepageVisits`, `productVisits`, `pricingVisits`, `brochureDownloads`, `contactSubmissions`, `repeatedVisits`, `rawPoints`, `cappedPoints`, `lastCalculatedAt`) | Supports Company Details score breakdown (`REQ-M5-004`) |
| `isDemoCompany` | `Boolean` | Yes | Default `false`; Admin-only / seed-only flag (`MP008-R01`) | Designates explicitly fictional companies eligible for public demo switcher |
| `demoPublicKey` | `String` | If `isDemoCompany` | Lowercase trim slug `^[a-z0-9-]{3,64}$`; `undefined` when `isDemoCompany === false` | Safe public identifier for `demo-website` (`MP008-R01`; never exposes internal `_id`) |
| `assignedTo` | `ObjectId` | No | `ref: 'User'`; default `null` | Current active `Sales Representative` owner (`UD-04`) |
| `createdBy` | `ObjectId` | Yes | `ref: 'User'` | Creator (`Admin` or `Sales Manager`) |
| `isArchived` | `Boolean` | Yes | Default `false` | Soft-archival flag (`UD-04`) |
| `archivedAt` | `Date` | No | Default `null` | UTC archival timestamp |
| `archivedBy` | `ObjectId` | No | `ref: 'User'`; default `null` | Admin who archived the company (`UNC-RBAC-01`) |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | `Created At` (`REQ-M2-006`) |

- **Indexes**:
  1. `{ isArchived: 1, assignedTo: 1, intentScore: -1 }` — Role-scoped listing & intent descending sort.
  2. `{ isArchived: 1, industry: 1, location: 1, size: 1, status: 1 }` — Filter queries & Campaign audience matching.
  3. `{ isArchived: 1, annualRevenue: -1 }` — Revenue sort.
  4. `{ name: 1 }` — Case-insensitive escaped-regex search by name.
  5. `{ demoPublicKey: 1 }` — **Unique partial index** (`partialFilterExpression: { isDemoCompany: true, demoPublicKey: { $type: 'string' } }`) for public demo company lookup (`MP008-R01`).
  6. `{ isDemoCompany: 1, isArchived: 1, name: 1 }` — Public `GET /api/activities/demo-companies` isolation query.
- **Ownership & Lifecycle**:
  - `Admin`: Full read/create/update/assign/archive (`DELETE /api/companies/:id` soft-archives `isArchived: true`, `status: 'Inactive'`).
  - `Sales Manager`: View/create/update/assign own-team and unassigned (`assignedTo: null`) active companies (`UNC-RBAC-01`, `MP006-R02`); cannot archive (`403`).
  - `Sales Representative`: Read-only access to currently assigned non-archived companies (`assignedTo === currentUser._id`).
  - `Marketing Manager`: Read-only targeting summary fields (`GET /api/companies` projection & `/api/campaigns/target-companies`); denied `/api/companies/:id` CRM detail (`403`, `UNC-RBAC-02`).

---

### 3.3 `Contacts` Collection (`models/Contact.js`)

**Purpose**: Stores multiple individual contacts linked to companies (`REQ-M3-001`, `REQ-M3-002`).

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Referenced by `Leads.contactId` |
| `firstName` | `String` | Yes | Trim; min `1`, max `60` chars | Contact first name |
| `lastName` | `String` | Yes | Trim; min `1`, max `60` chars | Contact last name |
| `email` | `String` | Yes | Lowercase, trim, valid email, max `254` chars | Contact email |
| `phone` | `String` | Yes | Trim; min `5`, max `20` chars | Contact number |
| `designation` | `String` | Yes | Trim; min `2`, max `100` chars | Job title (e.g., `CEO`) |
| `companyId` | `ObjectId` | Yes | `ref: 'Company'` | Parent `Company` (`N:1`, required non-archived on create) |
| `createdBy` | `ObjectId` | Yes | `ref: 'User'` | Creator staff user |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | `Created At` |

- **Indexes**:
  1. `{ companyId: 1, email: 1 }` — **Unique compound index** preventing duplicate email per company.
  2. `{ companyId: 1, createdAt: -1 }` — List contacts for a company.
  3. `{ firstName: 1, lastName: 1, email: 1 }` — Search contacts.
- **Ownership & Lifecycle**:
  - `Admin` / `Sales Manager`: Full team/unassigned CRUD; `DELETE /api/contacts/:id` blocked (`409`) if referenced by any `Leads` document.
  - `Sales Representative`: Create/read/update contacts only for currently assigned companies (`company.assignedTo === currentUser._id`); delete denied (`403`, `UNC-RBAC-03`).
  - `Marketing Manager`: Denied (`403` — no contact PII per `UNC-RBAC-02`).

---

### 3.4 `Leads` Collection (`models/Lead.js`)

**Purpose**: Tracks sales opportunities linking a company, a contact from that company, an assigned Sales Rep, 7 pipeline stages, notes, follow-ups, estimated value in INR, and optional campaign/enquiry attribution (`REQ-M3-003`–`010`, `UD-07`, `UD-08`, `CL-03`, `CL-04`).

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Referenced by `Tasks.leadId` |
| `title` | `String` | Yes | Trim; min `3`, max `150` chars | Opportunity name |
| `companyId` | `ObjectId` | Yes | `ref: 'Company'` | Target company (`N:1`) |
| `contactId` | `ObjectId` | Yes | `ref: 'Contact'` | Linked contact (`N:1`; **must satisfy `contact.companyId === lead.companyId`** per `CL-03`) |
| `assignedTo` | `ObjectId` | Yes | `ref: 'User'` | Active `Sales Representative` (`N:1`) |
| `status` | `String` | Yes | Enum: `['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost']`; default `'New'` | 7 official PDF stages (`REQ-M3-006`) |
| `estimatedValue` | `Decimal128` | Yes | Finite decimal `>= 0`, max `2` decimal places, `<= 1e12`; default `0.00` (INR `₹` per `UD-07`, `UD-10`, `MP007-R02`) | Supports `Revenue Pipeline` KPI (`REQ-M3-009`) |
| `campaignId` | `ObjectId` | No | `ref: 'Campaign'`; default `null` | Explicit campaign attribution (`UD-08`) |
| `sourceActivityId` | `ObjectId` | No | `ref: 'Activity'`; `undefined` when not enquiry-converted (or `null` ignored by partial `$type: 'objectId'`) | Links manual enquiry-to-lead conversion (`CL-04`, `MP007-R01`) |
| `notes` | `[LeadNoteSubSchema]` | No | Default `[]` | Embedded chronological sales notes |
| `notes[].text` | `String` | Yes (subdoc) | Trim; min `1`, max `2000` chars | Note body |
| `notes[].createdBy` | `ObjectId` | Yes (subdoc) | `ref: 'User'` | Author |
| `notes[].createdAt` | `Date` | Yes (subdoc) | Default `Date.now` (UTC) | Timestamp |
| `nextFollowUpAt` | `Date` | No | Default `null` | Scheduled follow-up reference |
| `convertedAt` | `Date` | No | Default `null` | Set on transition to `Converted` |
| `closedAt` | `Date` | No | Default `null` | Set on transition to `Converted` or `Lost` |
| `createdBy` | `ObjectId` | Yes | `ref: 'User'` | Creator |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | Audit timestamps |

- **Indexes**:
  1. `{ assignedTo: 1, status: 1, createdAt: -1 }` — Scoped lead list, status breakdown, rep performance.
  2. `{ companyId: 1, status: 1 }` — Company detail leads & open pipeline queries.
  3. `{ campaignId: 1, status: 1 }` — Campaign conversion attribution analytics.
  4. `{ createdAt: -1, status: 1 }` — Monthly lead generation aggregation (`IST` boundaries).
  5. `{ contactId: 1 }` — Referential check before Contact deletion.
  6. `{ sourceActivityId: 1 }` — **Unique partial index** (`partialFilterExpression: { sourceActivityId: { $type: 'objectId' } }`) preventing concurrent or repeat manual conversion of one enquiry into multiple leads (`MP007-R01`; `$type: 'objectId'` ignores `null` and omitted values cleanly in MongoDB).
- **Ownership & Lifecycle**:
  - `Sales Representative`: Read/update assigned leads only; create self-assigned leads only for currently assigned companies; cannot reassign `assignedTo` or delete (`403`, `UNC-RBAC-03`).
  - `Sales Manager`: Read/create/update/reassign leads for own `managerId` team; reassignment enforces dual source + destination team check (`MP006-R02`).
  - `Marketing Manager`: Denied (`403`, `UNC-RBAC-02`).

---

### 3.5 `Activities` Collection (`models/Activity.js`)

**Purpose**: Persists Jewellery ERP demo website interactions (`REQ-M4-004`), UUID idempotency (`UD-06`), recoverable scoring state (`MP005-R01`), and optional explicit campaign attribution (`UD-08`).

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Referenced by `Leads.sourceActivityId` |
| `eventId` | `String` | Yes | UUID v4 (`36` chars), trim | Client-generated per interaction attempt, reused on retries (`UD-06`) |
| `companyId` | `ObjectId` | No | `ref: 'Company'`; default `null` | Nullable when anonymous; resolved server-side from `Companies.demoPublicKey` (`isDemoCompany: true`) via selector or `link-visitor` (`UD-05`, `MP008-R01`) |
| `visitorId` | `String` | Yes | UUID v4 (`36` chars), trim | Server-issued & HMAC-token-bound demo visitor ID (`MP008-R01`) |
| `sessionId` | `String` | Yes | Trim; min `8`, max `100` chars | Session ID rotated after `30`-min inactivity (`UD-05`) |
| `eventType` | `String` | Yes | Enum: `['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Repeated Visit']` | 6 official PDF event types |
| `visitedPage` | `String` | Yes | Trim; min `1`, max `200` chars | Page path (e.g., `/pricing`) |
| `timestamp` | `Date` | Yes | Default `Date.now` (UTC) | Event time |
| `campaignId` | `ObjectId` | No | `ref: 'Campaign'`; default `null` | Validated active campaign attribution (`MP008-R01`: verified against `Campaigns` date window + `CampaignAccounts` membership) |
| `identitySource` | `String` | Yes | Enum: `['unlinked_anonymous', 'simulated_demo_selector', 'demo_association_form']`; default `'unlinked_anonymous'` | Distinguishes unlinked visits from deliberate demo simulation (`MP008-R01`, `REQ-M4-009`) |
| `isSimulatedIdentity` | `Boolean` | Yes | Default `false` | `true` whenever associated via simulated demo company; never labeled verified buyer identity |
| `metadata` | `Object` | No | Allowlisted subfields only (`enquiryName`, `enquiryEmail`, `enquiryPhone`, `enquiryMessage`, `brochureName`, `referrer`, `simulatedCompanyLabel`, `convertedLeadId`, `campaignAttributionVerified`) | Validated/bounded by Zod; no unnecessary PII (`REQ-M4-008`) |
| `processingStatus` | `String` | Yes | Enum: `['unlinked', 'pending_processing', 'completed', 'failed_retryable']`; default `'pending_processing'` | Recoverable scoring/alert state machine (`UD-06`, `MP005-R01`) |
| `scoredPoints` | `Number` | Yes | Integer; `min: 0`, `max: 30`; default `0` | Points contributed once scored |
| `processedAt` | `Date` | No | Default `null` | Set only when scoring + persistent alerts complete (`MP005-R01`) |
| `processingAttempts` | `Number` | Yes | Integer; `min: 0`; default `0` | Retry/recovery counter |
| `lastProcessingError` | `String` | No | Trim; max `500` chars; default `''` | Sanitized internal failure message |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | Audit timestamps |

- **Indexes**:
  1. `{ eventId: 1 }` — **Unique index** for idempotent ingestion and retry recovery.
  2. `{ companyId: 1, timestamp: -1 }` — Chronological activity timeline in Company Details.
  3. `{ visitorId: 1, sessionId: 1, timestamp: -1 }` — Repeated-visit detection and retroactive visitor-to-company linking (`UD-05`).
  4. `{ processingStatus: 1, createdAt: 1 }` — Recovery sweep (`intentRecovery.job.js`) for unfinished events.
  5. `{ campaignId: 1, eventType: 1 }` — Campaign enquiry attribution analytics.
- **Activity & Linking Safeguards (`SAFE-01`, `SAFE-02`, `SAFE-03` — Open for Implementation & Verification)**:
  - **`SAFE-01`** (`MP-033`, `MP-034`): Atomic visitor-to-company binding prevents simultaneous conflicting associations across concurrent `POST /api/activities` and `POST /api/activities/link-visitor` requests.
  - **`SAFE-02`** (`MP-034`, `MP-039`): Preserve an immutable event fingerprint so valid client retries for an `eventId` initially created as `unlinked` are not falsely rejected after `link-visitor` sets `companyId`.
  - **`SAFE-03`** (`MP-037`, `MP-039`): Failed transaction error handlers must guard fallback status updates so they cannot overwrite activities already marked `'completed'` by another worker.

---

### 3.6 `Campaigns` Collection (`models/Campaign.js`)

**Purpose**: Stores marketing campaign definitions, multi-size targeting criteria (`CL-02`), measurable conversion targets (`UD-08`), and lifecycle statuses (`REQ-M6-002`).

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Referenced by `CampaignAccounts.campaignId`, `Leads.campaignId`, `Activities.campaignId` |
| `name` | `String` | Yes | Trim; min `3`, max `150` chars | Campaign Name |
| `description` | `String` | Yes | Trim; min `5`, max `2000` chars | Campaign objective |
| `targetIndustry` | `String` | Yes | Trim; min `2`, max `80` chars | Target Industry (`'All'` or exact industry) |
| `targetLocation` | `String` | Yes | Trim; min `2`, max `120` chars | Target Location (`'All'` or city/country) |
| `targetCompanySizes` | `[String]` | No | Each item enum `['Small', 'Medium', 'Large']`; default `[]` (all sizes) | Supports multiple company sizes (`CL-02`, e.g., `['Medium', 'Large']`) |
| `minIntentScore` | `Number` | Yes | Integer; `min: 0`, `max: 100`; default `0` | Minimum Intent Score threshold |
| `startDate` | `Date` | Yes | UTC `Date` | Campaign start date |
| `endDate` | `Date` | Yes | UTC `Date`; must satisfy `endDate >= startDate` | Campaign end date |
| `status` | `String` | Yes | Enum: `['Draft', 'Active', 'Completed']`; default `'Draft'` | 3 official PDF campaign statuses |
| `targetMetric` | `String` | Yes | Enum: `['converted_leads', 'enquiries']`; default `'converted_leads'` | Measurable campaign target metric (`UD-08`) |
| `targetGoal` | `Number` | Yes | Integer; `min: 1`; default `1` | Measurable conversion/enquiry target count (`UD-08`) |
| `targetReachedAt` | `Date` | No | Default `null` | UTC timestamp when target first achieved |
| `isArchived` | `Boolean` | Yes | Default `false` | Archive support for historical integrity |
| `createdBy` | `ObjectId` | Yes | `ref: 'User'` | Creator (`Marketing Manager` or `Admin`) |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | Audit timestamps |

- **Indexes**:
  1. `{ status: 1, isArchived: 1, startDate: -1 }` — Active campaign KPI & paginated listing.
  2. `{ createdBy: 1, createdAt: -1 }` — Creator lookup.

---

### 3.7 `CampaignAccounts` Collection (`models/CampaignAccount.js`)

**Purpose**: Explicit N:M join collection linking `Campaigns` and `Companies` (`REQ-DB-008`, `UD-08`), persisting a **snapshot audience** at selection time.

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Join record ID |
| `campaignId` | `ObjectId` | Yes | `ref: 'Campaign'` | Parent campaign (`N:1`) |
| `companyId` | `ObjectId` | Yes | `ref: 'Company'` | Selected target company (`N:1`) |
| `addedBy` | `ObjectId` | Yes | `ref: 'User'` | Staff user who added company to snapshot |
| `matchedAt` | `Date` | Yes | Default `Date.now` (UTC) | Snapshot selection timestamp |
| `intentScoreAtSelection` | `Number` | Yes | Integer; `min: 0`, `max: 100` | Historical audit snapshot of company score when targeted |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | Audit timestamps |

- **Indexes**:
  1. `{ campaignId: 1, companyId: 1 }` — **Unique compound index** preventing duplicate company membership in a campaign.
  2. `{ companyId: 1 }` — Reverse lookup of campaigns targeting a company.

---

### 3.8 `Tasks` Collection (`models/Task.js`)

**Purpose**: Follow-up task persistence (`REQ-DB-009`, `REQ-M8-001`–`002`) with **computed `Overdue` status** (`CL-05`) and 24-hour reminder window support (`UD-09`).

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Referenced by `Notifications` (`entityType: 'Task'`) |
| `title` | `String` | Yes | Trim; min `3`, max `150` chars | Task summary |
| `description` | `String` | No | Trim; max `1000` chars; default `''` | Task notes/details |
| `assignedTo` | `ObjectId` | Yes | `ref: 'User'` | Assigned staff user (`N:1`) |
| `companyId` | `ObjectId` | No | `ref: 'Company'`; default `null` | Optional associated company |
| `leadId` | `ObjectId` | No | `ref: 'Lead'`; default `null` | Optional associated lead (at least one of `companyId` or `leadId` required by validator) |
| `dueDate` | `Date` | Yes | UTC `Date` | Task due timestamp |
| `status` | `String` | Yes | Enum: `['Pending', 'In Progress', 'Completed']`; default `'Pending'` | Persisted workflow status; **`Overdue` is derived** when `status !== 'Completed' && dueDate < now` (`CL-05`) |
| `completedAt` | `Date` | No | Default `null` | Set when marked `Completed` |
| `createdBy` | `ObjectId` | Yes | `ref: 'User'` | Creator |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | Audit timestamps |

- **Indexes**:
  1. `{ assignedTo: 1, status: 1, dueDate: 1 }` — Scoped task lists & computed overdue filtering (`status != 'Completed' && dueDate < now`).
  2. `{ status: 1, dueDate: 1 }` — 15-minute reminder sweep & startup catch-up query.
  3. `{ companyId: 1, dueDate: 1 }` — Company-linked tasks.
  4. `{ leadId: 1, dueDate: 1 }` — Lead-linked tasks.

---

### 3.9 `Notifications` Collection (`models/Notification.js`)

**Purpose**: Persistent notification history and database-enforced deduplication (`REQ-DB-010`, `REQ-M8-003`–`007`, `UD-09`, `UNC-RBAC-06`).

| Field | Data Type | Required | Default / Enum / Constraints | Reference / Relationship |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Primary key | Notification ID |
| `recipientId` | `ObjectId` | Yes | `ref: 'User'` | Currently authorized recipient (`N:1`, self-only access) |
| `type` | `String` | Yes | Enum: `['HIGH_INTENT_COMPANY', 'LEAD_ASSIGNED', 'TASK_DUE_SOON', 'LEAD_STATUS_CHANGED', 'CAMPAIGN_TARGET_REACHED']` | 5 official PDF triggers |
| `title` | `String` | Yes | Trim; min `3`, max `150` chars | Short alert heading |
| `message` | `String` | Yes | Trim; min `3`, max `500` chars | Human-readable notification text |
| `entityType` | `String` | Yes | Enum: `['Company', 'Lead', 'Task', 'Campaign']` | Polymorphic target collection type |
| `entityId` | `ObjectId` | Yes | Valid `ObjectId` | Target document ID |
| `dedupeKey` | `String` | Yes | Trim; min `5`, max `200` chars | Stable unique trigger key (includes `recipientId`, trigger, target ID, and cycle/window key) |
| `isRead` | `Boolean` | Yes | Default `false` | Read status |
| `readAt` | `Date` | No | Default `null` | UTC timestamp when marked read |
| `createdAt`, `updatedAt` | `Date` | Auto | Mongoose `timestamps: true` (UTC) | History ordering |

- **Indexes**:
  1. `{ dedupeKey: 1 }` — **Unique index** guaranteeing zero duplicate notifications across retries, crash recovery, and reminder catch-ups.
  2. `{ recipientId: 1, isRead: 1, createdAt: -1 }` — Fast `GET /api/notifications` pagination & unread count.
  3. `{ entityType: 1, entityId: 1 }` — Audit lookup of notifications emitted for a domain entity.

---

## 4. Database Design Approval Gate & External Submission (`UD-14`, `DEC-032`, `DEC-034`, `DEC-036`)

1. **Internal Review & Approval (`REQ-DB-012`)**: This schema and ER diagram artifact (`docs/architecture/database-design.md`) passed independent ChatGPT design review and received explicit internal developer approval (`DEC-032`, `DEC-034`, `DEC-036`) in `Phase 02-G01`, satisfying the internal pre-backend database design gate prior to `MP-013` and `MP-014` (subject to mandatory `VER-02` MongoDB transaction verification in `MP-014` and `SAFE-05` explicit `recordType: 'user'` filtering verification).
2. **External Submission Clarification (`UD-14`, `REQ-DB-001`)**:
   - External/course-portal submission remains **externally unconfirmed**, and **no external submission is claimed to have occurred**.
   - **Distinction (`DEC-031`, `DEC-036`)**: Internal database design approval (`REQ-DB-012`) does **not** establish external submission (`REQ-DB-001`). Whether an external submission channel exists (e.g., college/internship portal upload, email submission, or GitHub repository link), its format, and its timing remain unresolved. Do **not** claim external submission occurred or is unnecessary, and do **not** impose an unconditional external confirmation blocker unless an external submission obligation is established (record separate verified evidence if established).
