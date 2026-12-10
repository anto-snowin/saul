-- ============================================================================
-- SAUL (Startup Accountability & Unified Lending) — Initial PostgreSQL Schema
-- 25 Normalized Tables + Accounting Constraints + Indexes + Row Level Security
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE saul_role AS ENUM ('investor', 'founder', 'evaluator', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE project_status AS ENUM (
    'draft',
    'funding',
    'active',
    'awaiting_verification',
    'milestone_completed',
    'under_investigation',
    'completed',
    'genuine_failure',
    'misuse_confirmed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE settlement_option AS ENUM ('debt_forgiveness', 'equity_conversion', 'revenue_sharing');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE verification_tier AS ENUM ('on_chain_verified', 'evaluator_verified', 'unverified_submission');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE loan_status AS ENUM (
    'requested',
    'approved',
    'active',
    'paused',
    'forgiven',
    'converted_to_equity',
    'repaying_revenue',
    'settled',
    'recovery_initiated'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE milestone_status AS ENUM (
    'pending',
    'in_progress',
    'submitted',
    'revision_requested',
    'evaluator_approved',
    'evaluator_rejected',
    'voting_open',
    'approved_released',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE dispute_status AS ENUM (
    'open',
    'founder_responded',
    'under_investigation',
    'resolved_cleared',
    'resolved_genuine_failure',
    'resolved_misuse_confirmed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  wallet_address TEXT UNIQUE,
  organization TEXT,
  avatar_url TEXT,
  bio TEXT,
  is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
  kyc_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. user_roles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role saul_role NOT NULL,
  granted_by UUID REFERENCES profiles(id),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, role)
);

-- ----------------------------------------------------------------------------
-- 3. startups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS startups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  logo_url TEXT,
  industry TEXT NOT NULL,
  short_description TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  proposed_solution TEXT NOT NULL,
  website_url TEXT,
  registration_number TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ,
  is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. startup_founders
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS startup_founders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  startup_id UUID NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Co-Founder & CEO',
  linkedin_url TEXT,
  equity_share_bps INTEGER NOT NULL DEFAULT 10000 CHECK (equity_share_bps >= 0 AND equity_share_bps <= 10000),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (startup_id, profile_id)
);

-- ----------------------------------------------------------------------------
-- 5. projects
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  startup_id UUID NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  summary TEXT NOT NULL,
  funding_target NUMERIC(18, 2) NOT NULL CHECK (funding_target > 0),
  initial_financing_allocation NUMERIC(18, 2) NOT NULL CHECK (initial_financing_allocation >= 0),
  milestone_pool_allocation NUMERIC(18, 2) NOT NULL CHECK (milestone_pool_allocation >= 0),
  settlement_option settlement_option NOT NULL,
  development_timeline_months INTEGER NOT NULL DEFAULT 12 CHECK (development_timeline_months > 0),
  status project_status NOT NULL DEFAULT 'funding',
  assigned_evaluator_id UUID REFERENCES profiles(id),
  vault_contract_address TEXT,
  chain_id INTEGER NOT NULL DEFAULT 84532,
  risk_disclosure TEXT NOT NULL,
  is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_project_target_partition CHECK (funding_target = initial_financing_allocation + milestone_pool_allocation)
);

