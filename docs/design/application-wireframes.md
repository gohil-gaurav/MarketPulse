# MarketPulse — Application Wireframes (`MP-011`)

**Document ID**: `MP-011-WF`  
**Task**: `MP-011 — Dashboard and Application Wireframes` (Phase 03 — Batch 03-A)  
**Primary Requirements Authority**: `PROJECT DOCUMENTATION.docx.pdf` (§5–§9, §13 Milestone 1, local-only per `DEC-003`)  
**Supporting Baseline**: `docs/design/design-system.md` (`MP-010`), `docs/architecture/low-level-design.md`, `docs/architecture/role-permission-matrix.md`, `docs/architecture/database-design.md`, `docs/architecture/api-design.md`, `docs/architecture/business-logic-design.md`  
**Status**: `Review Pending`

> [!IMPORTANT]
> **Illustrative Data & Backend Truthfulness**: Sample counts, INR (`₹`) amounts, and company names shown in wireframes are illustrative placeholders for layout clarity only. Production views must fetch all data from the approved REST APIs (`MP-008`), render timestamps in **IST (`Asia/Kolkata`)**, format currency in **INR (`₹`)**, and strictly enforce server-side RBAC and team/assignment scoping (`MP-006`).

---

## 0. Shared Workspace Shell & Role-Aware Navigation

All 11 protected pages render inside `DashboardLayout`:
- **Left Floating Monochrome Rail**: `64px` collapsed (icon tiles + accessible tooltips) / `232px` expanded (icon + label), role-filtered items, bottom user avatar & collapse toggle.
- **Minimal Top Header (`56px`)**: `marketpulse.` wordmark (on mobile/auth or compact header), **supported company search** (`Search companies...` → routes/queries `/companies?search=<q>`, hidden/disabled only where role lacks company listing, never claiming unsupported global search), Notification Bell (`unreadCount` badge + quick dropdown), Light/Dark Theme Switch (`#141414`/`#525252` ↔ `#F5F5F5`/`#A3A3A3`), and Profile Menu (`Profile`, `Sign out`).
- **Responsive Mobile Drawer**: Below `768px`, the floating rail moves into a slide-over navigation drawer triggered by a top-left menu button.

---

## 1. Login Page (`/login`)

### Visual Wireframe
```text
+-------------------------------------------------------------------+
|  marketpulse.                                    [Light / Dark]   |
|                                                                   |
|                 +-------------------------------+                 |
|                 | [Pulse] Sign in to MarketPulse|                 |
|                 | Access your B2B intelligence. |                 |
|                 |                               |                 |
|                 | Work email                    |                 |
|                 | [ name@company.com          ] |                 |
|                 |                               |                 |
|                 | Password                      |                 |
|                 | [ ••••••••••••        (Eye) ] |                 |
|                 |                               |                 |
|                 | [ Sign in                   ] |                 |
|                 |                               |                 |
|                 | New Sales Rep? Register ->    |                 |
|                 +-------------------------------+                 |
|          Educational B2B ABM/GTM Workspace · Session JWT          |
+-------------------------------------------------------------------+
```
- **Component Hierarchy**: `AuthLayout` → `AuthCard` (`#FFFFFF` / `#191919`, `1px` border, `8px` radius) → `BrandMark` + `LoginForm` (`Input[email]`, `PasswordInput`, `ErrorAlert`, `Button[primary]`, `Link[/register]`).
- **Primary / Secondary Actions**: Primary: `Sign in`; Secondary: Password visibility toggle, `Register` link, Theme toggle.
- **Required Fields**: `email` (required, RFC format), `password` (required, non-empty).
- **Role-Based Visibility**: Public (`PublicOnlyRoute`); authenticated staff are redirected to `/dashboard`.
- **Interaction Behavior**: Stores 30-min Bearer JWT in `sessionStorage` (`DEC-016` — never `localStorage`), initializes `AuthContext` + `SocketContext`, redirects to intended route or `/dashboard`. Disables button while submitting.
- **Responsive Layout**: Centered `400px` max-width card on desktop/tablet; `16px` horizontal padding full-width card on mobile.
- **States**: Loading (`Signing in...` spinner + disabled inputs); Empty (initial clean inputs); Error (`401 INVALID_CREDENTIALS` or `ACCOUNT_INACTIVE` inline banner); Success (redirect to `/dashboard`).
- **Approved API Mappings**: `POST /api/auth/login`.

---

## 2. Register Page (`/register`)

