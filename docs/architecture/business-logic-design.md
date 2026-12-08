# MarketPulse — Business Logic Design (`MP-009`)

**Document ID**: `MP-009-BL`  
**Task**: `MP-009 — Business Logic Design` (Phase 02 — Batch 02-B)  
**Primary Requirements Authority**: `PROJECT DOCUMENTATION.docx.pdf` (§6 M1–M8, §11, §14, §17, local-only per `DEC-003`)  
**Supporting Governance & Architecture**: `AGENT.md`, `PROJECT.md`, `docs/AUDIT.md`, `docs/architecture/high-level-design.md`, `docs/architecture/low-level-design.md`, `docs/architecture/role-permission-matrix.md`, `docs/architecture/database-design.md`, `docs/architecture/api-design.md`  
**Approved Decisions Applied**: `DEC-012`–`DEC-031` (`UD-01`–`UD-10`, `CL-01`–`CL-07`, `UNC-RBAC-01`–`06`), `MP005-R01`, `MP006-R01`–`R03`  
**Status**: Approved (`Phase 02-G01` Completed & Approved; Decisions `DEC-012`–`DEC-036`; Open Implementation Safeguards `SAFE-01`–`SAFE-07` Registered)

---

## A. Activity Tracking and Intent Scoring (`M4`, `M5`, `UD-05`, `UD-06`, `MP005-R01`)

### A.1 Official Scoring Rules & Classification (`REQ-M5-001`, `REQ-M5-002`)

| Event Type | Official Points | Intent Classification Band | Score Range |
|---|---:|---|---|
| `Homepage Visit` | `+5` | `Low Intent` | `0–39` |
| `Product Page Visit` | `+10` | `Medium Intent` | `40–69` |
| `Pricing Page Visit` | `+20` | `High Intent` | `70–100` |
| `Brochure Download` | `+15` | **Maximum Score Cap** | `100` |
| `Contact Form Submission` | `+30` | **Baseline Rule Immutability (`CL-01`)** | Admin settings cannot alter point weights |
| `Repeated Visit` | `+10` | **Authority** | Backend `intent.service.js` only (`REQ-M5-006`) |

### A.2 Visitor, Session & Safe Simulated Company Association (`UD-05`, `MP008-R01`)

1. **Server-Issued & HMAC-Signed Visitor Identity (`visitorId` + `visitorToken`)**: `demo-website` bootstraps visitor identity via `POST /api/activities/demo-session`, which returns a server-generated UUID v4 `visitorId`, an HMAC-SHA256 `visitorToken`, and an initial `sessionId` stored in `localStorage`. Every `POST /api/activities` and `POST /api/activities/link-visitor` request MUST present `{ visitorId, visitorToken }`, which the backend verifies via `crypto.timingSafeEqual` (`401 INVALID_VISITOR_TOKEN` on failure), preventing `visitorId` guessing or hijacking.
2. **30-Minute Session Inactivity Threshold (`sessionId`)**: `demo-website` tracks `{ sessionId, lastActivityAt }` in `localStorage`. On any interaction:
   - If no active session exists: use the bootstrapped `sessionId`.
   - If `now - lastActivityAt > 30 minutes`: rotate to a **new** `sessionId` and emit a **`Repeated Visit` (`+10`)** event with a fresh `eventId` UUID before recording the new page visit.
   - If `now - lastActivityAt <= 30 minutes`: reuse `sessionId` and update `lastActivityAt`.
3. **Designated Fictional Demo Companies & Zero CRM Directory Exposure (`MP008-R01`)**:
   - `GET /api/activities/demo-companies` queries **strictly** `{ isDemoCompany: true, isArchived: false }` and returns **only** `{ publicCompanyKey, displayName, industry, location, isSimulatedDemo: true }` (never exposes internal MongoDB `_id`s or the private CRM company directory).
   - `POST /api/activities` and `POST /api/activities/link-visitor` accept **`publicCompanyKey`** (never raw `companyId`), which the server resolves strictly against `{ demoPublicKey: publicCompanyKey, isDemoCompany: true, isArchived: false }` (`400 INVALID_DEMO_COMPANY` otherwise).
4. **Anti-Relinking, Atomic Visitor-to-Company Binding & Campaign Attribution Validation (`MP008-R01`, `SAFE-01`)**:
   - **Atomic Visitor-to-Company Binding (`SAFE-01` — Open for Implementation & Verification in `MP-033`, `MP-034`)**: Simultaneous `POST /api/activities` and/or `POST /api/activities/link-visitor` requests for the same `visitorId` MUST use atomic binding (e.g., transactional/atomic conditional state enforcement) so concurrent requests cannot associate the same visitor stream with conflicting companies.
   - **No Unauthorized Relinking**: `POST /api/activities/link-visitor` updates **only** activities matching `{ visitorId, companyId: null, processingStatus: 'unlinked' }`. If `visitorId` already has activities linked to a different company, linking is rejected (`409 VISITOR_RELINK_FORBIDDEN`). Switching simulated companies in `DemoIdentityBar` calls `POST /api/activities/demo-session` (`rotateVisitor: true`) to start a clean demo visitor stream; mid-session company switching on `POST /api/activities` returns `409 VISITOR_COMPANY_CONFLICT`.
   - **Campaign Eligibility & Membership**: If `campaignId` is supplied on `POST /api/activities`:
     - Must resolve to an existing `Campaign` with `isArchived: false`, `status: 'Active'`, and `campaign.startDate <= activityTimestamp <= campaign.endDate`.
     - If `publicCompanyKey` is provided (linked at ingestion), `{ campaignId, companyId }` MUST exist in `CampaignAccounts` (`400 INVALID_CAMPAIGN_ATTRIBUTION` otherwise).
     - If unlinked (`publicCompanyKey` omitted), `campaignId` is stored provisionally (`metadata.campaignAttributionVerified = false`) and validated against `CampaignAccounts` during `POST /api/activities/link-visitor` (cleared to `null` if the linked demo company is not a campaign member).
