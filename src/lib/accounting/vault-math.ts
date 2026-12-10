import type {
  ApprovedRecipient,
  ConditionalLoan,
  ExpenseBudgetCategory,
  InvestmentVault,
  InvestorDeposit,
  LoanDisbursement,
  Milestone,
  SettlementAgreement,
} from "@/types/saul";

export class AccountingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountingError";
  }
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function assertVaultInvariant(vault: InvestmentVault): void {
  const fields = [
    vault.committedCapital,
    vault.depositedCapital,
    vault.availableVaultBalance,
    vault.reservedMilestoneCapital,
    vault.disbursedInitialFinancing,
    vault.disbursedMilestoneCapital,
    vault.refundedCapital,
  ];
  if (fields.some((n) => !Number.isFinite(n) || n < 0)) {
    throw new AccountingError("Vault accounting balances cannot be negative or non-finite.");
  }
  const sum = roundCurrency(
    vault.availableVaultBalance +
      vault.reservedMilestoneCapital +
      vault.disbursedInitialFinancing +
      vault.disbursedMilestoneCapital +
      vault.refundedCapital,
  );
  if (Math.abs(sum - roundCurrency(vault.depositedCapital)) > 0.01) {
    throw new AccountingError(
      `Vault invariant violated: deposited (${vault.depositedCapital}) != partitioned sum (${sum}).`,
    );
  }
}

export function assertLoanInvariant(loan: ConditionalLoan): void {
  const fields = [
    loan.authorizedPrincipal,
    loan.disbursedPrincipal,
    loan.outstandingPrincipal,
    loan.repaidPrincipal,
    loan.forgivenPrincipal,
    loan.convertedEquityPrincipal,
    loan.recoveredPrincipal,
  ];
  if (fields.some((n) => !Number.isFinite(n) || n < 0)) {
    throw new AccountingError("Loan principal figures cannot be negative or non-finite.");
  }
  if (roundCurrency(loan.disbursedPrincipal) > roundCurrency(loan.authorizedPrincipal) + 0.01) {
    throw new AccountingError("Disbursed principal exceeds authorized loan principal.");
  }
  const sum = roundCurrency(
    loan.outstandingPrincipal +
      loan.repaidPrincipal +
      loan.forgivenPrincipal +
      loan.convertedEquityPrincipal +
      loan.recoveredPrincipal,
  );
  if (Math.abs(sum - roundCurrency(loan.disbursedPrincipal)) > 0.01) {
    throw new AccountingError(
      `Loan invariant violated: disbursed (${loan.disbursedPrincipal}) != partitioned sum (${sum}).`,
    );
  }
}

export function applyDepositToVault(
  vault: InvestmentVault,
  params: {
    fundingTarget: number;
    initialFinancingAllocation: number;
    amount: number;
  },
): InvestmentVault {
  assertVaultInvariant(vault);
  const amount = roundCurrency(params.amount);
  if (amount <= 0) {
    throw new AccountingError("Deposit amount must be greater than zero.");
  }
  if (vault.isPaused) {
    throw new AccountingError("Vault is currently paused; new deposits are disabled.");
  }
  const newDeposited = roundCurrency(vault.depositedCapital + amount);
  if (newDeposited > roundCurrency(params.fundingTarget) + 0.01) {
    throw new AccountingError(
      `Deposit exceeds funding target cap (${params.fundingTarget}). Remaining capacity: ${roundCurrency(
        params.fundingTarget - vault.depositedCapital,
      )}.`,
    );
  }

  const fundedInitialSoFar = roundCurrency(
    vault.availableVaultBalance + vault.disbursedInitialFinancing,
  );
  const remainingInitialNeed = Math.max(
    0,
    roundCurrency(params.initialFinancingAllocation - fundedInitialSoFar),
  );
  const toAvailable = roundCurrency(Math.min(amount, remainingInitialNeed));
  const toReservedMilestone = roundCurrency(amount - toAvailable);

  const nextVault: InvestmentVault = {
    ...vault,
    depositedCapital: newDeposited,
    availableVaultBalance: roundCurrency(vault.availableVaultBalance + toAvailable),
    reservedMilestoneCapital: roundCurrency(vault.reservedMilestoneCapital + toReservedMilestone),
  };
  assertVaultInvariant(nextVault);
  return nextVault;
}

