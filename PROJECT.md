# MarketPulse — Master Project Specification

> Build. Analyze. Prioritize. Convert.

## 1. Authority and AI operating instructions

This document is the working specification for Google Antigravity, OpenAI Codex and other coding agents working on MarketPulse. Always read `PROJECT.md` and `AGENT.md` explicitly (do not create `AGENTS.md` or rely on automatic `AGENTS.md` discovery). The original 27-page `PROJECT DOCUMENTATION.docx.pdf` is the primary requirements authority and remains local-only (excluded from Git tracking). If this file conflicts with that PDF, report the conflict and follow the PDF after clarification. Developer-approved decisions may supplement, but must not silently remove, mandatory requirements.

Read this entire file and `AGENT.md` before modifying code. Inspect the existing repository and Git status first (accepting expected uncommitted changes from earlier approved tasks within the same phase per `DEC-013`). Do not assume a feature is implemented merely because a file or UI exists. Do not generate the entire application in one uncontrolled pass. At the start of each task (or authorized 2–3 task batch during Phase 02 per `DEC-013`), identify the module, requirements, dependencies, files to change, proposed design and tests. Implement only the requested scope. Preserve unrelated working code and user changes. Ask before destructive operations, major dependency changes, architectural changes or deployment. Per `DEC-013` (superseding per-task/per-batch checkpointing), do not stage, commit or push after individual tasks or batches; perform one Git checkpoint after each completed phase receives independent ChatGPT review, completion of required corrections, developer approval and explicit Git authorization. Report actual test results, unresolved issues and next steps. Explain important decisions so the student can independently defend the implementation.

## 2. Project context

- Developer: Gohil Gaurav, third-year B.Tech CSE, semester 6.
- Target opportunity: Demandbase Software Development Engineer Intern.
- Company website: https://www.demandbase.com/
- Project: MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform.
- Category: Full-stack B2B SaaS educational application inspired by account-based marketing (ABM) and go-to-market (GTM) concepts.
- Team: Individual developer; seven hours available daily for project and preparation combined.
- Preferred coding agents: Google Antigravity and OpenAI Codex.
- Developer-reported schedule (`UD-12`, remaining inconsistency unresolved): Project submission deadline: 14 December 2026; assessment window: 15–18 December 2026; developer-reported selection order: aptitude assessment first. Because the 14 December 2026 submission deadline precedes the 15–18 December 2026 assessment window, it remains unclear whether the developer's selection order refers to project submission or the subsequent project evaluation round.
- Initial project status: not started. Inspect repository to establish current status.
- Goal: deliver a secure, functional, tested, explainable application, not a replica of Demandbase or a claim of commercial-grade capabilities.

## 3. Business problem and product scope

A fictional company sells ERP software to jewellery manufacturers, wholesalers and retailers. It lacks centralized customer records, visibility into buyer behaviour, lead prioritization, targeted marketing and performance reporting. MarketPulse connects account/contact/lead management with website activity tracking, buying intent scoring, campaign targeting, follow-ups and analytics.

An account is a potential or existing customer company; a contact is a person associated with it; a lead is a sales opportunity; intent is a rule-based indicator of interest, not a probability of purchase. The public ERP demo website generates activity events; the private MarketPulse dashboard consumes the resulting intelligence.

End-to-end workflow: Admin creates users and companies → contacts are linked → sales leads are assigned → visitors interact with ERP website → backend records unique events and calculates intent → high-intent accounts are prioritized → marketing targets relevant companies → sales users receive notifications and manage follow-ups → managers view database-driven analytics.

## 4. Technology and architecture

### Documentation requirements

MERN: MongoDB (Atlas or local), Express.js, React.js, Node.js; JavaScript, HTML5, CSS3; Tailwind CSS or Bootstrap; React Router; Axios or Fetch; Recharts or Chart.js; REST APIs; JWT; bcrypt; Mongoose; Git/GitHub; Postman; Socket.IO; Multer where uploads apply.

### Approved implementation stack and architecture (`DEC-012`)

Per developer-approved `DEC-012` (resolving the topology, library, and provider selection portions of `UD-11` during `MP-004`), MarketPulse uses a **three-tier architecture** with a **modular monolith backend**, **two separate React frontend applications** (`frontend/` and `demo-website/`), **one shared Express backend** (`backend/`), **MongoDB Atlas**, **JavaScript** as the application language, and **one GitHub repository**:

- **Frontend (`frontend/` and `demo-website/`)**: React.js, Vite, JavaScript, Tailwind CSS, React Router, Axios, Recharts, Lucide React.
- **Backend (`backend/`)**: Node.js, Express.js, REST APIs, Mongoose, JWT, bcrypt, Zod, Helmet, express-rate-limit, Socket.IO, dotenv.
- **Database**: MongoDB Atlas (`DEC-008`, `DEC-012`).
- **Testing & Development**: Postman, Vitest, Supertest, Git, GitHub.
- **Deployment Targets**: Vercel (two separate projects for the two React applications), Render (shared Express backend), MongoDB Atlas (database hosting), with free-tier services preferred.