### Visual Wireframe
```text
+-------------------------------------------------------------------+
|  marketpulse.                                    [Light / Dark]   |
|                                                                   |
|                 +-------------------------------+                 |
|                 | Create Sales Rep account      |                 |
|                 | Role: Sales Representative    |                 |
|                 |                               |                 |
|                 | Full name *                   |                 |
|                 | [ Aarav Shah                ] |                 |
|                 | Work email *                  |                 |
|                 | [ aarav@jewelerp.in         ] |                 |
|                 | Phone (optional)              |                 |
|                 | [ +91 98765 43210           ] |                 |
|                 | Password * (8–72 chars)       |                 |
|                 | [ ••••••••••••        (Eye) ] |                 |
|                 | Confirm password *            |                 |
|                 | [ ••••••••••••              ] |                 |
|                 |                               |                 |
|                 | [ Create account            ] |                 |
|                 | Already registered? Sign in   |                 |
|                 +-------------------------------+                 |
+-------------------------------------------------------------------+
```
- **Component Hierarchy**: `AuthLayout` → `AuthCard` → `RegisterForm` (`Input[name]`, `Input[email]`, `Input[phone]`, `PasswordInput`, `ConfirmPasswordInput`, `RoleInfoNotice`, `Button[primary]`).
- **Primary / Secondary Actions**: Primary: `Create account`; Secondary: `Sign in` link.
- **Required Fields**: `name` (2–100 chars), `email` (required), `phone` (optional, <=20 chars), `password` (8–72 chars), `confirmPassword` (client check). **Strictly no role selector (`DEC-014`)**.
- **Role-Based Visibility**: Public (`PublicOnlyRoute`); creates `Sales Representative` only.
- **Interaction Behavior**: Client validates password match/length before submit; strips any non-allowed fields; on `201`, stores JWT in `sessionStorage` and redirects to `/dashboard`.
- **Responsive Layout**: Centered `420px` card on desktop/tablet; fluid full-width on mobile.
- **States**: Loading (`Creating account...`); Empty (clean form); Error (`400 VALIDATION_ERROR` field messages, `409 DUPLICATE_EMAIL`); Success (session bootstrap + redirect).
- **Approved API Mappings**: `POST /api/auth/register`.

---

## 3. Dashboard Page (`/dashboard`)

### Visual Wireframe (Minimalist Reference-Inspired Composition — Full 8 KPIs & 6 Charts)
```text
+------+-------------------------------------------------------------------+
| [M]  | marketpulse.        [ Search companies...       ]   [Bell] [Theme][G]
|      +-------------------------------------------------------------------+
| [##] | Workspace / Overview                              [Timeframe: 6M v]
| [Co] | Account overview                                  [ + Add Company ]
| [Ct] | Monitor buying signals, pipeline velocity, and campaign ROI.      |
| [Ld] |                                                                   |
| [Cp] | +---------------+ +---------------+ +---------------+ +-----------+
| [Tk] | |Total companies| |Total contacts | |Total leads    | |High intent|
| [Nf] | | 128           | | 342           | | 84            | | 18        |
|      | +---------------+ +---------------+ +---------------+ +-----------+
|      | +---------------+ +---------------+ +---------------+ +-----------+
|      | |Active camp.   | |Converted leads| |Conversion rate| |Rev. pipe. |
|      | | 4             | | 21            | | 25.0%         | | ₹18.50L   |
|      | +---------------+ +---------------+ +---------------+ +-----------+
|      |                                                                   |
|      | +---------------------------------------+ +---------------------+ |
|      | | Monthly lead generation (IST, 6M)     | | High-intent accts   | |
|      | | [Paired monochrome vertical bars:     | | [Monochrome bars /  | |
|      | |  #141414 total vs #A3A3A3 converted]  | |  score 94, 85, 78]  | |
|      | +---------------------------------------+ +---------------------+ |
|      | +--------------------+ +--------------------+ +-----------------+ |
|      | | Leads by status    | | Companies/industry | | Campaign perf.  | |
|      | | [7-stage horiz bar]| | [Segmented donut]  | | [Enq vs Conv]   | |
|      | +--------------------+ +--------------------+ +-----------------+ |
|      | +---------------------------------------------------------------+ |
|      | | Sales representative performance (Leads · Converted · INR)    | |
|      | | [Monochrome grouped bar / structured compact perf rows]       | |
|      | +---------------------------------------------------------------+ |
| (G)  | * Illustrative wireframe values; live UI reflects scoped MongoDB  |
+------+-------------------------------------------------------------------+
```
- **Component Hierarchy**: `DashboardLayout` → `PageHeader` (`Breadcrumb`, `Title`, `MonthRangeSelect[1..12]`, `RoleActionCTA`) → `KpiGrid` (8 `KpiCard`s in 2 compact rows of 4) → `AnalyticsGrid` (asymmetric rows housing all 6 `ChartCard`s via Recharts).
- **All 8 Mandatory KPIs (`REQ-M7-001`)**:
  1. `Total Companies` (`totalCompanies`)
  2. `Total Contacts` (`totalContacts`)
  3. `Total Leads` (`totalLeads`)
  4. `High Intent Accounts` (`highIntentAccounts`)
  5. `Active Campaigns` (`activeCampaigns`)
  6. `Converted Leads` (`convertedLeads`)
  7. `Conversion Rate` (`conversionRate`, `%`, `0` on zero denominator)
  8. `Revenue Pipeline` (`revenuePipeline`, INR `₹` open leads excluding `Converted`/`Lost`, `Decimal128` 2dp precision preserved per `SAFE-07`)
