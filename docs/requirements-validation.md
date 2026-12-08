# MarketPulse — Requirement Validation Report (`MP-003`)

**Task**: `MP-003 — Requirement Validation` (with `MP-003-F01` corrective refinements)  
**Primary Authority**: `PROJECT DOCUMENTATION.docx.pdf` (27 pages, Sections 1–18, local-only per `DEC-003`)  
**Supporting Baseline**: `PROJECT.md`, `AGENT.md`, `docs/AUDIT.md`, `docs/progress.md`, `docs/requirements-traceability.md`  
**Validation Date**: 2026-12-08 (updated in `MP-003-F01`)  
**Status**: Complete (Pending Independent Review & Developer Approval)

---

## 1. Executive Summary

A complete, source-grounded validation of the MarketPulse requirements baseline was conducted against all **27 pages (Sections 1–18)** of `PROJECT DOCUMENTATION.docx.pdf`, alongside `PROJECT.md`, `AGENT.md`, `docs/AUDIT.md`, `docs/progress.md`, and `docs/requirements-traceability.md`.

### Key Validation Outcomes

- **PDF Coverage**: All 27 pages (§1–§18) were read and cross-checked directly from the primary PDF.
- **Existing Baseline Audit**: All **175 existing `REQ-*` entries** were individually validated and preserved with their original IDs intact.
- **Missing & Separated Requirements Identified**: **7 new `REQ-*` entries** were added (`REQ-M1-011`, `REQ-M1-012`, `REQ-UI-015`, `REQ-DB-012`, `REQ-PLAN-001`, `REQ-E2E-001`, `REQ-AI-006`), bringing the validated baseline from **175** to **182** requirements (**145** Mandatory Official, **20** Recommended Internal Engineering, **1** Conditional Internal Engineering [`REQ-AI-006`], **1** Approved Developer Decision, **6** Optional, **9** Evaluation Criteria).
- **Corrections Applied**:
  - Corrected `REQ-M3-009` source citation from `PDF §7 Module 7` to `PDF §6 Module 7 (p. 15)`.
  - Corrected `REQ-M2-011` source citation from `PROJECT.md §6 (p. 2), §12` to `PROJECT.md §6 M2, §9`.
  - Separated Admin user CRUD & role assignment (`REQ-M1-011`) from authenticated user password change (`REQ-M1-010`) while preserving `REQ-M1-010` ID and historical note.
  - Added `MP-038` to `REQ-M2-003` implementation tasks and refined source citations on `REQ-M4-001`, `REQ-M4-002`, `REQ-ROLE-005`, `REQ-API-002`, `REQ-API-004`, `REQ-API-005`, `REQ-BE-001`, `REQ-BE-002`, `REQ-REL-005`, and `REQ-EVAL-009`.
- **Carry-Forward Findings Resolved**:
  - **`MP003-R01` (Workflow Ordering)**: Reordered `PROJECT.md` §13 steps 9 and 10 so deployment, final technical documentation, presentation, demo video, and `MP-065` Final Submission Audit precede optional AI development (`DEC-008`).
  - **`MP003-R02` (Requirement Classification)**: Reconciled `REQ-DB-001` strictly to the official PDF §8 pre-backend database design & schema/ER diagram submission requirement (`UD-14` external mechanism unconfirmed) and separated internal independent review and developer approval controls into `REQ-DB-012`.
- **Clarifications & Roadmap**: All 14 `UD-*` items (`UD-01`–`UD-12`, `UD-13` resolved via `DEC-008`, `UD-14`) and 7 flagged `CL-01`–`CL-07` clarifications are documented without premature technical resolution. All **65 mandatory tasks** and **6 deferred optional AI tasks** form an acyclic dependency graph covering every official requirement, deliverable, and evaluation criterion.
- **No `MP-003` Blockers**: None of the unresolved decisions block `MP-003` completion; each is mapped to its target design/confirmation task (`MP-004`–`MP-009` or developer confirmation).

---

## 2. PDF Page-by-Page & Section Coverage

