# Plan: Lightweight QuickBooks-Style Contractor App

## Selections
- Framework: Next.js 14+ App Router + TypeScript
- Auth: Supabase Auth (email/password)
- UI: Tailwind CSS + shadcn/ui
- Currency: Multi-currency (store as integer cents, display via Intl.NumberFormat)
- Hosting: Vercel free tier + Supabase free tier
- Modules: Clients, Invoices(AR), Bills/Expenses(AP), Time Tracking, Projects, Reports(P&L/aging/cash flow), Tax Estimates

## Key Dependencies
- `@supabase/ssr` — server-side Supabase client (NOT deprecated auth-helpers)
- `recharts` — charts in reports
- `@react-pdf/renderer` — PDF invoice generation in Route Handler
- `react-hook-form` + `zod` — form validation
- `@internationalized/number` or native `Intl.NumberFormat` — currency formatting

## Free Tier Constraints
- Supabase free: 500MB DB, 1GB storage, 50k MAU — no background functions
- Vercel free: 100GB bandwidth, 10s serverless timeout — no cron

## Database Schema (key tables)
- profiles (id FK auth.users, business_name, default_currency, logo_url, invoice_prefix, next_invoice_number)
- clients (id, user_id, name, email, phone, address, currency, deleted_at)
- projects (id, user_id, client_id, name, status, hourly_rate_cents, rate_currency, deleted_at)
- invoices (id, user_id, client_id, project_id, invoice_number, status, issue_date, due_date, currency, subtotal_cents, tax_rate, tax_amount_cents, total_cents, sent_at, paid_at)
- invoice_line_items (id, invoice_id, description, quantity, unit_price_cents, currency, amount_cents, sort_order)
- bills (id, user_id, vendor_name, category_id, status, issue_date, due_date, currency, total_cents, paid_at, deleted_at)
- bill_line_items (id, bill_id, description, amount_cents)
- expense_categories (id, user_id, name, type income/expense, color)
- time_entries (id, user_id, project_id, client_id, date, hours_decimal, rate_cents, rate_currency, description, status unbilled/invoiced, invoice_id)
- payments (id, user_id, invoice_id nullable, bill_id nullable, amount_cents, currency, payment_date, method, notes)

## Folder Structure
```
src/
  app/
    (auth)/ login/ signup/ forgot-password/
    (dashboard)/
      layout.tsx (sidebar)
      dashboard/            overview stats
      clients/[id]/
      projects/[id]/
      invoices/[id]/edit/ + /pdf/route.ts (PDF handler)
      bills/[id]/
      time/
      reports/ profit-loss/ aging/ cash-flow/
      settings/
  components/ui/ forms/ tables/ charts/
  lib/supabase/client.ts server.ts middleware.ts
  lib/actions/  (Server Actions per domain)
  lib/utils/currency.ts invoice-number.ts
  types/database.types.ts
```

## Multi-Agent Phases