5. **Deliberate Simulation vs. Real-World Buyer Identity (`REQ-M4-009`, `MP008-R01`)**:
   - Activities record `identitySource` (`'unlinked_anonymous'` | `'simulated_demo_selector'` | `'demo_association_form'`) and `isSimulatedIdentity` (`true` when linked via demo selector/form). Staff timelines and `demo-website` explicitly label these records as **Simulated Demo Identity**, never real-world commercial IP identification.
6. **Legitimate Repeated Visits vs. Duplicate Delivery (`REQ-M5-007`)**:
   - **Legitimate Repeated Visit**: A returning session (`>30m` gap) creates a **new** `eventId` UUID (`Repeated Visit`), earning `+10`.
   - **Duplicate Retry**: Network retries reuse the **exact same** `eventId` UUID and matching payload.

### A.3 Transaction Boundaries, Crash Recovery & Honest Ack (`UD-06`, `MP005-R01`, `MP009-R02`, `VER-02`)

- **Approved MongoDB Transaction Design & `VER-02` Blocking Gate (`DEC-036`)**:
  - Multi-document activity scoring (`Companies` score update + `Notifications` persistence + `Activities` completion) and `link-visitor` retroactive scoring **require MongoDB multi-document transactions** (`session.withTransaction(...)`).
  - **No silent unverified fallback (`DEC-036`)**: Do **not** silently activate an unverified non-transactional optimistic recomputation fallback.
  - **`VER-02` Gate (`MP-014`)**: Runtime MongoDB Atlas / replica-set transaction support MUST be verified during `MP-014`. **If transaction capability is unavailable, block the affected transactional processing implementation (`MP-034`/`MP-037`) and report approved alternatives** (e.g., configuring a replica-set MongoDB topology or seeking explicit approval for an alternative locking design).
- **Exact Transaction Boundaries, Completion Gate, Safeguards & `202` Semantics**:
  1. **Pre-TX Ingestion Persist**: `POST /api/activities` first inserts the `Activity` document (`processingStatus: companyId ? 'pending_processing' : 'unlinked'`) guarded by the unique index on `eventId`. If this initial insert fails, return **`500`** (never `202` when persistence is unconfirmed!).
  2. **Duplicate `eventId` & Immutable Event Fingerprint Check (`SAFE-02`)**: On `E11000` for `eventId`, fetch `existing` and compare an **immutable event fingerprint** (`eventType`, `visitedPage`, `visitorId`, initial submission linkage state / canonical immutable fields). **Open Safeguard `SAFE-02` (`MP-034`, `MP-039`)**: the fingerprint MUST remain immutable across `link-visitor` updates so a valid network retry of an `eventId` originally ingested while unlinked is not falsely rejected with `409` after `link-visitor` sets `companyId`. If the immutable fingerprint mismatches → return **`409 EVENT_ID_PAYLOAD_CONFLICT`**. If matched: `completed` → `200`; `unlinked` → `200`; `pending_processing` / `failed_retryable` → **do not suppress**, invoke `scoreActivityInTransaction(existing._id)`.
  3. **Scoring Transaction (`session.withTransaction`) & Worker Overwrite Guard (`SAFE-03`)**: Reads `Company` + `Activity` inside `session`; if already `completed`, returns idempotently; computes `rawPoints` across all `Activities` for `companyId` where `processingStatus === 'completed' OR _id === activity._id`; updates `Company` (`intentScore = Math.min(100, rawPoints)`, `intentLevel`, `intentBreakdown`); if `prevScore < 70 && cappedScore >= 70`, upserts `Notifications` using `$setOnInsert` (`dedupeKey` unique index — using `$setOnInsert` prevents `E11000` from aborting the active transaction); marks `Activity` `processingStatus = 'completed'` (`processedAt = now`) **only inside this committed TX**. **Open Safeguard `SAFE-03` (`MP-037`, `MP-039`)**: a failed transaction error handler MUST guard its fallback update (e.g., `{ _id: activity._id, processingStatus: { $in: ['pending_processing', 'failed_retryable'] } }`) so a failed worker cannot overwrite an `Activity` already completed by another worker or `intentRecoveryJob`.
  4. **Honest `202 Accepted` Rule**: Return **`202`** **only** when `Activity` persistence in MongoDB is confirmed (`pending_processing` / `failed_retryable`) and the scoring transaction failed/timed out so processing genuinely remains pending recovery.
  5. **Socket.IO Outside Transaction**: `notification.emitter.js` runs **strictly after TX commit** for newly upserted notifications (`upsertedCount > 0`). Socket.IO is never part of the database transaction; emit failures never roll back MongoDB state.
  6. **Recovery Without Client Retries**: `intentRecoveryJob()` runs on `server.js` startup and every 5 minutes (bounded batch `limit(50)`, FIFO `createdAt: 1`) executing `scoreActivityInTransaction` for `pending_processing` / `failed_retryable` activities with `companyId != null` (`VER-02` required).