Package compatibility with Node.js `v24.12.0` (`VER-01`, including `bcrypt@6.0.0` and `jsonwebtoken@9.0.3`) and live MongoDB Atlas connectivity plus multi-document transaction commit/rollback (`VER-02`) are **Verified** (`MP-013`–`MP-015` Approved; `MP-017` `Review Pending`), while live hosting feasibility/constraints (`VER-03` — e.g., Render free-tier 15-minute spin-down, cold starts, WebSocket reconnection, background reminder execution, and Atlas IP allowlisting) remain unverified until deployment tasks (`MP-060`–`MP-062`). See [docs/architecture/high-level-design.md](docs/architecture/high-level-design.md) for the complete High-Level System Design.

```mermaid
flowchart TD
  A[Private React dashboard] --> SEC[Common Security Middleware: Helmet, CORS, Rate Limits]
  D[Public ERP demo website] --> SEC
  SEC -->|Public Auth: login / register| V_AUTH[Zod Validation — No Staff JWT]
  SEC -->|Public Ingestion: POST /api/activities| V_ACT[Zod & Size Validation — No Staff JWT or RBAC]
  SEC -->|Protected Staff APIs| AUTH[Staff AuthN, Current Role & Ownership AuthZ]
  AUTH --> V_PRIV[Zod, ObjectId & Allowlist Validation]
  V_AUTH --> C[Controllers]
  V_ACT --> C
  V_PRIV --> C
  C --> S[Business services]
  S --> O[Mongoose models]
  O --> DB[(MongoDB Atlas)]
  S --> N[Socket.IO notifications — current access enforced]
  N --> A
  C --> ERR[Centralized Error Handler]
```

Public authentication and public activity/enquiry ingestion endpoints do not pass through mandatory staff JWT authentication or staff RBAC; public tracking uses dedicated validation, payload bounds, and rate limiting. Protected staff endpoints enforce authentication, current role authorization, resource ownership, and request validation before executing business logic. The backend owns business logic and data integrity. Controllers translate HTTP requests/responses; services implement domain logic; models define persistence. No direct browser access to MongoDB.

### Approved internal layout (`MP-004`–`MP-009` Phase 02 Approved)

```text
MarketPulse/
  PROJECT.md
  AGENT.md
  PROJECT DOCUMENTATION.docx.pdf   # local only, excluded from Git
  frontend/src/{components,layouts,pages,features,hooks,context,services,routes,utils}/
  demo-website/src/{components,layouts,pages,hooks,context,services,utils}/
  backend/
    config/ models/ controllers/ routes/ middleware/
    services/ validators/ utils/ sockets/ jobs/ tests/
    app.js server.js .env.example
  docs/
    architecture/
      high-level-design.md
      low-level-design.md
      role-permission-matrix.md
      database-design.md
      api-design.md
      business-logic-design.md
    AUDIT.md
    progress.md
    requirements-traceability.md
    requirements-validation.md
    testing.md
    design/                        # Phase 03 UI/UX planning (Approved: DEC-037, DEC-038; VER-04 deferred)
      design-system.md
      application-wireframes.md
      erp-website-design.md
      preview.html
  postman/
  screenshots/
  .gitignore
  README.md
```

