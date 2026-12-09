# Application Screenshots (`docs/screenshots/`)

Live browser screenshot capture is currently **pending** (`VER-04` / `UI-01`): automated Chrome DevTools browser tooling in this environment is blocked (`DevToolsActivePort` `ENOENT`).

## Recommended Screenshots to Capture

Capture the actual running UI in `1440x900` (and responsive/dark-theme variants where helpful) using fictional demo data. **Do not expose passwords, JWT tokens, `.env` values, or personal information.**

| # | Filename | Application | Route / View | Notes |
|---:|---|---|---|---|
| 1 | `01-login.png` | MarketPulse | `/login` | Clean login screen (do not expose demo passwords) |
| 2 | `02-dashboard-admin.png` | MarketPulse | `/dashboard` | Admin scope: 8 KPIs and 6 analytics charts |
| 3 | `03-dashboard-sales-manager.png` | MarketPulse | `/dashboard` | Sales Manager team-scoped view |
| 4 | `04-dashboard-sales-rep.png` | MarketPulse | `/dashboard` | Sales Representative personal-scoped view |
| 5 | `05-dashboard-marketing-manager.png` | MarketPulse | `/dashboard` | Marketing Manager safe-analytics view |
| 6 | `06-companies.png` | MarketPulse | `/companies` | Paginated accounts table, intent bars, filters |
| 7 | `07-company-details.png` | MarketPulse | `/companies/:id` | Summary cards, intent ring gauge, activity timeline |
| 8 | `08-contacts.png` | MarketPulse | `/contacts` | Company-linked contacts directory |
| 9 | `09-leads-kanban.png` | MarketPulse | `/leads` | 7-stage Kanban board with per-stage Load More |
| 10 | `10-leads-table.png` | MarketPulse | `/leads` | Tabular leads view with filters and pagination |
| 11 | `11-campaigns.png` | MarketPulse | `/campaigns` | Campaign listing and status badges |
| 12 | `12-campaign-details.png` | MarketPulse | `/campaigns/:id` | Audience snapshot, attribution metrics, funnel chart |
| 13 | `13-tasks.png` | MarketPulse | `/tasks` | Task list with computed Overdue indicators |
| 14 | `14-notifications.png` | MarketPulse | `/notifications` | Persistent alert history and unread filters |
| 15 | `15-user-management.png` | MarketPulse | `/users` | Admin user directory and system settings |
| 16 | `16-jewelerp-home.png` | JewelERP | `/` | Luxury editorial homepage & simulated identity selector |
| 17 | `17-jewelerp-product.png` | JewelERP | `/product` | Product showcase and brochure download |

Once captured as optimized `.png` or `.webp` files in this directory, embed key highlights in the root [README.md](../../README.md) and link to the remaining captures here.