export function applyCommitmentToVault(vault: InvestmentVault, amount: number): InvestmentVault {
  if (amount <= 0) {
    throw new AccountingError("Commitment amount must be greater than zero.");
  }
  return {
    ...vault,
    committedCapital: roundCurrency(vault.committedCapital + amount),
  };
}

export function validateAndApplyDisbursement(params: {
  vault: InvestmentVault;
  loan: ConditionalLoan;
  budget: ExpenseBudgetCategory;
  recipient: ApprovedRecipient;
  existingDisbursements: LoanDisbursement[];
  amount: number;
  idempotencyKey: string;
}): {
  vault: InvestmentVault;
  loan: ConditionalLoan;
  budget: ExpenseBudgetCategory;
} {
  const { vault, loan, budget, recipient, existingDisbursements, idempotencyKey } = params;
  const amount = roundCurrency(params.amount);

  assertVaultInvariant(vault);
  assertLoanInvariant(loan);

  if (amount <= 0) {
    throw new AccountingError("Disbursement amount must be positive.");
  }
  if (vault.isPaused) {
    throw new AccountingError("Disbursements are blocked because the project vault is paused.");
  }
  if (loan.status !== "approved" && loan.status !== "active") {
    throw new AccountingError(
      `Conditional loan must be approved or active before disbursing (current: ${loan.status}).`,
    );
  }
  if (!loan.investorQuorumApproved || !loan.evaluatorApprovedBy) {
    throw new AccountingError(
      "Both independent evaluator approval and investor approval are required prior to disbursement.",
    );
  }
  if (!budget.isApproved) {
    throw new AccountingError("Target expense budget category is not approved.");
  }
  if (!recipient.isActive) {
    throw new AccountingError("Recipient is not active on the approved vendor whitelist.");
  }
  if (recipient.allowedCategory !== budget.category) {
    throw new AccountingError(
      `Recipient "${recipient.recipientName}" is approved for "${recipient.allowedCategory}", not "${budget.category}".`,
    );
  }
  if (existingDisbursements.some((d) => d.idempotencyKey === idempotencyKey)) {
    throw new AccountingError("Duplicate disbursement blocked by idempotency key.");
  }

  const nextCategorySpent = roundCurrency(budget.spentAmount + amount);
  if (nextCategorySpent > roundCurrency(budget.allocatedAmount) + 0.01) {
    throw new AccountingError(
      `Disbursement exceeds "${budget.category}" limit (${budget.allocatedAmount}). Remaining: ${roundCurrency(
        budget.allocatedAmount - budget.spentAmount,
      )}.`,
    );
  }

  const recipientTotalSpent = existingDisbursements
    .filter((d) => d.recipientId === recipient.id && d.status === "executed")
    .reduce((acc, d) => acc + d.amount, 0);
  if (roundCurrency(recipientTotalSpent + amount) > roundCurrency(recipient.maxAllocation) + 0.01) {
    throw new AccountingError(
      `Disbursement exceeds recipient cap (${recipient.maxAllocation}) for ${recipient.recipientName}.`,
    );
  }

  if (amount > roundCurrency(vault.availableVaultBalance) + 0.01) {
    throw new AccountingError(
      `Insufficient available initial financing balance (${vault.availableVaultBalance}). Reserved milestone capital cannot be used.`,
    );
  }
  if (roundCurrency(loan.disbursedPrincipal + amount) > roundCurrency(loan.authorizedPrincipal) + 0.01) {
    throw new AccountingError("Disbursement exceeds authorized conditional loan principal.");
  }

  const nextVault: InvestmentVault = {
    ...vault,
    availableVaultBalance: roundCurrency(vault.availableVaultBalance - amount),
    disbursedInitialFinancing: roundCurrency(vault.disbursedInitialFinancing + amount),
  };
  const nextLoan: ConditionalLoan = {
    ...loan,
    status: "active",
    disbursedPrincipal: roundCurrency(loan.disbursedPrincipal + amount),
    outstandingPrincipal: roundCurrency(loan.outstandingPrincipal + amount),
  };
  const nextBudget: ExpenseBudgetCategory = {
    ...budget,
    spentAmount: nextCategorySpent,
  };

  assertVaultInvariant(nextVault);
  assertLoanInvariant(nextLoan);

  return { vault: nextVault, loan: nextLoan, budget: nextBudget };
}