The three-tier modular monolith backend, two separate React frontend apps (`frontend/`, `demo-website/`), one shared Express backend (`backend/`), MongoDB Atlas, JavaScript, and single GitHub repository are approved under `DEC-012` (`MP-004` & `MP-004-F01` Approved). Top-level deliverable folders (`postman/`, `screenshots/`) reflect `PDF §15` deliverables, and the **single-business Jewellery ERP scope** is a project scope assumption grounded in `PDF §2` (and the absence of any multi-tenant requirement) rather than a separate explicit decision claimed under `DEC-012`. Detailed internal module/folder layouts (`MP-005`), role/resource permissions (`MP-006`), `database-design.md` (`MP-007`), `api-design.md` (`MP-008`), and `business-logic-design.md` (`MP-009`) are all **Approved** (`Phase 02-G01`, `DEC-032`–`DEC-036`), Phase 03 UI/UX planning (`MP-010`–`MP-012`) is **Approved** (`DEC-037`, `DEC-038`; `VER-04` browser inspection deferred), Phase 04 (`MP-013`–`MP-016`) is **Approved** (`DEC-039`, verified checkpoint `c58dbbc14b35461b3f39fc6c2ed447a8fd83c2b4`), Phase 05 (`MP-017`–`MP-022`) is **Approved** (`DEC-040`, verified checkpoint `0f599694c2d960b51a17b1470ebde7ddb9be52c8`, `SAFE-05` verified, `AUTH-01`–`AUTH-03`, `PERF-01`, and `VER-04` tracked), and Phase 06 (`MP-023`–`MP-026` + `MP-023-F01` — **Approved** @ checkpoint `3ddd7ff797c802fd2733d07137768fe50fd529ce`) implemented Company and Account Management (`/api/companies`, `CompaniesPage`, `CompanyDetailsPage`, representative assignment with `AUTH-01` TX guards, soft archival, `postman/MarketPulse-Phase06-Companies.postman_collection.json`, and dev-only demo seeding/quick-login); Phase 07 (`MP-027`–`MP-031` — **Approved** @ checkpoint `565f46af568728518a102d7c8eba763f425bfadf`) implemented Contact and Lead Management (`/api/contacts`, `/api/leads`, `ContactsPage`, `LeadsPage` Kanban with load-more & Table views, `CompanyDetailsPage` Contacts & Leads tabs, `REL-01` TX contact-lead integrity, `REL-02` concurrent reassignment/update guard, `API-01` limit max 50, `SAFE-07` Decimal128 string precision, `AUTH-03` notes deletion guard, and `postman/MarketPulse-Phase07-Contacts-Leads.postman_collection.json`); Phase 08 (`MP-032`–`MP-036` + `MP-036-F01` — **Approved** @ checkpoint `5b683770210766772b12218fc5ab8d5b112e04ae`) implemented the complete JewelERP demonstration website (`demo-website/` with Home, Product, Pricing, About, Contact, and `jewellery-erp-brochure.pdf`), HMAC `visitorToken` + server-enforced 30-min `Repeated Visit` eligibility (`ACT-02`), `/api/activities/demo-session`, `/api/activities/demo-companies`, `/api/activities/link-visitor`, activity ingestion & retrieval (`/api/activities`), `SAFE-01` shared `visitor_binding` partial unique index (`ACT-01`), `SAFE-02` attribution-inclusive immutable fingerprint (`ACT-03`), `ACT-04` `VisitorContext` Fast Refresh fix, manual enquiry-to-lead conversion (`POST /api/leads/from-enquiry/:activityId`), `CompanyActivityTimeline` in `CompanyDetailsPage.jsx`, and `postman/MarketPulse-Phase08-Activities-Demo.postman_collection.json`; Phase 09 (`MP-037`–`MP-039` + `MP-039-F02` — **Approved** @ checkpoint `02cf03a770dd57813be03c94d3f4bdc24f6e659b`) implemented `intent.service.js`, MongoDB TX scoring + `SAFE-03` completion-safe error guard, `intentRecovery.job.js` (startup + 5-min interval), `HIGH_INTENT_COMPANY` notification persistence (`dedupeKey` `$setOnInsert`), `CompaniesPage`/`CompanyDetailsPage`/`CompanyActivityTimeline` intent visualization, and `postman/MarketPulse-Phase09-Intent-Scoring.postman_collection.json` on local `rs0`; Phase 10 (`MP-040`–`MP-043` — **Approved** @ checkpoint `699ed436f0939962bf97e6b7886afe89cae60005` on local `rs0`) implemented Campaign Management (`/api/campaigns`, `CampaignsPage`, `CampaignDetailsPage`, `CampaignFormModal`, `DEC-033` attribution analytics, `CAMPAIGN_TARGET_REACHED` deduped notifications, TX lifecycle/snapshot locks, paginated target-companies, and `postman/MarketPulse-Phase10-Campaigns.postman_collection.json`); Phase 11 (`MP-044`–`MP-048` — **Approved** @ checkpoint `2074d8b45481698bbb6e73eb506fe1bb37039580` on local `rs0`) implemented Dashboard & BI Analytics (`GET /api/analytics/dashboard`, 8 mandatory KPIs, 6 MongoDB aggregation charts with IST calendar months & `SAFE-07` `Decimal128` precision, 4-role RBAC isolation, monochrome Recharts `DashboardPage`, exact string-based INR formatting, and `postman/MarketPulse-Phase11-Analytics.postman_collection.json`); Phase 12 (`MP-049`–`MP-053` — **Approved** @ checkpoint `9254315c90d9dc45d0675f2473942439aa919ef1` on local `rs0`) implemented Task Management (`/api/tasks`, `TasksPage`, `TaskFormModal`, computed `Overdue`, `TASK-01` TX write-locks), Notification Service & Reminder Job (`/api/notifications`, `reminder.job.js`, `SAFE-06` cursor-bounded downtime catch-up, all 5 notification triggers with post-commit emit), Secure Socket.IO (`sockets/index.js`, `notification.emitter.js`, `SAFE-04` session revocation/expiry isolation, `SocketContext`, `NotificationsPage`, topbar bell), and `postman/MarketPulse-Phase12-Tasks-Notifications.postman_collection.json`; Phase 13 (`MP-054`–`MP-059` + `MP-059-F01`–`F04` — **Approved** @ `59/65` = `90.77%`) completed E2E integration (`endToEndIntegration.test.js`), security hardening (Socket.IO `corsOrigins` fix, `trust proxy`), DB `explain('executionStats')` audit, `PERF-01` lazy-loading (`-50.3%` initial JS gzip), `MarketPulse-Master.postman_collection.json` (`86` requests), 182-requirement gap audit (`docs/qa-phase13-report.md`), realistic demo dataset (`seedDemoData.js`), theme/chart/intent diversity (`MP-059-F03`), and responsive Kanban + `/api/leads/kanban`, `DataTable`, Radix `Dialog`/`Select`, and `CompanyDetailsPage` improvements (`MP-059-F04`), with `VER-04` browser runtime check and `VER-02`/`VER-03` Atlas/Render deployment checks remaining open; Phase 14+ deployment/submission tasks remain paused/pending. Keep application setup separate from server startup for testability. Do not introduce multi-tenancy or expand project scope without approval.

## 5. Users and authorization

| Role | Required responsibilities |
|---|---|
| Admin | Full access; create/update/delete users, assign roles, view all companies/leads/campaigns/analytics, manage system settings |
| Sales Manager | View accounts, manage sales representatives, assign companies/leads, monitor team conversion and sales performance |
| Sales Representative | View assigned companies and activities, manage assigned leads, update status, record notes/interactions and follow-up tasks |
| Marketing Manager | Create campaigns, define audiences, select companies, monitor campaign performance and marketing analytics |
| External visitor | Public ERP website only; not an internal role |

