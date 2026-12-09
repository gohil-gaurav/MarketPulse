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
> - **Database Design Gate (`MP-007`)**: Complete internal MongoDB/Mongoose schema and ER diagram preparation, independent ChatGPT review, explicit developer approval, and repository documentation before `MP-013`/`MP-014` and complete backend development (`REQ-DB-012`). External/course-portal submission requirements remain externally unconfirmed (`UD-14`), with the submission mechanism and timing unresolved; distinguish internal approval from external submission, never claim external submission occurred or is unnecessary, and do not introduce an unconditional external confirmation blocker unless an external submission requirement is established (follow up during Phase 02 review and record separate evidence if confirmed).
> - **Independent API Testing Gate**: Every backend module API task (`MP-017`, `MP-020`, `MP-021`, `MP-023`, `MP-027`, `MP-029`, `MP-034`, `MP-040`, `MP-044`, `MP-045`, `MP-049`, `MP-051`) must complete independent Postman API verification before its corresponding frontend integration task consumes those endpoints. `MP-058` consolidates module Postman suites and runs comprehensive regression testing.
> - **Activity-to-Intent Integration Gate (`MP-034` → `MP-037` → `MP-039`)**: `MP-034` implements activity persistence/validation only; automatic intent scoring (`REQ-M5-003`) must not be marked implemented until `MP-037` integrates the scoring service with `MP-034` ingestion and `MP-039` verifies it.
> - **Phase 02 Batch Workflow & Phase-Level Git Checkpointing (`DEC-013`)**: Combine 2–3 related tasks per batch during Phase 02 using one fresh agent chat and one independent review per batch, executing dependent tasks in logical order while preserving individual task IDs, acceptance criteria, requirement mappings, and separate audit entries. Do not stage, commit, or push after individual tasks or batches; perform one Git checkpoint after each completed phase receives independent review, developer approval, and explicit Git authorization, and accept expected uncommitted changes from earlier approved tasks within the same phase.
> - Optional AI tasks (`MP-AI-001` through `MP-AI-005`) are tracked separately, remain optional (never official mandatory project features), and do **not** count toward mandatory roadmap completion. If any optional AI functionality is implemented after `MP-065` approval and explicit developer authorization (`DEC-008`), `MP-AI-006` (`REQ-AI-006` — security, privacy, validation, error handling, DB grounding, output labeling, and integration testing) becomes **mandatory** for that implemented functionality.

---

## 2. Roadmap Summary

| Metric | Value |
|---|---:|
| Phase 01 — Project Foundation & Documentation | Completed |
| Phase 02 — System Design & Architecture | Completed and Approved (`Phase 02-G01`) |
| Phase 03 — UI/UX Planning | Completed and Approved (`DEC-037`, `DEC-038`; `VER-04` deferred) |
| Phase 04 — Application Initialization | Completed and Approved (`DEC-039` @ `c58dbbc14b35461b3f39fc6c2ed447a8fd83c2b4`; `VER-04` open) |
| Phase 05 — Authentication and User Management | Completed and Approved (`DEC-040` @ `0f599694c2d960b51a17b147a8fd83c2b4`; `VER-04` open) |
| Phase 06 — Company and Account Management | Completed and Approved (`Batch 06-A`: `MP-023`–`MP-026` + `MP-023-F01` @ `3ddd7ff797c802fd2733d07137768fe50fd529ce`) |
| Phase 07 — Contact and Lead Management | Completed and Approved (`Batch 07-A`: `MP-027`–`MP-031` @ `565f46af568728518a102d7c8eba763f425bfadf`) |
| Phase 08 — ERP Demonstration Website and Activity Tracking | Completed and Approved (`Batch 08-A`: `MP-032`–`MP-036` + `MP-036-F01` @ `5b683770210766772b12218fc5ab8d5b112e04ae`) |
| Phase 09 — Intent Scoring Engine | Completed and Approved (`Batch 09-A`: `MP-037`–`MP-039` + `MP-039-F02` local `rs0` verification) |
| Phase 10 — Campaign Management | Completed and Approved (`Batch 10-A`: `MP-040`–`MP-043` @ `699ed436f0939962bf97e6b7886afe89cae60005` on local `rs0`) |
| Phase 11 — Dashboard and Analytics | Completed and Approved (`Batch 11-A`: `MP-044`–`MP-048` @ `2074d8b45481698bbb6e73eb506fe1bb37039580` on local `rs0`) |
| Phase 12 — Tasks and Real-Time Notifications | Completed and Approved (`Batch 12-A`: `MP-049`–`MP-053` + corrective verification on local `rs0` @ `9254315c90d9dc45d0675f2473942439aa919ef1`) |
| Phase 13 — Integration, Security and Quality Assurance | Completed and Approved (`Batch 13-A`: `MP-054`–`MP-059` + `MP-059-F01`–`F04` on local `rs0`) |
| Total Mandatory Tasks | 65 |
| Approved | 59 |
| Verified | 0 |
| Review Pending | 0 |
| In Progress | 0 |
| Correction Required | 0 |
| Blocked | 0 |
| Pending (Remaining Mandatory) | 6 |
| Mandatory Task Completion | 90.77% (59/65) |
| Next Planned Batch | Phase 14 (`MP-060`–`MP-062`) — Paused (awaiting explicit Phase 14 authorization) |
| Optional AI Backlog Tasks (Deferred) | 6 |

