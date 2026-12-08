# MarketPulse — Master Progress Tracker

This file is the permanent development roadmap and task completion tracker for **MarketPulse**.

## 1. Status Legend & Governance Rules

- **Pending**: Not yet started.
- **In Progress**: Currently being executed in an active authorized task session.
- **Review Pending**: Task implementation and local verification complete; awaiting independent review by ChatGPT and developer approval.
- **Correction Required**: Independent review or verification identified issues requiring a corrective task (`MP-XXX-F01`).
- **Blocked**: Cannot proceed due to missing prerequisites, unresolved decisions, or external blockers.
- **Verified**: Verification evidence recorded and accepted, awaiting final developer approval (if applicable).
- **Approved**: Explicitly approved by the developer after independent review.

> [!IMPORTANT]
> - Only mark a task **Approved** after explicit developer approval.
> - Do not mark any functional module as implemented or verified without actual code and test evidence.
> - **Database Design Gate (`MP-007`)**: Complete internal MongoDB/Mongoose schema and ER diagram preparation, independent ChatGPT review, explicit developer approval, and repository documentation before `MP-013`/`MP-014` and complete backend development. External/course-portal submission requirements remain unconfirmed (`UD-14`); revisit `UD-14` during `MP-007` before proceeding through the database design approval gate, record verified external submission evidence separately if confirmed/required, and never claim external submission has occurred or is unnecessary.
> - **Independent API Testing Gate**: Every backend module API task (`MP-017`, `MP-020`, `MP-021`, `MP-023`, `MP-027`, `MP-029`, `MP-034`, `MP-040`, `MP-044`, `MP-045`, `MP-049`, `MP-051`) must complete independent Postman API verification before its corresponding frontend integration task consumes those endpoints. `MP-058` consolidates module Postman suites and runs comprehensive regression testing.
> - **Activity-to-Intent Integration Gate (`MP-034` → `MP-037` → `MP-039`)**: `MP-034` implements activity persistence/validation only; automatic intent scoring (`REQ-M5-003`) must not be marked implemented until `MP-037` integrates the scoring service with `MP-034` ingestion and `MP-039` verifies it.
> - Optional AI tasks (`MP-AI-001` through `MP-AI-005`) are tracked separately, remain optional (never official mandatory project features), and do **not** count toward mandatory roadmap completion. If any optional AI functionality is implemented after `MP-065` approval and explicit developer authorization (`DEC-008`), `MP-AI-006` (`REQ-AI-006` — security, privacy, validation, error handling, DB grounding, output labeling, and integration testing) becomes **mandatory** for that implemented functionality.

---

## 2. Roadmap Summary

| Metric | Value |
|---|---:|
| Total Mandatory Tasks | 65 |
| Approved | 3 |
| Verified | 0 |
| Review Pending | 0 |
| In Progress | 0 |
| Correction Required | 0 |
| Blocked | 0 |
| Pending (Remaining Mandatory) | 62 |
| Mandatory Task Completion | 4.62% (3/65) |
| Next Planned Task | MP-004 — High-Level System Design (not started; MP-003-G01 checkpoint approved & Git push authorized per DEC-011) |
| Optional AI Backlog Tasks (Deferred) | 6 |

---

## 3. Corrective Task Policy

When an independent review or verification check identifies a defect, gap, or missing requirement:

1. Assign a unique corrective task ID linked to the original task, such as `MP-017-F01` (and `MP-017-F02` if a second round is needed).
2. Execute each corrective task in a **new AI coding chat** (fresh-chat workflow per `DEC-006`).
3. Define explicit scope, acceptance criteria, and retest requirements before editing.
4. Record verification evidence, update `docs/AUDIT.md` and `docs/progress.md`, obtain independent ChatGPT review, and wait for explicit developer approval.
5. Never silently skip missing functionality, and never start dependent tasks when unresolved issues would invalidate their implementation.

---

## 4. Mandatory 65-Task Roadmap

