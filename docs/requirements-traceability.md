# MarketPulse — Requirement Traceability Matrix

This document establishes the initial source-grounded traceability baseline connecting `PROJECT DOCUMENTATION.docx.pdf` (primary authority) and `PROJECT.md` to MarketPulse development tasks, implementation evidence, and verification results.

> [!NOTE]
> - Initial baseline established in `MP-002`; comprehensive source-grounded validation against all 27 pages of `PROJECT DOCUMENTATION.docx.pdf` executed in **MP-003 — Requirement Validation** and refined in **MP-003-F01** (see [docs/requirements-validation.md](requirements-validation.md)).
> - Classifications strictly distinguish **Mandatory (Official)** requirements (from `PROJECT DOCUMENTATION.docx.pdf`), **Recommended (Internal Engineering)** items (from `PROJECT.md`/`AGENT.md`), **Conditional (Internal Engineering)** items (internal engineering controls that become mandatory for optional extensions if implemented), **Approved Developer Decision** items (`DEC-*`), **Optional** items, and **Evaluation Criteria** (`PDF §16`).
> - Category counts in Section 1 are calculated directly from the requirement rows in Sections 2–5.
> - All 175 original `REQ-*` IDs are preserved; 7 missing/separated requirements (`REQ-M1-011`, `REQ-M1-012`, `REQ-UI-015`, `REQ-DB-012`, `REQ-PLAN-001`, `REQ-E2E-001`, `REQ-AI-006`) were added in `MP-003` (182 total; `REQ-AI-006` clarified as `Conditional (Internal Engineering)` in `MP-003-F01`).
> - No functional requirement is marked implemented or verified yet; application development has not started.

---

## 1. Summary Coverage Overview

| Category | ID Prefix | Mandatory (Official) | Recommended (Internal Eng.) | Conditional (Internal Eng.) | Approved Decision | Optional | Evaluation Criteria | Total | Implementation Status | Verification Status |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| Module 1: Authentication & User Management | `REQ-M1-*` | 12 | 0 | 0 | 0 | 0 | 0 | 12 | Not Started | Not Verified |
| Module 2: Company & Account Management | `REQ-M2-*` | 10 | 1 | 0 | 0 | 0 | 0 | 11 | Not Started | Not Verified |
| Module 3: Contact & Lead Management | `REQ-M3-*` | 8 | 1 | 0 | 0 | 1 | 0 | 10 | Not Started | Not Verified |
| Module 4: ERP Demo Website & Activity Tracking | `REQ-M4-*` | 6 | 3 | 0 | 0 | 0 | 0 | 9 | Not Started | Not Verified |
| Module 5: Buying Intent Scoring | `REQ-M5-*` | 7 | 1 | 0 | 0 | 0 | 0 | 8 | Not Started | Not Verified |
| Module 6: Campaign Management | `REQ-M6-*` | 7 | 0 | 0 | 0 | 0 | 0 | 7 | Not Started | Not Verified |
| Module 7: Dashboard & Analytics | `REQ-M7-*` | 5 | 1 | 0 | 0 | 0 | 0 | 6 | Not Started | Not Verified |
| Module 8: Tasks & Notifications | `REQ-M8-*` | 5 | 3 | 0 | 0 | 0 | 0 | 8 | Not Started | Not Verified |
| Internal User Roles & External Visitor | `REQ-ROLE-*` | 5 | 0 | 0 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Role-Based Authorization | `REQ-RBAC-*` | 2 | 2 | 0 | 0 | 0 | 0 | 4 | Not Started | Not Verified |
| Application Pages & Wireframes (2 Public Auth + 11 Protected + Demo + Wireframes) | `REQ-UI-*` | 15 | 0 | 0 | 0 | 0 | 0 | 15 | Not Started | Not Verified |
| Database Collections (9 Collections) & Schema Gate | `REQ-DB-*` | 11 | 1 | 0 | 0 | 0 | 0 | 12 | Not Started | Not Verified |
| REST API Requirements | `REQ-API-*` | 4 | 1 | 0 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Frontend Development Requirements | `REQ-FE-*` | 6 | 0 | 0 | 0 | 0 | 0 | 6 | Not Started | Not Verified |
| Backend Architecture Requirements | `REQ-BE-*` | 3 | 1 | 0 | 0 | 0 | 0 | 4 | Not Started | Not Verified |
| Security Requirements | `REQ-SEC-*` | 5 | 2 | 0 | 0 | 0 | 0 | 7 | Not Started (preventive `.gitignore` in MP-002) | Not Verified |
| Performance Requirements | `REQ-PERF-*` | 4 | 0 | 0 | 0 | 0 | 0 | 4 | Not Started | Not Verified |
| Reliability Requirements | `REQ-REL-*` | 5 | 0 | 0 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Usability Requirements | `REQ-USA-*` | 5 | 0 | 0 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Testing Requirements | `REQ-TEST-*` | 3 | 2 | 0 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Deployment Requirements | `REQ-DEP-*` | 2 | 1 | 0 | 0 | 0 | 0 | 3 | Not Started | Not Verified |
| GitHub Requirements | `REQ-GIT-*` | 4 | 0 | 0 | 1 | 0 | 0 | 5 | Not Started (repo initialized) | Not Verified |
| Final Submission Deliverables (9 Deliverables) | `REQ-DEL-*` | 9 | 0 | 0 | 0 | 0 | 0 | 9 | Not Started | Not Verified |
| Milestone 1 Planning & End-to-End Workflow | `REQ-PLAN-*`, `REQ-E2E-*` | 2 | 0 | 0 | 0 | 0 | 0 | 2 | Not Started | Not Verified |
| Optional AI Features & Conditional AI Gate | `REQ-AI-*` | 0 | 0 | 1 | 0 | 5 | 0 | 6 | Not Started (Deferred) | Not Verified |
| Official Evaluation Criteria | `REQ-EVAL-*` | 0 | 0 | 0 | 0 | 0 | 9 | 9 | Not Started | Not Verified |
| **Total** | **All `REQ-*`** | **145** | **20** | **1** | **1** | **6** | **9** | **182** | **Validated Baseline** | **Not Verified** |

---

## 2. Mandatory Functional Modules

