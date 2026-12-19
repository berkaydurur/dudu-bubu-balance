-- Dudu & Bubu Balance - PostgreSQL Schema
-- Optimized for low-memory Oracle Cloud Free Tier VPS & Local Development

CREATE TABLE IF NOT EXISTS couples (
  id TEXT PRIMARY KEY,
  pair_code TEXT UNIQUE NOT NULL,
  partner1_name TEXT NOT NULL DEFAULT 'Berkay',
  partner2_name TEXT NOT NULL DEFAULT 'Sultan',
  couple_since DATE NOT NULL DEFAULT '2023-11-18',
  currency TEXT NOT NULL DEFAULT '₺',
  monthly_budget NUMERIC(12, 2) NOT NULL DEFAULT 60000,
  salary_day INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE couples ADD COLUMN IF NOT EXISTS salary_day INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  bank TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  card_name TEXT NOT NULL,
  card_type TEXT NOT NULL DEFAULT 'credit',
  owner TEXT NOT NULL CHECK (owner IN ('dudu', 'bubu', 'joint')),
  card_number_last4 TEXT NOT NULL,
  total_limit NUMERIC(12, 2) NOT NULL DEFAULT 0,
  current_debt NUMERIC(12, 2) NOT NULL DEFAULT 0,
  statement_day INTEGER NOT NULL DEFAULT 15,
  due_day INTEGER NOT NULL DEFAULT 25,
  interest_rate_monthly NUMERIC(5, 2) NOT NULL DEFAULT 4.25,
  minimum_payment_rate NUMERIC(5, 2) NOT NULL DEFAULT 20,
  color TEXT NOT NULL DEFAULT '#27272A',
  accent_color TEXT NOT NULL DEFAULT '#3F3F46',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income', 'savings', 'interest_fee')),
  category TEXT NOT NULL,
  category_label TEXT NOT NULL,
  paid_by TEXT NOT NULL CHECK (paid_by IN ('dudu', 'bubu', 'joint')),
  split_type TEXT NOT NULL DEFAULT 'equal',
  dudu_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  bubu_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  card_id TEXT REFERENCES cards(id) ON DELETE SET NULL,
  tx_date DATE NOT NULL,
  note TEXT,
  is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
  is_interest_or_fee BOOLEAN NOT NULL DEFAULT FALSE,
  interest_details JSONB,
  installment_count INTEGER NOT NULL DEFAULT 1,
  installment_index INTEGER NOT NULL DEFAULT 1,
  installment_group_id TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS installment_count INTEGER NOT NULL DEFAULT 1;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS installment_index INTEGER NOT NULL DEFAULT 1;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS installment_group_id TEXT;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS savings_goals (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_amount NUMERIC(12, 2) NOT NULL,
  current_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  monthly_target NUMERIC(12, 2) NOT NULL DEFAULT 0,
  target_date TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other',
  icon TEXT NOT NULL DEFAULT 'sparkles-outline',
  dudu_contribution NUMERIC(12, 2) NOT NULL DEFAULT 0,
  bubu_contribution NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS goal_history (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL REFERENCES savings_goals(id) ON DELETE CASCADE,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL,
  by_partner TEXT NOT NULL CHECK (by_partner IN ('dudu', 'bubu')),
  note TEXT,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS category_budgets (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  monthly_limit NUMERIC(12, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (couple_id, category)
);

CREATE TABLE IF NOT EXISTS settlements (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL,
  from_partner TEXT NOT NULL CHECK (from_partner IN ('dudu', 'bubu')),
  to_partner TEXT NOT NULL CHECK (to_partner IN ('dudu', 'bubu')),
  settled_at DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS overdraft_accounts (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  bank_name TEXT NOT NULL,
  account_name TEXT NOT NULL,
  owner TEXT NOT NULL CHECK (owner IN ('dudu', 'bubu', 'joint')),
  total_limit NUMERIC(12, 2) NOT NULL DEFAULT 0,
  used_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  interest_rate_monthly NUMERIC(5, 2) NOT NULL DEFAULT 4.25,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loans (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  bank_name TEXT NOT NULL,
  loan_name TEXT NOT NULL,
  loan_type TEXT NOT NULL DEFAULT 'ihtiyac',
  owner TEXT NOT NULL CHECK (owner IN ('dudu', 'bubu', 'joint')),
  principal_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  monthly_payment NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_installments INTEGER NOT NULL DEFAULT 12,
  paid_installments INTEGER NOT NULL DEFAULT 0,
  interest_rate_monthly NUMERIC(5, 2) NOT NULL DEFAULT 0,
  due_day INTEGER NOT NULL DEFAULT 15,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cards_couple ON cards(couple_id);
CREATE INDEX IF NOT EXISTS idx_tx_couple_date ON transactions(couple_id, tx_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_goals_couple ON savings_goals(couple_id);
CREATE INDEX IF NOT EXISTS idx_goal_history_goal ON goal_history(goal_id, entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_cat_budgets_couple ON category_budgets(couple_id);
CREATE INDEX IF NOT EXISTS idx_settlements_couple ON settlements(couple_id, settled_at DESC);
CREATE INDEX IF NOT EXISTS idx_overdraft_couple ON overdraft_accounts(couple_id);
CREATE INDEX IF NOT EXISTS idx_loans_couple ON loans(couple_id);

-- Authentication tables (zero-dependency scrypt + DB-backed opaque sessions)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  partner_id TEXT NOT NULL CHECK (partner_id IN ('dudu', 'bubu')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  couple_id TEXT NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_couple ON users(couple_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- Seed default empty couple profile for Berkay & Sultan (no mock transactions/cards/goals)
INSERT INTO couples (id, pair_code, partner1_name, partner2_name, couple_since, currency, monthly_budget, salary_day)
VALUES ('couple-1', 'BUBU-7429', 'Berkay', 'Sultan', '2023-11-18', '₺', 60000, 1)
ON CONFLICT (pair_code) DO NOTHING;