See [docs/architecture/role-permission-matrix.md](docs/architecture/role-permission-matrix.md) (`MP-006`, Approved; updated for `MP006-R01`–`R03`) for the complete deny-by-default action-by-resource matrix. Per approved policies: public registration creates `Sales Representative` accounts only and initial Admin is securely seeded (`DEC-014` / `UD-01`); Sales Managers manage their assigned Sales Representatives using `managerId` and view unassigned companies, while Sales Representatives access only currently assigned resources (`DEC-015` / `UD-02` / `UNC-RBAC-01`–`04`); 30-minute Bearer JWTs use `sessionStorage` on the frontend and persistent revocable sessions embedded in `Users.sessions` (`DEC-016` / `DEC-020` / `UD-03`, with single- vs. all-session revocation per `MP006-R01`); users can edit only their own `name` and `phone` while `email`, `role`, and account status are Admin-only with last-Admin lockout protection (`DEC-018` / `UNC-RBAC-05`). Enforce ownership/team scope (including dual source+destination checks on reassignment per `MP006-R02`) and current account/session status on every private read and mutation, including analytics and Socket.IO delivery. Hiding UI is not authorization. Never expose password hashes, signing secrets, sensitive credentials, or unauthorized/cross-user tokens in API responses or logs; legitimate authentication token issuance during login/registration follows the approved `DEC-016` (`UD-03`) Bearer JWT strategy without logging tokens.

## 6. Mandatory functional requirements

### M1 — Authentication and user management (PDF §6, module 1)

Registration (`Sales Representative` only per `DEC-014`), login, logout with server-side session revocation (`DEC-016`), bcrypt password hashing, short-lived Bearer JWT authentication stored in `sessionStorage` (`DEC-016`), protected frontend routes and backend APIs, role-based authorization (`DEC-015`), profile management (name and contact details only; role and account status Admin-only per `DEC-018`) and password change. Admin user CRUD, role assignment and system settings (contained within the User Management page per `DEC-017`) are required by §5. Define exact token expiry duration and server-side revocation storage mechanism in `MP-007`/`MP-008` before implementation. Validate credentials and return meaningful errors. Test unauthenticated, forbidden, revoked and cross-user/cross-team requests.

### M2 — Company and account management

Create, list, view details, update, delete or archive companies. Search by name; filter by industry, location, size and status; sort by intent and revenue; server-side pagination. Fields: company name, website, industry, location, employee count, annual revenue, size (Small/Medium/Large), status (Prospect/Customer/Inactive), calculated intent score, created timestamp. Persist changes to MongoDB. Include activity timeline and intent breakdown in details. Define assignment and deletion/archive integrity rules before implementation.

### M3 — Contact and lead management

Contacts: create/edit/delete/search, list by company; first name, last name, email, phone, designation, company reference, created timestamp. Multiple contacts per company.

Leads: create, link company and contact, assign sales representative, update status, add notes, schedule follow-ups, track conversion. Required stages: New, Contacted, Qualified, Proposal, Negotiation, Converted, Lost. Sales representatives see assigned leads; managers see their team. Validate that linked contact belongs to the lead company. Define status transition rules and opportunity value during design; revenue pipeline requires an estimated value.

### M4 — Website activity and visitor tracking

Build a fictional Jewellery ERP website with Home, Product, Pricing, About, Contact and brochure download. Track homepage visit, product page visit, pricing page visit, brochure download, contact form submission and repeated website visit. Store company ID or visitor ID, event type, visited page, timestamp, session identifier and relevant metadata. Record actual demo interactions through backend APIs and display associated events in company timelines. Enquiry-to-lead creation is optional under the PDF. Simulated company identities or a demo identification form are allowed; no commercial IP enrichment or anonymous company identification required. Do not claim simulated identity is real identification. Define how anonymous events are linked later, how repeated visits are detected, and how retries differ from genuine visits. Validate event type, payload size, identity association and metadata; rate limit public ingestion. Avoid collecting unnecessary personal data.

### M5 — Buying intent scoring engine

| Event | Points |
|---|---:|
| Homepage visit | 5 |
| Product page visit | 10 |
| Pricing page visit | 20 |
| Brochure download | 15 |
| Contact form submission | 30 |
| Repeated website visit | 10 |

Classification: 0–39 Low Intent; 40–69 Medium Intent; 70–100 High Intent. Maximum 100. Proposed baseline: `score = Math.min(100, sumOfAcceptedEventWeights)`; retain raw breakdown for explanation. Example: 5 + 10 + 20 + 15 + 30 = 80 (High Intent).

Automatically update company score and classification on new activity, display score in listing and breakdown in details, support intent sorting. Backend must calculate scores; never trust client-supplied score or weights. Prevent accidental duplicate processing without suppressing unfinished or recoverable side effects. Proposed design (pending `UD-06` in `MP-007`/`MP-009`): transaction-based consistency, recoverable processing states, or idempotent recomputation using a stable event ID reused on retries and a unique database index; test concurrent requests and partial failures (`MP-037`, `MP-039`, `MP-053`). Distinguish legitimate repeated visits from duplicate delivery. Notify on crossing into high intent, not every retry, and keep public acknowledgment semantics honest if processing is incomplete. Test thresholds 39/40/69/70/100, score cap, unknown events, duplicate retries and concurrent updates. Advanced scoring is optional; do not change baseline without approval.