- **All 6 Mandatory Monochrome Charts (`REQ-M7-002`)**:
  1. **Leads by Status**: Horizontal monochrome bar chart across all 7 official stages (`New`..`Lost`) with count + INR pipeline tooltip (`#141414`–`#D4D4D4` shades).
  2. **Companies by Industry**: Monochrome donut/ring chart with center total, distinct luminance slices, and right legend.
  3. **Monthly Lead Generation**: Paired vertical bar / line-with-markers chart across `N` IST calendar months (`months=6` default, `#141414` created vs `#A3A3A3` converted).
  4. **Campaign Performance**: Grouped bar chart (`Enquiries`, `Attributed Leads`, `Converted Leads`) with `campaignConversionRate` label.
  5. **High-Intent Companies**: Ranked horizontal score bars (`0–100` track, `#141414` fill, score + `"High Intent"` badge, max 10 accounts, clickable to `/companies/:id` for Sales/Admin).
  6. **Sales Representative Performance**: Grouped bar / structured leaderboard chart (`Total Leads`, `Converted`, `INR Pipeline`).
- **Four Role-Specific Dashboard Variants (`REQ-M7-005`, `UNC-RBAC-02`)**:
  - **Admin**: Org-wide scope across all 8 KPIs and all 6 charts + quick `+ Add Company` CTA.
  - **Sales Manager**: Team-scoped (`managerId` reps + unassigned companies) across sales KPIs (7 sales KPIs; `Active Campaigns` hidden/marked `Not in sales scope`) and 5 sales charts (`Campaign Performance` omitted per `UNC-RBAC-02`/`M6` restriction).
  - **Sales Representative**: Personal assigned-resource scope (`assignedTo === self`) across 7 sales KPIs and 5 sales charts (`Sales Rep Performance` shows own bar only; `Campaign Performance` omitted).
  - **Marketing Manager**: Marketing-scoped view (`Total Companies` targeting summary, `High Intent Accounts`, `Active Campaigns`; private sales KPIs/charts `Total Contacts`, `Total Leads`, `Converted Leads`, `Revenue Pipeline`, `Leads by Status`, `Monthly Lead Generation`, `Sales Rep Performance` are omitted/hidden cleanly per `UNC-RBAC-02` — displaying `Companies by Industry`, `Campaign Performance`, and `High-Intent Companies` targeting summary without private CRM notes/links).
- **Interaction Behavior**: Changing `months` (`3M`, `6M`, `12M`) triggers `GET /api/analytics/dashboard?months=...`; clicking a high-intent row opens Company Details (Sales/Admin only).
- **Responsive Layout**: `4+4` KPI grid (`>=1280px`) → `2×4` (`768–1279px`) → `1×8` or `2×4` compact (`<768px`). Charts `7:5` / `4:4:4` → `12`-col stack on `<1024px`.
- **States**: Loading (8 KPI skeletons + 6 chart card skeletons); Empty (zeroed KPIs `0` / `₹0.00` / `0%`, explicit empty-chart state `"No records in selected period"`); Error (`ErrorAlert` with retry); Success (live rendered data).
- **Approved API Mappings**: `GET /api/analytics/dashboard?months=6`.

---

## 4. Companies Page (`/companies`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| Workspace / Companies                                   [ + Add Company]|
| Companies                                                               |
|-------------------------------------------------------------------------|
| [Search by company name...] [Industry v] [Location v] [Size v] [Status v]
| [Sort: Intent Score (High-Low) v]                        [Reset filters]|
|-------------------------------------------------------------------------|
| Company         | Industry  | Location | Size   | Revenue  | Intent |...
|-----------------+-----------+----------+--------+----------+--------+---|
| Aurora Jewels   | Jewellery | Mumbai   | Large  | ₹45.00L  | [94 HI]|...
| Royal Gold Mfg  | Jewellery | Surat    | Medium | ₹28.50L  | [85 HI]|...
|-------------------------------------------------------------------------|
| Showing 1–10 of 42                                  [<] [1] [2] [3] [>] |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `PageHeader` (`+ Add Company` for Admin/Manager) → `FilterBar` (`SearchInput` debounced `350ms`, `Select[industry]`, `Select[location]`, `Select[size]`, `Select[status]`, `Select[sortBy/sortOrder]`, optional `Include Archived` toggle for Admin only) → `DataTable` → `Pagination` + `CompanyFormModal` + `AssignRepDialog` + `ConfirmArchiveDialog`.
- **Primary / Secondary Actions**: Primary: `+ Add Company` (Admin, Sales Manager); Row actions: `View Details` (Admin/Manager/Rep), `Edit` (Admin/Manager), `Assign Rep` (Admin/Manager), `Archive` (Admin only).
- **Required Fields & Table Columns**:
  - Table columns: `Company Name` (with `Website` sub-link), `Industry`, `Location`, `Size` (`Small`/`Medium`/`Large`), `Annual Revenue` (INR `₹` tabular), `Status` (`Prospect`/`Customer`/`Inactive`), `Intent Score` (`0–100` + band badge), `Assigned Rep` (omitted for Marketing Manager), `Created At` (IST), `Actions`.
  - Modal create/edit fields: `name`*, `website`, `industry`*, `location`*, `employeeCount`*, `annualRevenue` (INR)*, `size`*, `status`*, `assignedTo` (optional active rep). Never exposes editable `intentScore`.
