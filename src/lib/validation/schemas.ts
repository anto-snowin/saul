import { z } from "zod";

export const walletAddressSchema = z
  .string()
  .trim()
  .regex(/^0x[a-fA-F0-9]{40}$/, "Must be a valid EVM wallet address (0x + 40 hex chars)");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Valid email address required"),
  organization: z.string().trim().min(2, "Organization or firm name required").max(120),
  walletAddress: walletAddressSchema,
  role: z.enum(["investor", "founder", "evaluator"]),
});

export const depositSchema = z.object({
  projectId: z.string().min(1),
  amount: z.coerce.number().positive("Amount must be greater than zero").max(100000000),
  mode: z.enum(["deposit", "commitment"]).default("deposit"),
  riskAcknowledged: z.literal(true, {
    errorMap: () => ({ message: "You must acknowledge project risk disclosures." }),
  }),
  txHash: z.string().optional(),
});

export const createStartupProposalSchema = z.object({
  startupName: z.string().trim().min(2).max(80),
  logoText: z.string().trim().min(2).max(4),
  industry: z.string().trim().min(2).max(60),
  tagline: z.string().trim().min(10).max(200),
  problemStatement: z.string().trim().min(20).max(1500),
  proposedSolution: z.string().trim().min(20).max(1500),
  founderTitle: z.string().trim().min(2).max(80),
  fundingTarget: z.coerce.number().positive(),
  initialFinancingAllocation: z.coerce.number().positive(),
  developmentTimelineMonths: z.coerce.number().int().min(3).max(48),
  settlementOption: z.enum(["debt_forgiveness", "equity_conversion", "revenue_sharing"]),
  riskDisclosure: z.string().trim().min(15).max(1000),
  equityValuation: z.coerce.number().positive().optional(),
  revenueShareBps: z.coerce.number().int().min(100).max(5000).optional(),
  repaymentCap: z.coerce.number().positive().optional(),
  budgets: z
    .array(
      z.object({
        category: z.string().trim().min(2).max(60),
        allocatedAmount: z.coerce.number().nonnegative(),
      }),
    )
    .min(1),
  milestones: z
    .array(
      z.object({
        name: z.string().trim().min(3).max(100),
        description: z.string().trim().min(10).max(800),
        budgetAllocation: z.coerce.number().positive(),
        startDate: z.string().min(8),
        expectedCompletionDate: z.string().min(8),
        requiredDeliverables: z.array(z.string().trim().min(2)).min(1),
      }),
    )
    .min(1),
});

export const disbursementRequestSchema = z.object({
  projectId: z.string().min(1),
  budgetId: z.string().min(1),
  recipientId: z.string().min(1),
  amount: z.coerce.number().positive(),
  purpose: z.string().trim().min(5).max(300),
  invoiceReference: z.string().trim().min(3).max(80),
  idempotencyKey: z.string().trim().min(4).max(120),
  evidenceHash: z.string().trim().min(8).max(140).optional(),
});

export const addRecipientSchema = z.object({
  projectId: z.string().min(1),
  recipientName: z.string().trim().min(2).max(100),
  walletAddress: walletAddressSchema,
  allowedCategory: z.string().trim().min(2).max(80),
  maxAllocation: z.coerce.number().positive(),
});

export const budgetRevisionSchema = z.object({
  projectId: z.string().min(1),
  categories: z
    .array(
      z.object({
        category: z.string().trim().min(2),
        allocatedAmount: z.coerce.number().nonnegative(),
      }),
    )
    .min(1),
});

export const milestoneSubmissionSchema = z.object({
  projectId: z.string().min(1),
  milestoneId: z.string().min(1),
  summary: z.string().trim().min(10).max(1000),
  deliverablesNotes: z.string().trim().min(5).max(1000),
  fileName: z.string().trim().min(3).max(160),
  fileMimeType: z.enum([
    "application/pdf",
    "image/png",
    "image/jpeg",
    "text/plain",
    "application/json",
  ]),
  fileSizeBytes: z.coerce.number().int().positive().max(15 * 1024 * 1024),
  evidenceSha256: z.string().trim().min(16).max(128).optional(),
});

export const evaluatorReviewSchema = z.object({
  projectId: z.string().min(1),
  targetType: z.enum(["startup", "loan", "expense", "milestone", "dispute"]),
  targetId: z.string().min(1),
  decision: z.enum(["approved", "revision_requested", "rejected", "flagged"]),
  comments: z.string().trim().min(5).max(1200),
});

export const investorVoteSchema = z.object({
  projectId: z.string().min(1),
  proposalType: z.enum([
    "initial_financing",
    "milestone_release",
    "genuine_failure",
    "dispute_action",
  ]),
  targetId: z.string().min(1),
  choice: z.enum(["approve", "reject", "abstain"]),
});

export const disputeCreateSchema = z.object({
  projectId: z.string().min(1),
  category: z.enum([
    "suspected_misuse",
    "milestone_dispute",
    "budget_violation",
    "genuine_failure_claim",
  ]),
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(15).max(1500),
  supportingEvidenceCid: z.string().trim().optional(),
});

export const disputeRespondSchema = z.object({
  projectId: z.string().min(1),
  disputeId: z.string().min(1),
  founderResponse: z.string().trim().min(10).max(1500),
});

export const investigationOutcomeSchema = z.object({
  projectId: z.string().min(1),
  disputeId: z.string().min(1),
  outcome: z.enum(["cleared", "genuine_failure", "deliberate_misuse"]),
  findings: z.string().trim().min(15).max(2000),
  recoveryAmount: z.coerce.number().nonnegative().default(0),
  legalRecoveryReference: z.string().trim().optional(),
});

export const settlementActionSchema = z.object({
  projectId: z.string().min(1),
  action: z.enum(["execute_forgiveness", "execute_equity_conversion", "record_simulated_revenue"]),
  reportedRevenue: z.coerce.number().positive().optional(),
  period: z.string().trim().optional(),
});

export const adminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle_project_pause"),
    projectId: z.string().min(1),
    paused: z.boolean(),
    reason: z.string().trim().min(4).max(300),
    multisigSignersConfirmed: z.coerce.number().int().min(2),
  }),
  z.object({
    action: z.literal("update_protocol_config"),
    defaultQuorumBps: z.coerce.number().int().min(3000).max(9000),
    defaultApprovalThresholdBps: z.coerce.number().int().min(5000).max(9500),
    globalEmergencyPause: z.boolean(),
    multisigSignersConfirmed: z.coerce.number().int().min(2),
  }),
  z.object({
    action: z.literal("assign_evaluator"),
    projectId: z.string().min(1),
    evaluatorId: z.string().min(1),
  }),
  z.object({
    action: z.literal("update_user_role"),
    userId: z.string().min(1),
    role: z.enum(["investor", "founder", "evaluator", "admin"]),
  }),
]);

