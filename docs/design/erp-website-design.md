# JewelERP — Public Demonstration Website Design (`MP-012`)

**Document ID**: `MP-012-ERP`  
**Task**: `MP-012 — ERP Demonstration Website Design` (Phase 03 — Batch 03-A)  
**Primary Requirements Authority**: `PROJECT DOCUMENTATION.docx.pdf` (§2, §6 Module 4–5, §7, §10, §13 Milestone 1, local-only per `DEC-003`)  
**Supporting Baseline**: `docs/architecture/high-level-design.md`, `docs/architecture/low-level-design.md`, `docs/architecture/api-design.md`, `docs/architecture/business-logic-design.md`  
**Status**: `Review Pending`

> [!IMPORTANT]
> **Educational Demonstration Notice (`REQ-M4-009`, `DEC-022`)**: **JewelERP** is a fictional Jewellery ERP software vendor created strictly for the MarketPulse educational project. All simulated demo companies (`isDemoCompany: true`), brochure assets, and visitor-to-company associations are explicitly labeled **"Simulated Demo Identity"** in the UI. The design contains **zero fabricated customer testimonials, zero invented partner logos, and zero false commercial adoption statistics**.

---

## 1. Visual Distinction & Luxury Editorial Identity

To keep the public product showcase visually distinct from the monochrome internal MarketPulse CRM (`MP-010`), **JewelERP** adopts a warm atelier editorial palette inspired by fine goldsmithing and precision ERP craft:

### 1.1 Color Tokens (Preserved & Contrast-Verified)

| Token | Hex | Contrast & Usage |
|---|---:|---|
| **Obsidian** | `#171815` | Primary ink on Ivory (`15.6:1` AA/AAA), dark editorial feature bands, primary dark buttons (`#F7F4ED` text). |
| **Champagne Gold** | `#C5A572` | Editorial rule accents, active step numerals, refined keyline highlights, gold badge accents on Obsidian (`7.1:1` against `#171815`; paired with `#171815` text when used as light badge/CTA fill -> `8.3:1`). |
| **Ivory** | `#F7F4ED` | Primary warm paper canvas across Home, Product, Pricing, About, Contact. |
| **Stone** | `#D8D2C6` | Hairline editorial borders (`1px solid #D8D2C6`), secondary card backgrounds (`#EFECE4` tint), subtle dividers. |
| **Muted Atelier Ink** | `#5C584F` | Secondary editorial copy on Ivory (`6.1:1` AA), captions, form hints. |

### 1.2 Typography & Editorial Composition

- **Display Serif (Proposed)**: `'Cormorant Garamond', Georgia, 'Times New Roman', serif` (weight `500`–`600`, tight `-0.02em` tracking) for hero headlines, section titles, and tier headings (`40px–56px` desktop hero, `28px–36px` section heads). *(Font adoption/loading via Google Fonts or self-hosted `.woff2` remains subject to final visual approval in `MP-015`/`MP-032`.)*
- **Functional UI Sans**: `'Inter', -apple-system, BlinkMacSystemFont, sans-serif` (`15px–16px` body, `tabular-nums` for INR `₹` pricing tiers, form labels, buttons, and demo identity bar).
- **Imagery & Composition**: Generous vertical whitespace (`72px–96px` section rhythm), asymmetrical `2`-column editorial grids (`1px` Stone hairlines instead of heavy drop shadows), and bespoke jewellery manufacturing visuals (bullion purity ledger, karigar bench tracking, CAD/casting batch tolerances, hallmarking compliance) rendered via curated photography or clean SVG architectural schematics.

---

## 2. Lightweight Motion & Interaction References

Selected strictly from `Magic UI`, `Aceternity UI`, `React Bits`, and `oso95/scroll-world` without heavy 3D engines, WebGL, or bloated animation runtimes:

1. **Scroll-Choreographed Section Reveals (`oso95/scroll-world` principle + CSS / `IntersectionObserver`)**: Each manufacturing workflow stage (Bullion Intake → Karigar Issue → Loss & Purity Reconciliation → Hallmark & Retail Dispatch) fades/translates `12px` over `220ms` as it enters the viewport (`prefers-reduced-motion` disables motion cleanly).
2. **Subtle Hairline Border & Gold Shimmer (`Magic UI` / `React Bits` inspiration)**: CSS-only `1px` Champagne Gold (`#C5A572`) border transition on pricing tier selection and primary `Download Brochure` CTA.
3. **Interactive Editorial Feature Switcher (`Aceternity UI` tab/card inspiration)**: Clean tab switcher in the Product module showcase (Manufacturing, Inventory & Bullion, Wholesale & B2B, Retail POS & Hallmarking) updating specification details without page reload.

---

## 3. Page-by-Page Architecture (`5` Pages + Brochure + Demo Switcher)

