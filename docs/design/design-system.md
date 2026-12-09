# MarketPulse — Design System Specification (`MP-010`)

**Document ID**: `MP-010-DS`  
**Task**: `MP-010 — Design System` (Phase 03 — Batch 03-A)  
**Primary Requirements Authority**: `PROJECT DOCUMENTATION.docx.pdf` (§7, §10, §11, §13 Milestone 1, local-only per `DEC-003`)  
**Supporting Governance & Architecture**: `AGENT.md`, `PROJECT.md`, `docs/AUDIT.md`, `docs/progress.md`, `docs/requirements-traceability.md`, `docs/architecture/high-level-design.md`, `docs/architecture/low-level-design.md`, `docs/architecture/role-permission-matrix.md`, `docs/architecture/api-design.md`, `docs/architecture/business-logic-design.md`  
**Supersedes**: Earlier exploratory indigo, forest-green, and lime-accent color proposals  
**Status**: `Review Pending` (Monochrome and neutral gray-accent direction approved for Phase 03 planning; exact accessibility-adjusted tokens and additional UI library adoption remain subject to final visual review and developer approval)

---

## 1. Visual Reference Analysis & Supporting Research Findings

### 1.1 Primary Visual Reference Analysis (Uploaded AI CRM Dashboard UX/UI Case)

Direct visual inspection of the attached monochrome MarketPulse dashboard concept (`media_1796735163006_4843230c.png`) establishes eight structural and aesthetic pillars that govern the private MarketPulse workspace:

1. **Achromatic Precision & Layered Surfaces**: A quiet neutral off-white canvas (`#F5F5F5`) frames crisp white (`#FFFFFF`) elevated work cards separated by hairline `1px` borders (`#E5E5E5`) rather than heavy drop shadows or saturated gradients.
2. **Floating Icon-Based Navigation Rail**: A detached, vertical white rail sits on the left margin with concentric outer rounding, housing a high-contrast near-black brand mark at the top, stacked square icon buttons (with solid `#141414` fill + white stroke for the active route and hairline-bordered `#FFFFFF` tiles for inactive routes), and a compact circular user avatar anchor at the bottom.
3. **Minimal Top Header**: A single low-profile utility bar aligns the lowercase `marketpulse.` wordmark on the left, a centered/balanced pill-free rectangular search field (`Search companies...`) with `6px` corners, and compact right-aligned utility controls (notification trigger, theme switch, and profile avatar).
4. **Restrained Editorial Header Hierarchy**: A muted breadcrumb (`Workspace / Overview`), crisp medium-weight heading (`Account overview` around `24px–26px`, never oversized `40px+` hero type), concise one-line helper copy (`Monitor buying signals and sales performance.`), and a single right-aligned dark graphite primary CTA (`+ Add Company`).
5. **Compact Tabular KPI Strip**: Clean rectangular stat cards with muted uppercase/sentence-case labels over bold `tabular-nums` values (`128`, `84`, `18`, `₹12.4L`) without decorative icons, sparklines, or fake percentage deltas.
6. **Asymmetric Information-Rich Analytics Grid**: A wider primary chart panel (~62% width) paired with a narrower summary panel (~38% width) — avoiding repetitive uniform bento grids — using pure monochrome bar series (`#141414` vs `#A3A3A3`) and segmented donut rings (`#141414`, `#525252`, `#E5E5E5`) with direct numeric center callouts and right-aligned legends.
7. **Structured Data & Priority Rows**: Full-width lower list (`Priority accounts`) pairing account names, inline horizontal monochrome progress bars on subtle `#E5E5E5` tracks, right-aligned tabular scores (`94`, `85`), and clear text band classifications (`High intent`).
8. **Light/Dark Theme Parity**: A clean polarity inversion between graphite-on-ivory-gray light mode and silver-on-obsidian dark mode, maintaining crisp border separation in both modes.

### 1.2 Original MarketPulse Adaptation (No Reference Cloning)

