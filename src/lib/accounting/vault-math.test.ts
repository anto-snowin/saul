import { describe, expect, it } from "vitest";
import {
  AccountingError,
  applyCommitmentToVault,
  applyDebtForgiveness,
  applyDepositToVault,
  applyMilestoneReleaseToVault,
  applyMisuseRecovery,
  applyRevenueSharePayment,
  applySimulatedEquityConversion,
  applyVaultRefund,
  assertLoanInvariant,
  assertVaultInvariant,
  computeProRataInvestorRefunds,
  validateAndApplyDisbursement,
} from "./vault-math";
import { createInitialSeedState } from "@/lib/demo-seed";

describe("SAUL Vault & Loan Financial Accounting Invariants", () => {
  it("validates all seeded projects satisfy vault and loan conservation invariants", () => {
    const seed = createInitialSeedState();
    for (const p of seed.projects) {
      expect(() => assertVaultInvariant(p.vault)).not.toThrow();
      expect(() => assertLoanInvariant(p.loan)).not.toThrow();
    }
  });

  it("never counts commitments as deposited capital and splits ₹10L into ₹2L available + ₹8L milestone reserve", () => {
    const seed = createInitialSeedState();
    const greenGrid = seed.projects.find((p) => p.slug === "greengrid")!;
    // GreenGrid currently has 450,000 deposited (200k available + 250k reserved)
    const committedVault = applyCommitmentToVault(greenGrid.vault, 100000);
    expect(committedVault.depositedCapital).toBe(450000);
    expect(committedVault.committedCapital).toBe(350000);

    const depositedVault = applyDepositToVault(committedVault, {
      fundingTarget: greenGrid.fundingTarget,
      initialFinancingAllocation: greenGrid.initialFinancingAllocation,
      amount: 550000,
    });
    expect(depositedVault.depositedCapital).toBe(1000000);
    expect(depositedVault.availableVaultBalance).toBe(200000);
    expect(depositedVault.reservedMilestoneCapital).toBe(800000);
    expect(() => assertVaultInvariant(depositedVault)).not.toThrow();
  });

  it("prevents budget overruns, unapproved recipients, and duplicate disbursements", () => {
    const seed = createInitialSeedState();
    const medicore = seed.projects.find((p) => p.slug === "medicore-ai")!;
    const devBudget = medicore.budgets.find((b) => b.category === "Developer payments")!;
    const devRecipient = medicore.approvedRecipients.find(
      (r) => r.allowedCategory === "Developer payments",
    )!;
    const infraRecipient = medicore.approvedRecipients.find(
      (r) => r.allowedCategory === "Infrastructure",
    )!;

    // Overrun (> remaining 20,000 in Developer payments)
    expect(() =>
      validateAndApplyDisbursement({
        vault: medicore.vault,
        loan: medicore.loan,
        budget: devBudget,
        recipient: devRecipient,
        existingDisbursements: medicore.disbursements,
        amount: 25000,
        idempotencyKey: "new-key-1",
      }),
    ).toThrow(AccountingError);

    // Wrong category recipient
    expect(() =>
      validateAndApplyDisbursement({
        vault: medicore.vault,
        loan: medicore.loan,
        budget: devBudget,
        recipient: infraRecipient,
        existingDisbursements: medicore.disbursements,
        amount: 10000,
        idempotencyKey: "new-key-2",
      }),
    ).toThrow(AccountingError);

    // Duplicate idempotency key
    expect(() =>
      validateAndApplyDisbursement({
        vault: medicore.vault,
        loan: medicore.loan,
        budget: devBudget,
        recipient: devRecipient,
        existingDisbursements: medicore.disbursements,
        amount: 10000,
        idempotencyKey: "mc-inv-2026-001",
      }),
    ).toThrow(AccountingError);

    // Valid disbursement
    const res = validateAndApplyDisbursement({
      vault: medicore.vault,
      loan: medicore.loan,
      budget: devBudget,
      recipient: devRecipient,
      existingDisbursements: medicore.disbursements,
      amount: 15000,
      idempotencyKey: "mc-inv-2026-999",
    });
    expect(res.vault.availableVaultBalance).toBe(65000);
    expect(res.vault.disbursedInitialFinancing).toBe(135000);
    expect(res.loan.outstandingPrincipal).toBe(135000);
    expect(res.budget.spentAmount).toBe(75000);
  });

  it("releases milestone funds strictly from reservedMilestoneCapital", () => {
    const seed = createInitialSeedState();
    const medicore = seed.projects.find((p) => p.slug === "medicore-ai")!;
    const ms1 = medicore.milestones[0]!;
    const { vault, milestone } = applyMilestoneReleaseToVault({
      vault: medicore.vault,
      milestone: ms1,
    });
    expect(vault.reservedMilestoneCapital).toBe(600000);
    expect(vault.disbursedMilestoneCapital).toBe(200000);
    expect(milestone.status).toBe("approved_released");
  });

  it("handles all 3 settlement modes and failure/misuse outcomes cleanly", () => {
    const seed = createInitialSeedState();
    const medicore = seed.projects.find((p) => p.slug === "medicore-ai")!;

    // Revenue share
    const rev = applyRevenueSharePayment({
      loan: medicore.loan,
      settlement: medicore.settlement,
      reportedRevenue: 500000,
      period: "2026-12",
    });
    expect(rev.remittedAmount).toBe(40000);
    expect(rev.loan.repaidPrincipal).toBe(40000);
    expect(rev.loan.outstandingPrincipal).toBe(80000);

    // Debt forgiveness
    const forg = applyDebtForgiveness({
      loan: rev.loan,
      settlement: rev.settlement,
    });
    expect(forg.forgivenAmount).toBe(80000);
    expect(forg.loan.outstandingPrincipal).toBe(0);

    // Simulated equity conversion
    const eq = applySimulatedEquityConversion({
      loan: medicore.loan,
      settlement: {
        ...medicore.settlement,
        settlementOption: "equity_conversion",
        equityValuation: 10000000,
      },
      deposits: medicore.deposits,
    });
    expect(eq.loan.convertedEquityPrincipal).toBe(120000);
    expect(eq.settlement.equityEntitlements?.length).toBe(3);

    // Genuine failure pro-rata refund
    const refunds = computeProRataInvestorRefunds({
      vault: medicore.vault,
      deposits: medicore.deposits,
    });
    expect(refunds.refundableTotal).toBe(880000);
    const refundedVault = applyVaultRefund(medicore.vault);
    expect(refundedVault.vault.refundedCapital).toBe(880000);
    expect(refundedVault.vault.availableVaultBalance).toBe(0);
    expect(refundedVault.vault.reservedMilestoneCapital).toBe(0);

    // Misuse recovery
    const finpilot = seed.projects.find((p) => p.slug === "finpilot")!;
    const misuse = applyMisuseRecovery({
      vault: finpilot.vault,
      loan: finpilot.loan,
      recoveryAmount: 75000,
    });
    expect(misuse.vault.isPaused).toBe(true);
    expect(misuse.vault.refundedCapital).toBe(890000);
    expect(misuse.loan.recoveredPrincipal).toBe(75000);
    expect(misuse.loan.outstandingPrincipal).toBe(35000);
  });
});