```text
ALGORITHM ingestAndScoreActivity(payload):
  1. VALIDATE Zod schema; verify visitorToken HMAC (401); strip raw companyId/scores.
  2. RESOLVE publicCompanyKey -> demoCompany (isDemoCompany: true, isArchived: false) (400 if invalid).
     CHECK single-company visitor session binding (409 VISITOR_COMPANY_CONFLICT if mismatched).
     VALIDATE campaignId eligibility & CampaignAccounts membership if linked (400 INVALID_CAMPAIGN_ATTRIBUTION).
  3. TRY insert Activity { ...resolvedFields, processingStatus: companyId ? 'pending_processing' : 'unlinked' }:
     - IF E11000 on eventId:
         existing = Activities.findOne({ eventId: payload.eventId })
         IF payloadFingerprint(existing) !== payloadFingerprint(resolved): RETURN HTTP 409 EVENT_ID_PAYLOAD_CONFLICT
         IF existing.processingStatus == 'completed': RETURN HTTP 200 { duplicate: true, processingStatus: 'completed' }
         IF existing.processingStatus == 'unlinked':  RETURN HTTP 200 { duplicate: true, processingStatus: 'unlinked' }
         activity = existing // unfinished crash/partial-failure retry -> continue to TX!
     - IF insert throws non-E11000 DB error: RETURN HTTP 500 (never 202 when Activity is unpersisted)
  4. IF activity.companyId == null:
       RETURN HTTP 201 { activityId: activity._id, processingStatus: 'unlinked', duplicate: false }
  5. RUN result = scoreActivityInTransaction(activity._id):
       TRY session.withTransaction (requires VER-02 verified in MP-014):
         a. act = Activity.findById(activityId).session(session)
            IF act.processingStatus == 'completed': RETURN { alreadyCompleted: true, newlyCreatedAlerts: [] }
         b. comp = Company.findOne({ _id: act.companyId, isArchived: false }).session(session)
            IF !comp: mark failed_retryable & ABORT/RETURN
         c. Aggregate Activities where companyId == comp._id AND (processingStatus == 'completed' OR _id == act._id)
            rawPoints = SUM(SCORE_MAP[a.eventType]); cappedScore = Math.min(100, rawPoints)
         d. Update Company { intentScore: cappedScore, intentLevel, intentBreakdown } in session
         e. IF comp.intentScore < 70 AND cappedScore >= 70:
              FOR each active recipientId in resolveHighIntentRecipients(comp):
                upsertResult = Notification.updateOne(
                  { dedupeKey: `high_intent:${comp._id}:above70:${recipientId}` },
                  { $setOnInsert: { recipientId, type: 'HIGH_INTENT_COMPANY', ... } },
                  { upsert: true, session }
                ) // $setOnInsert avoids E11000 aborting the TX!
                IF upsertResult.upsertedCount > 0: track newlyCreatedAlerts
         f. Update Activity { processingStatus: 'completed', scoredPoints: SCORE_MAP[act.eventType], processedAt: now, $inc: { processingAttempts: 1 }, lastProcessingError: '' } in session
       CATCH txErr:
         Update Activity (guarded outside aborted TX: processingStatus IN ['pending_processing', 'failed_retryable'] per SAFE-03) -> { processingStatus: 'failed_retryable', $inc: { processingAttempts: 1 }, lastProcessingError: safeMsg(txErr) }
         IF already completed by another worker: RETURN idempotent completed result (do NOT overwrite completed!)
         RETURN HTTP 202 { activityId: activity._id, processingStatus: 'pending_processing' } // Activity confirmed persisted; TX pending recovery!
  6. OUTSIDE DB TRANSACTION (after commit only):
       FOR each alert in result.newlyCreatedAlerts:
         TRY socketEmitter.emitToAuthorizedUser(alert) CATCH err -> log warning only
  7. RETURN HTTP 201 (or 200 if existing retry) { activityId: activity._id, processingStatus: 'completed', duplicate: false }

ALGORITHM linkVisitorInTransaction(visitorId, visitorToken, publicCompanyKey):
  1. VERIFY visitorToken HMAC (401); RESOLVE demoCompany (isDemoCompany: true, isArchived: false) (400).
  2. CHECK if Activities has any record for visitorId with companyId != null AND companyId != demoCompany._id:
       IF found: RETURN HTTP 409 VISITOR_RELINK_FORBIDDEN
  3. INSIDE session.withTransaction (VER-02 required):
       a. Find unlinked = Activities.find({ visitorId, companyId: null, processingStatus: 'unlinked' }).session(session)
       b. FOR each act in unlinked:
            Validate provisional campaignId against Campaign (Active, [startDate, endDate]) & CampaignAccounts; clear if invalid.
            Update act -> { companyId: demoCompany._id, processingStatus: 'pending_processing', identitySource: 'demo_association_form', isSimulatedIdentity: true }
       c. Recompute Company intentScore across completed + newly linked activities, upsert high-intent Notification via $setOnInsert if crossing >= 70, and mark linked activities 'completed'.
  4. OUTSIDE TX: emit Socket.IO alerts; RETURN HTTP 200 { linkedCount, processingStatus: 'completed', isSimulatedIdentity: true }.

BACKGROUND / STARTUP SWEEP intentRecoveryJob():
  - Runs on server.js startup and every 5 minutes (requires VER-02 TX capability; blocked if unavailable):
  - Finds up to 50 Activities where processingStatus IN ['pending_processing', 'failed_retryable'] AND companyId != null (oldest first)
  - Executes scoreActivityInTransaction(activity._id) and post-commit Socket.IO emit without requiring client retries.
```