MarketPulse adapts this design language into an original B2B Jewellery-ERP intelligence platform rather than cloning portfolio mockups:
- **Real Domain Modules**: Navigation maps strictly to MarketPulse's approved modules and 13 pages (`Dashboard`, `Companies`, `Contacts`, `Leads`, `Campaigns`, `Tasks`, `Notifications`, `User Management`, `Profile`).
- **Complete M7 Analytics**: Expands the 4-KPI reference strip cleanly into a structured 8-KPI overview (two balanced 4-card rows or role-filtered KPI grid) and includes all six mandatory M7 charts with distinct monochrome encodings.
- **Role-Aware Controls**: Adapts visible routes, actions, and KPIs across `Admin`, `Sales Manager`, `Sales Representative`, and `Marketing Manager` (`docs/architecture/role-permission-matrix.md`).
- **Honest Data Provenance**: Displays INR (`₹`), IST (`Asia/Kolkata`) timestamps, and explicit `Simulated Demo Identity` labels on demo-originated visitor timelines.

### 1.3 Supporting Design Research & Compatibility Assessment

Research conducted across the five reference skill repositories and five React component ecosystems (without installing dependencies or running external scripts during Phase 03):

| Source / Reference | Key Principles Extracted for MarketPulse & JewelERP | License & Vite/JS Compatibility Assessment | Adoption Recommendation |
|---|---|---|---|
| **`jakubkrehel/skills`** | Modular interface craft (`better-*` skills): concentric border radii (`outer = inner + padding`), optical alignment, crisp monochrome typography, `tabular-nums`, controlled shadows, and multi-state stress-testing (`interface-review` / `break`). | Design methodology (no runtime dependency). | **Adopt principles** across all MarketPulse tokens, rail geometry, and component states. |
| **`nutlope/hallmark`** | Anti-AI-slop discipline: structured pre-flight layout hierarchy, rejection of generic SaaS purple/blue gradients, excessive pill badges, glowing CTAs, and repetitive bento cards. | Design methodology / lint rules (no runtime dependency). | **Adopt principles** as mandatory anti-generic design guardrails (`§1.4`). |
| **`leonxlnx/taste-skill`** | High-craft product art direction, strict visual restraint, reference-driven proportioning, and layout discipline matching modern enterprise tools. | Design methodology (no runtime dependency). | **Adopt principles** for dashboard composition and typography hierarchy. |
| **`nextlevelbuilder/ui-ux-pro-max-skill`** | Industry-aligned color/font pairing, chart-type matching (bar, horizontal bar, line, donut), and WCAG contrast & UX checklists. | Design methodology (no runtime dependency). | **Adopt principles** for M7 chart selection and accessibility checks. |
| **`oso95/scroll-world`** | Scroll-choreographed storytelling transitions without heavy live 3D/WebGL engines. | Design methodology (no runtime dependency). | **Selectively apply** lightweight CSS/IntersectionObserver scroll storytelling to **JewelERP** (`MP-012`) only; excluded from MarketPulse CRM. |
| **`shadcn/ui`** (`ui.shadcn.com`) | Copy-owned accessible UI primitives built on Radix UI + Tailwind CSS + `class-variance-authority` + `clsx` + `tailwind-merge`. | **MIT License** (Radix UI: MIT; Tailwind: MIT; Lucide: ISC). Supports **JavaScript + Vite** via `jsconfig.json` `@/*` alias and `vite.config.js` `resolve.alias`. | **Recommended Core Foundation** for `frontend/` (`MP-015`/`MP-016`), heavily customized to MarketPulse monochrome tokens. |
| **`Magic UI`** (`magicui.design`) | Subtle landing-page reveal/shimmer/marquee primitives compatible with shadcn/Tailwind. | Free tier: **MIT License** (Pro tier paid/non-redistributable). Copy-paste into JS/Vite; typically requires `motion` (`framer-motion`) or CSS adaptation. | **Selective JewelERP Inspiration Only** (CSS-first or optional free MIT snippets; do not install paid Pro tier or add to MarketPulse CRM). |
| **`Aceternity UI`** (`ui.aceternity.com`) | Editorial hero/bento/spotlight landing interactions. | Free components free for end products (no redistribution; Pro paid). Often relies on `framer-motion` + Tailwind. | **Selective JewelERP Inspiration Only**; avoid heavy motion bundles or dark-glass gimmicks. |
| **`React Bits`** (`reactbits.dev`) | Lightweight animated text/surface components supporting Tailwind CSS or plain CSS with Vite. | Free tier: **MIT + Commons Clause** (free for personal/commercial end products, no component resale). | **Selective JewelERP Inspiration Only** (prefer CSS-only or minimal React patterns without heavy dependencies). |
| **`21st.dev`** | Community-contributed React/Tailwind components (mostly MIT; free tier copy limit). | Individual snippets typically **MIT License**; varies per author (`framer-motion`, Radix, etc.). | **Reference Only** for pattern ideas; avoid ad-hoc third-party micro-dependencies. |