| PDF Page(s) | PDF Section(s) | Extracted Scope & Requirements | Mapped `REQ-*` IDs |
|---:|---|---|---|
| p. 1 | Header; §1.1 About the Project; §1.2 Real-World Inspiration (start) | MarketPulse B2B sales & marketing intelligence platform; MERN stack; Demandbase ABM/GTM inspiration; core capabilities (companies, contacts/leads, activity tracking, buying intent, prioritization, campaigns, analytics). | `REQ-PLAN-001`, `REQ-M2-*`, `REQ-M3-*`, `REQ-M4-*`, `REQ-M5-*`, `REQ-M6-*`, `REQ-M7-*` |
| p. 2 | §1.2 (cont.); §2 Problem Statement; §3 Project Objectives (1–2) | Educational implementation scope (not commercial Demandbase replica); fictional Jewellery ERP software company targeting manufacturers, wholesalers, retailers; 6 business problems; Objectives 1–2 (centralized companies, secure auth & RBAC). | `REQ-PLAN-001`, `REQ-M4-001`, `REQ-M1-*`, `REQ-M2-*`, `REQ-RBAC-*` |
| p. 3 | §3 Project Objectives (3–10); §4 Technology Requirements (§4.1 Frontend, §4.2 Backend, §4.3 header) | Objectives 3–9 (contacts/leads, tracking, intent, campaigns, analytics, tasks/notifications, responsive UI) + Objective 10 (optional AI extension); mandatory MERN stack, React/Router/Axios or Fetch/Recharts or Chart.js, Tailwind or Bootstrap, Node/Express/REST/JWT/bcrypt/Mongoose. | `REQ-FE-001`, `REQ-BE-001`, `REQ-M1-004`, `REQ-M1-005`, `REQ-API-001`, `REQ-AI-*` |
| p. 4 | §4.3 Database; §4.4 Additional Technologies; §5 User Roles (§5.1 Admin, §5.2 Sales Manager start) | MongoDB (Atlas or local), Git/GitHub, Postman, Socket.IO, Multer (where file uploads apply); additional libraries allowed within MERN; Admin full access & 7 responsibilities; Sales Manager first 5 responsibilities. | `REQ-DB-001`, `REQ-BE-001`, `REQ-GIT-001`, `REQ-TEST-002`, `REQ-M8-004`, `REQ-ROLE-001`, `REQ-ROLE-002`, `REQ-M1-011`, `REQ-M1-012` |
| p. 5 | §5.2 (cont.); §5.3 Sales Rep; §5.4 Marketing Manager; §6 Module 1 (Features 1–3) | Sales Manager analytics; Sales Rep 6 responsibilities; Marketing Manager 5 responsibilities; role restriction mandate; Module 1 objective & registration, login, logout. | `REQ-ROLE-002`..`005`, `REQ-RBAC-001`, `REQ-M1-001`..`003`, `REQ-M2-010` |
| p. 6 | §6 Module 1 (Features 4–10, Expected Behaviour); §6 Module 2 (Features 1–9) | Password hashing, JWT auth, protected FE routes & BE APIs, RBAC, profile management, password change; 5 expected behaviors; Module 2 objective & 9 company CRUD/search/filter/sort/pagination features. | `REQ-M1-004`..`010`, `REQ-RBAC-002`, `REQ-M2-001`..`005`, `REQ-M2-007`..`009` |
| p. 7 | §6 Module 2 (Company Information, Search/Filter, Expected Behaviour) | 10 company fields (`Company Name`, `Website`, `Industry`, `Location`, `Employee Count`, `Annual Revenue`, `Company Size` [`Small`, `Medium`, `Large`], `Status` [`Prospect`, `Customer`, `Inactive`], `Intent Score`, `Created At`); 7 search/filter/sort rules; MongoDB persistence & backend operations. | `REQ-M2-001`, `REQ-M2-002`, `REQ-M2-006`..`009` |
| p. 8 | §6 Module 3 (Contacts: Objective, Features 1–6, Contact Information) | Multiple contacts per company (ABC Jewellery example); 6 contact features (add, edit, delete, view by company, search, designation); 7 contact fields (`First Name`, `Last Name`, `Email`, `Phone`, `Designation`, `Company ID`, `Created At`). | `REQ-M3-001`, `REQ-M3-002` |
| p. 9 | §6 Module 3 (Lead Features 1–8, Lead Status, Expected Behaviour); §6 Module 4 (Objective) | 8 lead features (create, link company & contact, assign rep, update status, notes, follow-ups, conversion); 7 lead statuses (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`); rep vs manager visibility; Module 4 objective. | `REQ-M3-003`, `REQ-M3-005`..`008`, `REQ-M4-001` |
| p. 10 | §6 Module 4 (Demo Website, Activities to Track, Activity Information) | Fictional ERP demo site with Homepage, Product, Pricing, About, Contact, Brochure download; 6 tracked events (Homepage Visit, Product Page Visit, Pricing Page Visit, Brochure Download, Contact Form Submission, Repeated Visit); 6 activity fields (Company/Visitor ID, Event type, Visited page, Timestamp, Session ID, Metadata). | `REQ-M4-001`..`004`, `REQ-ROLE-005` |
| p. 11 | §6 Module 4 (Expected Behaviour, Important Implementation Note); §6 Module 5 (Rules, Score Classification start) | Real demo API tracking, brochure event, optional enquiry-to-lead, company timeline; simulated company identity / demo association form permitted (no commercial IP enrichment required); Module 5 scoring rules (+5, +10, +20, +15, +30, +10). | `REQ-M4-005`, `REQ-M4-006`, `REQ-M3-010`, `REQ-M5-001` |
| p. 12 | §6 Module 5 (Classification, Example, Required Features 1–6, Additional Req); §6 Module 6 (start) | Score ranges (0–39 Low, 40–69 Medium, 70–100 High), max 100 normalization; ABC Jewellery = 80 High Intent; 6 features (auto-calc, update, classify, display in list/details, sort); backend-owned scoring; prevent duplicate event processing. | `REQ-M5-002`..`007`, `REQ-REL-005` |
| p. 13 | §6 Module 6 (Objective, Example Scenario, Required Features 1–8, Campaign Info part 1) | Marketing manager targeting (Example: Jewellery, India, Intent >= 60, Company Size: Medium or Large); 8 features (create, edit, delete/archive, target audience, select/view companies, status, performance); Campaign fields (Name, Description, Target Industry, Target Location, Min Intent Score, Start Date). | `REQ-M6-001`..`005` |
| p. 14 | §6 Module 6 (Campaign Info part 2, Campaign Analytics, Note); §6 Module 7 (Metrics part 1) | Fields (`End Date`, `Status` [`Draft`, `Active`, `Completed`], `Created By`); 5 campaign analytics metrics; email/ad integrations not mandatory (simulated/demo engagement permitted); Module 7 first 7 KPIs. | `REQ-M6-002`, `REQ-M6-005`..`007`, `REQ-M7-001` |
| p. 15 | §6 Module 7 (Revenue Pipeline, Required Charts, Expected Behaviour); §6 Module 8 (Features 1–7) | `Revenue Pipeline` (estimated value of open opportunities); 6 required charts; backend APIs, live DB records, role-scoped analytics, MongoDB aggregation pipelines; Module 8 objective & 7 task features. | `REQ-M3-009`, `REQ-M7-001`..`005`, `REQ-M8-001`, `REQ-M8-002` |
| p. 16 | §6 Module 8 (Task Status, Notification Requirements 1–5, Socket.IO/MongoDB); §7 Pages (part 1) | Task statuses (`Pending`, `In Progress`, `Completed`, `Overdue`); 5 notification events; Socket.IO real-time + MongoDB persistence; Pages 1–7 (`Login`..`Leads`). | `REQ-M8-002`..`005`, `REQ-UI-001`..`007` |
| p. 17 | §7 Pages (part 2, Navigation); §8 Database Design Requirements (9 Collections, Req 1–3) | Pages 8–13 (`Campaigns`..`Profile`) + role-aware page accessibility; design MongoDB before backend coding; 9 collections (`Users`, `Companies`, `Contacts`, `Leads`, `Activities`, `Campaigns`, `CampaignAccounts`, `Tasks`, `Notifications`); schemas, refs, validation. | `REQ-UI-008`..`014`, `REQ-DB-001`..`011` |
| p. 18 | §8 Database Requirements (4–8, Pre-Backend Submission); §9 Backend API Requirements (part 1) | Types, timestamps, indexes, no unnecessary duplication, relationships; submit DB schema or ER diagram before complete backend development; initial REST endpoints (`POST /api/auth/register`..`GET /api/activities`). | `REQ-DB-001`, `REQ-DB-011`, `REQ-API-001` |
| p. 19 | §9 Backend API Requirements (part 2, Additional Endpoints, Backend Architecture); §10 Frontend (start) | Remaining initial endpoints (`POST /api/activities`..`GET /api/analytics/dashboard`); additional endpoints permitted; structured backend folders (`config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `utils/`, `app.js`, `server.js`), separation of concerns, centralized error handling & HTTP codes; React.js mandate. | `REQ-API-001`, `REQ-API-002`, `REQ-API-004`, `REQ-BE-001`..`003`, `REQ-FE-001` |
| p. 20 | §10 Frontend Requirements (10 Mandatory, 5 Additional); §11 Non-Functional (Performance, Security start) | Reusable components, React Router, forms/validation, API integration, loading/error/success/failure states, responsive layouts, state management, pagination, debounced search, protected auth pages; Performance (4); Security (password hashing). | `REQ-FE-001`..`006`, `REQ-PERF-001`..`004`, `REQ-SEC-001` |
| p. 21 | §11 Non-Functional (Security cont., Reliability, Usability); §12 Optional Extensions (12.1–12.2 start) | Security (5); Reliability (5); Usability (5); Optional AI Extensions header & 12.1 AI Account Summary, 12.2 AI Sales Assistant. | `REQ-SEC-002`..`005`, `REQ-REL-001`..`005`, `REQ-USA-001`..`005`, `REQ-AI-001`, `REQ-AI-002` |
| p. 22 | §12 Optional Extensions (12.2–12.5); §13 Milestones (Milestone 1, Milestone 2 header) | 12.2 example, 12.3 NL Search, 12.4 Advanced Intent Scoring, 12.5 AI Campaign Generator; Milestone 1 expected submissions (problem statement understanding, application workflow, UI wireframes, database design, ER diagram). | `REQ-AI-002`..`005`, `REQ-PLAN-001`, `REQ-UI-015`, `REQ-DB-001` |
| p. 23 | §13 Project Development Milestones (Milestones 2–6 header) | Milestone 2 (Frontend), Milestone 3 (Backend), Milestone 4 (Auth & RBAC), Milestone 5 (Core Business), Milestone 6 (Advanced Functionality) expected submissions. | `REQ-FE-*`, `REQ-BE-*`, `REQ-M1-*`..`REQ-M8-*` |
| p. 24 | §13 Milestones (Milestone 6–7); §14 Testing Requirements (1–11) | Milestone 6 (analytics, tasks, notifications, Socket.IO), Milestone 7 (API/FE testing, bug fixing, GitHub, deployment, demo); Testing scenarios 1–11. | `REQ-M7-*`, `REQ-M8-*`, `REQ-TEST-001`, `REQ-DEP-001`, `REQ-GIT-001` |
| p. 25 | §14 Testing (12, Postman, FE Error Handling); §15 Final Deliverables (1–9, GitHub Req) | Scenario 12 (notifications), Postman API testing, FE failed-API handling; 9 Final Deliverables; GitHub repo checklist (FE, BE, README, install instructions, `.env.example`, screenshots, API docs, no secrets). | `REQ-TEST-001`..`003`, `REQ-API-005`, `REQ-DEL-001`..`009`, `REQ-GIT-001`..`004`, `REQ-SEC-005`, `REQ-DEP-001`, `REQ-DEP-002` |
| p. 26 | §16 Evaluation Criteria; §17 Expected Final Outcome (1–3) | 9 weighted evaluation areas (100% total); qualitative focus on actual implementation and ability to explain DB design, API architecture, business logic, technical decisions; Expected Final Outcome steps 1–3. | `REQ-EVAL-001`..`009`, `REQ-E2E-001` |
| p. 27 | §17 Expected Final Outcome (4–9); §18 Important Instructions for Students (1–10) | Expected Final Outcome steps 4–9; 10 student instructions (problem first, DB planning, module-by-module, clean folders, Git/GitHub, independent API testing before React, live DB dashboards, backend logic, no sensitive exposure, explain every feature). | `REQ-E2E-001`, `REQ-PLAN-001`, `REQ-DB-001`, `REQ-API-005`, `REQ-BE-003`, `REQ-M7-003`, `REQ-SEC-004`, `REQ-EVAL-009` |

---

## 3. Requirement Classification Breakdown (Before vs After `MP-003`)

| Classification | Before (`MP-002` Baseline) | Added / Reclassified (`MP-003` + `MP-003-F01`) | After (`MP-003-F01` Validated) | Definition & Authority |
|---|---:|---:|---:|---|
| **Mandatory (Official)** | 140 | +5 (`REQ-M1-011`, `REQ-M1-012`, `REQ-UI-015`, `REQ-PLAN-001`, `REQ-E2E-001`) | **145** | Explicitly required or directly entailed by `PROJECT DOCUMENTATION.docx.pdf` (§1–§18). |
| **Recommended (Internal Engineering)** | 19 | +1 (`REQ-DB-012`) | **20** | Engineering, security, and governance standards from `PROJECT.md` / `AGENT.md` (not directly mandated in the PDF text). |
| **Conditional (Internal Engineering)** | 0 | +1 (`REQ-AI-006`, reclassified from `Optional` in `MP-003-F01`) | **1** | Internal engineering security, privacy, validation, error-handling, and integration-testing gate (`REQ-AI-006` / `MP-AI-006`) that becomes **mandatory** for any optional AI functionality (`REQ-AI-001`–`005`) if implemented post-`MP-065`. Does not classify optional AI as an official mandatory project feature. |
| **Approved Developer Decision** | 1 | 0 | **1** | Governance/documentation standard explicitly approved via `DEC-*` (`REQ-GIT-005`). |
| **Optional** | 6 | 0 (`REQ-M3-010` + `REQ-AI-001`–`005`; `REQ-AI-006` moved to `Conditional (Internal Engineering)`) | **6** | Explicitly optional per PDF (`REQ-M3-010` in §6 M4; `REQ-AI-001`–`005` in §12). |
| **Evaluation Criteria** | 9 | 0 | **9** | Weighted project grading parameters from PDF §16 (p. 26). |
| **Total** | **175** | **+7** | **182** | All 175 historical `REQ-*` IDs preserved without deletion, reuse, or renumbering. |

---

## 4. Validation of Existing Requirements, Missing Items & Corrections

