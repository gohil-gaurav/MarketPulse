# MarketPulse — Master Project Specification

> Build. Analyze. Prioritize. Convert.

## 1. Authority and AI operating instructions

This document is the working specification for Google Antigravity, OpenAI Codex and other coding agents working on MarketPulse. Always read `PROJECT.md` and `AGENT.md` explicitly (do not create `AGENTS.md` or rely on automatic `AGENTS.md` discovery). The original 27-page `PROJECT DOCUMENTATION.docx.pdf` is the primary requirements authority and remains local-only (excluded from Git tracking). If this file conflicts with that PDF, report the conflict and follow the PDF after clarification. Developer-approved decisions may supplement, but must not silently remove, mandatory requirements.

Read this entire file and `AGENT.md` before modifying code. Inspect the existing repository and Git status first. Do not assume a feature is implemented merely because a file or UI exists. Do not generate the entire application in one uncontrolled pass. At the start of each task, identify the module, requirements, dependencies, files to change, proposed design and tests. Implement only the requested scope. Preserve unrelated working code and user changes. Ask before destructive operations, major dependency changes, architectural changes or deployment. Never stage, commit or push changes without task completion, independent review by ChatGPT, completion of required corrections, and explicit developer approval. Report actual test results, unresolved issues and next steps. Explain important decisions so the student can independently defend the implementation.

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

### Proposed implementation defaults (confirm during design)

Use JavaScript, Vite, Tailwind CSS, Axios, Recharts, MongoDB Atlas (or local replica set when transaction testing requires it). Use a modular monolith, not microservices. Consider Zod for validation, Helmet, CORS allowlists and rate limiting, and automated tests with Supertest and a compatible test runner. Add dependencies only when justified; use compatible stable versions and lockfiles. Deployment candidates: Vercel for React applications, Render for Node backend, Atlas for database; verify hosting and WebSocket support before committing.

```mermaid
flowchart TD
  A[Private React dashboard] --> B[Express REST API]
  D[Public ERP demo website] --> B
  B --> M[Auth / RBAC / validation middleware]
  M --> C[Controllers]
  C --> S[Business services]
  S --> O[Mongoose models]
  O --> DB[(MongoDB)]
  S --> N[Socket.IO notifications]
  N --> A
```

Public tracking endpoints use their own validation and abuse controls, not staff authentication. Private endpoints require authentication and resource-level authorization. The backend owns business logic and data integrity. Controllers translate HTTP requests/responses; services implement domain logic; models define persistence. No direct browser access to MongoDB.

### Proposed repository layout

```text
MarketPulse/
  PROJECT.md
  AGENT.md
  PROJECT DOCUMENTATION.docx.pdf   # local only, excluded from Git
  frontend/src/{components,layouts,pages,features,hooks,context,services,routes,utils}/
  demo-website/src/{components,pages,services,utils}/
  backend/
    config/ models/ controllers/ routes/ middleware/
    services/ validators/ utils/ sockets/ jobs/ tests/
    app.js server.js .env.example
  docs/
    AUDIT.md
    progress.md
    requirements-traceability.md
    {architecture,database-design,api-documentation,testing}.md
  postman/
  screenshots/
  .gitignore
  README.md
```

The PDF suggests the backend layers; the remaining layout is a proposal. Keep application setup separate from server startup for testability. Do not introduce multi-tenancy without approval; single-business deployment is the proposed initial scope.

## 5. Users and authorization

| Role | Required responsibilities |
|---|---|
| Admin | Full access; create/update/delete users, assign roles, view all companies/leads/campaigns/analytics, manage system settings |
| Sales Manager | View accounts, manage sales representatives, assign companies/leads, monitor team conversion and sales performance |
| Sales Representative | View assigned companies and activities, manage assigned leads, update status, record notes/interactions and follow-up tasks |
| Marketing Manager | Create campaigns, define audiences, select companies, monitor campaign performance and marketing analytics |
| External visitor | Public ERP website only; not an internal role |

Finalize an action-by-resource permission matrix before coding. Deny by default; enforce ownership/team scope on every private read and mutation, including analytics and sockets. Hiding UI is not authorization. Public registration must never permit self-assignment of privileged roles. Proposed bootstrap: secure admin seed and restricted registration pending approval; define exact onboarding policy first. Never expose password hashes, signing secrets, sensitive credentials, or unauthorized/cross-user tokens in API responses or logs; legitimate authentication token issuance during login/registration follows the approved `UD-03` transport strategy (e.g., bearer response or secure cookie) without logging tokens.

## 6. Mandatory functional requirements

### M1 — Authentication and user management (PDF §6, module 1)

Registration, login, logout, bcrypt password hashing, JWT authentication, protected frontend routes and backend APIs, role-based authorization, profile management and password change. Admin user CRUD and role assignment are required by §5. Define token expiry, secure storage and logout/revocation semantics before implementation; do not claim server-side revocation if only client token deletion exists. Validate credentials and return meaningful errors. Test unauthenticated, forbidden and cross-user requests.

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

Automatically update company score and classification on new activity, display score in listing and breakdown in details, support intent sorting. Backend must calculate scores; never trust client-supplied score or weights. Prevent accidental duplicate processing. Proposed design: stable event ID reused on retries, unique database index, atomic event persistence/score update or a documented recoverable idempotent recomputation strategy; test concurrent requests and partial failures. Distinguish legitimate repeated visits from duplicate delivery. Notify on crossing into high intent, not every retry. Test thresholds 39/40/69/70/100, score cap, unknown events, duplicate retries and concurrent updates. Advanced scoring is optional; do not change baseline without approval.

