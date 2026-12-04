-- GOODPUT 001 — identity, entitlement, learning progress.
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_sub text UNIQUE,
  email text NOT NULL UNIQUE,
  name text,
  avatar_url text,
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orgs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro','team','enterprise')),
  seats int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memberships (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'learner' CHECK (role IN ('learner','manager','admin')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, org_id)
);

CREATE TABLE IF NOT EXISTS entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  org_id uuid REFERENCES orgs(id) ON DELETE CASCADE,
  plan text NOT NULL CHECK (plan IN ('free','pro','team','enterprise')),
  status text NOT NULL CHECK (status IN ('active','past_due','canceled','trialing')),
  stripe_customer_id text,
  stripe_subscription_id text,
  seats int,
  current_period_end timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_id IS NOT NULL OR org_id IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS entitlements_user_active_idx ON entitlements(user_id) WHERE org_id IS NULL;
CREATE INDEX IF NOT EXISTS entitlements_org_idx ON entitlements(org_id);
CREATE INDEX IF NOT EXISTS entitlements_sub_idx ON entitlements(stripe_subscription_id);

CREATE TABLE IF NOT EXISTS billing_events (
  id text PRIMARY KEY,
  type text NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS shift_progress (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shift_id text NOT NULL,
  status text NOT NULL CHECK (status IN ('started','completed','failed')),
  best_score int NOT NULL DEFAULT 0 CHECK (best_score BETWEEN 0 AND 100),
  attempts int NOT NULL DEFAULT 0,
  minutes int NOT NULL DEFAULT 0,
  last_result jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, shift_id)
);

CREATE TABLE IF NOT EXISTS shift_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shift_id text NOT NULL,
  seed bigint NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  score int,
  outcome text CHECK (outcome IN ('completed','failed','abandoned')),
  duration_s int,
  result jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS shift_runs_user_idx ON shift_runs(user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS action_log (
  id bigserial PRIMARY KEY,
  run_id uuid NOT NULL REFERENCES shift_runs(id) ON DELETE CASCADE,
  sim_time_ms bigint NOT NULL,
  action text NOT NULL,
  target text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  outcome text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS action_log_run_idx ON action_log(run_id, id);

CREATE TABLE IF NOT EXISTS certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level text NOT NULL CHECK (level IN ('operator','diagnostician','incident-commander')),
  score int NOT NULL,
  verify_id text NOT NULL UNIQUE,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, level)
);

CREATE TABLE IF NOT EXISTS runbook_views (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  runbook_slug text NOT NULL,
  views int NOT NULL DEFAULT 1,
  last_viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, runbook_slug)
);