### Shared Chrome (`DemoLayout.jsx`)
- **Top Educational Demo Strip (`DemoIdentityBar.jsx`)**: Persistent slim Obsidian (`#171815`) bar at the very top:
  - Left: Badge `EDUCATIONAL DEMO · SIMULATED IDENTITY` (`#C5A572` border).
  - Center/Right: `Simulated Visitor Company:` dropdown populated from `GET /api/activities/demo-companies` (`Aurum Jewels Demo`, `Royal Gold Manufacturing Demo`, etc., showing `displayName` + `industry` — never private CRM `_id`s) + `Reset Visitor Session` button (calls `POST /api/activities/demo-session` with `{ rotateVisitor: true }`).
- **Editorial Header (`#F7F4ED` with `1px` `#D8D2C6` bottom hairline)**: `JewelERP` serif wordmark + nav links (`Home`, `Product`, `Pricing`, `About`, `Contact`) + right-side `Download Brochure` button & `Book Demo` CTA.
- **Footer**: Honest educational disclaimer (`MarketPulse Educational B2B Demonstration — Simulated company switching is for ABM intent-scoring evaluation only; no commercial IP tracking is performed`), navigation links, and brochure download link.

### 3.1 Home Page (`/`)
- **Wireframe Composition**:
  1. **Editorial Hero**: Left `7` cols — eyebrow `JEWELLERY MANUFACTURING & RETAIL ERP`, display serif H1 (`"Precision control from bullion vault to retail showcase."`), concise subtitle, primary CTA `Explore Modules` (`/product`) + secondary `Download Brochure` (`BrochureDownloadButton`). Right `5` cols — clean Obsidian showcase panel displaying structured purity/carat/batch tolerance metrics (`22K / 18K`, `HUID Ready`, `Karigar Wastage %`) in `tabular-nums`.
  2. **Operational Pillars (`3`-Column Stone-Bordered Grid)**: `01 Karigar & Melting Loss Tracking`, `02 Multi-Branch Bullion & Stone Ledger`, `03 GST, HUID & Hallmark Compliance`.
  3. **Scroll Storytelling Strip**: 4-step horizontal/vertical manufacturing flow (`Design & CAD` → `Casting & Bench` → `QC & Hallmarking` → `B2B & Retail Billing`).
  4. **Brochure Callout Band (Obsidian `#171815`)**: Direct `Download Jewellery ERP Brochure (PDF)` action (`+15` intent points).
- **Tracking Event**: Emits `Homepage Visit` (`+5`) on mount via `POST /api/activities`.

### 3.2 Product Page (`/product`)
- **Wireframe Composition**:
  1. **Product Header**: Display title `"Built for manufacturers, wholesalers, and multi-store jewellers."`
  2. **Interactive Module Explorer (4 Tabs)**:
     - *Manufacturing & Karigar Bench*: Job-card issue/return weights, stone setting tolerances, recoverable dust/loss tracking.
     - *Bullion & Diamond Inventory*: Lot-level carat/clarity grading, barcode/RFID tag ledger, branch transfers.
     - *Wholesale & B2B Orders*: Customer metal-rate locking, approval memos, agent commission tracking.
     - *Retail POS & Compliance*: HUID/BIS hallmark validation, old-gold exchange valuation, GST invoicing.
  3. **Mid-Page Brochure Strip**: `BrochureDownloadButton` (`jewellery-erp-brochure.pdf`).
- **Tracking Event**: Emits `Product Page Visit` (`+10`) on mount.

### 3.3 Pricing Page (`/pricing`)
- **Wireframe Composition**:
  1. **Editorial Header**: `"Transparent licensing in INR (₹) for every workshop scale."` + illustrative educational pricing note.
  2. **Three Structured Tiers (Monochrome Ivory/Obsidian Cards, Champagne Gold Border on Recommended Mid Tier)**:
     - **Atelier (Small)**: `₹14,999 / month` — Single showroom or workshop, up to 10 users, GST + HUID billing.
     - **Bullion Pro (Medium — Highlighted `#171815` card)**: `₹34,999 / month` — Multi-branch inventory, Karigar job-work loss ledger, B2B wholesale portal.
     - **Enterprise Foundry (Large)**: `Custom INR Quote` — Dedicated factory MES integration, multi-entity consolidation, priority onboarding.
  3. **Comparison Table** & **CTA Strip**: Links to `/contact` (`Request Custom Quote`) and `Download Brochure`.
- **Tracking Event**: Emits `Pricing Page Visit` (`+20`) on mount.

### 3.4 About Page (`/about`)
- **Wireframe Composition**:
  1. **Editorial Story**: Explains JewelERP's fictional domain purpose within MarketPulse (`PDF §2`) — addressing manual ledger errors, unmonitored karigar metal loss, and disconnected showroom stock.
  2. **Engineering Principles (`2×2` Grid)**: Accuracy, Auditability, Role Security, Indian Jewellery Compliance.
  3. **Explicit Educational Disclosure**: States clearly that JewelERP is an educational demonstration companion app with no fabricated customer logos, endorsements, or commercial revenue claims.
- **Tracking Event**: Updates session activity (`lastActivityAt`); if returning after `> 30` minutes inactivity, triggers `Repeated Visit` (`+10`) before navigation.

