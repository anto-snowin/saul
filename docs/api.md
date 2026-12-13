# SAUL Protocol API Reference

All state-mutating endpoints validate inputs with Zod (`src/lib/validation/schemas.ts`), enforce RBAC via signed HTTP-only session cookies, and record entries in `audit_logs`.

| Method & Path | Required Role(s) | Purpose |
|---|---|---|
| `GET /api/health` | Public | Protocol health, active chain ID, Supabase config status |
| `GET /api/state` | Public / Scoped | Cohort projects, transactions, notifications, privileged users/audit logs |
| `POST /api/auth/nonce` | Public | Issue EIP-191 wallet sign-in challenge |
| `POST /api/auth/verify` | Public | Verify wallet signature & issue `saul_session` cookie |
| `POST /api/auth/session` | Public | Email login, registration (`register`), or demo persona switch (`demo`) |
| `GET /api/auth/me` | Public | Inspect active authenticated session & notifications |
| `POST /api/auth/logout` | Public | Clear `saul_session` cookie |
| `POST /api/faucet` | `investor` | Mint simulated `sINR` test tokens for prototype deposits |
| `GET /api/projects` | Public | List startup projects and protocol config |
| `POST /api/projects` | `founder` | Create startup proposal, segregated vault, budgets, and milestones |
| `POST /api/investments` | `investor` | Execute vault escrow deposit (`deposit`) or non-deposited pledge (`commitment`) |
| `POST /api/financing` | `founder` | Request conditional loan, whitelist vendor, execute controlled disbursement, or submit budget revision |
| `POST /api/evidence` | `founder`, `investor`, `evaluator` | Validate file (MIME/size), compute SHA-256 digest, pin to IPFS/simulated CID |
| `POST /api/milestones/submit` | `founder` | Attach evidence CID/hash and submit or resubmit milestone |
| `POST /api/evaluator/review` | `evaluator` | Verify startup, approve/reject conditional loan, verify expenses, approve/revision/reject milestones |
| `POST /api/governance/vote` | `investor` | Cast deposit-weighted ballot; triggers automatic milestone release upon quorum |
| `POST /api/settlement` | `founder`, `evaluator`, `admin` | Execute Debt Forgiveness, Simulated Equity Conversion, or Simulated Revenue Share payment |
| `POST /api/disputes` | `investor`, `founder`, `evaluator` | Open dispute (auto-pauses vault), submit founder response, resolve investigation (cleared / genuine failure / misuse) |
| `POST /api/admin` | `admin` | Multisig vault/global pause, update quorum/approval parameters, assign evaluators, manage roles |
| `PATCH /api/notifications` | Authenticated | Mark user notifications as read |