- **Role-Based Visibility**: Admin (all + Archive); Sales Manager (team + unassigned, no Archive); Sales Rep (assigned only, read-only); Marketing Manager (read-only targeting summary columns only, no Detail link, no create/edit/assign/archive).
- **Interaction Behavior**: Debounced search + filter dropdowns reset `page=1` and call `GET /api/companies`; sort headers toggle `intentScore`/`annualRevenue`/`createdAt`.
- **Responsive Layout**: Full 9-col table on desktop; horizontal scroll container with sticky Company Name column on tablet; compact stacked cards on `<768px`.
- **States**: Loading (table skeleton); Empty (`"No companies found"` + `Reset filters`); Error (`ErrorAlert` + `403`/`400` validation binding); Success (toast on create/update/assign/archive).
- **Approved API Mappings**: `GET /api/companies`, `POST /api/companies`, `PUT /api/companies/:id`, `PATCH /api/companies/:id/assign`, `DELETE /api/companies/:id`, `GET /api/users/team-reps`.

---

## 5. Company Details Page (`/companies/:id`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| <- Companies / Aurora Jewels               [Edit] [Assign Rep] [Archive]|
| Aurora Jewels   [Customer]  [94 · High Intent]  Assigned: Asha Mehta    |
|-------------------------------------------------------------------------|
| +-----------------------------------+ +-------------------------------+ |
| | Account summary                   | | Buying intent breakdown (94)  | |
| | Website: aurorajewels.example     | | Homepage (+5)     x2  = 10    | |
| | Industry: Jewellery · Mumbai      | | Product (+10)     x2  = 20    | |
| | Size: Large (240 employees)       | | Pricing (+20)     x1  = 20    | |
| | Annual Revenue: ₹45,00,000        | | Brochure (+15)    x1  = 15    | |
| | Created (IST): 01 Dec 2026        | | Enquiry (+30)     x1  = 30    | |
| +-----------------------------------+ | Repeated (+10)    x1  = 10    | |
|                                       | Raw: 105 -> Capped: 94/100    | |
|                                       +-------------------------------+ |
| [Tab: Activity Timeline (8)] [Tab: Contacts (3)] [Tab: Leads (2)]       |
| +---------------------------------------------------------------------+ |
| | 08 Dec 2026, 17:40 IST · Contact Form Submission (+30)              | |
| | Page: /contact · [Simulated Demo Identity] · [Convert to Lead]      | |
| +---------------------------------------------------------------------+ |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `BackBreadcrumb` + `CompanyHeader` (`StatusBadge`, `IntentBadge`, action buttons) → `2-Column Overview` (`AccountSummaryCard`, `IntentBreakdownCard`) → `EntityTabs` (`ActivityTimeline`, `CompanyContactsTable`, `CompanyLeadsList`) + `ConvertEnquiryModal`.
- **Primary / Secondary Actions**: `Edit Company` (Admin/Manager), `Assign Rep` (Admin/Manager), `Archive` (Admin), `+ Add Contact` / `+ Create Lead` (Admin/Manager/assigned Rep), `Convert to Lead` on eligible `Contact Form Submission` activities (`CL-04`).
- **Required Fields & Columns**: Account 10 fields; `intentBreakdown` event counts + raw vs capped score; Contacts table (`Name`, `Designation`, `Email`, `Phone`); Leads list (`Title`, `Stage`, `INR Value`, `Assignee`); Activity timeline (`Event Type`, `Points`, `Visited Page`, `IST Timestamp`, `Session ID`, `Simulated Demo Identity` label when `isSimulatedIdentity === true`).
- **Role-Based Visibility**: Admin, Sales Manager (team/unassigned), Sales Rep (assigned only). **Marketing Manager denied (`403` route block per `UNC-RBAC-02`)**.
- **Interaction Behavior**: Tabs load or display associated records; `Convert to Lead` calls `POST /api/leads/from-enquiry/:activityId` (handles `409 ENQUIRY_ALREADY_CONVERTED` gracefully by linking to `existingLeadId`).
- **Responsive Layout**: `6:6` summary/breakdown grid on desktop → stacked vertically on tablet/mobile.
- **States**: Loading (summary + tab skeletons); Empty (`"No recorded website activities yet"`); Error (`404 NOT_FOUND`, `403 FORBIDDEN_SCOPE`); Success (toast on edit/assign/convert).
- **Approved API Mappings**: `GET /api/companies/:id`, `GET /api/companies/:id/intent`, `GET /api/activities?companyId=:id`, `POST /api/leads/from-enquiry/:activityId`.