> [!NOTE]
> **Dependency Governance (`VER-01`, `DEC-012`)**: All package installations (`tailwindcss`, `lucide-react`, `recharts`, `clsx`, `tailwind-merge`, `class-variance-authority`, and selected `@radix-ui/react-*` primitives) remain deferred to `MP-015` (Frontend Initialization) and subject to Node.js `v24.12.0` compatibility verification and final developer approval.

---

## 2. MarketPulse Monochrome Visual Identity & Design Tokens

### 2.1 Brand Accent Policy (Strict Monochrome)

- **Light Mode Brand Accent**: Graphite gray (`#525252`) paired with near-black primary actions (`#141414`).
- **Dark Mode Brand Accent**: Silver gray (`#A3A3A3`) paired with light neutral primary actions (`#F5F5F5`).
- **Prohibited Brand Colors**: Indigo, purple, violet, cobalt blue, neon lime, teal, and colorful multi-stop SaaS gradients are strictly prohibited as brand accents, button fills, active navigation highlights, or decorative card headers.
- **Controlled Semantic Colors**: Emerald, amber, and crimson are reserved **exclusively** for functional status feedback (success confirmation, warning/medium alert, error/destructive action, computed `Overdue` task alert, and buying-intent band reinforcement). Semantic colors must never serve as decorative accents and must never be the sole carrier of meaning.

### 2.2 Complete Light Mode & Dark Mode Semantic Tokens

The token table below preserves the developer-approved baseline tokens and documents targeted WCAG AA accessibility refinements (`>= 4.5:1` normal text, `>= 3:1` UI components/borders/large text). Tokens marked *(AA Refined)* are flagged for final visual approval.

| Semantic Token | CSS Custom Property | Light Mode Value | Light Contrast Notes | Dark Mode Value | Dark Contrast Notes | Usage |
|---|---|---:|---|---:|---|---|
| **Canvas** | `--mp-bg-canvas` | `#F5F5F5` | Base page background | `#101010` | Base page background | App shell & page canvas |
| **Surface** | `--mp-bg-surface` | `#FFFFFF` | Card/rail/table container | `#191919` | Card/rail/table container | Cards, floating rail, header, tables |
| **Elevated Surface** | `--mp-bg-elevated` | `#FAFAFA` | Subtle recessed/header strip | `#242424` | Modals, dropdowns, popovers | Table headers, drawers, popovers |
| **Hover Surface** | `--mp-bg-hover` | `#F0F0F0` | Distinct hover state over `#FFFFFF` | `#262626` | Distinct hover state over `#191919` | Table row hover, menu item hover |
| **Selected Surface** | `--mp-bg-selected` | `#E5E5E5` | Selected row/tab background | `#333333` | Selected row/tab background | Selected table rows, active list items |
| **Primary Action Fill** | `--mp-primary` | `#141414` | `18.4:1` with `#FFFFFF` text | `#F5F5F5` | `16.9:1` with `#141414` text | Primary CTA buttons, active rail tile |
| **Primary Action Hover** | `--mp-primary-hover` | `#2E2E2E` | `13.6:1` with `#FFFFFF` text | `#E0E0E0` | `14.1:1` with `#141414` text | Primary CTA hover |
| **Primary Action Foreground** | `--mp-primary-fg` | `#FFFFFF` | Text/icon on `#141414` | `#141414` | Text/icon on `#F5F5F5` | Primary CTA text & active nav icon |
| **Brand Accent** | `--mp-accent` | `#525252` | `7.7:1` on `#FFFFFF` | `#A3A3A3` | `7.0:1` on `#191919` | Secondary emphasis, focus indicators, chart secondary |
| **Primary Text** | `--mp-text-primary` | `#171717` | `17.9:1` on `#FFFFFF` / `16.4:1` on `#F5F5F5` | `#F5F5F5` | `16.9:1` on `#191919` | Headings, KPI figures, body text |
| **Secondary Text (Surface)** | `--mp-text-secondary` | `#525252` | `7.7:1` on `#FFFFFF` (passes AA) | `#D4D4D4` | `12.6:1` on `#191919` (passes AA) | Card subtitles, metadata, chart descriptions |
| **Muted Text** | `--mp-text-muted` / `--mp-text-muted-canvas` | `#737373` *(surface)* / `#666666` *(canvas)* | `4.74:1` on `#FFFFFF` / `5.25:1` on `#F5F5F5` | `#A3A3A3` | `7.0:1` on `#191919` / `7.4:1` on `#101010` | Breadcrumbs, helper text, placeholders |
| **Disabled Text** | `--mp-text-disabled` | `#A3A3A3` | Visually muted + `cursor: not-allowed` | `#525252` | Visually muted + `cursor: not-allowed` | Disabled inputs & inactive controls |
| **Border (Default)** | `--mp-border` | `#E5E5E5` | Hairline container divider | `#303030` | Hairline container divider | Cards, tables, rail border |
| **Border (Input / Interactive)** *(AA Refined)* | `--mp-border-strong` | `#A3A3A3` *(or `#737373` focus)* | `>= 2.5:1` / `4.74:1` interactive edge vs `#FFFFFF` | `#525252` | Clear edge against `#191919` | Input fields, checkboxes, secondary buttons |
| **Focus Ring** | `--mp-focus-ring` | `#141414` (`2px` solid + `2px` offset `#FFFFFF`) | High-visibility keyboard ring | `#E5E5E5` (`2px` solid + `2px` offset `#101010`) | High-visibility keyboard ring | `:focus-visible` across all interactive nodes |
| **Chart Series 1..5** | `--mp-chart-1..5` | `#141414`, `#525252`, `#737373`, `#A3A3A3`, `#D4D4D4` | Distinct luminance steps + stroke/pattern | `#F5F5F5`, `#B8B8B8`, `#8A8A8A`, `#5C5C5C`, `#3D3D3D` | Distinct luminance steps + stroke/pattern | All 6 Recharts visualizations |