### 4.1 Summary of Validation Results Across All 182 Requirements

- **163 existing requirements** were verified **Accurate & Valid** as written (minor acceptance/source precision notes recorded below where applicable).
- **12 existing requirements** were **Validated with Corrections / Refinements** (preserving IDs):
  1. `REQ-M1-009`: Updated pending reference to `CL-07` (editable profile fields).
  2. `REQ-M1-010`: Narrowed/clarified to authenticated user password change (`PDF §6 M1 #10`, `MP-021`/`MP-022`), documenting historical split of Admin user CRUD into `REQ-M1-011`.
  3. `REQ-M2-003`: Added `MP-038` to Implementation Tasks (intent breakdown in Company Details).
  4. `REQ-M2-011`: Corrected source citation from `PROJECT.md §6 (p. 2), §12` to `PROJECT.md §6 M2, §9`.
  5. `REQ-M3-009`: Corrected source citation from `PDF §7 Module 7 (p. 15)` to `PDF §6 Module 7 (p. 15)`.
  6. `REQ-M4-001`: Added `PDF §2 (p. 2)` citation for Jewellery ERP business domain.
  7. `REQ-M4-002`: Clarified brochure download option must deliver an actual demo brochure action/asset alongside event emission.
  8. `REQ-ROLE-005`: Expanded source citation to `PDF §5 (p. 4–5), §6 Module 4 (p. 9–11); PROJECT.md §5; AGENT.md §8` explaining the staff-vs-visitor boundary.
  9. `REQ-DB-001`: Reconciled per `MP003-R02` — strictly scoped to official PDF §8 pre-backend database design & schema/ER diagram submission requirement (`UD-14` unconfirmed external mechanism); internal gate separated into `REQ-DB-012`.
  10. `REQ-API-002` / `REQ-API-004` / `REQ-API-005`: Clarified why additional endpoints in §9 are mandatory to satisfy Modules 1–8 (`CL-06`, `UD-03`), added `PDF §11 (p. 21)` to `REQ-API-004`, and added `PDF §14 (p. 25)` to `REQ-API-005`.
  11. `REQ-BE-001` / `REQ-BE-002` / `REQ-REL-005`: Clarified conditional Multer usage ("only where file uploads apply"), clarified suggested folder structure baseline vs `PROJECT.md` §4 proposals, and added `PDF §6 Module 5 (p. 12)` to `REQ-REL-005`.
  12. `REQ-EVAL-009`: Added qualitative explanation/implementation-over-appearance criteria from `PDF §16 (p. 26)` and `§18.10 (p. 27)`.
- **7 missing or separated requirements added**:
  1. `REQ-M1-011` (`Mandatory (Official)`): Admin user account CRUD & role assignment (`PDF §5.1, §7, §9` -> `MP-020` / `MP-022, MP-055, MP-058`). Separates Admin user management cleanly from `REQ-M1-010` password change (`MP-021`).
  2. `REQ-M1-012` (`Mandatory (Official)`): Admin system settings management (`PDF §5.1 p. 4` -> `MP-006, MP-020` / `MP-022`). Previously buried inside `REQ-ROLE-001` without module tracking.
  3. `REQ-UI-015` (`Mandatory (Official)`): UI wireframes prior to full frontend implementation (`PDF §13 Milestone 1 p. 22` -> `MP-011, MP-012` / `MP-011, MP-012, MP-065`).
  4. `REQ-DB-012` (`Recommended (Internal Engineering)`): Internal DB design independent review and developer approval gate (`MP-007` before `MP-013`/`MP-014` per `PROJECT.md §8, AGENT.md §7, DEC-007`). Resolves `MP003-R02` cleanly.
  5. `REQ-PLAN-001` (`Mandatory (Official)`): Problem understanding & end-to-end application workflow before coding (`PDF §13 Milestone 1 p. 22, §18.1 p. 27` -> `MP-003, MP-004` / `MP-003, MP-004, MP-065`).
  6. `REQ-E2E-001` (`Mandatory (Official)`): 9-step end-to-end B2B sales intelligence workflow demonstration (`PDF §17 p. 26–27` -> `MP-054, MP-064` / `MP-054, MP-064, MP-065`).
  7. `REQ-AI-006` (`Conditional (Internal Engineering)` — reclassified in `MP-003-F01` from `Optional`): Conditional AI security, privacy, validation, error handling, DB grounding, output labeling & integration testing (`PROJECT.md §11, AGENT.md §8, DEC-008` -> `MP-AI-006` / `MP-AI-006`). AI functionality (`REQ-AI-001`–`005`) remains optional and deferred until `MP-065` is approved and explicitly authorized (never classified as an official mandatory project feature); if any optional AI functionality is implemented, `REQ-AI-006` becomes mandatory for that functionality.

### 4.2 Complete Existing Requirement Audit Summary by Category

| Prefix | IDs Validated | Result | Implementation Mapping Verified | Verification Mapping Verified |
|---|---|---|---|---|
| `REQ-M1-001`..`012` | 10 existing + 2 new | 8 valid as-is; 2 updated (`009`, `010`); 2 added (`011`, `012`) | `MP-006`, `MP-016`..`MP-021` | `MP-022`, `MP-055`, `MP-057`, `MP-058` |
| `REQ-M2-001`..`011` | 11 existing | 9 valid as-is; 2 updated (`003`, `011`) | `MP-007`, `MP-023`..`MP-025`, `MP-038` | `MP-026`, `MP-036`, `MP-038`, `MP-055`, `MP-056` |
| `REQ-M3-001`..`010` | 10 existing | 7 valid as-is; 3 updated (`004`, `009`, `010`) | `MP-007`, `MP-027`..`MP-030`, `MP-034` | `MP-031`, `MP-036`, `MP-044` |
| `REQ-M4-001`..`009` | 9 existing | 7 valid as-is; 2 updated (`001`, `002`) | `MP-007`, `MP-012`, `MP-025`, `MP-032`..`MP-035`, `MP-063`, `MP-064` | `MP-036`, `MP-039`, `MP-055`, `MP-065` |
| `REQ-M5-001`..`008` | 8 existing | 8 valid as-is (`MP-034`→`MP-037`→`MP-039` gate intact) | `MP-023`..`MP-025`, `MP-034`, `MP-037`, `MP-038` | `MP-026`, `MP-039`, `MP-055`, `MP-058` |
| `REQ-M6-001`..`007` | 7 existing | 6 valid as-is; 1 updated (`002` `CL-02` ref) | `MP-007`, `MP-040`..`MP-042` | `MP-043` |
| `REQ-M7-001`..`006` | 6 existing | 6 valid as-is | `MP-009`, `MP-044`..`MP-047` | `MP-048`, `MP-055`, `MP-056` |
| `REQ-M8-001`..`008` | 8 existing | 7 valid as-is; 1 updated (`002` `CL-05` ref) | `MP-049`..`MP-052` | `MP-053`, `MP-055`, `MP-058` |
| `REQ-ROLE-001`..`005` | 5 existing | 3 valid as-is; 2 updated (`001`, `005`) | `MP-006`, `MP-018`, `MP-020`, `MP-032`, `MP-033` | `MP-022`, `MP-026`, `MP-031`, `MP-036`, `MP-043`, `MP-048`, `MP-055` |
| `REQ-RBAC-001`..`004` | 4 existing | 4 valid as-is | `MP-006`, `MP-017`, `MP-018` | `MP-022`, `MP-031`, `MP-055` |
| `REQ-UI-001`..`015` | 14 existing + 1 new | 13 valid as-is; 1 updated (`012`); 1 added (`015`) | `MP-011`, `MP-012`, `MP-016`, `MP-019`..`MP-052` | `MP-011`, `MP-012`, `MP-022`..`MP-057`, `MP-065` |
| `REQ-DB-001`..`012` | 11 existing + 1 new | 10 valid as-is; 1 reconciled (`001`); 1 added (`012`) | `MP-007`, `MP-014`, `MP-017`..`MP-051` | `MP-007`, `MP-013`, `MP-014`, `MP-022`..`MP-059`, `MP-065` |
| `REQ-API-001`..`005` | 5 existing | 2 valid as-is; 3 updated (`002`, `004`, `005`) | `MP-008`, `MP-013`, `MP-017`..`MP-058`, `MP-063` | Per-module Postman, `MP-054`, `MP-055`, `MP-058`, `MP-065` |
| `REQ-FE-001`..`006` | 6 existing | 6 valid as-is | `MP-004`, `MP-015`..`MP-052` | `MP-054`, `MP-057` |
| `REQ-BE-001`..`004` | 4 existing | 2 valid as-is; 2 updated (`001`, `002`) | `MP-004`, `MP-005`, `MP-013`, `MP-014` | `MP-054`, `MP-058`, `MP-059` |
| `REQ-SEC-001`..`007` | 7 existing | 7 valid as-is | `MP-002`, `MP-013`..`MP-060` | `MP-002`, `MP-022`, `MP-055`, `MP-065` |
| `REQ-PERF-001`..`004` | 4 existing | 4 valid as-is | `MP-007`, `MP-014`..`MP-052` | `MP-056`, `MP-057` |
| `REQ-REL-001`..`005` | 5 existing | 4 valid as-is; 1 updated (`005`) | `MP-013`, `MP-016`..`MP-052` | `MP-039`, `MP-054`, `MP-055`, `MP-058` |
| `REQ-USA-001`..`005` | 5 existing | 5 valid as-is | `MP-010`, `MP-016`..`MP-052` | `MP-057` |
| `REQ-TEST-001`..`005` | 5 existing | 5 valid as-is | `MP-013`..`MP-058` | Per-module Postman, `MP-054`, `MP-055`, `MP-057`, `MP-058`, `MP-065` |
| `REQ-DEP-001`..`003` | 3 existing | 3 valid as-is | `MP-060`, `MP-061` | `MP-062`, `MP-065` |
| `REQ-GIT-001`..`005` | 5 existing | 5 valid as-is | `MP-001`..`MP-065` | `MP-001`, `MP-002`, `MP-002-G01`, `MP-055`, `MP-065` |
| `REQ-DEL-001`..`009` | 9 existing | 9 valid as-is | `MP-004`..`MP-065` | `MP-058`, `MP-062`, `MP-065` |
| `REQ-PLAN-001`, `REQ-E2E-001` | 0 existing + 2 new | 2 added | `MP-003`, `MP-004`, `MP-054`, `MP-064` | `MP-003`, `MP-004`, `MP-054`, `MP-064`, `MP-065` |
| `REQ-AI-001`..`006` | 5 existing (`Optional`) + 1 new (`Conditional (Internal Engineering)`) | 5 valid as-is (`Optional`); 1 added & clarified (`006` — `Conditional (Internal Engineering)`) | `MP-AI-001`..`MP-AI-006` | `MP-AI-006` (mandatory if any optional AI implemented) |
| `REQ-EVAL-001`..`009` | 9 existing | 8 valid as-is; 1 updated (`009`) | `MP-004`..`MP-064` | `MP-022`..`MP-065` |