---

## 6. Contacts Page (`/contacts`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| Workspace / Contacts                                    [ + Add Contact ]
| Contacts                                                                |
|-------------------------------------------------------------------------|
| [Search name, email, designation...]  [Filter by Company: All v]        |
|-------------------------------------------------------------------------|
| Name            | Designation       | Email              | Phone    | Co.
|-----------------+-------------------+--------------------+----------+---|
| Rahul Sharma    | CEO               | rahul@aurora.ex    | +91 98.. | Au.
|-------------------------------------------------------------------------|
| Showing 1–10 of 26                                     [<] [1] [2] [>]  |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `PageHeader` (`+ Add Contact`) → `FilterBar` (`SearchInput` debounced, `CompanySelect`) → `DataTable` → `Pagination` + `ContactFormModal` + `ConfirmDeleteDialog`.
- **Primary / Secondary Actions**: Primary: `+ Add Contact`; Row: `Edit`, `Delete` (Admin/Manager only).
- **Required Fields & Columns**: `firstName`*, `lastName`*, `email`* (unique per company), `phone`*, `designation`*, `companyId`* (`Company Name` link), `createdAt` (IST).
- **Role-Based Visibility**: Admin (all), Sales Manager (team/unassigned companies), Sales Rep (create/edit on assigned companies only; `Delete` hidden/`403` per `UNC-RBAC-03`), Marketing Manager (hidden/`403`).
- **Interaction Behavior**: Company dropdown filters `companyId`; search debounces `350ms`; delete checks `409 RESOURCE_IN_USE` if linked to Leads.
- **Responsive Layout**: Multi-column table desktop/tablet; contact cards on mobile.
- **States**: Loading (skeleton); Empty (`"No contacts recorded"`); Error (`409 DUPLICATE_CONTACT`, `409 RESOURCE_IN_USE`); Success (toast).
- **Approved API Mappings**: `GET /api/contacts`, `POST /api/contacts`, `PUT /api/contacts/:id`, `DELETE /api/contacts/:id`.

---

## 7. Leads Page (`/leads`) — Kanban & Table Views

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| Workspace / Leads               [ Kanban | Table ]       [ + New Lead ] |
| Leads pipeline                                                          |
|-------------------------------------------------------------------------|
| [Search leads...] [Stage: All v] [Assignee v] [Company v] [Campaign v]  |
|-------------------------------------------------------------------------|
| KANBAN VIEW (All 7 Official Stages — Horizontal Scroll + Keyboard Move) |
| +-------------+ +-------------+ +-------------+ +-------------+         |
| | New (3)     | | Contacted(2)| | Qualified(2)| | Proposal(1) | ... >   |
| | ₹6.50L      | | ₹4.00L      | | ₹8.00L      | | ₹12.00L     |         |
| |+-----------+| |+-----------+| |+-----------+| |+-----------+|         |
| ||ERP Rollout|| ||Multi-Store|| ||Hallmark || ||Factory ERP||         |
| ||Aurora Jwl || ||Royal Gold || ||Kundan Co  || ||Shree Gems ||         |
| ||₹3.50L     || ||₹2.20L     || ||₹5.00L     || ||₹12.00L    ||         |
| ||Move:[v]   || ||Move:[v]   || ||Move:[v]   || ||Move:[v]   ||         |
| |+-----------+| |+-----------+| |+-----------+| |+-----------+|         |
| +-------------+ +-------------+ +-------------+ +-------------+         |
| (Columns continue: Negotiation | Converted [Terminal] | Lost [Reopen*]) |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `PageHeader` (`ViewToggle[Kanban|Table]`, `+ New Lead`) → `FilterBar` → `LeadKanbanBoard` (7 columns) OR `LeadDataTable` + `LeadFormModal` + `LeadDetailSheet` (Notes + Follow-up Scheduler + Reassign).
- **All 7 Approved Stages & Transition Rules (`UD-07`, `DEC-035`)**:
  - Stages: `New` → (`Contacted`, `Qualified`, `Lost`); `Contacted` → (`Qualified`, `Proposal`, `Lost`); `Qualified` → (`Proposal`, `Negotiation`, `Lost`); `Proposal` → (`Negotiation`, `Converted`, `Lost`); `Negotiation` → (`Converted`, `Lost`); `Converted` → **Terminal (locked for all roles)**; `Lost` → **Reopenable to `Qualified` only by Admin or authorized team Sales Manager (`DEC-035`)** (terminal for Sales Rep).