### 2.3 Controlled Semantic Status Tokens & Buying-Intent Bands

Status and intent are **always** communicated with **text label + icon/shape + tonal contrast** (never color alone):

| Semantic State / Intent Band | Light Surface / Border / Text | Dark Surface / Border / Text | Mandatory Non-Color Indicator |
|---|---|---|---|
| **Success / Converted / Completed / Active** | `#ECFDF5` / `#A7F3D0` / `#065F46` (`7.3:1`) | `#052E16` / `#166534` / `#6EE7B7` (`8.9:1`) | `CheckCircle2` icon + explicit text (`Converted`, `Active`, `Completed`) |
| **Warning / Medium Intent (`40–69`) / Due Soon** | `#FFFBEB` / `#FDE68A` / `#92400E` (`6.7:1`) | `#291D05` / `#854D0E` / `#FCD34D` (`9.6:1`) | `AlertTriangle` / half-filled bar icon + numeric score + `"Medium Intent (40–69)"` |
| **Danger / Overdue / Error / Lost** | `#FEF2F2` / `#FECACA` / `#991B1B` (`7.1:1`) | `#2D0A0A` / `#7F1D1D` / `#FCA5A5` (`8.1:1`) | `AlertCircle` / `XCircle` icon + explicit `"Overdue"` / `"Error"` label |
| **Low Intent (`0–39`)** *(Monochrome)* | `#F5F5F5` / `#E5E5E5` / `#525252` (`6.8:1`) | `#242424` / `#383838` / `#A3A3A3` (`6.0:1`) | Dotted/hollow signal icon + score (`0–39`) + `"Low Intent"` |
| **High Intent (`70–100`)** | `#141414` fill / `#141414` border / `#FFFFFF` text *(or `#ECFDF5` / `#065F46` semantic highlight when prioritized)* | `#F5F5F5` fill / `#F5F5F5` border / `#141414` text *(or `#052E16` / `#6EE7B7` semantic highlight)* | `Flame` / `TrendingUp` icon + solid progress bar + score (`70–100`) + `"High Intent"` |

> **Official Intent Band Invariant (`REQ-M5-002`)**: `0–39` = `Low Intent`, `40–69` = `Medium Intent`, `70–100` = `High Intent`, maximum score `100`. Never invent intermediate bands.

