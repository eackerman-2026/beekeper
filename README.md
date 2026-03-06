# BeeKeeper

A lightweight contractor accounting app — invoice clients, track time, manage bills, and estimate quarterly taxes.

Built with **Next.js 15 (App Router)**, **Supabase**, and deployed on **Vercel**.

---

## Features

- **Clients & Projects** — manage your client roster and active projects
- **Invoices (AR)** — draft, send, and mark invoices paid; import unbilled time entries; print PDF
- **Bills & Expenses (AP)** — record vendor bills with deductibility tracking; mark paid
- **Time Tracking** — log hours against projects; auto-populate billing rate; bulk import to invoice
- **Reports** — 12-month Profit & Loss chart, AR aging buckets
- **Tax Estimates** — quarterly estimated payments based on net income and deductible expenses
- **Settings** — business profile, invoice prefix, default currency, payment terms

---

## Local Development

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)
- A [Vercel](https://vercel.com) account

### 1. Clone & install

```bash
git clone https://github.com/eackerman-2026/beekeper.git
cd beekeper
npm install
```

### 2. Environment variables

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Both keys are available in your Supabase project → **Settings → API**.

### 3. Run the database migration

In the Supabase dashboard go to **SQL Editor** and run the contents of:

```
supabase/migrations/0001_init.sql
```

This creates all 9 tables, Row Level Security policies, and seeds the default expense categories.

### 4. Enable Email Auth

In Supabase dashboard go to **Authentication → Providers → Email** and make sure it is enabled. For local dev you can disable "Confirm email" to skip the verification step.

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You will be redirected to `/login`.

---

## Deploying to Vercel

### 1. Push to GitHub

```bash
git add -A
git commit -m "Initial BeeKeeper implementation"
git push origin main
```

### 2. Import on Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import the `beekeper` repository
3. Framework: **Next.js** (auto-detected)
4. Add your environment variables under **Environment Variables**:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your Supabase anon key |
| `NEXT_PUBLIC_SITE_URL` | your Vercel deployment URL (e.g. `https://beekeper.vercel.app`) |

5. Click **Deploy**.

### 3. Configure Supabase Redirect URLs

In Supabase dashboard → **Authentication → URL Configuration**, add:

```
https://<your-vercel-url>/auth/callback
```

This enables the email confirmation and magic-link flows to redirect back to your app.

---

## Post-Deploy Checklist

- [ ] Sign up for a new account and verify the profile is created
- [ ] Run `0001_init.sql` against the **production** Supabase project if you used a separate project for production
- [ ] Confirm Row Level Security is enabled on all tables (Supabase → Table Editor → each table)
- [ ] Create at least one client, project, and invoice to verify the end-to-end flow
- [ ] Test the invoice PDF route: `/dashboard/invoices/<id>/pdf`

---

## Project Structure

```
src/
  app/
    (auth)/           # login, signup, forgot-password pages
    (dashboard)/
      dashboard/      # all authenticated routes
        clients/
        projects/
        invoices/
        bills/
        time/
        reports/
        tax/
        settings/
    auth/callback/    # Supabase auth redirect handler
  components/
    forms/            # react-hook-form components
    layout/           # sidebar, mobile header
    reports/          # recharts charts, AR aging table
    ui/               # shadcn/ui primitives
  lib/
    actions/          # Next.js server actions (CRUD + auth)
    supabase/         # browser + server Supabase clients
    utils/            # currency formatting helpers
  types/
    database.types.ts # generated Supabase TypeScript types
supabase/
  migrations/
    0001_init.sql     # full database schema
```

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 App Router |
| Database + Auth | Supabase (PostgreSQL + RLS) |
| Hosting | Vercel |
| Styles | Tailwind CSS v4 |
| UI Components | shadcn/ui (base-nova style) |
| Forms | react-hook-form + zod |
| Charts | recharts |
| Notifications | sonner |

---

## License

MIT