### M6 — Marketing campaign management

Create/edit/delete or archive campaigns; define audience; select and view associated companies; track status and performance. Fields: name, description, target industry, target location, minimum intent, start/end dates, status (Draft/Active/Completed), created by. Support company-size targeting as in the PDF example (Jewellery, India, intent >=60, Medium/Large). Use backend queries. Metrics: targeted companies, targeted contacts, enquiries, converted leads, campaign conversion rate. Define attribution, denominator, campaign target and audience snapshot semantics before coding. Email delivery and advertising integrations are not mandatory; engagement may be simulated or recorded via the demo site. Label simulated data clearly and persist it rather than hardcoding dashboard values.

### M7 — Analytics dashboard

Required metrics: total companies, total contacts, total leads, high-intent accounts, active campaigns, converted leads, conversion rate, estimated revenue pipeline of open opportunities.

Required charts: leads by status, companies by industry, monthly lead generation, campaign performance, high-intent companies, sales representative performance.

Fetch from backend APIs; use MongoDB aggregation pipelines where relevant; reflect changes to underlying records and enforce role scope. Define formulas, time zones, currency, date ranges and empty-data behaviour before coding. Proposed overall conversion rate = converted leads / total leads × 100 (zero denominator returns 0); confirm campaign denominator separately. No fabricated statistics, random chart values or frontend-only calculations substituting for backend analytics.

### M8 — Tasks and notifications

Create tasks, assign users, associate company or lead, set due dates, update status, complete tasks, list pending/overdue tasks. Statuses: Pending, In Progress, Completed, Overdue. Notify on high-intent account identification, new lead assignment, approaching follow-up due date, lead status change and campaign target achievement. Socket.IO real-time delivery and MongoDB notification history are mandatory. Authenticate socket connections and authorize user-specific delivery. Persist notifications before emission; ensure retries do not create duplicate alerts. Define reminder interval, scheduling/restart behaviour and campaign targets before coding. Test offline users, reconnects and notification isolation.

## 7. Required pages and UX

Private application: Login, Register, Dashboard, Companies, Company Details, Contacts, Leads, Campaigns, Campaign Details, Tasks, Notifications, User Management, Profile. Role-aware navigation and protected routes. Public demo pages as in M4. Admin system settings must be supported; decide whether a separate page is needed.

Use consistent, responsive B2B SaaS design; reusable components; accessible labels, keyboard navigation and readable contrast; validated forms; loading, empty, success and error states; paginated tables and debounced search where appropriate. UI wireframes must precede full implementation. Do not substitute attractive mockups for working features.

## 8. Database design gate

MongoDB with Mongoose remains the required database technology. Per PDF §8 (`REQ-DB-001`), students must design the MongoDB database and submit the database schema or ER diagram before proceeding with complete backend development. Under internal governance (`REQ-DB-012`, `DEC-007`), complete internal schema/ER diagram preparation, independent ChatGPT review, explicit developer approval (`MP-007`), and repository documentation before backend initialization (`MP-013`) and MongoDB integration (`MP-014`). External/course-portal database design submission requirements remain unconfirmed (`UD-14`); revisit this external submission requirement during `MP-007` before proceeding through the database design approval gate. Do not assume internal repository documentation satisfies an external submission obligation, record verified external submission evidence separately if confirmed/required, and never claim external submission has occurred or is unnecessary. Nine required collections:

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

| Open decision | Proposed starting point |
|---|---|
| Registration and first admin | Restricted registration; secure admin seed |
| Role/action and team boundaries | Explicit permission matrix; deny by default |
| JWT storage, expiry and logout | Document threat model and token lifecycle |
| Company assignment/deletion | Explicit owner; archive where references must survive |
| Repeated visits and identity linking | Distinct sessions; demo identification form |
| Duplicate activity handling | Unique event IDs and atomic/recoverable processing |
| Lead value and conversion semantics | Estimated opportunity value; define open statuses |
| Campaign attribution and target | Explicit association and measurable target |
| Task reminders and notification deduplication | Configurable interval and stable trigger keys |
| Currency/time zone and analytics formulas | Consistent documented conventions |
| Deployment and library versions | Verify compatibility and hosting limits |

Do not silently finalize these proposals. Maintain approved technical decisions, unresolved questions, known issues and corrective actions in `docs/AUDIT.md` (do not create separate `docs/decisions.md` or `docs/issues.md` files), and document approved architectural details in `docs/architecture.md` or the relevant design document.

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

For every task (in a fresh AI coding chat): inspect → plan → implement small changes → test API → integrate UI → test end-to-end → explain → update `docs/AUDIT.md`, `docs/progress.md` and `docs/requirements-traceability.md` → submit for independent ChatGPT review → complete required corrections → request explicit developer approval before any Git commit. Maintain `docs/progress.md` with all tasks and statuses (`Pending`/`In Progress`/`Review Pending`/`Correction Required`/`Blocked`/`Verified`/`Approved`), and record audit evidence, decisions and open issues in `docs/AUDIT.md`. Never mark `Verified` without actual evidence, and never mark `Approved` without explicit developer approval. Keep README and API documentation synchronized. Do not run destructive database commands against shared or production data. Use isolated test data.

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
