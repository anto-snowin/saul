# SAUL Platform Architecture

**SAUL — Startup Accountability & Unified Lending**  
*"Fund Startups. Enforce Accountability."*

## 1. System Overview

SAUL is a decentralized startup financing and investor-protection protocol built around project-specific investment vaults, conditional initial financing, budget-capped disbursements, independent off-chain verification, investor governance voting, and hybrid settlement.

```
┌───────────────────────────────────────────────────────────────────────────┐
│                         Next.js App Router Frontend                       │
│   Marketing Landing │ Investor │ Startup │ Evaluator │ Admin Portals      │
│   (TypeScript, Tailwind CSS, shadcn/ui, Recharts, Framer Motion)          │
└───────────────────────────────┬───────────────────────┬───────────────────┘
                                │                       │
                      REST / Route Handlers       wagmi + viem + RainbowKit
                                │                       │
┌───────────────────────────────▼───────────┐ ┌─────────▼───────────────────┐
│        Server Application Layer           │ │    Base Sepolia / EVM       │
│  • Nonce-based Wallet + Session Auth      │ │  • ProjectRegistry.sol      │
│  • Strict RBAC & Audit Logging            │ │  • InvestmentVault.sol      │
│  • Accounting & Validation Engine (Zod)   │ │  • ConditionalLoan.sol      │
│  • Evidence Hashing & Access Control      │ │  • DisbursementController   │
└───────────────────────────────┬───────────┘ │  • MilestoneManager.sol     │
                                │             │  • GovernanceDispute.sol    │
┌───────────────────────────────▼───────────┐ │  • MockStablecoin (sINR)    │
│      PostgreSQL / Supabase (+ RLS)        │ └─────────────────────────────┘
│  25 Normalized Tables + Constraints       │
│  + Prototype Local Persistence Adapter    │
└───────────────────────────────────────────┘
```

## 2. Core Architectural Guarantees

1. **Per-Project Segregated Vaults:** Each startup project has its own isolated accounting ledger and `InvestmentVault` contract. Funds deposited into Startup A can never fund Startup B.
2. **Strict Verification Tiering:** Every claim and data point is explicitly classified as one of:
   - `ON_CHAIN_VERIFIED` — Confirmed by EVM contract state / transaction receipt.
   - `EVALUATOR_VERIFIED` — Independently reviewed off-chain evidence with signed evaluator decision.
   - `UNVERIFIED_SUBMISSION` — Founder-submitted budget, invoice, or milestone evidence awaiting verification.
3. **Server-Enforced RBAC:** Frontend route guards improve UX only; all authorization checks (`INVESTOR`, `FOUNDER`, `EVALUATOR`, `ADMIN`) are enforced inside Next.js Route Handlers and Supabase Row Level Security (RLS) policies.
4. **No Double Counting:** Investor commitments, deposited capital, reserved milestone capital, disbursed initial financing, disbursed milestone capital, and refunded funds occupy mutually exclusive states.
5. **Multisig Governance Boundaries:** Administrators cannot arbitrarily withdraw investor funds. Critical protocol pauses and recoveries require multisignature and governance authorization.

## 3. Directory Structure

- `src/app/` — Next.js App Router pages (`(marketing)`, `(auth)`, `investor/`, `startup/`, `evaluator/`, `admin/`, `api/`).
- `src/components/` — Reusable UI primitives, layout shells, charts, vault cards, financing wizards, milestone timelines, governance panels, modals.
- `src/features/` — Domain-oriented UI workflows (`investor`, `startup`, `evaluator`, `admin`, `financing`, `investment`, `settlement`, `governance`).
- `src/lib/` — Accounting invariants, Supabase client/server wrappers, blockchain/wagmi config, Zod schemas, cryptographic/auth helpers.
- `src/services/` — Server-side transactional business services and persistence adapters (Supabase PostgreSQL + prototype fallback).
- `contracts/` — Modular Solidity contracts (`src/`), comprehensive unit/integration tests (`test/`), and deployment scripts (`script/`).
- `supabase/` — PostgreSQL migrations (`migrations/`), Row Level Security policies, and `seed.sql` demo dataset.
- `docs/` — Architecture, financial model, smart contract specifications, security controls, and API reference.
