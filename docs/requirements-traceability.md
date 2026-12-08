# MarketPulse — Requirement Traceability Matrix

This document establishes the initial source-grounded traceability baseline connecting `PROJECT DOCUMENTATION.docx.pdf` (primary authority) and `PROJECT.md` to MarketPulse development tasks, implementation evidence, and verification results.

> [!NOTE]
> - Detailed requirement validation and gap reconciliation are scheduled for **MP-003 — Requirement Validation**.
> - Classifications strictly distinguish **Mandatory (Official)** requirements (from `PROJECT DOCUMENTATION.docx.pdf`), **Recommended (Internal Engineering)** items (from `PROJECT.md`/`AGENT.md`), **Approved Developer Decision** items (`DEC-*`), **Optional** items, and **Evaluation Criteria** (`PDF §16`).
> - Category counts in Section 1 are calculated directly from the requirement rows in Sections 2–5.
> - No functional requirement is marked implemented or verified yet; application development has not started.

---

## 1. Summary Coverage Overview

| Category | ID Prefix | Mandatory (Official) | Recommended (Internal Eng.) | Approved Decision | Optional | Evaluation Criteria | Total | Implementation Status | Verification Status |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| Module 1: Authentication & User Management | `REQ-M1-*` | 10 | 0 | 0 | 0 | 0 | 10 | Not Started | Not Verified |
| Module 2: Company & Account Management | `REQ-M2-*` | 10 | 1 | 0 | 0 | 0 | 11 | Not Started | Not Verified |
| Module 3: Contact & Lead Management | `REQ-M3-*` | 8 | 1 | 0 | 1 | 0 | 10 | Not Started | Not Verified |
| Module 4: ERP Demo Website & Activity Tracking | `REQ-M4-*` | 6 | 3 | 0 | 0 | 0 | 9 | Not Started | Not Verified |
| Module 5: Buying Intent Scoring | `REQ-M5-*` | 7 | 1 | 0 | 0 | 0 | 8 | Not Started | Not Verified |
| Module 6: Campaign Management | `REQ-M6-*` | 7 | 0 | 0 | 0 | 0 | 7 | Not Started | Not Verified |
| Module 7: Dashboard & Analytics | `REQ-M7-*` | 5 | 1 | 0 | 0 | 0 | 6 | Not Started | Not Verified |
| Module 8: Tasks & Notifications | `REQ-M8-*` | 5 | 3 | 0 | 0 | 0 | 8 | Not Started | Not Verified |
| Internal User Roles & External Visitor | `REQ-ROLE-*` | 5 | 0 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Role-Based Authorization | `REQ-RBAC-*` | 2 | 2 | 0 | 0 | 0 | 4 | Not Started | Not Verified |
| Application Pages (2 Public Auth + 11 Protected + Demo) | `REQ-UI-*` | 14 | 0 | 0 | 0 | 0 | 14 | Not Started | Not Verified |
| Database Collections (9 Collections) & Schema Gate | `REQ-DB-*` | 11 | 0 | 0 | 0 | 0 | 11 | Not Started | Not Verified |
| REST API Requirements | `REQ-API-*` | 4 | 1 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Frontend Development Requirements | `REQ-FE-*` | 6 | 0 | 0 | 0 | 0 | 6 | Not Started | Not Verified |
| Backend Architecture Requirements | `REQ-BE-*` | 3 | 1 | 0 | 0 | 0 | 4 | Not Started | Not Verified |
| Security Requirements | `REQ-SEC-*` | 5 | 2 | 0 | 0 | 0 | 7 | Not Started (preventive `.gitignore` in MP-002) | Not Verified |
| Performance Requirements | `REQ-PERF-*` | 4 | 0 | 0 | 0 | 0 | 4 | Not Started | Not Verified |
| Reliability Requirements | `REQ-REL-*` | 5 | 0 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Usability Requirements | `REQ-USA-*` | 5 | 0 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Testing Requirements | `REQ-TEST-*` | 3 | 2 | 0 | 0 | 0 | 5 | Not Started | Not Verified |
| Deployment Requirements | `REQ-DEP-*` | 2 | 1 | 0 | 0 | 0 | 3 | Not Started | Not Verified |
| GitHub Requirements | `REQ-GIT-*` | 4 | 0 | 1 | 0 | 0 | 5 | Not Started (repo initialized) | Not Verified |
| Final Submission Deliverables (9 Deliverables) | `REQ-DEL-*` | 9 | 0 | 0 | 0 | 0 | 9 | Not Started | Not Verified |
| Optional AI Features | `REQ-AI-*` | 0 | 0 | 0 | 5 | 0 | 5 | Not Started (Deferred) | Not Verified |
| Official Evaluation Criteria | `REQ-EVAL-*` | 0 | 0 | 0 | 0 | 9 | 9 | Not Started | Not Verified |
| **Total** | **All `REQ-*`** | **140** | **19** | **1** | **6** | **9** | **175** | **Baseline Only** | **Not Verified** |

---

## 2. Mandatory Functional Modules