---

## B. Lead and Company Lifecycle (`M2`, `M3`, `UD-04`, `UD-07`, `CL-03`, `CL-04`, `MP006-R02`)

1. **Company Archival (`UD-04`, `UNC-RBAC-01`)**: `DELETE /api/companies/:id` (Admin only) sets `isArchived: true`, `status: 'Inactive'`, `archivedAt: now`, `archivedBy: admin._id` so linked Contacts, Leads, Activities, Tasks, and CampaignAccounts remain intact. Archived companies are excluded from default active listings and new Lead/Contact/Campaign creation.
2. **Dual-Scope Reassignment (`MP006-R02`)**: Before reassigning a Company or Lead to `destinationRepId`:
   - **Source Check**: If caller is `Sales Manager`, source record must be either unassigned (`assignedTo === null`, companies only) OR currently assigned to a Sales Rep whose `managerId === caller._id`. Cross-team takeovers return `403`.
   - **Destination Check**: `destinationRepId` must resolve to an active (`isActive: true`) user with `role === 'Sales Representative'`, and for `Sales Manager`, `dest.managerId === caller._id` (`403` otherwise).
3. **Contact-Company Consistency (`CL-03`)**: On `POST /api/leads`, `contact.companyId` must strictly equal `lead.companyId` (`400 CONTACT_COMPANY_MISMATCH` otherwise).
4. **Estimated Value (`UD-07`, `UD-10`, `MP007-R02`, `SAFE-07`)**: `estimatedValue` must be a finite non-negative decimal (`>= 0`, max `2` decimal places, `<= 1e12` INR `₹`), persisted as MongoDB `Decimal128` to prevent float rounding drift in `$sum` aggregations, and **preserving `Decimal128` precision through aggregation and API serialization (`SAFE-07`)**.
5. **Lead Stages, Transition Rules & Terminal-Stage Behavior (`UD-07`, `MP009-R03`)**:
   - **Official PDF Stages (`REQ-M3-006`)**: `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`.

| Current Stage | Allowed Next Stages | Role Restrictions | Side Effects & Terminal-Stage Behavior |
|---|---|---|---|
| `New` | `Contacted`, `Qualified`, `Lost` | Admin, Sales Manager (team), assigned Sales Rep | Setting `Lost` sets `closedAt = now`. |
| `Contacted` | `Qualified`, `Proposal`, `Lost` | Admin, Sales Manager (team), assigned Sales Rep | Setting `Lost` sets `closedAt = now`. |
| `Qualified` | `Proposal`, `Negotiation`, `Lost` | Admin, Sales Manager (team), assigned Sales Rep | Setting `Lost` sets `closedAt = now`. |
| `Proposal` | `Negotiation`, `Converted`, `Lost` | Admin, Sales Manager (team), assigned Sales Rep | `Converted` sets `convertedAt = now`, `closedAt = now` & runs Campaign Target Check (`M6`). |
| `Negotiation` | `Converted`, `Lost` | Admin, Sales Manager (team), assigned Sales Rep | `Converted` sets `convertedAt = now`, `closedAt = now` & runs Campaign Target Check (`M6`). |
| `Converted` | *(None — Strictly Terminal)* | All roles (`400 INVALID_TRANSITION` on any change) | **Terminal stage**: protects conversion rate & historical campaign attribution integrity. |
| `Lost` | `Qualified` *(Admin/Manager reopen only — `DEC-035`)* | **Terminal for Sales Rep (`403`/`400`)**; Admin or authorized team Sales Manager may reopen `Lost` leads to `Qualified` | Reopening clears `closedAt = null`. (`Converted` remains strictly terminal per `DEC-035`.) |

6. **Manual Enquiry-to-Lead Conversion (`CL-04`, `MP007-R01`)**: `POST /api/leads/from-enquiry/:activityId` converts a `Contact Form Submission` activity into a `Lead` with `sourceActivityId` and `campaignId` (if present and valid on activity).
   - **Concurrency & Conflict Behavior**: Executes inside a MongoDB transaction (`session.withTransaction`) creating the `Lead` and setting `Activities.metadata.convertedLeadId = newLead._id` (`metadata.convertedLeadId: null` guard). The **partial unique index** on `Leads.sourceActivityId` (`partialFilterExpression: { sourceActivityId: { $type: 'objectId' } }`) prevents concurrent requests from creating multiple leads for one enquiry; duplicate or losing concurrent requests return **`409 Conflict` (`ENQUIRY_ALREADY_CONVERTED`)** with `{ existingLeadId }` (if caller is in scope), preventing silent parameter drift. Automatic conversion remains disabled/optional per `CL-04`.