-- ----------------------------------------------------------------------------
-- 6. funding_campaigns
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS funding_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  min_ticket_amount NUMERIC(18, 2) NOT NULL DEFAULT 10000 CHECK (min_ticket_amount > 0),
  max_ticket_amount NUMERIC(18, 2),
  opens_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closes_at TIMESTAMPTZ NOT NULL,
  quorum_bps INTEGER NOT NULL DEFAULT 6000 CHECK (quorum_bps > 0 AND quorum_bps <= 10000),
  approval_threshold_bps INTEGER NOT NULL DEFAULT 6600 CHECK (approval_threshold_bps > 0 AND approval_threshold_bps <= 10000),
  campaign_status TEXT NOT NULL DEFAULT 'open' CHECK (campaign_status IN ('scheduled', 'open', 'funded', 'closed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. investment_vaults (Per-Project Segregated Accounting Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS investment_vaults (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  contract_address TEXT,
  token_symbol TEXT NOT NULL DEFAULT 'sINR',
  committed_capital NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (committed_capital >= 0),
  deposited_capital NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (deposited_capital >= 0),
  available_vault_balance NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (available_vault_balance >= 0),
  reserved_milestone_capital NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (reserved_milestone_capital >= 0),
  disbursed_initial_financing NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (disbursed_initial_financing >= 0),
  disbursed_milestone_capital NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (disbursed_milestone_capital >= 0),
  refunded_capital NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (refunded_capital >= 0),
  is_paused BOOLEAN NOT NULL DEFAULT FALSE,
  pause_reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_vault_conservation CHECK (
    deposited_capital = available_vault_balance + reserved_milestone_capital + disbursed_initial_financing + disbursed_milestone_capital + refunded_capital
  )
);

-- ----------------------------------------------------------------------------
-- 8. investor_commitments (NEVER counted as deposited funds)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS investor_commitments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  investor_id UUID NOT NULL REFERENCES profiles(id),
  committed_amount NUMERIC(18, 2) NOT NULL CHECK (committed_amount > 0),
  status TEXT NOT NULL DEFAULT 'pending_deposit' CHECK (status IN ('pending_deposit', 'fulfilled', 'withdrawn', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. investor_deposits
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS investor_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  vault_id UUID NOT NULL REFERENCES investment_vaults(id) ON DELETE CASCADE,
  investor_id UUID NOT NULL REFERENCES profiles(id),
  amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
  token_symbol TEXT NOT NULL DEFAULT 'sINR',
  tx_hash TEXT,
  verification_tier verification_tier NOT NULL DEFAULT 'unverified_submission',
  deposited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 10. conditional_loans
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conditional_loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  vault_id UUID NOT NULL REFERENCES investment_vaults(id) ON DELETE CASCADE,
  authorized_principal NUMERIC(18, 2) NOT NULL CHECK (authorized_principal >= 0),
  disbursed_principal NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (disbursed_principal >= 0),
  outstanding_principal NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (outstanding_principal >= 0),
  repaid_principal NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (repaid_principal >= 0),
  forgiven_principal NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (forgiven_principal >= 0),
  converted_equity_principal NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (converted_equity_principal >= 0),
  recovered_principal NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (recovered_principal >= 0),
  status loan_status NOT NULL DEFAULT 'requested',
  evaluator_approved_by UUID REFERENCES profiles(id),
  evaluator_approved_at TIMESTAMPTZ,
  investor_quorum_approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_loan_conservation CHECK (
    disbursed_principal = outstanding_principal + repaid_principal + forgiven_principal + converted_equity_principal + recovered_principal
  ),
  CONSTRAINT chk_loan_authorized_cap CHECK (disbursed_principal <= authorized_principal)
);

-- ----------------------------------------------------------------------------
-- 11. expense_budgets
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  loan_id UUID NOT NULL REFERENCES conditional_loans(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  allocated_amount NUMERIC(18, 2) NOT NULL CHECK (allocated_amount >= 0),
  spent_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (spent_amount >= 0),
  revision_version INTEGER NOT NULL DEFAULT 1,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_budget_cap CHECK (spent_amount <= allocated_amount),
  UNIQUE (loan_id, category, revision_version)
);

-- ----------------------------------------------------------------------------
-- 12. approved_recipients
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS approved_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  recipient_name TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  allowed_category TEXT NOT NULL,
  max_allocation NUMERIC(18, 2) NOT NULL CHECK (max_allocation > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  approved_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, wallet_address, allowed_category)
);

-- ----------------------------------------------------------------------------
-- 13. loan_disbursements
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS loan_disbursements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id UUID NOT NULL REFERENCES conditional_loans(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  budget_id UUID NOT NULL REFERENCES expense_budgets(id),
  recipient_id UUID NOT NULL REFERENCES approved_recipients(id),
  amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
  purpose TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  invoice_reference TEXT NOT NULL,
  evidence_hash TEXT,
  tx_hash TEXT,
  verification_tier verification_tier NOT NULL DEFAULT 'unverified_submission',
  status TEXT NOT NULL DEFAULT 'executed' CHECK (status IN ('pending', 'executed', 'rejected', 'flagged')),
  disbursed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 14. expense_transactions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  disbursement_id UUID REFERENCES loan_disbursements(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  vendor_name TEXT NOT NULL,
  amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
  invoice_number TEXT NOT NULL,
  document_cid TEXT,
  document_sha256 TEXT,
  verification_tier verification_tier NOT NULL DEFAULT 'unverified_submission',
  evaluator_status TEXT NOT NULL DEFAULT 'pending' CHECK (evaluator_status IN ('pending', 'verified', 'flagged')),
  evaluator_notes TEXT,
  submitted_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 15. settlement_agreements
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS settlement_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  loan_id UUID NOT NULL REFERENCES conditional_loans(id) ON DELETE CASCADE,
  settlement_option settlement_option NOT NULL,
  equity_valuation NUMERIC(18, 2),
  equity_conversion_bps INTEGER CHECK (equity_conversion_bps IS NULL OR (equity_conversion_bps >= 0 AND equity_conversion_bps <= 10000)),
  revenue_share_bps INTEGER CHECK (revenue_share_bps IS NULL OR (revenue_share_bps >= 0 AND revenue_share_bps <= 10000)),
  repayment_cap NUMERIC(18, 2),
  total_repaid NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_repaid >= 0),
  is_simulated_legal_record BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'agreed' CHECK (status IN ('agreed', 'active_repayment', 'settled', 'forgiven', 'converted')),
  settled_at TIMESTAMPTZ,
  terms_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 16. milestones
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  sequence_number INTEGER NOT NULL CHECK (sequence_number > 0),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  budget_allocation NUMERIC(18, 2) NOT NULL CHECK (budget_allocation > 0),
  start_date DATE NOT NULL,
  expected_completion_date DATE NOT NULL,
  required_deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  status milestone_status NOT NULL DEFAULT 'pending',
  grace_period_until TIMESTAMPTZ,
  voting_deadline TIMESTAMPTZ,
  released_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (released_amount >= 0),
  released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, sequence_number)
);

