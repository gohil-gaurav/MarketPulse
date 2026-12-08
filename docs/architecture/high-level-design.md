# MarketPulse — High-Level System Design (HLD)

**Document ID**: `MP-004-HLD`  
**Task**: `MP-004 — High-Level System Design` (Revised in `MP-004-F01 — High-Level System Design Corrections`)  
**Phase**: Phase 02 — System Design and Architecture  
**Primary Requirements Authority**: `PROJECT DOCUMENTATION.docx.pdf` (27 pages, Sections 1–18, local-only per `DEC-003`)  
**Supporting Governance & Baseline**: `AGENT.md`, `PROJECT.md`, `docs/AUDIT.md`, `docs/progress.md`, `docs/requirements-traceability.md`, `docs/requirements-validation.md`  
**Architecture Decision Reference**: `DEC-012` (Developer-approved `UD-11` topology, technology stack, and hosting candidates; unverified runtime/hosting/package details tracked separately)  
**Status**: Approved (`Phase 02-G01` Completed & Approved; Decisions `DEC-012`–`DEC-036`; Open Implementation Safeguards `SAFE-01`–`SAFE-07` Registered)  

---

## 5.1 System Overview

### Project Purpose

**MarketPulse** (*Build. Analyze. Prioritize. Convert.*) is an educational full-stack B2B sales and marketing intelligence SaaS platform built with the MERN stack (`MongoDB`, `Express.js`, `React.js`, `Node.js`) and inspired by Account-Based Marketing (ABM) and Go-To-Market (GTM) platforms such as Demandbase (`PDF §1.1–§1.2`, `REQ-PLAN-001`).

### Jewellery ERP Business Problem

A fictional B2B software vendor sells Enterprise Resource Planning (ERP) software to **jewellery manufacturers, wholesalers, and retailers** (`PDF §2`, p. 2). Without an intelligence platform, the vendor faces six operational challenges:

1. No centralized database of potential and existing customer companies.
2. No visibility into which target companies are actively interested in its ERP products.
3. No structured way to determine which companies are most likely to purchase.
4. Sales representatives struggle to prioritize outreach across leads.
5. Marketing teams cannot efficiently identify or segment target audiences for campaigns.
6. Managers lack a centralized, live dashboard to monitor sales and marketing performance.

### Proposed Solution

MarketPulse solves these challenges by connecting CRM account, contact, and lead management with real visitor activity tracking on a separate public Jewellery ERP demonstration website, backend-owned rule-based buying intent scoring, targeted campaign management, follow-up task and real-time notification workflows, and role-scoped MongoDB analytics (`PDF §1.1, §2–§3, §17`).

- **Account (`Company`)**: A potential or existing jewellery business customer.
- **Contact (`Contact`)**: An individual working at a target company (multiple contacts per company).
- **Lead (`Lead`)**: A sales opportunity linking a company, contact, assigned sales representative, pipeline stage, notes, follow-ups, and estimated opportunity value.
- **Buying Intent (`Intent Score`)**: A transparent, rule-based `0–100` indicator of observed website engagement calculated solely on the backend, categorized into `Low Intent` (`0–39`), `Medium Intent` (`40–69`), and `High Intent` (`70–100`).

### System Objectives

Per `PDF §3` (p. 2–3), MarketPulse addresses nine mandatory objectives (plus one deferred optional extension):

1. Centralized company and account management (`M2`).
2. Secure authentication and role-based authorization (`M1`).
3. Contact and sales lead pipeline management (`M3`).
4. Public Jewellery ERP website activity capture (`M4`).
5. Automated backend buying intent scoring (`M5`).
6. Marketing campaign targeting and performance tracking (`M6`).
7. Role-scoped, database-driven analytics dashboards (`M7`).
8. Follow-up task management and persistent real-time notifications (`M8`).
9. Responsive, accessible, user-friendly React interface (`REQ-FE-*`, `REQ-USA-*`).
10. *(Optional / Deferred per `DEC-008`)* AI-powered extensions (`REQ-AI-001`–`REQ-AI-005`), strictly excluded from mandatory core execution until `MP-065` is approved and explicit developer authorization is granted.

### Internal and External Users

| Actor | Classification | Trust Level | Primary Capabilities |
|---|---|---|---|
| **Admin** | Internal Staff (`REQ-ROLE-001`) | Authenticated, highest privilege | Full access across companies (including archival), leads, campaigns, analytics; user account CRUD and role assignment; system settings management (`organizationName`, `reminderWindowHours`; `CL-01` / `DEC-026`). |
| **Sales Manager** | Internal Staff (`REQ-ROLE-002`) | Authenticated, team-scoped (`DEC-015`, `UNC-RBAC-01`, `UNC-RBAC-04`) | View unassigned and team-assigned company accounts, manage own `managerId` sales reps, assign/reassign own-team or unassigned companies and leads to own active team reps, monitor lead conversion, view team sales analytics. |
| **Sales Representative** | Internal Staff (`REQ-ROLE-003`) | Authenticated, assignment-scoped (`UNC-RBAC-03`) | View assigned companies and company activities; create/update contacts and self-assigned leads on currently assigned companies (no deletion or reassignment); update assigned leads, record notes, add follow-up tasks; view scoped sales metrics. |
| **Marketing Manager** | Internal Staff (`REQ-ROLE-004`) | Authenticated, marketing-scoped (`UNC-RBAC-02`) | Create/manage campaigns, define target audiences, select target companies, view company targeting summaries and marketing analytics (no private sales notes, contact PII, leads, or tasks). |
| **External ERP Website Visitor** | Public Demo Visitor (`REQ-ROLE-005`) | Unauthenticated external actor | Browse the public Jewellery ERP demonstration website, download the demo brochure, submit contact enquiries, and use simulated company/visitor association. Never holds an internal staff role or accesses private staff APIs. |

### System Boundaries

1. **Private MarketPulse Dashboard (`frontend/`)**: Internal staff web application covering 2 public authentication pages (`Login`, `Register`) and 11 protected pages (`Dashboard`, `Companies`, `Company Details`, `Contacts`, `Leads`, `Campaigns`, `Campaign Details`, `Tasks`, `Notifications`, `User Management`, `Profile`).
2. **Public ERP Demonstration Website (`demo-website/`)**: Separate public React SPA representing the fictional Jewellery ERP vendor (`Homepage`, `Product`, `Pricing`, `About`, `Contact`, and `Brochure Download`). Emits activity events to the shared backend public ingestion API.
3. **Shared Express Backend (`backend/`)**: Single modular monolith application serving REST APIs across three distinct routing pipelines (public auth, public activity/enquiry ingestion, and protected staff APIs), enforcing current authentication/RBAC/ownership/validation, running domain modules `M1–M8`, coordinating provisional reminder processing (`UD-09`), emitting authenticated Socket.IO notifications, and serving as the exclusive accessor to MongoDB Atlas.
4. **MongoDB Atlas**: Managed cloud MongoDB database storing the nine mandatory collections (`Users`, `Companies`, `Contacts`, `Leads`, `Activities`, `Campaigns`, `CampaignAccounts`, `Tasks`, `Notifications`). Neither frontend communicates directly with MongoDB.

### Mandatory vs. Out-of-Scope Functionality & Demandbase Distinction

MarketPulse is explicitly an **educational B2B ABM/GTM implementation**, **not a commercial Demandbase replica** (`PDF §1.2`, p. 2; `REQ-PLAN-001`):

- **Mandatory in Scope**: All eight functional modules (`M1–M8`), four internal roles + external demo visitor separation, 13 dashboard/auth pages + 5-page/brochure ERP demo site, nine MongoDB collections, independent Postman API testing before React integration, automated tests, and production deployment.
- **Out of Scope**:
  - Commercial-grade anonymous IP-to-company deanonymization or third-party data enrichment (`PDF §6 M4`, p. 11: simulated company identities or a demo association form are explicitly permitted and must be labeled honestly per `REQ-M4-009`).
  - Real email SMTP delivery or paid advertising platform integrations (`PDF §6 M6`, p. 14: campaign engagement may be simulated or recorded via the demo website).
  - Multi-tenant organization isolation (**project scope assumption**: `PDF §2` frames a single-business Jewellery ERP vendor and omits any multi-tenant requirement; this single-business scope assumption is distinct from the explicit technology/topology approvals in `DEC-012`, and multi-tenancy or scope expansion must not be silently introduced without explicit developer approval).
  - Microservices, distributed message brokers (Kafka/RabbitMQ), Redis caches/queues, or billing/ERP transaction execution.
  - Rule-based intent scoring is deterministic arithmetic (`+5/+10/+20/+15/+30/+10`, capped at `100`) and must never be represented as trained Machine Learning (`AGENT.md §8`).
- **Optional AI Deferral (`DEC-008`)**: `REQ-AI-001`–`REQ-AI-005` remain deferred until all mandatory modules are verified, `MP-065` (`Final Submission Audit`) is **Approved**, and explicit developer authorization is granted. If any optional AI feature is later implemented, `REQ-AI-006` (`MP-AI-006`) imposes mandatory security, privacy, validation, database-grounding, output-labeling, and integration-testing controls.

---

## 5.2 System Context Diagram

The system context diagram illustrates external and internal actors, the two separate React applications, the shared Express backend, MongoDB Atlas, and the trust boundaries separating public internet traffic, internal staff UI, backend enforcement, and database persistence. No unapproved external services (such as Redis, email providers, or LLM APIs) are included.

```mermaid
flowchart TB
    subgraph PublicZone["Public Internet Zone (Untrusted)"]
        Visitor["External ERP Website Visitor (Unauthenticated)"]
        DemoApp["ERP Demonstration Website (Public React SPA)"]
        Visitor -->|"Browses pages, downloads brochure, submits enquiry"| DemoApp
    end

    subgraph StaffZone["Internal Staff Browser Zone (Untrusted Client Boundary)"]
        Admin["Admin"]
        SalesMgr["Sales Manager"]
        SalesRep["Sales Representative"]
        MktMgr["Marketing Manager"]
        DashboardApp["MarketPulse Dashboard (Private React SPA)"]
        Admin -->|"Manages users, settings, all records"| DashboardApp
        SalesMgr -->|"Assigns accounts and leads, monitors sales"| DashboardApp
        SalesRep -->|"Manages assigned leads, tasks, activities"| DashboardApp
        MktMgr -->|"Creates campaigns, targets accounts, views metrics"| DashboardApp
    end

    subgraph BackendZone["Application Server Trust Boundary (Render)"]
        Backend["Shared Express Backend (Modular Monolith REST + Socket.IO)"]
    end

    subgraph DataZone["Data Persistence Trust Boundary (MongoDB Atlas)"]
        MongoDB[("MongoDB Atlas (9 Mandatory Collections)")]
    end

    DemoApp -->|"HTTPS REST: Public activity/enquiry ingestion only (Rate-limited, Zod-validated; no staff JWT/RBAC)"| Backend
    DashboardApp -->|"HTTPS REST: Public Auth (/login, /register) + Protected Staff APIs (Current AuthN, Role & Ownership AuthZ)"| Backend
    Backend -->|"WSS Socket.IO: Current-access-enforced user-room real-time notifications"| DashboardApp
    Backend -->|"MongoDB Wire Protocol over TLS (Mongoose ODM)"| MongoDB
```

### Trust Boundary Summary

1. **Public Visitor & Ingestion Boundary**: Visitors interact only with the ERP Demonstration Website. Public tracking requests cross into the backend through the dedicated public ingestion pipeline (`POST /api/activities`) with rate limiting, payload size bounds, and Zod validation—without passing through mandatory staff JWT authentication or staff RBAC—and with zero access to staff routes, user data, or MongoDB.
2. **Public Auth vs. Protected Staff Client Boundary**: Neither React SPA is a trusted security boundary. Role-aware UI routing in the MarketPulse Dashboard improves usability, while public auth endpoints (`/api/auth/login`, `/api/auth/register` subject to `UD-01`) use rate limiting and validation without requiring a staff JWT, and every protected private HTTP request and Socket.IO connection enforces **current** authentication, account status, role, and ownership authorization on the Express backend (`MP004-R01`, `MP004-R03`).
3. **Backend-to-Database Boundary**: Only the Express backend holds MongoDB connection credentials (`MONGODB_URI` in server environment variables) and communicates with MongoDB Atlas over TLS via Mongoose.

---

## 5.3 High-Level Architecture Diagram

MarketPulse follows a **three-tier architecture** (**Presentation Tier**, **Application Tier**, **Data Tier**) implemented as a **modular monolith** (`DEC-012`), with **three distinct API routing pipelines** inside the Express backend (`MP004-R01`).

```mermaid
flowchart TB
    subgraph Presentation["Tier 1: Presentation Layer (Separate React Vite SPAs on Vercel)"]
        FE["Private MarketPulse Dashboard (React, Vite, Tailwind, React Router, Axios, Recharts, Lucide)"]
        DEMO["Public ERP Demonstration Website (React, Vite, Tailwind, React Router, Axios, Lucide)"]
    end

    subgraph Application["Tier 2: Application Layer (Shared Express Modular Monolith on Render)"]
        subgraph CrossCutting["Common Security, Routing Pipelines & Realtime Boundary"]
            API["Express REST Entry Router (/api/*)"]
            SEC["Common Security Middleware (Helmet, CORS Allowlist, express-rate-limit)"]
            VAL_AUTH["Pipeline 1 — Public Auth Validation (Zod; No Staff JWT Required)"]
            VAL_ACT["Pipeline 2 — Public Ingestion Validation (Zod, Size/Event Bounds; No Staff JWT or RBAC)"]
            AUTH["Pipeline 3A — Protected Staff AuthN & Current AuthZ (JWT + Current Account/Role/Ownership)"]
            VAL_PRIV["Pipeline 3B — Protected Request Validation (Zod, ObjectId & Field Allowlists)"]
            ERR["Centralized Error Handler (Safe Error Response; JSON Envelope Provisional per REQ-API-003)"]
            SIO["Socket.IO Server (Current-Access-Enforced Handshake, Session Validity & User Rooms)"]
            JOB["Provisional Reminder Processor (Startup / Periodic / Request Sweep — UD-09)"]
        end

        subgraph Modules["Eight Mandatory Business Modules (Controllers & Domain Services)"]
            M1["M1: Auth & User Management"]
            M2["M2: Company & Account Management"]
            M3["M3: Contact & Lead Management"]
            M4["M4: Activity Tracking Ingestion"]
            M5["M5: Buying Intent Scoring Engine"]
            M6["M6: Marketing Campaign Management"]
            M7["M7: Analytics & Aggregation Engine"]
            M8["M8: Task & Notification Service"]
        end
    end

    subgraph Data["Tier 3: Data Layer (Mongoose ODM + MongoDB Atlas)"]
        ODM["Mongoose ODM Layer (Schemas, Validation, Timestamps, Indexes — Finalized in MP-007)"]
        subgraph Collections["MongoDB Atlas (9 Mandatory Collections)"]
            C1[("Users")]
            C2[("Companies")]
            C3[("Contacts")]
            C4[("Leads")]
            C5[("Activities")]
            C6[("Campaigns")]
            C7[("CampaignAccounts")]
            C8[("Tasks")]
            C9[("Notifications")]
        end
    end

    FE -->|"HTTPS REST (Public Auth + Protected Staff APIs)"| API
    DEMO -->|"HTTPS REST (Public Activity & Enquiry Ingestion Only)"| API
    SIO -->|"WSS (Current-Access-Enforced User Rooms)"| FE

    API --> SEC
    SEC -->|"1. Public Auth (/api/auth/login, /register)"| VAL_AUTH --> M1
    SEC -->|"2. Public Activity/Enquiry (POST /api/activities)"| VAL_ACT --> M4
    SEC -->|"3. Protected Staff Endpoints (/api/*)"| AUTH --> VAL_PRIV --> Modules

    VAL_AUTH -->|"Validation / Auth Error"| ERR
    VAL_ACT -->|"Validation / Rate Error"| ERR
    AUTH -->|"401 / 403 Error"| ERR
    VAL_PRIV -->|"Validation Error"| ERR
    Modules -->|"Domain / Persistence Error"| ERR

    M4 -->|"Eligible Non-Duplicate / Recoverable Event"| M5
    M5 -->|"High-Intent Threshold Crossed >= 70"| M8
    M3 -->|"Lead Assigned / Status Changed"| M8
    M6 -->|"Campaign Target Reached"| M8
    JOB -->|"Provisional Due-Date Sweep (UD-09)"| M8
    M8 -->|"Persist First, Then Attempt Emit"| SIO

    Modules --> ODM
    ODM --> Collections
```

