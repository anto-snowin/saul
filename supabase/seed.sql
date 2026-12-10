-- ============================================================================
-- SAUL (Startup Accountability & Unified Lending) — Simulated Demo Seed Data
-- Explicit Notice: All records seeded below represent SIMULATED demo data.
-- Includes: 10 investors, 5 founders, 3 evaluators, 1 admin, 5 startup projects
-- ============================================================================

-- Profiles (10 investors, 5 founders, 3 evaluators, 1 admin)
INSERT INTO profiles (id, email, full_name, wallet_address, organization, is_simulated, kyc_verified) VALUES
  ('10000000-0000-0000-0000-000000000001', 'arjun.mehta@saul.demo', 'Arjun Mehta', '0x71C9A4F2B8E10D9A31F0942B30C123456789A101', 'Apex Meridian Capital', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000002', 'priya.nair@saul.demo', 'Priya Nair', '0x82D1E5B7C9F21E8B42A1053C41D234567890B202', 'Horizon Angel Syndicate', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000003', 'rohan.kapoor@saul.demo', 'Rohan Kapoor', '0x93E2F6C8D0A32F9C53B2164D52E345678901C303', 'Indus DeepTech Fund', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000004', 'kavita.rao@saul.demo', 'Kavita Rao', '0xA4F307D9E1B430AD64C3275E63F456789012D404', 'Deccan Ventures', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000005', 'vikram.joshi@saul.demo', 'Vikram Joshi', '0xB50418E0F2C541BE75D4386F740567890123E505', 'Vanguard Seed DAO', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000006', 'meera.iyer@saul.demo', 'Meera Iyer', '0xC61529F103D652CF86E54970851678901234F606', 'Catalyst FinTech Partners', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000007', 'siddharth.bose@saul.demo', 'Siddharth Bose', '0xD7263A0214E763D097F65A819627890123450707', 'Bengal Bay Angels', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000008', 'ananya.desai@saul.demo', 'Ananya Desai', '0xE8374B1325F874E1A8076B92A738901234561808', 'GreenImpact Guild', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000009', 'dev.malhotra@saul.demo', 'Dev Malhotra', '0xF9485C24360985F2B9187CA3B849012345672909', 'Northstar Capital', TRUE, TRUE),
  ('10000000-0000-0000-0000-000000000010', 'nisha.kulkarni@saul.demo', 'Nisha Kulkarni', '0x0A596D35471A9603CA298DB4C950123456783A10', 'Sahyadri Institutional Trust', TRUE, TRUE),
  ('20000000-0000-0000-0000-000000000001', 'dr.aditi@medicore.demo', 'Dr. Aditi Sharma', '0x1111A1000000000000000000000000000000F001', 'MediCore AI Labs', TRUE, TRUE),
  ('20000000-0000-0000-0000-000000000002', 'karan@greengrid.demo', 'Karan Verma', '0x2222B2000000000000000000000000000000F002', 'GreenGrid Energy Systems', TRUE, TRUE),
  ('20000000-0000-0000-0000-000000000003', 'sneha@edubridge.demo', 'Sneha Krishnan', '0x3333C3000000000000000000000000000000F003', 'EduBridge Learning Pvt Ltd', TRUE, TRUE),
  ('20000000-0000-0000-0000-000000000004', 'tarun@finpilot.demo', 'Tarun Gill', '0x4444D4000000000000000000000000000000F004', 'FinPilot Treasury AI', TRUE, TRUE),
  ('20000000-0000-0000-0000-000000000005', 'lakshmi@agrisense.demo', 'Lakshmi Narayanan', '0x5555E5000000000000000000000000000000F005', 'AgriSense Telemetry', TRUE, TRUE),
  ('30000000-0000-0000-0000-000000000001', 'rajesh.audit@saul.demo', 'Rajesh Subramanian (CFA, CISA)', '0x6666F6000000000000000000000000000000E001', 'Veritas Technical & Financial Audits', TRUE, TRUE),
  ('30000000-0000-0000-0000-000000000002', 'elena.audit@saul.demo', 'Elena Rostova', '0x777707000000000000000000000000000000E002', 'DeepTech Assurance Council', TRUE, TRUE),
  ('30000000-0000-0000-0000-000000000003', 'sanjay.audit@saul.demo', 'Sanjay Hegde', '0x888818000000000000000000000000000000E003', 'Bharat Impact Verification Lab', TRUE, TRUE),
  ('40000000-0000-0000-0000-000000000001', 'protocol.admin@saul.demo', 'Vikramaditya Sen (Protocol Multisig)', '0x999929000000000000000000000000000000A001', 'SAUL Foundation Governance Multisig', TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Roles
INSERT INTO user_roles (profile_id, role, is_active) VALUES
  ('10000000-0000-0000-0000-000000000001', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000002', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000003', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000004', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000005', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000006', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000007', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000008', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000009', 'investor', TRUE),
  ('10000000-0000-0000-0000-000000000010', 'investor', TRUE),
  ('20000000-0000-0000-0000-000000000001', 'founder', TRUE),
  ('20000000-0000-0000-0000-000000000002', 'founder', TRUE),
  ('20000000-0000-0000-0000-000000000003', 'founder', TRUE),
  ('20000000-0000-0000-0000-000000000004', 'founder', TRUE),
  ('20000000-0000-0000-0000-000000000005', 'founder', TRUE),
  ('30000000-0000-0000-0000-000000000001', 'evaluator', TRUE),
  ('30000000-0000-0000-0000-000000000002', 'evaluator', TRUE),
  ('30000000-0000-0000-0000-000000000003', 'evaluator', TRUE),
  ('40000000-0000-0000-0000-000000000001', 'admin', TRUE)
ON CONFLICT (profile_id, role) DO NOTHING;

-- 5 Startups
INSERT INTO startups (id, slug, name, industry, short_description, problem_statement, proposed_solution, verification_status, verified_by, is_simulated, created_by) VALUES
  ('50000000-0000-0000-0000-000000000001', 'medicore-ai', 'MediCore AI', 'Healthcare AI', 'Autonomous clinical triage & radiology pre-screening for Tier-2 hospitals.', 'Regional diagnostic clinics face 48-hour radiology backlogs.', 'Deterministic chest X-ray & CT anomaly triage engine with HL7/FHIR integration.', 'verified', '30000000-0000-0000-0000-000000000001', TRUE, '20000000-0000-0000-0000-000000000001'),
  ('50000000-0000-0000-0000-000000000002', 'greengrid', 'GreenGrid', 'Renewable Energy', 'Bidirectional microgrid balancing controllers for rural solar cooperatives.', 'Rural solar microgrids lose up to 28% generated power.', 'Edge-AI load telemetry & automated battery dispatch units.', 'verified', '30000000-0000-0000-0000-000000000002', TRUE, '20000000-0000-0000-0000-000000000002'),
  ('50000000-0000-0000-0000-000000000003', 'edubridge', 'EduBridge', 'Education Technology', 'Offline-first adaptive STEM lab simulations for vernacular state-board schools.', 'Public schools lack practical lab hardware and broadband.', 'Low-bandwidth tablet lab software syncing via edge routers.', 'verified', '30000000-0000-0000-0000-000000000003', TRUE, '20000000-0000-0000-0000-000000000003'),
  ('50000000-0000-0000-0000-000000000004', 'finpilot', 'FinPilot', 'Financial Technology', 'Automated GST reconciliation & working-capital forecasting for MSME exporters.', 'Exporters lose margin due to delayed GST reconciliations.', 'Automated ERP-to-GSTN reconciliation agent.', 'verified', '30000000-0000-0000-0000-000000000001', TRUE, '20000000-0000-0000-0000-000000000004'),
  ('50000000-0000-0000-0000-000000000005', 'agrisense', 'AgriSense', 'Agricultural Technology', 'LoRaWAN soil moisture & automated drip valve telemetry for horticulture.', 'Smallholder farms face borewell exhaustion.', 'Solar LoRaWAN soil probes connected to drip actuators.', 'verified', '30000000-0000-0000-0000-000000000002', TRUE, '20000000-0000-0000-0000-000000000005')
ON CONFLICT (id) DO NOTHING;

-- Projects (₹10,00,000 target = ₹2,00,000 initial conditional + ₹8,00,000 milestone pool)
INSERT INTO projects (id, startup_id, title, slug, summary, funding_target, initial_financing_allocation, milestone_pool_allocation, settlement_option, status, assigned_evaluator_id, risk_disclosure, is_simulated) VALUES
  ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'MediCore AI', 'medicore-ai', 'Autonomous clinical triage & radiology pre-screening.', 1000000, 200000, 800000, 'revenue_sharing', 'active', '30000000-0000-0000-0000-000000000001', 'Simulated clinical AI compliance risk disclosure.', TRUE),
  ('60000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002', 'GreenGrid', 'greengrid', 'Bidirectional microgrid balancing controllers.', 1000000, 200000, 800000, 'equity_conversion', 'funding', '30000000-0000-0000-0000-000000000002', 'Simulated hardware supply-chain risk disclosure.', TRUE),
  ('60000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000003', 'EduBridge', 'edubridge', 'Offline-first adaptive STEM lab simulations.', 1000000, 200000, 800000, 'debt_forgiveness', 'completed', '30000000-0000-0000-0000-000000000003', 'Simulated edtech adoption benchmark disclosure.', TRUE),
  ('60000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000004', 'FinPilot', 'finpilot', 'Automated GST reconciliation & treasury forecasting.', 1000000, 200000, 800000, 'revenue_sharing', 'under_investigation', '30000000-0000-0000-0000-000000000001', 'Disbursements frozen pending misuse inquiry.', TRUE),
  ('60000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000005', 'AgriSense', 'agrisense', 'LoRaWAN soil moisture & drip valve telemetry.', 1000000, 200000, 800000, 'debt_forgiveness', 'genuine_failure', '30000000-0000-0000-0000-000000000002', 'Confirmed genuine business failure — unused capital refunded.', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Segregated Investment Vaults (Guaranteed conservation invariant)
INSERT INTO investment_vaults (id, project_id, committed_capital, deposited_capital, available_vault_balance, reserved_milestone_capital, disbursed_initial_financing, disbursed_milestone_capital, refunded_capital, is_paused) VALUES
  ('70000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', 150000, 1000000, 80000, 800000, 120000, 0, 0, FALSE),
  ('70000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000000002', 250000, 450000, 200000, 250000, 0, 0, 0, FALSE),
  ('70000000-0000-0000-0000-000000000003', '60000000-0000-0000-0000-000000000003', 0, 1000000, 0, 0, 200000, 800000, 0, FALSE),
  ('70000000-0000-0000-0000-000000000004', '60000000-0000-0000-0000-000000000004', 0, 1000000, 90000, 800000, 110000, 0, 0, TRUE),
  ('70000000-0000-0000-0000-000000000005', '60000000-0000-0000-0000-000000000005', 0, 1000000, 0, 0, 120000, 0, 880000, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Conditional Loans
INSERT INTO conditional_loans (id, project_id, vault_id, authorized_principal, disbursed_principal, outstanding_principal, repaid_principal, forgiven_principal, converted_equity_principal, recovered_principal, status, investor_quorum_approved) VALUES
  ('80000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', 200000, 120000, 120000, 0, 0, 0, 0, 'active', TRUE),
  ('80000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000002', 200000, 0, 0, 0, 0, 0, 0, 'requested', FALSE),
  ('80000000-0000-0000-0000-000000000003', '60000000-0000-0000-0000-000000000003', '70000000-0000-0000-0000-000000000003', 200000, 200000, 0, 0, 200000, 0, 0, 'forgiven', TRUE),
  ('80000000-0000-0000-0000-000000000004', '60000000-0000-0000-0000-000000000004', '70000000-0000-0000-0000-000000000004', 200000, 110000, 110000, 0, 0, 0, 0, 'paused', TRUE),
  ('80000000-0000-0000-0000-000000000005', '60000000-0000-0000-0000-000000000005', '70000000-0000-0000-0000-000000000005', 200000, 120000, 0, 0, 120000, 0, 0, 'forgiven', TRUE)
ON CONFLICT (id) DO NOTHING;

-- MediCore AI Expense Budget Reference (₹80k / ₹50k / ₹40k / ₹30k)
INSERT INTO expense_budgets (project_id, loan_id, category, allocated_amount, spent_amount, is_approved) VALUES
  ('60000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000001', 'Developer payments', 80000, 60000, TRUE),
  ('60000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000001', 'Infrastructure', 50000, 35000, TRUE),
  ('60000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000001', 'Testing', 40000, 15000, TRUE),
  ('60000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000001', 'Operational allowance', 30000, 10000, TRUE)
ON CONFLICT DO NOTHING;

-- Milestones for MediCore AI (₹2L + ₹3L + ₹3L = ₹8L)
INSERT INTO milestones (project_id, sequence_number, name, description, budget_allocation, start_date, expected_completion_date, status, released_amount) VALUES
  ('60000000-0000-0000-0000-000000000001', 1, 'Clinical Triage Core & Validation Study', 'Train baseline thoracic triage model.', 200000, '2026-11-01', '2027-01-15', 'voting_open', 0),
  ('60000000-0000-0000-0000-000000000001', 2, '3-Hospital Pilot Deployment', 'Shadow-mode deployment across 3 hospitals.', 300000, '2027-01-16', '2027-04-30', 'pending', 0),
  ('60000000-0000-0000-0000-000000000001', 3, 'Commercial Rollout & Regulatory Filing', 'CDSCO filing and 12 diagnostic centers.', 300000, '2027-05-01', '2027-09-30', 'pending', 0)
ON CONFLICT (project_id, sequence_number) DO NOTHING;