### M6 — Marketing campaign management

Create/edit/delete or archive campaigns; define audience; select and view associated companies; track status and performance. Fields: name, description, target industry, target location, minimum intent, start/end dates, status (Draft/Active/Completed), created by. Support company-size targeting as in the PDF example (Jewellery, India, intent >=60, Medium/Large). Use backend queries. Metrics: targeted companies, targeted contacts, enquiries, converted leads, campaign conversion rate. Define attribution, denominator, campaign target and audience snapshot semantics before coding. Email delivery and advertising integrations are not mandatory; engagement may be simulated or recorded via the demo site. Label simulated data clearly and persist it rather than hardcoding dashboard values.

### M7 — Analytics dashboard

Required metrics: total companies, total contacts, total leads, high-intent accounts, active campaigns, converted leads, conversion rate, estimated revenue pipeline of open opportunities.

Required charts: leads by status, companies by industry, monthly lead generation, campaign performance, high-intent companies, sales representative performance.

Fetch from backend APIs; use MongoDB aggregation pipelines where relevant; reflect changes to underlying records and enforce role scope. Define formulas, time zones, currency, date ranges and empty-data behaviour before coding. Proposed overall conversion rate = converted leads / total leads × 100 (zero denominator returns 0); confirm campaign denominator separately. No fabricated statistics, random chart values or frontend-only calculations substituting for backend analytics.

### M8 — Tasks and notifications

Create tasks, assign users, associate company or lead, set due dates, update status, complete tasks, list pending/overdue tasks. Statuses: Pending, In Progress, Completed, Overdue. Notify on high-intent account identification, new lead assignment, approaching follow-up due date, lead status change and campaign target achievement. Socket.IO real-time delivery and MongoDB notification history are mandatory. Authenticate socket connections and authorize user-specific delivery. Persist notifications before emission; ensure retries do not create duplicate alerts. Define reminder interval, scheduling/restart behaviour and campaign targets before coding. Test offline users, reconnects and notification isolation.

## 7. Required pages and UX

Private application: Login, Register, Dashboard, Companies, Company Details, Contacts, Leads, Campaigns, Campaign Details, Tasks, Notifications, User Management, Profile. Role-aware navigation and protected routes. Public demo pages as in M4. Admin system settings are contained within the existing `User Management` page (`DEC-017` / `CL-01`).

Use consistent, responsive B2B SaaS design; reusable components; accessible labels, keyboard navigation and readable contrast; validated forms; loading, empty, success and error states; paginated tables and debounced search where appropriate. UI wireframes must precede full implementation. Do not substitute attractive mockups for working features.

Under the developer-approved Phase 03 monochrome direction (`DEC-037`, `DEC-038`, superseding earlier indigo, forest-green, and lime-accent proposals), the private MarketPulse workspace uses neutral monochrome surfaces with graphite (`#525252`) light-mode and silver (`#A3A3A3`) dark-mode accents, `#666666` accessibility-refined secondary canvas text, `Inter` tabular typography, and a customized `shadcn/ui` component foundation, while the public JewelERP demonstration site preserves its distinct luxury editorial palette (`#171815` Obsidian, `#C5A572` Champagne Gold, `#F7F4ED` Ivory, `#D8D2C6` Stone) with `Cormorant Garamond` proposed for display headings and CSS-first animations / selective external component adoption. Static browser visual inspection (`VER-04`) remains open and deferred.

## 8. Database design gate

MongoDB with Mongoose remains the required database technology. Per PDF §8 (`REQ-DB-001`), students must design the MongoDB database and submit the database schema or ER diagram before proceeding with complete backend development. Under internal governance (`REQ-DB-012`, `DEC-007`), complete internal schema/ER diagram preparation, independent ChatGPT review, explicit developer approval (`MP-007`), and repository documentation before backend initialization (`MP-013`) and MongoDB integration (`MP-014`). External/course-portal database design submission requirements remain externally unconfirmed (`UD-14`), with the submission mechanism and timing unresolved; distinguish internal `REQ-DB-012` approval from actual external submission, do not claim external submission occurred or is unnecessary, and do not introduce an unconditional external confirmation blocker unless an external submission requirement is established (follow up during Phase 02 review and record separate evidence if confirmed). Nine required collections:

| Collection | Responsibility and preliminary relationships |
|---|---|
| Users | Credentials, roles, profile; proposed manager/team references |
| Companies | Account data, intent, proposed assigned representative |
| Contacts | Company reference; contact details |
| Leads | Company, contact and assigned user references; status, notes, follow-ups |
| Activities | Company or visitor identity, event/session metadata |
| Campaigns | Target criteria, dates, status, creator |
| CampaignAccounts | Campaign and company references; many-to-many association |
| Tasks | Assigned user, company or lead reference, due date/status |
| Notifications | Recipient user, event type, related entity, persistent history |