export function applyMilestoneReleaseToVault(params: {
  vault: InvestmentVault;
  milestone: Milestone;
}): {
  vault: InvestmentVault;
  milestone: Milestone;
} {
  const { vault, milestone } = params;
  assertVaultInvariant(vault);

  if (vault.isPaused) {
    throw new AccountingError("Vault is paused; milestone funds cannot be released.");
  }
  if (milestone.status === "approved_released" || milestone.releasedAmount > 0) {
    throw new AccountingError("Milestone capital has already been released.");
  }
  const amount = roundCurrency(milestone.budgetAllocation);
  if (amount > roundCurrency(vault.reservedMilestoneCapital) + 0.01) {
    throw new AccountingError(
      `Insufficient reserved milestone capital (${vault.reservedMilestoneCapital}) for release (${amount}).`,
    );
  }

  const nextVault: InvestmentVault = {
    ...vault,
    reservedMilestoneCapital: roundCurrency(vault.reservedMilestoneCapital - amount),
    disbursedMilestoneCapital: roundCurrency(vault.disbursedMilestoneCapital + amount),
  };
  const nextMilestone: Milestone = {
    ...milestone,
    status: "approved_released",
    releasedAmount: amount,
    releasedAt: new Date().toISOString(),
  };

  assertVaultInvariant(nextVault);
  return { vault: nextVault, milestone: nextMilestone };
}

export function applyRevenueSharePayment(params: {
  loan: ConditionalLoan;
  settlement: SettlementAgreement;
  reportedRevenue: number;
  period: string;
}): {
  loan: ConditionalLoan;
  settlement: SettlementAgreement;
  remittedAmount: number;
} {
  const { loan, settlement, reportedRevenue, period } = params;
  assertLoanInvariant(loan);

  if (settlement.settlementOption !== "revenue_sharing") {
    throw new AccountingError("Project settlement option is not revenue sharing.");
  }
  if (reportedRevenue <= 0) {
    throw new AccountingError("Reported simulated revenue must be positive.");
  }
  const shareBps = settlement.revenueShareBps ?? 800;
  const rawPayment = roundCurrency((reportedRevenue * shareBps) / 10000);
  const cap = settlement.repaymentCap ?? loan.disbursedPrincipal;
  const remainingCap = Math.max(0, roundCurrency(cap - settlement.totalRepaid));
  const maxPrincipalRepayable = loan.outstandingPrincipal;
  const remittedAmount = roundCurrency(Math.min(rawPayment, remainingCap));
  const principalReduction = roundCurrency(Math.min(remittedAmount, maxPrincipalRepayable));

  if (remittedAmount <= 0) {
    throw new AccountingError("Repayment cap has already been reached.");
  }

  const nextTotalRepaid = roundCurrency(settlement.totalRepaid + remittedAmount);
  const nextOutstanding = roundCurrency(loan.outstandingPrincipal - principalReduction);
  const nextRepaidPrincipal = roundCurrency(loan.repaidPrincipal + principalReduction);
  const fullySettled = nextOutstanding <= 0.01 || nextTotalRepaid >= cap - 0.01;

  const nextLoan: ConditionalLoan = {
    ...loan,
    outstandingPrincipal: nextOutstanding,
    repaidPrincipal: nextRepaidPrincipal,
    status: fullySettled ? "settled" : "repaying_revenue",
  };

  const nextSettlement: SettlementAgreement = {
    ...settlement,
    totalRepaid: nextTotalRepaid,
    status: fullySettled ? "settled" : "active_repayment",
    settledAt: fullySettled ? new Date().toISOString() : settlement.settledAt,
    simulatedRevenueHistory: [
      ...settlement.simulatedRevenueHistory,
      {
        period,
        reportedRevenue: roundCurrency(reportedRevenue),
        remittedAmount,
        recordedAt: new Date().toISOString(),
        isSimulated: true,
      },
    ],
  };

  assertLoanInvariant(nextLoan);
  return { loan: nextLoan, settlement: nextSettlement, remittedAmount };
}

