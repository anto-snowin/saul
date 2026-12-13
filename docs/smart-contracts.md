# SAUL Smart Contract Architecture

All Solidity contracts live under `contracts/src/` targeting Solidity `0.8.24` and OpenZeppelin Contracts v5 (`AccessControl`, `ReentrancyGuard`, `Pausable`, `SafeERC20`).

## Contract Modules

1. **`MockStablecoin.sol` (`sINR`)**
   - Simulated ERC-20 stablecoin for Base Sepolia prototype demonstrations (`1e18` units = `1 sINR`).
   - Provides controlled faucet minting (`MAX_FAUCET_MINT = 2,000,000 sINR`) for test wallets.
2. **`ProjectRegistry.sol`**
   - Registers startup projects with isolated funding targets (`fundingTarget == initialFinancingAllocation + milestonePoolAllocation`), settlement charter (`DebtForgiveness | EquityConversion | RevenueSharing`), voting quorum/approval thresholds (bps), and assigned independent evaluator.
   - Enforces `msg.sender != p.founder` inside `verifyProject` so founders cannot self-verify.
3. **`InvestmentVault.sol`**
   - Per-project segregated escrow ledger (`mapping(uint256 => VaultAccounting)`).
   - Tracks commitments (`recordCommitment`) separately from settled token deposits (`deposit`).
   - Enforces the vault capital conservation invariant on every state transition:
     `depositedCapital == availableVaultBalance + reservedMilestoneCapital + disbursedInitialFinancing + disbursedMilestoneCapital + refundedCapital`
   - Contains **zero** arbitrary admin withdrawal functions; refunds (`enableRefunds` + `claimRefund`) return locked capital pro-rata strictly to original depositors.
4. **`ConditionalLoan.sol`**
   - Records initial conditional financing obligations (`authorizedPrincipal`, `disbursedPrincipal`, `outstandingPrincipal`, `repaidPrincipal`, `forgivenPrincipal`, `convertedEquityPrincipal`, `recoveredPrincipal`).
   - Requires dual authorization (`approveByEvaluator` + `approveByGovernance`) prior to disbursements.
   - Implements `forgiveLoan`, `recordEquityConversion`, `recordRevenueRepayment`, and `initiateRecovery`.
5. **`DisbursementController.sol`**
   - Enforces per-category spending caps (`configureBudgetCategory`, `approveBudgetCategory`), approved recipient whitelists (`setApprovedRecipient`), and duplicate payout idempotency (`usedIdempotencyKeys`).
   - Budget revisions automatically clear `approved = false` until re-authorized by an independent evaluator.
6. **`MilestoneManager.sol`**
   - Tracks milestone evidence CIDs and SHA-256 hashes (`submitEvidence`).
   - Independent evaluator transitions milestones to `VotingOpen`, `RevisionRequested` (14-day grace period), or `EvaluatorRejected` (14-day grace period).
   - Deposit-weighted investor voting (`castVote`) automatically releases locked milestone funds from `InvestmentVault.reservedMilestoneCapital` upon meeting quorum and approval thresholds.
7. **`GovernanceDispute.sol`**
   - Manages initial loan governance votes, dispute filings (`openDispute` immediately pauses the project vault), founder response submission (`submitFounderResponse`), and independent investigation resolution (`Cleared`, `GenuineFailure`, `DeliberateMisuse`).
   - Enforces 2-of-N multisignature confirmations (`proposeMultisigPause`, `confirmMultisigPause`) for administrative pauses.

## Compiling, Testing & Deploying

```bash
npm --prefix contracts install
npm run contracts:compile
npm run contracts:test
npm --prefix contracts run deploy:base-sepolia
```