---

## C. Campaign Management (`M6`, `CL-02`, `UD-08`, `MP009-R01`, `MP009-R03`)

1. **Audience Matching Query**: Filters `Companies` where `isArchived: false`, `intentScore >= minIntentScore`, optional `industry` match (`targetIndustry !== 'All'`), optional `location` match (`targetLocation !== 'All'`), and optional `size: { $in: targetCompanySizes }` when `targetCompanySizes.length > 0` (`CL-02`).
2. **Snapshot Membership (`CampaignAccounts`)**: When companies are selected (`POST /api/campaigns` or `POST /api/campaigns/:id/accounts`), rows are inserted into `CampaignAccounts` (`{ campaignId, companyId }` unique compound index prevents duplicates). Metrics reflect this snapshot audience rather than shifting dynamically when company intent fluctuates later (`UD-08`).
3. **Attribution Rules, Date Boundaries, Unique Counting & Finalized Conversion Formulas (`UD-08`, `DEC-033`, `MP009-R01` Closed)**:
   > [!NOTE]
   > **Approved Formula Policy (`DEC-033`)**: `campaignConversionRate = converted attributed leads / total attributed leads × 100` (required) and `accountConversionRate = distinct converted targeted companies / targeted companies × 100` (additional), returning `0` for zero denominators.
   - **Snapshot Membership Consistency**: Let `targetedCompanyIds` be the distinct `companyId` values in `CampaignAccounts` for `campaign._id`. Only activities and leads belonging to `companyId IN targetedCompanyIds` are eligible for campaign attribution.
   - **Campaign Date Boundaries**: Campaign window is `[campaign.startDate, campaign.endDate]` inclusive (UTC timestamps). An enquiry activity (`Activities.timestamp`) or attributed lead (`Leads.createdAt`) must fall within `[campaign.startDate, campaign.endDate]`, and a converted lead's `convertedAt` must fall within `[campaign.startDate, campaign.endDate]`.
   - **Unique Counting & Attribution**:
     - `totalTargetedCompanies` = `COUNT(DISTINCT CampaignAccounts.companyId where campaignId = id)`
     - `totalContactsTargeted` = `COUNT(Contacts where companyId IN targetedCompanyIds)`
     - `enquiries` = `COUNT(DISTINCT Activities._id where campaignId = id AND companyId IN targetedCompanyIds AND eventType = 'Contact Form Submission' AND timestamp BETWEEN [startDate, endDate])`
     - `totalAttributedLeads` = `COUNT(DISTINCT Leads._id where campaignId = id AND companyId IN targetedCompanyIds AND createdAt BETWEEN [startDate, endDate])`
     - `convertedLeads` = `COUNT(DISTINCT Leads._id in attributed leads where status = 'Converted' AND convertedAt BETWEEN [startDate, endDate])`
     - `distinctConvertedCompanies` = `COUNT(DISTINCT companyId among convertedLeads)` (`<= totalTargetedCompanies`)
     - **Required `campaignConversionRate` (`DEC-033`)** = `totalAttributedLeads > 0 ? round2((convertedLeads / totalAttributedLeads) * 100) : 0` (bounded `[0, 100]`; `0` on zero denominator).
     - **Additional `accountConversionRate` (`DEC-033`)** = `totalTargetedCompanies > 0 ? round2((distinctConvertedCompanies / totalTargetedCompanies) * 100) : 0` (bounded `[0, 100]`; `0` on zero denominator).
4. **Measurable Target & Notification #5**: When `campaign.status === 'Active'` and `campaign.targetReachedAt === null`:
   - `currentValue = (targetMetric === 'enquiries') ? enquiries : convertedLeads`
   - If `currentValue >= campaign.targetGoal`: atomically set `targetReachedAt = now` (`findOneAndUpdate({ _id: campaignId, status: 'Active', targetReachedAt: null }, { $set: { targetReachedAt: now } })`) and persist `CAMPAIGN_TARGET_REACHED` notifications for `campaign.createdBy` (if active `Marketing Manager`/`Admin`) and active `Admin`s (`UNC-RBAC-06`).
5. **Campaign Lifecycle & Snapshot Editing Restrictions (`MP009-R03`)**:

| Campaign State | Allowed Transitions | Criteria & Date Edits | `CampaignAccounts` Snapshot Rules | Deletion / Archival |
|---|---|---|---|---|
| `Draft` | `Draft → Active` | All criteria, dates (`endDate >= startDate`), and target fields editable. | Full add (`POST /accounts`) and remove (`DELETE /accounts/:companyId`) allowed. | Hard delete permitted if no attributed leads/enquiries; otherwise archive (`isArchived: true`). |
| `Active` | `Active → Completed` | `startDate` locked (`409`); `endDate` may be extended (`>= startDate`); target criteria edits do **not** auto-mutate existing `CampaignAccounts`. | **Snapshot Removal Locked**: `POST /accounts` allowed to expand audience; `DELETE /accounts/:companyId` **blocked (`409 CAMPAIGN_SNAPSHOT_LOCKED`)** to preserve attribution denominators. | Soft-archive (`isArchived: true`) only. |
| `Completed` (or `isArchived: true`) | *(Terminal)* | Read-only (`409 CAMPAIGN_COMPLETED` on mutation; cannot revert to `Active`/`Draft`). | Read-only (`409 CAMPAIGN_SNAPSHOT_LOCKED` on add or remove). | Historical metrics preserved (`isArchived: true` allowed). |