-- ----------------------------------------------------------------------------
-- 17. milestone_submissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS milestone_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id UUID NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  submitted_by UUID NOT NULL REFERENCES profiles(id),
  summary TEXT NOT NULL,
  deliverables_notes TEXT NOT NULL,
  evidence_cid TEXT NOT NULL,
  evidence_sha256 TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_mime_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
  submission_version INTEGER NOT NULL DEFAULT 1,
  verification_tier verification_tier NOT NULL DEFAULT 'unverified_submission',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 18. evaluator_reviews
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluator_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  evaluator_id UUID NOT NULL REFERENCES profiles(id),
  target_type TEXT NOT NULL CHECK (target_type IN ('startup', 'loan', 'expense', 'milestone', 'dispute')),
  target_id UUID NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'revision_requested', 'rejected', 'flagged')),
  comments TEXT NOT NULL,
  verification_tier verification_tier NOT NULL DEFAULT 'evaluator_verified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 19. investor_votes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS investor_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  investor_id UUID NOT NULL REFERENCES profiles(id),
  proposal_type TEXT NOT NULL CHECK (proposal_type IN ('initial_financing', 'milestone_release', 'genuine_failure', 'dispute_action')),
  target_id UUID NOT NULL,
  choice TEXT NOT NULL CHECK (choice IN ('approve', 'reject', 'abstain')),
  voting_weight NUMERIC(18, 2) NOT NULL CHECK (voting_weight > 0),
  tx_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (investor_id, proposal_type, target_id)
);