- **Keyboard-Accessible Drag-and-Drop Alternative**: Every Kanban card includes an explicit `<select aria-label="Change lead stage">` (`Move to...`) populated **only** with legal next stages for the user's role, plus `Enter`/`Space` card detail sheet trigger.
- **Required Fields & Table Columns**: `title`*, `companyId`*, `contactId`* (filtered strictly to selected `companyId` per `CL-03`), `assignedTo`*, `status`*, `estimatedValue`* (INR `Decimal128 >= 0`), `campaignId` (optional), `nextFollowUpAt` (optional IST), `notes[]` (`text`, `createdBy`, `createdAt`).
- **Role-Based Visibility**: Admin (all); Sales Manager (team reps, dual-scope reassign `MP006-R02`, reopen `Lost`); Sales Rep (assigned leads only, self-assigned create on assigned companies, cannot reassign); Marketing Manager (hidden/`403`).
- **Interaction Behavior**: Selecting `companyId` in `LeadFormModal` dynamically queries `GET /api/contacts?companyId=...` to prevent `400 CONTACT_COMPANY_MISMATCH`.
- **Responsive Layout**: Kanban horizontally scrollable on desktop/tablet; defaults to compact **Table / Accordion Stage List** on `<768px` mobile.
- **States**: Loading (7-column or table skeleton); Empty (`"No leads in pipeline"`); Error (`400 INVALID_TRANSITION`, `400 CONTACT_COMPANY_MISMATCH`, `403 CROSS_TEAM_REASSIGN_DENIED`); Success (toast + instant pipeline refresh).
- **Approved API Mappings**: `GET /api/leads`, `GET /api/leads/:id`, `POST /api/leads`, `PUT /api/leads/:id`, `PATCH /api/leads/:id/assign`, `POST /api/leads/:id/notes`.

---

## 8. Campaigns Page (`/campaigns`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| Workspace / Campaigns                                  [ + New Campaign ]
| Marketing campaigns                                                     |
|-------------------------------------------------------------------------|
| [Filter Status: All | Draft | Active | Completed]                       |
|-------------------------------------------------------------------------|
| Campaign Name         | Targeting Criteria        | Window    | Status  |
|-----------------------+---------------------------+-----------+---------|
| Q4 Jewellery ERP Drive| Jewellery · India · >=60  | Dec 1–31  | Active  |
|                       | Sizes: Medium, Large      | 14 accts  |         |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `PageHeader` (`+ New Campaign`) → `FilterBar[status]` → `CampaignTable` + `CampaignBuilderModal` (`CriteriaForm` + live `MatchTargetCompanies` preview + multi-select `CampaignAccounts` checkboxes).
- **Primary / Secondary Actions**: `+ New Campaign`, `View Details`, `Edit`, `Activate`/`Complete`, `Archive/Delete`.
- **Required Fields & Columns**: `name`*, `description`*, `targetIndustry`*, `targetLocation`*, `targetCompanySizes[]` (`Small`/`Medium`/`Large`, `CL-02`), `minIntentScore`* (`0–100`), `startDate`*, `endDate`* (`>= startDate`), `status` (`Draft`/`Active`/`Completed`), `targetMetric` (`converted_leads`/`enquiries`), `targetGoal` (`>= 1`), `createdBy`.
- **Role-Based Visibility**: **Admin and Marketing Manager only** (`Sales Manager` & `Sales Rep` denied `403` and nav hidden).
- **Interaction Behavior**: Audience builder queries `GET /api/campaigns/target-companies` (showing PDF example defaults: `Jewellery`, `India`, `>= 60`, `Medium/Large`) so Marketing Manager can snapshot-select matching companies when creating the campaign.
- **Responsive Layout**: Table desktop/tablet; cards mobile.
- **States**: Loading (skeleton); Empty (`"No campaigns created"`); Error (`400` date range, `409 CAMPAIGN_COMPLETED`); Success (toast).
- **Approved API Mappings**: `GET /api/campaigns`, `GET /api/campaigns/target-companies`, `POST /api/campaigns`, `PUT /api/campaigns/:id`, `DELETE /api/campaigns/:id`.

---