---

## 5. Eight Mandatory Module Coverage Summaries

### Module 1 — Authentication and User Management (`PDF §5.1, §6 M1, §7, §9, §11`)

- **Objective**: Implement secure user authentication and role-based access control across the private MarketPulse application and APIs.
- **Required Functionality**: User registration (`POST /api/auth/register`), login (`POST /api/auth/login`), logout, bcrypt password hashing, JWT authentication, protected frontend routes, protected backend APIs, role-based authorization, user profile management, password change functionality, Admin user CRUD & role assignment (`GET /api/users` + mutations), and Admin system settings management.
- **Actors & Permissions (Explicit PDF)**:
  - **Admin**: Complete access; manage users; create, update, delete user accounts; assign roles; manage system settings.
  - **All Internal Roles** (`Admin`, `Sales Manager`, `Sales Representative`, `Marketing Manager`): Register/login/logout, access permitted routes/APIs, manage own profile, change own password.
  - **External Visitors**: Must not hold internal staff roles or access private routes.
- **Required Data & Fields**: `Users` collection (`REQ-DB-002`) — credentials, bcrypt password hash, role, profile fields, timestamps (`MP-007` finalizes exact schema).
- **Business Rules**: Never store plain text passwords; validate authentication and authorization on backend (not frontend-only); restrict users from accessing functionality outside their role.
- **Expected Outputs**: Validated auth responses, protected UI navigation, meaningful invalid-credential errors (`401`/`400`), `403` on forbidden role access.
- **Validation & Error Handling**: Validate credentials, registration inputs, ObjectIds, role enums; return clear error messages without exposing password hashes, secrets, or cross-user tokens.
- **Implementation Task IDs**: `MP-006`, `MP-007`, `MP-008`, `MP-016`, `MP-017`, `MP-018`, `MP-019`, `MP-020`, `MP-021`.
- **Verification Task IDs**: `MP-017` (Postman pre-FE), `MP-020`/`MP-021` (Postman pre-UI), `MP-022`, `MP-055`, `MP-057`, `MP-058`.
- **Missing or Ambiguous Requirements**: `UD-01` (registration onboarding & first Admin bootstrap), `UD-02` (permission matrix & team boundaries), `UD-03` (JWT storage, expiry, logout/revocation), `CL-01` (Admin system settings scope/page), `CL-06` (full Admin `/api/users` mutation endpoints), `CL-07` (exact editable profile fields).

### Module 2 — Company and Account Management (`PDF §5, §6 M2, §7, §8, §9`)

- **Objective**: Maintain a centralized MongoDB database of potential and existing customer companies.
- **Required Functionality**: Add company, list all companies with server-side pagination, view individual company details (info + activity timeline + intent score breakdown), update company, delete or archive company, search by name, filter by industry/location/size/status, sort by intent score and annual revenue, assign companies to sales reps.
- **Actors & Permissions (Explicit PDF)**:
  - **Admin**: View all companies (and full access).
  - **Sales Manager**: View company accounts; assign companies to sales representatives.
  - **Sales Representative**: View assigned companies and their activities.
  - **Marketing Manager**: Select target companies for campaigns (`§5.4`).
- **Required Data & Fields**: `Company Name`, `Website`, `Industry`, `Location`, `Employee Count`, `Annual Revenue`, `Company Size` (`Small`, `Medium`, `Large`), `Status` (`Prospect`, `Customer`, `Inactive`), `Intent Score`, `Created At`.
- **Business Rules**: Persist new companies immediately to MongoDB listing; execute search, filter, sort, and pagination against backend data; protect assigned company visibility for Sales Reps.
- **Expected Outputs**: Paginated company list (`GET /api/companies`), single company detail (`GET /api/companies/:id`) with timeline & intent breakdown, persisted CRUD mutations (`POST`, `PUT`, `DELETE`).
- **Validation & Error Handling**: Validate ObjectIds, enum values (`Small/Medium/Large`, `Prospect/Customer/Inactive`), numeric fields (`Employee Count`, `Annual Revenue`), missing records (`404`), and allowlisted sort/filter query parameters.
- **Implementation Task IDs**: `MP-007`, `MP-008`, `MP-023`, `MP-024`, `MP-025`, `MP-038`.
- **Verification Task IDs**: `MP-023` (Postman pre-FE), `MP-026`, `MP-036`, `MP-038`, `MP-055`, `MP-056`, `MP-058`.
- **Missing or Ambiguous Requirements**: `UD-02` (role/team permissions on company mutations), `UD-04` (ownership field, assignment model, delete vs archive & cascade integrity).

### Module 3 — Contact and Lead Management (`PDF §5, §6 M3, §6 M4, §6 M7, §8, §9`)

- **Objective**: Manage individual contacts within target companies and track sales leads through conversion.
- **Required Functionality**: Contacts CRUD + search + list by company (multiple contacts per company); Leads create, link company and contact, assign to sales reps, update status across 7 stages, add notes, schedule follow-ups, track conversion; optional enquiry-to-lead creation.
- **Actors & Permissions (Explicit PDF)**:
  - **Admin**: View all leads (and full access).
  - **Sales Manager**: Assign leads to reps; monitor lead conversion; view leads across their teams.
  - **Sales Representative**: Manage assigned leads, update lead status, add follow-up tasks, record notes and interactions.