### 3.5 Contact Page (`/contact`) & Demo Association Form
- **Wireframe Composition**:
  1. **Left Column (`5` cols)**: Demo enquiry instructions + **Demo Company Association Control** (allows visitor to select/confirm a simulated demo company from `GET /api/activities/demo-companies` if currently unlinked, calling `POST /api/activities/link-visitor` with `Simulated Demo Identity` disclosure).
  2. **Right Column (`7` cols)**: Validated `EnquiryForm`:
     - `Full Name`* (`enquiryName`, 2–100 chars)
     - `Work Email`* (`enquiryEmail`, valid email)
     - `Phone` (`enquiryPhone`, optional, minimal data per `REQ-M4-008`)
     - `Business Focus / Message`* (`enquiryMessage`, 10–1000 chars)
     - `Simulated Demo Company` (`publicCompanyKey`, synced with `DemoIdentityBar` or selectable here)
     - Submit CTA: `Submit Enquiry` (`+30` intent points).
- **Tracking Event**: Form submit sends `Contact Form Submission` (`+30`) via `POST /api/activities` with validated minimal `metadata` (`REQ-M4-008`).

### 3.6 Functional Brochure Download (`BrochureDownloadButton.jsx`)
- Serves static asset `demo-website/public/jewellery-erp-brochure.pdf` directly via client download anchor (avoiding Render ephemeral disk issues per `VER-03`), while simultaneously dispatching `Brochure Download` (`+15`) to `POST /api/activities` with a fresh `eventId` UUID.

---

## 4. Tracking Event & Pipeline 2 API Contract Mapping

All tracking uses **Pipeline 2** public ingestion (`docs/architecture/api-design.md` §3.5) with **zero staff JWT** and **zero private CRM directory access**:

| # | Trigger / User Action | Official Event Type (`REQ-M4-003`) | Points (`REQ-M5-001`) | API Endpoint & Payload Highlights |
|---:|---|---|---:|---|
| 1 | Initial load / `DemoIdentityBar` reset | *(Session Bootstrap)* | `0` | `POST /api/activities/demo-session` → `{ visitorId, visitorToken (HMAC), sessionId, isSimulatedDemo: true }`; `GET /api/activities/demo-companies` → `{ publicCompanyKey, displayName, industry, location }` |
| 2 | Open `/` (`HomePage`) | `Homepage Visit` | `+5` | `POST /api/activities` (`eventId` UUID v4, `visitorId`, `visitorToken`, `sessionId`, `eventType: 'Homepage Visit'`, `visitedPage: '/'`, optional `publicCompanyKey`, optional `campaignId`) |
| 3 | Open `/product` (`ProductPage`) | `Product Page Visit` | `+10` | `POST /api/activities` (`eventType: 'Product Page Visit'`, `visitedPage: '/product'`) |
| 4 | Open `/pricing` (`PricingPage`) | `Pricing Page Visit` | `+20` | `POST /api/activities` (`eventType: 'Pricing Page Visit'`, `visitedPage: '/pricing'`) |
| 5 | Click `Download Brochure` | `Brochure Download` | `+15` | Triggers PDF download + `POST /api/activities` (`eventType: 'Brochure Download'`, `metadata: { brochureName: 'jewellery-erp-brochure.pdf' }`) |
| 6 | Submit Contact `EnquiryForm` | `Contact Form Submission` | `+30` | `POST /api/activities` (`eventType: 'Contact Form Submission'`, `visitedPage: '/contact'`, `metadata: { enquiryName, enquiryEmail, enquiryPhone?, enquiryMessage }`) |
| 7 | Return after `> 30` min inactivity (`UD-05`) | `Repeated Visit` | `+10` | Rotates `sessionId` locally and posts `POST /api/activities` (`eventType: 'Repeated Visit'`) with a **new** `eventId` UUID before posting the newly visited page |
| 8 | Associate unlinked visitor to demo company | *(Retroactive Linking)* | Recomputes | `POST /api/activities/link-visitor` (`{ visitorId, visitorToken, publicCompanyKey }`) — atomic binding (`SAFE-01`), anti-relinking (`409 VISITOR_RELINK_FORBIDDEN`), preserves immutable event fingerprint (`SAFE-02`) |

### Security & Integrity Guarantees Preserved
1. **No Raw `companyId` or Client Scores**: `demo-website/` sends only `publicCompanyKey` and never sends `intentScore` or point weights (`REQ-M5-006`, `MP008-R01`).
2. **HMAC `visitorToken` & Anti-Relinking**: Switching simulated companies in `DemoIdentityBar` calls `POST /api/activities/demo-session` (`rotateVisitor: true`) so mid-session company swaps never corrupt existing visitor streams (`409 VISITOR_COMPANY_CONFLICT` / `409 VISITOR_RELINK_FORBIDDEN`).
3. **Minimal PII (`REQ-M4-008`)**: Enquiry metadata collects only name, email, optional phone, and message; browsing events collect zero personal PII.
4. **Non-Blocking Resilience (`VER-03`)**: Tracking calls never block page rendering or brochure downloads if Render is cold-starting; network retries reuse the exact `eventId` UUID (`UD-06`).