## 9. Campaign Details Page (`/campaigns/:id`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| <- Campaigns / Q4 Jewellery ERP Drive        [Add Accounts] [Complete]  |
| Status: Active · Target: 5 Converted Leads (Reached: No) · Dec 1–31 IST |
|-------------------------------------------------------------------------|
| +---------------+ +---------------+ +---------------+ +---------------+ |
| | Targeted Cos  | | Contacts Tgt  | | Enquiries     | | Conv. Leads   | |
| | 14            | | 38            | | 6             | | 3 (12 attr.)  | |
| +---------------+ +---------------+ +---------------+ +---------------+ |
| | Campaign Conv. Rate: 25.0%      | Account Conv. Rate: 21.4%         | |
| +---------------------------------------------------------------------+ |
| Snapshot Companies (CampaignAccounts) — [Removal locked while Active]   |
| Company        | Industry  | Size   | Intent @ Select | Current Intent  |
| Aurora Jewels  | Jewellery | Large  | 75              | 94              |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `BackBreadcrumb` + `CampaignHeader` (`StatusBadge`, `TargetBadge`, lifecycle controls) → `CampaignMetricsStrip` (`totalTargetedCompanies`, `totalContactsTargeted`, `enquiries`, `totalAttributedLeads`, `convertedLeads`, `campaignConversionRate`, `accountConversionRate` per `DEC-033`) → `SnapshotAccountsTable` + `AddCampaignAccountsDialog`.
- **Primary / Secondary Actions**: `Add Accounts` (`Draft`/`Active` only), `Remove Account` (`Draft` only — disabled with lock icon once `Active` per `MP009-R03`), `Transition Status` (`Draft -> Active -> Completed`).
- **Role-Based Visibility**: **Admin and Marketing Manager only** (`403` for Sales roles).
- **Interaction Behavior**: Clearly labels simulated/demo-recorded campaign attribution (`REQ-M6-007`); displays lock tooltip explaining snapshot denominator protection (`409 CAMPAIGN_SNAPSHOT_LOCKED`).
- **Responsive Layout**: 4-col metrics → 2-col tablet → 1-col mobile.
- **States**: Loading; Empty (`"No snapshot companies added"`); Error (`409 CAMPAIGN_SNAPSHOT_LOCKED`, `409 CAMPAIGN_COMPLETED`); Success (toast).
- **Approved API Mappings**: `GET /api/campaigns/:id`, `PUT /api/campaigns/:id`, `POST /api/campaigns/:id/accounts`, `DELETE /api/campaigns/:id/accounts/:companyId`.

---

## 10. Tasks Page (`/tasks`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| Workspace / Tasks                                         [ + New Task ]|
| Follow-up tasks                                                         |
|-------------------------------------------------------------------------|
| [Status: All | Pending | In Progress | Completed | Overdue] [Assignee v]|
|-------------------------------------------------------------------------|
| Task Title               | Linked Entity     | Due (IST)      | Status  |
|--------------------------+-------------------+----------------+---------|
| Call Rahul on pricing    | Aurora Jewels     | 07 Dec 14:00   | Overdue!|
| Send ERP demo deck       | Lead: Factory ERP | 10 Dec 11:00   | Pending |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `PageHeader` (`+ New Task`) → `FilterBar` (`StatusTabs`, `AssigneeSelect` for Admin/Manager) → `TasksTable` (inline status select + `Mark Complete` button) + `TaskFormModal`.
- **Required Fields & Columns**: `title`*, `description`, `assignedTo`*, `companyId` or `leadId` (at least one required), `dueDate`* (IST input → UTC DB), `status` (`Pending`, `In Progress`, `Completed` persisted; **`Overdue`** computed dynamically when `status !== 'Completed' && dueDate < now` per `CL-05`), `completedAt`.
- **Role-Based Visibility**: Admin (all), Sales Manager (team + self, reassign dual-check, delete), Sales Rep (self-assigned only, self-assign create, update/complete only, delete hidden/`403`), Marketing Manager (hidden/`403`).
- **Interaction Behavior**: `Overdue` filter queries `GET /api/tasks?status=Overdue`; marking `Completed` clears `Overdue` badge immediately.
- **Responsive Layout**: Table desktop/tablet; task checklist cards mobile.
- **States**: Loading; Empty (`"No follow-up tasks due"`); Error (`400`, `403`); Success (toast).
- **Approved API Mappings**: `GET /api/tasks`, `POST /api/tasks`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`.

---

## 11. Notifications Page (`/notifications`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| Workspace / Notifications                          [ Mark all as read ] |
| Notifications                     [ Filter: All (12) | Unread (3) ]     |
|-------------------------------------------------------------------------|
| [!] HIGH_INTENT_COMPANY · Unread                         2 mins ago IST |
|     Aurora Jewels reached High Intent (94/100).       [Open Company ->] |
|-------------------------------------------------------------------------|
| [i] TASK_DUE_SOON · Read                                3 hours ago IST |
|     Task "Call Rahul on pricing" is due within 24h.      [Open Task ->] |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `PageHeader` (`Mark all as read`) → `UnreadFilterToggle` → `NotificationFeed` (`NotificationItem` with `TypeIcon`, `UnreadDot + "Unread"` text, IST timestamp, deep link from `entityType`/`entityId`, `Mark read` button) → `Pagination`.
- **All 5 Mandatory Triggers (`REQ-M8-003`)**: `HIGH_INTENT_COMPANY`, `LEAD_ASSIGNED`, `TASK_DUE_SOON`, `LEAD_STATUS_CHANGED`, `CAMPAIGN_TARGET_REACHED`.
- **Role-Based Visibility**: All 4 authenticated staff roles (`Self-only` `recipientId === currentUser._id`; cross-user IDs return `404`).
- **Interaction Behavior**: Real-time `notification:new` Socket.IO events prepend to feed + update bell badge; Socket.IO `connect`/`reconnect` triggers `GET /api/notifications` reconciliation (`VER-03`).
- **Responsive Layout**: Single-column `max-w-3xl` readable stream across all viewports.
- **States**: Loading (list skeletons); Empty (`"You're all caught up"`); Error (`ErrorAlert` + retry); Success (badge decrements immediately on read).
- **Approved API Mappings**: `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, Socket.IO `notification:new`.