Relationships: Company 1:N Contacts/Leads/Activities; User 1:N assigned Leads/Tasks/Notifications; Campaign N:M Company via CampaignAccounts. These are preliminary, not a finalized ERD. Define all field types, required fields, defaults, enums, cardinalities, indexes, unique constraints, timestamps and deletion policies. Validate ObjectIds and referenced record existence. Proposed indexes: unique normalized user email, unique activity event ID, unique campaign/company pair, query-driven indexes on company filters/intent, assigned leads, activity timeline and due tasks. Validate query plans where useful; avoid unnecessary duplication. Do not introduce additional collections without justification and approval.

## 9. API contract

The PDF provides these initial REST endpoints; add endpoints for remaining mandatory operations after API design.

| Method | Path |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/login |
| GET | /api/users |
| GET, POST | /api/companies |
| GET, PUT, DELETE | /api/companies/:id |
| GET, POST | /api/contacts |
| GET, POST | /api/leads |
| PUT | /api/leads/:id |
| GET, POST | /api/activities |
| GET, POST | /api/campaigns |
| GET, POST | /api/tasks |
| GET | /api/notifications |
| GET | /api/analytics/dashboard |

Extend for logout, profile/password, user administration, contact/campaign/task mutations, assignment, notes, follow-ups, notification history/read state as needed. Document request/response schemas, role/resource scopes, validation, pagination/filter/sort parameters and errors before implementation. Proposed response convention: `{ success, data, meta }` and `{ success: false, error: { code, message, details } }`. Use appropriate HTTP codes (200/201/204, 400, 401, 403, 404, 409, 429, 500). Centralize error handling; do not expose stack traces in production. Allowlist query fields and mutation properties to prevent mass assignment and NoSQL injection. Test APIs independently in Postman before frontend integration.

## 10. Non-functional and security requirements

- Performance: server-side pagination, optimized indexed MongoDB queries, avoid redundant requests and unnecessary React re-renders.
- Security: bcrypt, JWT verification, backend RBAC and object-level permissions, server-side validation, secrets in environment variables, safe API responses. Proposed safeguards: HTTPS, explicit CORS, rate limits, secure token handling, CSRF protection if cookie authentication is selected, safe logging and dependency review.
- Reliability: handle invalid IDs, missing records, failed requests, unauthorized changes, concurrent events and duplicate processing. Do not silently swallow failures.
- Usability: consistent responsive layout, meaningful feedback and clear navigation.
- Configuration: commit only `.env.example` with placeholders; ignore real `.env` files, credentials, tokens and node_modules. Proposed variables include MONGODB_URI, JWT_SECRET, PORT, NODE_ENV, allowed origins and frontend API URL. Never put secrets in Vite public variables.

## 11. Optional advanced features — only after core completion and approved gate

1. LLM-powered account activity summaries.
2. AI sales assistant recommending accounts.
3. Natural language search translated into validated filters.
4. Advanced intent scoring using frequency, recency, size, interactions and conversion history.
5. AI campaign content generator.

AI functionality remains optional and is not classified as an official mandatory project feature; no LLM provider or custom ML model is mandatory. Optional AI development is permitted only after all mandatory modules are complete and verified, `MP-065` (`Final Submission Audit`) is approved (`DEC-008` / `UD-13`), and explicit developer authorization is granted. If any optional AI functionality is implemented, its security, privacy, validation, error handling, database grounding, output labeling, and integration testing (`REQ-AI-006` / `MP-AI-006` — conditional internal engineering requirement) become mandatory for that implemented functionality: keep API keys server-side, protect personal/customer data, enforce authorization, ground outputs in actual records, validate generated filters and inputs, avoid arbitrary database queries, handle provider/validation errors safely, label AI output, and run integration tests. Do not misrepresent rule-based intent scoring as trained ML. Do not sacrifice mandatory functionality for these extensions.

## 12. Decisions requiring approval before relevant implementation