### 2.1 M1 — Authentication and User Management

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M1-001 | PDF §6 Module 1 (p. 5); PROJECT.md §6 | Implement user registration (`POST /api/auth/register`). | Mandatory (Official) | MP-017, MP-019 | MP-022, MP-058 | Not Started | Not Verified | None yet | UD-01 (registration onboarding policy & first Admin bootstrap) |
| REQ-M1-002 | PDF §6 Module 1 (p. 5–6); PROJECT.md §6 | Implement user login (`POST /api/auth/login`) with appropriate error messages for invalid credentials. | Mandatory (Official) | MP-017, MP-019 | MP-022, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-M1-003 | PDF §6 Module 1 (p. 5); PROJECT.md §6 | Implement user logout functionality. | Mandatory (Official) | MP-017, MP-019 | MP-022 | Not Started | Not Verified | None yet | UD-03 (JWT storage, expiry, logout/revocation semantics) |
| REQ-M1-004 | PDF §4.2, §6 Module 1 (p. 3, 6); PROJECT.md §6 | Hash passwords using bcrypt; never store plain text passwords. | Mandatory (Official) | MP-017 | MP-022, MP-055 | Not Started | Not Verified | None yet | None |
| REQ-M1-005 | PDF §4.2, §6 Module 1 (p. 3, 6); PROJECT.md §6 | Implement JWT-based authentication validated on backend. | Mandatory (Official) | MP-017, MP-018 | MP-022, MP-055 | Not Started | Not Verified | None yet | UD-03 |
| REQ-M1-006 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement protected frontend routes requiring login before accessing protected pages. | Mandatory (Official) | MP-016, MP-019 | MP-022, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-M1-007 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement protected backend APIs validating authentication and authorization server-side. | Mandatory (Official) | MP-018 | MP-022, MP-055 | Not Started | Not Verified | None yet | None |
| REQ-M1-008 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement role-based authorization across APIs and UI. | Mandatory (Official) | MP-018, MP-019 | MP-022, MP-055 | Not Started | Not Verified | None yet | UD-02 |
| REQ-M1-009 | PDF §6 Module 1 (p. 6); PROJECT.md §6 | Implement user profile management. | Mandatory (Official) | MP-021 | MP-022 | Not Started | Not Verified | None yet | Flagged for MP-003: exact editable profile fields |
| REQ-M1-010 | PDF §5.1, §6 Module 1 (p. 4, 6); PROJECT.md §6 | Implement password change functionality and Admin user CRUD / role assignment (`GET /api/users` and user admin mutations). | Mandatory (Official) | MP-020, MP-021 | MP-022 | Not Started | Not Verified | None yet | Flagged for MP-003: confirm full Admin user endpoints |

### 2.2 M2 — Company and Account Management

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M2-001 | PDF §6 Module 2 (p. 6); PROJECT.md §6 | Add a new company and persist to MongoDB so it appears in company listing. | Mandatory (Official) | MP-023, MP-024 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-002 | PDF §6 Module 2 (p. 6–7); PROJECT.md §6 | View all companies with server-side pagination. | Mandatory (Official) | MP-023, MP-024 | MP-026, MP-056 | Not Started | Not Verified | None yet | None |
| REQ-M2-003 | PDF §6 Module 2 (p. 6); PROJECT.md §6 | View individual company details, including activity timeline and intent score breakdown. | Mandatory (Official) | MP-023, MP-025 | MP-026, MP-036, MP-038 | Not Started | Not Verified | None yet | None |
| REQ-M2-004 | PDF §6 Module 2 (p. 6); PROJECT.md §6 | Update company information. | Mandatory (Official) | MP-023, MP-025 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-005 | PDF §6 Module 2 (p. 6); PROJECT.md §6 | Delete or archive companies (`DELETE /api/companies/:id`). | Mandatory (Official) | MP-023, MP-025 | MP-026 | Not Started | Not Verified | None yet | UD-04 (delete-versus-archive & cascade integrity rules) |
| REQ-M2-006 | PDF §6 Module 2 (p. 7); PROJECT.md §6 | Store required company fields: Company Name, Website, Industry, Location, Employee Count, Annual Revenue, Company Size (`Small`, `Medium`, `Large`), Status (`Prospect`, `Customer`, `Inactive`), Intent Score, Created At. | Mandatory (Official) | MP-007, MP-023 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-007 | PDF §6 Module 2 (p. 7); PROJECT.md §6 | Search companies by name via backend. | Mandatory (Official) | MP-023, MP-024 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-008 | PDF §6 Module 2 (p. 7); PROJECT.md §6 | Filter companies by industry, location, company size, and account status via backend. | Mandatory (Official) | MP-023, MP-024 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-M2-009 | PDF §6 Module 2 (p. 7); PROJECT.md §6 | Sort company records by intent score and annual revenue via backend. | Mandatory (Official) | MP-023, MP-024 | MP-026, MP-038 | Not Started | Not Verified | None yet | None |
| REQ-M2-010 | PDF §5.2, §5.3 (p. 4–5); PROJECT.md §5, §8 | Support assigning companies to sales representatives and viewing assigned companies. | Mandatory (Official) | MP-023, MP-025 | MP-026 | Not Started | Not Verified | None yet | UD-04 (company ownership/assignment model) |
| REQ-M2-011 | PROJECT.md §6 (p. 2), §12 | Normalize search/filter inputs and allowlist sort/filter query parameters. | Recommended (Internal Engineering) | MP-023 | MP-026, MP-055 | Not Started | Not Verified | None yet | None |