- **Required Data & Fields**:
  - `Contacts`: `First Name`, `Last Name`, `Email`, `Phone`, `Designation`, `Company ID`, `Created At`.
  - `Leads`: Company ref, Contact ref, Assigned User ref, Status (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`), Notes, Follow-ups, Estimated Opportunity Value (implied by PDF §6 M7 Revenue Pipeline), timestamps.
- **Business Rules**: Multiple contacts per company; 7 exact lead status stages; reps see/update assigned leads; managers view leads across their teams.
- **Expected Outputs**: Contact lists by company & search results (`GET/POST /api/contacts` + edit/delete); Lead pipeline records (`GET/POST /api/leads`, `PUT /api/leads/:id`, notes/follow-ups).
- **Validation & Error Handling**: Validate referenced Company/Contact/User ObjectIds, valid email/phone formats, valid 7-stage status enum, non-negative estimated value, and cross-user/cross-team access denials (`403`).
- **Implementation Task IDs**: `MP-007`, `MP-008`, `MP-009`, `MP-027`, `MP-028`, `MP-029`, `MP-030`, `MP-034` (optional enquiry-to-lead).
- **Verification Task IDs**: `MP-027`/`MP-029` (Postman pre-FE), `MP-031`, `MP-036`, `MP-044`, `MP-055`, `MP-058`.
- **Missing or Ambiguous Requirements**: `UD-02` (Sales Manager team boundary & Marketing Manager read scope), `UD-07` (estimated value requirement, allowed stage transitions, open pipeline definition), `CL-03` (strict contact-belongs-to-company validation), `CL-04` (automatic vs manual enquiry-to-lead creation).

### Module 4 — ERP Demonstration Website and Activity Tracking (`PDF §2, §6 M4, §7, §8, §9`)

- **Objective**: Provide a fictional Jewellery ERP business website that captures real visitor interactions and sends them to the MarketPulse backend.
- **Required Functionality**: Public demo website with Homepage, Product page, Pricing page, About page, Contact page, and functional Brochure download; visitor/company association via simulated identities or demonstration association form; track 6 event types via `POST /api/activities`; view activities in company timeline (`GET /api/activities` / Company Details).
- **Actors & Permissions (Explicit PDF)**:
  - **External Visitor** (public, unauthenticated): Browses demo pages, downloads brochure, submits contact enquiry, uses demo company association/simulation.
  - **Sales Representative / Sales Manager / Admin**: View recorded company activities in private dashboard (`§5.1`–`§5.3`).
- **Required Data & Fields**: `Activities` collection — `Company ID` or associated `Visitor ID`, `Event type` (6 types: `Homepage Visit`, `Product Page Visit`, `Pricing Page Visit`, `Brochure Download`, `Contact Form Submission`, `Repeated Visit`), `Visited page`, `Timestamp`, `Session identifier`, `Additional event metadata`.
- **Business Rules**: Record actual interactions via backend API (no fake static timelines); simulated identities/demo form permitted (no commercial IP enrichment required); enquiry records activity and optionally creates a lead.
- **Expected Outputs**: Stored `Activities` documents in MongoDB; chronological activity timeline on Company Details page; functional brochure download on demo site.
- **Validation & Error Handling**: Public ingestion must validate event types, payload sizes, identity fields, and rate-limit requests without requiring staff JWT; handle unlinked visitors cleanly.
- **Implementation Task IDs**: `MP-007`, `MP-008`, `MP-009`, `MP-012`, `MP-025`, `MP-032`, `MP-033`, `MP-034`, `MP-035`.
- **Verification Task IDs**: `MP-034` (Postman pre-FE), `MP-036`, `MP-039`, `MP-055`, `MP-058`.
- **Missing or Ambiguous Requirements**: `UD-05` (repeated visit detection vs new session vs duplicate retry; anonymous-to-company retroactive linking), `CL-04` (enquiry-to-lead creation behavior).

### Module 5 — Buying Intent Scoring Engine (`PDF §6 M5, §8, §11`)

- **Objective**: Automatically evaluate company buying interest on the backend based on recorded website activities.
- **Required Functionality**: Apply initial scoring rules (`Homepage Visit +5`, `Product Page Visit +10`, `Pricing Page Visit +20`, `Brochure Download +15`, `Contact Form Submission +30`, `Repeated Website Visits +10`); normalize/cap final score at `100`; classify as Low (`0–39`), Medium (`40–69`), High (`70–100`); auto-update company score & classification when activities are recorded (`MP-034` + `MP-037` integration); display score in company listing, breakdown in details, and sort companies by score; prevent duplicate event processing.
- **Actors & Permissions (Explicit PDF)**:
  - **Backend System**: Owns all score calculation and deduplication; triggered by activity ingestion.
  - **Admin / Sales Manager / Sales Rep / Marketing Manager**: Consume intent scores, breakdowns, and intent-sorted/filtered lists per role scope.
- **Required Data & Fields**: `Companies.intentScore` (and classification/breakdown derived or persisted), `Activities` event type + idempotency metadata (`MP-007` / `MP-009`).
- **Business Rules**: Exact weights (+5/+10/+20/+15/+30/+10), exact bands (`0–39`, `40–69`, `70–100`), max `100` cap, backend calculation (never exclusively frontend, never trust client-supplied scores), prevent accidental duplicate event processing.
- **Expected Outputs**: Updated company `intentScore` and classification immediately after valid non-duplicate activity; transparent score breakdown per event type; accurate sorting by intent score.
- **Validation & Error Handling**: Reject unknown event types, ignore/deduplicate retried duplicate events without double-counting, handle concurrent events atomically/recoverably without score drift.
- **Implementation Task IDs**: `MP-007`, `MP-009`, `MP-023`, `MP-024`, `MP-025`, `MP-034`, `MP-037` (integration), `MP-038`.
- **Verification Task IDs**: `MP-026`, `MP-039` (integration, thresholds `39/40/69/70/100`, deduplication, concurrency), `MP-055`, `MP-058`.
- **Missing or Ambiguous Requirements**: `UD-06` (idempotency key, unique index, atomic/recoverable recomputation under concurrent retries; plus confirming whether `Math.min(100, sum)` baseline caps per-event accumulation or imposes per-event-type caps).

### Module 6 — Campaign Management (`PDF §5.4, §6 M6, §7, §8, §9`)

- **Objective**: Enable marketing managers to create targeted B2B campaigns, associate matching companies, and monitor campaign performance.
- **Required Functionality**: Create, edit, delete or archive campaigns; define target criteria (`Industry`, `Location`, `Minimum Intent Score`, plus `Company Size` per PDF p. 13 example); query matching companies from backend; select & view associated companies (`CampaignAccounts`); track status (`Draft`, `Active`, `Completed`); view 5 campaign performance metrics.
- **Actors & Permissions (Explicit PDF)**:
  - **Marketing Manager**: Create campaigns, define target audiences, select target companies, monitor campaign performance.
  - **Admin**: View all campaigns and analytics (full access).
- **Required Data & Fields**:
  - `Campaigns`: `Campaign Name`, `Description`, `Target Industry`, `Target Location`, `Minimum Intent Score`, `Start Date`, `End Date`, `Status` (`Draft`, `Active`, `Completed`), `Created By`, plus optional/confirmed `Target Company Size` (`CL-02`).
  - `CampaignAccounts`: Campaign ref + Company ref (M:N association).
- **Business Rules**: Backend queries match companies to criteria; email delivery and external ad integrations are NOT mandatory (simulated or demo-recorded engagement allowed); statuses restricted to `Draft`, `Active`, `Completed`.
- **Expected Outputs**: Campaign CRUD (`GET/POST /api/campaigns` + mutations), matched/selected companies list, Campaign Details performance view (`Total targeted companies`, `Total contacts targeted`, `Number of enquiries`, `Number of converted leads`, `Campaign conversion rate`).
- **Validation & Error Handling**: Validate date ranges (`End Date >= Start Date`), `Minimum Intent Score` (`0–100`), status enums, unique Campaign-Company pairs, and role access (`403` for unauthorized roles).
- **Implementation Task IDs**: `MP-007`, `MP-008`, `MP-009`, `MP-040`, `MP-041`, `MP-042`.
- **Verification Task IDs**: `MP-040` (Postman pre-FE), `MP-042` (Postman pre-UI if separate endpoint), `MP-043`, `MP-055`, `MP-058`.
- **Missing or Ambiguous Requirements**: `UD-08` (dynamic vs snapshot audience, enquiry/lead attribution to campaigns, conversion rate denominator, target achievement definition), `CL-02` (`Target Company Size` field in schema vs PDF p. 13 example).

### Module 7 — Dashboard and Analytics (`PDF §5, §6 M7, §7, §9, §18.7`)

- **Objective**: Provide a live, database-driven analytics dashboard scoped to each user's role.
- **Required Functionality**: 8 KPI metrics (`Total Companies`, `Total Contacts`, `Total Leads`, `High Intent Accounts`, `Active Campaigns`, `Converted Leads`, `Conversion Rate`, `Revenue Pipeline`); at least 6 charts (`Leads by status`, `Companies by industry`, `Monthly lead generation`, `Campaign performance`, `High-intent companies`, `Sales representative performance`); MongoDB aggregation pipelines; live backend APIs (`GET /api/analytics/dashboard` + supporting endpoints); role-based data scoping.
- **Actors & Permissions (Explicit PDF)**:
  - **Admin**: Application-wide analytics.
  - **Sales Manager**: Sales analytics (across team/reps).
  - **Sales Representative**: Scoped to assigned accounts/leads (not org-wide).
  - **Marketing Manager**: Marketing analytics (campaigns, audiences, engagement).
- **Required Data & Fields**: Aggregates across `Companies`, `Contacts`, `Leads` (including estimated value), `Campaigns`, `CampaignAccounts`, and `Users`.
- **Business Rules**: Must reflect live DB records and update when underlying data changes; zero hardcoded or random dashboard metrics; users only see authorized analytics.
- **Expected Outputs**: Structured KPI payload and chart series data rendered via Recharts/Chart.js on Dashboard page.
- **Validation & Error Handling**: Handle zero denominators (e.g., 0 leads → 0% conversion), empty collections, invalid date filters, and cross-role access denial.
- **Implementation Task IDs**: `MP-008`, `MP-009`, `MP-044`, `MP-045`, `MP-046`, `MP-047`.
- **Verification Task IDs**: `MP-044`/`MP-045` (Postman pre-FE), `MP-048`, `MP-055`, `MP-056`, `MP-058`.
- **Missing or Ambiguous Requirements**: `UD-02` (exact analytics visibility per role), `UD-07` (open opportunity statuses & estimated value for `Revenue Pipeline`), `UD-10` (currency, time zone, monthly date range window, conversion formulas & zero-denominator rules).

### Module 8 — Tasks and Real-Time Notifications (`PDF §4.4, §6 M8, §7, §8, §9`)

- **Objective**: Enable follow-up task management and deliver persistent, real-time notifications for critical business events.
- **Required Functionality**: Create tasks, assign to users, associate with companies or leads, set due dates, update status (`Pending`, `In Progress`, `Completed`, `Overdue`), mark completed, view pending/overdue tasks; generate notifications on 5 events (high-intent company identified, new lead assigned, follow-up task approaching due date, lead changes status, campaign reaches target); real-time delivery via Socket.IO; persistent history in MongoDB (`GET /api/notifications` + read state).
- **Actors & Permissions (Explicit PDF)**:
  - **Sales Representative**: Add follow-up tasks; view/manage assigned tasks and own notifications.
  - **Sales Manager / Admin**: Create/assign/monitor tasks per permission matrix; receive relevant notifications.
  - **Marketing Manager**: Receive campaign target notifications (exact scope finalized in `MP-006`/`MP-009`).
- **Required Data & Fields**:
  - `Tasks`: Assigned user ref, Company/Lead ref, Due date, Status (`Pending`, `In Progress`, `Completed`, `Overdue`), timestamps.
  - `Notifications`: Recipient user ref, Event type, Related entity ref, Message, Read state, timestamps.
- **Business Rules**: 4 exact task statuses; 5 mandatory notification triggers; persist notifications in MongoDB alongside Socket.IO emission.
- **Expected Outputs**: Task list/filters (`GET/POST /api/tasks` + updates), real-time Socket.IO toast/badge updates, persistent Notification list (`GET /api/notifications`).
- **Validation & Error Handling**: Authenticate Socket.IO connections, enforce user-room isolation (no cross-user notification leakage), prevent duplicate notifications on retries/reminders, validate task dates/status transitions/ObjectIds.
- **Implementation Task IDs**: `MP-007`, `MP-008`, `MP-009`, `MP-049`, `MP-050`, `MP-051`, `MP-052`.
- **Verification Task IDs**: `MP-049`/`MP-051` (Postman pre-FE/Socket), `MP-053` (offline users, reconnects, isolation, triggers), `MP-055`, `MP-058`.
- **Missing or Ambiguous Requirements**: `UD-09` (approaching due-date reminder window, scheduler restart recovery, deduplication keys), `CL-05` (`Overdue` status computed on read vs scheduled update), `UD-08` (campaign target achievement criteria for trigger #5).

---

## 6. Validation of Important Business Rules

The table below separates **PDF-explicit mandatory rules** from **proposed implementation decisions** awaiting developer approval in `MP-006`–`MP-009`:

| Domain | Explicitly Documented in PDF | Implementation Decisions Requiring Developer Approval (`UD-*` / `CL-*`) |
|---|---|---|
| **Role Access & Resource Ownership** | 4 internal roles (`Admin`, `Sales Manager`, `Sales Representative`, `Marketing Manager`); Admin full access; Sales Manager views accounts, manages reps, assigns companies/leads, views sales analytics & team leads; Sales Rep views assigned companies/activities, manages assigned leads, adds tasks/notes; Marketing Manager creates campaigns, targets companies, views marketing analytics; backend enforces role restrictions (`PDF §5, §6 M1/M3`). | Exact action-by-resource matrix (`UD-02`); Sales Manager team grouping mechanism; whether Marketing Manager can read Companies/Contacts/Leads; Sales Rep ability to create/edit companies; Company owner field & delete-vs-archive policy (`UD-04`); Admin system settings scope (`CL-01`); editable profile fields (`CL-07`). |
| **Company & Contact Relationships** | A company may have multiple contacts; each contact stores `Company ID` (`PDF §6 M3 p. 8`). | Cascading/blocking behavior if a company with contacts/leads/activities is deleted or archived (`UD-04`). |
| **Lead Assignment & Lifecycle** | Lead linked to company & contact, assigned to sales rep; 7 required stages: `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost` (`PDF §6 M3 p. 9`). | Allowed stage transition graph (e.g., whether `Converted`/`Lost` are terminal or reopenable), `Estimated Value` requirement (`UD-07`), strict contact-belongs-to-company check (`CL-03`), auto vs manual demo enquiry-to-lead (`CL-04`). |
| **ERP Website Tracking & Identity** | 6 pages/actions (Home, Product, Pricing, About, Contact, Brochure download); 6 tracked events; stores Company/Visitor ID, Event type, Visited page, Timestamp, Session ID, Metadata; simulated identities or demo association form allowed (`PDF §6 M4 pp. 9–11`). | Exact visitor-to-company linking flow & retroactive linking of anonymous session events; exact definition of `Repeated Visit` vs multi-page navigation within one session vs retry (`UD-05`). |
| **Intent Scoring & Duplicates** | Weights: Home `+5`, Product `+10`, Pricing `+20`, Brochure `+15`, Contact Form `+30`, Repeated Visit `+10`; Ranges: `0–39` Low, `40–69` Medium, `70–100` High; normalized to max `100`; backend-calculated; prevent accidental duplicate event processing (`PDF §6 M5 pp. 11–12`). | Exact idempotency key format, unique DB index, atomic/recoverable recomputation strategy (`UD-06`); whether raw sum simply caps at `100` (`Math.min(100, sum)`) or also limits repeat points per session/window; high-intent crossing notification behavior. |
| **Campaign Targeting & Metrics** | Target Industry, Target Location, Min Intent Score, Start/End dates, Status (`Draft`, `Active`, `Completed`), `Created By`; PDF example includes `Company Size: Medium or Large`; 5 analytics metrics; email/ads not mandatory (`PDF §6 M6 pp. 13–14`). | Including `Target Company Size` as a schema field (`CL-02`); dynamic vs snapshot `CampaignAccounts` membership; attribution of enquiries & converted leads to campaigns; conversion rate denominator; campaign target achievement definition (`UD-08`). |
| **Dashboard Metrics & Revenue Pipeline** | 8 KPIs (`Revenue Pipeline` = estimated value of open opportunities); 6 required charts; backend APIs & MongoDB aggregation pipelines; live DB reflection; role-scoped (`PDF §6 M7 pp. 14–15`). | Which lead stages count as "open opportunities" (`UD-07`); exact formulas, currency symbol/unit, timezone boundaries, monthly chart lookback window, zero-denominator handling (`UD-10`). |
| **Tasks, Overdue & Notifications** | Statuses: `Pending`, `In Progress`, `Completed`, `Overdue`; 5 notification triggers (high-intent company, new lead assigned, task approaching due date, lead status change, campaign reaches target); Socket.IO real-time + MongoDB history (`PDF §6 M8 pp. 15–16`). | Computed-on-read vs scheduled `Overdue` status update (`CL-05`); reminder lead-time window (e.g., 24h), scheduler restart recovery, notification deduplication keys (`UD-09`), and Socket.IO auth/room topology. |

---

## 7. Official Requirements vs Internal Controls (`MP003-R01`, `MP003-R02`, `MP003-R03`, `UD-14`)

1. **`MP003-R01` — Execution Workflow Ordering (`PROJECT.md` §13)**:
   - **Finding**: `PROJECT.md` §13 previously listed Optional AI as Step 9 and Deployment/Documentation/Presentation/Demo Video as Step 10, contradicting `DEC-008`.
   - **Resolution**: Reordered `PROJECT.md` §13 so Step 9 covers deployment, final documentation, presentation, demo video, and `MP-065` Final Submission Audit, and Step 10 restricts Optional AI strictly to post-`MP-065` approval plus explicit developer authorization.
2. **`MP003-R02` — Database Design Gate Separation (`REQ-DB-001` vs `REQ-DB-012` vs `UD-14`)**:
   - **Official PDF Requirement (`REQ-DB-001` — Mandatory Official)**: `PDF §8 (p. 17–18)` and `§13 Milestone 1 (p. 22)` require designing the MongoDB database and submitting the database schema or ER diagram before proceeding with complete backend development.
   - **Internal Engineering Controls (`REQ-DB-012` — Recommended Internal Engineering)**: `PROJECT.md §8`, `AGENT.md §7`, and `DEC-007` require internal database design, ER diagram preparation, independent ChatGPT review, explicit developer approval of `MP-007`, and repository documentation before `MP-013`/`MP-014`.
   - **Unconfirmed External Mechanism (`UD-14` — Revisit in `MP-007`)**: External/course-portal submission remains unconfirmed (`MP-003-F01`). Revisit the external submission requirement during `MP-007` before proceeding through the database design approval gate. Internal repository files alone must not be assumed to satisfy an external submission obligation, and external submission must never be claimed as having occurred or being unnecessary without evidence.
3. **`MP003-R03` — Conditional AI Security & Quality Gate (`REQ-AI-006` vs `REQ-AI-001`–`005`)**:
   - **Optional Feature Scope (`REQ-AI-001`–`REQ-AI-005` — Optional)**: AI functionality remains optional and is permitted only after `MP-065` is approved (`DEC-008` / `UD-13`) and explicit developer authorization is granted; it is never classified as an official mandatory project feature.
   - **Conditional Internal Engineering Mandate (`REQ-AI-006` — Conditional (Internal Engineering))**: If any optional AI functionality is implemented, its security, privacy, validation, error handling, DB grounding, output labeling, and integration testing (`MP-AI-006`) become **mandatory** for that implemented functionality, preserving the distinction between official PDF requirements and internal engineering controls.

---

## 8. Unresolved Decisions & Clarifications Register

### 8.1 Outstanding `UD-*` Decisions (`UD-01`–`UD-12`, `UD-14`; `UD-13` Resolved via `DEC-008`)

| ID | Exact Ambiguity | Relevant PDF Evidence | Available Options | Recommended Option & Reasoning | Impact of Decision | Finalize In | Blocks `MP-003`? |
|---|---|---|---|---|---|---|---|
| `UD-01` | Registration onboarding policy and first Admin bootstrap (PDF §6 M1 has open `/api/auth/register` while §5.1 gives Admin full control). | PDF §5.1 (p. 4), §6 M1 (p. 5–6), §9 (p. 18) | (A) Public registration creates lowest-privilege role (`Sales Representative`) + secure seeded Admin; (B) Admin-only user creation + invite flow; (C) Public registration pending Admin approval. | **(A)** Preserve `/api/auth/register` per PDF §6/§9 while blocking privileged role self-assignment and seeding initial Admin securely via CLI/env script. | Auth backend (`POST /api/auth/register`), Admin user creation, testing bootstrap. | `MP-006` / `MP-017` | No (blocks `MP-006`/`MP-017`) |
| `UD-02` | Action-by-resource permission matrix and Sales Manager team boundaries (PDF §5.2 mentions "across their teams" without defining team assignment). | PDF §5.1–§5.4 (p. 4–5), §6 M3 (p. 9), §6 M7 (p. 15) | (A) Add `managerId` on Sales Rep users to define teams; (B) Single global Sales team viewed by all Sales Managers; (C) Explicit team collection/entity. | **(A)** Add optional `managerId` on `Users` (with fallback or clear seed assignment) so Sales Managers oversee their assigned reps without adding a 10th collection. | RBAC middleware, `Users` schema, Company/Lead/Analytics scoping. | `MP-006` | No (blocks `MP-006`/`MP-018`) |
| `UD-03` | JWT storage, expiry, logout semantics (stateless vs server-side revocation) and CSRF implications. | PDF §4.2 (p. 3), §6 M1 (p. 5–6), §11 (p. 21) | (A) Short-lived Bearer JWT in memory/sessionStorage + client logout (honestly documented); (B) HttpOnly cookie JWT + CSRF protection; (C) Short-lived JWT + DB token blocklist/refresh rotation. | **(A)** or **(B)** with explicit threat-model documentation; **(B)** prevents XSS token theft (with CSRF token/SameSite), while **(A)** is simpler for Postman/SPA + Socket.IO auth. Never claim server revocation if stateless. | Auth API responses, frontend Axios client, Socket.IO handshake, Postman tests. | `MP-006` / `MP-008` / `MP-017` | No (blocks `MP-006`/`MP-008`/`MP-017`) |
| `UD-04` | Company ownership/assignment field and delete-versus-archive referential integrity (`DELETE /api/companies/:id`). | PDF §5.2–§5.3 (p. 4–5), §6 M2 (p. 6–7), §9 (p. 18) | (A) `assignedTo` rep ref on Company + soft archive (`status: Inactive` or `isArchived`) when linked records exist, hard delete only if unreferenced or Admin-forced; (B) Hard delete with cascade; (C) Strict block on delete if contacts/leads exist. | **(A)** Preserve historical analytics/leads/activities via archive (`Inactive`/soft-archive) while supporting `DELETE /api/companies/:id` safely. | `Companies` schema, Company details/list queries, Lead/Activity/Analytics integrity. | `MP-006` / `MP-007` | No (blocks `MP-007`/`MP-023`) |
| `UD-05` | Repeated visit detection and anonymous visitor-to-company identity linking on the demo site. | PDF §6 M4 (p. 10–11), §6 M5 (p. 11–12) | (A) Demo site lets visitor select/identify a simulated company + browser `sessionId`/`visitorId`; new session or >30m gap emits `Repeated Visit`; (B) Separate anonymous `visitorId` linked later upon Contact Form submission. | **(A) + (B) hybrid**: Support a clear demo Company Switcher / association form AND `visitorId` cookie/localStorage that links prior anonymous session events on form submission, with explicit session-gap rule for `Repeated Visit`. | Demo site UX, `Activities` schema, `POST /api/activities`, intent scoring. | `MP-009` / `MP-033` | No (blocks `MP-009`/`MP-012`/`MP-033`) |
| `UD-06` | Activity ingestion idempotency and atomic/recoverable intent score updates under concurrent retries. | PDF §6 M5 (p. 12), §11 (p. 21) | (A) Client-generated UUID `eventId` with unique index on `Activities.eventId` + atomic MongoDB transaction or idempotent `recomputeIntent(companyId)` from persisted events; (B) Server-side time-window dedupe hash without `eventId`. | **(A)** Unique `eventId` index prevents duplicate inserts on network retries; recomputing or transactionally updating `intentScore` guarantees consistency under concurrency. | `Activities` index design, `POST /api/activities`, scoring service, concurrency tests. | `MP-007` / `MP-009` | No (blocks `MP-007`/`MP-009`/`MP-034`) |
| `UD-07` | Lead `estimatedValue` field, allowed 7-stage transitions, and `Revenue Pipeline` open-stage definition. | PDF §6 M3 (p. 9), §6 M7 (p. 15) | (A) Optional/required numeric `estimatedValue` (default 0) + open stages = `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`; (B) Strict linear transitions only; (C) Flexible transitions with validation (e.g., `Converted`/`Lost` terminal unless Admin/Manager reopens). | **(A) + (C)**: Require non-negative `estimatedValue` (default 0 if omitted), define open pipeline as the 5 non-terminal stages, and allow forward/backward progression among open stages with explicit transition rules. | `Leads` schema, Lead UI forms, Revenue Pipeline KPI. | `MP-007` / `MP-009` | No (blocks `MP-007`/`MP-009`/`MP-029`) |
| `UD-08` | Campaign audience selection (dynamic vs snapshot), enquiry/lead attribution, conversion denominator, and target achievement trigger. | PDF §6 M6 (p. 13–14), §6 M8 (p. 16) | (A) Query-assisted selection saved as `CampaignAccounts` snapshot + optional `campaignId` attribution or date-window+company match + numeric `targetEnquiries`/`targetConversions` field; (B) Fully dynamic audience recomputed on read. | **(A)** Saving selected companies in `CampaignAccounts` directly uses the PDF's required 7th collection (`CampaignAccounts`) and makes campaign metrics deterministic; add explicit target goal field to trigger notification #5. | `Campaigns` & `CampaignAccounts` schemas, campaign analytics, notification trigger #5. | `MP-009` | No (blocks `MP-009`/`MP-040`) |
| `UD-09` | Task due-date reminder lead time, scheduler restart recovery, and notification deduplication. | PDF §6 M8 (p. 15–16) | (A) In-process periodic check (e.g., every 15 min + startup catch-up) notifying once within 24h of due date using unique `dedupeKey` index on `Notifications`; (B) Read-time reminder generation only. | **(A)** Persistent `dedupeKey` in MongoDB survives server restarts without duplicate alerts while keeping Node monolith simple (no Redis/BullMQ needed). | `Notifications` schema/indexes, background job in `MP-051`, Socket.IO emissions. | `MP-009` | No (blocks `MP-009`/`MP-049`/`MP-051`) |
| `UD-10` | Currency, timezone, monthly date range, analytics formulas, and zero-denominator behavior. | PDF §6 M7 (p. 14–15) | (A) INR (`₹`) or USD (`$`) documented consistently, UTC storage + ISO month grouping (last 6/12 months), `0` on zero denominator; (B) User-configurable currency/timezone. | **(A)** Document consistent single currency (e.g., INR `₹` matching Indian Jewellery ERP examples like Mumbai/India, or USD `$` — confirm preference), UTC date boundaries, and exact formulas returning `0` when denominator is `0`. | `MP-009` formulas, `MP-044`/`MP-045` aggregation pipelines, `MP-046` formatting. | `MP-009` | No (blocks `MP-009`/`MP-044`/`MP-045`) |
| `UD-11` | Application topology, library selections (`Vite`, `Tailwind`, `Axios`, `Recharts`, `Zod`, `Helmet`, test runner), and deployment platforms. | PDF §4.1–4.4 (p. 3–4), §15 (p. 25) | (A) Modular monolith (`backend/`, `frontend/`, `demo-website/`) using Vite, Tailwind CSS, Axios, Recharts, Zod, Helmet, Vitest/Jest + Supertest, deployed on Render + Vercel + MongoDB Atlas; (B) Bootstrap / Chart.js / CRA alternatives. | **(A)** Aligns with `PROJECT.md` §4 defaults, satisfies all PDF §4 MERN options, and avoids deprecated CRA tooling; verify Render WebSocket/free-tier behavior before `MP-060`. | Repo structure, `package.json` dependencies, `MP-004`/`MP-005`, deployment. | `MP-004` / `MP-005` / `MP-060` | No (blocks `MP-004`+) |
| `UD-12` | Project submission deadline (14 Dec 2026) vs assessment window (15–18 Dec 2026) and developer-reported selection order ("Aptitude assessment first") — **Inconsistency Unresolved**. | None in PDF (reported in `PROJECT.md` §2; developer statements confirmed in `MP-003-F01`) | (A) Obtain developer confirmation clarifying whether "aptitude assessment first" refers to project submission or the subsequent project evaluation round without inventing a revised date; (B) Keep design/implementation sequencing independent of unconfirmed external round timing. | **(A)** Preserve confirmed statements (`14 Dec 2026` submission deadline, `15–18 Dec 2026` assessment window, aptitude assessment first) and keep the inconsistency explicitly unresolved until the developer clarifies. | Project timeline & Phase 14–15 scheduling (does not alter functional requirements). | `MP-003-F01` (recorded) / prior to `MP-060` | **No** (does not block `MP-003`/`MP-003-F01` or Phase 02 design) |
| `UD-13` | Optional AI entry gate (`MP-059` vs `MP-062` vs `MP-065`). | PDF §12 (p. 21–22) | **Resolved (`DEC-008`)**: Permitted only after `MP-065` Approved + explicit developer authorization. | **Resolved (`DEC-008`)**. | Enforced across `PROJECT.md` §11/§13, `AGENT.md` §8, `docs/progress.md`, `docs/requirements-traceability.md`. | Resolved (`MP-002-F02`) | No (`Resolved`) |
| `UD-14` | External/course-portal database design submission requirement vs internal `MP-007` review/approval gate (**Remains Unconfirmed**). | PDF §8 (p. 18), §13 Milestone 1 (p. 22) | (A) Confirm during `MP-007` whether external/course-portal submission is required in addition to internal DB design, ER diagram, independent review, developer approval, and repo documentation; (B) Record external submission evidence separately if required. | **Revisit during `MP-007` before proceeding through the database design approval gate**; keep internal DB design, ER diagram, independent review, developer approval, and repository documentation mandatory (`REQ-DB-012`), and never claim external submission has occurred or is unnecessary. | Closing `MP-007` gate before `MP-013`/`MP-014`. | `MP-003-F01` (recorded) / `MP-007` (revisit before gate closure) | **No** (does not block `MP-003`/`MP-003-F01` or `MP-004`–`MP-006`; gates `MP-007`→`MP-013`) |

### 8.2 Clarifications from `docs/requirements-traceability.md` §6 (`CL-01`–`CL-07`)

| ID | Exact Ambiguity | Relevant PDF Evidence | Available Options | Recommended Option & Reasoning | Impact of Decision | Finalize In | Blocks `MP-003`? |
|---|---|---|---|---|---|---|---|
| `CL-01` | Admin "Manage system settings" scope (`REQ-ROLE-001`, `REQ-M1-012`) vs 13-page list in §7 omitting a dedicated Settings page (`REQ-UI-012`). | PDF §5.1 (p. 4), §7 (p. 16–17) | (A) Include lightweight configurable settings (e.g., intent weights/thresholds or organization defaults) inside User Management or a Settings tab/sub-view; (B) Dedicated `/settings` Admin route; (C) Document as future/minimal organization config. | **(A)** Provide an Admin-only "System Settings" panel/tab inside `User Management` (keeping the exact 13 top-level pages from PDF §7) managing safe non-destructive defaults (e.g., task reminder window / org name) while preserving baseline intent rule integrity. | Admin UI, backend settings endpoint (if any), `MP-006`/`MP-011`/`MP-020`. | `MP-006` / `MP-011` | No |
| `CL-02` | Campaign `Target Company Size` field: present in PDF §6 M6 example (`Company Size: Medium or Large`) but omitted in Campaign Information table (`REQ-M6-002`, `REQ-M6-003`). | PDF §6 M6 (p. 13–14) | (A) Add optional `targetCompanySizes` array/enum field (`Small`, `Medium`, `Large`) to `Campaigns`; (B) Filter dynamically in UI without persisting; (C) Omit company size targeting. | **(A)** Persist optional `targetCompanySizes` on `Campaigns` so the PDF p. 13 Jewellery/India/Medium-or-Large example works end-to-end and saves cleanly. | `Campaigns` schema (`MP-007`), `POST/PUT /api/campaigns`, Campaign form UI. | `MP-007` / `MP-009` | No |
| `CL-03` | Contact-Company consistency during Lead creation (`REQ-M3-004`). | PDF §6 M3 (p. 8–9); `PROJECT.md` §6 M3 | (A) Strictly require `contact.companyId === lead.companyId` on create/update; (B) Allow unlinked/optional contact or cross-company contact. | **(A)** Enforce `contact.companyId === lead.companyId` (when `contactId` is provided) on backend to prevent orphaned/inconsistent CRM data. | Lead validation logic in `MP-009`/`MP-029` and Lead UI dropdown filtering. | `MP-009` | No |
| `CL-04` | Automatic vs manual Enquiry-to-Lead creation (`REQ-M3-010`: "optionally create a lead"). | PDF §6 M4 (p. 11) | (A) Automatically create a `New` unassigned lead on demo contact enquiry (if company/contact resolved); (B) Create lead manually from enquiry timeline via one-click button; (C) Configurable setting. | **(B)** or **(A)** — **(B)** (one-click "Convert Enquiry to Lead" in dashboard, or optional flag) avoids noisy spam leads from public forms while fulfilling PDF M4 cleanly; confirm preference in `MP-009`. | `POST /api/activities`, Lead creation flow, public spam risk. | `MP-009` | No |
| `CL-05` | Task `Overdue` status handling (`REQ-M8-002`): stored transition vs computed on read/query. | PDF §6 M8 (p. 15–16) | (A) Evaluate `Overdue` on read/query (`dueDate < now && status !== 'Completed'`) AND/OR sync via periodic job; (B) Stored status mutated only by cron job; (C) Manual status selection only. | **(A)** Compute/project `Overdue` dynamically on query/read AND sync via periodic check so overdue lists are always real-time accurate even if a cron hasn't ticked yet. | `Tasks` schema/service, Task filters, reminder job (`UD-09`). | `MP-009` | No |
| `CL-06` | Full Admin user management API endpoints (`REQ-M1-011`, `REQ-API-002`) beyond `GET /api/users` listed in PDF §9. | PDF §5.1 (p. 4), §9 (p. 18–19) | (A) Add `POST /api/users`, `GET /api/users/:id`, `PUT /api/users/:id` (role/status/profile), `DELETE /api/users/:id`; (B) Keep only `GET /api/users` + `PATCH /api/users/:id/role`. | **(A)** Full Admin CRUD (`POST/GET/PUT/DELETE /api/users`) is required to satisfy PDF §5.1 ("Create, update, and delete user accounts. Assign user roles."). | `MP-008` REST API contract, `MP-020` Admin User Management. | `MP-008` | No |
| `CL-07` | Exact editable User Profile fields (`REQ-M1-009`) vs Admin-controlled fields (e.g., role, active status). | PDF §6 M1 (p. 6), §5.1 (p. 4) | (A) Self-service profile edits `name`, `phone`, `department`/bio only; `role` and `isActive` locked to Admin; (B) Also allow email change with re-validation. | **(A)** Prevent privilege escalation by restricting self-service profile updates to non-privileged fields (`name`, contact info) while keeping `role` Admin-only. | `Users` schema, `PUT /api/users/me` (or `/api/auth/profile`), `MP-021`. | `MP-006` / `MP-008` | No |

---

## 9. Roadmap Coverage & Dependency Validation

A complete inspection and DAG validation was performed across `docs/progress.md`:

- **65 Mandatory Tasks (`MP-001`–`MP-065`)**: All 65 IDs are unique, sequentially ordered across Phases 01–15, and map cleanly to all 145 Mandatory Official, 20 Recommended Internal Engineering, 1 Approved Decision, and 9 Evaluation Criteria items.
- **6 Optional AI Tasks (`MP-AI-001`–`MP-AI-006`)**: Deferred and gated on `MP-065` Approved (`DEC-008` / `UD-13`) + explicit developer authorization; if any optional AI functionality (`MP-AI-001`–`005`) is implemented, `MP-AI-006` (`REQ-AI-006`, `Conditional (Internal Engineering)`) becomes mandatory for that functionality.
- **Zero Circular Dependencies**: Verified programmatically via topological/DFS check across all 65 mandatory tasks.
- **Key Governance Gates Verified**:
  1. **Database Design Gate (`MP-007` → `MP-013`/`MP-014`)**: Enforced in prerequisites; internal review/approval (`REQ-DB-012`) and official PDF pre-backend submission (`REQ-DB-001` / `UD-14`, to be revisited during `MP-007` before gate closure) properly represented.
  2. **Independent API Testing Before Frontend Integration**: Enforced across all backend/frontend pairs (`MP-017`→`MP-019`, `MP-023`→`MP-024`, `MP-027`→`MP-028`, `MP-029`→`MP-030`, `MP-034`→`MP-035`, `MP-040`→`MP-041`, `MP-044`/`MP-045`→`MP-046`, `MP-049`→`MP-050`, `MP-051`→`MP-052`). Note: full-stack tasks `MP-020`, `MP-021`, `MP-042`, `MP-047` must also run Postman API checks before their UI sub-steps consume new endpoints.
  3. **Activity-to-Intent Integration Gate (`MP-034` → `MP-036` → `MP-037` → `MP-039`)**: Enforced so `REQ-M5-003` is never claimed after `MP-034` alone.
  4. **Final Deliverables & Evaluation Criteria**: Every deliverable (`REQ-DEL-001`–`009`) and evaluation parameter (`REQ-EVAL-001`–`009`) has explicit implementation and verification mappings ending in `MP-063`–`MP-065`.
- **Structural Roadmap Change Needed?**: **None.** All 7 newly added requirements fit naturally within existing tasks without splitting, adding, or renumbering any of the 65 approved roadmap tasks.

---

## 10. Validation Conclusions

1. All 27 pages (§1–§18) of `PROJECT DOCUMENTATION.docx.pdf` have been extracted and cross-checked against `PROJECT.md`, `AGENT.md`, `docs/progress.md`, `docs/AUDIT.md`, and `docs/requirements-traceability.md`.
2. The validated requirements baseline now comprises **182 unique `REQ-*` IDs** (145 Mandatory Official, 20 Recommended Internal Engineering, 1 Conditional Internal Engineering, 1 Approved Decision, 6 Optional, 9 Evaluation Criteria) with all 175 historical IDs preserved, `MP003-R01`–`MP003-R03` resolved pending review, and all 8 mandatory modules, 9 database collections, 13 application pages + demo site, 9 final deliverables, and 9 evaluation criteria fully mapped to the 65-task roadmap.
3. No application code, schemas, dependencies, or commits were created during `MP-003` or `MP-003-F01`.
4. **Next Gate**: Submit `MP-003` and `MP-003-F01` for independent ChatGPT review and explicit developer approval before starting `MP-004 — High-Level System Design` (keep `UD-12` unresolved inconsistency documented; revisit `UD-14` during `MP-007` before closing the DB design approval gate).