### Three Distinct API Routing Pipelines (`MP004-R01`)

All HTTP traffic enters through common Express security middleware (`Helmet` headers, explicit `CORS` origin allowlists, body-size guards, and `express-rate-limit` protections) and exits through centralized error handling (suppressing stack traces and internal secrets in production; specific JSON error envelope schema `{ success: false, error }` remains **provisional** under `REQ-API-003` / `MP-008`), while branching cleanly into three non-overlapping pipelines:

1. **Pipeline 1 — Public Authentication Endpoints (`/api/auth/login`, `/api/auth/register` subject to `UD-01`)**:
   - Passes through common security middleware and auth-specific rate limiting, then `Zod` request validation, and routes directly to `M1` authentication controllers/services without requiring an existing staff JWT.
   - Public registration must never permit self-assignment of privileged roles (`REQ-RBAC-004`).
2. **Pipeline 2 — Public Activity & Enquiry Ingestion Endpoints (`POST /api/activities` from `demo-website/`)**:
   - Passes through common security middleware, public tracking rate limiting, and dedicated `Zod` payload/event-type/size validation, then routes directly to `M4` activity ingestion (and downstream `M5` scoring / `M8` high-intent notification hooks after `MP-037` integration).
   - **Must not pass through mandatory staff JWT authentication or staff RBAC.** Ignores any client-supplied intent scores or weights (`REQ-M5-006`) and cannot read CRM records.
3. **Pipeline 3 — Protected Internal Staff Endpoints (`GET/POST/PUT/DELETE` across `/api/users`, `/api/companies`, `/api/contacts`, `/api/leads`, `GET /api/activities`, `/api/campaigns`, `/api/tasks`, `/api/notifications`, `/api/analytics/*`, profile, and logout)**:
   - Passes through common security middleware, **authentication, current role authorization, and resource ownership/team-scope verification** (`AUTH`, enforcing current account state per §5.6), and **request validation** (`Zod` body/query/params schemas, `ObjectId` format checks, and allowlisted filter/sort/mutation fields) **before** executing any authorized module business logic (`M1–M8`).

### Architectural Boundary Rules

- **No Direct DB Access**: Neither `frontend/` nor `demo-website/` communicates with MongoDB Atlas.
- **Public vs. Private Isolation**: `demo-website/` calls only Pipeline 2 public activity/enquiry ingestion endpoints and never receives staff JWTs, calls Pipeline 3 staff APIs, or connects to Socket.IO.
- **UI Is Not an Authorization Boundary**: Hiding navigation links or buttons in React never replaces server-side authentication, current role checks, and ownership/team scoping.

---

## 5.4 Component Responsibilities

Detailed internal file/folder layouts belong to `MP-005`, detailed role matrices to `MP-006`, detailed Mongoose schemas/ERDs to `MP-007`, detailed REST endpoint contracts to `MP-008`, and detailed formulas/state rules to `MP-009`. This section establishes high-level component boundaries, ownership, and traceability.

### Ownership Matrix Across Architectural Concerns

| Concern | Primary Owner | Secondary / Supporting Role |
|---|---|---|
| **Business Logic** | Express Backend Domain Services (`M1–M8`) | Never placed in React UI components or raw Express route definitions (`REQ-BE-003`). |
| **Data Validation** | Express Backend (`Zod` request validation + Mongoose schema validation) | Frontend validates form UX before submission (`REQ-FE-003`) without replacing server validation (`REQ-SEC-003`). |
| **Data Persistence** | Database Access Layer (Mongoose ODM + MongoDB Atlas) | Backend services coordinate writes/queries; no direct client persistence. |
| **Authentication** | Authentication Component (`bcrypt`, `JWT`, Auth Middleware) | Frontend manages client auth state/redirects (`UD-03` transport pending). |
| **Authorization** | Authorization Component (Backend RBAC + Ownership/Team Scope Middleware) | Frontend hides unauthorized navigation (`REQ-UI-014`, `REQ-RBAC-002`). |
| **Analytics & Scoring** | Backend Modules (`M5` Intent Scoring, `M7` MongoDB Aggregations) | Recharts visualizes backend-computed payloads only (`REQ-M5-006`, `REQ-M7-003`). |

### Component Breakdown (13 Core Components)

| # | Component | Responsibilities & Boundaries | Relevant `REQ-*` IDs | Roadmap Tasks |
|---|---|---|---|---|
| 1 | **MarketPulse Frontend (`frontend/`)** | Private staff SPA (2 public auth pages + 11 protected pages); role-aware navigation; paginated/debounced tables; forms with validation; loading/empty/error/success states; Recharts visualizations; Axios API integration; Socket.IO client listener. Holds zero secrets and performs zero authoritative scoring or access enforcement. | `REQ-UI-001`–`015`, `REQ-FE-001`–`006`, `REQ-USA-001`–`005`, `REQ-PERF-001`, `REQ-PERF-004`, `REQ-TEST-003`, `REQ-SEC-007` | `MP-005`, `MP-010`, `MP-011`, `MP-015`, `MP-016`, `MP-019`–`MP-052`, `MP-057`, `MP-060`–`MP-062` |
| 2 | **ERP Demonstration Website (`demo-website/`)** | Public fictional Jewellery ERP site (`Home`, `Product`, `Pricing`, `About`, `Contact`, functional `Brochure` download); simulated company identity / demo association form (`REQ-M4-006`); *provisional* client session/event ID generation for tracking retries vs visits (`UD-05`/`UD-06` pending); emits public `POST /api/activities` only. Completely isolated from staff UI, private APIs, and staff Socket.IO rooms. | `REQ-M4-001`–`003`, `REQ-M4-006`, `REQ-M4-008`, `REQ-M4-009`, `REQ-ROLE-005`, `REQ-UI-014`, `REQ-UI-015` | `MP-005`, `MP-010`, `MP-012`, `MP-032`, `MP-033`, `MP-035`, `MP-060`–`MP-062` |
| 3 | **Express Backend (`backend/`)** | Modular monolith HTTP server (`app.js` separated from `server.js` per `REQ-BE-004`); mounts Helmet, explicit CORS allowlist, `express-rate-limit`, JSON body limits, three-pipeline routing (public auth, public activity ingestion, protected staff endpoints), Zod validation, `/api/*` module routers, centralized error handling (`REQ-API-004`; provisional JSON envelope per `REQ-API-003`), health check, Socket.IO server attachment, and *provisional* in-process reminder processor (`UD-09` pending). | `REQ-BE-001`–`004`, `REQ-API-001`–`005`, `REQ-SEC-003`–`006`, `REQ-REL-001`–`004` | `MP-005`, `MP-008`, `MP-013`, `MP-054`–`MP-062` |
| 4 | **Authentication & Authorization Component (`M1`)** | User registration, login, logout (`UD-03` pending), `bcrypt` password hashing, JWT issuance/verification, RBAC role enforcement across the 4 internal roles, ownership/team scope checks (`UD-02` pending), active-account/current-permission lifecycle enforcement (§5.6), profile updates (`CL-07`), password changes, Admin user CRUD (`CL-06`), and Admin system settings (`CL-01`). Blocks self-assignment of privileged roles on public registration. | `REQ-M1-001`–`012`, `REQ-ROLE-001`–`004`, `REQ-RBAC-001`–`004`, `REQ-SEC-001`, `REQ-SEC-002`, `REQ-SEC-004` | `MP-006`, `MP-008`, `MP-017`–`MP-022`, `MP-055` |
| 5 | **Company Management Module (`M2`)** | CRUD and archive/delete (`UD-04` pending) for `Companies`; server-side search by name, filters (`industry`, `location`, `size`, `status`), allowlisted sorting (`intentScore`, `annualRevenue`), server-side pagination, rep assignment (`UD-04` pending), and aggregated company detail view (info + timeline + intent breakdown). | `REQ-M2-001`–`011`, `REQ-DB-003`, `REQ-PERF-002` | `MP-006`–`MP-009`, `MP-023`–`MP-026`, `MP-038`, `MP-056` |
| 6 | **Contact & Lead Management Module (`M3`)** | Multiple contacts per company CRUD/search (`Contacts`); sales opportunity (`Leads`) CRUD, company/contact linking (`CL-03` consistency pending), rep assignment, 7-stage status progression (*provisional* transition sequences & `estimatedValue` rules pending `UD-07`), notes, follow-ups, conversion tracking, and optional enquiry-to-lead flow (`CL-04` pending). Triggers lead assignment and status-change notifications. | `REQ-M3-001`–`010`, `REQ-DB-004`, `REQ-DB-005` | `MP-007`–`MP-009`, `MP-027`–`MP-031`, `MP-034`, `MP-054` |
| 7 | **Activity Tracking Module (`M4`)** | Public activity ingestion (`POST /api/activities` via Pipeline 2 without staff JWT/RBAC) with dedicated payload/enum/size validation and rate limiting (`REQ-M4-007`), *provisional* visitor/session/company association (`UD-05` pending), *provisional* idempotency/recovery state (`UD-06` pending), persistence in `Activities`, and chronological timeline retrieval (`GET /api/activities` via Pipeline 3) for authorized staff. Hands eligible non-duplicate or recoverable company-linked events to `M5`. | `REQ-M4-003`–`007`, `REQ-DB-006`, `REQ-REL-005` | `MP-007`–`MP-009`, `MP-033`–`MP-036` |
| 8 | **Intent Scoring Module (`M5`)** | Backend-only deterministic intent scoring (`Home +5`, `Product +10`, `Pricing +20`, `Brochure +15`, `Contact +30`, `Repeated Visit +10`), capped at `100`, classified into `Low (0–39)`, `Medium (40–69)`, `High (70–100)`. Rejects client-supplied scores, enforces exact-once eligible contribution without suppressing unfinished recovery (`UD-06`), updates `Companies`, provides per-rule score breakdown, and notifies `M8` when crossing into High Intent. *(Integrated with `M4` at `MP-037` and verified at `MP-039`.)* | `REQ-M5-001`–`008`, `REQ-REL-005` | `MP-009`, `MP-037`–`MP-039` |
| 9 | **Campaign Management Module (`M6`)** | Campaign CRUD (`Draft`, `Active`, `Completed`), target criteria querying (`industry`, `location`, `minIntentScore`, plus *provisional* `targetCompanySizes` pending `CL-02`), company association via `CampaignAccounts` (*provisional* snapshot vs dynamic membership pending `UD-08`), and campaign analytics (5 metrics; *provisional* attribution & denominator pending `UD-08`). Notifies `M8` on target achievement (*provisional* trigger rule pending `UD-08`). | `REQ-M6-001`–`007`, `REQ-DB-007`, `REQ-DB-008` | `MP-007`–`MP-009`, `MP-040`–`MP-043` |
| 10 | **Analytics Module (`M7`)** | Computes live, role-scoped dashboard KPIs (8 metrics) and chart datasets (6 required charts) using MongoDB aggregation pipelines (`GET /api/analytics/dashboard` + supporting endpoints). Enforces current role/team/rep scoping (`UD-02`) and consistent currency/timezone/zero-denominator rules (`UD-10` pending). | `REQ-M7-001`–`006`, `REQ-PERF-003` | `MP-008`, `MP-009`, `MP-044`–`MP-048`, `MP-056` |
| 11 | **Task Management Module (`M8` — Tasks)** | Follow-up task CRUD, user assignment, company/lead association, due dates, 4 task statuses (`Pending`, `In Progress`, `Completed`, `Overdue` — computed vs stored handling pending `CL-05`), and pending/overdue list queries. Coordinates with *provisional* reminder sweep (`UD-09` pending). | `REQ-M8-001`, `REQ-M8-002`, `REQ-DB-009` | `MP-007`–`MP-009`, `MP-049`, `MP-050`, `MP-053` |
| 12 | **Notification & Socket.IO Component (`M8` — Notifications)** | Generates deduplicated notifications (*provisional* `dedupeKey` pending `UD-09`) for all 5 mandatory triggers (`high-intent company`, `new lead assigned`, `task approaching due date`, `lead status change`, `campaign reaches target`), persists records in `Notifications` **before** Socket.IO emission (`REQ-M8-007`), manages read-state APIs (`GET /api/notifications`), enforces current user/credential/permission validity on Socket.IO handshakes and active delivery (§5.6), and delivers events strictly to authorized user rooms (`REQ-M8-006`). | `REQ-M8-003`–`008`, `REQ-DB-010` | `MP-007`–`MP-009`, `MP-051`–`MP-053` |
| 13 | **Database Access Layer (Mongoose / MongoDB Atlas)** | Manages Mongoose connection lifecycle, schema validation, ObjectId references, automatic timestamps, and query-driven indexes (*provisional* proposed unique constraints on deduplication fields such as `eventId` and `dedupeKey`, plus final schema/index designs, remain pending `UD-06`, `UD-09`, and `MP-007`). Accessible exclusively by backend services. | `REQ-DB-001`–`012`, `REQ-PERF-003`, `REQ-REL-003` | `MP-007`, `MP-014`, `MP-056`, `VER-02` |

---

## 5.5 High-Level Application Workflows

All unresolved rules (`UD-01`–`UD-10`, `CL-01`–`CL-07`) remain **provisional / pending** and are explicitly labeled as such below.

### Workflow A — User Registration, Authentication, and Protected Application Access