---

## 3. Typography, Spacing, Grid, Radius, Border, Shadow & Icon Standards

### 3.1 Typography (`Inter` + Tabular Figures)

- **Primary Font Stack**: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`.
- **Monospace Stack (IDs, Keys, Code)**: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`.
- **Numeric Discipline**: `font-variant-numeric: tabular-nums lining-nums;` applied globally to KPI values, INR (`₹`) revenue figures, intent scores (`0–100`), conversion percentages, table counts, pagination indices, and IST timestamps.

| Scale Token | Size / Line-Height | Weight | Letter-Spacing | Usage |
|---|---:|---:|---:|---|
| `--text-page-title` | `24px / 32px` | `600` | `-0.02em` | Page titles (`Account overview`, `Companies`) — restrained per reference |
| `--text-section-title` | `16px / 24px` | `600` | `-0.01em` | Card titles, chart headings, drawer/modal headers |
| `--text-kpi-value` | `28px / 34px` | `700` | `-0.025em` | KPI numeric values (`tabular-nums`) |
| `--text-body` | `14px / 20px` | `400` | `0` | Standard table cells, form labels, body copy |
| `--text-body-medium` | `14px / 20px` | `500` | `0` | Button labels, nav items, primary table cells |
| `--text-caption` | `12px / 16px` | `400`–`500` | `0.01em` | Breadcrumbs, helper text, table column headers, timestamps |
| `--text-micro` | `11px / 14px` | `500` | `0.02em` | Badge labels, chart axis ticks |

### 3.2 Spacing & Grid System

- **Base Unit**: `4px` (`0.25rem`). Standard scale: `4px` (`1`), `8px` (`2`), `12px` (`3`), `16px` (`4`), `20px` (`5`), `24px` (`6`), `32px` (`8`), `40px` (`10`).
- **Workspace Shell**:
  - Outer shell padding: `16px` desktop (`12px` tablet, `12px` mobile).
  - Collapsed floating rail width: `64px` (`12px` padding + `40px` icon button).
  - Expanded sidebar width: `232px` (transitions smoothly at `200ms ease`).
  - Top header height: `56px` inside content column.
  - Content max-width: `1440px` fluid (`12-column` CSS Grid with `16px`–`20px` gutter).

### 3.3 Corner Radii, Borders, Shadows & Icons

- **Component Corner Radii (`4px–8px` Compact Enterprise Standard)**:
  - `4px` (`--radius-sm`): Checkboxes, compact badges, status tags, keyboard shortcut chips.
  - `6px` (`--radius-md`): Buttons, inputs, select triggers, dropdown items, tooltip containers, rail icon tiles.
  - `8px` (`--radius-lg`): KPI cards, chart cards, data table containers, dialogs, filter bars.
  - `12px` (`--radius-rail`): Outer floating navigation rail container **only** (`8px` inner tile radius + `4px` concentric margin, per `jakubkrehel/skills` concentricity principle — avoids pillow-like `24px+` card rounding).
- **Borders**: `1px solid var(--mp-border)` across all cards, tables, rail, header search bar, and dividers; `1px solid var(--mp-border-strong)` on form controls for crisp input affordance.
- **Shadows (Restrained)**:
  - Default cards & KPI strips: `none` (`border` defines hierarchy).
  - Floating navigation rail: `0 1px 3px rgba(0, 0, 0, 0.04)` (light) / `none` (dark, `1px solid #303030`).
  - Dropdowns, popovers, & modals: `0 8px 24px rgba(0, 0, 0, 0.08)` (light) / `0 12px 32px rgba(0, 0, 0, 0.45)` (dark).
- **Icons (`Lucide React`)**: Uniform `1.75px` stroke width; `16px` inside buttons/tables/badges, `18px` inside navigation rail/header controls, `20px` in empty states.

---

## 4. Responsive Layout, Navigation & Accessibility Standards

### 4.1 Responsive Breakpoints