---

## D. Dashboard and Analytics (`M7`, `UD-10`, `UNC-RBAC-02`)

- **Currency, Timezone & Boundaries (`UD-10`)**: Monetary sums in **INR (`₹`)**; DB timestamps in **UTC**; monthly aggregation boundaries evaluated in **IST (`Asia/Kolkata`, `UTC+05:30`)** using MongoDB `$dateToString: { format: "%Y-%m", date: "$createdAt", timezone: "Asia/Kolkata" }`.
- **Pre-Aggregation Role Scope (`REQ-M7-005`)**:
  - `Admin`: `{ isArchived: false }` (unscoped across active business data).
  - `Sales Manager`: `teamRepIds = Users.find({ recordType: 'user', managerId: user._id, role: 'Sales Representative', isActive: true })`; companies `assignedTo IN teamRepIds OR assignedTo === null`; leads `assignedTo IN teamRepIds`.
  - `Sales Representative`: companies `assignedTo === user._id`; leads `assignedTo === user._id`.
  - `Marketing Manager`: companies `{ isArchived: false }` (targeting summary); campaigns `{ isArchived: false }`; **zero access to private leads/contacts/sales rep performance (`UNC-RBAC-02`)**.

### D.1 Eight Mandatory KPIs (`REQ-M7-001`, `MP009-R03`)

| KPI | Collection & Exact Formula | Data Scope (Admin / Manager / Rep / Marketing) | Zero-Denominator & Empty-Data Behavior |
|---|---|---|---|
| `totalCompanies` | `COUNT(Companies where isArchived = false AND companyScope)` | Admin: all; Manager: team + unassigned; Rep: `assignedTo = self`; Marketing: all targeting summary | `0` if none |
| `totalContacts` | `COUNT(Contacts where companyId IN scopedActiveCompanyIds)` | Admin/Manager/Rep within company scope; Marketing: `null` (denied `UNC-RBAC-02`) | `0` if none (`null` for Marketing) |
| `totalLeads` | `COUNT(Leads where leadScope)` | Admin: all; Manager: `assignedTo IN teamRepIds`; Rep: `assignedTo = self`; Marketing: `null` | `0` if none (`null` for Marketing) |
| `highIntentAccounts` | `COUNT(Companies where isArchived = false AND intentScore >= 70 AND companyScope)` | All 4 roles within respective `companyScope` | `0` if none |
| `activeCampaigns` | `COUNT(Campaigns where isArchived = false AND status = 'Active')` | Admin & Marketing Manager; Sales Manager/Rep: `null` (no campaign access) | `0` if none (`null` for Sales) |
| `convertedLeads` | `COUNT(Leads where status = 'Converted' AND leadScope)` | Admin/Manager/Rep within `leadScope`; Marketing: `null` | `0` if none (`null` for Marketing) |
| `conversionRate` | `totalLeads > 0 ? round2((convertedLeads / totalLeads) * 100) : 0` | Admin/Manager/Rep within `leadScope`; Marketing: `null` | Returns **`0`** when `totalLeads === 0` (`null` for Marketing) |
| `revenuePipeline` | `SUM(Decimal128 Leads.estimatedValue where status IN ['New','Contacted','Qualified','Proposal','Negotiation'] AND leadScope)` serialized preserving `Decimal128` 2dp INR precision (`SAFE-07`) | Admin/Manager/Rep within `leadScope`; INR `₹`; excludes `Converted` & `Lost`; Marketing: `null` | Returns **`0`** when no open leads (`null` for Marketing) |

### D.2 Six Mandatory Charts (`REQ-M7-002`, `MP009-R03`)

| Chart Name | Source Collection(s) | Aggregation, Grouping, Sort & Limit Rules | Role Scope & Restrictions | Empty-Data Behavior |
|---|---|---|---|---|
| **1. Leads by Status** | `Leads` | `$match(leadScope)` → `$group({ _id: '$status', count: { $sum: 1 }, totalValue: { $sum: '$estimatedValue' } })` across the 7 official stages (converting `Decimal128` sum to 2dp INR). | Admin, Sales Manager (team), Sales Rep (self). Marketing: `[]` / omitted (`UNC-RBAC-02`). | Returns all 7 stages with `count: 0`, `totalValue: 0`. |
| **2. Companies by Industry** | `Companies` | `$match(companyScope + isArchived: false)` → `$group({ _id: '$industry', count: { $sum: 1 } })` → `$sort({ count: -1, _id: 1 })`. | All 4 roles within `companyScope`. | Returns `[]`. |
| **3. Monthly Lead Generation** | `Leads` | `$match(leadScope + createdAt >= startOfLastNMonthsIST)` (`months` `1..12`, default `6`) → `$group` by `$dateToString({ format: '%Y-%m', date: '$createdAt', timezone: 'Asia/Kolkata' })` → `$sort({ _id: 1 })`. | Admin, Sales Manager (team), Sales Rep (self). Marketing: `[]` / omitted. | Zero-fills all `N` IST calendar months with `count: 0`. |
| **4. Campaign Performance** | `Campaigns`, `CampaignAccounts`, `Activities`, `Leads` | `$match({ isArchived: false, status: { $in: ['Active', 'Completed'] } })` → `$lookup` snapshot `CampaignAccounts`, attributed `Activities` (`Contact Form Submission` within dates & snapshot), and attributed `Leads` (`within dates & snapshot`) → compute `enquiries`, `totalAttributedLeads`, `convertedLeads`, `campaignConversionRate`. | Admin & Marketing Manager only. Sales Manager/Rep: `[]` / omitted. | Returns `[]`. |
| **5. High-Intent Companies** | `Companies` | `$match(companyScope + isArchived: false + intentScore >= 70)` → `$sort({ intentScore: -1, updatedAt: -1 })` → `$limit(10)` → safe `$project`. | All 4 roles within `companyScope` (Marketing projection excludes `assignedTo`/private CRM details). | Returns `[]`. |
| **6. Sales Rep Performance** | `Leads`, `Users` | `$match(leadScope)` → `$group({ _id: '$assignedTo', totalLeads: { $sum: 1 }, convertedLeads: { $sum: cond('Converted') }, pipelineValue: { $sum: cond(open, '$estimatedValue', 0) } })` → `$lookup` `Users` (`recordType: 'user'`, `isActive: true`). | Admin: all reps; Sales Manager: own `managerId` team reps; Sales Rep: self only; Marketing: `[]` / omitted (`UNC-RBAC-02`). | Returns `[]` (or scoped active reps with `0`). |