export function applyDebtForgiveness(params: {
  loan: ConditionalLoan;
  settlement: SettlementAgreement;
}): {
  loan: ConditionalLoan;
  settlement: SettlementAgreement;
  forgivenAmount: number;
} {
  const { loan, settlement } = params;
  assertLoanInvariant(loan);

  const forgivenAmount = roundCurrency(loan.outstandingPrincipal);
  const nextLoan: ConditionalLoan = {
    ...loan,
    forgivenPrincipal: roundCurrency(loan.forgivenPrincipal + forgivenAmount),
    outstandingPrincipal: 0,
    status: "forgiven",
  };
  const nextSettlement: SettlementAgreement = {
    ...settlement,
    status: "forgiven",
    settledAt: new Date().toISOString(),
  };

  assertLoanInvariant(nextLoan);
  return { loan: nextLoan, settlement: nextSettlement, forgivenAmount };
}

export function applySimulatedEquityConversion(params: {
  loan: ConditionalLoan;
  settlement: SettlementAgreement;
  deposits: InvestorDeposit[];
}): {
  loan: ConditionalLoan;
  settlement: SettlementAgreement;
  convertedAmount: number;
} {
  const { loan, settlement, deposits } = params;
  assertLoanInvariant(loan);

  const convertedAmount = roundCurrency(loan.outstandingPrincipal);
  const totalDeposited = deposits.reduce((acc, d) => acc + d.amount, 0);
  const valuation = settlement.equityValuation ?? 10_000_000;
  const totalPoolBps = Math.max(
    1,
    Math.round((convertedAmount / valuation) * 10000),
  );

  // Aggregate by investor
  const byInvestor = new Map<string, { investorName: string; total: number }>();
  for (const dep of deposits) {
    const existing = byInvestor.get(dep.investorId);
    if (existing) {
      existing.total += dep.amount;
    } else {
      byInvestor.set(dep.investorId, {
        investorName: dep.investorName,
        total: dep.amount,
      });
    }
  }

  const entitlements = Array.from(byInvestor.entries()).map(([investorId, info]) => {
    const weight = totalDeposited > 0 ? info.total / totalDeposited : 0;
    return {
      investorId,
      investorName: info.investorName,
      principalConverted: roundCurrency(convertedAmount * weight),
      simulatedEquityBps: Math.round(totalPoolBps * weight),
    };
  });

  const nextLoan: ConditionalLoan = {
    ...loan,
    convertedEquityPrincipal: roundCurrency(loan.convertedEquityPrincipal + convertedAmount),
    outstandingPrincipal: 0,
    status: "converted_to_equity",
  };
  const nextSettlement: SettlementAgreement = {
    ...settlement,
    equityConversionBps: totalPoolBps,
    equityEntitlements: entitlements,
    status: "converted",
    settledAt: new Date().toISOString(),
  };

  assertLoanInvariant(nextLoan);
  return { loan: nextLoan, settlement: nextSettlement, convertedAmount };
}