| Breakpoint | Viewport Width | Navigation Shell | Content Grid Behavior |
|---|---:|---|---|
| **Desktop Wide** | `>= 1280px` | Floating icon rail (`64px` collapsed default or `232px` expanded toggle persisted in `localStorage` UI pref only) + `56px` minimal top header. | 4-column KPI rows (`2 × 4` for 8 KPIs); `7:5` asymmetric chart row; full multi-column tables. |
| **Tablet** | `768px – 1279px` | Collapsed `64px` floating icon rail with keyboard/hover tooltips; expandable overlay sidebar on toggle. | `2 × 4` KPI grid (`2` cols per row); stacked `12`-col chart panels; horizontal scroll wrapper on dense tables (`min-w-[720px]`). |
| **Mobile** | `< 768px` | Top mobile bar (`Hamburger` menu button + `marketpulse.` + notification bell + avatar); left rail moves into accessible slide-over **Sheet/Drawer** (`260px`). | `1–2` col KPI grid; single-column charts; tables gracefully collapse to stacked summary cards or horizontally scrollable compact table with sticky primary column. |

### 4.2 Role-Aware Navigation & Top Header Rules

- **Supported Company Search Only**: The top header search input (`Search companies...`) routes/queries strictly `/companies?search=<term>` using debounced (`350ms`) server-side search. It is shown only to roles permitted to list companies (`Admin`, `Sales Manager`, `Sales Representative`, and `Marketing Manager` targeting view) — **no unsupported global cross-collection search** is implied.
- **Role-Based Sidebar Items**:
  - `Admin`: Dashboard, Companies, Contacts, Leads, Campaigns, Tasks, Notifications, User Management (+ System Settings inside User Management per `DEC-017`).
  - `Sales Manager`: Dashboard, Companies, Contacts, Leads, Tasks, Notifications.
  - `Sales Representative`: Dashboard, Companies, Contacts, Leads, Tasks, Notifications.
  - `Marketing Manager`: Dashboard, Companies *(Targeting Summary view only per `UNC-RBAC-02`)*, Campaigns, Notifications.
- **Active State**: Solid `#141414` tile with `#FFFFFF` icon/label in Light Mode; `#F5F5F5` tile with `#141414` icon/label in Dark Mode.
- **Collapsed Tooltips**: Every icon button in collapsed rail mode includes `aria-label`, `title`/Radix Tooltip (`side="right"`), and `aria-current="page"` when active.

### 4.3 Accessibility, Keyboard & Motion Rules

- **WCAG 2.1 AA Compliance**: Minimum `4.5:1` contrast for body/caption text, `3:1` for interactive borders/icons/chart strokes, visible `2px` focus rings (`:focus-visible`) never suppressed with `outline: none`.
- **Keyboard Navigation**:
  - Full `Tab` / `Shift+Tab` traversal across rail, header, filter bars, table actions, modals (focus-trapped with `Esc` close), and Kanban stage selectors.
  - Drag-and-drop on Leads Kanban **must** be paired with a keyboard-accessible stage dropdown (`Move to stage...`) on every card (`REQ-USA-005`).
- **Motion (`150–250ms` Subtle Transitions)**:
  - Sidebar expand/collapse: `200ms cubic-bezier(0.2, 0, 0, 1)`.
  - Hover/focus/dropdown transitions: `150ms ease`.
  - Respect `@media (prefers-reduced-motion: reduce)` by disabling transform/slide animations (`transition-duration: 0.01ms !important`).

---

## 5. Component Inventory & Reusable State Patterns

### 5.1 Customized `shadcn/ui` Component Inventory