---

## E. Tasks and Notifications (`M8`, `CL-05`, `UD-09`, `MP005-R01`, `UNC-RBAC-06`, `MP009-R03`)

### E.1–E.2 Reminder Catch-Up Behavior & Overdue Calculation (`CL-05`, `UD-09`, `MP009-R03`)

| Mechanism | Rule / Schedule / Formula | Failure / Edge-Case Behavior |
|---|---|---|
| **Dynamic `Overdue` Calculation (`CL-05`)** | `Tasks.status` persists `['Pending', 'In Progress', 'Completed']`. On read: `isOverdue = (status !== 'Completed' && dueDate < now)` and `effectiveStatus = isOverdue ? 'Overdue' : status`. On filter `status=Overdue`: translates to `{ status: { $ne: 'Completed' }, dueDate: { $lt: now } }`. | Automatically clears `Overdue` when marked `Completed`; avoids stale cron-mutated statuses. |
| **Reminder Window (`UD-09`, `CL-01`)** | Reads `systemSettings.reminderWindowHours` (default `24`, integer `1..168`) from `Users` singleton doc; matches `{ status: { $ne: 'Completed' }, dueDate: { $gt: now, $lte: now + reminderWindowHours * 3600_000 } }`. | Respects Admin updates immediately on next sweep. |
| **Periodic & Startup Catch-Up (`reminder.job.js`, `SAFE-06`)** | Executes once on `server.js` startup (catch-up sweep) and every **15 minutes** while process is awake. **Open Safeguard `SAFE-06` (`MP-051`, `MP-053`)**: catch-up logic MUST handle due dates that passed during backend inactivity (`dueDate <= now` on uncompleted tasks) or explicitly define missed-reminder behavior alongside `Overdue` status visibility. | Uses `Notifications.dedupeKey` unique index (`task_due:${taskId}:${dueDateISO}:${recipientId}`) so catch-up sweeps never emit duplicate alerts (`E11000` ignored). |
| **Render Free Spin-Down Caveat (`VER-03`)** | On Render Free, 15 minutes of HTTP inactivity spins down the instance and stops in-process `setInterval` timers. | Startup catch-up recovers missed reminders on wakeup without duplicates, **but exact on-time reminder delivery while sleeping is not guaranteed**. |

### E.3 Five Notification Triggers, Persist-First & Authorized Recipients (`UNC-RBAC-06`, `MP005-R01`, `MP009-R03`)

| Trigger | `Notifications.type` | Currently Authorized Active Recipients (`isActive: true`, `recordType: 'user'`) | Deterministic `dedupeKey` |
|---|---|---|---|
| 1. High-intent company | `HIGH_INTENT_COMPANY` | Assigned `Sales Rep` + their `Sales Manager` (`managerId`); if unassigned: active `Admin`s + `Sales Manager`s | `high_intent:${companyId}:above70:${recipientId}` |
| 2. New lead assigned | `LEAD_ASSIGNED` | Newly assigned `Sales Rep` | `lead_assigned:${leadId}:${assigneeId}:${lead.updatedAt.getTime()}` |
| 3. Task approaching due | `TASK_DUE_SOON` | Task `assignedTo` user | `task_due:${taskId}:${dueDateISO}:${recipientId}` |
| 4. Lead status changed | `LEAD_STATUS_CHANGED` | Assigned `Sales Rep` + their `Sales Manager` (excluding acting user when another owner exists) | `lead_status:${leadId}:${newStatus}:${lead.updatedAt.getTime()}:${recipientId}` |
| 5. Campaign target reached | `CAMPAIGN_TARGET_REACHED` | Campaign `createdBy` (`Marketing Manager`/`Admin`) + active `Admin`s | `campaign_target:${campaignId}:${recipientId}` |

