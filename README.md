# MarketPulse

**B2B Sales & Marketing Intelligence Platform**

*Build. Analyze. Prioritize. Convert.*

![React](https://img.shields.io/badge/React-19.3.1-149ECA?logo=react&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-24.12.0-339933?logo=node.js&logoColor=white) ![Express](https://img.shields.io/badge/Express-5.3.0-404040?logo=express&logoColor=white) ![MongoDB](https://img.shields.io/badge/MongoDB-Replica_Set-47A248?logo=mongodb&logoColor=white) ![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8.4-252525?logo=socketdotio&logoColor=white) ![Tests](https://img.shields.io/badge/Vitest-75%2F75_Passing-22C55E) ![Phase](https://img.shields.io/badge/Roadmap-59%2F65_Tasks_(90.77%25)-2563EB) ![Deployment](https://img.shields.io/badge/Cloud_Deployment-Paused-lightgrey)

MarketPulse is an educational full-stack B2B account-based marketing (ABM) and sales intelligence platform developed for the Demandbase SDE Intern project assessment. It unifies account management, contact and lead pipelines, website activity tracking, deterministic buying-intent scoring, campaign attribution, role-scoped analytics, tasks, and real-time notifications inside a single modular monolith.

The repository also includes **JewelERP**, a separate fictional jewellery ERP product website (`demo-website/`) that generates simulated buyer-engagement events for MarketPulse. MarketPulse is inspired by B2B go-to-market workflows and is **not** an official Demandbase product, endorsement, or commercial replica.

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement and Proposed Solution](#problem-statement-and-proposed-solution)
- [Key Features and Mandatory Modules](#key-features-and-mandatory-modules)
- [User Roles and Permissions](#user-roles-and-permissions)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture and Business Workflow](#system-architecture-and-business-workflow)
- [Buying-Intent Scoring Engine](#buying-intent-scoring-engine)
- [Lead Pipeline and Campaign Attribution](#lead-pipeline-and-campaign-attribution)
- [Dashboard KPIs and Analytics Datasets](#dashboard-kpis-and-analytics-datasets)
- [Tasks and Real-Time Notifications](#tasks-and-real-time-notifications)
- [MongoDB Database Design and Relationships](#mongodb-database-design-and-relationships)
- [REST API Overview](#rest-api-overview)
- [Repository Folder Structure](#repository-folder-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Install Dependencies](#2-install-dependencies)
  - [3. Local MongoDB Replica-Set Setup](#3-local-mongodb-replica-set-setup)
  - [4. MongoDB Atlas Alternative Setup](#4-mongodb-atlas-alternative-setup)
  - [5. Environment Variable Configuration](#5-environment-variable-configuration)
  - [6. Demo Account Initialization and Realistic Seeding](#6-demo-account-initialization-and-realistic-seeding)
  - [7. Running All Three Applications Locally](#7-running-all-three-applications-locally)
- [Application Usage Guide](#application-usage-guide)
- [Testing and Quality Verification](#testing-and-quality-verification)
- [Security and Performance](#security-and-performance)
- [Troubleshooting](#troubleshooting)
- [Deployment Status and Roadmap](#deployment-status-and-roadmap)
- [Known Limitations and Future Enhancements](#known-limitations-and-future-enhancements)
- [Project Documentation](#project-documentation)
- [Author and Acknowledgements](#author-and-acknowledgements)
- [License](#license)

---

## Project Overview

MarketPulse consists of **two separate React frontend applications** communicating with **one shared Node.js/Express modular monolith backend** backed by a **MongoDB replica set**:

| Application | Directory | Default Local URL | Purpose |
|---|---|---|---|
| MarketPulse Internal App | `frontend/` | `http://localhost:5173` | Staff workspace for CRM, intent intelligence, campaigns, analytics, tasks, and notifications |
| JewelERP Public Website | `demo-website/` | `http://localhost:5174` | Fictional jewellery ERP marketing site generating live visitor engagement events |
| MarketPulse Backend API | `backend/` | `http://localhost:5000` | REST API, JWT/RBAC enforcement, intent scoring, aggregations, reminder jobs, and Socket.IO |

---

## Problem Statement and Proposed Solution

### Problem Statement

B2B sales and marketing teams selling specialized enterprise software—such as an ERP suite for jewellery manufacturers, wholesalers, and retailers—often struggle with fragmented customer data across disconnected spreadsheets, website analytics, campaign reports, and follow-up reminders. Without a unified view of account engagement, teams cannot easily identify high-intent buyers, prioritize outbound sales effort, prevent duplicate or conflicting assignments, or measure campaign ROI accurately.

### Proposed Solution

MarketPulse connects CRM account records directly to website engagement signals:

1. **Public Engagement Capture**: Visitors browse JewelERP (`demo-website/`), optionally select a simulated demo company identity or submit an enquiry form, and trigger validated tracking events.
2. **Deterministic Intent Scoring**: The backend processes unique events inside MongoDB transactions, computes an explainable 0–100 intent score, classifies accounts (`Low`, `Medium`, `High`), and raises deduplicated alerts.
3. **Role-Scoped Execution**: Sales and marketing teams act on shared, database-backed intelligence—converting enquiries to leads, managing a 7-stage pipeline, running targeted campaigns, tracking tasks, and reviewing role-scoped KPIs.

---

## Key Features and Mandatory Modules

MarketPulse implements all **eight mandatory functional modules** specified for the project:

| Module | Name | Implemented Capabilities |
|---|---|---|
| **M1** | Authentication & User Management | Public `Sales Representative` registration, login, single-session/all-session logout, profile (`name`/`phone`) and password management, bcrypt hashing, 30-min Bearer JWT (`sessionStorage`), server-side session revocation, and Admin user/settings management |
| **M2** | Company & Account Management | Company CRUD, Admin soft archival (`isArchived`), search, industry/location/size/status filters, intent/revenue sorting, server-side pagination (`limit <= 50`), representative assignment with transaction guards, and Company Details view |
| **M3** | Contact & Lead Management | Company-linked contacts with unique `(companyId, email)` per company, 7-stage sales pipeline, responsive Kanban board (with per-stage `Load more`) and Table views, lead notes, follow-up dates, and enquiry-to-lead conversion |
| **M4** | Website Activity & Visitor Tracking | 5-page JewelERP public site + PDF brochure download, HMAC-signed `visitorToken`, atomic visitor-to-company binding, 30-minute inactivity `Repeated Visit` detection, and Company Activity Timeline |
| **M5** | Buying-Intent Scoring Engine | Event-driven transactional scoring, 6 weighted event types capped at 100, intent classification, score breakdown, idempotent retry handling, and background recovery sweep (`intentRecovery.job.js`) |
| **M6** | Marketing Campaign Management | Campaign CRUD (`Draft`, `Active`, `Completed`), multi-criteria audience targeting (`industry`, `location`, `minIntent`, `targetCompanySizes`), snapshot `CampaignAccounts` locking, `campaignId` attribution, and conversion analytics |
| **M7** | Analytics Dashboard | 8 role-scoped KPIs and 6 MongoDB aggregation chart datasets rendered with Recharts, IST calendar-month grouping, `Decimal128` INR precision, and zero-denominator safety |
| **M8** | Tasks & Real-Time Notifications | Task CRUD (`Pending`, `In Progress`, `Completed`, computed `Overdue`), 24-hour configurable reminder sweep (`reminder.job.js`) with startup catch-up, 5 persistent notification types, and authenticated Socket.IO delivery |

---

## User Roles and Permissions

Backend authorization is deny-by-default and authoritative on every protected REST endpoint and Socket.IO connection. Hiding UI controls is never treated as a security boundary.

| Capability | Admin | Sales Manager | Sales Representative | Marketing Manager |
|---|---|---|---|---|
| **Companies / Accounts** | Full organization CRUD, assign, archive | View team + unassigned; create/update/assign within team | View and manage assigned companies only | Read-only targeting-safe fields |
| **Contacts & Leads** | Full organization access | Team-scoped contacts & leads; reopen `Lost` leads; reassign within team | Assigned leads & company contacts; create/update notes & follow-ups | Restricted |
| **Campaigns** | Full campaign & audience management | Restricted | Restricted | Full campaign & audience management |
| **Dashboard Analytics** | Organization-wide KPIs & all 6 charts | Team-scoped KPIs & charts (`managerId` boundary) | Personal-scoped KPIs & charts | Marketing-safe aggregates only (`null` / `[]` for restricted sales metrics) |
| **Tasks** | Full organization access | Team tasks; delete/reassign within team | Assigned / approved self-assigned tasks | Restricted |
| **Notifications** | Own recipient-scoped alerts | Own recipient-scoped alerts | Own recipient-scoped alerts | Own recipient-scoped alerts |
| **User & System Settings** | Full user CRUD, roles, status, system settings | Restricted `team-reps` lookup | Restricted | Restricted |

> [!NOTE]
> Public JewelERP visitors are **not** internal staff users. Public staff registration (`/api/auth/register`) creates `Sales Representative` accounts only; the initial `Admin` account is provisioned via CLI seeding.

---

## Application Screenshots

Live browser screenshot capture is currently **pending** (`VER-04` / `UI-01`): automated Chrome DevTools browser tooling in this environment is blocked (`DevToolsActivePort` `ENOENT`).

The documentation directory [`docs/screenshots/`](docs/screenshots/README.md) tracks the **17 recommended captures** across all four MarketPulse roles (Login, Admin/Manager/Rep/Marketing Dashboards, Companies, Company Details, Contacts, Leads Kanban & Table, Campaigns, Campaign Details, Tasks, Notifications, User Management) and JewelERP (Homepage and Product page). Screenshots will be added as optimized `.png` or `.webp` files after live browser capture without exposing tokens, passwords, or personal data.

---

## Technology Stack

Verified directly against `backend/package.json`, `frontend/package.json`, and `demo-website/package.json`:

| Layer | Technologies & Verified Versions |
|---|---|
| **Internal Frontend (`frontend/`)** | React `19.3.1`, Vite `8.4.2`, React Router `7.18.7`, Tailwind CSS `4.3.5`, Radix UI (`dialog`, `dropdown-menu`, `select`, `tooltip`), Recharts `3.11.3`, Lucide React `1.89.0`, Axios `1.22.0`, Socket.IO Client `4.8.4` |
| **Public Website (`demo-website/`)** | React `19.3.1`, Vite `8.4.2`, React Router `7.18.7`, Tailwind CSS `4.3.5`, Lucide React `1.89.0`, Axios `1.22.0` |
| **Backend (`backend/`)** | Node.js `24.12.0` (npm `11.2.0`), Express `5.3.0`, Mongoose `9.13.2`, Zod `4.6.7`, Socket.IO `4.8.4`, `bcrypt` `6.0.0`, `jsonwebtoken` `9.0.3`, `helmet` `8.3.0`, `cors` `2.8.6`, `express-rate-limit` `8.7.5`, `dotenv` `18.0.10` |
| **Database** | MongoDB Replica Set (`rs0` locally; MongoDB Atlas planned for production) with `Decimal128` monetary fields and multi-document ACID transactions |
| **Testing & QA** | Vitest `5.1.2`, Supertest `7.3.2`, Socket.IO Client `4.8.4`, ESLint `9.39.4`, Postman (Master collection: 86 requests) |

---

## System Architecture and Business Workflow

### System Architecture

MarketPulse uses a **three-tier modular monolith**: two decoupled React SPAs (`frontend/` and `demo-website/`) communicate over HTTPS/REST and authenticated WebSockets (Socket.IO) with a single Express backend organized into `routes → controllers → services → models`.

```mermaid
flowchart TD
  A["MarketPulse Internal App (React + Vite)"] -->|"REST API + Authenticated Socket.IO"| SEC["Security Middleware (Helmet, CORS, Rate Limits)"]
  B["JewelERP Public Website (React + Vite)"] -->|"Public Tracking REST APIs"| SEC
  SEC -->|"Public Auth"| AUTH_PUB["Validation (No Staff JWT)"]
  SEC -->|"Public Activity Ingestion"| ACT_PUB["Zod + Visitor Token + Rate Limit"]
  SEC -->|"Protected Staff APIs"| AUTH_PRIV["JWT AuthN + RBAC + Ownership AuthZ"]
  AUTH_PUB --> CTRL["Express Controllers"]
  ACT_PUB --> CTRL
  AUTH_PRIV --> CTRL
  CTRL --> SVC["Domain Services (Auth, CRM, Intent, Campaigns, Analytics, Tasks, Notifications)"]
  SVC --> DB[("MongoDB Replica Set (ACID Transactions)")]
  JOBS["Background Jobs (Intent Recovery & Task Reminders)"] --> SVC
  SVC -->|"Post-Commit Emit (Verified Sessions)"| SOCK["Socket.IO Server"]
  SOCK --> A
```

### End-to-End Business Workflow

1. **Account Setup**: Admin creates companies, contacts, and staff users (or seeds demo data) and assigns sales ownership.
2. **Campaign Targeting**: Marketing Manager creates a campaign, previews eligible companies, saves a `CampaignAccounts` snapshot, and activates the campaign.
3. **Public Engagement**: A JewelERP visitor selects a simulated demo company identity (or browses anonymously and links later via enquiry/selector) and interacts with pages or downloads the brochure.
4. **Activity Ingestion & Attribution**: The backend validates `eventId` idempotency, enforces 30-minute `Repeated Visit` rules, binds valid `campaignId` attribution within `[startDate, endDate]`, and persists the activity.
5. **Intent Scoring & Alerts**: Inside a MongoDB transaction, the intent engine updates the company's `intentScore` and `intentLevel`, and persists a deduplicated `HIGH_INTENT_COMPANY` notification when crossing `>= 70`.
6. **Lead Conversion & Pipeline**: Sales staff review company timelines, convert enquiries to leads (`POST /api/leads/from-enquiry/:activityId`), add notes, schedule follow-ups, and advance leads through the 7-stage pipeline.
7. **Tasks & Real-Time Delivery**: Linked tasks trigger `TASK_DUE_SOON` reminders; notifications are persisted in MongoDB before Socket.IO emission to verified active sessions.
8. **Analytics**: Managers and reps inspect live MongoDB aggregation KPIs and charts scoped to their role.

---

## Buying-Intent Scoring Engine

Intent scoring is **deterministic, rule-based, and backend-owned** (`backend/services/intent.service.js`). Client-supplied scores or weights are never accepted.

| Website Activity | Points | Notes |
|---|---:|---|
| `Homepage Visit` | +5 | Public landing page view |
| `Product Page Visit` | +10 | ERP modules & capabilities page |
| `Pricing Page Visit` | +20 | High-signal commercial tier view |
| `Brochure Download` | +15 | PDF brochure download action |
| `Contact Form Submission` | +30 | Demo / sales enquiry submission |
| `Repeated Visit` | +10 | Server-enforced after >= 30 minutes of session inactivity |

**Formula**:

```text
intentScore = min(100, sum of eligible processed activity points for the company)
```

| Score Range | Classification |
|---|---|
| `0 – 39` | `Low Intent` |
| `40 – 69` | `Medium Intent` |
| `70 – 100` | `High Intent` |

**Scoring Example**: A company completing one Homepage Visit (+5), Product Page Visit (+10), Pricing Page Visit (+20), Brochure Download (+15), and Contact Form Submission (+30) achieves **80 / 100 (`High Intent`)**.

- **Idempotency & Recovery**: Unique `eventId` UUIDs and immutable event fingerprints (`SAFE-02`) prevent duplicate retries from inflating scores, while `intentRecovery.job.js` (startup + 5-minute sweep) recovers any `pending_processing` or `failed_retryable` activities without overwriting completed work (`SAFE-03`).
- **Simulated Identity Disclaimer**: JewelERP uses an explicit simulated company selector and demo association form for educational demonstration; it does **not** perform commercial IP-to-company enrichment, and rule-based scoring is **not** a trained machine-learning model.

---

## Lead Pipeline and Campaign Attribution

### 7-Stage Lead Pipeline

Leads progress through seven controlled stages:

```text
New -> Contacted -> Qualified -> Proposal -> Negotiation -> Converted
                                                        \-> Lost (reopenable to Qualified by Admin / Sales Manager)
```

- `Converted` is strictly terminal.
- `Open Pipeline` includes `New`, `Contacted`, `Qualified`, `Proposal`, and `Negotiation`.
- Monetary `estimatedValue` uses `Decimal128` in INR (`SAFE-07`), and `Leads.sourceActivityId` has a partial unique index preventing duplicate concurrent enquiry-to-lead conversions (`409 ENQUIRY_ALREADY_CONVERTED`).
- `LeadsPage` supports both a responsive **Kanban** view (`GET /api/leads/kanban` with per-stage `Load more`) and a paginated **Table** view.

### Campaign Management and Attribution

- Campaigns follow `Draft -> Active -> Completed` lifecycle transitions.
- Targeting supports `targetIndustry`, `targetLocation`, `minIntent`, and `targetCompanySizes[]`.
- `CampaignAccounts` stores the audience snapshot; removing accounts is locked once a campaign becomes `Active`.
- Activities and converted leads attribute to an `Active` campaign when `campaignId` is explicitly supplied within `[startDate, endDate]`.
- Metrics (`DEC-033`, zero denominator returns `0`):
  - `campaignConversionRate = (converted attributed leads / total attributed leads) * 100`
  - `accountConversionRate = (distinct converted targeted companies / targeted companies) * 100`
- Reaching a campaign's target (`converted_leads` or `enquiries`) persists a deduplicated `CAMPAIGN_TARGET_REACHED` notification.

---

## Dashboard KPIs and Analytics Datasets

`GET /api/analytics/dashboard` computes live role-scoped metrics using MongoDB aggregation pipelines, UTC database timestamps, **IST (`Asia/Kolkata`)** calendar-month grouping, and **INR** currency formatting (`Decimal128` string precision).

### Eight Mandatory KPIs

| KPI | Definition |
|---|---|
| **Total Companies** | Active (non-archived) companies within the user's authorized scope |
| **Total Contacts** | Contacts belonging to authorized companies (`null` for Marketing Manager) |
| **Total Leads** | Leads within the user's authorized scope (`null` for Marketing Manager) |
| **High-Intent Accounts** | Authorized companies with `intentScore >= 70` |
| **Active Campaigns** | Campaigns in `Active` status (`null` for Sales Representative) |
| **Converted Leads** | Leads in `Converted` stage within authorized scope (`null` for Marketing Manager) |
| **Conversion Rate** | `(convertedLeads / totalLeads) * 100`, or `0` when `totalLeads === 0` |
| **Open Revenue Pipeline** | Sum of `estimatedValue` (`Decimal128`) across open stages (`New`..`Negotiation`) — *not* realized revenue |

### Six Analytics Chart Datasets

1. **Lead Status Distribution**: Count of authorized leads grouped by the 7 pipeline stages.
2. **Companies by Industry**: Count of authorized companies grouped by industry sector.
3. **Monthly Lead Generation**: Monthly lead volume grouped by IST calendar month (`YYYY-MM`).
4. **Campaign Performance**: Targeted companies, attributed enquiries, and converted leads per campaign.
5. **High-Intent Companies**: Top high-intent accounts (`intentScore >= 70`) with intent scores and company metadata.
6. **Sales Representative Performance**: Assigned leads, converted leads, and pipeline value per sales representative (scoped to team/org; empty `[]` for restricted roles).

---

## Tasks and Real-Time Notifications

- **Tasks**: Support `Pending`, `In Progress`, and `Completed` persisted states, linked to a `Company` and/or `Lead`. `Overdue` is computed dynamically for unfinished tasks whose `dueDate` is in the past.
- **Notifications**: Persisted in MongoDB before real-time emission, deduplicated via `dedupeKey`, and scoped strictly to `recipientId`. Five triggers are supported:
  - `HIGH_INTENT_COMPANY`
  - `LEAD_ASSIGNED`
  - `TASK_DUE_SOON`
  - `LEAD_STATUS_CHANGED`
  - `CAMPAIGN_TARGET_REACHED`
- **Reminder Job (`reminder.job.js`)**: Runs every 15 minutes with a configurable reminder window (default `24` hours, Admin-configurable `1–168` hours) and cursor-bounded startup catch-up (`SAFE-06`). Note: sleeping free-tier cloud instances cannot guarantee exact-time delivery while suspended.
- **Socket.IO (`sockets/index.js`)**: Authenticates JWTs on handshake, verifies active DB session status before every emit (`SAFE-04`), evicts revoked/expired sockets, and supports REST reconciliation on reconnect.

---

## MongoDB Database Design and Relationships

MarketPulse uses **9 MongoDB collections** with query-driven indexes and multi-document ACID transactions:

| Collection | Responsibility | Key Invariants & Indexes |
|---|---|---|
| `Users` | Staff accounts, embedded revocable `sessions` (cap 20), `managerId` hierarchy, and singleton `system_settings` doc | Unique normalized `email`; explicit `recordType: 'user'` filtering (`SAFE-05`) |
| `Companies` | Account firmographics, `assignedTo`, `isArchived`, `isDemoCompany`, `publicCompanyKey`, `intentScore` | Compound indexes for archival, revenue/intent sort, and demo keys |
| `Contacts` | Company-linked contact persons | Unique `(companyId, email)`; `REL-01` TX delete/move guard |
| `Leads` | 7-stage opportunities, `Decimal128` `estimatedValue`, notes, follow-ups, `sourceActivityId` | Partial unique `sourceActivityId`; `(assignedTo, status, createdAt)` index |
| `Activities` | Tracked JewelERP events, `eventId` UUID, `processingStatus`, and internal `visitor_binding` records | Unique `eventId`; partial unique `visitor_binding` (`SAFE-01`) |
| `Campaigns` | Targeting criteria, `[startDate, endDate]`, `status`, target goals | Status/date indexes; TX lifecycle guards |
| `CampaignAccounts` | Saved campaign-to-company audience memberships | Unique `(campaignId, companyId)`; locked once `Active` |
| `Tasks` | Work items linked to `Company`/`Lead`, `assignedTo`, `dueDate`, `status` | `(status, dueDate)` sweep index; TX association/assignee guards |
| `Notifications` | Recipient-scoped persistent alert history, `isRead`, `dedupeKey` | Unique `dedupeKey`; `(recipientId, isRead, createdAt)` index |

```mermaid
erDiagram
  USERS o|--o{ USERS : manages
  USERS o|--o{ COMPANIES : assigned_to
  COMPANIES ||--o{ CONTACTS : contains
  COMPANIES ||--o{ LEADS : has
  CONTACTS ||--o{ LEADS : relates_to
  USERS ||--o{ LEADS : owns
  COMPANIES o|--o{ ACTIVITIES : receives
  CAMPAIGNS ||--o{ CAMPAIGNACCOUNTS : targets
  COMPANIES ||--o{ CAMPAIGNACCOUNTS : belongs_to
  CAMPAIGNS o|--o{ LEADS : attributes
  CAMPAIGNS o|--o{ ACTIVITIES : attributes
  ACTIVITIES o|--o| LEADS : source_enquiry
  COMPANIES o|--o{ TASKS : linked_to
  LEADS o|--o{ TASKS : linked_to
  USERS ||--o{ TASKS : assigned_to
  USERS ||--o{ NOTIFICATIONS : receives
```

---

## REST API Overview

All API routes are mounted under `/api` (plus `/health`). Protected routes require `Authorization: Bearer <token>`. Responses follow `{ success: true, data, meta }` and `{ success: false, error: { code, message, details } }`.

| Prefix | Auth | Key Endpoints |
|---|---|---|
| `/health` | Public | `GET /health` (service & MongoDB readiness) |
| `/api/auth` | Public / JWT | `POST /register`, `POST /login`, `POST /logout`, `POST /logout-all`, `GET /me`, `PUT /profile`, `PUT /password` |
| `/api/users` | Admin / Manager | `GET /team-reps`, `GET /settings`, `PUT /settings`, `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| `/api/companies` | Staff JWT | `GET /`, `POST /`, `GET /:id`, `GET /:id/intent`, `PUT /:id`, `PATCH /:id/assign`, `DELETE /:id` |
| `/api/contacts` | Staff JWT | `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| `/api/leads` | Staff JWT | `GET /`, `GET /kanban`, `POST /`, `POST /from-enquiry/:activityId`, `GET /:id`, `PUT /:id`, `PATCH /:id/assign`, `POST /:id/notes`, `DELETE /:id` |
| `/api/activities` | Public / Staff | Public: `POST /demo-session`, `GET /demo-companies`, `POST /link-visitor`, `POST /` \| Staff: `GET /` |
| `/api/campaigns` | Admin / Marketing | `GET /target-companies`, `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST /:id/accounts`, `DELETE /:id/accounts/:companyId` |
| `/api/analytics` | Staff JWT | `GET /dashboard` |
| `/api/tasks` | Sales / Admin | `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| `/api/notifications` | Staff JWT | `GET /`, `PATCH /read-all`, `PATCH /:id/read` |

See [`docs/architecture/api-design.md`](docs/architecture/api-design.md) for full schemas, query parameters, and error codes.

---

## Repository Folder Structure

```text
MarketPulse/
├── backend/
│   ├── config/            # env.js (Zod validation), constants.js, db.js, cors.js
│   ├── controllers/       # HTTP request/response handlers
│   ├── jobs/              # seed.js, seedDemoUsers.js, seedDemoCompanies.js, seedDemoData.js, reminder & recovery jobs
│   ├── middleware/        # auth, rbac, validate, rateLimit, security, error, notFound
│   ├── models/            # 9 Mongoose schemas & index definitions
│   ├── routes/            # Express route definitions
│   ├── services/          # Core domain & transactional business logic
│   ├── sockets/           # Socket.IO server & pre-emit session verification
│   ├── tests/             # Vitest unit & integration suites (20 files)
│   ├── utils/             # decimal, jwt, password, response, logger helpers
│   ├── validators/        # Zod request schemas
│   ├── app.js             # Express app factory (decoupled from server startup)
│   ├── server.js          # HTTP + Socket.IO + job scheduler entrypoint
│   └── .env.example
├── frontend/              # MarketPulse internal React SPA (Vite port 5173)
│   ├── src/
│   │   ├── components/    # Shared UI (Radix Dialog/Select, DataTable, Card, etc.)
│   │   ├── context/       # Auth, Theme, Socket contexts
│   │   ├── features/      # Domain-specific modals & widgets
│   │   ├── layouts/       # DashboardLayout & navigation shell
│   │   ├── pages/         # 14 lazy-loaded application pages
│   │   ├── routes/        # Role-protected AppRoutes
│   │   └── services/      # Axios API client modules
│   └── .env.example
├── demo-website/          # JewelERP public React SPA (Vite port 5174)
│   ├── src/
│   │   ├── components/    # Simulated identity selector & shared UI
│   │   ├── context/       # VisitorContext
│   │   ├── layouts/       # Public editorial layout
│   │   ├── pages/         # Home, Product, Pricing, About, Contact, NotFound
│   │   └── services/      # Public tracking API client
│   └── .env.example
├── docs/
│   ├── architecture/      # HLD, LLD, RBAC matrix, DB design, API design, Business logic
│   ├── design/            # Design system, wireframes, JewelERP design
│   ├── screenshots/       # Screenshot documentation & capture checklist (pending captures)
│   ├── AUDIT.md           # Append-only engineering audit & decision register
│   ├── progress.md        # 65-task roadmap tracker
│   ├── qa-phase13-report.md
│   └── requirements-traceability.md
├── postman/               # Master (86 requests) & phase collections + placeholder environment
├── AGENT.md               # AI coding-agent governance instructions
├── PROJECT.md             # Master project specification
└── README.md
```

---

## Getting Started

### Prerequisites

- **Git**
- **Node.js `24.x`** (`v24.12.0` and `npm 11.2.0` verified during development)
- **MongoDB** configured as a **replica set** (local `mongod` + `mongosh`, or an authorized MongoDB Atlas cluster)
- **Optional**: MongoDB Compass and Postman

> [!IMPORTANT]
> A **standalone MongoDB server is insufficient**. MarketPulse uses multi-document ACID transactions (`session.withTransaction`) for intent scoring, lead-contact integrity, campaign snapshots, and task assignment guards, which require a replica set.

### 1. Clone the Repository

```powershell
git clone https://github.com/gohil-gaurav/MarketPulse.git
cd MarketPulse
```

If the repository is private, obtain access from the owner and authenticate with GitHub first.

### 2. Install Dependencies

Run from the repository root using the committed lockfiles:

```powershell
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix demo-website ci
```

### 3. Local MongoDB Replica-Set Setup

Development and integration tests use an isolated single-member replica set named `rs0` bound to loopback `127.0.0.1:27018`. Choose an empty local directory for your data (for example, `C:\mongodb-rs0\data` on Windows or `~/mongodb-rs0/data` on macOS/Linux):

```powershell
# Terminal A — Start local replica-set node (create the empty data directory first)
mkdir C:\mongodb-rs0\data
mongod --dbpath C:\mongodb-rs0\data --port 27018 --bind_ip 127.0.0.1 --replSet rs0
```

In a second terminal, initialize a **new, uninitialized** replica set once and verify it becomes primary:

```powershell
mongosh "mongodb://127.0.0.1:27018/admin" --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27018'}]})"
mongosh "mongodb://127.0.0.1:27018/admin" --eval "db.hello().isWritablePrimary"
```

Do not reinitialize an already-initialized replica set or point it at another database server's data directory. Keep local instances bound to `127.0.0.1`.

### 4. MongoDB Atlas Alternative Setup

If using MongoDB Atlas instead of a local replica set:

1. Create a cluster and configure an authorized **Network Access** IP allowlist (never leave open without authorization).
2. Create a least-privilege database user scoped to the target databases.
3. **Preserve TLS verification** in all connection strings—never disable or weaken TLS certificate checks.
4. Keep `marketpulse_dev`, `marketpulse_test`, and `marketpulse_prod` strictly isolated.

### 5. Environment Variable Configuration

Copy each `.env.example` to `.env` in its respective folder (`backend/.env`, `frontend/.env`, `demo-website/.env`). **Never commit `.env` files or real secrets.**

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
Copy-Item demo-website\.env.example demo-website\.env
```

#### Complete Environment Variable Reference

| App | Variable | Required | Validation / Notes |
|---|---|---|---|
| `backend` | `NODE_ENV` | Yes | `development`, `test`, or `production` |
| `backend` | `PORT` | Yes | `1–65535` (default `5000`) |
| `backend` | `MONGODB_URI` | Outside `test` | Must end with `/marketpulse_dev` in `development` or `/marketpulse_prod` in `production` (e.g. `mongodb://localhost:27018/marketpulse_dev?replicaSet=rs0`) |
| `backend` | `MONGODB_TEST_URI` | In `test` | Must point to `/marketpulse_test` (enforced by `backend/config/env.js` to isolate tests) |
| `backend` | `CORS_ORIGINS` | Prod / Dev | Comma-separated `http(s)://` origins (default `http://localhost:5173,http://localhost:5174`) |
| `backend` | `JWT_SECRET` | Yes | Random string, **minimum 32 characters** |
| `backend` | `BCRYPT_SALT_ROUNDS` | Optional | Integer `10–12` (default `10`) |
| `backend` | `ADMIN_SEED_NAME` | `seed:admin` | Initial Admin full name (only needed for `npm --prefix backend run seed:admin`) |
| `backend` | `ADMIN_SEED_EMAIL` | `seed:admin` | Initial Admin email |
| `backend` | `ADMIN_SEED_PASSWORD` | `seed:admin` | Initial Admin password (`8–72` bytes) |
| `backend` | `ADMIN_SEED_ORG_NAME` | Optional | Organization name (default `MarketPulse`) |
| `backend` | `ENABLE_DEMO_ACCOUNTS` | Dev seed only | Must be `true` to run `seed:demo`; keep `false` outside local dev |
| `backend` | `DEMO_PASSWORD` | Dev seed only | Disposable local demo password (`8–72` bytes) for `seed:demo` |
| `frontend` | `VITE_API_URL` | Yes | Backend REST base URL (e.g. `http://localhost:5000/api`) |
| `frontend` | `VITE_SOCKET_URL` | Yes | Backend Socket.IO URL (e.g. `http://localhost:5000`) |
| `frontend` | `VITE_ENABLE_DEMO_LOGIN` | Optional | `true` enables dev-only quick-login buttons on `/login` (excluded from production builds) |
| `frontend` | `VITE_DEMO_PASSWORD` | Dev only | Must match `DEMO_PASSWORD` if `VITE_ENABLE_DEMO_LOGIN=true` |
| `demo-website` | `VITE_API_URL` | Yes | Backend REST base URL (e.g. `http://localhost:5000/api`) |

> [!WARNING]
> All `VITE_*` variables are bundled into browser JavaScript. Never place private signing secrets, database URIs, or production credentials in `frontend/.env` or `demo-website/.env`.

### 6. Demo Account Initialization and Realistic Seeding

#### Development-Only Demo Accounts & Realistic Dataset

MarketPulse provides four development demo role accounts (`Admin`, `Sales Manager`, `Marketing Manager`, `Sales Representative`) and deterministic seeding scripts restricted to `NODE_ENV=development` and `marketpulse_dev`:

```powershell
# 1. Seed the 4 development demo role accounts (requires ENABLE_DEMO_ACCOUNTS=true & DEMO_PASSWORD)
npm --prefix backend run seed:demo

# 2. Seed the 5 JewelERP demo companies
npm --prefix backend run seed:demo-companies

# 3. Preview realistic dataset counts and storage impact (read-only)
npm --prefix backend run seed:demo-data:preview

# 4. Seed the full realistic demo dataset (idempotent)
npm --prefix backend run seed:demo-data
```

For a clean non-demo Admin setup instead of demo accounts, configure `ADMIN_SEED_*` variables and run:

```powershell
npm --prefix backend run seed:admin
```

#### Seeder Idempotency, Latest Counts, and Storage Protection

- **Deterministic & Idempotent**: `seedDemoData.js` uses a fixed PRNG seed (`SEED_NUMBER = 20261209`) and tracks seed ownership via a local manifest (`backend/jobs/.seed-demo-manifest.json`, gitignored). Re-running `seed:demo-data` skips existing fixtures cleanly without duplicating records. Do not invoke rollback without verifying seed ownership and dependent user-created records.
- **Latest Verified Local `marketpulse_dev` Measurements** (verified via `seed:demo-data:preview` on `rs0`):
  - **Collections**: `14` users, `1` system settings doc, `50` companies (`15` High Intent, `20` Medium Intent, `15` Low Intent), `145` contacts, `120` leads, `239` activities, `50` visitor bindings, `12` campaigns, `180` campaign accounts, `100` tasks, `250` notifications.
  - **Measured Local Logical Size**: `dataSize` = `496,745` bytes (~`0.474 MiB`), `indexSize` = `1,716,224` bytes (~`1.637 MiB`), **total logical size = `2,212,969` bytes (~`2.110 MiB`)**.
  - **Storage Budget**: `25 MiB` maximum additional demo seed budget, `100 MiB` conservative future Atlas cluster ceiling, well below the `512 MiB` Atlas M0 free-tier limit.
  - **Local vs. Cloud Note**: Local measurements do **not** measure actual Atlas cluster-wide usage (`clusterUsageBytes: null` locally). Always check cluster-wide storage before seeding a cloud cluster.

### 7. Running All Three Applications Locally

Keep your MongoDB replica set running, then start each application in its own terminal from the repository root:

```powershell
# Terminal 1 — Backend API & Socket.IO (http://localhost:5000)
npm --prefix backend run dev

# Terminal 2 — MarketPulse Staff App (http://localhost:5173)
npm --prefix frontend run dev

# Terminal 3 — JewelERP Public Website (http://localhost:5174)
npm --prefix demo-website run dev
```

Verify backend health before logging in:

```powershell
Invoke-RestMethod http://localhost:5000/health
```

---

## Application Usage Guide

1. **Verify Backend**: Confirm `GET http://localhost:5000/health` returns `{ success: true, data: { status: "ok", db: "connected" } }`.
2. **Sign In to MarketPulse**: Open `http://localhost:5173/login`. Sign in with your locally configured demo credentials (or dev quick-login buttons if enabled) across `Admin`, `Sales Manager`, `Sales Representative`, and `Marketing Manager` to observe role-scoped navigation and analytics.
3. **Simulate Buyer Intent on JewelERP**: Open `http://localhost:5174`, choose a demo company in the simulated company selector, browse Home, Product, Pricing, download the brochure, and submit the Contact form.
4. **Inspect Intelligence in MarketPulse**: Return to `http://localhost:5173`, open **Companies** and **Company Details** to see the updated `intentScore`, ring-gauge breakdown, and activity timeline, then convert an enquiry to a **Lead**, drag or update stages in **Leads (Kanban / Table)**, create **Tasks**, and watch real-time **Notifications** arrive via Socket.IO.

---

## Testing and Quality Verification

Always ensure `NODE_ENV=test` and `MONGODB_TEST_URI` target `marketpulse_test`—never `marketpulse_dev` or production.

```powershell
# Backend unit + real MongoDB replica-set integration tests
npm --prefix backend test

# Frontend lint and production build
npm --prefix frontend run lint
npm --prefix frontend run build

# JewelERP demo website lint and production build
npm --prefix demo-website run lint
npm --prefix demo-website run build
```

### Latest Verified Results

| Check | Command | Verified Result | Notes |
|---|---|---|---|
| **Backend Test Suite** | `npm --prefix backend test` | **20/20 files, 75/75 tests passed** | Unit tests, RBAC, `rs0` transactions, scoring/recovery, campaigns, analytics, reminders, Socket.IO (`68.56s`) |
| **Frontend Lint & Build** | `eslint .` & `vite build` | **Passed (`0` ESLint errors)** | `index.js` `539.15 kB` (`173.60 kB` gzip) |
| **JewelERP Lint & Build** | `eslint .` & `vite build` | **Passed (`0` ESLint errors)** | `index.js` `400.52 kB` (`126.67 kB` gzip) |
| **Postman Collection** | [`MarketPulse-Master.postman_collection.json`](postman/MarketPulse-Master.postman_collection.json) | **86 requests consolidated** | Use [`MarketPulse-Test.postman_environment.json`](postman/MarketPulse-Test.postman_environment.json); master suite full execution pending |
| **Browser Runtime (`VER-04`)** | Chrome DevTools automation | **Blocked / Pending** | Blocked by environment `DevToolsActivePort` `ENOENT`; lint/build does not replace live browser verification |

---

## Security and Performance

### Implemented Security Controls

- **Authentication & Sessions**: `bcrypt` password hashing (`10–12` rounds), `HS256`-pinned 30-minute Bearer JWTs in `sessionStorage`, database-backed `Users.sessions` revocation (cap 20), and `SAFE-04` pre-emit Socket.IO session verification.
- **Authorization & Input Validation**: Deny-by-default RBAC and ownership/team (`managerId`) checks on all private routes, Zod schema validation, ObjectId validation, allowlisted sort/filter fields, and `SAFE-05` `recordType: 'user'` filtering.
- **HTTP Hardening**: `helmet`, explicit `CORS_ORIGINS` allowlist (including Socket.IO), route-specific `express-rate-limit` limiters, and `app.set('trust proxy', 1)` in production.
- **Dependency Audit (`npm audit`)**: `backend` (`--omit=dev`) and `demo-website` reported `0` vulnerabilities; `frontend` retains `3` high upstream transitive `ws` findings via `socket.io-client` (browser runtime uses native WebSocket).

### Performance Optimization

- **Database Indexing**: `explain('executionStats')` verified `IXSCAN` (zero `COLLSCAN` on primary queries) across all 9 collections on local `rs0`.
- **Bounded Queries & Precision**: Server-side pagination (`limit <= 50`), cursor-bounded reminder sweeps, `Decimal128` monetary precision (`SAFE-07`).
- **Bundle Code Splitting (`PERF-01`)**: `React.lazy` route-level splitting and lazy-loaded `DashboardCharts` reduced `frontend` initial `index.js` gzip size by **~50.3%** (from `348.91 kB` to `173.48 kB` at Phase 13 audit; `173.60 kB` in current build).

---

## Troubleshooting

| Symptom | Cause | Resolution |
|---|---|---|
| `Transaction numbers are only allowed on a replica set member` | Connected to standalone `mongod` instead of `rs0` | Start `mongod --replSet rs0 --port 27018` and run `rs.initiate(...)` once |
| `Environment validation failed -> JWT_SECRET must be at least 32 characters long` | Missing or short `JWT_SECRET` in `backend/.env` | Generate a random 32+ character string for `JWT_SECRET` |
| `development database must be marketpulse_dev` (or `marketpulse_test`) | Wrong database name in `MONGODB_URI` / `MONGODB_TEST_URI` | Ensure URI path matches `marketpulse_dev` (dev) or `marketpulse_test` (test) |
| CORS / Socket.IO connection rejected | Frontend origin not in `CORS_ORIGINS` | Include both `http://localhost:5173,http://localhost:5174` in `backend/.env` |
| `EADDRINUSE` on ports `5000`, `5173`, or `5174` | Another process is using the port | Stop the conflicting process or update `PORT` and `VITE_*` URLs consistently |
| Chrome DevTools MCP `DevToolsActivePort` `ENOENT` | Chrome remote debugging not active in current environment | Run manual browser verification directly in your local browser |

---

## Deployment Status and Roadmap

- **Current Progress**: **59 / 65 mandatory tasks approved (90.77%)** through Phase 13 (`MP-059-G01`).
- **Deployment Status**: **Paused** pending Phase 14 authorization (`MP-060`–`MP-062`). No live production URLs exist yet.
- **Planned Architecture**:
  - `frontend/` → **Vercel**
  - `demo-website/` → **Vercel**
  - `backend/` → **Render**
  - Database → **MongoDB Atlas** (`marketpulse_prod`)

Before publishing live URLs, Phase 14 must verify production Atlas connectivity and transaction support (`VER-02`), Render/Vercel cold starts, proxy headers, SPA rewrites, and WebSocket reconnection (`VER-03`).

---

## Known Limitations and Future Enhancements

### Known Limitations

- Company identification on JewelERP is simulated for educational demonstration—no commercial IP-to-company enrichment is performed.
- Buying-intent scoring is deterministic and rule-based; no trained ML model or LLM integration is implemented.
- Cloud MongoDB Atlas connectivity, transaction compatibility, and Render/Vercel live hosting verification remain open (`VER-02`, `VER-03`).
- Live browser runtime click-through (`VER-04`) and full 86-request Postman execution remain pending.

### Future Enhancements (Optional & Deferred)

Optional AI extensions (`REQ-AI-001`–`REQ-AI-005`)—LLM account activity summaries, AI sales assistant, natural-language search, advanced intent scoring, and AI campaign content generation—are **deferred** until all mandatory phases and `MP-065` are approved, and remain subject to `REQ-AI-006` security, privacy, and DB-grounding controls.

---

## Project Documentation

- [Master Project Specification (`PROJECT.md`)](PROJECT.md)
- [AI Coding-Agent Guidelines (`AGENT.md`)](AGENT.md)
- [High-Level Design](docs/architecture/high-level-design.md)
- [Low-Level Design](docs/architecture/low-level-design.md)
- [Role & Permission Matrix](docs/architecture/role-permission-matrix.md)
- [Database Design & ERD](docs/architecture/database-design.md)
- [REST API Design](docs/architecture/api-design.md)
- [Business Logic Design](docs/architecture/business-logic-design.md)
- [Design System](docs/design/design-system.md)
- [Application Wireframes](docs/design/application-wireframes.md)
- [JewelERP Website Design](docs/design/erp-website-design.md)
- [Phase 13 QA & Gap Audit Report](docs/qa-phase13-report.md)
- [Requirements Traceability Matrix](docs/requirements-traceability.md)
- [Development Progress Tracker](docs/progress.md)
- [Engineering Audit Log](docs/AUDIT.md)
- [Screenshots Checklist](docs/screenshots/README.md)

---

## Author and Acknowledgements

**Gohil Gaurav**  
B.Tech Computer Science and Engineering  
GitHub: [https://github.com/gohil-gaurav](https://github.com/gohil-gaurav)  
Repository: [https://github.com/gohil-gaurav/MarketPulse](https://github.com/gohil-gaurav/MarketPulse)

Developed as an individual educational project for the Demandbase SDE Intern assessment. All demonstration companies, contacts, and activity records are fictional. MarketPulse is not affiliated with, endorsed by, or an official product of Demandbase. Thanks to the maintainers of React, Node.js, Express, MongoDB, Mongoose, Tailwind CSS, Radix UI, Recharts, Socket.IO, Vitest, and the broader open-source ecosystem.

---

## License

No `LICENSE` file is currently present in this repository. All rights remain reserved by the author unless an explicit license is added; obtain the repository owner's permission before redistribution. Third-party open-source packages retain their respective licenses.