| Open decision | Approved Policy / Design Resolution |
|---|---|
| Registration and first admin (`UD-01`) | **Approved (`DEC-014`, `MP-007`)**: Public registration creates `Sales Representative` only; initial Admin securely seeded via `backend/jobs/seed.js` env vars; no privileged self-assignment. |
| Role/action and team boundaries (`UD-02`, `UNC-RBAC-01`–`06`) | **Approved (`DEC-015`, `DEC-030`)**: `Users.managerId` scopes Sales Manager teams; dual source+destination reassignment checks (`MP006-R02`); all 6 `UNC-RBAC-01`–`06` rules enforced across `MP-006`–`MP-009`. |
| JWT storage, expiry and logout (`UD-03`) | **Approved (`DEC-016`, `DEC-020`)**: 30-min Bearer JWT + `sessionStorage` + embedded revocable `Users.sessions` (application-pruned, no TTL on `Users`), single-session logout vs. all-session revocation (`MP006-R01`). |
| Admin settings (`CL-01`) & Profile fields (`CL-07`) | **Approved (`DEC-017`, `DEC-018`, `DEC-028`, `DEC-030`, `DEC-034`)**: Settings (`organizationName`, `reminderWindowHours`, immutable baseline scoring) inside `User Management` page (`Users` singleton `system_settings` doc retained inside the 9-collection design with explicit `recordType: 'user'` filtering per `SAFE-05` and concurrency guards); users edit `name`/`phone` only, `email`/`role`/status Admin-only with concurrency-safe last-Admin protection. |
| Company assignment/archival (`UD-04`) | **Approved (`DEC-021`)**: Ownership via `assignedTo`; Admin-only soft archival (`isArchived: true`) preserving historical records. |
| Repeated visits and identity linking (`UD-05`) | **Approved (`DEC-022`, `MP008-R01`)**: Designated `isDemoCompany: true` + `publicCompanyKey` selector (zero private CRM directory exposure), server-issued HMAC `visitorToken`, atomic visitor-to-company binding (`SAFE-01`), anti-relinking controls, validated campaign attribution, 30-minute session inactivity threshold (`Repeated Visit`), and honest `Simulated Demo Identity` labeling. |
| Duplicate activity handling (`UD-06`) | **Approved (`DEC-023`, `DEC-036`, `MP009-R02`)**: Unique event UUID (`eventId` + `409 EVENT_ID_PAYLOAD_CONFLICT` on mismatch; immutable event fingerprint preserving valid retries after linking per `SAFE-02`), MongoDB transactions (**`VER-02` mandatory check in `MP-014`; no silent unverified fallback**), recoverable `processingStatus` with completion-safe error handlers (`SAFE-03`), `202` only when persisted & TX pending, Socket.IO outside TX. |
| Lead value and conversion semantics (`UD-07`) | **Approved (`DEC-024`, `DEC-035`, `MP007-R01`, `MP007-R02`)**: Non-negative `Decimal128` `estimatedValue` in INR (`SAFE-07`), controlled 7-stage transition graph (`Converted` strictly terminal; Admin and authorized `Sales Manager`s may reopen `Lost` leads to `Qualified`), open stages exclude `Converted`/`Lost`, partial unique `Leads.sourceActivityId` index preventing concurrent multi-lead enquiry conversion (`409 ENQUIRY_ALREADY_CONVERTED`). |
| Campaign attribution and target (`UD-08`, `CL-02`) | **Approved (`DEC-025`, `DEC-029`, `DEC-033`)**: Snapshot `CampaignAccounts` (removal locked once `Active`), multi-size `targetCompanySizes[]`, explicit `campaignId` attribution within campaign `[startDate, endDate]`, measurable targets, finalized `campaignConversionRate = converted attributed leads / total attributed leads × 100`, additional `accountConversionRate = distinct converted targeted companies / targeted companies × 100`, and `0` for zero denominators. |
| Task reminders and deduplication (`UD-09`, `CL-05`) | **Approved (`DEC-026`)**: 24-hr reminder window (Admin-configurable), 15-min checks + startup catch-up (`SAFE-06` inactivity/missed-reminder rule, Render spin-down caveat `VER-03`), persistent `dedupeKey`, expired/revoked Socket.IO session isolation (`SAFE-04`), computed `Overdue` status. |
| Currency/time zone and analytics formulas (`UD-10`) | **Approved (`DEC-027`, `MP007-R02`)**: INR currency (`Decimal128` precision preserved through aggregation and API serialization per `SAFE-07`), UTC DB timestamps, IST display, IST calendar-month aggregations, zero-denominator `0`. |
| Deployment and library versions (`UD-11`) | Topology, stack, and Vercel/Render/Atlas hosting targets approved (`DEC-012`); local single-member MongoDB replica set (`rs0` on `localhost:27018`, `marketpulse_dev` & `marketpulse_test`) approved for development & integration testing while retaining MongoDB Atlas for cloud deployment (`MP-039-F02` — environment strategy change only, not an architecture change); verify package compatibility (`VER-01`), production Atlas connectivity & TX compatibility (`VER-02` / `MP-060`–`MP-062`), and live hosting limits (`VER-03` in `MP-060`–`MP-062`). |
| External DB submission (`UD-14`) | **Externally Unconfirmed (`DEC-031`, `DEC-036`)**: Distinguish internal `MP-007` approval (`REQ-DB-012`, Approved in `Phase 02-G01`) from actual external submission (`REQ-DB-001`, externally unconfirmed); internal DB design approval does not establish external submission; unresolved submission mechanism/timing; do not claim submission occurred or impose an unconditional external blocker unless established. |

Do not silently finalize unresolved proposals. Maintain approved technical decisions, unresolved questions, known issues and corrective actions in `docs/AUDIT.md` (do not create separate `docs/decisions.md` or `docs/issues.md` files), and document approved architectural details in [docs/architecture/high-level-design.md](docs/architecture/high-level-design.md) or the relevant design document.

## 13. Development milestones and agent workflow

PDF milestones: (1) requirement analysis and UI planning, including workflow, wireframes, database design and ERD; (2) frontend setup/layouts/dashboard/company pages/forms; (3) backend setup/database/schemas/REST CRUD; (4) authentication and authorization; (5) core business functionality; (6) analytics/tasks/notifications/Socket.IO; (7) testing, deployment and demonstration.

Proposed execution order (subject to developer approval):

1. Requirements traceability, workflow, permission matrix, HLD/LLD, schema/ERD, API contracts and wireframes. Stop for review before complete backend coding.
2. Initialize repository, frontend/demo/backend skeletons, environment examples and health check.
3. Implement authentication and authorization foundation; verify security.
4. Implement companies, contacts and leads with assignments and follow-ups.
5. Build ERP demo site, tracking and intent scoring; verify duplicate prevention.
6. Implement campaign targeting and attribution.
7. Implement analytics, tasks and persistent real-time notifications.
8. Integrate and test all workflows, fix bugs and review security.
9. Deploy, prepare final technical documentation, presentation, and demo video, and complete the final submission audit (`MP-065`).
10. Optional AI development only after all mandatory modules are complete and verified, `MP-065` is approved (`DEC-008` / `UD-13`), explicit developer authorization is granted, and time allows.