### 2.3 M3 — Contact and Lead Management

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M3-001 | PDF §6 Module 3 (p. 8); PROJECT.md §6 | Support multiple contacts per company; add, edit, delete, and search contacts; view contacts associated with a company. | Mandatory (Official) | MP-027, MP-028 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-M3-002 | PDF §6 Module 3 (p. 8); PROJECT.md §6 | Store contact fields: First Name, Last Name, Email, Phone, Designation, Company ID, Created At. | Mandatory (Official) | MP-007, MP-027 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-M3-003 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Create leads and associate each lead with a company and a contact. | Mandatory (Official) | MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-M3-004 | PROJECT.md §6 M3 | Validate that linked contact belongs to the lead's company. | Recommended (Internal Engineering) | MP-029 | MP-031 | Not Started | Not Verified | None yet | Flagged for MP-003/MP-009 |
| REQ-M3-005 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Assign leads to sales representatives. | Mandatory (Official) | MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | UD-02 |
| REQ-M3-006 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Implement all 7 required lead statuses: `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`. | Mandatory (Official) | MP-007, MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | UD-07 (stage transition rules) |
| REQ-M3-007 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Update lead status, add notes to leads, and schedule follow-ups. | Mandatory (Official) | MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-M3-008 | PDF §6 Module 3 (p. 9); PROJECT.md §6 | Track lead conversion (Sales Reps see/update assigned leads; Sales Managers view leads across their teams). | Mandatory (Official) | MP-029, MP-030 | MP-031 | Not Started | Not Verified | None yet | UD-02 (Sales Manager team boundary) |
| REQ-M3-009 | PDF §7 Module 7 (p. 15); PROJECT.md §6 M3 | Store estimated opportunity value on leads to support Revenue Pipeline metric (implied by PDF M7). | Mandatory (Official) | MP-007, MP-029 | MP-031, MP-044 | Not Started | Not Verified | None yet | UD-07 (estimated value & open pipeline definition) |
| REQ-M3-010 | PDF §6 Module 4 (p. 11) | Optionally create a lead when a demo website visitor submits a contact enquiry (optional per PDF M4). | Optional | MP-029, MP-034 | MP-036 | Not Started | Not Verified | None yet | Flagged for MP-003/MP-009 |

### 2.4 M4 — ERP Demonstration Website and Activity Tracking

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M4-001 | PDF §6 Module 4 (p. 9–10); PROJECT.md §6 | Build a simple demonstration website for a fictional Jewellery ERP software company. | Mandatory (Official) | MP-012, MP-032 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-M4-002 | PDF §6 Module 4 (p. 10); PROJECT.md §6 | Demo website must include Homepage, Product page, Pricing page, About page, Contact page, and Brochure download option. | Mandatory (Official) | MP-032 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-M4-003 | PDF §6 Module 4 (p. 10); PROJECT.md §6 | Track 6 required activities: Homepage Visit, Product Page Visit, Pricing Page Visit, Brochure Download, Contact Form Submission, Repeated Visit. | Mandatory (Official) | MP-034, MP-035 | MP-036, MP-039 | Not Started | Not Verified | None yet | UD-05 (repeated visit detection) |
| REQ-M4-004 | PDF §6 Module 4 (p. 10); PROJECT.md §6 | Store activity fields: Company ID or associated visitor ID, Event type, Visited page, Timestamp, Session identifier, Additional event metadata. | Mandatory (Official) | MP-007, MP-034 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-M4-005 | PDF §6 Module 4 (p. 11); PROJECT.md §6 | Record actual demo interactions (`POST /api/activities`) and display them in the corresponding company's activity timeline. | Mandatory (Official) | MP-034, MP-035, MP-025 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-M4-006 | PDF §6 Module 4 (p. 11); PROJECT.md §6 | Use simulated company identities or a demonstration association form (PDF clarification: commercial IP enrichment / anonymous company identification not required). | Mandatory (Official) | MP-033, MP-035 | MP-036 | Not Started | Not Verified | None yet | UD-05 (visitor-to-company identity linking) |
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
| REQ-M5-007 | PDF §6 Module 5 (p. 12); PROJECT.md §6 | Prevent accidental duplicate event processing while distinguishing legitimate repeated visits from duplicate retries (requires `MP-034` ingestion + `MP-037` scoring integration). | Mandatory (Official) | MP-034, MP-037 (integration) | MP-039 | Not Started | Not Verified | None yet | UD-06 (idempotency key & atomic/recoverable update strategy) |
| REQ-M5-008 | PROJECT.md §6 M5, §14 | Test thresholds (`39/40`, `69/70`, `100`), score cap, unknown events, duplicate retries, and concurrent updates. | Recommended (Internal Engineering) | MP-037 | MP-039, MP-058 | Not Started | Not Verified | None yet | None |