```mermaid
sequenceDiagram
    actor User as Staff User
    participant FE as MarketPulse Dashboard
    participant Auth as Express Auth & RBAC
    participant DB as MongoDB Atlas (Users)

    Note over User,DB: Provisional onboarding policy (UD-01) and token transport/logout/revocation (UD-03) finalized in MP-006/MP-008
    User->>FE: Submit Register or Login form
    FE->>Auth: POST /api/auth/register or /api/auth/login (Public Auth Pipeline — No Staff JWT)
    Auth->>Auth: Validate payload (Zod); reject/ignore privileged role self-assignment
    Auth->>DB: Query user by normalized email / create user with bcrypt hash
    DB-->>Auth: Active user record (password hash excluded from response)
    Auth->>Auth: Verify bcrypt password & active account status; issue credential per UD-03
    Auth-->>FE: Auth response per UD-03 + user profile/role
    User->>FE: Navigate to protected route (e.g., /companies)
    FE->>FE: Route guard checks client auth state for UX only
    FE->>Auth: Request private API (Protected Staff Pipeline)
    Auth->>DB: Verify credential validity (not expired/revoked) + current account status, role & scope (UD-02, UD-03)
    Auth-->>FE: 200 Authorized data or 401/403 if disabled, deleted, revoked, or role/assignment changed
```

- **Responsibilities & Outcome**: `M1` hashes passwords with `bcrypt`, blocks privileged role escalation on registration, verifies credentials, and enforces current backend authentication, account status (rejecting disabled/deleted users), current role authorization, and current resource scope on every private route rather than treating an originally issued JWT role claim as permanent authorization (`MP004-R03`).
- **Provisional / Pending Steps**: Public registration eligibility vs Admin-only creation and initial Admin bootstrap (`UD-01`), exact permission matrix and account lookup/caching details (`UD-02`), JWT transport/storage/expiry/revocation semantics (`UD-03`), Admin system settings placement (`CL-01`), full `/api/users` endpoints (`CL-06`), and editable profile fields (`CL-07`).

### Workflow B — Company Creation, Assignment, and Account Management

```mermaid
sequenceDiagram
    actor Staff as Admin / Sales Manager / Rep
    participant FE as MarketPulse Dashboard
    participant API as Auth & Company Module (M2)
    participant DB as MongoDB Atlas (Companies)

    Staff->>FE: Create, filter, sort, paginate, or assign company
    FE->>API: POST/GET/PUT/DELETE /api/companies (Protected Staff Pipeline)
    API->>API: Verify current account, RBAC & company assignment/team scope (UD-02, UD-04 pending)
    API->>API: Validate fields, enums, ObjectIds, and allowlisted query/sort params
    API->>DB: Persist/query Companies (search, filter, sort, skip/limit)
    DB-->>API: Paginated company list or single company + timeline + intent breakdown
    API-->>FE: Structured JSON response (Provisional envelope per REQ-API-003 / MP-008)
```

- **Responsibilities & Outcome**: Backend persists companies with all 10 required fields (`REQ-M2-006`), executes server-side search/filter/sort/pagination (`REQ-M2-007`–`009`), and enforces current role-scoped and assignment-scoped visibility (`Sales Representative` sees currently assigned companies; reassignments take effect immediately per `MP004-R03`).
- **Provisional / Pending Steps**: Exact company assignment/ownership field (`assignedTo`, provisional), Sales Manager team boundaries (`UD-02`), delete-versus-archive behavior when linked contacts, leads, or activities exist (`UD-04`), and final JSON response envelope (`REQ-API-003`, `MP-008`).

### Workflow C — Contact Creation, Lead Assignment, and Lead Conversion

```mermaid
sequenceDiagram
    actor Sales as Sales Manager / Sales Rep
    participant FE as Leads & Contacts UI
    participant CRM as Contact & Lead Module (M3)
    participant Notif as Notification & Socket.IO (M8)
    participant DB as MongoDB Atlas

    Sales->>FE: Create contact under company & create/assign/update lead
    FE->>CRM: POST /api/contacts, POST /api/leads, PUT /api/leads/:id (Protected Staff Pipeline)
    CRM->>CRM: Verify current account, RBAC & current lead/team assignment (UD-02 pending)
    CRM->>DB: Verify Company & Contact exist (CL-03 contact-company match pending)
    CRM->>DB: Save Lead (7 PDF stages; provisional transition rules & estimatedValue UD-07 pending)
    alt Lead newly assigned OR Lead status changed
        CRM->>Notif: Trigger Notification #2 (assigned) or #4 (status change)
        Notif->>DB: Persist Notification record first (REQ-M8-007)
        Notif-->>FE: Emit Socket.IO event if recipient session currently authorized
    end
    CRM-->>FE: Updated contact/lead & pipeline state
```