### Mandatory Implementation Safeguards (`SAFE-01`–`SAFE-07` — Open for Implementation & Verification)

> [!IMPORTANT]
> Registered in `Phase 02-G01` (`DEC-032`). All seven safeguards remain **open for implementation and verification** and must **not** be marked implemented or tested until their assigned implementation and verification tasks pass with actual evidence.

| Safeguard ID | Requirement | Verification Tasks | Current Status |
|---|---|---|---|
| `SAFE-01` | Atomic visitor-to-company binding prevents simultaneous conflicting associations. | `MP-033`, `MP-034` | Verified & Approved (`MP-036-F01`: shared `visitor_binding` partial unique index in `Activities` + concurrent 0-activity & ingest-vs-link tests) |
| `SAFE-02` | Immutable event fingerprint preserves valid retries after anonymous activity linking. | `MP-034`, `MP-039` | Verified & Approved (`MP-036-F01` + `MP-039-F02` local `rs0` scoring TX verification) |
| `SAFE-03` | Failed transaction handlers cannot overwrite activities completed by another worker. | `MP-037`, `MP-039` | Verified & Approved (`MP-037` guarded conditional update + `MP-039-F02` local `rs0` concurrency/rollback TX verification) |
| `SAFE-04` | Expired or revoked socket sessions cannot receive notifications through shared user rooms. | `MP-052`, `MP-053` | Verified & Approved (`MP-052`/`MP-053` handshake + pre-emit session validation + immediate eviction + `socket.io-client` verification) |
| `SAFE-05` | Explicit `recordType: 'user'` filtering excludes settings documents; generic Mongoose middleware alone is insufficient. | `MP-014`, `MP-017`, `MP-020` | Verified & Approved (`DEC-040` — `MP-014`, `MP-017`, `MP-020`, `MP-022`; future module regression obligation retained for `MP-055`) |
| `SAFE-06` | Reminder catch-up handles due dates passed during backend inactivity or explicitly defines missed-reminder behavior. | `MP-051`, `MP-053` | Verified & Approved (`MP-051`/`MP-053` `reminder.job.js` cursor-bounded anti-starvation startup catch-up + `dedupeKey` + Render spin-down caveat `VER-03`) |
| `SAFE-07` | Preserve `Decimal128` monetary precision through aggregation and API serialization. | `MP-029`, `MP-045` | Verified & Approved (`MP-029`/`MP-031` Lead serialization & `MP-045`/`MP-048` Analytics aggregation + exact string-based `formatINR`) |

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
| MP-004 | High-Level System Design | Phase 02 — System Design and Architecture | Approved | MP-003 | [AUDIT.md#mp-004](AUDIT.md#7b-mp-004-audit-entry), [MP-004-F01](AUDIT.md#mp-004-f01--high-level-system-design-corrections) | `DEC-012` approved; `MP004-R01`–`MP004-R06` closed; unverified package versions (`VER-01`), Atlas runtime (`VER-02`), and live hosting feasibility (`VER-03`) remain tracked for `MP-013`–`MP-015` & `MP-060`–`MP-062` | Passed (ChatGPT reviewed MP-004 and MP-004-F01) | Approved (MP-004, MP-004-F01, and closure of MP004-R01–MP004-R06) |
| MP-005 | Low-Level System Design | Phase 02 — System Design and Architecture | Approved | MP-004 | [AUDIT.md#mp-005](AUDIT.md#mp-005--low-level-system-design) | `MP005-R01` resolved in Batch 02-B; `VER-01` pending `MP-013`/`015` | Passed (ChatGPT Batch 02-A review) | Approved (Batch 02-B prompt §1; `MP005-R01` resolved) |
| MP-006 | Role and Permission Matrix | Phase 02 — System Design and Architecture | Approved | MP-003 | [AUDIT.md#mp-006](AUDIT.md#mp-006--role-and-permission-matrix) | `MP006-R01`–`R03` and `UNC-RBAC-01`–`06` resolved in Batch 02-B (`DEC-030`) | Passed (ChatGPT Batch 02-A review) | Approved (Batch 02-B prompt §1; `MP006-R01`–`03` resolved) |
| MP-007 | Database Design and ER Diagram | Phase 02 — System Design and Architecture | Approved | MP-003, MP-006 | [AUDIT.md#mp-007](AUDIT.md#mp-007--database-design-and-er-diagram), [MP-007-F01](AUDIT.md#mp-007-f01--database-design-corrections), [Phase 02-G01](AUDIT.md#phase-02-g01--final-approval-recording-and-git-checkpoint) | `MP007-R01` & `MP007-R02` closed (`DEC-034`); 9-collection `Users` singleton `system_settings` approved (`DEC-034`); `UD-14` externally unconfirmed (`DEC-031`, `DEC-036` — internal approval does not establish external submission); `VER-02` TX gate & `SAFE-05` pending `MP-014` | Passed (ChatGPT Phase 02 design review) | Approved (Phase 02-G01; DEC-032, DEC-034, DEC-036) |
| MP-008 | REST API Design | Phase 02 — System Design and Architecture | Approved | MP-005, MP-006, MP-007 | [AUDIT.md#mp-008](AUDIT.md#mp-008--rest-api-design), [MP-008-F01](AUDIT.md#mp-008-f01--rest-api-design-corrections), [Phase 02-G01](AUDIT.md#phase-02-g01--final-approval-recording-and-git-checkpoint) | `MP008-R01`, `MP007-R01`, and `MP009-R02` closed (`DEC-032`); `SAFE-01`, `SAFE-02`, `SAFE-04`, `SAFE-07` open for implementation/verification | Passed (ChatGPT Phase 02 design review) | Approved (Phase 02-G01; DEC-032, DEC-033) |
| MP-009 | Business Logic Design | Phase 02 — System Design and Architecture | Approved | MP-006, MP-007, MP-008 | [AUDIT.md#mp-009](AUDIT.md#mp-009--business-logic-design), [MP-009-F01](AUDIT.md#mp-009-f01--business-logic-design-corrections), [Phase 02-G01](AUDIT.md#phase-02-g01--final-approval-recording-and-git-checkpoint) | `MP009-R01`–`R03` closed (`DEC-033`, `DEC-035`, `DEC-036`); `VER-02` (`MP-014`) & `VER-03` (`MP-062`) pending; `SAFE-01`–`SAFE-07` open for implementation/verification | Passed (ChatGPT Phase 02 design review) | Approved (Phase 02-G01; DEC-032, DEC-033, DEC-035, DEC-036) |

### Phase 03 — UI/UX Planning

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-010 | Design System | Phase 03 — UI/UX Planning | Approved | MP-003 | [AUDIT.md#mp-010](AUDIT.md#mp-010--design-system) | `DEC-037` approved (`#525252`/`#A3A3A3`, `#666666`, Inter, Light/Dark, customized `shadcn/ui`); `VER-04` browser inspection deferred & open | Visual inspection deferred per developer approval | Approved (`DEC-037`) |
| MP-011 | Dashboard and Application Wireframes | Phase 03 — UI/UX Planning | Approved | MP-006, MP-008, MP-010 | [AUDIT.md#mp-011](AUDIT.md#mp-011--dashboard-and-application-wireframes) | `VER-04` browser visual inspection deferred & open | Visual inspection deferred per developer approval | Approved (`DEC-037`) |
| MP-012 | ERP Demonstration Website Design | Phase 03 — UI/UX Planning | Approved | MP-009, MP-010 | [AUDIT.md#mp-012](AUDIT.md#mp-012--erp-demonstration-website-design) | `DEC-038` approved (`Cormorant Garamond` proposed, CSS-first/selective adoption); `VER-04` deferred & open | Visual inspection deferred per developer approval | Approved (`DEC-038`) |

### Phase 04 — Application Initialization

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-013 | Backend Initialization | Phase 04 — Application Initialization | Approved | MP-004, MP-005, MP-007 (Approved; + external evidence if UD-14 established), MP-008 | [AUDIT.md#mp-013](AUDIT.md#mp-013--backend-initialization) | `VER-01` verified on Node `v24.12.0` / npm `11.2.0`; `UD-14` externally unconfirmed | Passed (ChatGPT Batch 04-A review) | Approved (`DEC-039`) |
| MP-014 | MongoDB Integration | Phase 04 — Application Initialization | Approved | MP-007 (Approved; + external evidence if UD-14 established), MP-013 | [AUDIT.md#mp-014](AUDIT.md#mp-014--mongodb-integration) | `VER-02` live Atlas TX commit/rollback verified in `marketpulse_test`; **`SAFE-05`** model guards tested (service enforcement continues in `MP-017`/`MP-020`); `UD-14` externally unconfirmed | Passed (ChatGPT Batch 04-A review) | Approved (`DEC-039`) |
| MP-015 | Frontend Initialization | Phase 04 — Application Initialization | Approved | MP-004, MP-010 | [AUDIT.md#mp-015](AUDIT.md#mp-015--frontend-initialization) | `VER-01` verified for `frontend/` and `demo-website/` | Passed (ChatGPT Batch 04-A review) | Approved (`DEC-039`) |
| MP-016 | Application Layout and Shared Utilities | Phase 04 — Application Initialization | Approved | MP-011, MP-015 | [AUDIT.md#mp-016](AUDIT.md#mp-016--application-layout-and-shared-utilities) | `VER-04` browser visual inspection acknowledged open | Passed (ChatGPT Batch 04-A review) | Approved (`DEC-039`) |

### Phase 05 — Authentication and User Management

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-017 | Authentication Backend | Phase 05 — Authentication and User Management | Approved | MP-006, MP-008, MP-014 | [AUDIT.md#mp-017](AUDIT.md#mp-017--authentication-backend) | `SAFE-05` explicit `recordType: 'user'` implemented & verified; Postman 20/20 & Vitest passed | Passed (Independent Review of Batch 05-A) | Approved (`DEC-040`) |
| MP-018 | Authorization Middleware | Phase 05 — Authentication and User Management | Approved | MP-006, MP-017 | [AUDIT.md#mp-018](AUDIT.md#mp-018--authorization-middleware) | `auth.middleware`, `rbac.middleware`, `validate.middleware`, `scope.service` verified; `AUTH-01` tracked | Passed (Independent Review of Batch 05-A) | Approved (`DEC-040`) |
| MP-019 | Authentication Frontend | Phase 05 — Authentication and User Management | Approved | MP-016, MP-017 (Postman-tested) | [AUDIT.md#mp-019](AUDIT.md#mp-019--authentication-frontend) | `frontend/` lint & Vite build passed; `VER-04` live browser click-through & `PERF-01` remain open | Passed (Independent Review of Batch 05-A) | Approved (`DEC-040`) |
| MP-020 | Admin User Management | Phase 05 — Authentication and User Management | Approved | MP-018, MP-019 | [AUDIT.md#mp-020](AUDIT.md#mp-020--admin-user-management) | `SAFE-05`, TX + `adminGuardVersion` last-Admin guard & settings verified via API; `AUTH-01`, `AUTH-03`, `VER-04` tracked | Passed (Independent Review of Batch 05-A) | Approved (`DEC-040`) |
| MP-021 | User Profile and Password Management | Phase 05 — Authentication and User Management | Approved | MP-018, MP-019 | [AUDIT.md#mp-021](AUDIT.md#mp-021--user-profile-and-password-management) | Profile `name`/`phone` & password-change all-session revocation verified via API; `AUTH-02`, `VER-04` tracked | Passed (Independent Review of Batch 05-A) | Approved (`DEC-040`) |
| MP-022 | Authentication and RBAC Verification | Phase 05 — Authentication and User Management | Approved | MP-017, MP-018, MP-019, MP-020, MP-021 | [AUDIT.md#mp-022](AUDIT.md#mp-022--authentication-and-rbac-verification), [MP-022-G01](AUDIT.md#mp-022-g01--phase-05-approval-and-authorized-git-checkpoint) | `23/23` Vitest + `20/20` Postman + lint/builds passed; `AUTH-01`–`03`, `PERF-01`, `VER-04` tracked | Passed (Independent Review of Batch 05-A) | Approved (`DEC-040`) |

### Phase 06 — Company and Account Management

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-023 | Company Management Backend | Phase 06 — Company and Account Management | Approved | MP-007, MP-008, MP-018, MP-022 | [AUDIT.md#mp-023](AUDIT.md#mp-023--company-management-backend), [MP-023-F01](AUDIT.md#mp-023-f01--development-demo-accounts-and-quick-login) | `AUTH-01` TX assignment guard; Postman `16/16` & Vitest passed; `MP-023-F01` dev demo seeder & quick-login approved | Passed | Approved |
| MP-024 | Companies Frontend | Phase 06 — Company and Account Management | Approved | MP-016, MP-023 (Postman-tested) | [AUDIT.md#mp-024](AUDIT.md#mp-024--companies-frontend) | `frontend` lint & Vite build passed; `VER-04` browser check open | Passed | Approved |
| MP-025 | Company Details and Account Assignment | Phase 06 — Company and Account Management | Approved | MP-023, MP-024 | [AUDIT.md#mp-025](AUDIT.md#mp-025--company-details-and-account-assignment) | Deferred Phase 07/08 tabs labeled cleanly; `VER-04` browser check open | Passed | Approved |
| MP-026 | Company Module Verification | Phase 06 — Company and Account Management | Approved | MP-023, MP-024, MP-025 | [AUDIT.md#mp-026](AUDIT.md#mp-026--company-module-verification), [MP-026-G01](AUDIT.md#mp-026-g01--phase-06-approval-and-authorized-git-checkpoint) | `12/12` Company Vitest + `16/16` Postman + lint/builds passed; developer manually verified runtime; `VER-04` open | Passed | Approved |

### Phase 07 — Contact and Lead Management

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-027 | Contact Management Backend | Phase 07 — Contact and Lead Management | Approved | MP-023, MP-026 | [AUDIT.md#mp-027](AUDIT.md#mp-027--contact-management-backend) | Contacts CRUD, search/filter/pagination, unique `(companyId, email)`, TX `REL-01` referenced-contact deletion/move guard, 4-role RBAC + Marketing PII denial verified (`MP-031`) | Passed | Approved |
| MP-028 | Contact Management Frontend | Phase 07 — Contact and Lead Management | Approved | MP-024, MP-027 (Postman-tested) | [AUDIT.md#mp-028](AUDIT.md#mp-028--contact-management-frontend) | `ContactsPage`, `ContactFormModal`, `CompanyDetailsPage` Contacts tab; `frontend` lint & Vite build passed; `VER-04` open | Passed | Approved |
| MP-029 | Lead Management Backend | Phase 07 — Contact and Lead Management | Approved | MP-009, MP-026, MP-027 | [AUDIT.md#mp-029](AUDIT.md#mp-029--lead-management-backend) | Leads CRUD, 7-stage transition graph, `Lost` reopen, `REL-01`/`REL-02` TX & concurrency guards, `API-01` limit max 50, `AUTH-01` TX assign, `AUTH-03` notes guard, `SAFE-07` string decimal precision (`MP-031`) | Passed | Approved |
| MP-030 | Lead Management Frontend | Phase 07 — Contact and Lead Management | Approved | MP-028, MP-029 (Postman-tested) | [AUDIT.md#mp-030](AUDIT.md#mp-030--lead-management-frontend) | `LeadsPage` (Kanban `limit=50` + `UI-01` Load-More + Table), `LeadFormModal`, `LeadDetailsModal`, `CompanyDetailsPage` Leads tab; `frontend` lint & Vite build passed; `VER-04` open | Passed | Approved |
| MP-031 | Sales Workflow and Access Verification | Phase 07 — Contact and Lead Management | Approved | MP-027, MP-028, MP-029, MP-030 | [AUDIT.md#mp-031](AUDIT.md#mp-031--sales-workflow-and-access-verification), [MP-031-G01](AUDIT.md#mp-031-g01--phase-07-approval-and-authorized-git-checkpoint) | `contactAndLeadValidator` (`4/4`) + `contactsAndLeads` (`5/5` incl. `REL-01`/`REL-02`) + `13/13` Postman + lint/builds passed; `VER-04` open | Passed | Approved |

### Phase 08 — ERP Demonstration Website and Activity Tracking

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-032 | ERP Demonstration Website | Phase 08 — ERP Demonstration Website and Activity Tracking | Approved | MP-012, MP-015 | [AUDIT.md#mp-032](AUDIT.md#mp-032--erp-demonstration-website) | 5 responsive JewelERP pages + `jewellery-erp-brochure.pdf`; `demo-website` lint (`0` warnings after `ACT-04`) & Vite build passed; `VER-04` browser check open | Passed | Approved |
| MP-033 | Visitor and Session Identification | Phase 08 — ERP Demonstration Website and Activity Tracking | Approved | MP-009, MP-032 | [AUDIT.md#mp-033](AUDIT.md#mp-033--visitor-and-session-identification), [MP-036-F01](AUDIT.md#mp-036-f01--phase-08-corrective-verification) | HMAC `visitorToken`, `demo-session`, `demo-companies`, `link-visitor`, `SAFE-01` (`ACT-01` `visitor_binding` partial unique index) verified | Passed | Approved |
| MP-034 | Activity Tracking Backend | Phase 08 — ERP Demonstration Website and Activity Tracking | Approved | MP-009, MP-026, MP-033 | [AUDIT.md#mp-034](AUDIT.md#mp-034--activity-tracking-backend), [MP-036-F01](AUDIT.md#mp-036-f01--phase-08-corrective-verification) | All 6 events, `ACT-02` 30-min `Repeated Visit` server enforcement, `ACT-03`/`SAFE-02` attribution fingerprint, `GET /api/activities` RBAC verified; auto-scoring in `MP-037` | Passed | Approved |
| MP-035 | Website Tracking Integration | Phase 08 — ERP Demonstration Website and Activity Tracking | Approved | MP-032, MP-034 (Postman-tested) | [AUDIT.md#mp-035](AUDIT.md#mp-035--website-tracking-integration) | StrictMode/double-submit guards, 30-min `Repeated Visit`, enquiry form + `POST /api/leads/from-enquiry/:activityId`, `ACT-04` Fast Refresh clean | Passed | Approved |
| MP-036 | Activity Timeline and Verification | Phase 08 — ERP Demonstration Website and Activity Tracking | Approved | MP-025, MP-034, MP-035 | [AUDIT.md#mp-036](AUDIT.md#mp-036--activity-timeline-and-verification), [MP-036-G01](AUDIT.md#mp-036-g01--phase-08-approval-and-authorized-git-checkpoint) | `CompanyActivityTimeline`, `ConvertEnquiryModal`, `activities.test.js` (`4/4`), `activityValidatorAndToken.test.js` (`3/3`), `8/8` Postman, lint/builds passed; `VER-04` open | Passed | Approved |

### Phase 09 — Intent Scoring Engine

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-037 | Intent Scoring Service | Phase 09 — Intent Scoring Engine | Approved | MP-009, MP-034, MP-036 | [AUDIT.md#mp-037](AUDIT.md#mp-037--intent-scoring-service), [MP-039-F02](AUDIT.md#mp-039-f02--stable-local-mongodb-development-environment) | `intent.service.js`, TX scoring + `SAFE-03` guard, `intentRecovery.job.js` (startup + 5-min interval), `HIGH_INTENT_COMPANY` notification persistence, `202` recovery semantics, `NODE_ENV=test` hook guard | Passed | Approved (`MP-039-F02` / `MP-039-G01`) |
| MP-038 | Intent Intelligence Frontend | Phase 09 — Intent Scoring Engine | Approved | MP-024, MP-025, MP-037 | [AUDIT.md#mp-038](AUDIT.md#mp-038--intent-intelligence-frontend), [MP-039-F02](AUDIT.md#mp-039-f02--stable-local-mongodb-development-environment) | `CompaniesPage` progress bar + `Prioritize High Intent`, `CompanyDetailsPage` DB-derived breakdown + queue summary, `CompanyActivityTimeline` `scoredPoints` & status badges; `frontend` lint/build passed; `VER-04` open | Passed | Approved (`MP-039-F02` / `MP-039-G01`) |
| MP-039 | Scoring and Deduplication Verification | Phase 09 — Intent Scoring Engine | Approved | MP-037, MP-038 | [AUDIT.md#mp-039](AUDIT.md#mp-039--scoring-and-deduplication-verification), [MP-039-F02](AUDIT.md#mp-039-f02--stable-local-mongodb-development-environment) | `13/13` Vitest (`57/57` tests incl. `intentScoring` unit `3/3` & integration `3/3`), `8/8` Phase 09 API requests, `frontend` & `demo-website` lint/builds verified on local `rs0`; Atlas production verification open in `MP-060`–`MP-062` | Passed | Approved (`MP-039-F02` / `MP-039-G01`) |

### Phase 10 — Campaign Management

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-040 | Campaign Management Backend | Phase 10 — Campaign Management | Approved | MP-009, MP-026, MP-039 | [AUDIT.md#mp-040](AUDIT.md#phase-10-batch-10-a--mp-040-mp-041-mp-042-mp-043-approved) | `campaign.validator.js`, `campaign.service.js`, `campaign.controller.js`, `campaign.routes.js`, TX snapshot creation, TX lifecycle/snapshot locking (`CAMP-03`), paginated target query (`CAMP-05`) | Passed | Approved |
| MP-041 | Campaign Management Frontend | Phase 10 — Campaign Management | Approved | MP-016, MP-040 (Postman-tested) | [AUDIT.md#mp-041](AUDIT.md#phase-10-batch-10-a--mp-040-mp-041-mp-042-mp-043-approved) | `campaignService.js`, `CampaignFormModal.jsx`, `CampaignsPage.jsx`, `CampaignDetailsPage.jsx`; `frontend` lint & build passed; `VER-04` open | Passed | Approved |
| MP-042 | Campaign Performance Analytics | Phase 10 — Campaign Management | Approved | MP-031, MP-036, MP-040, MP-041 | [AUDIT.md#mp-042](AUDIT.md#phase-10-batch-10-a--mp-040-mp-041-mp-042-mp-043-approved) | `DEC-033` metrics (`campaignConversionRate`, `accountConversionRate`, zero-denominator `0`), Recharts funnel chart, `CAMPAIGN_TARGET_REACHED` deduped notification (`CAMP-02`) | Passed | Approved |
| MP-043 | Campaign Module Verification | Phase 10 — Campaign Management | Approved | MP-040, MP-041, MP-042 | [AUDIT.md#mp-043](AUDIT.md#phase-10-batch-10-a--mp-040-mp-041-mp-042-mp-043-approved) | `campaignValidator.test.js` (`3/3`), `campaigns.test.js` (`3/3` incl. `CAMP-01`–`CAMP-05`), `15/15` Vitest (`63/63`), `6/6` Phase 10 API requests, `frontend` lint & build passed on local `rs0`; `ENV-01` documented | Passed | Approved |

### Phase 11 — Dashboard and Analytics

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-044 | Dashboard KPI Backend | Phase 11 — Dashboard and Analytics | Approved | MP-009, MP-031, MP-039, MP-043 | [AUDIT.md#mp-044](AUDIT.md#phase-11-batch-11-a--mp-044-mp-045-mp-046-mp-047-mp-048-approved) | `GET /api/analytics/dashboard`, 8 mandatory KPIs, `Decimal128` open pipeline (`SAFE-07`), zero-denominator `0`, `7/7` live API checks passed | Passed | Approved |
| MP-045 | Analytics Aggregation Services | Phase 11 — Dashboard and Analytics | Approved | MP-009, MP-044 | [AUDIT.md#mp-045](AUDIT.md#phase-11-batch-11-a--mp-044-mp-045-mp-046-mp-047-mp-048-approved) | 6 MongoDB aggregation datasets, IST calendar months, `DEC-033` campaign metrics, explicit `recordType` filters, `SAFE-07` verified | Passed | Approved |
| MP-046 | Dashboard Frontend | Phase 11 — Dashboard and Analytics | Approved | MP-011, MP-044 (Postman-tested), MP-045 (Postman-tested) | [AUDIT.md#mp-046](AUDIT.md#phase-11-batch-11-a--mp-044-mp-045-mp-046-mp-047-mp-048-approved) | `analyticsService.js`, `DashboardKpiGrid.jsx`, `DashboardCharts.jsx`, `DashboardPage.jsx`, `DASH-01`/`04`/`05` fixes; `frontend` lint/build passed; `VER-04` open | Passed | Approved |
| MP-047 | Role-Specific Analytics | Phase 11 — Dashboard and Analytics | Approved | MP-018, MP-045, MP-046 | [AUDIT.md#mp-047](AUDIT.md#phase-11-batch-11-a--mp-044-mp-045-mp-046-mp-047-mp-048-approved) | 4-role pre-aggregation scope, Marketing safe-aggregates (`null` for forbidden KPIs, `[]` for forbidden charts), zero cross-team leakage | Passed | Approved |
| MP-048 | Analytics Verification | Phase 11 — Dashboard and Analytics | Approved | MP-044, MP-045, MP-046, MP-047 | [AUDIT.md#mp-048](AUDIT.md#phase-11-batch-11-a--mp-044-mp-045-mp-046-mp-047-mp-048-approved) | `17/17` Vitest (`67/67` incl. `TEST-01` scoped cleanup), `7/7` live API checks, `frontend` & `demo-website` lint/builds passed on local `rs0`; `VER-04` & Atlas check open | Passed | Approved |

### Phase 12 — Tasks and Real-Time Notifications

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-049 | Task Management Backend | Phase 12 — Tasks and Real-Time Notifications | Approved | MP-009, MP-031 | [AUDIT.md#mp-049](AUDIT.md#phase-12-batch-12-a--mp-049-mp-050-mp-051-mp-052-mp-053-review-pending) | `task.validator.js`, `task.service.js`, `task.controller.js`, `task.routes.js`, computed `Overdue`, TX association/assignee write-locks (`TASK-01`), full-dataset `summary` | Passed | Approved |
| MP-050 | Task Management Frontend | Phase 12 — Tasks and Real-Time Notifications | Approved | MP-016, MP-049 (Postman-tested) | [AUDIT.md#mp-050](AUDIT.md#phase-12-batch-12-a--mp-049-mp-050-mp-051-mp-052-mp-053-review-pending) | `taskService.js`, `TaskFormModal.jsx`, `TasksPage.jsx`, CompanyDetails/LeadDetails quick task creation; `frontend` lint & build passed; `VER-04` open | Passed | Approved |
| MP-051 | Notification Service | Phase 12 — Tasks and Real-Time Notifications | Approved | MP-037, MP-043, MP-049 | [AUDIT.md#mp-051](AUDIT.md#phase-12-batch-12-a--mp-049-mp-050-mp-051-mp-052-mp-053-review-pending) | `notification.service.js`, all 5 mandatory triggers (`NOTIF-01`–`03`), `/api/notifications` REST endpoints, `reminder.job.js` (`15m` + cursor-bounded startup catch-up `SAFE-06`/`REM-01`) | Passed | Approved |
| MP-052 | Socket.IO Integration | Phase 12 — Tasks and Real-Time Notifications | Approved | MP-018, MP-051 (Postman-tested) | [AUDIT.md#mp-052](AUDIT.md#phase-12-batch-12-a--mp-049-mp-050-mp-051-mp-052-mp-053-review-pending) | `sockets/index.js`, `notification.emitter.js`, `SAFE-04` pre-delivery session verification & eviction, `SocketContext.jsx`, `NotificationsPage.jsx`, topbar bell (`UI-01` browser check in `MP-057`) | Passed | Approved |
| MP-053 | Tasks and Notifications Verification | Phase 12 — Tasks and Real-Time Notifications | Approved | MP-049, MP-050, MP-051, MP-052 | [AUDIT.md#mp-053](AUDIT.md#phase-12-batch-12-a--mp-049-mp-050-mp-051-mp-052-mp-053-review-pending) | `19/19` Vitest (`73/73` incl. `NOTIF-01`/`03`, `REM-01`, `TASK-01`, `SAFE-04`, `SAFE-06`), `8/8` Phase 12 live API checks, `frontend` & `demo-website` lint/builds passed on local `rs0`; `VER-04` & Atlas check open | Passed | Approved |

### Phase 13 — Integration, Security and Quality Assurance

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-054 | Complete End-to-End Integration | Phase 13 — Integration, Security and Quality Assurance | Approved | MP-022, MP-026, MP-031, MP-036, MP-039, MP-043, MP-048, MP-053 | [AUDIT.md#mp-054](AUDIT.md#phase-13-batch-13-a--mp-054-mp-055-mp-056-mp-057-mp-058-mp-059-review-pending) | `endToEndIntegration.test.js` (`2/2`) covering Auth, 17-step sales workflow, anon-first linking, idempotency, and negative flows on local `rs0` | Passed | Approved (`MP-059-G01`) |
| MP-055 | Security Audit | Phase 13 — Integration, Security and Quality Assurance | Approved | MP-054 | [AUDIT.md#mp-055](AUDIT.md#phase-13-batch-13-a--mp-054-mp-055-mp-056-mp-057-mp-058-mp-059-review-pending) | Fixed Socket.IO `corsOrigins` mismatch & added `trust proxy` in `app.js`; `backend --omit=dev` & `demo-website` `0` vulns; `frontend` `3` high transitive `ws` in `socket.io-client` | Passed | Approved (`MP-059-G01`) |
| MP-056 | Database and API Performance Audit | Phase 13 — Integration, Security and Quality Assurance | Approved | MP-054 | [AUDIT.md#mp-056](AUDIT.md#phase-13-batch-13-a--mp-054-mp-055-mp-056-mp-057-mp-058-mp-059-review-pending) | `explain('executionStats')` verified `IXSCAN` across all 9 collections; `SAFE-05`/`07`, pagination, cursor-bounded sweeps verified | Passed | Approved (`MP-059-G01`) |
| MP-057 | Frontend Quality and Responsive Audit | Phase 13 — Integration, Security and Quality Assurance | Approved | MP-054 | [AUDIT.md#mp-057](AUDIT.md#phase-13-batch-13-a--mp-054-mp-055-mp-056-mp-057-mp-058-mp-059-review-pending) | `PERF-01` lazy-loading cut initial `index.js` gzip by 50.3% (`348.91 -> 173.48 kB`); Chrome DevTools MCP blocked (`DevToolsActivePort` ENOENT) — `VER-04`/`UI-01` manual checklist retained | Passed | Approved (`MP-059-G01`) |
| MP-058 | Comprehensive Testing and Postman Collection | Phase 13 — Integration, Security and Quality Assurance | Approved | MP-054, MP-055 | [AUDIT.md#mp-058](AUDIT.md#phase-13-batch-13-a--mp-054-mp-055-mp-056-mp-057-mp-058-mp-059-review-pending) | `20/20` Vitest (`75/75`), `frontend` & `demo-website` lint/builds passed; `MarketPulse-Master.postman_collection.json` (`86` requests) consolidated | Passed | Approved (`MP-059-G01`) |
| MP-059 | Mandatory Requirement Gap Audit | Phase 13 — Integration, Security and Quality Assurance | Approved | MP-054, MP-055, MP-056, MP-057, MP-058 | [AUDIT.md#mp-059](AUDIT.md#phase-13-batch-13-a--mp-054-mp-055-mp-056-mp-057-mp-058-mp-059-review-pending) | 182 requirement IDs audited in `docs/requirements-traceability.md` & `docs/qa-phase13-report.md`; `VER-02`/`03`/`04` & `MP-060`–`065` preserved; Follow-ups `MP-059-F01`–`F04` completed & verified (`seedDemoData.js`, theme/charts/intent diversity, `UI-02`–`06` responsive Kanban + `/api/leads/kanban`, `DataTable`, Radix `Dialog`/`Select`, `CompanyDetailsPage`; `VER-04` browser runtime check open) | Passed | Approved (`MP-059-G01`) |

### Phase 14 — Deployment and Production Verification

| Task ID | Task Name | Phase | Status | Prerequisites / Dependencies | Audit Reference | Outstanding Issues | Independent Review | Developer Approval |
|---|---|---|---|---|---|---|---|---|
| MP-060 | Deployment Preparation | Phase 14 — Deployment and Production Verification | Pending | MP-059 | Pending | `UD-11` unverified live hosting feasibility (`VER-03`: Render spin-down/cold starts/WSS, Vercel SPA rewrites, Atlas M0 IP allowlist & limits); **Open Atlas Deployment Obligation (`MP-039-F02`)**: verify production Atlas connectivity & TX compatibility (preserving prior Atlas TLS `ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR` alert 80 evidence) | Pending | Pending |
| MP-061 | Application Deployment | Phase 14 — Deployment and Production Verification | Pending | MP-060 | Pending | Atlas production connectivity & TX compatibility gate (`MP-039-F02`) | Pending | Pending |
| MP-062 | Production Verification | Phase 14 — Deployment and Production Verification | Pending | MP-061 | Pending | Atlas production connectivity & TX compatibility verification (`MP-039-F02`) | Pending | Pending |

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