### 2.1 M1 — Authentication and User Management

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M1-001 | PDF §6 Module 1 (p. 5); PROJECT.md §6 | Implement user registration (`POST /api/auth/register`). | Mandatory (Official) | MP-017, MP-019 | MP-022, MP-058 | Not Started (Design documented; code not started) | Not Verified | [low-level-design.md](architecture/low-level-design.md), [role-permission-matrix.md](architecture/role-permission-matrix.md), [api-design.md](architecture/api-design.md) (`DEC-014`) | Seed env/CLI details implemented in `MP-017` |
| REQ-M1-002 | PDF §6 Module 1 (p. 5–6); PROJECT.md §6 | Implement user login (`POST /api/auth/login`) with appropriate error messages for invalid credentials. | Mandatory (Official) | MP-017, MP-019 | MP-022, MP-058 | Not Started (Design documented; code not started) | Not Verified | [api-design.md](architecture/api-design.md) §3.1, [database-design.md](architecture/database-design.md) §3.1 | None |
| REQ-M1-003 | PDF §6 Module 1 (p. 5); PROJECT.md §6 | Implement user logout functionality. | Mandatory (Official) | MP-017, MP-019 | MP-022 | Not Started (Design documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) §4.2, [database-design.md](architecture/database-design.md) §3.1, [api-design.md](architecture/api-design.md) §3.1 (`DEC-020`, `MP006-R01`) | None |
| REQ-M1-004 | PDF §4.2, §6 Module 1 (p. 3, 6); PROJECT.md §6 | Hash passwords using bcrypt; never store plain text passwords. | Mandatory (Official) | MP-017 | MP-022, MP-055 | Not Started (Design documented; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.1 | None |
| REQ-M1-005 | PDF §4.2, §6 Module 1 (p. 3, 6); PROJECT.md §6 | Implement JWT-based authentication validated on backend. | Mandatory (Official) | MP-017, MP-018 | MP-022, MP-055 | Not Started (Design documented; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.1, [api-design.md](architecture/api-design.md) §3.1, [business-logic-design.md](architecture/business-logic-design.md) §F (`DEC-020`) | None |
| REQ-M1-006 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement protected frontend routes requiring login before accessing protected pages. | Mandatory (Official) | MP-016, MP-019 | MP-022, MP-057 | Not Started | Not Verified | [low-level-design.md](architecture/low-level-design.md) §3 | None |
| REQ-M1-007 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement protected backend APIs validating authentication and authorization server-side. | Mandatory (Official) | MP-018 | MP-022, MP-055 | Not Started | Not Verified | [low-level-design.md](architecture/low-level-design.md), [role-permission-matrix.md](architecture/role-permission-matrix.md) | None |
| REQ-M1-008 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement role-based authorization across APIs and UI. | Mandatory (Official) | MP-018, MP-019 | MP-022, MP-055 | Not Started (Design documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md), [api-design.md](architecture/api-design.md) (`DEC-015`, `DEC-030`) | None (`UNC-RBAC-01`–`06` & `managerId` schema finalized) |
| REQ-M1-009 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement user profile management. | Mandatory (Official) | MP-021 | MP-022 | Not Started (Design documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md), [api-design.md](architecture/api-design.md) §3.1 (`DEC-018`, `UNC-RBAC-05`) | None (`name`/`phone` self-edit; `email` Admin-controlled) |
| REQ-M1-010 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement authenticated user password change functionality (historical note: previously bundled Admin user CRUD, now separated into `REQ-M1-011` for clean task traceability). | Mandatory (Official) | MP-021 | MP-022 | Not Started (Design documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) §3.8, §4.2, [api-design.md](architecture/api-design.md) §3.1 (`MP006-R01`) | None |
| REQ-M1-011 | PDF §5.1 (p. 4), §7 (p. 17), §9 (p. 18); PROJECT.md §5, §6 | Implement Admin user account management (list, create, update, delete users) and role assignment (`GET /api/users` plus Admin user mutation endpoints). | Mandatory (Official) | MP-020 | MP-022, MP-055, MP-058 | Not Started (Design documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) §3.1, [api-design.md](architecture/api-design.md) §3.2 (`DEC-028`) | None (`CL-06` finalized) |
| REQ-M1-012 | PDF §5.1 (p. 4); PROJECT.md §5, §7 | Support Admin management of system settings. | Mandatory (Official) | MP-006, MP-020 | MP-022 | Not Started (Design approved; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.1, [api-design.md](architecture/api-design.md) §3.2 (`DEC-017`, `DEC-028`, `DEC-034`) | `CL-01` 9-collection `Users` singleton approved (`DEC-034`); `SAFE-05` explicit `recordType: 'user'` filtering open for `MP-014`/`MP-017`/`MP-020` |

### 2.2 M2 — Company and Account Management

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M2-001 | PDF §6 Module 2 (p. 6); PROJECT.md §6 | Add a new company and persist to MongoDB so it appears in company listing. | Mandatory (Official) | MP-023, MP-024 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-002 | PDF §6 Module 2 (p. 6–7); PROJECT.md §6 | View all companies with server-side pagination. | Mandatory (Official) | MP-023, MP-024 | MP-026, MP-056 | Not Started | Not Verified | None yet | None |
| REQ-M2-003 | PDF §6 Module 2 (p. 6); PROJECT.md §6 | View individual company details, including activity timeline and intent score breakdown. | Mandatory (Official) | MP-023, MP-025, MP-038 | MP-026, MP-036, MP-038 | Not Started | Not Verified | None yet | None |
| REQ-M2-004 | PDF §6 Module 2 (p. 6); PROJECT.md §6 | Update company information. | Mandatory (Official) | MP-023, MP-025 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-005 | PDF §6 Module 2 (p. 6); PROJECT.md §6 | Delete or archive companies (`DELETE /api/companies/:id`). | Mandatory (Official) | MP-023, MP-025 | MP-026 | Not Started | Not Verified | None yet | UD-04 (delete-versus-archive & cascade integrity rules) |
| REQ-M2-006 | PDF §6 Module 2 (p. 7); PROJECT.md §6 | Store required company fields: Company Name, Website, Industry, Location, Employee Count, Annual Revenue, Company Size (`Small`, `Medium`, `Large`), Status (`Prospect`, `Customer`, `Inactive`), Intent Score, Created At. | Mandatory (Official) | MP-007, MP-023 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-007 | PDF §6 Module 2 (p. 7); PROJECT.md §6 | Search companies by name via backend. | Mandatory (Official) | MP-023, MP-024 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-008 | PDF §6 Module 2 (p. 7); PROJECT.md §6 | Filter companies by industry, location, company size, and account status via backend. | Mandatory (Official) | MP-023, MP-024 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-009 | PDF §6 Module 2 (p. 7); PROJECT.md §6 | Sort company records by intent score and annual revenue via backend. | Mandatory (Official) | MP-023, MP-024 | MP-026, MP-038 | Not Started | Not Verified | None yet | None |
| REQ-M2-010 | PDF §5.2, §5.3 (p. 4–5); PROJECT.md §5, §8 | Support assigning companies to sales representatives and viewing assigned companies. | Mandatory (Official) | MP-023, MP-025 | MP-026 | Not Started | Not Verified | None yet | UD-04 (company ownership/assignment model) |
| REQ-M2-011 | PROJECT.md §6 M2, §9 | Normalize search/filter inputs and allowlist sort/filter query parameters. | Recommended (Internal Engineering) | MP-023 | MP-026, MP-055 | Not Started | Not Verified | None yet | None |

### 2.3 M3 — Contact and Lead Management

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M3-001 | PDF §6 Module 3 (p. 8); PROJECT.md §6 | Support multiple contacts per company; add, edit, delete, and search contacts; view contacts associated with a company. | Mandatory (Official) | MP-027, MP-028 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-M3-002 | PDF §6 Module 3 (p. 8); PROJECT.md §6 | Store contact fields: First Name, Last Name, Email, Phone, Designation, Company ID, Created At. | Mandatory (Official) | MP-007, MP-027 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-M3-003 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Create leads and associate each lead with a company and a contact. | Mandatory (Official) | MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-M3-004 | PROJECT.md §6 M3 | Validate that linked contact belongs to the lead's company. | Recommended (Internal Engineering) | MP-029 | MP-031 | Not Started | Not Verified | None yet | CL-03 (confirm strict validation rule in MP-009) |
| REQ-M3-005 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Assign leads to sales representatives. | Mandatory (Official) | MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | UD-02 |
| REQ-M3-006 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Implement all 7 required lead statuses: `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`. | Mandatory (Official) | MP-007, MP-029, MP-030 | MP-031 | Not Started (Design approved; code not started) | Not Verified | [business-logic-design.md](architecture/business-logic-design.md) §B.5 (`DEC-024`, `DEC-035`) | `UD-07` finalized (`DEC-035`: `Converted` terminal; Admin/authorized Sales Manager may reopen `Lost` to `Qualified`) |
| REQ-M3-007 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Update lead status, add notes to leads, and schedule follow-ups. | Mandatory (Official) | MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-M3-008 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Track lead conversion (Sales Reps see/update assigned leads; Sales Managers view leads across their teams). | Mandatory (Official) | MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | UD-02 (Sales Manager team boundary) |
| REQ-M3-009 | PDF §6 Module 7 (p. 15); PROJECT.md §6 M3 | Store estimated opportunity value on leads to support Revenue Pipeline metric (implied by PDF M7; source citation corrected from `PDF §7` to `PDF §6 Module 7` in MP-003). | Mandatory (Official) | MP-007, MP-029 | MP-031, MP-044 | Not Started (Design approved; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.4, [business-logic-design.md](architecture/business-logic-design.md) §B.4 (`DEC-024`) | `SAFE-07` (`Decimal128` monetary precision) open for `MP-029`/`MP-045` |
| REQ-M3-010 | PDF §6 Module 4 (p. 11) | Optionally create a lead when a demo website visitor submits a contact enquiry (optional per PDF M4). | Optional | MP-029, MP-034 | MP-036 | Not Started (Design documented in `MP-007`–`MP-009` + `MP-007-F01`) | Not Verified | [database-design.md](architecture/database-design.md) §3.4 (`sourceActivityId` partial unique index), [api-design.md](architecture/api-design.md) §3.4 (`409 ENQUIRY_ALREADY_CONVERTED`) | CL-04 finalized (`DEC-029`, `MP007-R01`) |

### 2.4 M4 — ERP Demonstration Website and Activity Tracking

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M4-001 | PDF §2 (p. 2), §6 Module 4 (p. 9–10); PROJECT.md §6 | Build a simple demonstration website for a fictional Jewellery ERP software company. | Mandatory (Official) | MP-012, MP-032 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-M4-002 | PDF §6 Module 4 (p. 10–11); PROJECT.md §6 | Demo website must include Homepage, Product page, Pricing page, About page, Contact page, and a functional Brochure download option that delivers a demo brochure while emitting the tracking event. | Mandatory (Official) | MP-032 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-M4-003 | PDF §6 Module 4 (p. 10); PROJECT.md §6 | Track 6 required activities: Homepage Visit, Product Page Visit, Pricing Page Visit, Brochure Download, Contact Form Submission, Repeated Visit. | Mandatory (Official) | MP-034, MP-035 | MP-036, MP-039 | Not Started | Not Verified | None yet | UD-05 (repeated visit detection) |
| REQ-M4-004 | PDF §6 Module 4 (p. 10); PROJECT.md §6 | Store activity fields: Company ID or associated visitor ID, Event type, Visited page, Timestamp, Session identifier, Additional event metadata. | Mandatory (Official) | MP-007, MP-034 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-M4-005 | PDF §6 Module 4 (p. 11); PROJECT.md §6 | Record actual demo interactions (`POST /api/activities`) and display them in the corresponding company's activity timeline. | Mandatory (Official) | MP-034, MP-035, MP-025 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-M4-006 | PDF §6 Module 4 (p. 11); PROJECT.md §6 | Use simulated company identities or a demonstration association form (PDF clarification: commercial IP enrichment / anonymous company identification not required). | Mandatory (Official) | MP-033, MP-035 | MP-036 | Not Started (Design approved; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.2/§3.5, [api-design.md](architecture/api-design.md) §3.5 (`isDemoCompany`, `publicCompanyKey`, `visitorToken`) | `UD-05` finalized (`DEC-022`, `MP008-R01`); `SAFE-01` atomic binding open for `MP-033`/`MP-034` |
| REQ-M4-007 | PROJECT.md §4, §6 M4 | Public tracking endpoints must use dedicated validation, payload size limits, and rate limiting rather than staff JWT auth. | Recommended (Internal Engineering) | MP-034 | MP-036, MP-055 | Not Started | Not Verified | None yet | None |
| REQ-M4-008 | PROJECT.md §6 M4 | Avoid collecting unnecessary personal data on the public demo website. | Recommended (Internal Engineering) | MP-032, MP-033 | MP-055 | Not Started | Not Verified | None yet | None |
| REQ-M4-009 | PROJECT.md §6 M4 | Do not claim simulated company identity is real commercial IP identification. | Recommended (Internal Engineering) | MP-033, MP-063, MP-064 | MP-065 | Not Started | Not Verified | None yet | None |

### 2.5 M5 — Buying Intent Scoring

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M5-001 | PDF §6 Module 5 (p. 11); PROJECT.md §6 | Apply initial scoring rules: Homepage Visit (+5), Product Page Visit (+10), Pricing Page Visit (+20), Brochure Download (+15), Contact Form Submission (+30), Repeated Website Visits (+10). | Mandatory (Official) | MP-037 | MP-039 | Not Started | Not Verified | None yet | None |
| REQ-M5-002 | PDF §6 Module 5 (p. 11–12); PROJECT.md §6 | Classify intent score: `0–39` Low Intent, `40–69` Medium Intent, `70–100` High Intent; normalize/cap final intent score to maximum 100. | Mandatory (Official) | MP-037 | MP-039 | Not Started | Not Verified | None yet | None |
| REQ-M5-003 | PDF §6 Module 5 (p. 12); PROJECT.md §6 | Automatically calculate and update company intent score and classification when new activities are recorded. Must **not** be marked implemented after `MP-034` alone; requires `MP-034` activity ingestion + `MP-037` scoring integration and `MP-039` verification. | Mandatory (Official) | MP-034, MP-037 (integration) | MP-039 | Not Started | Not Verified | None yet | UD-06 |
| REQ-M5-004 | PDF §6 Module 5 (p. 12); PROJECT.md §6 | Display intent score in company listing and score breakdown in company details. | Mandatory (Official) | MP-024, MP-025, MP-038 | MP-039 | Not Started | Not Verified | None yet | None |
| REQ-M5-005 | PDF §6 Module 5 (p. 12); PROJECT.md §6 | Support sorting companies by intent score. | Mandatory (Official) | MP-023, MP-024, MP-038 | MP-026, MP-039 | Not Started | Not Verified | None yet | None |
| REQ-M5-006 | PDF §6 Module 5 (p. 12); PROJECT.md §6 | Implement scoring logic on the backend; never trust client-supplied scores or weights. | Mandatory (Official) | MP-037 | MP-039, MP-055 | Not Started | Not Verified | None yet | None |
| REQ-M5-007 | PDF §6 Module 5 (p. 12); PROJECT.md §6 | Prevent accidental duplicate event processing while distinguishing legitimate repeated visits from duplicate retries (requires `MP-034` ingestion + `MP-037` scoring integration). | Mandatory (Official) | MP-034, MP-037 (integration) | MP-039 | Not Started (TX & recovery design approved; code not started) | Not Verified | [business-logic-design.md](architecture/business-logic-design.md) §A.3 (`VER-02` TX gate, `409 EVENT_ID_PAYLOAD_CONFLICT`, `202` rule) | `UD-06` finalized (`DEC-023`, `DEC-036`; `VER-02` required in `MP-014`); `SAFE-02`, `SAFE-03` open for `MP-034`/`MP-037`/`MP-039` |
| REQ-M5-008 | PROJECT.md §6 M5, §14 | Test thresholds (`39/40`, `69/70`, `100`), score cap, unknown events, duplicate retries, and concurrent updates. | Recommended (Internal Engineering) | MP-037 | MP-039, MP-058 | Not Started | Not Verified | None yet | None |

### 2.6 M6 — Campaign Management

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M6-001 | PDF §6 Module 6 (p. 13); PROJECT.md §6 | Create, edit, and delete or archive marketing campaigns (`GET/POST /api/campaigns` plus mutation endpoints). | Mandatory (Official) | MP-040, MP-041 | MP-043 | Not Started | Not Verified | None yet | None |
| REQ-M6-002 | PDF §6 Module 6 (p. 13–14); PROJECT.md §6 | Store campaign fields: Campaign Name, Description, Target Industry, Target Location, Minimum Intent Score, Start Date, End Date, Status (`Draft`, `Active`, `Completed`), Created By. | Mandatory (Official) | MP-007, MP-040 | MP-043 | Not Started | Not Verified | None yet | CL-02, UD-08 (whether Target Company Size is persisted filter field per PDF p. 13 example) |
| REQ-M6-003 | PDF §6 Module 6 (p. 13); PROJECT.md §6 | Define target audience criteria (including industry, location, intent >= threshold, company size as in PDF Jewellery/India example) and identify matching companies via backend queries. | Mandatory (Official) | MP-040, MP-041 | MP-043 | Not Started | Not Verified | None yet | UD-08 (audience selection & snapshot semantics) |
| REQ-M6-004 | PDF §6 Module 6 (p. 13); PROJECT.md §6 | Select companies for campaigns and view companies associated with campaigns (`CampaignAccounts`). | Mandatory (Official) | MP-040, MP-041 | MP-043 | Not Started | Not Verified | None yet | None |
| REQ-M6-005 | PDF §6 Module 6 (p. 13); PROJECT.md §6 | Track campaign status (`Draft`, `Active`, `Completed`). | Mandatory (Official) | MP-040, MP-041 | MP-043 | Not Started | Not Verified | None yet | None |
| REQ-M6-006 | PDF §6 Module 6 (p. 13–14); PROJECT.md §6 | Display campaign performance analytics: Total targeted companies, Total contacts targeted, Number of enquiries, Number of converted leads, Campaign conversion rate. | Mandatory (Official) | MP-042 | MP-043 | Not Started (Design & formulas approved in `Phase 02-G01`; code not started) | Not Verified | [business-logic-design.md](architecture/business-logic-design.md) §C.3 (`DEC-033`) | `UD-08` finalized (`DEC-033`: `campaignConversionRate` + `accountConversionRate`; `0` on zero denominator) |
| REQ-M6-007 | PDF §6 Module 6 (p. 14); PROJECT.md §6 | Email delivery and external ad integrations are not mandatory (PDF clarification); engagement may be simulated or recorded via demo site (must be labeled honestly and persisted). | Mandatory (Official) | MP-040, MP-042 | MP-043 | Not Started | Not Verified | None yet | None |

### 2.7 M7 — Dashboard and Analytics

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M7-001 | PDF §6 Module 7 (p. 14–15); PROJECT.md §6 | Display 8 required KPI metrics: Total Companies, Total Contacts, Total Leads, High Intent Accounts, Active Campaigns, Converted Leads, Conversion Rate, Revenue Pipeline (estimated value of open opportunities). | Mandatory (Official) | MP-044, MP-046 | MP-048 | Not Started | Not Verified | None yet | UD-07, UD-10 |
| REQ-M7-002 | PDF §6 Module 7 (p. 15); PROJECT.md §6 | Implement 6 required charts: Leads by status, Companies by industry, Monthly lead generation, Campaign performance, High-intent companies, Sales representative performance. | Mandatory (Official) | MP-045, MP-046 | MP-048 | Not Started | Not Verified | None yet | UD-10 |
| REQ-M7-003 | PDF §6 Module 7 (p. 15); PROJECT.md §6 | Fetch dashboard data from backend APIs (`GET /api/analytics/dashboard` and supporting endpoints); reflect live DB changes with no hardcoded/random values. | Mandatory (Official) | MP-044, MP-045, MP-046 | MP-048 | Not Started | Not Verified | None yet | None |
| REQ-M7-004 | PDF §6 Module 7 (p. 15); PROJECT.md §6 | Use MongoDB aggregation pipelines for relevant analytical queries. | Mandatory (Official) | MP-045 | MP-048, MP-056 | Not Started | Not Verified | None yet | None |
| REQ-M7-005 | PDF §6 Module 7 (p. 15); PROJECT.md §6 | Enforce role-based authorization on analytics so users only see data they are authorized to access. | Mandatory (Official) | MP-044, MP-045, MP-047 | MP-048, MP-055 | Not Started | Not Verified | None yet | UD-02 |
| REQ-M7-006 | PROJECT.md §6 M7, §12 | Document analytics formulas, time zones, currency, date ranges, and zero-denominator behavior before coding. | Recommended (Internal Engineering) | MP-009 | MP-048 | Not Started (8 KPIs & 6 Charts documented in `MP-009` + `MP-009-F01`) | Not Verified | [business-logic-design.md](architecture/business-logic-design.md) §D (`DEC-027`, `MP009-R03`) | None |

### 2.8 M8 — Tasks and Notifications

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M8-001 | PDF §6 Module 8 (p. 15); PROJECT.md §6 | Create tasks, assign tasks to users, associate tasks with companies or leads, and set due dates. | Mandatory (Official) | MP-049, MP-050 | MP-053 | Not Started | Not Verified | None yet | None |
| REQ-M8-002 | PDF §6 Module 8 (p. 15–16); PROJECT.md §6 | Update task status, mark tasks as completed, view pending and overdue tasks across statuses: `Pending`, `In Progress`, `Completed`, `Overdue`. | Mandatory (Official) | MP-049, MP-050 | MP-053 | Not Started | Not Verified | None yet | CL-05, UD-09 (computed vs scheduled `Overdue` transition) |
| REQ-M8-003 | PDF §6 Module 8 (p. 16); PROJECT.md §6 | Generate notifications on 5 events: (1) high-intent company identified, (2) new lead assigned, (3) follow-up task approaching due date, (4) lead changes status, (5) campaign reaches target. | Mandatory (Official) | MP-051 | MP-053 | Not Started | Not Verified | None yet | UD-08 (campaign target), UD-09 (reminder window) |
| REQ-M8-004 | PDF §6 Module 8 (p. 16); PROJECT.md §6 | Deliver real-time notifications using Socket.IO. | Mandatory (Official) | MP-052 | MP-053 | Not Started | Not Verified | None yet | None |
| REQ-M8-005 | PDF §6 Module 8 (p. 16); PROJECT.md §6 | Persist notification records in MongoDB (`GET /api/notifications` and read state) so users can view historical notifications. | Mandatory (Official) | MP-051 | MP-053 | Not Started | Not Verified | None yet | None |
| REQ-M8-006 | PROJECT.md §6 M8; AGENT.md §7–8 | Authenticate Socket.IO connections and authorize user-specific rooms/delivery to prevent cross-user leakage. | Recommended (Internal Engineering) | MP-052 | MP-053, MP-055 | Not Started (Design approved; code not started) | Not Verified | [api-design.md](architecture/api-design.md) §4, [role-permission-matrix.md](architecture/role-permission-matrix.md) §4.2 | `SAFE-04` (expired/revoked socket room isolation) open for `MP-052`/`MP-053` |
| REQ-M8-007 | PROJECT.md §6 M8 | Persist notifications before Socket.IO emission and deduplicate alerts on retries/reminders. | Recommended (Internal Engineering) | MP-051, MP-052 | MP-053 | Not Started (Design approved; code not started) | Not Verified | [business-logic-design.md](architecture/business-logic-design.md) §E (`DEC-026`) | `UD-09` (`VER-03` spin-down caveat); `SAFE-06` reminder catch-up open for `MP-051`/`MP-053` |
| REQ-M8-008 | PROJECT.md §6 M8, §14 | Test offline users, socket reconnects, and notification isolation. | Recommended (Internal Engineering) | MP-052 | MP-053, MP-058 | Not Started | Not Verified | None yet | None |

---

## 3. Additional Requirement Categories

### 3.1 Four Internal User Roles & External Visitor

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-ROLE-001 | PDF §5.1 (p. 4); PROJECT.md §5 | **Admin**: Full access—manage users, create/update/delete accounts, assign roles, view all companies/leads/campaigns, application-wide analytics, manage system settings. | Mandatory (Official) | MP-006, MP-018, MP-020 | MP-022, MP-055 | Not Started (RBAC matrix documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) (`DEC-017`) | `CL-01` placement approved (`DEC-017`); settings schema/API pending `MP-007`/`MP-008` |
| REQ-ROLE-002 | PDF §5.2 (p. 4–5); PROJECT.md §5 | **Sales Manager**: View company accounts, manage sales reps, assign companies and leads to reps, monitor lead conversion, track sales performance, view sales analytics. | Mandatory (Official) | MP-006, MP-018 | MP-022, MP-031, MP-048 | Not Started (RBAC matrix documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) (`DEC-015`) | `UD-02` `managerId` policy approved (`DEC-015`); `Users.managerId` schema & `UNC-RBAC-01`/`04` pending |
| REQ-ROLE-003 | PDF §5.3 (p. 5); PROJECT.md §5 | **Sales Representative**: View assigned companies and activities, manage assigned leads, update lead status, add follow-up tasks, record notes and interactions. | Mandatory (Official) | MP-006, MP-018 | MP-022, MP-026, MP-031 | Not Started (RBAC matrix documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) (`DEC-015`) | `UNC-RBAC-01`/`03` confirmations pending |
| REQ-ROLE-004 | PDF §5.4 (p. 5); PROJECT.md §5 | **Marketing Manager**: Create campaigns, define target audiences, select target companies, monitor campaign performance, view marketing analytics. | Mandatory (Official) | MP-006, MP-018 | MP-022, MP-043, MP-048 | Not Started (RBAC matrix documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) | `UNC-RBAC-02` confirmation pending |
| REQ-ROLE-005 | PDF §5 (p. 4–5), §6 Module 4 (p. 9–11); PROJECT.md §5; AGENT.md §8 | **External visitor**: Public ERP demo website only; not an internal authenticated staff role (boundary derived from PDF §5 internal roles and §6 M4 public demo visitors). | Mandatory (Official) | MP-032, MP-033 | MP-036, MP-055 | Not Started (LLD & RBAC boundary documented; code not started) | Not Verified | [low-level-design.md](architecture/low-level-design.md) §4, [role-permission-matrix.md](architecture/role-permission-matrix.md) §1 | None |

### 3.2 Role-Based Authorization (RBAC)

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-RBAC-001 | PDF §5 (p. 5); PROJECT.md §5 | Restrict users from accessing functionality and data that their roles do not permit. | Mandatory (Official) | MP-006, MP-018 | MP-022, MP-055 | Not Started (RBAC matrix documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) | `UD-02` policy approved (`DEC-015`); `UNC-RBAC-01`–`06` & schema pending |
| REQ-RBAC-002 | PDF §6 M1 (p. 6); PROJECT.md §5 | Enforce authentication and authorization on the backend, not only on the frontend UI. | Mandatory (Official) | MP-018 | MP-022, MP-055 | Not Started (Design documented; code not started) | Not Verified | [low-level-design.md](architecture/low-level-design.md) §2.4–§2.5, [role-permission-matrix.md](architecture/role-permission-matrix.md) §3 | None |
| REQ-RBAC-003 | PROJECT.md §5; AGENT.md §7 | Deny by default; enforce ownership/team scope on every private read and mutation. | Recommended (Internal Engineering) | MP-006, MP-018 | MP-022, MP-031, MP-055 | Not Started (RBAC matrix documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) (`DEC-015`) | `UD-02` policy approved (`DEC-015`); `UNC-RBAC-01`–`06` & schema pending |
| REQ-RBAC-004 | PROJECT.md §5; AGENT.md §7 | Public registration must never permit self-assignment of privileged roles. | Recommended (Internal Engineering) | MP-017 | MP-022, MP-055 | Not Started (Policy & LLD/RBAC documented; code not started) | Not Verified | [role-permission-matrix.md](architecture/role-permission-matrix.md) (`DEC-014`) | `UD-01` policy approved (`DEC-014`); seed/password details pending `MP-007`/`MP-008`/`MP-017` |

### 3.3 Application Pages (2 Public Auth + 11 Protected Application Pages + Separate Public ERP Demo Website)

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-UI-001 | PDF §7 (p. 16) | **Login** page (Public Authentication Page) — User authentication. | Mandatory (Official) | MP-011, MP-019 | MP-022, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-002 | PDF §7 (p. 16) | **Register** page (Public Authentication Page) — New user registration. | Mandatory (Official) | MP-011, MP-019 | MP-022, MP-057 | Not Started | Not Verified | None yet | UD-01 |
| REQ-UI-003 | PDF §7 (p. 16) | **Dashboard** page (Protected Application Page) — Business overview (KPIs and charts). | Mandatory (Official) | MP-011, MP-046, MP-047 | MP-048, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-004 | PDF §7 (p. 16) | **Companies** page (Protected Application Page) — Company listing, search, filter, sort, pagination. | Mandatory (Official) | MP-011, MP-024 | MP-026, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-005 | PDF §7 (p. 16) | **Company Details** page (Protected Application Page) — Company info, contacts, leads, activity timeline, intent score breakdown. | Mandatory (Official) | MP-011, MP-025, MP-038 | MP-026, MP-036, MP-039 | Not Started | Not Verified | None yet | None |
| REQ-UI-006 | PDF §7 (p. 16) | **Contacts** page (Protected Application Page) — Contact management. | Mandatory (Official) | MP-011, MP-028 | MP-031, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-007 | PDF §7 (p. 16) | **Leads** page (Protected Application Page) — Lead management, status updates, notes, follow-ups. | Mandatory (Official) | MP-011, MP-030 | MP-031, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-008 | PDF §7 (p. 17) | **Campaigns** page (Protected Application Page) — Marketing campaign management. | Mandatory (Official) | MP-011, MP-041 | MP-043, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-009 | PDF §7 (p. 17) | **Campaign Details** page (Protected Application Page) — Campaign performance and associated companies. | Mandatory (Official) | MP-011, MP-041, MP-042 | MP-043, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-010 | PDF §7 (p. 17) | **Tasks** page (Protected Application Page) — Follow-up management. | Mandatory (Official) | MP-011, MP-050 | MP-053, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-011 | PDF §7 (p. 17) | **Notifications** page (Protected Application Page) — User notifications history and live updates. | Mandatory (Official) | MP-011, MP-052 | MP-053, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-012 | PDF §7 (p. 17) | **User Management** page (Protected Application Page) — Admin user management. | Mandatory (Official) | MP-011, MP-020 | MP-022, MP-057 | Not Started | Not Verified | None yet | CL-01 (whether Admin System Settings shares this page or uses a dedicated view) |
| REQ-UI-013 | PDF §7 (p. 17) | **Profile** page (Protected Application Page) — User profile and password change. | Mandatory (Official) | MP-011, MP-021 | MP-022, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-014 | PDF §6 M4 (p. 10); §7 (p. 17) | Separate public **ERP Demonstration Website** pages (Homepage, Product, Pricing, About, Contact, Brochure download) + role-aware navigation on the 11 protected pages. | Mandatory (Official) | MP-012, MP-016, MP-032 | MP-036, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-015 | PDF §13 Milestone 1 (p. 22); PROJECT.md §7 | Produce UI wireframes for the private application pages and the ERP demonstration website prior to full frontend implementation. | Mandatory (Official) | MP-011, MP-012 | MP-011, MP-012, MP-065 | Not Started | Not Verified | None yet | None |

### 3.4 Database Collections (9 Required Collections) and Schema Gate

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-DB-001 | PDF §8 (p. 17–18), §13 Milestone 1 (p. 22) | **Official Database Design & Pre-Backend Submission Requirement (MongoDB with Mongoose)**: Design the MongoDB database before implementing the backend and submit the database schema or ER diagram before proceeding with complete backend development. (External/course-portal submission remains externally unconfirmed under `UD-14`, with unresolved submission mechanism and timing; internal `MP-007` approval does not establish external submission.) | Mandatory (Official) | MP-007 (plus external submission if `UD-14` established) | MP-007 (internal approved; `UD-14` unconfirmed), MP-059, MP-065 | Partial (Internal DB design approved in `Phase 02-G01`; external `UD-14` unconfirmed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) (`DEC-031`, `DEC-032`, `DEC-034`, `DEC-036`) | `UD-14` external submission remains unconfirmed (`DEC-031`, `DEC-036`) |
| REQ-DB-002 | PDF §8 (p. 17) | **Users** collection — Application users, credentials, roles, profile. | Mandatory (Official) | MP-007, MP-014, MP-017 | MP-022 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.1 | None |
| REQ-DB-003 | PDF §8 (p. 17) | **Companies** collection — Target business accounts and calculated intent score. | Mandatory (Official) | MP-007, MP-023 | MP-026 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.2 | None |
| REQ-DB-004 | PDF §8 (p. 17) | **Contacts** collection — People associated with companies. | Mandatory (Official) | MP-007, MP-027 | MP-031 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.3 | None |
| REQ-DB-005 | PDF §8 (p. 17) | **Leads** collection — Potential sales opportunities linked to company, contact, and assigned user. | Mandatory (Official) | MP-007, MP-029 | MP-031 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.4 | None |
| REQ-DB-006 | PDF §8 (p. 17) | **Activities** collection — Website activity records and session/event metadata. | Mandatory (Official) | MP-007, MP-034 | MP-036 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.5 | None |
| REQ-DB-007 | PDF §8 (p. 17) | **Campaigns** collection — Marketing campaigns and target criteria. | Mandatory (Official) | MP-007, MP-040 | MP-043 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.6 | None |
| REQ-DB-008 | PDF §8 (p. 17) | **CampaignAccounts** collection — Many-to-many association between campaigns and companies. | Mandatory (Official) | MP-007, MP-040 | MP-043 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.7 | None |
| REQ-DB-009 | PDF §8 (p. 17) | **Tasks** collection — Follow-up tasks, assigned user, company/lead ref, due date/status. | Mandatory (Official) | MP-007, MP-049 | MP-053 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.8 | None |
| REQ-DB-010 | PDF §8 (p. 17) | **Notifications** collection — Persistent user notification history. | Mandatory (Official) | MP-007, MP-051 | MP-053 | Not Started (Schema designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §3.9 | None |
| REQ-DB-011 | PDF §8 (p. 17–18) | Define Mongoose schemas, ObjectId references, validation rules, appropriate data types, timestamps, indexes on frequently queried fields, avoid unnecessary duplication, maintain relationships. | Mandatory (Official) | MP-007, MP-014 | MP-056, MP-059 | Not Started (Schemas/ERD designed; code not started) | Not Verified | [database-design.md](architecture/database-design.md) §1–§3 | `VER-02` live MongoDB verification pending `MP-014` |
| REQ-DB-012 | PROJECT.md §8, §17; AGENT.md §7; DEC-007 | **Internal Database Design Review & Approval Gate**: Require independent ChatGPT review and explicit developer approval of `MP-007` (schema & ER diagram) prior to backend initialization (`MP-013`) and MongoDB integration (`MP-014`), distinct from the external submission clarification (`UD-14`). | Recommended (Internal Engineering) | MP-007 | MP-007, MP-013, MP-014 | Internal Gate Satisfied (`MP-007` reviewed & approved in `Phase 02-G01`; code not started) | Design Review Passed (`VER-02` & `SAFE-05` pending `MP-014`) | [database-design.md](architecture/database-design.md) §4 (`DEC-032`, `DEC-034`, `DEC-036`) | `VER-02` TX gate & `SAFE-05` open for `MP-014` |

### 3.5 REST API Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-API-001 | PDF §9 (p. 18–19) | Implement initial reference REST endpoints: `/api/auth/register`, `/api/auth/login`, `/api/users`, `/api/companies`, `/api/companies/:id` (GET/PUT/DELETE), `/api/contacts`, `/api/leads`, `/api/leads/:id` (PUT), `/api/activities`, `/api/campaigns`, `/api/tasks`, `/api/notifications`, `/api/analytics/dashboard`. | Mandatory (Official) | MP-008, MP-017..MP-051 | MP-054, MP-058 | Not Started (REST contracts designed; code not started) | Not Verified | [api-design.md](architecture/api-design.md) §3 | None |
| REQ-API-002 | PDF §9 (p. 19); PROJECT.md §9 | Add remaining endpoints required to fulfill Modules 1–8 (logout, profile/password, user admin CRUD/roles, contact/campaign/task mutations, lead notes/follow-ups, notification read state) as documented in API design. | Mandatory (Official) | MP-008, MP-017..MP-051 | MP-054, MP-058 | Not Started (REST contracts designed; code not started) | Not Verified | [api-design.md](architecture/api-design.md) §3 | None (`DEC-020`, `DEC-028` finalized) |
| REQ-API-003 | PROJECT.md §9 | Use consistent response envelope (`{ success, data, meta }` / `{ success: false, error: { code, message, details } }`) and appropriate HTTP status codes. | Recommended (Internal Engineering) | MP-008, MP-013 | MP-054, MP-058 | Not Started (Envelope & status codes designed) | Not Verified | [api-design.md](architecture/api-design.md) §2 | None |
| REQ-API-004 | PDF §9 (p. 19), §11 (p. 21) | Implement centralized error handling and appropriate HTTP status codes; never expose stack traces or sensitive error internals in production responses. | Mandatory (Official) | MP-013 | MP-055, MP-058 | Not Started (Error codes designed) | Not Verified | [api-design.md](architecture/api-design.md) §2.2, [low-level-design.md](architecture/low-level-design.md) §2.4 | None |
| REQ-API-005 | PDF §14 (p. 25), §15 (p. 25), §18 (p. 27); PROJECT.md §9 | Document API endpoints with request/response details and test each backend module's APIs independently in Postman before React integration (`MP-058` consolidates module Postman tests into the master collection and runs comprehensive regression testing). | Mandatory (Official) | MP-008, MP-017, MP-023, MP-027, MP-029, MP-034, MP-040, MP-044, MP-045, MP-049, MP-051, MP-058, MP-063 | Per-module Postman checks (prior to FE integration), MP-058, MP-065 | Not Started (Contracts & Postman test plan designed) | Not Verified | [api-design.md](architecture/api-design.md) §5–§6 | None |

### 3.6 Frontend Development Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-FE-001 | PDF §4.1, §10 (p. 3, 19–20) | Build frontend with React.js, JavaScript, HTML5, CSS3, Tailwind CSS or Bootstrap, React Router, Axios or Fetch API, and Recharts or Chart.js. | Mandatory (Official) | MP-004, MP-015, MP-016 | MP-057 | Not Started (HLD selection documented; code not started) | Not Verified | [high-level-design.md](architecture/high-level-design.md) (`DEC-012`) | `UD-11` stack approved (`DEC-012`: Vite, Tailwind, Axios, Recharts, Lucide React); package compatibility (`VER-01`) pending `MP-015` |
| REQ-FE-002 | PDF §10 (p. 20) | Use reusable components, proper component structure, and appropriate application state management. | Mandatory (Official) | MP-015, MP-016 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-FE-003 | PDF §10 (p. 20) | Implement forms with validation and meaningful validation errors. | Mandatory (Official) | MP-016..MP-050 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-FE-004 | PDF §10 (p. 20) | Integrate frontend with backend APIs and handle loading states, error handling, and success/failure messages. | Mandatory (Official) | MP-016..MP-052 | MP-054, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-FE-005 | PDF §10 (p. 20) | Support pagination in tables and debounced search where appropriate. | Mandatory (Official) | MP-016, MP-024, MP-028, MP-030 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-FE-006 | PDF §10 (p. 20) | Protect authenticated routes and implement responsive layouts across modules. | Mandatory (Official) | MP-016, MP-019 | MP-057 | Not Started | Not Verified | None yet | None |

### 3.7 Backend Architecture Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-BE-001 | PDF §4.2–4.4, §9 (p. 3–4, 19) | Build backend using Node.js, Express.js, Mongoose, MongoDB (Atlas or local), Socket.IO, and Multer only where file uploads apply. | Mandatory (Official) | MP-004, MP-013, MP-014 | MP-054 | Not Started (HLD architecture documented; code not started) | Not Verified | [high-level-design.md](architecture/high-level-design.md) (`DEC-012`) | `UD-11` modular monolith & libraries (`Zod`, `Helmet`, `express-rate-limit`, `dotenv`) approved (`DEC-012`); compatibility (`VER-01`) & Atlas runtime (`VER-02`) pending `MP-013`/`MP-014` |
| REQ-BE-002 | PDF §9 (p. 19) | Follow structured backend folder architecture (PDF suggested baseline: `config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `utils/`, `app.js`, `server.js`; aligned with `PROJECT.md` §4 proposals). | Mandatory (Official) | MP-005, MP-013 | MP-059 | Not Started (LLD folder structure documented; code not started) | Not Verified | [low-level-design.md](architecture/low-level-design.md) §2.1 | None |
| REQ-BE-003 | PDF §9, §18 (p. 19, 27) | Separate business logic from route definitions; implement business logic on the backend wherever appropriate. | Mandatory (Official) | MP-005, MP-013 | MP-059 | Not Started (LLD layer rules documented; code not started) | Not Verified | [low-level-design.md](architecture/low-level-design.md) §2.2–§2.3 | None |
| REQ-BE-004 | PROJECT.md §4; AGENT.md §6 | Keep Express `app.js` setup separate from `server.js` startup for testability. | Recommended (Internal Engineering) | MP-013 | MP-058 | Not Started (LLD separation documented; code not started) | Not Verified | [low-level-design.md](architecture/low-level-design.md) §2.8 | None |

### 3.8 Security Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-SEC-001 | PDF §11 (p. 20); PROJECT.md §10 | Hash user passwords using bcrypt; never store or return plain text passwords or hashes. | Mandatory (Official) | MP-017 | MP-022, MP-055 | Not Started | Not Verified | None yet | None |
| REQ-SEC-002 | PDF §11 (p. 21); PROJECT.md §10 | Protect private APIs with JWT verification and backend RBAC / object-level permissions. | Mandatory (Official) | MP-018 | MP-022, MP-055 | Not Started | Not Verified | None yet | UD-02, UD-03 |
| REQ-SEC-003 | PDF §11 (p. 21); PROJECT.md §10 | Validate user input on the backend; allowlist query/mutation properties to prevent mass assignment and NoSQL injection. | Mandatory (Official) | MP-013..MP-051 | MP-055 | Not Started | Not Verified | None yet | None |
| REQ-SEC-004 | PDF §11 (p. 21); PROJECT.md §10 | Never expose password hashes, signing secrets, credentials, stack traces, or unintended/cross-user tokens in API responses or logs; legitimate authentication token issuance during login/registration follows the approved `UD-03` transport strategy without logging tokens. | Mandatory (Official) | MP-013..MP-051 | MP-055 | Not Started | Not Verified | None yet | UD-03 |
| REQ-SEC-005 | PDF §11, §15 (p. 21, 25); PROJECT.md §10 | Store secrets in environment variables; never upload passwords, API keys, or DB credentials to GitHub; maintain `.env.example` and `.gitignore`. | Mandatory (Official) | MP-002 (`.gitignore`), MP-013, MP-015, MP-060 | MP-002 (ignore checks), MP-055, MP-065 | Partial (`.gitignore` created and verified in MP-002; `.env.example` pending MP-013/015) | Partial (ignore rules tested in MP-002) | `.gitignore` | None |
| REQ-SEC-006 | PROJECT.md §4, §10 | Configure explicit CORS allowlists, Helmet security headers, rate limiting, and CSRF safeguards if cookie auth is chosen. | Recommended (Internal Engineering) | MP-013, MP-017 | MP-055 | Not Started | Not Verified | None yet | UD-03 |
| REQ-SEC-007 | PROJECT.md §10 | Never place secrets in Vite public (`VITE_*`) browser bundle variables. | Recommended (Internal Engineering) | MP-015, MP-060 | MP-055 | Not Started | Not Verified | None yet | None |

### 3.9 Performance Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-PERF-001 | PDF §11 (p. 20) | Avoid unnecessary API requests from the frontend. | Mandatory (Official) | MP-016..MP-052 | MP-056, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-PERF-002 | PDF §11 (p. 20) | Implement server-side pagination for large datasets. | Mandatory (Official) | MP-023, MP-027, MP-029, MP-034, MP-040, MP-049, MP-051 | MP-056 | Not Started | Not Verified | None yet | None |
| REQ-PERF-003 | PDF §11 (p. 20) | Optimize frequently used MongoDB queries with appropriate indexes. | Mandatory (Official) | MP-007, MP-014 | MP-056 | Not Started | Not Verified | None yet | None |
| REQ-PERF-004 | PDF §11 (p. 20) | Avoid unnecessary React component re-rendering. | Mandatory (Official) | MP-016..MP-052 | MP-057 | Not Started | Not Verified | None yet | None |

### 3.10 Reliability Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-REL-001 | PDF §11 (p. 21) | Implement proper error handling; do not silently swallow failures. | Mandatory (Official) | MP-013, MP-016 | MP-054, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-REL-002 | PDF §11 (p. 21) | Handle invalid requests cleanly with meaningful validation errors. | Mandatory (Official) | MP-013..MP-051 | MP-058 | Not Started | Not Verified | None yet | None |
| REQ-REL-003 | PDF §11 (p. 21) | Validate MongoDB ObjectIds on all ID-parameterized endpoints. | Mandatory (Official) | MP-013, MP-018..MP-051 | MP-055, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-REL-004 | PDF §11 (p. 21) | Handle missing records gracefully (404 / empty UI states). | Mandatory (Official) | MP-013..MP-052 | MP-054, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-REL-005 | PDF §6 Module 5 (p. 12), §11 (p. 21) | Prevent unauthorized data modification and concurrent/duplicate event corruption. | Mandatory (Official) | MP-018, MP-034, MP-037 | MP-039, MP-055 | Not Started | Not Verified | None yet | UD-06 |

### 3.11 Usability Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-USA-001 | PDF §11 (p. 21) | Maintain consistent B2B SaaS UI design across pages. | Mandatory (Official) | MP-010, MP-016 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-USA-002 | PDF §11 (p. 21) | Provide meaningful error messages to users. | Mandatory (Official) | MP-016..MP-052 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-USA-003 | PDF §11 (p. 21) | Ensure responsive layouts for desktop and smaller viewports. | Mandatory (Official) | MP-010, MP-016..MP-052 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-USA-004 | PDF §11 (p. 21) | Provide loading indicators (plus empty and success states). | Mandatory (Official) | MP-016..MP-052 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-USA-005 | PDF §11 (p. 21) | Maintain clear role-aware navigation (and accessible keyboard navigation/contrast). | Mandatory (Official) | MP-010, MP-016 | MP-057 | Not Started | Not Verified | None yet | None |

### 3.12 Testing Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-TEST-001 | PDF §14 (p. 24–25) | Test all 12 core scenarios: valid/invalid registration, correct/incorrect login, unauthorized API access, role permissions, company CRUD, contact & lead management, activity recording, intent calculation, campaign creation/filtering, dashboard analytics, task creation/completion, notification generation. | Mandatory (Official) | MP-022, MP-026, MP-031, MP-036, MP-039, MP-043, MP-048, MP-053 | MP-054, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-TEST-002 | PDF §14 (p. 25) | Test each backend module's APIs independently using Postman before integrating with React; consolidate and retain the master Postman collection in `MP-058`. | Mandatory (Official) | MP-017, MP-023, MP-027, MP-029, MP-034, MP-040, MP-044, MP-045, MP-049, MP-051, MP-058 | Per-module Postman checks (pre-FE), MP-058, MP-065 | Not Started | Not Verified | None yet | None |
| REQ-TEST-003 | PDF §14 (p. 25) | Verify frontend handles failed API requests properly. | Mandatory (Official) | MP-016..MP-052 | MP-057, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-TEST-004 | PROJECT.md §14 | Implement automated unit and integration tests (scoring boundaries, duplicates, RBAC, analytics, socket isolation). | Recommended (Internal Engineering) | MP-013..MP-053 | MP-058 | Not Started | Not Verified | None yet | None |
| REQ-TEST-005 | PROJECT.md §14; AGENT.md §7 | Use isolated test data; never test against production credentials or shared data. | Recommended (Internal Engineering) | All test tasks | MP-055, MP-058 | Not Started | Not Verified | None yet | None |

### 3.13 Deployment Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-DEP-001 | PDF §13, §15 (p. 24–25) | Prepare production environment configuration (`.env.example`, CORS allowlist, production build checks) and deploy working application. | Mandatory (Official) | MP-060, MP-061 | MP-062 | Not Started (HLD deployment design documented) | Not Verified | [high-level-design.md](architecture/high-level-design.md) §5.10 | `UD-11` providers approved (`DEC-012`: Vercel x2, Render, Atlas); live configuration & feasibility (`VER-03`) pending `MP-060`–`MP-062` |
| REQ-DEP-002 | PDF §15 (p. 25) | Provide working deployed application URL(s). | Mandatory (Official) | MP-061 | MP-062, MP-065 | Not Started (HLD deployment design documented) | Not Verified | [high-level-design.md](architecture/high-level-design.md) §5.10 | `UD-11` providers approved (`DEC-012`); live URLs & runtime checks (`VER-03`) pending `MP-061`–`MP-062` |
| REQ-DEP-003 | PROJECT.md §4 | Verify hosting support for WebSockets (Socket.IO) and HTTPS before committing to deployment targets. | Recommended (Internal Engineering) | MP-060 | MP-062 | Not Started (HLD doc check recorded; live verification pending) | Not Verified | [high-level-design.md](architecture/high-level-design.md) §5.10 | Render docs checked `2026-12-08` (`wss://`, 15-min spin-down); live WSS & reconnect verification (`VER-03`) pending `MP-060`–`MP-062` |

### 3.14 GitHub Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-GIT-001 | PDF §4.4, §15, §18 (p. 4, 25, 27) | Use Git and GitHub throughout development; maintain complete repository with frontend, demo site, and backend source code. | Mandatory (Official) | MP-001..MP-065 | MP-065 | In Progress (Git repo initialized; remote `origin` verified in MP-001) | Partial (MP-001 baseline verified) | `git remote -v` | DEC-004 (commits gated on review + approval) |
| REQ-GIT-002 | PDF §15 (p. 25) | Repository must contain `README.md` with installation instructions. | Mandatory (Official) | MP-063 | MP-065 | Not Started (minimal heading only; HYG-05) | Not Verified | `README.md` | None |
| REQ-GIT-003 | PDF §15 (p. 25) | Repository must contain `.env.example` files, project screenshots, and API documentation. | Mandatory (Official) | MP-008, MP-013, MP-015, MP-063 | MP-065 | Not Started | Not Verified | None yet | None |
| REQ-GIT-004 | PDF §15 (p. 25); DEC-003 | Never upload passwords, API keys, database credentials, or secrets to GitHub (and exclude local-only `PROJECT DOCUMENTATION.docx.pdf` per `DEC-003`). | Mandatory (Official) | MP-002, MP-060 | MP-002, MP-055, MP-065 | Partial (`.gitignore` created in MP-002) | Partial (MP-002 `git check-ignore`) | `.gitignore` | None |
| REQ-GIT-005 | DEC-001, DEC-002, DEC-005 | Maintain `PROJECT.md`, `AGENT.md` (no `AGENTS.md`), `docs/AUDIT.md`, `docs/progress.md`, and `docs/requirements-traceability.md` under version control. | Approved Developer Decision | MP-002 | MP-002, MP-002-G01, MP-065 | Implemented (authorized for MP-002-G01 checkpoint) | Passed review & Developer Approved (MP-002/F01/F02); Git checkpoint in MP-002-G01, final audit in MP-065 | `docs/AUDIT.md`, `docs/progress.md`, `docs/requirements-traceability.md` | None |

### 3.15 Final Submission Deliverables (9 Official Deliverables)

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-DEL-001 | PDF §15 (p. 25) | Deliverable 1: **GitHub Repository** — Complete source code. | Mandatory (Official) | MP-063, MP-065 | MP-065 | Not Started | Not Verified | None yet | UD-12 (14 Dec 2026 deadline vs 15–18 Dec 2026 assessment window & "aptitude assessment first" inconsistency unresolved) |
| REQ-DEL-002 | PDF §15 (p. 25) | Deliverable 2: **Project Documentation** — Features and architecture. | Mandatory (Official) | MP-004, MP-005, MP-063 | MP-065 | Partial (Phase 02 architecture docs approved in `Phase 02-G01`; final docs pending `MP-063`) | Not Verified | [high-level-design.md](architecture/high-level-design.md), [low-level-design.md](architecture/low-level-design.md), [role-permission-matrix.md](architecture/role-permission-matrix.md) | None |
| REQ-DEL-003 | PDF §15 (p. 25) | Deliverable 3: **Database Design** — Collections and relationships (schema & ER diagram). | Mandatory (Official) | MP-007, MP-063 | MP-065 | Partial (Internal design approved in `Phase 02-G01`; final docs pending `MP-063`) | Not Verified | [database-design.md](architecture/database-design.md) | `UD-14` unconfirmed (`DEC-031`, `DEC-036`) |
| REQ-DEL-004 | PDF §15 (p. 25) | Deliverable 4: **API Documentation** — API endpoints and request/response details. | Mandatory (Official) | MP-008, MP-063 | MP-065 | Partial (API design approved in `Phase 02-G01`; final docs pending `MP-063`) | Not Verified | [api-design.md](architecture/api-design.md) | None |
| REQ-DEL-005 | PDF §15 (p. 25) | Deliverable 5: **Postman Collection** — Master backend API testing export (consolidating module Postman suites tested prior to frontend integration). | Mandatory (Official) | MP-017..MP-051 (module suites), MP-058 (consolidation) | MP-058, MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-006 | PDF §15 (p. 25) | Deliverable 6: **Environment Configuration** — Sample `.env.example` file(s). | Mandatory (Official) | MP-013, MP-015, MP-060 | MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-007 | PDF §15 (p. 25) | Deliverable 7: **Deployed Application** — Working application URL. | Mandatory (Official) | MP-061 | MP-062, MP-065 | Not Started | Not Verified | [high-level-design.md](architecture/high-level-design.md) §5.10 | `UD-11` targets approved (`DEC-012`); live deployment (`VER-03`) pending `MP-061`–`MP-062` |
| REQ-DEL-008 | PDF §15 (p. 25) | Deliverable 8: **Project Presentation** — Explanation of implementation. | Mandatory (Official) | MP-064 | MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-009 | PDF §15 (p. 25) | Deliverable 9: **Demo Video** — Complete application walkthrough. | Mandatory (Official) | MP-064 | MP-065 | Not Started | Not Verified | None yet | None |

### 3.16 Milestone 1 Planning & End-to-End Workflow (`REQ-PLAN-*`, `REQ-E2E-*`)

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-PLAN-001 | PDF §13 Milestone 1 (p. 22), §18.1 (p. 27) | Document understanding of the Jewellery ERP business problem and the end-to-end application workflow before writing application code. | Mandatory (Official) | MP-003, MP-004 | MP-003, MP-004, MP-065 | Partial (Problem, HLD workflows, and Phase 02 architecture approved; final audit `MP-065`) | Design Review Passed (`MP-003`, `MP-004`) | [requirements-validation.md](requirements-validation.md), [high-level-design.md](architecture/high-level-design.md) | None |
| REQ-E2E-001 | PDF §17 (p. 26–27) | Demonstrate the complete 9-step B2B sales intelligence workflow: Admin setup → contacts → leads → demo activity tracking → backend intent scoring → prioritization → campaign targeting → real-time notifications/follow-ups → database-driven analytics dashboards. | Mandatory (Official) | MP-054, MP-064 | MP-054, MP-064, MP-065 | Not Started | Not Verified | None yet | None |

---

## 4. Optional AI Features (Deferred Backlog) & Conditional AI Security Gate

> [!NOTE]
> Per PDF §12 (p. 21–22) and `DEC-008` (`UD-13`), AI functionality (`REQ-AI-001`–`REQ-AI-005`) remains **optional** (not an official mandatory project feature) and is permitted only after all mandatory modules are complete and verified, `MP-065` (`Final Submission Audit`) is **Approved**, and explicit developer authorization is granted. However, per `REQ-AI-006` (`Conditional (Internal Engineering)`), if any optional AI functionality is implemented, its security, privacy, validation, error handling, database grounding, output labeling, and integration testing become **mandatory** for that implemented functionality.

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-AI-001 | PDF §12.1 (p. 21); PROJECT.md §11 | **AI-Powered Account Summary**: Summarize a company's activities using an LLM, grounded in stored records. | Optional | MP-AI-001 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-002 | PDF §12.2 (p. 21–22); PROJECT.md §11 | **AI Sales Assistant**: Allow sales reps to ask questions about companies and receive recommendations. | Optional | MP-AI-002 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-003 | PDF §12.3 (p. 22); PROJECT.md §11 | **Natural Language Search**: Translate natural language company queries into validated search filters. | Optional | MP-AI-003 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-004 | PDF §12.4 (p. 22); PROJECT.md §11 | **Advanced Intent Scoring**: Extend scoring with frequency, recency, company size, previous interactions, and conversion history. | Optional | MP-AI-004 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-005 | PDF §12.5 (p. 22); PROJECT.md §11 | **AI Campaign Generator**: Generate campaign descriptions and marketing content using AI. | Optional | MP-AI-005 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-006 | PROJECT.md §11; AGENT.md §8; DEC-008 | **Conditional AI Security, Privacy, Validation, Error Handling & Integration Testing Gate**: AI functionality (`REQ-AI-001`–`005`) remains optional (never an official mandatory project feature) and is permitted only after `MP-065` is approved and explicitly authorized (`DEC-008`). If any optional AI functionality is implemented, its security (server-side API keys, backend RBAC enforcement), privacy (no unnecessary personal/customer data leakage), validation (strict input and generated-filter validation without arbitrary query execution), safe error handling, DB grounding, AI output labeling, and integration testing (`MP-AI-006`) become **mandatory** for that implemented functionality; never represent rule-based scoring as trained ML. | Conditional (Internal Engineering) | MP-AI-006 (mandatory if any optional AI implemented) | MP-AI-006 (mandatory if any optional AI implemented) | Not Started (Deferred; Conditional) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization; mandatory internal engineering gate if any optional AI functionality is implemented |

---

## 5. Official Evaluation Criteria (PDF §16, p. 26)

| Req ID | Source Document & Section/Page | Evaluation Area & Weightage | Classification | Contributing Tasks | Verification Tasks | Status |
|---|---|---|---|---|---|---|
| REQ-EVAL-001 | PDF §16 (p. 26) | Frontend UI and React Implementation — **15%** | Evaluation Criteria | MP-010..MP-012, MP-015..MP-016, UI tasks | MP-057, MP-065 | Not Started |
| REQ-EVAL-002 | PDF §16 (p. 26) | Backend Architecture and API Development — **20%** | Evaluation Criteria | MP-004..MP-005, MP-008, MP-013, API tasks | MP-056, MP-058, MP-065 | Not Started |
| REQ-EVAL-003 | PDF §16 (p. 26) | MongoDB Database Design — **15%** | Evaluation Criteria | MP-007, MP-014, model/index tasks | MP-056, MP-059, MP-065 | Not Started |
| REQ-EVAL-004 | PDF §16 (p. 26) | Authentication and Authorization — **10%** | Evaluation Criteria | MP-006, MP-017..MP-021 | MP-022, MP-055, MP-065 | Not Started |
| REQ-EVAL-005 | PDF §16 (p. 26) | Core Business Logic — **15%** | Evaluation Criteria | MP-009, MP-023..MP-043 | MP-054, MP-059, MP-065 | Not Started |
| REQ-EVAL-006 | PDF §16 (p. 26) | Analytics and Advanced Functionality — **10%** | Evaluation Criteria | MP-044..MP-053 | MP-048, MP-053, MP-065 | Not Started |
| REQ-EVAL-007 | PDF §16 (p. 26) | Testing and Error Handling — **5%** | Evaluation Criteria | All verification tasks, MP-058 | MP-058, MP-065 | Not Started |
| REQ-EVAL-008 | PDF §16 (p. 26) | Code Quality and GitHub Repository — **5%** | Evaluation Criteria | All coding & hygiene tasks | MP-059, MP-063, MP-065 | Not Started |
| REQ-EVAL-009 | PDF §16 (p. 26), §18.10 (p. 27) | Project Demonstration and Explanation — **5%** (focus on actual implementation & understanding over visual appearance; explain DB design, API architecture, business logic, and technical decisions). | Evaluation Criteria | MP-063, MP-064 | MP-065 | Not Started |

---

## 6. Requirements Flagged for MP-003 Validation

Detailed analysis, PDF evidence, available options, recommended options, impacts, and task assignments for all items below (plus `UD-01`–`UD-12` and `UD-14`) are recorded in [docs/requirements-validation.md](requirements-validation.md) and tracked in [docs/AUDIT.md](AUDIT.md) §3.

1. **`CL-01` — Admin system settings scope** (`REQ-ROLE-001`, `REQ-M1-012`, `REQ-UI-012`): **Approved (`DEC-017`, `DEC-028`, `DEC-034`)**: Contained within `User Management` page (`organizationName`, `reminderWindowHours`, immutable baseline scoring), persisted in `Users` singleton `system_settings` doc (`GET/PUT /api/users/settings`) retaining strictly 9 collections with `SAFE-05` explicit `recordType: 'user'` filtering and concurrency guards.
2. **`CL-02` — Campaign Target Company Size field** (`REQ-M6-002`, `REQ-M6-003`): **Approved (`DEC-029`)**: Support multiple target company sizes (`targetCompanySizes: ['Small'|'Medium'|'Large']`) in `Campaigns` and `/api/campaigns/target-companies`.
3. **`CL-03` — Contact-Company consistency on Leads** (`REQ-M3-004`): **Approved (`DEC-029`)**: Strict validation requiring `contact.companyId === lead.companyId` on Lead creation (`400 CONTACT_COMPANY_MISMATCH`).
4. **`CL-04` — Automatic vs manual Enquiry-to-Lead creation** (`REQ-M3-010`): **Approved (`DEC-029`)**: Manual enquiry-to-lead conversion (`POST /api/leads/from-enquiry/:activityId`); automatic conversion remains optional/disabled by default.
5. **`CL-05` — Task `Overdue` status handling** (`REQ-M8-002`): **Approved (`DEC-026`)**: Derive `Overdue` dynamically from `dueDate < now && status !== 'Completed'` on read and translate `status=Overdue` query filters.
6. **`CL-06` — Admin user management API endpoints** (`REQ-M1-011`, `REQ-API-002`): **Approved (`DEC-028`)**: Complete Admin `/api/users` CRUD + role/status/`managerId`/email APIs plus scoped `GET /api/users/team-reps` (`UNC-RBAC-04`).
7. **`CL-07` — Editable User Profile fields** (`REQ-M1-009`): **Approved (`DEC-018`, `DEC-030`)**: Users edit own `name` and `phone` only (`PUT /api/auth/profile`); login `email`, `role`, and `isActive` are Admin-controlled (`UNC-RBAC-05`).
8. **`UD-12` — Submission & assessment timeline inconsistency** (`REQ-DEL-001`): Developer-confirmed statements recorded in `MP-003-F01`: project submission deadline = 14 December 2026; assessment window = 15–18 December 2026; developer-reported selection order = aptitude assessment first. Because the submission deadline precedes the assessment window, it remains unclear whether the developer's selection order refers to project submission or the subsequent project evaluation round. Inconsistency remains explicitly unresolved (do not invent a revised date; does not block Phase 02 design; impacts Phase 14–15 scheduling).
9. **`UD-14` — External database design submission requirement** (`REQ-DB-001`, `REQ-DB-012`): **Externally Unconfirmed (`DEC-031`, `DEC-036`)**. Internal `MP-007` database design (`docs/architecture/database-design.md`) is **Approved (`DEC-032`, `DEC-034`)**, which satisfies `REQ-DB-012` without establishing external submission (`REQ-DB-001`); never claim external submission has occurred or is unnecessary.