### 2.6 M6 — Campaign Management

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M6-001 | PDF §6 Module 6 (p. 13); PROJECT.md §6 | Create, edit, and delete or archive marketing campaigns (`GET/POST /api/campaigns` plus mutation endpoints). | Mandatory (Official) | MP-040, MP-041 | MP-043 | Not Started | Not Verified | None yet | None |
| REQ-M6-002 | PDF §6 Module 6 (p. 13–14); PROJECT.md §6 | Store campaign fields: Campaign Name, Description, Target Industry, Target Location, Minimum Intent Score, Start Date, End Date, Status (`Draft`, `Active`, `Completed`), Created By. | Mandatory (Official) | MP-007, MP-040 | MP-043 | Not Started | Not Verified | None yet | Flagged for MP-003: whether Company Size is an optional/required persisted filter field (per PDF p. 13 example) |
| REQ-M6-003 | PDF §6 Module 6 (p. 13); PROJECT.md §6 | Define target audience criteria (including industry, location, intent >= threshold, company size as in PDF Jewellery/India example) and identify matching companies via backend queries. | Mandatory (Official) | MP-040, MP-041 | MP-043 | Not Started | Not Verified | None yet | UD-08 (audience selection & snapshot semantics) |
| REQ-M6-004 | PDF §6 Module 6 (p. 13); PROJECT.md §6 | Select companies for campaigns and view companies associated with campaigns (`CampaignAccounts`). | Mandatory (Official) | MP-040, MP-041 | MP-043 | Not Started | Not Verified | None yet | None |
| REQ-M6-005 | PDF §6 Module 6 (p. 13); PROJECT.md §6 | Track campaign status (`Draft`, `Active`, `Completed`). | Mandatory (Official) | MP-040, MP-041 | MP-043 | Not Started | Not Verified | None yet | None |
| REQ-M6-006 | PDF §6 Module 6 (p. 13–14); PROJECT.md §6 | Display campaign performance analytics: Total targeted companies, Total contacts targeted, Number of enquiries, Number of converted leads, Campaign conversion rate. | Mandatory (Official) | MP-042 | MP-043 | Not Started | Not Verified | None yet | UD-08 (attribution, conversion denominator & target achievement) |
| REQ-M6-007 | PDF §6 Module 6 (p. 14); PROJECT.md §6 | Email delivery and external ad integrations are not mandatory (PDF clarification); engagement may be simulated or recorded via demo site (must be labeled honestly and persisted). | Mandatory (Official) | MP-040, MP-042 | MP-043 | Not Started | Not Verified | None yet | None |

### 2.7 M7 — Dashboard and Analytics

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M7-001 | PDF §6 Module 7 (p. 14–15); PROJECT.md §6 | Display 8 required KPI metrics: Total Companies, Total Contacts, Total Leads, High Intent Accounts, Active Campaigns, Converted Leads, Conversion Rate, Revenue Pipeline (estimated value of open opportunities). | Mandatory (Official) | MP-044, MP-046 | MP-048 | Not Started | Not Verified | None yet | UD-07, UD-10 |
| REQ-M7-002 | PDF §6 Module 7 (p. 15); PROJECT.md §6 | Implement 6 required charts: Leads by status, Companies by industry, Monthly lead generation, Campaign performance, High-intent companies, Sales representative performance. | Mandatory (Official) | MP-045, MP-046 | MP-048 | Not Started | Not Verified | None yet | UD-10 |
| REQ-M7-003 | PDF §6 Module 7 (p. 15); PROJECT.md §6 | Fetch dashboard data from backend APIs (`GET /api/analytics/dashboard` and supporting endpoints); reflect live DB changes with no hardcoded/random values. | Mandatory (Official) | MP-044, MP-045, MP-046 | MP-048 | Not Started | Not Verified | None yet | None |
| REQ-M7-004 | PDF §6 Module 7 (p. 15); PROJECT.md §6 | Use MongoDB aggregation pipelines for relevant analytical queries. | Mandatory (Official) | MP-045 | MP-048, MP-056 | Not Started | Not Verified | None yet | None |
| REQ-M7-005 | PDF §6 Module 7 (p. 15); PROJECT.md §6 | Enforce role-based authorization on analytics so users only see data they are authorized to access. | Mandatory (Official) | MP-044, MP-045, MP-047 | MP-048, MP-055 | Not Started | Not Verified | None yet | UD-02 |
| REQ-M7-006 | PROJECT.md §6 M7, §12 | Document analytics formulas, time zones, currency, date ranges, and zero-denominator behavior before coding. | Recommended (Internal Engineering) | MP-009 | MP-048 | Not Started | Not Verified | None yet | UD-10 |

