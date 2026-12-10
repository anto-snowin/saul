# SAUL Financial & Accounting Model

## 1. Core Financial Invariants

Every startup project in SAUL uses an isolated financial ledger. To prevent double counting and unauthorized fund movement, the protocol enforces two strict conservation equations.

### Equation A — Vault Capital Conservation

$$\text{DepositedCapital} = \text{AvailableVaultBalance} + \text{ReservedMilestoneCapital} + \text{DisbursedInitialFinancing} + \text{DisbursedMilestoneCapital} + \text{RefundedCapital}$$

- **Committed Capital (`committed_capital`):** Investor pledges before on-chain / vault settlement. *Never counted as deposited capital.*
- **Deposited Capital (`deposited_capital`):** Actual mock stablecoin (`sINR`, pegged 1:1 with `₹1` in prototype mode) transferred into the project vault.
- **Available Vault Balance (`available_vault_balance`):** Deposited funds allocated toward the approved initial conditional financing tranche that have not yet been disbursed.
- **Reserved Milestone Capital (`reserved_milestone_capital`):** Deposited funds strictly locked for upcoming milestones. Cannot be touched by initial financing disbursements.
- **Disbursed Initial Financing (`disbursed_initial_financing`):** Capital released under budget-capped conditional loan disbursements.
- **Disbursed Milestone Capital (`disbursed_milestone_capital`):** Capital released after milestone evidence passes evaluator review and investor quorum voting.
- **Refunded Capital (`refunded_capital`):** Locked unused capital returned pro-rata to investors upon confirmed Genuine Failure or Misuse recovery.

### Equation B — Conditional Loan Obligation Conservation

$$\text{DisbursedLoanPrincipal} = \text{OutstandingConditionalLoan} + \text{RepaidPrincipal} + \text{ForgivenPrincipal} + \text{ConvertedEquityPrincipal} + \text{RecoveredPrincipal}$$

## 2. Reference Demonstration Configuration

All parameters are configurable per startup project. The standard reference configuration is:

| Component | Allocation (₹ / sINR) | Control Mechanism |
|---|---:|---|
| **Total Funding Target** | **₹10,00,000** | Project Vault Cap |
| Initial Conditional Financing | ₹2,00,000 | Conditional Loan + Budget Controller |
| Milestone 1 Allocation | ₹2,00,000 | Evaluator Review + Investor Vote |
| Milestone 2 Allocation | ₹3,00,000 | Evaluator Review + Investor Vote |
| Milestone 3 Allocation | ₹3,00,000 | Evaluator Review + Investor Vote |

### Initial Conditional Financing Budget Breakdown (₹2,00,000)

| Approved Spending Category | Cap (₹ / sINR) | Enforcement |
|---|---:|---|
| Developer Payments | ₹80,000 | Approved recipient whitelist + cap check |
| Infrastructure | ₹50,000 | Approved recipient whitelist + cap check |
| Testing | ₹40,000 | Approved recipient whitelist + cap check |
| Operational Allowance | ₹30,000 | Approved recipient whitelist + cap check |

Any disbursement exceeding category caps, targeting an unapproved recipient, reusing an invoice/idempotency key, or altering an unapproved budget is rejected at both the application service layer and smart contract `DisbursementController`.

## 3. Hybrid Settlement Options

Selected and agreed before financing activation:

1. **Option A — Debt Forgiveness:** Upon verified completion of all final project conditions, `OutstandingConditionalLoan` moves to `ForgivenPrincipal`, bringing loan balance to `₹0`.
2. **Option B — Simulated Equity Conversion:** `OutstandingConditionalLoan` converts into a simulated equity entitlement record (`conversion_valuation`, `equity_percentage`, investor pro-rata shares). Clearly labeled as simulated contractual entitlement, not legally enforceable on-chain securities.
3. **Option C — Revenue Sharing:** Startup remits a fixed revenue share percentage (e.g., 8% of simulated monthly revenue) until `RepaidPrincipal` reaches the agreed repayment cap (e.g., 1.25x principal) or term expiry.

## 4. Failure & Misuse Resolution Math

- **Genuine Business Failure:** Evaluator verifies spending & absence of fraud; investor governance confirms genuine failure -> remaining `OutstandingConditionalLoan` is forgiven (`ForgivenPrincipal`), and `AvailableVaultBalance + ReservedMilestoneCapital` becomes refundable pro-rata to depositors (`RefundedCapital`).
- **Deliberate Fund Misuse:** Complaint triggers immediate vault pause (`disbursements_paused = true`). Independent evaluator investigates. Confirmed misuse triggers recovery claims against misappropriated disbursed funds while 100% of remaining `AvailableVaultBalance + ReservedMilestoneCapital` stays protected and refundable to investors.