-- ----------------------------------------------------------------------------
-- 20. disputes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  raised_by UUID NOT NULL REFERENCES profiles(id),
  category TEXT NOT NULL CHECK (category IN ('suspected_misuse', 'milestone_dispute', 'budget_violation', 'genuine_failure_claim')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  supporting_evidence_cid TEXT,
  founder_response TEXT,
  founder_responded_at TIMESTAMPTZ,
  status dispute_status NOT NULL DEFAULT 'open',
  disbursements_suspended BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 21. investigation_records
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS investigation_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispute_id UUID NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  evaluator_id UUID NOT NULL REFERENCES profiles(id),
  findings TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('cleared', 'genuine_failure', 'deliberate_misuse')),
  recovery_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (recovery_amount >= 0),
  legal_recovery_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 22. refunds
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  vault_id UUID NOT NULL REFERENCES investment_vaults(id) ON DELETE CASCADE,
  investor_id UUID NOT NULL REFERENCES profiles(id),
  amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL CHECK (reason IN ('genuine_failure', 'misuse_recovery', 'campaign_cancelled')),
  tx_hash TEXT,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed')),
  refunded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 23. notifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'success', 'warning', 'critical')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 24. blockchain_transactions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS blockchain_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  tx_type TEXT NOT NULL,
  amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  token_symbol TEXT NOT NULL DEFAULT 'sINR',
  recipient_label TEXT NOT NULL,
  purpose TEXT NOT NULL,
  tx_hash TEXT,
  chain_id INTEGER NOT NULL DEFAULT 84532,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'failed')),
  verification_tier verification_tier NOT NULL DEFAULT 'on_chain_verified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 25. audit_logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id),
  actor_role saul_role,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_user_roles_profile ON user_roles(profile_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_startup ON projects(startup_id);
CREATE INDEX IF NOT EXISTS idx_deposits_project_investor ON investor_deposits(project_id, investor_id);
CREATE INDEX IF NOT EXISTS idx_disbursements_project ON loan_disbursements(project_id);
CREATE INDEX IF NOT EXISTS idx_milestones_project_seq ON milestones(project_id, sequence_number);
CREATE INDEX IF NOT EXISTS idx_votes_target ON investor_votes(proposal_type, target_id);
CREATE INDEX IF NOT EXISTS idx_disputes_project ON disputes(project_id, status);
CREATE INDEX IF NOT EXISTS idx_tx_project ON blockchain_transactions(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) Helpers & Policies
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION saul_current_profile_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT id FROM profiles WHERE auth_user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION saul_has_role(required_role saul_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles ur
    JOIN profiles p ON p.id = ur.profile_id
    WHERE p.auth_user_id = auth.uid()
      AND ur.role = required_role
      AND ur.is_active = TRUE
  );
$$;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE startups ENABLE ROW LEVEL SECURITY;
ALTER TABLE startup_founders ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE investment_vaults ENABLE ROW LEVEL SECURITY;
ALTER TABLE investor_commitments ENABLE ROW LEVEL SECURITY;
ALTER TABLE investor_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE conditional_loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_disbursements ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlement_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE approved_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestone_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluator_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE investor_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE investigation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE blockchain_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public transparent protocol reads (startups, projects, vaults, milestones, ledger txs)
CREATE POLICY "Public read startups" ON startups FOR SELECT USING (true);
CREATE POLICY "Public read projects" ON projects FOR SELECT USING (true);
CREATE POLICY "Public read campaigns" ON funding_campaigns FOR SELECT USING (true);
CREATE POLICY "Public read vaults" ON investment_vaults FOR SELECT USING (true);
CREATE POLICY "Public read milestones" ON milestones FOR SELECT USING (true);
CREATE POLICY "Public read txs" ON blockchain_transactions FOR SELECT USING (true);

-- Profiles & roles: users see own profile; admin/evaluator can inspect
CREATE POLICY "Read own or privileged profile" ON profiles
  FOR SELECT USING (auth_user_id = auth.uid() OR saul_has_role('admin') OR saul_has_role('evaluator'));

CREATE POLICY "Update own profile" ON profiles
  FOR UPDATE USING (auth_user_id = auth.uid());

CREATE POLICY "Read own roles" ON user_roles
  FOR SELECT USING (profile_id = saul_current_profile_id() OR saul_has_role('admin'));

-- Founder creation/submission restrictions (founders can never self-approve)
CREATE POLICY "Founder create startup" ON startups
  FOR INSERT WITH CHECK (saul_has_role('founder') AND created_by = saul_current_profile_id());

-- Investors can insert deposits and votes for themselves
CREATE POLICY "Investor insert own deposit" ON investor_deposits
  FOR INSERT WITH CHECK (saul_has_role('investor') AND investor_id = saul_current_profile_id());

CREATE POLICY "Investor cast own vote" ON investor_votes
  FOR INSERT WITH CHECK (saul_has_role('investor') AND investor_id = saul_current_profile_id());

-- Evaluators only can create evaluator reviews & investigations
CREATE POLICY "Evaluator insert review" ON evaluator_reviews
  FOR INSERT WITH CHECK (saul_has_role('evaluator') AND evaluator_id = saul_current_profile_id());

CREATE POLICY "Evaluator insert investigation" ON investigation_records
  FOR INSERT WITH CHECK (saul_has_role('evaluator') AND evaluator_id = saul_current_profile_id());

-- Notifications scoped to recipient
CREATE POLICY "Recipient read own notifications" ON notifications
  FOR SELECT USING (recipient_id = saul_current_profile_id() OR saul_has_role('admin'));

-- Audit logs restricted to admins and evaluators
CREATE POLICY "Privileged read audit logs" ON audit_logs
  FOR SELECT USING (saul_has_role('admin') OR saul_has_role('evaluator'));