### 2.8 M8 — Tasks and Notifications

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-M8-001 | PDF §6 Module 8 (p. 15); PROJECT.md §6 | Create tasks, assign tasks to users, associate tasks with companies or leads, and set due dates. | Mandatory (Official) | MP-049, MP-050 | MP-053 | Not Started | Not Verified | None yet | None |
| REQ-M8-002 | PDF §6 Module 8 (p. 15–16); PROJECT.md §6 | Update task status, mark tasks as completed, view pending and overdue tasks across statuses: `Pending`, `In Progress`, `Completed`, `Overdue`. | Mandatory (Official) | MP-049, MP-050 | MP-053 | Not Started | Not Verified | None yet | Flagged for MP-003/MP-009: automatic vs evaluated `Overdue` transition |
| REQ-M8-003 | PDF §6 Module 8 (p. 16); PROJECT.md §6 | Generate notifications on 5 events: (1) high-intent company identified, (2) new lead assigned, (3) follow-up task approaching due date, (4) lead changes status, (5) campaign reaches target. | Mandatory (Official) | MP-051 | MP-053 | Not Started | Not Verified | None yet | UD-08 (campaign target), UD-09 (reminder window) |
| REQ-M8-004 | PDF §6 Module 8 (p. 16); PROJECT.md §6 | Deliver real-time notifications using Socket.IO. | Mandatory (Official) | MP-052 | MP-053 | Not Started | Not Verified | None yet | None |
| REQ-M8-005 | PDF §6 Module 8 (p. 16); PROJECT.md §6 | Persist notification records in MongoDB (`GET /api/notifications` and read state) so users can view historical notifications. | Mandatory (Official) | MP-051 | MP-053 | Not Started | Not Verified | None yet | None |
| REQ-M8-006 | PROJECT.md §6 M8; AGENT.md §7–8 | Authenticate Socket.IO connections and authorize user-specific rooms/delivery to prevent cross-user leakage. | Recommended (Internal Engineering) | MP-052 | MP-053, MP-055 | Not Started | Not Verified | None yet | None |
| REQ-M8-007 | PROJECT.md §6 M8 | Persist notifications before Socket.IO emission and deduplicate alerts on retries/reminders. | Recommended (Internal Engineering) | MP-051, MP-052 | MP-053 | Not Started | Not Verified | None yet | UD-09 (restart recovery & deduplication) |
| REQ-M8-008 | PROJECT.md §6 M8, §14 | Test offline users, socket reconnects, and notification isolation. | Recommended (Internal Engineering) | MP-052 | MP-053, MP-058 | Not Started | Not Verified | None yet | None |

---

## 3. Additional Requirement Categories

### 3.1 Four Internal User Roles & External Visitor

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-ROLE-001 | PDF §5.1 (p. 4); PROJECT.md §5 | **Admin**: Full access—manage users, create/update/delete accounts, assign roles, view all companies/leads/campaigns, application-wide analytics, manage system settings. | Mandatory (Official) | MP-006, MP-018, MP-020 | MP-022, MP-055 | Not Started | Not Verified | None yet | Flagged for MP-003/MP-006: scope of "system settings" |
| REQ-ROLE-002 | PDF §5.2 (p. 4–5); PROJECT.md §5 | **Sales Manager**: View company accounts, manage sales reps, assign companies and leads to reps, monitor lead conversion, track sales performance, view sales analytics. | Mandatory (Official) | MP-006, MP-018 | MP-022, MP-031, MP-048 | Not Started | Not Verified | None yet | UD-02 (team boundary definition) |
| REQ-ROLE-003 | PDF §5.3 (p. 5); PROJECT.md §5 | **Sales Representative**: View assigned companies and activities, manage assigned leads, update lead status, add follow-up tasks, record notes and interactions. | Mandatory (Official) | MP-006, MP-018 | MP-022, MP-026, MP-031 | Not Started | Not Verified | None yet | None |
| REQ-ROLE-004 | PDF §5.4 (p. 5); PROJECT.md §5 | **Marketing Manager**: Create campaigns, define target audiences, select target companies, monitor campaign performance, view marketing analytics. | Mandatory (Official) | MP-006, MP-018 | MP-022, MP-043, MP-048 | Not Started | Not Verified | None yet | None |
| REQ-ROLE-005 | PDF §6 M4 (p. 10–11); PROJECT.md §5; AGENT.md §8 | **External visitor**: Public ERP demo website only; not an internal authenticated staff role (clarification distinguishing demo visitors from §5 staff roles). | Mandatory (Official) | MP-032, MP-033 | MP-036, MP-055 | Not Started | Not Verified | None yet | None |

### 3.2 Role-Based Authorization (RBAC)

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-RBAC-001 | PDF §5 (p. 5); PROJECT.md §5 | Restrict users from accessing functionality and data that their roles do not permit. | Mandatory (Official) | MP-006, MP-018 | MP-022, MP-055 | Not Started | Not Verified | None yet | UD-02 |
| REQ-RBAC-002 | PDF §6 M1 (p. 6); PROJECT.md §5 | Enforce authentication and authorization on the backend, not only on the frontend UI. | Mandatory (Official) | MP-018 | MP-022, MP-055 | Not Started | Not Verified | None yet | None |
| REQ-RBAC-003 | PROJECT.md §5; AGENT.md §7 | Deny by default; enforce ownership/team scope on every private read and mutation. | Recommended (Internal Engineering) | MP-006, MP-018 | MP-022, MP-031, MP-055 | Not Started | Not Verified | None yet | UD-02 |
| REQ-RBAC-004 | PROJECT.md §5; AGENT.md §7 | Public registration must never permit self-assignment of privileged roles. | Recommended (Internal Engineering) | MP-017 | MP-022, MP-055 | Not Started | Not Verified | None yet | UD-01 |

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
| REQ-UI-012 | PDF §7 (p. 17) | **User Management** page (Protected Application Page) — Admin user management. | Mandatory (Official) | MP-011, MP-020 | MP-022, MP-057 | Not Started | Not Verified | None yet | Flagged for MP-003/MP-006: whether Admin System Settings shares this page or uses a dedicated view |
| REQ-UI-013 | PDF §7 (p. 17) | **Profile** page (Protected Application Page) — User profile and password change. | Mandatory (Official) | MP-011, MP-021 | MP-022, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-UI-014 | PDF §6 M4 (p. 10); §7 (p. 17) | Separate public **ERP Demonstration Website** pages (Homepage, Product, Pricing, About, Contact, Brochure download) + role-aware navigation on the 11 protected pages. | Mandatory (Official) | MP-012, MP-016, MP-032 | MP-036, MP-057 | Not Started | Not Verified | None yet | None |

