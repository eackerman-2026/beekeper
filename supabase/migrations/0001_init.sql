-- ============================================================
-- BeeKeeper — Initial Database Migration
-- Run this in the Supabase SQL Editor or via `supabase db push`
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- 0. Utility: updated_at trigger
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ────────────────────────────────────────────────────────────
-- 1. Profiles (1-1 with auth.users)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  business_name         TEXT,
  business_email        TEXT,
  business_phone        TEXT,
  business_address      TEXT,
  tax_id                TEXT,
  logo_url              TEXT,
  default_currency      TEXT        NOT NULL DEFAULT 'USD',
  invoice_prefix        TEXT        NOT NULL DEFAULT 'INV-',
  next_invoice_number   INTEGER     NOT NULL DEFAULT 1,
  invoice_payment_terms TEXT,
  invoice_notes         TEXT,
  tax_rate              NUMERIC(5,2),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ────────────────────────────────────────────────────────────
-- 2. Clients
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.clients (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  email       TEXT,
  phone       TEXT,
  address     TEXT,
  currency    TEXT        NOT NULL DEFAULT 'USD',
  notes       TEXT,
  deleted_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_user_id     ON public.clients (user_id);
CREATE INDEX idx_clients_deleted_at  ON public.clients (deleted_at);

CREATE TRIGGER clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own clients"
  ON public.clients FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────
-- 3. Expense categories
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.expense_categories (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  type        TEXT        NOT NULL DEFAULT 'expense' CHECK (type IN ('income', 'expense')),
  color       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_expense_categories_user_id ON public.expense_categories (user_id);

CREATE TRIGGER expense_categories_updated_at
  BEFORE UPDATE ON public.expense_categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own expense_categories"
  ON public.expense_categories FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────
-- 4. Projects
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.projects (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id           UUID        NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name                TEXT        NOT NULL,
  description         TEXT,
  status              TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  hourly_rate_cents   INTEGER,
  rate_currency       TEXT        NOT NULL DEFAULT 'USD',
  budget_cents        INTEGER,
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_user_id    ON public.projects (user_id);
CREATE INDEX idx_projects_client_id  ON public.projects (client_id);
CREATE INDEX idx_projects_status     ON public.projects (status);
CREATE INDEX idx_projects_deleted_at ON public.projects (deleted_at);

CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own projects"
  ON public.projects FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────
-- 5. Invoices
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.invoices (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id         UUID        NOT NULL REFERENCES public.clients(id),
  project_id        UUID        REFERENCES public.projects(id),
  invoice_number    TEXT        NOT NULL,
  status            TEXT        NOT NULL DEFAULT 'draft'
                                CHECK (status IN ('draft','sent','paid','overdue','void')),
  issue_date        DATE        NOT NULL DEFAULT CURRENT_DATE,
  due_date          DATE        NOT NULL,
  currency          TEXT        NOT NULL DEFAULT 'USD',
  subtotal_cents    INTEGER     NOT NULL DEFAULT 0,
  discount_cents    INTEGER     NOT NULL DEFAULT 0,
  tax_rate          NUMERIC(6,4) NOT NULL DEFAULT 0,
  tax_amount_cents  INTEGER     NOT NULL DEFAULT 0,
  total_cents       INTEGER     NOT NULL DEFAULT 0,
  notes             TEXT,
  sent_at           TIMESTAMPTZ,
  paid_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_invoices_number_user ON public.invoices (user_id, invoice_number);
CREATE INDEX idx_invoices_user_id    ON public.invoices (user_id);
CREATE INDEX idx_invoices_client_id  ON public.invoices (client_id);
CREATE INDEX idx_invoices_status     ON public.invoices (status);
CREATE INDEX idx_invoices_due_date   ON public.invoices (due_date);
CREATE INDEX idx_invoices_issue_date ON public.invoices (issue_date);

CREATE TRIGGER invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own invoices"
  ON public.invoices FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────
-- 6. Invoice line items
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.invoice_line_items (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id       UUID        NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  description      TEXT        NOT NULL,
  quantity         NUMERIC(10,4) NOT NULL DEFAULT 1,
  unit_price_cents INTEGER     NOT NULL,
  amount_cents     INTEGER     NOT NULL,
  sort_order       INTEGER     NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoice_line_items_invoice_id ON public.invoice_line_items (invoice_id);

CREATE TRIGGER invoice_line_items_updated_at
  BEFORE UPDATE ON public.invoice_line_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Line items are accessed through their invoice; policy inherited via FK join
ALTER TABLE public.invoice_line_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users access own invoice line items"
  ON public.invoice_line_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.invoices
      WHERE invoices.id = invoice_line_items.invoice_id
        AND invoices.user_id = auth.uid()
    )
  );

-- ────────────────────────────────────────────────────────────
-- 7. Bills (AP)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.bills (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vendor_name  TEXT        NOT NULL,
  category_id  UUID        REFERENCES public.expense_categories(id),
  description  TEXT,
  status       TEXT        NOT NULL DEFAULT 'unpaid'
                           CHECK (status IN ('unpaid','paid','void')),
  issue_date   DATE        NOT NULL DEFAULT CURRENT_DATE,
  due_date     DATE,
  currency     TEXT        NOT NULL DEFAULT 'USD',
  total_cents  INTEGER     NOT NULL DEFAULT 0,
  paid_at      TIMESTAMPTZ,
  receipt_url  TEXT,
  deleted_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bills_user_id    ON public.bills (user_id);
CREATE INDEX idx_bills_status     ON public.bills (status);
CREATE INDEX idx_bills_due_date   ON public.bills (due_date);
CREATE INDEX idx_bills_issue_date ON public.bills (issue_date);
CREATE INDEX idx_bills_category   ON public.bills (category_id);
CREATE INDEX idx_bills_deleted_at ON public.bills (deleted_at);

CREATE TRIGGER bills_updated_at
  BEFORE UPDATE ON public.bills
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own bills"
  ON public.bills FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────
-- 8. Time entries
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.time_entries (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id     UUID        REFERENCES public.projects(id),
  client_id      UUID        REFERENCES public.clients(id),
  invoice_id     UUID        REFERENCES public.invoices(id),
  date           DATE        NOT NULL DEFAULT CURRENT_DATE,
  hours_decimal  NUMERIC(6,2) NOT NULL,
  rate_cents     INTEGER,
  rate_currency  TEXT        NOT NULL DEFAULT 'USD',
  description    TEXT,
  billable       BOOLEAN     NOT NULL DEFAULT TRUE,
  status         TEXT        NOT NULL DEFAULT 'unbilled'
                             CHECK (status IN ('unbilled','invoiced','non-billable')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_time_entries_user_id    ON public.time_entries (user_id);
CREATE INDEX idx_time_entries_project_id ON public.time_entries (project_id);
CREATE INDEX idx_time_entries_client_id  ON public.time_entries (client_id);
CREATE INDEX idx_time_entries_invoice_id ON public.time_entries (invoice_id);
CREATE INDEX idx_time_entries_status     ON public.time_entries (status);
CREATE INDEX idx_time_entries_date       ON public.time_entries (date);

CREATE TRIGGER time_entries_updated_at
  BEFORE UPDATE ON public.time_entries
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own time_entries"
  ON public.time_entries FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────
-- 9. Payments
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.payments (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invoice_id    UUID        REFERENCES public.invoices(id),
  bill_id       UUID        REFERENCES public.bills(id),
  amount_cents  INTEGER     NOT NULL,
  currency      TEXT        NOT NULL DEFAULT 'USD',
  payment_date  DATE        NOT NULL DEFAULT CURRENT_DATE,
  method        TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_user_id    ON public.payments (user_id);
CREATE INDEX idx_payments_invoice_id ON public.payments (invoice_id);
CREATE INDEX idx_payments_bill_id    ON public.payments (bill_id);
CREATE INDEX idx_payments_date       ON public.payments (payment_date);

CREATE TRIGGER payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own payments"
  ON public.payments FOR ALL USING (auth.uid() = user_id);

-- ────────────────────────────────────────────────────────────
-- 10. Seed: default expense categories for new users
--     (Inserted once per user via a function called after profile creation)
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.seed_expense_categories(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.expense_categories (user_id, name, type, color) VALUES
    (p_user_id, 'Advertising & Marketing', 'expense', '#f97316'),
    (p_user_id, 'Software & Subscriptions', 'expense', '#8b5cf6'),
    (p_user_id, 'Travel & Transportation', 'expense', '#0ea5e9'),
    (p_user_id, 'Office Supplies',          'expense', '#10b981'),
    (p_user_id, 'Professional Development', 'expense', '#f59e0b'),
    (p_user_id, 'Equipment & Hardware',     'expense', '#6366f1'),
    (p_user_id, 'Utilities',                'expense', '#ec4899'),
    (p_user_id, 'Meals & Entertainment',    'expense', '#14b8a6'),
    (p_user_id, 'Insurance',                'expense', '#a855f7'),
    (p_user_id, 'Other Expenses',           'expense', '#94a3b8'),
    (p_user_id, 'Service Revenue',          'income',  '#22c55e'),
    (p_user_id, 'Product Sales',            'income',  '#84cc16')
  ON CONFLICT DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Extend the new-user trigger to also seed categories
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;

  PERFORM public.seed_expense_categories(NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ────────────────────────────────────────────────────────────
-- 11. Storage: logos bucket
-- ────────────────────────────────────────────────────────────
-- Run manually in Supabase dashboard or via API:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('logos', 'logos', true);
-- And add RLS policies for the bucket so users can upload/read their own logos.
