export type UserRole = "investor" | "founder" | "evaluator" | "admin";

export type ProjectStatus =
  | "draft"
  | "funding"
  | "active"
  | "awaiting_verification"
  | "milestone_completed"
  | "under_investigation"
  | "completed"
  | "genuine_failure"
  | "misuse_confirmed";

export type SettlementOption =
  | "debt_forgiveness"
  | "equity_conversion"
  | "revenue_sharing";

export type VerificationTier =
  | "on_chain_verified"
  | "evaluator_verified"
  | "unverified_submission";

export type LoanStatus =
  | "requested"
  | "approved"
  | "active"
  | "paused"
  | "forgiven"
  | "converted_to_equity"
  | "repaying_revenue"
  | "settled"
  | "recovery_initiated";

export type MilestoneStatus =
  | "pending"
  | "in_progress"
  | "submitted"
  | "revision_requested"
  | "evaluator_approved"
  | "evaluator_rejected"
  | "voting_open"
  | "approved_released"
  | "disputed";

export type DisputeStatus =
  | "open"
  | "founder_responded"
  | "under_investigation"
  | "resolved_cleared"
  | "resolved_genuine_failure"
  | "resolved_misuse_confirmed";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  walletAddress: string;
  organization: string;
  roles: UserRole[];
  kycVerified: boolean;
  isSimulated: boolean;
  mockStablecoinBalance: number;
}

export interface InvestmentVault {
  id: string;
  projectId: string;
  contractAddress: string;
  tokenSymbol: "sINR";
  committedCapital: number;
  depositedCapital: number;
  availableVaultBalance: number;
  reservedMilestoneCapital: number;
  disbursedInitialFinancing: number;
  disbursedMilestoneCapital: number;
  refundedCapital: number;
  isPaused: boolean;
  pauseReason?: string;
}

export interface ExpenseBudgetCategory {
  id: string;
  projectId: string;
  loanId: string;
  category: string;
  allocatedAmount: number;
  spentAmount: number;
  revisionVersion: number;
  isApproved: boolean;
}

export interface ApprovedRecipient {
  id: string;
  projectId: string;
  recipientName: string;
  walletAddress: string;
  allowedCategory: string;
  maxAllocation: number;
  isActive: boolean;
}

export interface ConditionalLoan {
  id: string;
  projectId: string;
  vaultId: string;
  authorizedPrincipal: number;
  disbursedPrincipal: number;
  outstandingPrincipal: number;
  repaidPrincipal: number;
  forgivenPrincipal: number;
  convertedEquityPrincipal: number;
  recoveredPrincipal: number;
  status: LoanStatus;
  evaluatorApprovedBy?: string;
  evaluatorApprovedAt?: string;
  investorQuorumApproved: boolean;
}

export interface LoanDisbursement {
  id: string;
  loanId: string;
  projectId: string;
  budgetId: string;
  category: string;
  recipientId: string;
  recipientName: string;
  recipientAddress: string;
  amount: number;
  purpose: string;
  idempotencyKey: string;
  invoiceReference: string;
  evidenceHash: string;
  txHash: string;
  verificationTier: VerificationTier;
  status: "pending" | "executed" | "rejected" | "flagged";
  disbursedAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  sequenceNumber: number;
  name: string;
  description: string;
  budgetAllocation: number;
  startDate: string;
  expectedCompletionDate: string;
  requiredDeliverables: string[];
  status: MilestoneStatus;
  gracePeriodUntil?: string;
  votingDeadline?: string;
  releasedAmount: number;
  releasedAt?: string;
}

export interface MilestoneSubmission {
  id: string;
  milestoneId: string;
  projectId: string;
  submittedBy: string;
  summary: string;
  deliverablesNotes: string;
  evidenceCid: string;
  evidenceSha256: string;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  submissionVersion: number;
  verificationTier: VerificationTier;
  createdAt: string;
}

export interface EvaluatorReview {
  id: string;
  projectId: string;
  evaluatorId: string;
  evaluatorName: string;
  targetType: "startup" | "loan" | "expense" | "milestone" | "dispute";
  targetId: string;
  decision: "approved" | "revision_requested" | "rejected" | "flagged";
  comments: string;
  verificationTier: VerificationTier;
  createdAt: string;
}

export interface InvestorVote {
  id: string;
  projectId: string;
  investorId: string;
  investorName: string;
  proposalType: "initial_financing" | "milestone_release" | "genuine_failure" | "dispute_action";
  targetId: string;
  choice: "approve" | "reject" | "abstain";
  votingWeight: number;
  txHash: string;
  createdAt: string;
}