### 3.4 Database Collections (9 Required Collections) and Schema Gate

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-DB-001 | PDF §8 (p. 17–18) | **Database Design Gate (MongoDB with Mongoose)**: Internal gate requires schema / ER diagram preparation, independent review, and explicit developer approval before backend initialization and complete backend development (`MP-013`/`MP-014`); external submission requirements remain unconfirmed (`UD-14`)—if required, record verified submission evidence separately and never claim external submission without evidence. | Mandatory (Official) | MP-007 | MP-007 (internal review & developer approval; external submission evidence if UD-14 confirms), MP-059 | Not Started | Not Verified | None yet | UD-14 (unconfirmed whether external/course-portal submission is required in addition to internal design prep, review, and developer approval) |
| REQ-DB-002 | PDF §8 (p. 17) | **Users** collection — Application users, credentials, roles, profile. | Mandatory (Official) | MP-007, MP-014, MP-017 | MP-022 | Not Started | Not Verified | None yet | None |
| REQ-DB-003 | PDF §8 (p. 17) | **Companies** collection — Target business accounts and calculated intent score. | Mandatory (Official) | MP-007, MP-023 | MP-026 | Not Started | Not Verified | None yet | None |
| REQ-DB-004 | PDF §8 (p. 17) | **Contacts** collection — People associated with companies. | Mandatory (Official) | MP-007, MP-027 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-DB-005 | PDF §8 (p. 17) | **Leads** collection — Potential sales opportunities linked to company, contact, and assigned user. | Mandatory (Official) | MP-007, MP-029 | MP-031 | Not Started | Not Verified | None yet | None |
| REQ-DB-006 | PDF §8 (p. 17) | **Activities** collection — Website activity records and session/event metadata. | Mandatory (Official) | MP-007, MP-034 | MP-036 | Not Started | Not Verified | None yet | None |
| REQ-DB-007 | PDF §8 (p. 17) | **Campaigns** collection — Marketing campaigns and target criteria. | Mandatory (Official) | MP-007, MP-040 | MP-043 | Not Started | Not Verified | None yet | None |
| REQ-DB-008 | PDF §8 (p. 17) | **CampaignAccounts** collection — Many-to-many association between campaigns and companies. | Mandatory (Official) | MP-007, MP-040 | MP-043 | Not Started | Not Verified | None yet | None |
| REQ-DB-009 | PDF §8 (p. 17) | **Tasks** collection — Follow-up tasks, assigned user, company/lead ref, due date/status. | Mandatory (Official) | MP-007, MP-049 | MP-053 | Not Started | Not Verified | None yet | None |
| REQ-DB-010 | PDF §8 (p. 17) | **Notifications** collection — Persistent user notification history. | Mandatory (Official) | MP-007, MP-051 | MP-053 | Not Started | Not Verified | None yet | None |
| REQ-DB-011 | PDF §8 (p. 17–18) | Define Mongoose schemas, ObjectId references, validation rules, appropriate data types, timestamps, indexes on frequently queried fields, avoid unnecessary duplication, maintain relationships. | Mandatory (Official) | MP-007, MP-014 | MP-056, MP-059 | Not Started | Not Verified | None yet | None |

### 3.5 REST API Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-API-001 | PDF §9 (p. 18–19) | Implement initial reference REST endpoints: `/api/auth/register`, `/api/auth/login`, `/api/users`, `/api/companies`, `/api/companies/:id` (GET/PUT/DELETE), `/api/contacts`, `/api/leads`, `/api/leads/:id` (PUT), `/api/activities`, `/api/campaigns`, `/api/tasks`, `/api/notifications`, `/api/analytics/dashboard`. | Mandatory (Official) | MP-008, MP-017..MP-051 | MP-054, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-API-002 | PDF §9 (p. 19); PROJECT.md §9 | Add remaining required endpoints (logout, profile/password, user admin, contact/campaign/task mutations, lead notes/follow-ups, notification read state) as documented in API design. | Mandatory (Official) | MP-008, MP-017..MP-051 | MP-054, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-API-003 | PROJECT.md §9 | Use consistent response envelope (`{ success, data, meta }` / `{ success: false, error: { code, message, details } }`) and appropriate HTTP status codes. | Recommended (Internal Engineering) | MP-008, MP-013 | MP-054, MP-058 | Not Started | Not Verified | None yet | Flagged for MP-008 approval |
| REQ-API-004 | PDF §9 (p. 19) | Implement centralized error handling and appropriate HTTP status codes; never expose stack traces in production. | Mandatory (Official) | MP-013 | MP-055, MP-058 | Not Started | Not Verified | None yet | None |
| REQ-API-005 | PDF §15, §18 (p. 25, 27); PROJECT.md §9 | Document API endpoints with request/response details and test each backend module's APIs independently in Postman before React integration (`MP-058` consolidates module Postman tests into the master collection and runs comprehensive regression testing). | Mandatory (Official) | MP-008, MP-017, MP-023, MP-027, MP-029, MP-034, MP-040, MP-044, MP-045, MP-049, MP-051, MP-058, MP-063 | Per-module Postman checks (prior to FE integration), MP-058, MP-065 | Not Started | Not Verified | None yet | None |