### Phase 01 — Project Foundation and Documentation

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-001 | Repository Inspection and Verification | Phase 01 — Project Foundation and Documentation | Approved | None | [AUDIT.md#mp-001](AUDIT.md#6-mp-001-historical-audit-entry) | HYG-05 (assigned to MP-063); HYG-01..03 addressed in MP-002; HYG-04 closed by DEC-002 | Passed (ChatGPT reviewed supplied inspection report) | Approved |
| MP-002 | Audit and Progress System | Phase 01 — Project Foundation and Documentation | Approved | MP-001 | [AUDIT.md#mp-002](AUDIT.md#7-mp-002-audit-entry), [MP-002-F01](AUDIT.md#mp-002-f01--documentation-consistency-corrections), [MP-002-F02](AUDIT.md#mp-002-f02--final-documentation-reconciliation), [MP-002-G01](AUDIT.md#mp-002-g01--approved-foundation-git-checkpoint) | MP-002-F01 & MP-002-F02 Approved; HYG-01 resolved/approved; HYG-03 closed (`DEC-001`); HYG-02 authorized for `MP-002-G01` Git checkpoint (post-push verification carried into `MP-003`); HYG-05 (`MP-063`); `VER-01`/`VER-02` pending `MP-013`/`014`/`015`; `UD-13` resolved (`DEC-008`); `UD-14` pending `MP-003`/`MP-007` | Passed (ChatGPT reviewed MP-002, MP-002-F01, and MP-002-F02) | Approved (MP-002, MP-002-F01, MP-002-F02, and MP-002-G01 checkpoint authorized) |
| MP-003 | Requirement Validation | Phase 01 — Project Foundation and Documentation | Approved | MP-002 (Approved), MP-002-F01 (Approved), MP-002-F02 (Approved), MP-002-G01 | [AUDIT.md#mp-003](AUDIT.md#mp-003--requirement-validation), [MP-003-F01](AUDIT.md#mp-003-f01--requirement-validation-corrections), [MP-003-G01](AUDIT.md#mp-003-g01--approval-recording-and-git-checkpoint), [MP-003-G01-EXEC](AUDIT.md#mp-003-g01-exec--authorized-git-checkpoint-execution) | `HYG-02` closed (verified `2fb761d92cb8ca0029fcc80cd64e5388b96567a8`); `MP003-R01`–`MP003-R05` closed (independent review passed & developer approved per `DEC-010`); `UD-12` confirmed statements + inconsistency unresolved; `UD-14` unconfirmed (revisit in `MP-007`); `UD-01`–`UD-12`, `UD-14`, `CL-01`–`CL-07` documented in [requirements-validation.md](requirements-validation.md); Phase 01 completed (`MP-003-G01` checkpoint approved & Git commit/push authorized per `DEC-011`) | Passed (ChatGPT reviewed MP-003, MP-003-F01, and MP-003-G01 checkpoint preparation) | Approved (MP-003, MP-003-F01, and closure of MP003-R01–MP003-R05 per DEC-010; MP-003-G01 checkpoint & Git push authorized per DEC-011) |

### Phase 02 — System Design and Architecture

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-004 | High-Level System Design | Phase 02 — System Design and Architecture | Pending | MP-003 | Pending | UD-11 | Pending | Pending |
| MP-005 | Low-Level System Design | Phase 02 — System Design and Architecture | Pending | MP-004 | Pending | UD-11 | Pending | Pending |
| MP-006 | Role and Permission Matrix | Phase 02 — System Design and Architecture | Pending | MP-003 | Pending | UD-01, UD-02, UD-03, UD-04 | Pending | Pending |
| MP-007 | Database Design and ER Diagram | Phase 02 — System Design and Architecture | Pending | MP-003, MP-006 | Pending | UD-04, UD-06, UD-07, UD-14 (external submission unconfirmed — revisit during `MP-007` before gate closure), CL-02; **Internal DB Gate (`REQ-DB-012`)**: requires MongoDB/Mongoose schema/ERD prep, independent review, developer approval, and repo docs before backend dev; **Official DB Gate (`REQ-DB-001`)**: external submission evidence if UD-14 confirms | Pending | Pending |
| MP-008 | REST API Design | Phase 02 — System Design and Architecture | Pending | MP-005, MP-006, MP-007 | Pending | UD-03 | Pending | Pending |
| MP-009 | Business Logic Design | Phase 02 — System Design and Architecture | Pending | MP-006, MP-007, MP-008 | Pending | UD-05, UD-06, UD-07, UD-08, UD-09, UD-10 | Pending | Pending |

### Phase 03 — UI/UX Planning

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-010 | Design System | Phase 03 — UI/UX Planning | Pending | MP-003 | Pending | None | Pending | Pending |
| MP-011 | Dashboard and Application Wireframes | Phase 03 — UI/UX Planning | Pending | MP-006, MP-008, MP-010 | Pending | None | Pending | Pending |
| MP-012 | ERP Demonstration Website Design | Phase 03 — UI/UX Planning | Pending | MP-009, MP-010 | Pending | UD-05 | Pending | Pending |

### Phase 04 — Application Initialization

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-013 | Backend Initialization | Phase 04 — Application Initialization | Pending | MP-004, MP-005, MP-007 (Approved; + external submission if UD-14 confirms), MP-008 | Pending | Node.js v24.12.0 dependency compatibility check (`VER-01`); gated on MP-007 internal approval (and external submission evidence if confirmed under UD-14) | Pending | Pending |
| MP-014 | MongoDB Integration | Phase 04 — Application Initialization | Pending | MP-007 (Approved; + external submission if UD-14 confirms), MP-013 | Pending | MongoDB/Mongoose connectivity verification (`VER-02`); gated on MP-007 internal approval (and external submission evidence if confirmed under UD-14) | Pending | Pending |
| MP-015 | Frontend Initialization | Phase 04 — Application Initialization | Pending | MP-004, MP-010 | Pending | Node.js v24.12.0 dependency compatibility check | Pending | Pending |
| MP-016 | Application Layout and Shared Utilities | Phase 04 — Application Initialization | Pending | MP-011, MP-015 | Pending | None | Pending | Pending |

### Phase 05 — Authentication and User Management

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-017 | Authentication Backend | Phase 05 — Authentication and User Management | Pending | MP-006, MP-008, MP-014 | Pending | UD-01, UD-03; requires independent Postman API test before MP-019 | Pending | Pending |
| MP-018 | Authorization Middleware | Phase 05 — Authentication and User Management | Pending | MP-006, MP-017 | Pending | UD-02 | Pending | Pending |
| MP-019 | Authentication Frontend | Phase 05 — Authentication and User Management | Pending | MP-016, MP-017 (Postman-tested) | Pending | UD-01, UD-03 | Pending | Pending |
| MP-020 | Admin User Management | Phase 05 — Authentication and User Management | Pending | MP-018, MP-019 | Pending | None | Pending | Pending |
| MP-021 | User Profile and Password Management | Phase 05 — Authentication and User Management | Pending | MP-018, MP-019 | Pending | None | Pending | Pending |
| MP-022 | Authentication and RBAC Verification | Phase 05 — Authentication and User Management | Pending | MP-017, MP-018, MP-019, MP-020, MP-021 | Pending | None | Pending | Pending |

### Phase 06 — Company and Account Management

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-023 | Company Management Backend | Phase 06 — Company and Account Management | Pending | MP-007, MP-008, MP-018, MP-022 | Pending | UD-04; requires independent Postman API test before MP-024 | Pending | Pending |
| MP-024 | Companies Frontend | Phase 06 — Company and Account Management | Pending | MP-016, MP-023 (Postman-tested) | Pending | None | Pending | Pending |
| MP-025 | Company Details and Account Assignment | Phase 06 — Company and Account Management | Pending | MP-023, MP-024 | Pending | UD-04 | Pending | Pending |
| MP-026 | Company Module Verification | Phase 06 — Company and Account Management | Pending | MP-023, MP-024, MP-025 | Pending | None | Pending | Pending |

### Phase 07 — Contact and Lead Management

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-027 | Contact Management Backend | Phase 07 — Contact and Lead Management | Pending | MP-023, MP-026 | Pending | Requires independent Postman API test before MP-028 | Pending | Pending |
| MP-028 | Contact Management Frontend | Phase 07 — Contact and Lead Management | Pending | MP-024, MP-027 (Postman-tested) | Pending | None | Pending | Pending |
| MP-029 | Lead Management Backend | Phase 07 — Contact and Lead Management | Pending | MP-009, MP-026, MP-027 | Pending | UD-07; requires independent Postman API test before MP-030 | Pending | Pending |
| MP-030 | Lead Management Frontend | Phase 07 — Contact and Lead Management | Pending | MP-028, MP-029 (Postman-tested) | Pending | None | Pending | Pending |
| MP-031 | Sales Workflow and Access Verification | Phase 07 — Contact and Lead Management | Pending | MP-027, MP-028, MP-029, MP-030 | Pending | None | Pending | Pending |

### Phase 08 — ERP Demonstration Website and Activity Tracking

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-032 | ERP Demonstration Website | Phase 08 — ERP Demonstration Website and Activity Tracking | Pending | MP-012, MP-015 | Pending | None | Pending | Pending |
| MP-033 | Visitor and Session Identification | Phase 08 — ERP Demonstration Website and Activity Tracking | Pending | MP-009, MP-032 | Pending | UD-05 | Pending | Pending |
| MP-034 | Activity Tracking Backend | Phase 08 — ERP Demonstration Website and Activity Tracking | Pending | MP-009, MP-026, MP-033 | Pending | UD-05, UD-06; requires independent Postman API test before MP-035; **records activities only** (auto-scoring awaits MP-037 integration) | Pending | Pending |
| MP-035 | Website Tracking Integration | Phase 08 — ERP Demonstration Website and Activity Tracking | Pending | MP-032, MP-034 (Postman-tested) | Pending | None | Pending | Pending |
| MP-036 | Activity Timeline and Verification | Phase 08 — ERP Demonstration Website and Activity Tracking | Pending | MP-025, MP-034, MP-035 | Pending | Verifies activity ingestion & timeline only (intent scoring integration verified in MP-039) | Pending | Pending |

### Phase 09 — Intent Scoring Engine

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-037 | Intent Scoring Service | Phase 09 — Intent Scoring Engine | Pending | MP-009, MP-034, MP-036 | Pending | UD-06; integrates scoring engine with MP-034 ingestion (`REQ-M5-003` implemented only after MP-034+MP-037 integration) | Pending | Pending |
| MP-038 | Intent Intelligence Frontend | Phase 09 — Intent Scoring Engine | Pending | MP-024, MP-025, MP-037 | Pending | None | Pending | Pending |
| MP-039 | Scoring and Deduplication Verification | Phase 09 — Intent Scoring Engine | Pending | MP-037, MP-038 | Pending | Verifies MP-034+MP-037 auto-scoring integration and deduplication | Pending | Pending |

### Phase 10 — Campaign Management

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-040 | Campaign Management Backend | Phase 10 — Campaign Management | Pending | MP-009, MP-026, MP-039 | Pending | UD-08; requires independent Postman API test before MP-041 | Pending | Pending |
| MP-041 | Campaign Management Frontend | Phase 10 — Campaign Management | Pending | MP-016, MP-040 (Postman-tested) | Pending | None | Pending | Pending |
| MP-042 | Campaign Performance Analytics | Phase 10 — Campaign Management | Pending | MP-031, MP-036, MP-040, MP-041 | Pending | UD-08 | Pending | Pending |
| MP-043 | Campaign Module Verification | Phase 10 — Campaign Management | Pending | MP-040, MP-041, MP-042 | Pending | None | Pending | Pending |

### Phase 11 — Dashboard and Analytics

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-044 | Dashboard KPI Backend | Phase 11 — Dashboard and Analytics | Pending | MP-009, MP-031, MP-039, MP-043 | Pending | UD-10; requires independent Postman API test before MP-046 | Pending | Pending |
| MP-045 | Analytics Aggregation Services | Phase 11 — Dashboard and Analytics | Pending | MP-009, MP-044 | Pending | UD-10; requires independent Postman API test before MP-046 | Pending | Pending |
| MP-046 | Dashboard Frontend | Phase 11 — Dashboard and Analytics | Pending | MP-011, MP-044 (Postman-tested), MP-045 (Postman-tested) | Pending | None | Pending | Pending |
| MP-047 | Role-Specific Analytics | Phase 11 — Dashboard and Analytics | Pending | MP-018, MP-045, MP-046 | Pending | UD-02 | Pending | Pending |
| MP-048 | Analytics Verification | Phase 11 — Dashboard and Analytics | Pending | MP-044, MP-045, MP-046, MP-047 | Pending | None | Pending | Pending |

### Phase 12 — Tasks and Real-Time Notifications

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-049 | Task Management Backend | Phase 12 — Tasks and Real-Time Notifications | Pending | MP-009, MP-031 | Pending | UD-09; requires independent Postman API test before MP-050 | Pending | Pending |
| MP-050 | Task Management Frontend | Phase 12 — Tasks and Real-Time Notifications | Pending | MP-016, MP-049 (Postman-tested) | Pending | None | Pending | Pending |
| MP-051 | Notification Service | Phase 12 — Tasks and Real-Time Notifications | Pending | MP-037, MP-043, MP-049 | Pending | UD-09; requires independent Postman API test on notification REST endpoints before MP-052 | Pending | Pending |
| MP-052 | Socket.IO Integration | Phase 12 — Tasks and Real-Time Notifications | Pending | MP-018, MP-051 (Postman-tested) | Pending | None | Pending | Pending |
| MP-053 | Tasks and Notifications Verification | Phase 12 — Tasks and Real-Time Notifications | Pending | MP-049, MP-050, MP-051, MP-052 | Pending | None | Pending | Pending |

### Phase 13 — Integration, Security and Quality Assurance

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-054 | Complete End-to-End Integration | Phase 13 — Integration, Security and Quality Assurance | Pending | MP-022, MP-026, MP-031, MP-036, MP-039, MP-043, MP-048, MP-053 | Pending | None | Pending | Pending |
| MP-055 | Security Audit | Phase 13 — Integration, Security and Quality Assurance | Pending | MP-054 | Pending | SEC-01 ongoing vigilance | Pending | Pending |
| MP-056 | Database and API Performance Audit | Phase 13 — Integration, Security and Quality Assurance | Pending | MP-054 | Pending | None | Pending | Pending |
| MP-057 | Frontend Quality and Responsive Audit | Phase 13 — Integration, Security and Quality Assurance | Pending | MP-054 | Pending | None | Pending | Pending |
| MP-058 | Comprehensive Testing and Postman Collection | Phase 13 — Integration, Security and Quality Assurance | Pending | MP-054, MP-055 | Pending | Consolidates per-module Postman suites into master collection & runs comprehensive regression testing | Pending | Pending |
| MP-059 | Mandatory Requirement Gap Audit | Phase 13 — Integration, Security and Quality Assurance | Pending | MP-054, MP-055, MP-056, MP-057, MP-058 | Pending | None | Pending | Pending |

### Phase 14 — Deployment and Production Verification

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-060 | Deployment Preparation | Phase 14 — Deployment and Production Verification | Pending | MP-059 | Pending | UD-11 | Pending | Pending |
| MP-061 | Application Deployment | Phase 14 — Deployment and Production Verification | Pending | MP-060 | Pending | None | Pending | Pending |
| MP-062 | Production Verification | Phase 14 — Deployment and Production Verification | Pending | MP-061 | Pending | None | Pending | Pending |

### Phase 15 — Final Documentation and Submission

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-063 | Final Technical Documentation | Phase 15 — Final Documentation and Submission | Pending | MP-062 | Pending | HYG-05 (README expansion) | Pending | Pending |
| MP-064 | Presentation and Demonstration | Phase 15 — Final Documentation and Submission | Pending | MP-062, MP-063 | Pending | None | Pending | Pending |
| MP-065 | Final Submission Audit | Phase 15 — Final Documentation and Submission | Pending | MP-063, MP-064 | Pending | None | Pending | Pending |

---

## 5. Optional Feature Backlog (Deferred)

All optional AI features (`MP-AI-001` through `MP-AI-005`) remain **Optional** and **Deferred** (`Pending`) until all mandatory modules are complete and verified, `MP-065` (`Final Submission Audit`) is **Approved** (`DEC-008` / `UD-13`), and explicit developer authorization is granted; they are never classified as official mandatory project features and do **not** count toward mandatory completion. If any optional AI functionality is implemented, `MP-AI-006` (`REQ-AI-006` — `Conditional (Internal Engineering)`) becomes **mandatory** for that implemented functionality.

| Task ID | Task Name | Category | Status | Prerequisites / Dependencies | Audit Reference | Notes |
|---|---|---|---|---|---|---|
| MP-AI-001 | AI-Generated Company Summaries | Optional AI Extension | Pending (Deferred) | All mandatory modules complete & verified + MP-065 Approved (`DEC-008` / `UD-13`) + explicit developer authorization | Pending | PDF §12.1 |
| MP-AI-002 | AI Sales Assistant | Optional AI Extension | Pending (Deferred) | All mandatory modules complete & verified + MP-065 Approved (`DEC-008` / `UD-13`) + explicit developer authorization | Pending | PDF §12.2 |
| MP-AI-003 | Natural Language Search | Optional AI Extension | Pending (Deferred) | All mandatory modules complete & verified + MP-065 Approved (`DEC-008` / `UD-13`) + explicit developer authorization | Pending | PDF §12.3 |
| MP-AI-004 | Advanced Intent Scoring | Optional AI Extension | Pending (Deferred) | All mandatory modules complete & verified + MP-065 Approved (`DEC-008` / `UD-13`) + explicit developer authorization | Pending | PDF §12.4 |
| MP-AI-005 | AI Campaign Generator | Optional AI Extension | Pending (Deferred) | All mandatory modules complete & verified + MP-065 Approved (`DEC-008` / `UD-13`) + explicit developer authorization | Pending | PDF §12.5 |
| MP-AI-006 | AI Integration Testing and Security | Conditional AI Security & Testing Gate (Internal Engineering) | Pending (Deferred; Conditional Mandatory if AI Implemented) | Any implemented `MP-AI-001`..`005` + MP-065 Approved (`DEC-008` / `UD-13`) + explicit developer authorization | Pending | Mandatory for any implemented optional AI functionality (`REQ-AI-006`): security, privacy, validation, error handling, DB grounding, output labeling, and integration testing |