export function computeProRataInvestorRefunds(params: {
  vault: InvestmentVault;
  deposits: InvestorDeposit[];
}): {
  refundableTotal: number;
  allocations: Array<{ investorId: string; investorName: string; amount: number }>;
} {
  assertVaultInvariant(params.vault);
  const refundableTotal = roundCurrency(
    params.vault.availableVaultBalance + params.vault.reservedMilestoneCapital,
  );
  if (refundableTotal <= 0) {
    return { refundableTotal: 0, allocations: [] };
  }

  const byInvestor = new Map<string, { investorName: string; total: number }>();
  let totalDeposited = 0;
  for (const dep of params.deposits) {
    totalDeposited += dep.amount;
    const prev = byInvestor.get(dep.investorId);
    if (prev) {
      prev.total += dep.amount;
    } else {
      byInvestor.set(dep.investorId, { investorName: dep.investorName, total: dep.amount });
    }
  }
  if (totalDeposited <= 0) {
    return { refundableTotal: 0, allocations: [] };
  }

  const entries = Array.from(byInvestor.entries());
  let distributed = 0;
  const allocations = entries.map(([investorId, info], idx) => {
    const isLast = idx === entries.length - 1;
    const share = isLast
      ? roundCurrency(refundableTotal - distributed)
      : roundCurrency((refundableTotal * info.total) / totalDeposited);
    distributed = roundCurrency(distributed + share);
    return {
      investorId,
      investorName: info.investorName,
      amount: Math.max(0, share),
    };
  });

  return { refundableTotal, allocations };
}

export function applyVaultRefund(vault: InvestmentVault): {
  vault: InvestmentVault;
  refundedTotal: number;
} {
  assertVaultInvariant(vault);
  const refundedTotal = roundCurrency(
    vault.availableVaultBalance + vault.reservedMilestoneCapital,
  );
  const nextVault: InvestmentVault = {
    ...vault,
    availableVaultBalance: 0,
    reservedMilestoneCapital: 0,
    refundedCapital: roundCurrency(vault.refundedCapital + refundedTotal),
  };
  assertVaultInvariant(nextVault);
  return { vault: nextVault, refundedTotal };
}

export function applyMisuseRecovery(params: {
  vault: InvestmentVault;
  loan: ConditionalLoan;
  recoveryAmount: number;
}): {
  vault: InvestmentVault;
  loan: ConditionalLoan;
  refundedFromLocked: number;
} {
  const { vault, loan } = params;
  assertVaultInvariant(vault);
  assertLoanInvariant(loan);

  const maxRecoverable = loan.outstandingPrincipal;
  const actualRecovery = roundCurrency(Math.min(Math.max(0, params.recoveryAmount), maxRecoverable));

  // Protect remaining locked funds by refunding available + reserved capital
  const lockedRefund = roundCurrency(vault.availableVaultBalance + vault.reservedMilestoneCapital);

  const nextVault: InvestmentVault = {
    ...vault,
    availableVaultBalance: 0,
    reservedMilestoneCapital: 0,
    refundedCapital: roundCurrency(vault.refundedCapital + lockedRefund),
    isPaused: true,
    pauseReason: "Disbursements frozen: deliberate misuse confirmed & recovery initiated",
  };
  const nextLoan: ConditionalLoan = {
    ...loan,
    recoveredPrincipal: roundCurrency(loan.recoveredPrincipal + actualRecovery),
    outstandingPrincipal: roundCurrency(loan.outstandingPrincipal - actualRecovery),
    status: "recovery_initiated",
  };

  assertVaultInvariant(nextVault);
  assertLoanInvariant(nextLoan);

  return { vault: nextVault, loan: nextLoan, refundedFromLocked: lockedRefund };
}