### 3.6 Frontend Development Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-FE-001 | PDF §4.1, §10 (p. 3, 19–20) | Build frontend with React.js, JavaScript, HTML5, CSS3, Tailwind CSS or Bootstrap, React Router, Axios or Fetch API, and Recharts or Chart.js. | Mandatory (Official) | MP-004, MP-015, MP-016 | MP-057 | Not Started | Not Verified | None yet | UD-11 (Vite, Tailwind, Axios, Recharts selection confirmation) |
| REQ-FE-002 | PDF §10 (p. 20) | Use reusable components, proper component structure, and appropriate application state management. | Mandatory (Official) | MP-015, MP-016 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-FE-003 | PDF §10 (p. 20) | Implement forms with validation and meaningful validation errors. | Mandatory (Official) | MP-016..MP-050 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-FE-004 | PDF §10 (p. 20) | Integrate frontend with backend APIs and handle loading states, error handling, and success/failure messages. | Mandatory (Official) | MP-016..MP-052 | MP-054, MP-057 | Not Started | Not Verified | None yet | None |
| REQ-FE-005 | PDF §10 (p. 20) | Support pagination in tables and debounced search where appropriate. | Mandatory (Official) | MP-016, MP-024, MP-028, MP-030 | MP-057 | Not Started | Not Verified | None yet | None |
| REQ-FE-006 | PDF §10 (p. 20) | Protect authenticated routes and implement responsive layouts across modules. | Mandatory (Official) | MP-016, MP-019 | MP-057 | Not Started | Not Verified | None yet | None |