export interface SettlementAgreement {
  id: string;
  projectId: string;
  loanId: string;
  settlementOption: SettlementOption;
  equityValuation?: number;
  equityConversionBps?: number;
  revenueShareBps?: number;
  repaymentCap?: number;
  totalRepaid: number;
  simulatedRevenueHistory: Array<{
    period: string;
    reportedRevenue: number;
    remittedAmount: number;
    recordedAt: string;
    isSimulated: true;
  }>;
  equityEntitlements?: Array<{
    investorId: string;
    investorName: string;
    principalConverted: number;
    simulatedEquityBps: number;
  }>;
  isSimulatedLegalRecord: true;
  status: "agreed" | "active_repayment" | "settled" | "forgiven" | "converted";
  settledAt?: string;
  termsSummary: string;
}

export interface DisputeCase {
  id: string;
  projectId: string;
  raisedBy: string;
  raisedByName: string;
  category: "suspected_misuse" | "milestone_dispute" | "budget_violation" | "genuine_failure_claim";
  title: string;
  description: string;
  supportingEvidenceCid?: string;
  founderResponse?: string;
  founderRespondedAt?: string;
  status: DisputeStatus;
  disbursementsSuspended: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InvestigationRecord {
  id: string;
  disputeId: string;
  projectId: string;
  evaluatorId: string;
  evaluatorName: string;
  findings: string;
  outcome: "cleared" | "genuine_failure" | "deliberate_misuse";
  recoveryAmount: number;
  legalRecoveryReference?: string;
  createdAt: string;
}

export interface InvestorDeposit {
  id: string;
  projectId: string;
  investorId: string;
  investorName: string;
  amount: number;
  tokenSymbol: "sINR";
  txHash: string;
  verificationTier: VerificationTier;
  depositedAt: string;
}

export interface InvestorCommitment {
  id: string;
  projectId: string;
  investorId: string;
  amount: number;
  status: "pending_deposit" | "fulfilled" | "withdrawn";
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  projectId: string;
  investorId: string;
  investorName: string;
  amount: number;
  reason: "genuine_failure" | "misuse_recovery" | "campaign_cancelled";
  txHash: string;
  refundedAt: string;
}

export interface LedgerTransaction {
  id: string;
  projectId?: string;
  projectTitle?: string;
  actorId?: string;
  txType:
    | "DEPOSIT"
    | "COMMITMENT"
    | "LOAN_DISBURSEMENT"
    | "MILESTONE_RELEASE"
    | "REVENUE_REPAYMENT"
    | "DEBT_FORGIVENESS"
    | "EQUITY_CONVERSION"
    | "REFUND"
    | "VAULT_PAUSE"
    | "RECOVERY";
  amount: number;
  tokenSymbol: "sINR";
  recipientLabel: string;
  purpose: string;
  txHash: string;
  chainId: number;
  status: "pending" | "confirmed" | "failed";
  verificationTier: VerificationTier;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  projectId?: string;
  title: string;
  message: string;
  severity: "info" | "success" | "warning" | "critical";
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface StartupProject {
  id: string;
  slug: string;
  startupName: string;
  logoText: string;
  industry: string;
  tagline: string;
  problemStatement: string;
  proposedSolution: string;
  founderId: string;
  founderName: string;
  founderTitle: string;
  verificationStatus: "pending" | "verified" | "rejected";
  assignedEvaluatorId: string;
  assignedEvaluatorName: string;
  fundingTarget: number;
  initialFinancingAllocation: number;
  milestonePoolAllocation: number;
  settlementOption: SettlementOption;
  developmentTimelineMonths: number;
  quorumBps: number;
  approvalThresholdBps: number;
  status: ProjectStatus;
  riskDisclosure: string;
  vault: InvestmentVault;
  loan: ConditionalLoan;
  budgets: ExpenseBudgetCategory[];
  approvedRecipients: ApprovedRecipient[];
  disbursements: LoanDisbursement[];
  milestones: Milestone[];
  submissions: MilestoneSubmission[];
  reviews: EvaluatorReview[];
  votes: InvestorVote[];
  settlement: SettlementAgreement;
  disputes: DisputeCase[];
  investigations: InvestigationRecord[];
  deposits: InvestorDeposit[];
  commitments: InvestorCommitment[];
  refunds: RefundRecord[];
  isSimulated: true;
  createdAt: string;
}

export interface ProtocolConfig {
  chainId: number;
  chainName: string;
  tokenSymbol: "sINR";
  defaultQuorumBps: number;
  defaultApprovalThresholdBps: number;
  multisigThreshold: string;
  multisigSigners: string[];
  globalEmergencyPause: boolean;
  lastUpdatedAt: string;
}

export interface SaulDatabaseState {
  protocolConfig: ProtocolConfig;
  users: UserProfile[];
  projects: StartupProject[];
  transactions: LedgerTransaction[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
}