### Phase 0 — Foundation (Agent 1, BLOCKS ALL)
- Init Next.js 14 project in /home/me/projects/beekeeper (already cloned)
- Install deps: @supabase/ssr, shadcn/ui, tailwind, zod, react-hook-form, recharts, @react-pdf/renderer
- .env.local template (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)
- Supabase browser/server client helpers (lib/supabase/)
- Auth middleware (middleware.ts) protecting /dashboard/** routes
- Auth pages: login, signup, forgot-password (email magic link reset)
- App shell: sidebar layout with nav links, user menu, mobile drawer
- Global: currency.ts utility (formatCurrency(cents, currency)), types/index.ts

### Phase 1 — Database Schema (Agent 2, after Phase 0, BLOCKS Phase 2+)
- Full SQL migration file (supabase/migrations/0001_init.sql)
- All tables with proper types (uuid PKs, timestamptz, integer cents)
- Indexes: user_id on every table, FK cols, status, due_date, issue_date
- updated_at trigger function applied to all tables
- RLS: ENABLE on all tables, policies: user_id = auth.uid()
- Special: profiles table auto-created on signup (trigger on auth.users INSERT)
- Seed: default expense_categories (Advertising, Travel, Software, etc.)
- Export generated types to types/database.types.ts

### Phase 2A — Clients & Projects (Agent 3, parallel after Phase 1)
- Clients list page (table with search, sort, pagination)
- Client create/edit form (react-hook-form + zod)
- Client detail page (overview, linked projects, recent invoices)
- Soft delete with archive/restore
- Projects list + create/edit/archive
- Project detail (time entries summary, invoice status)
- Server Actions: createClient, updateClient, archiveClient, createProject, updateProject

### Phase 2B — Time Tracking (Agent 4, parallel after Phase 1)
- Time entry list (filterable by project/client/date range)
- Quick-add time entry form
- Timer widget component (start/stop, persists to localStorage while running)
- Timer auto-saves on stop as a new time entry
- Billable toggle, description
- Bulk-select entries for invoice conversion (status: unbilled → invoiced)
- Server Actions: createTimeEntry, updateTimeEntry, deleteTimeEntry, bulkMarkInvoiced

### Phase 3A — Invoices AR (Agent 5, after Phase 2A + 2B)
- Invoice list with status badges and filters
- Invoice builder: client/project picker, line item editor (add/remove/reorder), tax rate, discount
- Auto-increment invoice_number from profiles.next_invoice_number
- Time entries import modal (pull unbilled hours into line items)
- Status workflow buttons: Save Draft → Send (marks sent_at) → Record Payment → Void
- Payment recording modal (amount, date, method)
- Invoice detail/view page (formatted, print-friendly)
- PDF Route Handler: GET /invoices/[id]/pdf → streams PDF via @react-pdf/renderer
- Server Actions: createInvoice, updateInvoice, sendInvoice, recordPayment, voidInvoice

### Phase 3B — Bills & Expenses AP (Agent 6, after Phase 2A)
- Bills list with status filters and category breakdown
- Bill create/edit form (vendor, category, date, due date, line items, currency)
- Expense category CRUD within Settings
- Mark paid modal (payment date, method)
- Server Actions: createBill, updateBill, deleteBill, markBillPaid, manageCategories

### Phase 4 — Reports (Agent 7, after Phase 3A + 3B)
- Dashboard: KPI cards (outstanding AR, unpaid AP, revenue this month, net income YTD)
- P&L Report: income vs expenses by category, grouped by month, with totals; Recharts BarChart
- AR Aging Report: outstanding invoices bucketed 0-30, 31-60, 61-90, 90+ days; table + BarChart
- Cash Flow Report: monthly paid invoices in vs bills paid out; Recharts LineChart
- Date range picker for all reports
- All reports: Server Component data fetch, client chart wrapper

### Phase 5 — Tax Estimates & Settings (Agent 8, after Phase 4)
- Tax Estimates page: select year/quarter, shows net income, estimated SE tax (15.3%), estimated federal income tax bracket estimate, quarterly due dates
- Settings page: business profile (name, address, email, phone, tax ID, logo upload to Supabase Storage), invoice defaults (prefix, starting number, payment terms, notes), default currency
- Logo upload: Supabase Storage bucket (public), store URL in profiles
- Responsive polish: mobile sidebar drawer, table scroll wrappers

### Phase 6 — Deploy (Agent 9, after Phase 5)
- Vercel project link + env vars configuration steps (documented)
- Supabase production: enable connection pooler (Transaction mode, port 6543)
- package.json build script verification
- README with setup instructions (clone → env → supabase migration → deploy)

## Verification Checkpoints
- Phase 0: `npm run dev` loads auth pages, middleware redirects unauthenticated users
- Phase 1: All tables visible in Supabase dashboard, RLS blocks cross-user access
- Phase 2A/2B: Can create client, project, time entry; data persists and appears in lists
- Phase 3A: Full invoice lifecycle: create → PDF → mark paid; time entries link correctly
- Phase 3B: Bill created, categorized, marked paid
- Phase 4: Reports render correct totals matching manually verified test data
- Phase 5: Tax estimate math correct; logo uploads and appears on invoice PDF
- Phase 6: App live on Vercel, all features functional in production
