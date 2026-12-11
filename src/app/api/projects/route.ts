import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { createStartupProposalSchema } from "@/lib/validation/schemas";
import { mutateStore, readStore } from "@/services/persistence/saul-store";
import { roundCurrency } from "@/lib/accounting/vault-math";
import type { StartupProject } from "@/types/saul";

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    projects: store.projects,
    protocolConfig: store.protocolConfig,
  });
}

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["founder"]);
    const body = await req.json();
    const parsed = createStartupProposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid startup proposal" },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const budgetTotal = roundCurrency(
      d.budgets.reduce((s, b) => s + b.allocatedAmount, 0),
    );
    const milestoneTotal = roundCurrency(
      d.milestones.reduce((s, m) => s + m.budgetAllocation, 0),
    );
    const target = roundCurrency(d.fundingTarget);
    const initial = roundCurrency(d.initialFinancingAllocation);

    if (Math.abs(budgetTotal - initial) > 0.01) {
      return NextResponse.json(
        {
          error: `Expense budget total (${budgetTotal}) must equal initial conditional financing (${initial}).`,
        },
        { status: 400 },
      );
    }
    if (Math.abs(initial + milestoneTotal - target) > 0.01) {
      return NextResponse.json(
        {
          error: `Initial financing (${initial}) + Milestone allocations (${milestoneTotal}) must equal funding target (${target}).`,
        },
        { status: 400 },
      );
    }

    const created = await mutateStore((draft) => {
      const now = new Date().toISOString();
      const baseSlug = d.startupName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const slug = draft.projects.some((p) => p.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString().slice(-4)}`
        : baseSlug;

      const projectId = `proj-${Date.now()}`;
      const vaultId = `vault-${Date.now()}`;
      const loanId = `loan-${Date.now()}`;
      const defaultEvaluator =
        draft.users.find((u) => u.roles.includes("evaluator")) ?? null;

      const project: StartupProject = {
        id: projectId,
        slug,
        startupName: d.startupName,
        logoText: d.logoText.toUpperCase(),
        industry: d.industry,
        tagline: d.tagline,
        problemStatement: d.problemStatement,
        proposedSolution: d.proposedSolution,
        founderId: user.id,
        founderName: user.fullName,
        founderTitle: d.founderTitle,
        verificationStatus: "pending",
        assignedEvaluatorId: defaultEvaluator?.id ?? "evl-01",
        assignedEvaluatorName:
          defaultEvaluator?.fullName ?? "Rajesh Subramanian (CFA, CISA)",
        fundingTarget: target,
        initialFinancingAllocation: initial,
        milestonePoolAllocation: milestoneTotal,
        settlementOption: d.settlementOption,
        developmentTimelineMonths: d.developmentTimelineMonths,
        quorumBps: draft.protocolConfig.defaultQuorumBps,
        approvalThresholdBps: draft.protocolConfig.defaultApprovalThresholdBps,
        status: "funding",
        riskDisclosure: d.riskDisclosure,
        vault: {
          id: vaultId,
          projectId,
          contractAddress: `0xV${Date.now().toString(16).padStart(39, "0")}`.slice(
            0,
            42,
          ),
          tokenSymbol: "sINR",
          committedCapital: 0,
          depositedCapital: 0,
          availableVaultBalance: 0,
          reservedMilestoneCapital: 0,
          disbursedInitialFinancing: 0,
          disbursedMilestoneCapital: 0,
          refundedCapital: 0,
          isPaused: false,
        },
        loan: {
          id: loanId,
          projectId,
          vaultId,
          authorizedPrincipal: initial,
          disbursedPrincipal: 0,
          outstandingPrincipal: 0,
          repaidPrincipal: 0,
          forgivenPrincipal: 0,
          convertedEquityPrincipal: 0,
          recoveredPrincipal: 0,
          status: "requested",
          investorQuorumApproved: false,
        },
        budgets: d.budgets.map((b, idx) => ({
          id: `bdg-${Date.now()}-${idx}`,
          projectId,
          loanId,
          category: b.category,
          allocatedAmount: roundCurrency(b.allocatedAmount),
          spentAmount: 0,
          revisionVersion: 1,
          isApproved: false,
        })),
        approvedRecipients: [],
        disbursements: [],
        milestones: d.milestones.map((m, idx) => ({
          id: `ms-${Date.now()}-${idx}`,
          projectId,
          sequenceNumber: idx + 1,
          name: m.name,
          description: m.description,
          budgetAllocation: roundCurrency(m.budgetAllocation),
          startDate: m.startDate,
          expectedCompletionDate: m.expectedCompletionDate,
          requiredDeliverables: m.requiredDeliverables,
          status: "pending",
          releasedAmount: 0,
        })),
        submissions: [],
        reviews: [],
        votes: [],
        settlement: {
          id: `set-${Date.now()}`,
          projectId,
          loanId,
          settlementOption: d.settlementOption,
          equityValuation:
            d.settlementOption === "equity_conversion"
              ? d.equityValuation ?? 10000000
              : undefined,
          revenueShareBps:
            d.settlementOption === "revenue_sharing"
              ? d.revenueShareBps ?? 800
              : undefined,
          repaymentCap:
            d.settlementOption === "revenue_sharing"
              ? d.repaymentCap ?? roundCurrency(initial * 1.25)
              : undefined,
          totalRepaid: 0,
          simulatedRevenueHistory: [],
          isSimulatedLegalRecord: true,
          status: "agreed",
          termsSummary:
            d.settlementOption === "debt_forgiveness"
              ? `Conditional ₹${initial.toLocaleString("en-IN")} financing forgiven upon verified final milestone completion.`
              : d.settlementOption === "equity_conversion"
                ? `Simulated equity entitlement conversion at ₹${(d.equityValuation ?? 10000000).toLocaleString("en-IN")} valuation.`
                : `${((d.revenueShareBps ?? 800) / 100).toFixed(1)}% simulated revenue share until ₹${(d.repaymentCap ?? roundCurrency(initial * 1.25)).toLocaleString("en-IN")} cap.`,
        },
        disputes: [],
        investigations: [],
        deposits: [],
        commitments: [],
        refunds: [],
        isSimulated: true,
        createdAt: now,
      };

      draft.projects.unshift(project);

      if (defaultEvaluator) {
        draft.notifications.unshift({
          id: `not-${Date.now()}`,
          recipientId: defaultEvaluator.id,
          projectId,
          title: `New Startup Verification Request: ${project.startupName}`,
          message: `${user.fullName} submitted a ₹${target.toLocaleString("en-IN")} funding proposal for independent review.`,
          severity: "info",
          isRead: false,
          actionUrl: "/evaluator/verification",
          createdAt: now,
        });
      }

      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: user.id,
        actorRole: activeRole,
        action: "STARTUP_PROPOSAL_CREATED",
        entityType: "project",
        entityId: projectId,
        metadata: {
          startupName: project.startupName,
          fundingTarget: target,
          initialFinancing: initial,
        },
        createdAt: now,
      });

      return project;
    });

    return NextResponse.json({ ok: true, project: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create proposal";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