### 3.7 Backend Architecture Requirements

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-BE-001 | PDF §4.2–4.4, §9 (p. 3–4, 19) | Build backend using Node.js, Express.js, Mongoose, MongoDB (Atlas or local), Socket.IO, and Multer where file uploads apply. | Mandatory (Official) | MP-004, MP-013, MP-014 | MP-054 | Not Started | Not Verified | None yet | UD-11 (topology, libraries like Zod/Helmet) |
| REQ-BE-002 | PDF §9 (p. 19) | Follow structured backend folder architecture (`config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `utils/`, `app.js`, `server.js`). | Mandatory (Official) | MP-005, MP-013 | MP-059 | Not Started | Not Verified | None yet | None |
| REQ-BE-003 | PDF §9, §18 (p. 19, 27) | Separate business logic from route definitions; implement business logic on the backend wherever appropriate. | Mandatory (Official) | MP-005, MP-013 | MP-059 | Not Started | Not Verified | None yet | None |
| REQ-BE-004 | PROJECT.md §4; AGENT.md §6 | Keep Express `app.js` setup separate from `server.js` startup for testability. | Recommended (Internal Engineering) | MP-013 | MP-058 | Not Started | Not Verified | None yet | None |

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
| REQ-REL-005 | PDF §11 (p. 21) | Prevent unauthorized data modification and concurrent/duplicate event corruption. | Mandatory (Official) | MP-018, MP-034, MP-037 | MP-039, MP-055 | Not Started | Not Verified | None yet | UD-06 |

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
| REQ-DEP-001 | PDF §13, §15 (p. 24–25) | Prepare production environment configuration (`.env.example`, CORS allowlist, production build checks) and deploy working application. | Mandatory (Official) | MP-060, MP-061 | MP-062 | Not Started | Not Verified | None yet | UD-11 (deployment platforms for frontend, demo site, backend, DB) |
| REQ-DEP-002 | PDF §15 (p. 25) | Provide working deployed application URL(s). | Mandatory (Official) | MP-061 | MP-062, MP-065 | Not Started | Not Verified | None yet | UD-11 |
| REQ-DEP-003 | PROJECT.md §4 | Verify hosting support for WebSockets (Socket.IO) and HTTPS before committing to deployment targets. | Recommended (Internal Engineering) | MP-060 | MP-062 | Not Started | Not Verified | None yet | UD-11 |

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
| REQ-DEL-001 | PDF §15 (p. 25) | Deliverable 1: **GitHub Repository** — Complete source code. | Mandatory (Official) | MP-063, MP-065 | MP-065 | Not Started | Not Verified | None yet | UD-12 (submission date confirmation) |
| REQ-DEL-002 | PDF §15 (p. 25) | Deliverable 2: **Project Documentation** — Features and architecture. | Mandatory (Official) | MP-004, MP-005, MP-063 | MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-003 | PDF §15 (p. 25) | Deliverable 3: **Database Design** — Collections and relationships (schema & ER diagram). | Mandatory (Official) | MP-007, MP-063 | MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-004 | PDF §15 (p. 25) | Deliverable 4: **API Documentation** — API endpoints and request/response details. | Mandatory (Official) | MP-008, MP-063 | MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-005 | PDF §15 (p. 25) | Deliverable 5: **Postman Collection** — Master backend API testing export (consolidating module Postman suites tested prior to frontend integration). | Mandatory (Official) | MP-017..MP-051 (module suites), MP-058 (consolidation) | MP-058, MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-006 | PDF §15 (p. 25) | Deliverable 6: **Environment Configuration** — Sample `.env.example` file(s). | Mandatory (Official) | MP-013, MP-015, MP-060 | MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-007 | PDF §15 (p. 25) | Deliverable 7: **Deployed Application** — Working application URL. | Mandatory (Official) | MP-061 | MP-062, MP-065 | Not Started | Not Verified | None yet | UD-11 |
| REQ-DEL-008 | PDF §15 (p. 25) | Deliverable 8: **Project Presentation** — Explanation of implementation. | Mandatory (Official) | MP-064 | MP-065 | Not Started | Not Verified | None yet | None |
| REQ-DEL-009 | PDF §15 (p. 25) | Deliverable 9: **Demo Video** — Complete application walkthrough. | Mandatory (Official) | MP-064 | MP-065 | Not Started | Not Verified | None yet | None |

---

## 4. Optional AI Features (Deferred Backlog)

> [!NOTE]
> Per PDF §12 (p. 21–22) and `DEC-008` (`UD-13`), these features are **optional** and may only be pursued after all mandatory modules are complete and verified, `MP-065` (`Final Submission Audit`) is **Approved**, and explicit developer authorization is granted.

| Req ID | Source Document & Section/Page | Requirement Description | Classification | Implementation Tasks | Verification Tasks | Implementation Status | Verification Status | Evidence Reference | Outstanding Questions |
|---|---|---|---|---|---|---|---|---|---|
| REQ-AI-001 | PDF §12.1 (p. 21); PROJECT.md §11 | **AI-Powered Account Summary**: Summarize a company's activities using an LLM, grounded in stored records. | Optional | MP-AI-001 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-002 | PDF §12.2 (p. 21–22); PROJECT.md §11 | **AI Sales Assistant**: Allow sales reps to ask questions about companies and receive recommendations. | Optional | MP-AI-002 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-003 | PDF §12.3 (p. 22); PROJECT.md §11 | **Natural Language Search**: Translate natural language company queries into validated search filters. | Optional | MP-AI-003 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-004 | PDF §12.4 (p. 22); PROJECT.md §11 | **Advanced Intent Scoring**: Extend scoring with frequency, recency, company size, previous interactions, and conversion history. | Optional | MP-AI-004 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |
| REQ-AI-005 | PDF §12.5 (p. 22); PROJECT.md §11 | **AI Campaign Generator**: Generate campaign descriptions and marketing content using AI. | Optional | MP-AI-005 | MP-AI-006 | Not Started (Deferred) | Not Verified | None yet | Gated on MP-065 Approved (`DEC-008` / `UD-13` resolved) + explicit developer authorization |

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
| REQ-EVAL-009 | PDF §16 (p. 26) | Project Demonstration and Explanation — **5%** | Evaluation Criteria | MP-063, MP-064 | MP-065 | Not Started |

---

## 6. Requirements Flagged for MP-003 Validation

1. **System settings scope** (`REQ-ROLE-001`, `REQ-UI-012`): PDF §5.1 mentions "Manage system settings" for Admin, while PDF §7 lists 13 pages without a dedicated System Settings page. MP-003/MP-006 must clarify what constitutes system settings and where it resides.
2. **Campaign Company Size field** (`REQ-M6-002`, `REQ-M6-003`): PDF §6 Module 6 p. 13 shows an example targeting `Company Size: Medium or Large`, though the Campaign Information table on p. 13–14 omits a `Target Company Size` row. Confirm inclusion during MP-003/MP-007.
3. **Contact-Company consistency on Leads** (`REQ-M3-004`): Recommended by `PROJECT.md`, inferred from M3; validate rule during MP-003/MP-009.
4. **Enquiry-to-Lead optionality** (`REQ-M3-010`): PDF M4 p. 11 says "optionally create a lead" on contact form submission; decide whether demo enquiries create leads automatically or manually in MP-003/MP-009.
5. **Task `Overdue` status transitions** (`REQ-M8-002`): Clarify whether `Overdue` is computed on read/query or updated by a scheduled job in MP-003/MP-009.
6. **Admin user management endpoints** (`REQ-M1-010`, `REQ-API-002`): PDF §9 lists `GET /api/users`; confirm full Admin user create/update/delete/role endpoints in MP-003/MP-008.
7. **Submission & assessment timeline conflict** (`REQ-DEL-001` / `UD-12`): `PROJECT.md` §2 notes reported submission 14 Dec 2026 vs assessment window 15–18 Dec 2026 and round-order conflict; confirm dates in MP-003.
8. **External database design submission requirement** (`REQ-DB-001` / `UD-14`): MongoDB with Mongoose remains confirmed as the database technology, and internal schema/ER diagram preparation, independent review, and explicit developer approval (`MP-007`) are mandatory before `MP-013`/`MP-014`; confirm whether external/course-portal submission is additionally required.