For Phase 02 (`DEC-013`, superseding per-task/per-batch checkpointing for conflicting workflow rules): combine 2–3 related tasks per batch using one fresh AI coding chat and one independent review per batch, execute dependent tasks within each batch in logical order while preserving individual task IDs, acceptance criteria, requirement mappings and separate audit entries, maintain detailed evidence in repository documentation, return concise review reports with essential changed content and verification evidence instead of duplicating entire documents, accept expected uncommitted changes from earlier approved tasks within the same phase, and do **not** stage, commit or push after individual tasks or batches—perform one Git checkpoint after each completed phase receives independent ChatGPT review, developer approval, and explicit Git authorization. For implementation tasks: inspect → plan → implement small changes → test API → integrate UI → test end-to-end → explain → update `docs/AUDIT.md`, `docs/progress.md` and `docs/requirements-traceability.md` → submit for independent ChatGPT review → complete required corrections → request explicit developer approval before any authorized Git checkpoint. Maintain `docs/progress.md` with all tasks and statuses (`Pending`/`In Progress`/`Review Pending`/`Correction Required`/`Blocked`/`Verified`/`Approved`), and record audit evidence, decisions and open issues in `docs/AUDIT.md`. Never mark `Verified` without actual evidence, and never mark `Approved` without explicit developer approval. Keep README and API documentation synchronized. Do not run destructive database commands against shared or production data. Use isolated test data.

## 14. Testing and definition of done

Mandatory test coverage from PDF §14: valid/invalid registration; correct/incorrect login; unauthorized API access; role permissions; company CRUD; contacts/leads; activity recording; intent scoring; campaign creation/filtering; analytics; task creation/completion; notification generation. Verify frontend handles failed API requests. Use Postman to test each backend module's APIs independently before frontend integration (`MP-058` consolidates module Postman tests into the master collection and runs comprehensive regression testing) and retain collection. Recommended automated tests include unit tests for scoring and formulas, integration tests for APIs/authorization/duplicates, and end-to-end demo workflow. Test boundary values, empty results, invalid IDs, cross-role access, concurrent retries, socket isolation and reconnects. Do not use production credentials or data in tests.

A module is done only when all its mandatory requirements are implemented, data persists correctly, APIs are tested, permissions and validation work, UI is integrated with real data, errors/loading/empty states are handled, documentation is updated and the developer can explain the implementation. Record actual commands and outcomes; disclose skipped or failing tests.

## 15. Evaluation criteria (PDF §16)

| Area | Weight |
|---|---:|
| Frontend UI and React | 15% |
| Backend architecture and APIs | 20% |
| MongoDB database design | 15% |
| Authentication and authorization | 10% |
| Core business logic | 15% |
| Analytics and advanced functionality | 10% |
| Testing and error handling | 5% |
| Code quality and GitHub | 5% |
| Project demonstration and explanation | 5% |
| Total | 100% |

Backend, database, core logic and authentication together account for 60%. Prioritize actual functionality and understanding over visual appearance. This is the project rubric, not a confirmed internship assessment syllabus or selection cutoff.

## 16. Final submission checklist

- [ ] Complete GitHub repository (frontend, demo website, backend).
- [ ] Project documentation (features, architecture, decisions).
- [ ] Database design and ER diagram.
- [ ] API documentation with request/response details.
- [ ] Postman collection.
- [ ] Sample `.env.example` without real secrets.
- [ ] Working deployed application URL.
- [ ] Project presentation.
- [ ] Complete demo video.

Repository must include README, installation instructions, screenshots and environment examples. Demonstrate the full workflow using clearly identified fictional data. Explain architecture, database relationships/indexes, JWT/RBAC, intent scoring/idempotency, analytics and Socket.IO. Never claim incomplete functionality works.

## 17. First instruction to the coding agent

Read `PROJECT.md`, `AGENT.md`, `docs/AUDIT.md`, `docs/progress.md`, `docs/requirements-traceability.md`, and the local-only `PROJECT DOCUMENTATION.docx.pdf` (excluded from Git) if present. Inspect the repository without changing code. Return: (1) your understanding of the business problem, (2) mandatory vs optional scope, (3) proposed architecture, (4) requirement traceability checklist, (5) open decisions and blockers, (6) staged implementation plan and testing strategy. Wait for developer approval before initializing or implementing the application. The first approved design task should produce the workflow, role matrix, database schema/ERD, API contracts and UI wireframes. Do not start full backend development until database design is reviewed.

## 18. Source and status

Primary source: MarketPulse `PROJECT DOCUMENTATION.docx.pdf`, 27 pages, sections 1–18. Student-provided Master AI Instructions supplement the source. Architecture choices, additional libraries, detailed security mechanisms, proposed formulas and execution order in this file are recommendations unless explicitly required by the PDF or approved by the developer. This specification is a planning artifact; it does not establish that any code has been written, tested or deployed.