| Component | Foundation / Primitive | Monochrome Customization & Domain Rules |
|---|---|---|
| **Button** | Custom + `@radix-ui/react-slot` + `cva` | Variants: `primary` (`#141414`/`#F5F5F5`), `secondary` (`#FFFFFF` + `1px` border), `ghost`, `danger` (semantic red, destructive confirm only). Built-in `isLoading` spinner + `disabled` lock preventing double-submit (`REQ-FE-003`). |
| **Input / Textarea / Select** | Native + `@radix-ui/react-select` | `36px` height, `6px` radius, `1px solid var(--mp-border-strong)`, inline error message below with `aria-invalid` + `aria-describedby`. |
| **Dialog & Sheet (Drawer)** | `@radix-ui/react-dialog` | `8px` radius centered modal (`w-[calc(100vw-32px)]`, `max-h-[calc(100vh-32px)]`, internal body scroll, sized `400px`–`720px` per form) + slide-over drawers; focus trap + `Esc` close + focus restoration + scroll lock + backdrop dim. |
| **Dropdown Menu & Tooltip** | `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tooltip` | Compact `6px` radius menu items (`#F0F0F0` / `#262626` hover), `150ms` tooltip delay on collapsed rail buttons. |
| **DataTable & Pagination** | Semantic `<table>` + custom wrapper | Sticky `38px` `#FAFAFA` / `#242424` header row, `44px` compact body rows, sort chevrons (`intentScore`, `annualRevenue`, `createdAt`, `estimatedValue`, `nextFollowUpAt`), server-side pagination bar (`Showing 1–10 of 42`, Prev/Page/Next). |
| **FilterBar & SearchInput** | Controlled React + `useDebounce` (`350ms`) | Single horizontal wrap-safe strip with search input, allowlisted select dropdowns, and `Reset filters` ghost button. |
| **KPI Strip** | Custom `KpiCard` | `8px` card, `16px` padding, `12px` secondary label, `28px` `tabular-nums` value, optional subtle 1-line descriptor (e.g., `INR ₹ open pipeline`). Zero fake percentage badges. |
| **Dashboard Charts (`MP-059-F03`)** | `Recharts` (`ResponsiveContainer`) + semantic palette | Monochrome application chrome with distinguishable chart colors: Lead Status (`#3B82F6`, `#06B6D4`, `#8B5CF6`, `#F59E0B`, `#F97316`, `#10B981`, `#EF4444`), Industry (`#3B82F6`, `#8B5CF6`, `#14B8A6`, `#F59E0B`, `#EC4899`), Monthly Leads (`#3B82F6` area), Campaigns (`#8B5CF6` / `#06B6D4` / `#10B981`), Sales Reps (`#3B82F6` / `#10B981`), High-Intent (`#10B981` / `#14B8A6` progress bars). Desktop layout: Row 1 Lead Status (50%) + Industry (50%), Row 2 Campaigns (100%), Row 3 Sales Reps (50%) + Monthly Leads (50%), Row 4 High-Intent (100%), with role-aware reflow. |
| **Badges & Intent Pill** | Custom `StatusBadge`, `IntentBadge` | `4px` radius (`rounded`), `1px` hairline border, icon + text (never circular pill bloat). `IntentBadge` displays score + band (`80 · High Intent`). |
| **Activity Timeline** | Vertical hairline rail (`#E5E5E5`) | Chronological IST events with Lucide event icon, event points (`+20`), visited page, session tag, and explicit `Simulated Demo Identity` badge when `isSimulatedIdentity === true`. |
| **Kanban Board (`MP-059-F04`)** | Responsive container-query CSS Grid (`@container`, `align-items: start`) | Adapts to available content width (4 cols `>=1140px`, 3 cols `>=840px`, 2 cols `>=520px`, 1 col mobile); natural stage heights (no stretching); full-dataset stage count + INR sum; independent per-stage `Load more` (5/stage); compact cards with **keyboard stage-change select menu**. |
| **Notification Bell & Toast** | Popover + Toast queue | Bell shows unread count badge (max `99+`); dropdown lists latest 5 alerts with `Mark all read` & `View all`. |

### 5.2 Standard UI States (Required Across Every Page & Widget)

1. **Loading State**: Skeleton blocks matching exact card/table row dimensions (`animate-pulse` disabled under `prefers-reduced-motion`); button-level inline spinner (`Saving...`) with `disabled={true}` during mutations.
2. **Empty State**: Centered compact block inside the card/table container with `20px` muted Lucide icon, clear headline (`No companies match these filters`), helper sentence, and single contextual action (`Clear filters` or `Add Company` if role-permitted).
3. **Error State**: Inline `ErrorAlert` banner (`4px`–`6px` radius, semantic red border/icon, clear backend message from `{ error.message }`, never raw stack traces) with `Retry` button for failed reads and field-level error binding for `400 VALIDATION_ERROR`.
4. **Success State**: Non-blocking top-right toast (`3.5s` auto-dismiss + manual close button) confirming persisted mutations (`Company archived`, `Lead stage updated to Proposal`).
5. **Disabled / Locked State**: `opacity-55`, `cursor-not-allowed`, and explicit explanatory text/tooltip (e.g., `Snapshot locked while campaign is Active`, `Converted leads are terminal`, `Email is managed by Admin`).
