# SAUL Security & Financial Safety Model

## 1. Threat Mitigations & Access Boundaries

- **Server-Side RBAC Enforcement:** Every Next.js Route Handler (`/api/investments`, `/api/projects`, `/api/financing`, `/api/milestones/submit`, `/api/evaluator/review`, `/api/governance/vote`, `/api/settlement`, `/api/disputes`, `/api/admin`) verifies an HMAC-SHA256 signed HTTP-only session cookie (`saul_session`) and enforces explicit role and resource ownership checks.
- **Database Row Level Security (RLS):** `supabase/migrations/0001_initial_schema.sql` enforces database-level policies (`saul_has_role`, `saul_current_profile_id`) and SQL `CHECK` constraints guaranteeing vault and loan conservation invariants.
- **Nonce-Based Wallet Authentication:** `/api/auth/nonce` generates an expiring EIP-191 challenge message verified cryptographically via `viem.verifyMessage` in `/api/auth/verify`.
- **Separation of Duties:**
  - Founders can never approve their own financing requests, budgets, milestones, or dispute outcomes (enforced in both API handlers and Solidity contracts).
  - Administrators have **no** arbitrary withdrawal endpoints in `InvestmentVault.sol` or `/api/admin`. Critical pause and parameter updates require 2-of-3 multisig confirmation.
- **No Double Counting:** Unfunded commitments, available initial financing, reserved milestone capital, disbursed funds, and refunded capital are stored in mutually exclusive buckets validated after every mutation.
- **Upload & Evidence Integrity:** `/api/evidence` enforces MIME allowlist (`PDF`, `PNG`, `JPEG`, `TXT`, `JSON`) and a 15 MB ceiling, computing server-side SHA-256 digests before assigning IPFS CIDs.
- **Zero Secret Leakage:** `.env`, `.env.local`, private keys, mnemonics, and deployment credentials are excluded via `.gitignore`. Client bundles never read `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SESSION_SECRET`, `PINATA_JWT`, or `DEPLOYER_PRIVATE_KEY`.

## 2. Epistemic Verification Discipline

SAUL explicitly distinguishes three verification tiers across all tables and dashboards:
1. `on_chain_verified` — Cryptographic/vault ledger state transitions.
2. `evaluator_verified` — Off-chain invoices, deliverables, and investigations signed by an independent evaluator.
3. `unverified_submission` — Newly uploaded founder submissions prior to independent review.

## 3. Prototype Boundaries

This repository runs with simulated mock stablecoins (`sINR`) and simulated equity/revenue-sharing legal records on Base Sepolia. Do not deploy with real financial instruments without external smart-contract auditing and regulatory legal counsel.