- **Persist-First Rule (`REQ-M8-007`, `MP005-R01`, `SAFE-04`)**: `notification.service.js` inserts/upserts `Notifications` (handling `dedupeKey` uniqueness cleanly) **before** calling `notification.emitter.js`. Socket.IO delivery failures never fail or invalidate persisted notifications. **Open Safeguard `SAFE-04` (`MP-052`, `MP-053`)**: expired or revoked socket sessions cannot receive notifications through shared `user:<userId>` rooms.

---

## F. Security and Session Lifecycle (`DEC-014`–`018`, `DEC-034`, `UD-03`, `MP006-R01`, `UNC-RBAC-05`, `MP007-R02`, `SAFE-05`)

1. **30-Minute Bearer JWT & Bounded Session Lifecycle**: JWT payload contains `{ sub: userId, sessionId, role }` with `expiresIn: '30m'`. **Open Safeguard `SAFE-05` (`MP-014`, `MP-017`, `MP-020`)**: all user queries, updates, and aggregations MUST explicitly filter `recordType: 'user'` to exclude `system_settings` documents (generic Mongoose middleware alone is insufficient). On login, expired sessions (`expiresAt <= now`) are pruned via `$pull`, and the new session is appended atomically with `$push: { $each: [newSession], $sort: { issuedAt: 1 }, $slice: -20 }` (`MAX_ACTIVE_SESSIONS = 20`; no TTL index on `Users`). `auth.middleware.js` verifies JWT signature/expiry, confirms `recordType: 'user'`, `isActive: true`, and unexpired `sessionId` in `Users.sessions`, and attaches current DB `role` and `managerId` to `req.user`.
2. **Single-Session vs. All-Session Revocation (`MP006-R01`)**:
   - `POST /api/auth/logout` removes **only** `req.user.sessionId` (`$pull`) and disconnects `session:<sessionId>` sockets.
   - `POST /api/auth/logout-all`, `PUT /api/auth/password`, and Admin `role` / `email` / `isActive: false` / `delete` mutations clear **all** `Users.sessions` (`$set: { sessions: [] }`) and disconnect `user:<userId>` sockets.
3. **Concurrency-Safe Last-Admin Lockout (`UNC-RBAC-05`, `MP007-R02`)**: Before deactivating, demoting, or deleting an active `Admin`, backend executes inside a MongoDB transaction (`VER-02` required) that first increments `systemSettings.adminGuardVersion` on `{ recordType: 'system_settings', settingsKey: 'global' }` to serialize concurrent Admin mutations against WiredTiger snapshot write-skew, then checks `countDocuments({ recordType: 'user', role: 'Admin', isActive: true, _id: { $ne: targetId } }).session(session) >= 1`; if `0`, aborts with `409 LAST_ADMIN_LOCKOUT`.
4. **Required Security, Failure & Concurrency Test Scenarios**:
   - Concurrent `POST /api/activities` bursts for the same company (verify TX serialization, no score drift, cap `100`, single high-intent alert).
   - Duplicate `eventId` with differing payload returns `409 EVENT_ID_PAYLOAD_CONFLICT`; valid crash-recovery retry & `intentRecoveryJob()` recover missing score & notification without client retries (`MP005-R01`, `MP009-R02`).
   - Failed Socket.IO emit during high-intent crossing → verify `Activity` is `completed` (outside TX), `Notification` persisted, and `GET /api/notifications` recovers it.
   - Concurrent `POST /api/leads/from-enquiry/:activityId` creates exactly 1 lead (`201`) and rejects concurrent attempt (`409 ENQUIRY_ALREADY_CONVERTED`).
   - Concurrent deactivation of the last 2 Admins permits only 1 and blocks the second (`409 LAST_ADMIN_LOCKOUT`).
   - Single-session logout keeps second session alive while evicting only logged-out tab's socket; password change/deactivation evicts all sessions and sockets (`MP006-R01`).
   - Cross-team reassignment attempt by Sales Manager A on Manager B's company/lead returns `403` (`MP006-R02`).

---

## G. Mandatory Implementation Safeguards (`SAFE-01`–`SAFE-07` — Open for Implementation & Verification)

> [!IMPORTANT]
> Registered in `Phase 02-G01` (`DEC-032`). All seven safeguards remain **open for implementation and verification** and are **not** yet implemented or tested.

| ID | Safeguard Requirement | Verification Tasks |
|---|---|---|
| `SAFE-01` | Atomic visitor-to-company binding prevents simultaneous conflicting associations. | `MP-033`, `MP-034` |
| `SAFE-02` | Immutable event fingerprint preserves valid retries after anonymous activity linking. | `MP-034`, `MP-039` |
| `SAFE-03` | Failed transaction handlers cannot overwrite activities completed by another worker. | `MP-037`, `MP-039` |
| `SAFE-04` | Expired or revoked socket sessions cannot receive notifications through shared user rooms. | `MP-052`, `MP-053` |
| `SAFE-05` | Explicit `recordType:user` filtering excludes settings documents; generic Mongoose middleware alone is insufficient. | `MP-014`, `MP-017`, `MP-020` |
| `SAFE-06` | Reminder catch-up handles due dates passed during backend inactivity or explicitly defines missed-reminder behavior. | `MP-051`, `MP-053` |
| `SAFE-07` | Preserve `Decimal128` monetary precision through aggregation and API serialization. | `MP-029`, `MP-045` |