- **Responsibilities & Outcome**: Supports multiple contacts per company, links leads to companies/contacts/reps, tracks notes and follow-ups, supports lead progression across the 7 PDF-required stages (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`), enforces current lead/team assignment on every read and mutation (`MP004-R03`), and triggers persistent real-time notifications on assignment and status changes.
- **Provisional / Pending Steps**: Strict `contact.companyId === lead.companyId` check (`CL-03`), detailed allowed stage transition sequences and required `estimatedValue` semantics (`UD-07` — note: only the 7 stage names are PDF-mandated; linear or cross-stage transition sequences are provisional), and Sales Manager team boundaries (`UD-02`).

### Workflow D — ERP Website Interaction and Activity Recording

```mermaid
sequenceDiagram
    actor Visitor as External Visitor
    participant Demo as ERP Demo Website
    participant Track as Activity Tracking Module (M4)
    participant DB as MongoDB Atlas (Activities)

    Note over Demo,DB: Provisional identity linking & repeated-visit rules (UD-05), provisional eventId (UD-06), and optional enquiry-to-lead (CL-04) pending MP-007/MP-009
    Visitor->>Demo: Browse Home/Product/Pricing/About, download Brochure, or submit Contact form
    Demo->>Demo: Associate simulated company or demo visitor/session ID + provisional eventId
    Demo->>Track: POST /api/activities (Public Ingestion Pipeline — Rate-Limited, Zod-Validated, No Staff JWT/RBAC)
    Track->>Track: Validate event type, page, payload size, and identity metadata; ignore client scores
    Track->>DB: Store Activity record (provisional deduplication/processing state per UD-06)
    opt Contact Form Submission (CL-04 pending)
        Track->>DB: Optionally create Lead or surface enquiry for manual conversion
    end
    Track-->>Demo: Honest acknowledgment per UD-06 / MP-008 (never falsely claim complete if pending)
```

- **Responsibilities & Outcome**: Captures genuine user interactions on the Jewellery ERP demo site (`Homepage Visit`, `Product Page Visit`, `Pricing Page Visit`, `Brochure Download`, `Contact Form Submission`, `Repeated Visit`) via the public ingestion pipeline without requiring staff JWT/RBAC, and persists them in `Activities` so authorized staff can view them on Company Details timelines (`MP-034`–`MP-036`).
- **Provisional / Pending Steps**: Anonymous visitor-to-company retroactive linking and exact `Repeated Visit` session threshold (`UD-05`), provisional `eventId` strategy and HTTP retry/ack status codes (`UD-06`, `MP-008`), and automatic vs. manual enquiry-to-lead creation (`CL-04`).

### Workflow E — Activity Ingestion, Duplicate Retry Recovery, Intent Score Calculation, and Company Prioritization

Addresses partial-failure recovery (`MP004-R02`): if activity persistence succeeds and the backend crashes before intent scoring or high-intent notification completes, a client retry (or backend recovery sweep) **must detect and recover missing side effects** rather than letting duplicate detection return a false success.

```mermaid
flowchart TD
    A["Public POST /api/activities (Pipeline 2: No Staff JWT or RBAC)"] --> B["Rate Limit + Zod Validation (Reject unknown events & client scores)"]
    B --> C{"Existing Activity Found? (Provisional Dedupe Key — UD-06)"}

    C -- "New Valid Event" --> D["Persist Activity (Provisional State or Atomic TX — UD-06)"]
    D --> E{"Linked to Company? (UD-05 Pending)"}
    E -- "Unlinked Visitor" --> F["Persist Unlinked Activity; Await Visitor-to-Company Link (UD-05)"]
    F --> K_UNLINK["Return Honest Ack: Recorded Unlinked (Score Unchanged)"]

    E -- "Company Linked" --> G["M5 Intent Engine (MP-037 Integration): +5/+10/+20/+15/+30/+10, Cap 100"]
    G --> H["Atomic / Recoverable Company Score & Band Update + Mark Activity Complete (UD-06)"]
    H --> I{"Crossed into High Intent >= 70 & Alert Not Yet Created?"}
    I -- "Yes" --> J["M8 Persist High-Intent Notification #1 First (REQ-M8-007), Then Attempt Socket.IO Emit"]
    I -- "No" --> K_OK["Return Honest Ack (Only After Required Processing Completes, or Accepted-Pending if Async per UD-06)"]
    J --> J_REC["If Socket.IO Delivery Fails or User Offline, Recover via GET /api/notifications"]
    J_REC --> K_OK

    C -- "Duplicate Retry Found" --> R{"Required Score & Alert Side Effects Complete?"}
    R -- "Already Completed & Consistent" --> D_DONE["Return Idempotent Ack (No Score Change, No Duplicate Alert)"]
    R -- "Unfinished / Crash Partial Failure Detected" --> REC["Recover Missing Score & Notification Side Effects (Candidate Mechanisms — UD-06)"]
    REC --> G

    SWEEP["Startup / Periodic Recovery Sweep (Candidate Approach for Unretried Crashes — UD-06)"] -.->|"Detects incomplete persisted Activities"| REC
    H -.->|"Concurrent writes serialized / recomputed safely"| L["Company List Sorted by Intent Score Prioritizes High-Intent Accounts"]
    K_OK --> L
    D_DONE --> L
```

- **Required Architectural Invariants (`MP004-R02`, `MP005-R01`, `UD-06`)**:
  1. An accepted activity must eventually contribute to its required company intent score **exactly once** when eligible.
  2. A duplicate retry must **not** increase the company score twice.
  3. Duplicate detection must **not** suppress unfinished or recoverable processing (e.g., when activity persistence succeeded before a backend crash prevented scoring or high-intent notification persistence).
  4. Concurrent event processing for the same company must **not** corrupt company scores (no lost updates or double increments).
  5. Partial failures between activity persistence, company scoring, and high-intent notification persistence must be **detectable and recoverable** (on client retry and/or backend recovery).
  6. **Completion Gate & Persist-Before-Emit (`MP005-R01`)**: Activity processing is marked complete **only** when all required scoring and persistent notification side effects (when crossing into `>= 70`) are safely accounted for in MongoDB. Failed Socket.IO delivery or offline recipients must **never** invalidate successful notification persistence or revert activity completion; clients recover persisted alerts via `GET /api/notifications`.
  7. High-intent notification generation must remain **consistent with the resulting company state** (emitted once when crossing into `>= 70` High Intent, without duplicate alerts on retries or recovery, and routed only to currently authorized recipients per `UNC-RBAC-06`).
  8. Public API acknowledgment semantics (`POST /api/activities`) must **not** falsely claim processing is complete if scoring or required notification persistence side effects failed or remain unfinished (`UD-06` / `MP-008`).
- **Approved Consistency Strategy (`UD-06` — Subject to `VER-02` Atlas Runtime Check in `MP-014`, `MP009-R02`)**:
  - Uses unique event UUID (`Activities.eventId`), explicit recoverable processing states (`pending_processing` → `completed` | `unlinked` | `failed_retryable`), **MongoDB multi-document transactions** (verified via `VER-02` in `MP-014`; **no silent unverified optimistic fallback** — if transaction capability is unavailable, block affected transactional processing and report alternatives), and `intentRecovery` startup/periodic recovery sweeps without client retries, with Socket.IO emission strictly outside the transaction. See `docs/architecture/database-design.md` (`MP-007`) and `docs/architecture/business-logic-design.md` (`MP-009`).
- **Integration & Assigned Verification Scenarios**:
  - Enforces the `MP-034` → `MP-037` → `MP-039` integration gate (`REQ-M5-003`, `REQ-M5-007`).
  - **`MP-037` (Intent Scoring Service)**: Verify activity-to-intent integration, rejection of client-supplied scores, atomic/recoverable score updates, and threshold-crossing hook logic.
  - **`MP-039` (Scoring and Deduplication Verification)**: Verify score boundaries (`39/40`, `69/70`, `100`), crash-between-persistence-and-scoring retry recovery, duplicate-retry non-suppression of unfinished processing, concurrent event consistency, and exact-once contribution.
  - **`MP-053` (Tasks and Notifications Verification)**: Verify high-intent notification consistency with resulting company state, no duplicate alerts on retry/recovery, and REST recovery (`GET /api/notifications`) after failed or disconnected Socket.IO delivery.

### Workflow F — Campaign Audience Selection and Performance Tracking

```mermaid
sequenceDiagram
    actor Mkt as Marketing Manager
    participant FE as Campaigns UI
    participant Camp as Campaign Module (M6)
    participant Notif as Notification Module (M8)
    participant DB as MongoDB Atlas

    Mkt->>FE: Define campaign criteria (Industry, Location, Min Intent, provisional Size CL-02 pending)
    FE->>Camp: Query matching companies / Create Campaign (POST /api/campaigns — Protected Staff Pipeline)
    Camp->>Camp: Verify current account status & Marketing Manager/Admin RBAC
    Camp->>DB: Query Companies matching criteria; save Campaign + CampaignAccounts (provisional membership UD-08 pending)
    Mkt->>FE: View Campaign Details & performance analytics
    FE->>Camp: GET /api/campaigns/:id
    Camp->>DB: Aggregate targeted companies, contacts, enquiries, converted leads, conversion rate (provisional formulas UD-08 pending)
    opt Provisional Campaign target reached (UD-08 pending)
        Camp->>Notif: Trigger Notification #5 (Campaign Target Reached)
        Notif->>DB: Persist Notification first & emit via Socket.IO if session authorized
    end
    Camp-->>FE: Campaign details & performance metrics
```

- **Responsibilities & Outcome**: Enables Marketing Managers to segment high-intent jewellery accounts (`PDF §6 M6` example: Jewellery, India, Intent >= 60, Medium/Large), manage `Draft`/`Active`/`Completed` campaigns, link companies via `CampaignAccounts`, and view the 5 campaign metrics without requiring external email/ad integrations (`REQ-M6-007`).
- **Provisional / Pending Steps**: Persistence of `targetCompanySizes` (`CL-02`), **snapshot vs. dynamic `CampaignAccounts` membership**, enquiry/lead attribution rules, conversion denominator, and numeric target achievement criteria (`UD-08`).

### Workflow G — Database-Driven Dashboard Analytics

```mermaid
sequenceDiagram
    actor Staff as Authorized Staff User
    participant FE as Dashboard UI (Recharts)
    participant M7 as Analytics Module (M7)
    participant DB as MongoDB Atlas (All Relevant Collections)

    Staff->>FE: Open Dashboard / apply role-permitted filters
    FE->>M7: GET /api/analytics/dashboard (+ supporting chart endpoints — Protected Staff Pipeline)
    M7->>M7: Verify current account status, role & team/rep data scope (UD-02 pending)
    M7->>DB: Run MongoDB Aggregation Pipelines across Companies, Contacts, Leads, Campaigns, Users
    DB-->>M7: Live aggregated KPIs (8) & Chart datasets (6)
    M7->>M7: Apply zero-denominator safeguards & currency/timezone formatting (UD-07, UD-10 pending)
    M7-->>FE: JSON analytics payload (no hardcoded stats)
    FE->>FE: Render KPI cards & Recharts charts
```

- **Responsibilities & Outcome**: Delivers all 8 required KPIs (`Total Companies`, `Total Contacts`, `Total Leads`, `High Intent Accounts`, `Active Campaigns`, `Converted Leads`, `Conversion Rate`, `Revenue Pipeline`) and 6 charts (`Leads by status`, `Companies by industry`, `Monthly lead generation`, `Campaign performance`, `High-intent companies`, `Sales representative performance`) strictly from live MongoDB aggregations scoped to the authenticated user's **current** role and assignments (`REQ-M7-001`–`005`, `MP004-R03`).
- **Provisional / Pending Steps**: Role-specific analytics boundaries (`UD-02`), open opportunity stages and `estimatedValue` inclusion (`UD-07`), and standardized currency, timezone, lookback window, and exact formulas (`UD-10`).

### Workflow H — Follow-Up Task Creation, Reminders, Notification Persistence, and Real-Time Delivery

```mermaid
sequenceDiagram
    actor Rep as Sales Rep / Manager
    participant FE as Tasks & Notifications UI
    participant TaskSvc as Task & Reminder Service (M8)
    participant NotifSvc as Notification & Socket.IO (M8)
    participant DB as MongoDB Atlas (Tasks & Notifications)

    Rep->>FE: Create or update follow-up task (Pending/In Progress/Completed)
    FE->>TaskSvc: POST/PUT /api/tasks (Protected Staff Pipeline: Current AuthN, Role & Scope)
    TaskSvc->>DB: Validate Company/Lead/Assignee & persist Task
    Note over TaskSvc,DB: Provisional Overdue evaluation (CL-05) & provisional reminder/dedupeKey rules (UD-09) pending MP-009
    loop Provisional Startup / Periodic / Request Sweep (Cannot Guarantee On-Time Generation While Render Sleeps)
        TaskSvc->>DB: Find tasks approaching due date without prior reminder
        TaskSvc->>NotifSvc: Trigger Notification #3 with provisional dedupeKey (UD-09)
        NotifSvc->>DB: Persist Notification before emit (provisional unique dedupeKey index)
        NotifSvc->>NotifSvc: Verify recipient still active & currently authorized before Socket.IO emit
        NotifSvc-->>FE: Emit Socket.IO event to authorized user room (if connected & valid)
    end
    Rep->>FE: Reconnect / Open Notifications page
    FE->>NotifSvc: GET /api/notifications & PATCH read state (Protected Staff Pipeline)
    NotifSvc->>DB: Fetch persisted notification history for current authorized user only
```

- **Responsibilities & Outcome**: Manages follow-up tasks (`Pending`, `In Progress`, `Completed`, `Overdue`), persists notifications in MongoDB **before** Socket.IO emission (`REQ-M8-007`), enforces **current** account/credential/permission validity at both Socket.IO handshake and active real-time delivery rather than treating an existing socket as permanent authorization (`MP004-R03`), isolates events to authorized user rooms (`REQ-M8-006`), and ensures offline or reconnected users recover persisted notifications from `GET /api/notifications`.
- **Provisional / Pending Steps & Hosting Constraint**: Approaching due-date reminder window, **provisional** startup/periodic/request-triggered reminder processing, restart catch-up logic, and **provisional** `dedupeKey` deduplication (`UD-09`), computed vs. stored `Overdue` status handling (`CL-05`), and the Render free-tier distinction between **persisted notification recovery** and **non-guaranteed on-time reminder generation** during backend inactivity (`MP004-R05`, §5.10).

### Workflow I — Complete End-to-End MarketPulse Business Workflow

Preserves all nine official workflow steps of `PDF §17` (`REQ-E2E-001`, pp. 26–27) while explicitly representing sales follow-up, lead conversion when appropriate, persistence of the resulting lead status, and updated conversion and pipeline analytics (`MP004-R06`):

```mermaid
flowchart LR
    S1["1. Admin Creates Users & Jewellery Companies (M1, M2)"] --> S2["2. Contacts Associated with Companies (M3)"]
    S2 --> S3["3. Sales Reps Manage Leads & Interactions (M3)"]
    S3 --> S4["4. ERP Demo Site Records Visitor Activities (M4)"]
    S4 --> S5["5. Backend Calculates Buying Intent Scores 0-100 (M5)"]
    S5 --> S6["6. High-Intent Accounts >= 70 Identified & Prioritized (M2, M5)"]
    S6 --> S7["7. Marketing Manager Targets Accounts in Campaigns (M6)"]
    S7 --> S8["8. Reps Receive Notifications & Execute Sales Follow-Ups (M8, M3)"]
    S8 --> S8b["Follow-Up Outcome: Convert Lead When Appropriate & Persist Resulting Lead Status (M3)"]
    S8b --> S9["9. Managers Monitor Updated Conversion, Pipeline & Role-Scoped DB Analytics (M7)"]
```

- **Requirement Mapping for Lead Conversion & Analytics Refinement (`MP004-R06`)**:
  - **Official 9-Step End-to-End Flow**: `REQ-E2E-001` (`PDF §17`, pp. 26–27) — preserves exact Steps `1`–`9`.
  - **Sales Follow-Up & Task Notifications**: `REQ-M3-007` (schedule follow-ups, add notes), `REQ-M8-001`–`003` (follow-up tasks, statuses, notifications on lead assignment, due-date reminder, lead status change).
  - **Lead Conversion & Persistence of Resulting Lead Status**: `REQ-M3-006` (7 required lead stages including `Converted` and `Lost`), `REQ-M3-007` (update lead status), `REQ-M3-008` (track lead conversion), `REQ-M3-009` (estimated opportunity value).
  - **Updated Conversion & Pipeline Analytics**: `REQ-M7-001` (KPIs including `Converted Leads`, `Conversion Rate`, `Revenue Pipeline` of open opportunities), `REQ-M7-003` (live backend APIs reflecting DB changes without hardcoded values).
- **Outcome**: Demonstrates the complete ABM/GTM lifecycle where public buyer signals on the Jewellery ERP demo site drive backend intent scoring, trigger sales/marketing action, drive sales follow-ups that convert qualified leads and persist resulting lead statuses in MongoDB, and immediately update conversion and revenue pipeline metrics in role-scoped database analytics (`MP-054`, `MP-064`).

---

## 5.6 Authentication and Security Architecture

MarketPulse uses a defense-in-depth security model across its three tiers (`REQ-SEC-001`–`007`, `REQ-RBAC-001`–`004`). Exact permission matrices, token transport/lifecycle mechanics, and detailed endpoint schemas remain assigned to `MP-006` and `MP-008` so `UD-01`, `UD-02`, and `UD-03` are not silently resolved here.

| Security Control | High-Level Architectural Approach | Authority / Pending Task |
|---|---|---|
| **Password Hashing (`bcrypt`)** | All user passwords are hashed on the backend using `bcrypt` with an appropriate salt factor before persistence in `Users`. Plaintext passwords are never stored, logged, or returned; password hashes are excluded from API projections. | `REQ-M1-004`, `REQ-SEC-001` (`MP-017`) |
| **JWT Authentication & Credential Lifecycle (`DEC-016`, `UD-03` Refinement)** | Successful login (and `Sales Representative` public registration) issues a **30-minute** Bearer JWT stored in frontend `sessionStorage`, paired with a unique `sessionId` embedded in `Users.sessions` (bounded by expiry). Single-session logout (`POST /api/auth/logout`) revokes only the active `sessionId` and evicts that session's sockets, whereas password change, deactivation, deletion, and role changes revoke **all** user sessions and evict all `user:<userId>` sockets (`MP006-R01`). | `REQ-M1-005`, `DEC-016` (`MP-007`, `MP-008`, `MP-017`) |
| **Backend Authorization, RBAC & Current Access Lifecycle (`DEC-015`, `MP006-R02`, `MP006-R03`)** | Every private REST endpoint and Socket.IO channel enforces deny-by-default authentication and **current** authorization: active non-disabled/non-deleted user status, current role, current `managerId` team / `assignedTo` resource scope, and session validity. Reassignment validates **both** source resource ownership/team scope and destination representative eligibility (`MP006-R02`), preventing managers from taking resources from another manager's team. Last-Admin lockout protection and Admin-controlled login email edits (`UNC-RBAC-05`) are enforced. | `REQ-RBAC-001`–`003`, `DEC-015` (`MP-006`, `MP-008`, `MP-018`) |
| **Protected Frontend Navigation** | React Router route guards redirect unauthenticated users away from protected pages and hide unauthorized menu items (`REQ-M1-006`). Treated strictly as UX convenience, never as a security boundary (`REQ-RBAC-002`). | `REQ-M1-006`, `REQ-FE-006` (`MP-016`, `MP-019`) |
| **Three-Pipeline Public vs. Private API Boundaries** | Public authentication (`/api/auth/login`, `/api/auth/register` subject to `UD-01`) and public activity/enquiry ingestion (`POST /api/activities` from `demo-website/`) are isolated from protected staff `/api/*` pipelines (`MP004-R01`). Public activity ingestion does not pass through mandatory staff JWT auth or staff RBAC, cannot read CRM records, and cannot supply authoritative scores (`REQ-M5-006`). Public registration cannot self-assign privileged roles (`REQ-RBAC-004`). | `REQ-M4-007`, `REQ-RBAC-004`, `UD-01` (`MP-017`, `MP-034`) |
| **Request Validation & Injection Defense** | `Zod` middleware validates request bodies, query strings, and route parameters at the Express boundary. All ID parameters are validated as MongoDB `ObjectId`s (`REQ-REL-003`); mutation/filter/sort fields are strictly allowlisted to prevent mass assignment and NoSQL operator injection (`$gt`, `$ne`, etc.) (`REQ-SEC-003`). | `REQ-SEC-003`, `REQ-M2-011`, `REQ-REL-003` (`MP-008`, `MP-013`+) |
| **HTTP Security Headers** | `Helmet` middleware sets secure HTTP response headers across Express responses; stack traces and internal error details are suppressed in production (`REQ-API-004`, `REQ-SEC-004`). | `REQ-SEC-006`, `REQ-API-004` (`MP-013`) |
| **Request Rate Limiting** | `express-rate-limit` protects authentication endpoints (brute-force mitigation) and public `POST /api/activities` ingestion (flood/DoS/spam mitigation) with appropriate `429 Too Many Requests` responses. | `REQ-M4-007`, `REQ-SEC-006` (`MP-013`, `MP-017`, `MP-034`) |
| **CORS & Origin Restrictions** | Express and Socket.IO enforce explicit CORS origin allowlists configured via environment variables for the two Vercel frontend origins (production) and localhost Vite ports (dev) — never wildcard `*` with credentials. | `REQ-SEC-006`, `REQ-DEP-001` (`MP-013`, `MP-060`) |
| **Environment Variables & Secrets** | `dotenv` loads server-side secrets (`MONGODB_URI`, `JWT_SECRET`, etc.) from ignored `.env` files locally and Render environment settings in production. Only safe `.env.example` templates are committed. Secrets are never placed in `VITE_*` browser variables (`REQ-SEC-007`), logs, or Git (`SEC-01`). | `REQ-SEC-005`, `REQ-SEC-007` (`MP-013`, `MP-015`, `MP-060`) |
| **Authenticated Socket.IO & Current-Access Isolation** | Socket.IO validates credentials and current user access at the handshake, rejects unauthenticated/disabled/revoked connections, binds sockets strictly to the authenticated user's private room (`user:<userId>`), and enforces **current** authorized access for active connections and notification delivery (`REQ-M8-006`, `MP004-R03`). | `REQ-M8-006`, `REQ-M8-008` (`MP-052`, `MP-053`) |
| **Database Access Restrictions** | MongoDB Atlas is accessible exclusively by the Express backend over TLS (`mongodb+srv://`), protected by database user least-privilege credentials and Atlas Network Access IP/CIDR allowlists. | `REQ-DB-001`, `REQ-SEC-005` (`MP-014`, `MP-060`) |

### Authorization Lifecycle & Trust Boundary (`MP004-R03`)

Both **private REST APIs** and **real-time Socket.IO notification delivery** must enforce **current authorized access** rather than treating an originally valid JWT role claim or an already-open socket connection as sufficient permanent authorization:

| Lifecycle Event | Required Security Outcome & Trust Boundary | Detailed Decisions Preserved For |
|---|---|---|
| **Disabled or Deleted Users** | A disabled or deleted user must immediately lose access to all protected REST endpoints and real-time Socket.IO notification delivery, even if a previously issued JWT has not yet expired. | `UD-01`, `UD-02`, `UD-03` (`MP-006`, `MP-008`, `MP-017`, `MP-018`, `MP-052`) |
| **Role Changes** | When an Admin changes a user's role, subsequent REST requests and real-time deliveries must enforce the **current** role rather than relying permanently on stale role claims inside an older JWT. | `UD-02`, `UD-03` (`MP-006`, `MP-018`, `MP-020`, `MP-052`) |
| **Company or Lead Assignment Changes** | When a company or lead is reassigned to another representative or team, previous assignees must immediately lose unauthorized read/mutation access on protected REST endpoints and unauthorized real-time updates for that scope. | `UD-02`, `UD-04` (`MP-006`, `MP-018`, `MP-023`, `MP-029`) |
| **Expired or Revoked Access Credentials (`MP006-R01`)** | Expired 30-minute JWTs and explicitly revoked sessions (`Users.sessions`) are rejected (`401`) at both protected REST boundaries and Socket.IO handshake/delivery boundaries. Single-session logout revokes only the active `sessionId`; password changes, deactivation, deletion, and role changes revoke all sessions for that user. | `DEC-016` (`MP-006`–`MP-008`, `MP-017`, `MP-052`) |
| **Existing Authenticated Socket.IO Connections After Permission Changes (`MP006-R01`)** | An already-connected Socket.IO session is not permanent authorization: sockets join both `user:<userId>` and `session:<sessionId>` rooms, enabling session-scoped disconnect on single-session logout (`session:<sessionId>`) and full-user disconnect (`user:<userId>`) on password change, deactivation/deletion, or role change, plus current-scope filtering before sensitive emissions. | `DEC-015`, `DEC-016` (`MP-006`–`MP-008`, `MP-052`, `MP-053`) |

> **Design Boundary (`UD-01`–`UD-03`)**: This HLD establishes the security outcomes and trust boundaries above **without** finalizing token transport (Bearer vs. `HttpOnly` cookie), expiry durations, revocation/blocklist/token-version mechanisms, per-request account lookup vs. short-TTL validation strategies, or exact socket disconnection/re-auth mechanics. Those implementation details remain assigned to `UD-01`, `UD-02`, and `UD-03` in `MP-006`, `MP-008`, `MP-017`, `MP-018`, and `MP-052`.

### Major Threats & Architectural Mitigations

1. **Broken Object-Level / Role Authorization (IDOR) & Stale Permissions**: Mitigated by server-side `M1` current account/role + current ownership/team scope checks on every CRM, analytics, task, notification, and Socket.IO boundary (`MP-006`, `MP-018`, `MP-052`, `MP-055`).
2. **Public Activity Spam, Directory Leakage & Intent Score Manipulation (`MP008-R01`)**: Mitigated by rate limiting, Zod payload/enum/size bounds, `isDemoCompany: true` + `demoPublicKey` isolation (no private CRM directory exposure), server-issued HMAC `visitorToken` anti-relinking controls, campaign membership validation, ignoring any client-supplied score fields, and transactional idempotent processing (`UD-06`, `MP-034`, `MP-037`, `MP-039`).
3. **Token Theft (XSS) vs. Cross-Site Request Forgery (CSRF)**: Explicitly evaluated under `UD-03` in `MP-006` / `MP-008` before finalizing Bearer vs. `HttpOnly` cookie transport (including cross-origin `vercel.app` ↔ `onrender.com` cookie constraints).
4. **Cross-User Real-Time Data Leakage & Stale Socket Sessions**: Mitigated by mandatory Socket.IO handshake validation, server-assigned user rooms (clients cannot arbitrarily join another user's room), and current-access checks on active socket delivery (`MP-052`, `MP-053`).
5. **Secret Exposure in Client Bundles or Git**: Mitigated by `.gitignore` (`DEC-003`), strict `VITE_*` separation (`REQ-SEC-007`), and `MP-055` security audit checks.

---

## 5.7 Data Architecture Overview

MongoDB with Mongoose is the confirmed database technology (`DEC-008`). All final Mongoose schemas, field types, defaults, validation rules, cardinality constraints, indexes, deletion/archive policies, and the formal ER diagram belong to **`MP-007 — Database Design and ER Diagram`**. Per `UD-14`, external/course-portal DB design submission requirements remain externally unconfirmed (with unresolved submission mechanism/timing) and are tracked separately from internal `REQ-DB-012` approval without imposing an unconditional external blocker unless established.

### Nine Required MongoDB Collections (`PDF §8`, p. 17)

> [!NOTE]
> The **nine collection names** (`Users`, `Companies`, `Contacts`, `Leads`, `Activities`, `Campaigns`, `CampaignAccounts`, `Tasks`, `Notifications`) are mandated by `PDF §8`. All specific field-level relationships, assignment fields (`managerId`, `assignedTo`), deduplication keys (`eventId`, `dedupeKey`), unique index proposals, and join semantics below are **provisional / preliminary** until formally designed and approved in **`MP-007`** (and **`MP-009`** where business rules apply) (`MP004-R04`).

| # | Collection | High-Level Purpose | Primary Owner Module | Consuming Modules | Preliminary / Provisional Relationships (Pending `MP-007`) |
|---|---|---|---|---|---|
| 1 | `Users` | Internal staff accounts, bcrypt password hashes, assigned roles, profile fields, timestamps (*provisional* `managerId` team link pending `UD-02`). | `M1` (Auth & User Mgmt) | `M2`, `M3`, `M6`, `M7`, `M8` | *Preliminary*: `1:N` assigned `Companies` (`UD-04`), `Leads`, `Tasks`, `Notifications`; `1:N` created `Campaigns`. |
| 2 | `Companies` | Target/existing jewellery accounts, firmographics, status, *provisional* assigned rep (`UD-04`), and backend-calculated `intentScore`. | `M2` (Company Mgmt) | `M3`, `M4`, `M5`, `M6`, `M7`, `M8` | `1:N` `Contacts`, `Leads`, `Activities`; *preliminary* `1:N` `Tasks`; `N:M` `Campaigns` via `CampaignAccounts`. |
| 3 | `Contacts` | Individual people associated with companies (`First Name`, `Last Name`, `Email`, `Phone`, `Designation`, `Company ID`). | `M3` (Contact & Lead Mgmt) | `M6`, `M7` | `N:1` `Companies`; *preliminary* `1:N` `Leads`. |
| 4 | `Leads` | Sales opportunities linking company, contact, assigned rep, 7-stage status, notes, follow-ups, and estimated value (*provisional* `estimatedValue` & transition rules `UD-07`). | `M3` (Contact & Lead Mgmt) | `M6`, `M7`, `M8` | `N:1` `Companies`, `Contacts`, `Users`; *preliminary* `1:N` `Tasks`. |
| 5 | `Activities` | Website activity logs (`companyId`/`visitorId`, `eventType`, `visitedPage`, `timestamp`, `sessionId`, `metadata`; *provisional* `eventId` & processing state pending `UD-05`/`UD-06`). | `M4` (Activity Tracking) | `M2`, `M5`, `M6`, `M7` | *Preliminary*: `N:1` `Companies` (nullable until visitor linked per `UD-05`). |
| 6 | `Campaigns` | Marketing campaigns, target criteria (`industry`, `location`, `minIntentScore`; *provisional* `targetCompanySizes` pending `CL-02`), dates, status, creator. | `M6` (Campaign Mgmt) | `M7`, `M8` | *Preliminary*: `N:1` `Users`; `N:M` `Companies` via `CampaignAccounts`. |
| 7 | `CampaignAccounts` | Explicit join collection associating targeted/selected companies with campaigns (*provisional* snapshot vs. dynamic membership pending `UD-08`). | `M6` (Campaign Mgmt) | `M7` | *Preliminary*: `N:1` `Campaigns`, `N:1` `Companies` (*provisional* unique pair index planned in `MP-007`). |
| 8 | `Tasks` | Follow-up tasks assigned to users, linked to a company or lead, with due date and 4-state status (*provisional* `Overdue` handling `CL-05` pending). | `M8` (Task Mgmt) | `M3`, `M8` (Notifications) | *Preliminary*: `N:1` `Users` (assignee), optional `Companies` / `Leads`. |
| 9 | `Notifications` | Persistent user notification history (recipient, trigger type, entity reference, read state; *provisional* `dedupeKey` pending `UD-09`). | `M8` (Notifications) | `M1`–`M8` (UI history) | *Preliminary*: `N:1` `Users` (recipient), polymorphic/optional entity reference (`MP-007`). |

### Data Architecture & Integrity Principles

1. **Persistence Ownership**: Backend services own all writes through Mongoose models; schemas enforce types, enums, required fields, and automatic timestamps (`REQ-DB-011`).
2. **Database-Driven Analytics**: `M7` executes MongoDB aggregation pipelines directly against live `Companies`, `Contacts`, `Leads`, `Campaigns`, `CampaignAccounts`, and `Users` collections (`REQ-M7-003`, `REQ-M7-004`).
3. **Referential Hygiene & Provisional Mechanisms**: Validate `ObjectId` format and referenced document existence before writes; preserve historical analytics/CRM integrity through pending `UD-04` (delete vs. archive) and `CL-03` (contact-company match). Proposed `eventId`/`dedupeKey` fields and unique indexes remain **provisional** pending `MP-007` and `MP-009`.
4. **Activity-to-Intent Consistency & Recoverability (`MP004-R02`, `UD-06` Pending)**:
   - `Companies.intentScore` is updated exclusively by backend `M5` scoring logic from eligible persisted `Activities` records (`REQ-M5-006`).
   - An accepted activity must eventually contribute to its required company intent score **exactly once** when eligible; duplicate retries must **not** increase the score twice and must **not** suppress unfinished or recoverable processing after a partial failure/crash.
   - Concurrent event processing must **not** corrupt company scores, and partial failures must remain detectable and recoverable via candidate approaches under `UD-06` (**transaction-based consistency**, **recoverable processing states**, or **idempotent recomputation** — exact design deferred to `MP-007` and `MP-009`).
5. **Notification Consistency & Recovery (`MP004-R02`, `REQ-M8-007`)**: High-intent notification generation must remain consistent with the resulting company state (no duplicate alerts on retry/recovery), and every alert is written to `Notifications` **before** Socket.IO emission so persisted notifications remain recoverable via `GET /api/notifications` after offline periods or failed real-time delivery.

---

## 5.8 Communication Architecture

MarketPulse uses a simple, reliable communication design appropriate for a modular monolith without introducing Redis, external message queues, or microservices.

| Channel | Source ↔ Target | Protocol & Format | Sync / Async | Purpose & Constraints |
|---|---|---|---|---|
| **Staff REST API (Public Auth & Protected Staff Pipelines)** | `frontend/` ↔ `backend/` | HTTPS / REST JSON (`Axios`; JSON envelope provisional per `REQ-API-003`) | Synchronous | Public auth (`/api/auth/login`, `/register`) plus protected CRM CRUD, campaign management, paginated queries, dashboard analytics, task CRUD, and notification history/read state. Protected endpoints enforce **current** account/role/ownership access (`MP004-R03`). |
| **Public Activity & Enquiry Ingestion REST API** | `demo-website/` → `backend/` | HTTPS / REST JSON (`Axios`) | Synchronous HTTP (or Explicit Pending-Recovery Ack under `UD-06`) | Sends demo interactions to `POST /api/activities` without staff JWT/RBAC (`MP004-R01`). **Acknowledgment semantics must remain honest (`MP004-R02`)**: the endpoint must not falsely claim intent processing is complete if scoring/notification side effects failed or remain unfinished (`UD-06` / `MP-008` pending). |
| **Real-Time Push** | `backend/` → `frontend/` | WSS (`Socket.IO`) | Asynchronous | Pushes live alerts to user rooms (`user:<userId>`) after MongoDB persistence, enforcing **current** user/credential/permission access rather than treating an existing socket as permanent authorization (`MP004-R03`). `demo-website/` does **not** connect to Socket.IO. |
| **Database Access** | `backend/` ↔ `MongoDB Atlas` | MongoDB Wire Protocol over TLS (`Mongoose`) | Asynchronous I/O | Exclusive persistence, queries, concurrency-safe/recoverable updates, and aggregation pipelines. |
| **Inter-Module Calls** | `M1–M8` inside `backend/` | In-process JS service invocations | Sync / Async Promises | Direct function/service calls (e.g., `M4` → `M5` → `M8`, `M3` → `M8`, `M6` → `M8`) without network hops or message brokers. |
| **Reminder Processing *(Provisional — `UD-09`)* ** | `backend/` sweep → `M8` → `DB` / `Socket.IO` | Provisional in-process timer / startup / request catch-up | Asynchronous | Candidate approach (`UD-09`, `CL-05`) scanning approaching task due dates and creating deduplicated notifications without Redis/BullMQ. **Cannot guarantee on-time reminder generation while Render Free instance is spun down (`MP004-R05`).** |

### Persistence as Source of Truth vs. On-Time Reminder Limitations

- **Notification Recovery**: **MongoDB persistent records are always the single source of truth for notification state.** Real-time Socket.IO events are a supplementary delivery mechanism for currently authorized online dashboard sessions (`REQ-M8-005`, `REQ-M8-007`). If a user is offline, a WebSocket drops during Render spin-down, or real-time emit fails, the dashboard recovers persisted notifications from MongoDB via `GET /api/notifications`.
- **Non-Guaranteed On-Time Reminder Generation (`MP004-R05`)**: Persisted notification recovery is distinct from guaranteed scheduled execution. Because a Render Free web service sleeps after 15 minutes of inactivity, **catch-up processing on wakeup or request cannot guarantee that due-date reminders are generated at their exact intended time while the backend is inactive**.

---

## 5.9 Repository Architecture

Per `DEC-012`, MarketPulse uses a **single GitHub repository** containing the two frontend apps (`frontend/`, `demo-website/`), shared Express backend (`backend/`), documentation, and future deliverable folders (`postman/`, `screenshots/` per `PDF §15`).

```text
MarketPulse/
├── frontend/                        # Planned (MP-015): Private MarketPulse React + Vite SPA
├── demo-website/                    # Planned (MP-015/MP-032): Public Jewellery ERP React + Vite SPA
├── backend/                         # Planned (MP-013): Shared Express modular monolith + Mongoose + Socket.IO
├── docs/
│   ├── architecture/
│   │   └── high-level-design.md     # Created in MP-004 (this HLD deliverable)
│   ├── AUDIT.md                     # Canonical audit, decisions, issues, and handoff log
│   ├── progress.md                  # Canonical 65-task mandatory roadmap + 6 deferred AI tasks
│   ├── requirements-traceability.md # 182 validated REQ-* traceability baseline
│   └── requirements-validation.md   # MP-003 source-grounded PDF validation report
├── postman/                         # Planned (MP-017..MP-058): Module & consolidated Postman collections
├── screenshots/                     # Planned (MP-063/MP-064): UI & verification screenshots
├── AGENT.md                         # Canonical AI agent instructions (DEC-002)
├── PROJECT.md                       # Master project specification (DEC-001)
├── README.md                        # Repository overview & setup guide (expanded in MP-063; HYG-05)
└── .gitignore                       # Ignores node_modules, .env*, keys, builds, and local PDF (DEC-003)
```

*(Note: `PROJECT DOCUMENTATION.docx.pdf` resides locally in the repository root and remains untracked and ignored via `.gitignore` per `DEC-003`. During `MP-004`, **only** `docs/architecture/` was created for this deliverable; `frontend/`, `demo-website/`, `backend/`, `postman/`, and `screenshots/` remain planned structure and are **not** scaffolded until their authorized tasks. Detailed internal folder layouts belong to `MP-005`.)*

| Directory / File | Planned Responsibility |
|---|---|
| `frontend/` | Private staff dashboard React app (auth pages, protected CRM/intent/campaign/analytics/task/notification pages, Axios client, Socket.IO client, Recharts). |
| `demo-website/` | Public Jewellery ERP demonstration React app (Home, Product, Pricing, About, Contact, Brochure download, demo company association, activity event emitter). |
| `backend/` | Shared Express REST + Socket.IO modular monolith (`config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `validators/`, `utils/`, `sockets/`, `jobs/`, `tests/`, `app.js`, `server.js`, `.env.example`). |
| `docs/` | Project governance, HLD (`docs/architecture/high-level-design.md`), and future LLD (`MP-005`), RBAC (`MP-006`), ERD/schemas (`MP-007`), API docs (`MP-008`), business logic (`MP-009`), and testing docs. |
| `postman/` | Module-level Postman collections tested prior to frontend integration, consolidated into the master collection in `MP-058` (`REQ-DEL-005`). |
| `screenshots/` | Application and test evidence screenshots for final submission (`REQ-GIT-003`). |

---

## 5.10 Deployment Architecture

Under `DEC-012`, the developer approved **Vercel** (two separate projects for the two React SPAs), **Render** (shared Express backend), and **MongoDB Atlas** (database), preferring free-tier services.

```mermaid
flowchart TB
    subgraph Users["Browser Clients (HTTPS / WSS)"]
        StaffBrowser["Internal Staff Browser"]
        VisitorBrowser["Public Visitor Browser"]
    end

    subgraph Vercel["Vercel Platform (2 Separate Static SPA Projects)"]
        VercelFE["Vercel Project 1: MarketPulse Dashboard (frontend/ dist + SPA Rewrite)"]
        VercelDemo["Vercel Project 2: ERP Demo Website (demo-website/ dist + SPA Rewrite)"]
    end

    subgraph Render["Render Platform (Web Service)"]
        RenderBE["Render Service: Shared Express Backend (REST API + Socket.IO + Reminder Sweep)"]
        RenderEnv["Server Environment Variables (MONGODB_URI, JWT_SECRET, CORS_ORIGIN, PORT)"]
        RenderEnv -.->|"Injected at runtime"| RenderBE
    end

    subgraph Atlas["MongoDB Atlas (Managed Cloud Database)"]
        AtlasDB[("MongoDB Atlas Cluster (M0 Free Tier Target)")]
    end

    StaffBrowser -->|"HTTPS (Static SPA + VITE_API_URL / VITE_SOCKET_URL)"| VercelFE
    VisitorBrowser -->|"HTTPS (Static SPA + VITE_API_URL)"| VercelDemo

    StaffBrowser -->|"HTTPS REST API + WSS Socket.IO (CORS Allowlisted)"| RenderBE
    VisitorBrowser -->|"HTTPS Public POST /api/activities (CORS Allowlisted)"| RenderBE
    RenderBE -->|"MongoDB Wire Protocol over TLS (IP Allowlisted)"| AtlasDB
```

### Local Development vs. Hosted Production Separation

| Dimension | Local Development Environment | Hosted Production Environment |
|---|---|---|
| **Frontend Origins** | Local Vite dev servers (e.g., `http://localhost:5173`, `http://localhost:5174`) | Two separate Vercel HTTPS deployment domains (`*.vercel.app`) |
| **Backend URL** | Local Node/Express server (`http://localhost:<PORT>`) | Single Render HTTPS/WSS service URL (`https://<app>.onrender.com`) |
| **Database** | Isolated development/test MongoDB Atlas database (never shared with prod data per `REQ-TEST-005`) | Dedicated production MongoDB Atlas database |
| **Environment Config** | Ignored `.env` files per app (`.env.example` committed) | Vercel project env vars (`VITE_*` public URLs only) + Render encrypted env vars (`MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV=production`) |

### Verified Official Hosting Documentation vs. Unverified Runtime Behavior (`MP004-R05`)

Official platform documentation for **Render**, **Vercel**, and **MongoDB Atlas** was inspected directly on **2026-12-08**. Every claimed platform limit or behavior is traced below to its exact official source page, while live runtime behavior remains **Unverified at Runtime (`VER-02`, `VER-03`)** until `MP-014` and `MP-060`–`MP-062`.

| # | Provider | Exact Official Documentation Page Title | Exact Official Source URL | Verification Date | Relevant Supported Fact | MarketPulse Design Impact |
|---|---|---|---|---|---|---|
| 1 | **Render** | `Deploy for Free – Render Docs` | https://render.com/docs/free | 2026-12-08 | Free web services spin down after **15 minutes** without inbound HTTP requests or inbound WebSocket messages from existing connections; spinning back up takes **about one minute** (loading page shown to browsers during spin-up). Render may restart a Free web service at any time. | First HTTP request or new Socket.IO handshake after 15 min idle stalls ~1 minute; Axios timeouts and UI loading/retry feedback must tolerate cold starts (`MP-016`/`MP-062`). |
| 2 | **Render** | `Deploy for Free – Render Docs`; `Persistent Disks – Render Docs`; `Pricing | Render` | https://render.com/docs/free ; https://render.com/docs/disks ; https://render.com/pricing | 2026-12-08 | Workspace allowance is **750 Free instance hours** per calendar month. Free web services have an **ephemeral filesystem** (local file changes are lost on redeploy, restart, or spin-down) and cannot attach persistent disks, scale beyond 1 instance, run one-off jobs, or send outbound SMTP on ports `25`/`465`/`587`. Compute appendix lists **`free`: 0.1 CPU / 512 MB RAM** (`Pricing` lists `512 MB RAM`, `Less than 1 CPU`). | Never store brochures, uploads, or state on local Render disk (`demo-website/` serves brochure statically or streams it); keep Mongoose pools and aggregations memory-frugal within `512 MB RAM` (`MP-014`, `MP-056`, `MP-060`). |
| 3 | **Render** | `WebSockets on Render – Render Docs`; `Web Services – Render Docs`; `Deploy for Free – Render Docs` | https://render.com/docs/websocket ; https://render.com/docs/web-services ; https://render.com/docs/free | 2026-12-08 | Web services accept inbound WebSockets on a single public port (default **`10000`**, bind `0.0.0.0` via `PORT`) and require **`wss://`** over the public internet (`ws://` fails). Render imposes no fixed WebSocket duration timeout, **but** connections close automatically when the instance shuts down/replaces (e.g., deploys, maintenance) or when a Free service spins down after 15 min without inbound traffic. | Attach Socket.IO to the Express HTTP server on `PORT`, enforce `wss://` in production, enable Socket.IO automatic reconnect, and recover persisted notifications via `GET /api/notifications` on connect/reconnect (`MP-052`, `MP-062`). |
| 4 | **Render** | `Outbound IP Addresses – Render Docs` | https://render.com/docs/outbound-ip-addresses | 2026-12-08 | Render services send outbound traffic through shared regional IP ranges in **CIDR notation** (exclusive static outbound IPs are a paid/workspace add-on, not Free tier). Services may use any IP in their region's CIDR blocks (listed in Dashboard → Connect → Outbound). | Atlas Network Access cannot rely on a single static IP for a Free Render backend; `MP-060` must configure Render's regional outbound CIDR blocks in Atlas IP Access List (or document an explicit temporary trade-off). |
| 5 | **Vercel** | `Limits`; `Project Configuration`; `Rewrites on Vercel` | https://vercel.com/docs/limits ; https://vercel.com/docs/project-configuration ; https://vercel.com/docs/routing/rewrites | 2026-12-08 | Hobby accounts allow **200 Projects**, **25 Vercel Projects Connected per Git Repository**, **100 Deployments Created per Day**, **1 Concurrent Deployment**, **100 MB** CLI static uploads, and **2,048 Custom Routes per Deployment** (`rewrites`, `redirects`, `headers` in `vercel.json`). Same-application `rewrites` route sub-paths internally to `/index.html` for SPAs without changing browser URLs. | Hosting two separate React SPAs (`frontend/` and `demo-website/`) from one GitHub repo uses 2 of 25 repo-connected projects. Both SPAs need a `vercel.json` catch-all rewrite (`1` route each) so deep links like `/companies/:id` do not 404 on reload (`MP-060`). |
| 6 | **Vercel** | `Vercel Hobby Plan`; `Account Plans on Vercel`; `Fair Use Guidelines`; `Terms of Service | Vercel` | https://vercel.com/docs/plans/hobby ; https://vercel.com/docs/plans ; https://vercel.com/docs/limits/fair-use-guidelines ; https://vercel.com/legal/terms | 2026-12-08 | Hobby plan is free (`100 GB` Fast Data Transfer, `1,000,000` CDN Requests, `10 GB` Fast Origin Transfer, `4 hours` Active CPU, `360 GB-hrs` Provisioned Memory; exceeding limits pauses the feature for ~30 days). Under `Terms of Service` §4 (*Hobby Plan*), **"You shall only use the Services under a Hobby plan for your personal or non-commercial use,"** and Vercel may disable or remove Hobby projects/deployments at its sole discretion. | MarketPulse is an **educational academic/internship project** (`PDF §1.2`, non-commercial demonstration), aligning with personal/non-commercial Hobby plan eligibility during evaluation. It must not be used for commercial production on Hobby, and Vercel retains sole discretion over Hobby deployments. |
| 7 | **MongoDB** | `Atlas Free Cluster Limits - Atlas - MongoDB Docs`; `Pause, Resume, or Terminate a Cluster - Atlas - MongoDB Docs`; `Configure IP Access List Entries - Atlas - MongoDB Docs` | https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/ ; https://www.mongodb.com/docs/atlas/pause-terminate-cluster/ ; https://www.mongodb.com/docs/atlas/security/ip-access-list/ | 2026-12-08 | Atlas Free clusters (formerly M0) allow **0.5 GB (512 MB)** total data + index storage, **500** max connections, **100 operations/sec**, **10 GB in / 10 GB out per 7 days**, and **automatically pause after 30 days of inactivity** (zero connections). Network peering / Private endpoints are unsupported. Atlas blocks all inbound traffic by default and permits only project IP Access List entries (up to **200** single IPv4 or CIDR entries). | Keep demo data/indexes within `512 MB`, size Mongoose connection pools conservatively under `500` connections, allowlist Render regional outbound CIDRs, and verify the cluster is unpaused before `MP-062`/`MP-064`. Atlas M0 multi-document transaction behavior under load remains **unverified at runtime (`VER-02`)**. |
| 8 | **Render / Vercel** *(Cross-Origin)* | Cross-origin browser constraint (`*.vercel.app` ↔ `*.onrender.com`) | Evaluated under `UD-03` (platform behavior verified via separate origins; runtime browser check pending `MP-062`) | 2026-12-08 | `frontend/` (`*.vercel.app`) and `backend/` (`*.onrender.com`) run on different top-level sites. | If `HttpOnly` cookies are selected under `UD-03`, `SameSite=None; Secure` cookies face third-party cookie restrictions and require CORS `credentials: true` + CSRF strategy; Bearer headers avoid third-party cookie blocking. | Explicitly evaluate in `MP-006`/`MP-008` and test live in `MP-062` (`VER-03`). |

### Notification Recovery vs. On-Time Reminder Generation (`MP004-R05`)

- **Notification Recovery (Supported)**: Persisting notifications in MongoDB (`Notifications`) before attempting Socket.IO emission ensures that once a notification record has been generated, users can recover it via `GET /api/notifications` after offline periods, browser reloads, or Render WebSocket disconnects.
- **On-Time Reminder Generation (Not Guaranteed on Render Free Tier)**: Because a Render Free web service spins down after 15 minutes of inactivity (`https://render.com/docs/free`), in-process timers do **not** run while the backend is asleep. Provisional catch-up processing on startup or authenticated requests (`UD-09`) can only generate missed approaching-due-date reminders **after** the backend wakes up—**catch-up processing cannot guarantee that reminders are generated at their exact intended time while the backend is inactive**.

### Unverified Hosting & Runtime Items (`VER-03`) and Required Future Tests

The following design checks and runtime/production tests remain **required and unexecuted** (`VER-03` preserved):

1. **Reminder Behavior Verification**:
   - *Design (`MP-009` / `UD-09`)*: Define approaching due-date window, provisional catch-up strategy, and `dedupeKey` deduplication without claiming on-time execution during sleep.
   - *Automated Tests (`MP-051`, `MP-053`)*: Verify startup/periodic/request catch-up generates reminders once per task (`dedupeKey` prevents duplicates) and `GET /api/notifications` recovers missed alerts.
   - *Production Verification (`MP-062`)*: Verify wake-up catch-up behavior after an actual Render Free spin-down cycle.
2. **Socket.IO Reliability Verification**:
   - *Integration Tests (`MP-052`, `MP-053`)*: Verify handshake auth, current-access enforcement on permission changes (`MP004-R03`), user-room isolation, reconnect behavior, and REST resync.
   - *Production Verification (`MP-062`)*: Verify live `wss://` WebSocket upgrade over Render port `10000`, cross-origin handshake from Vercel, reconnect after instance sleep/restart, and REST notification catch-up.
3. **Free-Tier Feasibility Verification**:
   - *Design (`MP-006`, `MP-008`, `MP-014`)*: Evaluate `UD-03` cross-origin auth impact and verify Atlas Free cluster connectivity/index/transaction behavior (`VER-02`).
   - *Deployment & Production Tests (`MP-060`–`MP-062`)*: Verify `vercel.json` deep-link SPA reloads on both Vercel projects, Render ~1-minute cold-start UX and Axios timeout handling, Render regional CIDR allowlisting against Atlas, and `512 MB` RAM/storage headroom under realistic demo load.

> **Governance Rule**: **Do not adopt a paid tier, external cron service, or alternative hosting provider without explicit developer approval.** Any fallback options (e.g., paid always-on hosting or external scheduled triggers) remain strictly unapproved unless explicitly authorized by the developer.

---

## 5.11 Non-Functional Architecture

| Non-Functional Attribute | Architectural Support Mechanism | Mapped `REQ-*` IDs | Verification Tasks |
|---|---|---|---|
| **Security** | Server-side `bcrypt` hashing, JWT auth (`UD-03`), deny-by-default RBAC + current account/role/ownership checks (`MP004-R03`), `Zod` input validation, `ObjectId` & allowlist checks, `Helmet` headers, `express-rate-limit`, strict CORS allowlists, isolated `.env` secrets, current-access-enforced Socket.IO user rooms. | `REQ-SEC-001`–`007`, `REQ-RBAC-001`–`004`, `REQ-M8-006` | `MP-022`, `MP-053`, `MP-055`, `MP-062`, `MP-065` |
| **Performance** | Server-side pagination (`limit`/`skip`), query-driven MongoDB indexes (`MP-007`), MongoDB aggregation pipelines (`M7`), debounced frontend search inputs, avoiding redundant React fetches and re-renders. *(No unsupported RPS, latency, or capacity guarantees claimed prior to verification.)* | `REQ-PERF-001`–`004`, `REQ-M7-004` | `MP-026`, `MP-048`, `MP-056`, `MP-057` |
| **Reliability & Error Handling** | Separation of `app.js` and `server.js`, centralized Express error middleware (provisional JSON error envelope per `REQ-API-003` / `MP-008`) with safe production responses, explicit `400`/`401`/`403`/`404`/`409`/`429` handling, recoverable/idempotent activity-to-intent processing (`UD-06`, `MP004-R02`), persistent notifications prior to Socket.IO emission, frontend loading/empty/error UI states. *(Does not claim guaranteed on-time reminder firing during Render Free spin-down.)* | `REQ-REL-001`–`005`, `REQ-API-003`, `REQ-API-004`, `REQ-TEST-003` | `MP-037`, `MP-039`, `MP-053`, `MP-054`, `MP-058` |
| **Maintainability & Modularity** | Modular monolith separating routes, validation middleware, auth/RBAC middleware, controllers, domain services (`M1–M8`), Mongoose models, and utilities; shared reusable React components across pages. | `REQ-BE-002`–`004`, `REQ-FE-002` | `MP-005`, `MP-057`, `MP-059` |
| **Responsiveness & Usability** | Tailwind CSS responsive layouts across desktop and smaller viewports, accessible semantic HTML/labels, keyboard navigation, consistent B2B SaaS design system (`MP-010`), meaningful validation and action feedback. | `REQ-USA-001`–`005`, `REQ-FE-003`, `REQ-FE-006` | `MP-010`, `MP-057` |
| **Testability & Independent API Verification** | Express `app.js` exported independently of `server.js` for `Vitest` + `Supertest` integration tests; isolated test database (`REQ-TEST-005`); mandatory per-module **Postman verification prior to React integration**, consolidated in `MP-058`. | `REQ-TEST-001`–`005`, `REQ-API-005`, `REQ-BE-004` | Per-module Postman checks (`MP-017`–`MP-051`), `MP-058` |
| **Data Integrity** | Mongoose schema constraints, `ObjectId` validation, query-driven and *provisional* deduplication indexes (`eventId`, `dedupeKey`, `CampaignAccounts` pair, `email` finalized in `MP-007`), backend-only intent scoring, recoverable activity-to-intent consistency (`MP004-R02`), pending `UD-04`/`CL-03` relational guards. | `REQ-DB-011`, `REQ-M5-006`, `REQ-M5-007`, `REQ-REL-003` | `MP-007`, `MP-026`, `MP-031`, `MP-037`, `MP-039`, `MP-053`, `MP-056` |
| **Scalability (Target Project Scope)** | Designed as a single-business modular monolith with indexed MongoDB queries targeted at the educational Jewellery ERP dataset and 4-role demonstration scope within Atlas Free (`512 MB`) and Render Free (`512 MB RAM`) bounds; actual memory headroom and throughput remain **unverified at runtime (`VER-01`–`VER-03`)** until `MP-014`, `MP-056`, and `MP-062`. | `REQ-PERF-002`, `REQ-PERF-003` | `MP-014`, `MP-056`, `MP-062` |

---

## 5.12 Technology Selection Justification

All choices below reflect **`DEC-012`**, distinguishing official **`PROJECT DOCUMENTATION.docx.pdf` §4** mandates from **developer-approved selections** under `UD-11`. Package installation and exact version pinning are deferred to `MP-013`–`MP-015` (`VER-01`).

### Why Modular Monolith Instead of Microservices

For MarketPulse's scope (eight tightly coupled B2B CRM/ABM modules sharing nine MongoDB collections), **14 December 2026** target deadline (`UD-12` inconsistency unresolved), single-developer workflow (7 hours/day), and free-tier deployment constraints:

- **Shared Domain Consistency**: `M4` activity ingestion invokes `M5` intent scoring, which updates `Companies` and triggers `M8` notifications/Socket.IO in one process without distributed message brokers.
- **Operational Simplicity & Zero Broker Overhead**: Deploys as one Render service instead of multiple free-tier services that would each suffer independent 15-minute spin-downs and ~1-minute cold starts.
- **Maintainable Separation**: Enforcing clean internal module boundaries (`routes` → `validators`/`middleware` → `controllers` → `services` → `models`) achieves modularity and testability (`REQ-BE-002`, `REQ-BE-003`) without network latency or multi-repo overhead.

### Approved Technology Matrix

| Technology | Classification | Purpose & Appropriateness for MarketPulse | Supported Modules / Requirements | Limitations & Trade-Offs | Init / Verification Task |
|---|---|---|---|---|---|
| **React.js + JavaScript** | Official (`PDF §4.1`, `§10`) + Approved (`DEC-012`) | Component-based UI for both the private dashboard and public demo website; matches MERN mandate and single-language JS velocity. | All UI pages (`REQ-FE-001`, `REQ-UI-001`–`014`) | No compile-time static types (mitigated via Zod on backend and disciplined validation/prop design). | `MP-015`, `MP-032`, `MP-057` |
| **Vite** | Approved (`DEC-012` / `UD-11`) | Fast modern React build tool and dev server replacing deprecated Create React App. | `frontend/` and `demo-website/` (`REQ-FE-001`) | Build-time `VITE_*` env vars are public in browser bundles (`REQ-SEC-007` discipline required). | `MP-015`, `MP-060`, `VER-01` |
| **Tailwind CSS** | Official Option (`PDF §4.1`) + Approved (`DEC-012`) | Utility-first CSS enabling rapid, consistent responsive B2B SaaS styling across 13+ pages. | `REQ-FE-001`, `REQ-USA-001`, `REQ-USA-003` | Verbose class lists if UI primitives are not extracted into reusable components (`MP-010`, `MP-016`). | `MP-010`, `MP-015`, `MP-057` |
| **React Router** | Official (`PDF §4.1`, `§10`) + Approved (`DEC-012`) | Declarative SPA routing and protected route wrappers for staff and demo navigation. | `REQ-FE-001`, `REQ-M1-006`, `REQ-UI-001`–`014` | Requires Vercel `vercel.json` fallback rewrite (`/(.*) -> /index.html`) in production (`MP-060`). | `MP-015`, `MP-016`, `MP-060` |
| **Axios** | Official Option (`PDF §4.1`) + Approved (`DEC-012`) | HTTP client with interceptors for consistent auth header/credential attachment, centralized error normalization, and timeout handling. | `REQ-FE-001`, `REQ-FE-004`, `REQ-TEST-003` | Extra dependency vs. native `fetch`, justified by cleaner interceptor & error handling. | `MP-015`, `MP-016`, `VER-01` |
| **Recharts** | Official Option (`PDF §4.1`) + Approved (`DEC-012`) | Composable React chart components for all 6 required dashboard charts (`M7`) and campaign visuals (`M6`). | `M6`, `M7` (`REQ-FE-001`, `REQ-M7-002`) | Responsive container sizing needs explicit testing on smaller viewports (`MP-057`). | `MP-015`, `MP-046`, `MP-057` |
| **Lucide React** | Approved (`DEC-012` / `UD-11`) | Lightweight tree-shakable icon library for consistent B2B SaaS UI iconography. | `REQ-USA-001`, `REQ-USA-005` | Visual enhancement only; must include accessible labels/text for interactive controls. | `MP-010`, `MP-015`, `MP-057` |
| **Node.js + Express.js + REST APIs** | Official (`PDF §4.2`, `§9`) + Approved (`DEC-012`) | Core backend runtime and HTTP framework supporting layered modular monolith (`app.js`/`server.js`) and REST endpoints. | All backend modules `M1–M8` (`REQ-BE-001`–`004`, `REQ-API-001`–`004`) | Single-threaded event loop requires non-blocking async DB/aggregation queries; Node `v24.12.0` package compatibility unverified (`VER-01`). | `MP-013`, `VER-01` |
| **Mongoose + MongoDB Atlas** | Official (`PDF §4.2–4.3`, `§8`) + Confirmed (`DEC-008`, `DEC-012`) | Schema modeling, validation, refs, timestamps, indexes, aggregation pipelines, and managed cloud database hosting across all 9 collections. | `REQ-DB-001`–`012`, `M1–M8`, `REQ-M7-004` | Free cluster limits (`512 MB`, `500` connections, `100` ops/sec, `10 GB/7d`, `30-day` auto-pause, no network peering) and live connectivity/transaction behavior unverified (`VER-02`). | `MP-007`, `MP-014`, `VER-02`, `MP-060` |
| **JWT + bcrypt** | Official (`PDF §4.2`, `§6 M1`) + Approved (`DEC-012`) | Verifiable authentication tokens (`UD-03` pending) and salted adaptive password hashing (`REQ-SEC-001`). | `M1`, `REQ-M1-004`, `REQ-M1-005`, `REQ-M8-006` | Originally issued JWT claims cannot be trusted permanently when users are disabled/deleted or roles change (`MP004-R03`; lifecycle/revocation strategy pending `UD-02`/`UD-03`); `bcrypt` cost factor must stay balanced for Render Free `0.1 CPU`. | `MP-006`, `MP-017`, `MP-055` |
| **Zod** | Approved (`DEC-012` / `UD-11`) | Declarative request schema validation at Express trust boundaries, enforcing types, enums, lengths, and stripping unexpected fields against mass assignment. | `REQ-SEC-003`, `REQ-REL-002`, `REQ-M4-007` | Duplicates some structural rules alongside Mongoose schemas, but catches malformed/malicious payloads before reaching services or DB. | `MP-008`, `MP-013`, `VER-01` |
| **Helmet + express-rate-limit** | Approved (`DEC-012` / `UD-11`) | Standard HTTP security headers and brute-force / public tracking flood protection (`429`). | `REQ-SEC-006`, `REQ-M4-007` | Default in-memory rate-limit store resets on Render spin-down/restart and is single-instance only (`MP-055`). | `MP-013`, `MP-034`, `MP-055` |
| **Socket.IO** | Official (`PDF §4.4`, `§6 M8`) + Approved (`DEC-012`) | Authenticated real-time notification push to staff dashboard rooms with automatic reconnection fallback. | `M8` (`REQ-M8-004`, `REQ-M8-006`–`008`) | Connections close on Render spin-down/deploy and must enforce current access on permission changes (`MP004-R03`); must pair with MongoDB `Notifications` history (`GET /api/notifications`). | `MP-052`, `MP-053`, `MP-062` |
| **dotenv** | Approved (`DEC-012` / `UD-11`) | Loads local `.env` environment variables cleanly while keeping secrets out of Git. | `REQ-SEC-005` | Local dev convenience; production platforms (Render/Vercel) inject env vars directly via dashboard settings. | `MP-013`, `MP-060` |
| **Postman + Vitest + Supertest** | Official (`PDF §14` Postman) + Approved (`DEC-012` Vitest/Supertest) | Independent manual/collection API verification per module before React integration (`Postman`), plus fast automated unit & HTTP integration tests (`Vitest` + `Supertest`). | `REQ-API-005`, `REQ-TEST-001`–`005`, `REQ-DEL-005` | Vitest + CommonJS/ESM interop with Express/Mongoose on Node `v24.12.0` must be verified during `MP-013`/`MP-015` (`VER-01`). | `MP-013`, `MP-015`, `MP-058`, `VER-01` |
| **Git + GitHub** | Official (`PDF §4.4`, `§15`) + Approved (`DEC-012`) | Single-repo version control, checkpoint gating (`DEC-004`), and final source deliverable (`REQ-DEL-001`). | `REQ-GIT-001`–`005`, `REQ-DEL-001` | Local-only PDF (`DEC-003`) and `.env` secrets must remain strictly excluded via `.gitignore`. | Ongoing (`MP-001`–`MP-065`) |
| **Vercel + Render + MongoDB Atlas** | Approved (`DEC-012` / `UD-11`) | Hosted production deployment for two React SPAs, one Express/Socket.IO backend, and managed MongoDB. | `REQ-DEP-001`–`003`, `REQ-DEL-007` | Free-tier cold starts, spin-down stopping background timers (no guaranteed on-time reminders while asleep), Atlas Free limits (`30-day` auto-pause), Vercel Hobby non-commercial terms, and live config remain unverified until `MP-060`–`MP-062` (`VER-03`). | `MP-060`–`MP-062` |

---

## 5.13 Architecture Risks, Provisional Mechanisms, and Open Decisions

### Architecture & Operational Risks

| Risk ID | Risk Description | Severity | Mitigation Strategy | Verification Requirement & Assigned Task |
|---|---|---|---|---|
| **ARCH-R01** | Render Free web service 15-minute spin-down stops in-process reminder sweeps and closes active Socket.IO connections (`MP004-R05`). Catch-up sweeps cannot guarantee on-time reminder generation while the backend is asleep. | Medium | Persist `Notifications` in MongoDB before Socket.IO emit for reliable recovery; design provisional `UD-09` reminder catch-up (`startup` / `periodic` / `request`) with provisional `dedupeKey` so missed reminders are generated upon wake without duplicates while disclosing non-guaranteed on-time execution during sleep; enable Socket.IO reconnect + `GET /api/notifications` resync. *(No paid tier or external cron adopted without approval.)* | `MP-009` (`UD-09` design), `MP-051`–`MP-053` (catch-up, dedupe & reconnect tests), `MP-062` (live `VER-03` production verification). |
| **ARCH-R02** | Render ~1-minute cold starts cause initial API/demo delays or client timeouts during evaluation/demonstration (`REQ-DEL-007`, `REQ-DEL-009`). | Medium | Configure clear loading states and sensible Axios timeouts/retry feedback; verify `/health` endpoint and pre-warm Render/Atlas before demonstration (`MP-062`, `MP-064`). *(Runtime latency unverified: `VER-03`.)* | `MP-057`, `MP-062`, `MP-064`. |
| **ARCH-R03** | Node.js `v24.12.0` / npm `11.2.0` compatibility issues with selected packages (`Mongoose`, `bcrypt`, `Socket.IO`, `Vitest`, `Zod`, `Vite`, `Tailwind`) (`VER-01`). | Low–Medium | Verify package installation, native bindings (e.g., `bcrypt` vs `bcryptjs` fallback only if needed and approved), and test runner execution during initialization. | `VER-01` in `MP-013`, `MP-015`. |
| **ARCH-R04** | MongoDB Atlas Free cluster constraints (`512 MB` storage, `500` connections, `100` ops/sec, `10 GB/7d` transfer, shared Render regional outbound CIDRs vs IP Access List, `30-day` inactivity auto-pause, unverified transaction support) (`VER-02`). | Medium | Size Mongoose connection pool conservatively; configure Render regional outbound CIDRs in Atlas IP Access List (`MP-060`); verify cluster is unpaused prior to demo; verify Atlas M0 transaction/index behavior in `MP-014`. | `VER-02` in `MP-014`; deployment network & `VER-03` check in `MP-060`, `MP-062`. |
| **ARCH-R05** | Cross-origin auth friction between `*.vercel.app` frontends and `*.onrender.com` backend if `HttpOnly` cookies are chosen under `UD-03`, or Vercel Hobby non-commercial policy constraints. | Medium | Explicitly evaluate cross-origin cookie/CSRF behavior vs Bearer JWT trade-offs during `UD-03` resolution; keep deployment strictly scoped to non-commercial educational demonstration (`Terms of Service | Vercel` §4). | `MP-006`, `MP-008`, `MP-017`, `MP-022`, `MP-060`, `MP-062` (`VER-03`). |
| **ARCH-R06** | Partial failure or concurrency corruption in activity-to-intent processing (`MP004-R02`): e.g., activity persistence succeeds and backend crashes before intent score update or high-intent notification completes, and client retry hits duplicate detection that falsely returns success without recovering missing side effects; or concurrent events overwrite scores; or public ack falsely claims completion. | High | Enforce all 8 `MP004-R02` architectural invariants (exact-once eligible contribution, non-suppression of unfinished processing, concurrency-safe updates, detectable/recoverable partial failures, consistent high-intent alerts, REST notification recovery, honest public ack semantics) via candidate approaches under `UD-06` (**transaction-based consistency**, **recoverable processing states**, or **idempotent recomputation** — exact design deferred to `MP-007` and `MP-009`). | `MP-007`, `MP-009` (`UD-06`), **`MP-037`** (scoring integration & hooks), **`MP-039`** (crash/retry recovery, unfinished non-suppression, concurrency & boundary tests), **`MP-053`** (high-intent alert consistency & REST recovery after failed emit). |
| **ARCH-R07** | External database design submission gate (`UD-14`) or submission timeline inconsistency (`UD-12`) misunderstood during execution. | Medium | Revisit `UD-14` explicitly during `MP-007` before passing the DB gate; clarify `UD-12` prior to `MP-060` without inventing dates. | `MP-007` (`UD-14`), prior to `MP-060` (`UD-12`). |
| **ARCH-R08** | Stale JWT role claims or active Socket.IO sessions continuing to grant access after a user is disabled/deleted, role changes, company/lead assignments change, or credentials expire/revoke (`MP004-R03`). | Medium | Enforce current account status, current role, current assignment scope, and credential validity on both protected REST APIs and Socket.IO handshake/delivery boundaries rather than treating an initial JWT or open socket as permanent authorization; finalize concrete lookup/revocation/socket-disconnect mechanisms under `UD-01`–`UD-03`. | `MP-006`, `MP-008` (`UD-01`–`UD-03`), `MP-017`, `MP-018`, `MP-022`, `MP-052`, **`MP-053`**, `MP-055`. |

### Approved Decisions (`DEC-012`) vs. Project Scope Assumptions vs. Provisional Design (`MP004-R04`)

To prevent unresolved proposals from being mistaken for developer-approved requirements:

- **Explicitly Approved in `DEC-012`**: Three-tier modular monolith architecture, two React Vite SPAs (`frontend/`, `demo-website/`), one Express backend (`backend/`), MongoDB Atlas (`DEC-008`, `DEC-012`), JavaScript, single GitHub repository, approved library list, and Vercel/Render/Atlas hosting candidates (with `VER-01`–`VER-03` pending).
- **Project Scope Assumption (Not a `DEC-012` Claim)**: Single-business Jewellery ERP scope (`PDF §2` and absence of a multi-tenant requirement); multi-tenancy or scope expansion remains unauthorized without developer approval.
- **Explicitly Provisional Mechanisms (Pending Assigned Tasks)**:

| Provisional Mechanism / Rule | Status | Pending Decision / Task Owner |
|---|---|---|
| Unique `eventId` strategy | Provisional | `UD-06` (`MP-007`, `MP-009`, `MP-034`) |
| Unique indexes for proposed deduplication fields (`eventId`, `dedupeKey`, etc.) | Provisional | `UD-06`, `UD-09` (`MP-007`) |
| Notification `dedupeKey` | Provisional | `UD-09` (`MP-007`, `MP-009`, `MP-051`) |
| Startup, periodic, or request-triggered reminder processing | Provisional | `UD-09`, `CL-05` (`MP-009`, `MP-051`) |
| Specific JSON response envelope (`{ success, data, meta }` / error shape) | Provisional | `REQ-API-003` (`MP-008`) |
| Detailed lead stage transition sequences (beyond the 7 PDF stage names) | Provisional | `UD-07` (`MP-009`) |
| Proposed `managerId` or assignment fields (`assignedTo`, etc.) | Provisional | `UD-02`, `UD-04` (`MP-006`, `MP-007`) |
| Specific field-level database relationships not yet approved (e.g., nullable `companyId`, `targetCompanySizes`, polymorphic notification refs, `Companies`/`Leads` `1:N` `Tasks`) | Provisional / Preliminary | `MP-007` (`UD-02`, `UD-04`, `UD-05`, `UD-07`, `CL-02`) |
| Snapshot vs. dynamic campaign membership (`CampaignAccounts`) | Provisional | `UD-08` (`MP-007`, `MP-009`) |
| Campaign attribution and target achievement rules | Provisional | `UD-08` (`MP-009`, `MP-040`, `MP-042`) |
| Visitor identity linking and repeated-visit semantics | Provisional | `UD-05` (`MP-009`, `MP-033`) |

### Preserved Open Decisions & Issues Register Alignment

All unresolved decisions and open issues remain explicitly preserved without silent assumptions:

- **`UD-11` (Application Topology, Libraries & Hosting)**: **Partially Resolved via `DEC-012`** (three-tier modular monolith, two React Vite SPAs + one Express backend + MongoDB Atlas, JavaScript, single repo, approved package list, Vercel/Render/Atlas hosting targets). **Unverified `UD-11` technical details remain explicitly open**:
  - Package versions & Node `v24.12.0` compatibility → **`VER-01` (`MP-013`, `MP-015`)**
  - MongoDB Atlas connectivity & transaction/index behavior → **`VER-02` (`MP-014`)**
  - Live Vercel/Render/Atlas hosting feasibility, CORS/Socket.IO `wss://`, SPA rewrites, and free-tier demo reliability → **`MP-060`–`MP-062`** (with `UD-03` cross-origin impact checked in `MP-006`/`MP-008` and `UD-09` spin-down impact checked in `MP-009`).
- **`UD-13` (Optional AI Entry Gate)**: **Resolved via `DEC-008`** (permitted only after `MP-065` Approved + explicit developer authorization; `REQ-AI-006` conditional mandatory if any AI is implemented).
- **`UD-01`–`UD-10` & `CL-01`–`CL-07`**: **Design Policies Approved (`DEC-014`–`DEC-036`)** across `MP-006`–`MP-009` (implementation and verification pending Phases 05–13; `VER-02` mandatory transaction verification in `MP-014` with no silent unverified fallback per `DEC-036`).
- **`UD-12`**: Preserved **Pending Developer Clarification (Inconsistency Unresolved)** — `14 Dec 2026` submission deadline vs `15–18 Dec 2026` assessment window & "aptitude assessment first" (`prior to MP-060`).
- **`UD-14`**: Preserved **Externally Unconfirmed (`DEC-031`, `DEC-036`)** — internal `MP-007` database design approval (`REQ-DB-012`) is complete, but external/course-portal submission (`REQ-DB-001`) remains externally unconfirmed and internal approval does not establish external submission.
- **Open Issue & Verification IDs**: `HYG-05` (`README.md` expansion in `MP-063`), `SEC-01` (ongoing secret vigilance / `MP-055`), `VER-01` (`MP-013`/`MP-015`), `VER-02` (`MP-014` mandatory TX check), `VER-03` (`MP-060`–`MP-062`). Phase 02 review findings `MP004-R01`–`MP004-R06`, `MP005-R01`, `MP006-R01`–`R03`, `MP007-R01`–`R02`, `MP008-R01`, and `MP009-R01`–`R03` are **Closed (Reviewed & Approved)**.

### Mandatory Implementation Safeguards (`SAFE-01`–`SAFE-07` — Open for Implementation & Verification)

> [!IMPORTANT]
> The following safeguards are **approved design controls** registered in `Phase 02-G01` (`DEC-032`). They remain **open for implementation and verification** in Phases 04–12 and are **not** yet implemented or tested.

| ID | Mandatory Safeguard Requirement | Verification Tasks |
|---|---|---|
| `SAFE-01` | Atomic visitor-to-company binding prevents simultaneous conflicting associations. | `MP-033`, `MP-034` |
| `SAFE-02` | Immutable event fingerprint preserves valid retries after anonymous activity linking. | `MP-034`, `MP-039` |
| `SAFE-03` | Failed transaction handlers cannot overwrite activities completed by another worker. | `MP-037`, `MP-039` |
| `SAFE-04` | Expired or revoked socket sessions cannot receive notifications through shared user rooms. | `MP-052`, `MP-053` |
| `SAFE-05` | Explicit `recordType: 'user'` filtering excludes settings documents; generic Mongoose middleware alone is insufficient. | `MP-014`, `MP-017`, `MP-020` |
| `SAFE-06` | Reminder catch-up handles due dates passed during backend inactivity or explicitly defines missed-reminder behavior. | `MP-051`, `MP-053` |
| `SAFE-07` | Preserve `Decimal128` monetary precision through aggregation and API serialization. | `MP-029`, `MP-045` |

---

## 5.14 Architecture Traceability

This traceability matrix connects every mandatory module, role/RBAC domain, application page, database collection, non-functional/engineering area, deliverable, evaluation criterion, and deferred AI extension (`182` total `REQ-*` IDs across the `65`-task roadmap) to MarketPulse's HLD components without marking unimplemented application features as implemented or tested.

| Architecture Domain / Module | High-Level System Components | Mapped `REQ-*` IDs | Implementation Tasks | Verification Tasks | Open Decisions / Issues |
|---|---|---|---|---|---|
| **M1 — Authentication & User Management** | Auth & RBAC Component, Express Backend, MarketPulse Frontend (`Login`, `Register`, `User Management`, `Profile`), `Users` Collection | `REQ-M1-001`–`012` | `MP-006`–`MP-008`, `MP-016`–`MP-021` | `MP-017`/`020`/`021` (Postman), `MP-022`, `MP-055`, `MP-057`, `MP-058` | `UD-01`, `UD-02`, `UD-03`, `CL-01`, `CL-06`, `CL-07` |
| **M2 — Company & Account Management** | Company Management Module (`M2`), MarketPulse Frontend (`Companies`, `Company Details`), `Companies` Collection | `REQ-M2-001`–`011` | `MP-007`, `MP-008`, `MP-023`–`MP-025`, `MP-038` | `MP-023` (Postman), `MP-026`, `MP-036`, `MP-038`, `MP-055`, `MP-056`, `MP-058` | `UD-02`, `UD-04` |
| **M3 — Contact & Lead Management** | Contact & Lead Module (`M3`), Notification Component (`M8`), MarketPulse Frontend (`Contacts`, `Leads`, `Company Details`), `Contacts` & `Leads` Collections | `REQ-M3-001`–`010` | `MP-007`–`MP-009`, `MP-027`–`MP-030`, `MP-034` | `MP-027`/`029` (Postman), `MP-031`, `MP-036`, `MP-044`, `MP-055`, `MP-058` | `UD-02`, `UD-07`, `CL-03`, `CL-04` |
| **M4 — ERP Demo Website & Activity Tracking** | ERP Demo Website (`demo-website/`), Activity Tracking Module (`M4`), `Activities` Collection | `REQ-M4-001`–`009` | `MP-007`–`MP-009`, `MP-012`, `MP-025`, `MP-032`–`MP-035`, `MP-063`, `MP-064` | `MP-034` (Postman), `MP-036`, `MP-039`, `MP-055`, `MP-058`, `MP-065` | `UD-05`, `UD-06`, `CL-04` |
| **M5 — Buying Intent Scoring Engine** | Intent Scoring Module (`M5`), `M4` Integration Hook, Notification Component (`M8`), MarketPulse Frontend (`Companies`, `Company Details`), `Companies` & `Activities` | `REQ-M5-001`–`008` | `MP-007`, `MP-009`, `MP-023`–`MP-025`, `MP-034`, `MP-037`, `MP-038` | `MP-026`, `MP-037` (integration/hooks), `MP-039` (crash/retry recovery/bounds/concurrency/dedupe), `MP-053` (high-intent alert consistency), `MP-055`, `MP-058` | `UD-06` |
| **M6 — Marketing Campaign Management** | Campaign Module (`M6`), Notification Component (`M8`), MarketPulse Frontend (`Campaigns`, `Campaign Details`), `Campaigns` & `CampaignAccounts` | `REQ-M6-001`–`007` | `MP-007`–`MP-009`, `MP-040`–`MP-042` | `MP-040`/`042` (Postman), `MP-043`, `MP-055`, `MP-058` | `UD-08`, `CL-02` |
| **M7 — Dashboard & Analytics** | Analytics Module (`M7`), MarketPulse Frontend (`Dashboard` + Recharts), Database Access Layer (Aggregations across 6+ collections) | `REQ-M7-001`–`006` | `MP-008`, `MP-009`, `MP-044`–`MP-047` | `MP-044`/`045` (Postman), `MP-048`, `MP-055`, `MP-056`, `MP-058` | `UD-02`, `UD-07`, `UD-10` |
| **M8 — Tasks & Real-Time Notifications** | Task Management (`M8`), Notification & Socket.IO Component (`M8`), Provisional Reminder Sweep (`UD-09`), MarketPulse Frontend (`Tasks`, `Notifications`), `Tasks` & `Notifications` | `REQ-M8-001`–`008` | `MP-007`–`MP-009`, `MP-049`–`MP-052` | `MP-049`/`051` (Postman), `MP-053` (recovery/isolation/high-intent alerts), `MP-055`, `MP-058` | `UD-08`, `UD-09`, `CL-05` |
| **Roles & RBAC (4 Internal Roles + External Visitor)** | Auth & RBAC Middleware, MarketPulse Frontend (Role-Aware Nav), ERP Demo Website (Visitor Isolation) | `REQ-ROLE-001`–`005`, `REQ-RBAC-001`–`004` | `MP-006`, `MP-017`, `MP-018`, `MP-020`, `MP-032`, `MP-033` | `MP-022`, `MP-026`, `MP-031`, `MP-036`, `MP-043`, `MP-048`, `MP-055` | `UD-01`, `UD-02`, `CL-01` |
| **13 Application Pages + Demo Site & Wireframes** | MarketPulse Frontend (2 Public Auth + 11 Protected Pages), ERP Demo Website (5 Pages + Brochure) | `REQ-UI-001`–`015` | `MP-011`, `MP-012`, `MP-016`, `MP-019`–`MP-052` | `MP-011`, `MP-012`, `MP-022`–`MP-057`, `MP-065` | `UD-01`, `CL-01` |
| **9 Database Collections & DB Gate** | Database Access Layer (Mongoose ODM + MongoDB Atlas: `Users`, `Companies`, `Contacts`, `Leads`, `Activities`, `Campaigns`, `CampaignAccounts`, `Tasks`, `Notifications`) | `REQ-DB-001`–`012` | `MP-007`, `MP-014`, `MP-017`–`MP-051` | `MP-007`, `MP-013`, `MP-014`, `MP-056`, `MP-059`, `MP-065` | `UD-14`, `VER-02` |
| **Frontend, Backend & REST API Architecture** | Presentation Tier (`frontend/`, `demo-website/`), Application Tier (`backend/` modular monolith, REST APIs, error handling) | `REQ-FE-001`–`006`, `REQ-BE-001`–`004`, `REQ-API-001`–`005` | `MP-004`, `MP-005`, `MP-008`, `MP-013`–`MP-058`, `MP-063` | Per-module Postman, `MP-054`, `MP-055`, `MP-057`–`MP-059`, `MP-065` | `UD-03`, `UD-11` (`DEC-012` + `VER-01`), `CL-06` |
| **Non-Functional Quality & Security** | Cross-Cutting Security, Validation, Rate Limiting, Indexing, Pagination, Error Handling, Responsive UI | `REQ-SEC-001`–`007`, `REQ-PERF-001`–`004`, `REQ-REL-001`–`005`, `REQ-USA-001`–`005` | `MP-002`, `MP-007`, `MP-010`, `MP-013`–`MP-060` | `MP-002`, `MP-022`, `MP-039`, `MP-054`–`MP-058`, `MP-065` | `UD-02`, `UD-03`, `UD-06`, `SEC-01` |
| **Testing, Deployment, GitHub, Planning, E2E & Deliverables** | Postman Suite, Vitest + Supertest, Vercel (x2) + Render + Atlas, GitHub Repo (`docs/`, `postman/`, `screenshots/`, `README.md`) | `REQ-TEST-001`–`005`, `REQ-DEP-001`–`003`, `REQ-GIT-001`–`005`, `REQ-DEL-001`–`009`, `REQ-PLAN-001`, `REQ-E2E-001`, `REQ-EVAL-001`–`009` | `MP-001`–`MP-065` | `MP-001`–`MP-004`, Per-module Postman, `MP-054`–`MP-065` | `UD-11` (`DEC-012` + `VER-03` hosting checks), `UD-12`, `HYG-05` |
| **Optional AI Extensions (Deferred)** | Post-`MP-065` Isolated Optional AI Layer (Explicitly Outside Mandatory Runtime) | `REQ-AI-001`–`006` | `MP-AI-001`–`MP-AI-006` (deferred) | `MP-AI-006` (mandatory if any optional AI implemented) | `UD-13` Resolved (`DEC-008`) |