---

## 12. User Management Page (`/user-management`) — Admin + System Settings (`DEC-017`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| Workspace / Administration                              [ + Create User ]
| User management                                                         |
| [ Tab: Staff Directory ]   [ Tab: System Settings ]                     |
|-------------------------------------------------------------------------|
| STAFF DIRECTORY TAB: [Search...] [Role v] [Status: Active/Inactive v]   |
| Name        | Email               | Role        | Manager   | Status    |
| Asha Mehta  | asha@marketpulse.ex | Sales Rep   | Vikram R. | Active    |
|-------------------------------------------------------------------------|
| SYSTEM SETTINGS TAB (DEC-017 / CL-01 — Contained in this page):         |
| Organization Name: [ MarketPulse Jewellery ERP              ]           |
| Reminder Window (Hours, 1–168): [ 24 ]              [ Save Settings ]   |
| Baseline Intent Scoring Rules (Immutable Read-Only Reference Table)     |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `PageHeader` (`+ Create User`) → `AdminTabs` (`UsersTab`: `FilterBar` + `UserTable` + `Pagination` + `UserFormModal`; `SettingsTab`: `SystemSettingsForm` + `ReadOnlyScoringTable`).
- **Primary / Secondary Actions**: `+ Create User`, `Edit User` (including Admin-controlled `email`, `role`, `managerId`, `isActive`), `Delete User`, `Save Settings`.
- **Required Fields**:
  - User: `name`, `email` (`UNC-RBAC-05`), `password` (create only), `role` (4 internal roles), `managerId` (required/enabled only when `role === 'Sales Representative'`), `phone`, `isActive`.
  - Settings (`CL-01`): `organizationName` (`2..100`), `reminderWindowHours` (`1..168` int), plus read-only official baseline weights (`+5/+10/+20/+15/+30/+10`).
- **Role-Based Visibility**: **Admin only** (`403` and nav hidden for all other roles).
- **Interaction Behavior**: Deactivating/demoting/deleting the last active Admin returns `409 LAST_ADMIN_LOCKOUT` with clear error banner; changing role/email/status revokes all target user sessions (`MP006-R01`).
- **Responsive Layout**: Tabbed desktop/tablet; stacked cards on mobile.
- **States**: Loading; Empty; Error (`409 LAST_ADMIN_LOCKOUT`, `409 RESOURCE_IN_USE`, `409 DUPLICATE_EMAIL`); Success (toast).
- **Approved API Mappings**: `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:id`, `GET/PUT /api/users/settings`.

---

## 13. Profile Page (`/profile`)

### Visual Wireframe
```text
+-------------------------------------------------------------------------+
| Workspace / Profile                                                     |
| My profile                                                              |
|-------------------------------------------------------------------------|
| +-----------------------------------+ +-------------------------------+ |
| | Personal details                  | | Security & password           | |
| | Name *   [ Vikram Rao           ] | | Current password *            | |
| | Phone    [ +91 98200 11223      ] | | [ ••••••••••••              ] | |
| | Email    vikram@mp.ex (Admin-only)| | New password * (8–72 chars)   | |
| | Role     Sales Manager (Read-only)| | [ ••••••••••••              ] | |
| | Status   Active                   | | Confirm new password *        | |
| |                  [ Save Profile ] | | [ ••••••••••••              ] | |
| +-----------------------------------+ | Note: Signs out all sessions. | |
|                                       | [ Update Password ]           | |
|                                       | [ Sign out all devices ]      | |
|                                       +-------------------------------+ |
+-------------------------------------------------------------------------+
```
- **Component Hierarchy**: `PageHeader` → `TwoColumnGrid` (`ProfileDetailsCard`: `ProfileForm` + `ReadOnlyAccountMeta`; `SecurityCard`: `ChangePasswordForm` + `LogoutAllButton`).
- **Required Fields**: Editable: `name`*, `phone` (`DEC-018` / `CL-07`). Read-only: `email` (`UNC-RBAC-05`), `role`, `isActive`, `managerId` (if Sales Rep). Password form: `currentPassword`*, `newPassword`* (`8–72`), `confirmNewPassword`*.
- **Role-Based Visibility**: All 4 authenticated staff roles (`Self-only`).
- **Interaction Behavior**: `Update Password` revokes **all** `Users.sessions` and disconnects all sockets (`MP006-R01`), clears `sessionStorage`, and redirects to `/login` with confirmation banner. `Sign out all devices` calls `POST /api/auth/logout-all`.
- **Responsive Layout**: `2`-col desktop → stacked `1`-col tablet/mobile.
- **States**: Loading (form skeleton / button spinner); Error (`401` wrong current password, `400` validation); Success (toast on profile save; redirect on password change).
- **Approved API Mappings**: `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`, `POST /api/auth/logout-all`.
