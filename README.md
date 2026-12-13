# SAUL — Startup Accountability & Unified Lending

> **"Fund Startups. Enforce Accountability."**

SAUL is a decentralized startup financing and investor-protection protocol built around **project-specific investment vaults**, **conditional initial financing**, **budget-capped disbursements**, **independent milestone verification**, **investor quorum governance**, and **hybrid financial settlement**.

> **Prototype Notice:** SAUL runs in simulated prototype mode using a mock ERC-20 stablecoin (`sINR`, pegged 1:1 with `₹1` for demonstration) and simulated legal/equity settlement records on **Base Sepolia**. Do not deploy real capital without formal legal and security audits.

---

## Core Problem & Principle

**"Startups should receive the capital they need to build, but investor money should never be released without predefined accountability."**

Traditional startup funding hands founders unconditional lump sums with limited visibility into fund usage, weak milestone accountability, and no systematic distinction between honest startup failure and deliberate misuse. SAUL resolves this with segregated smart-contract investment vaults and enforced spending controls.

---

## Core Financial Model (Reference Configuration)

Every startup project maintains an isolated accounting ledger (configurable per project):

| Allocation Component | Amount (₹ / sINR) | Release & Governance Mechanism |
|---|---:|---|
| **Total Funding Target** | **₹10,00,000** | Project-specific `InvestmentVault` cap |
| **Initial Conditional Financing** | **₹2,00,000** | Conditional loan governed by category budgets & approved recipients |
| **Milestone 1 Allocation** | **₹2,00,000** | Evaluator evidence verification + investor quorum vote |
| **Milestone 2 Allocation** | **₹3,00,000** | Evaluator evidence verification + investor quorum vote |
| **Milestone 3 Allocation** | **₹3,00,000** | Evaluator evidence verification + investor quorum vote |

### Conditional Initial Financing Breakdown (₹2,00,000)

- **Developer Payments:** ₹80,000
- **Infrastructure:** ₹50,000
- **Testing & QA:** ₹40,000
- **Operational Allowance:** ₹30,000

### Accounting Conservation Invariants

1. **Vault Capital Conservation:**
   `depositedCapital = availableVaultBalance + reservedMilestoneCapital + disbursedInitialFinancing + disbursedMilestoneCapital + refundedCapital`
2. **Loan Obligation Conservation:**
   `disbursedPrincipal = outstandingPrincipal + repaidPrincipal + forgivenPrincipal + convertedEquityPrincipal + recoveredPrincipal`
3. **Commitments vs. Deposits:** Unfunded investor commitments are tracked separately and are **never** counted as deposited vault liquidity.

---

## Epistemic Verification Tiers

SAUL never treats a blockchain transaction alone as proof of real-world service delivery:

1. **On-Chain Verified** — Token deposits, vault escrow balances, disbursement limits, and investor votes confirmed on ledger.
2. **Evaluator Verified** — Invoices, technical benchmarks, and milestone evidence signed off by an independent evaluator.
3. **Unverified Submission** — Founder-submitted claims or invoices awaiting independent review.

---

## Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript (strict), Tailwind CSS, Framer Motion, Recharts, Lucide Icons
- **Web3:** Solidity, Hardhat, OpenZeppelin Contracts (`AccessControl`, `ReentrancyGuard`, `Pausable`, `SafeERC20`), `wagmi`, `viem`, RainbowKit (Base Sepolia)
- **Backend & Database:** Next.js Route Handlers, Zod validation, Supabase PostgreSQL with Row Level Security (RLS), plus an atomic local runtime persistence adapter for instant demo execution
- **Testing:** Vitest (unit/accounting tests), Playwright (E2E tests), Hardhat (smart contract tests)

---

## Repository Structure

```text
src/
  app/
    (marketing)/       # Public landing page, startups explorer, protocol guide
    (auth)/            # Login & registration (wallet signature + role demo access)
    investor/          # Investor dashboard, vaults, milestones, governance, disputes
    startup/           # Founder dashboard, proposal wizard, conditional financing, expenses, settlement
    evaluator/         # Verification desk, expense & milestone review, dispute investigations
    admin/             # User/role management, protocol parameters, multisig emergency pause
    api/               # Validated & RBAC-enforced Next.js Route Handlers
  components/          # Reusable UI primitives, charts, vault visualizations, modals
  features/            # Feature workflows across roles & protocol engines
  lib/
    accounting/        # Pure, unit-tested vault & loan invariant math
    auth/              # Signed session cookies, wallet nonce verification, RBAC guards
    blockchain/        # wagmi configuration & contract ABIs
    supabase/          # SSR & browser Supabase client wrappers
  services/            # Transactional persistence & domain services
contracts/             # Modular Solidity contracts, tests, and deployment scripts
supabase/
  migrations/          # 25-table PostgreSQL schema + RLS policies
  seed.sql             # Simulated demo cohort (5 startups, 10 investors, 3 evaluators, 1 admin)
docs/                  # Architecture, financial model, smart contracts, security & API docs
```

---

## Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and supply your Supabase, WalletConnect, and Base Sepolia values if running against external services. Out of the box, SAUL runs safely in simulated local prototype mode without external secrets.
   ```bash
   cp .env.example .env.local
   ```
3. **Run development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
4. **Run verification & smart-contract checks:**
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run contracts:compile
   npm run contracts:test
   npm run build
   ```

5. **Deploy smart contracts to Base Sepolia (optional):**
   Set `BASE_SEPOLIA_RPC_URL` and `DEPLOYER_PRIVATE_KEY` in `.env.local`, then run:
   ```bash
   npm --prefix contracts run deploy:base-sepolia
   ```

---

## Documentation Index

- [System Architecture](docs/architecture.md)
- [Financial & Accounting Model](docs/financial-model.md)
- [Smart Contract Architecture](docs/smart-contracts.md)
- [Security & Financial Safety](docs/security.md)
- [API Reference](docs/api.md)
