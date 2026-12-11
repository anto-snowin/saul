import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { evaluatorReviewSchema } from "@/lib/validation/schemas";
import { mutateStore } from "@/services/persistence/saul-store";
import { AccountingError } from "@/lib/accounting/vault-math";

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["evaluator"]);
    const body = await req.json();
    const parsed = evaluatorReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review payload" },
        { status: 400 },
      );
    }

    const review = await mutateStore((draft) => {
      const project = draft.projects.find((p) => p.id === parsed.data.projectId);
      if (!project) throw new Error("Project not found");

      // Prevent self-approval if evaluator somehow matched founder
      if (project.founderId === user.id) {
        throw new AccountingError(
          "Separation of duties violation: founders cannot evaluate their own project.",
        );
      }

      const now = new Date().toISOString();
      const decision = parsed.data.decision;

      if (parsed.data.targetType === "startup") {
        project.verificationStatus =
          decision === "approved" ? "verified" : "rejected";
      } else if (parsed.data.targetType === "loan") {
        if (decision === "approved") {
          project.loan.evaluatorApprovedBy = user.id;
          project.loan.evaluatorApprovedAt = now;
          project.budgets = project.budgets.map((b) => ({
            ...b,
            isApproved: true,
          }));
          if (project.loan.investorQuorumApproved) {
            project.loan.status = "approved";
            project.status = "active";
          }
        } else {
          project.loan.status = "paused";
        }
      } else if (parsed.data.targetType === "expense") {
        const disb = project.disbursements.find(
          (d) => d.id === parsed.data.targetId,
        );
        if (!disb) throw new Error("Disbursement not found");
        if (decision === "approved") {
          disb.verificationTier = "evaluator_verified";
          disb.status = "executed";
        } else {
          disb.status = "flagged";
        }
      } else if (parsed.data.targetType === "milestone") {
        const ms = project.milestones.find((m) => m.id === parsed.data.targetId);
        if (!ms) throw new Error("Milestone not found");

        if (decision === "approved") {
          ms.status = "voting_open";
          ms.votingDeadline = new Date(
            Date.now() + 14 * 24 * 60 * 60 * 1000,
          ).toISOString();
          project.status = "awaiting_verification";
          // Mark latest submission as evaluator verified
          const latestSub = project.submissions.find(
            (s) => s.milestoneId === ms.id,
          );
          if (latestSub) {
            latestSub.verificationTier = "evaluator_verified";
          }
        } else if (decision === "revision_requested") {
          ms.status = "revision_requested";
          ms.gracePeriodUntil = new Date(
            Date.now() + 14 * 24 * 60 * 60 * 1000,
          ).toISOString();
        } else {
          // Rejection opens grace period for resubmission/dispute; never terminates automatically
          ms.status = "evaluator_rejected";
          ms.gracePeriodUntil = new Date(
            Date.now() + 14 * 24 * 60 * 60 * 1000,
          ).toISOString();
        }
      }

      const item = {
        id: `rev-${Date.now()}`,
        projectId: project.id,
        evaluatorId: user.id,
        evaluatorName: user.fullName,
        targetType: parsed.data.targetType,
        targetId: parsed.data.targetId,
        decision,
        comments: parsed.data.comments,
        verificationTier: "evaluator_verified" as const,
        createdAt: now,
      };
      project.reviews.unshift(item);

      draft.notifications.unshift({
        id: `not-${Date.now()}`,
        recipientId: project.founderId,
        projectId: project.id,
        title: `Evaluator Decision (${parsed.data.targetType}): ${project.startupName}`,
        message: `${user.fullName} marked ${parsed.data.targetType} as "${decision}": ${parsed.data.comments}`,
        severity:
          decision === "approved"
            ? "success"
            : decision === "revision_requested"
              ? "warning"
              : "critical",
        isRead: false,
        actionUrl: "/startup/milestones",
        createdAt: now,
      });

      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: user.id,
        actorRole: activeRole,
        action: `EVALUATOR_${parsed.data.targetType.toUpperCase()}_${decision.toUpperCase()}`,
        entityType: parsed.data.targetType,
        entityId: parsed.data.targetId,
        metadata: { projectId: project.id, comments: parsed.data.comments },
        createdAt: now,
      });

      return item;
    });

    return NextResponse.json({ ok: true, review });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Review failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
