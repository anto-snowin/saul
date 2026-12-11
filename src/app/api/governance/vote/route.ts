import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { investorVoteSchema } from "@/lib/validation/schemas";
import { mutateStore } from "@/services/persistence/saul-store";
import {
  AccountingError,
  applyMilestoneReleaseToVault,
  roundCurrency,
} from "@/lib/accounting/vault-math";
import { generateDeterministicTxHash } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["investor"]);
    const body = await req.json();
    const parsed = investorVoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid vote payload" },
        { status: 400 },
      );
    }

    const result = await mutateStore((draft) => {
      const project = draft.projects.find((p) => p.id === parsed.data.projectId);
      if (!project) throw new Error("Project not found");

      if (draft.protocolConfig.globalEmergencyPause || project.vault.isPaused) {
        throw new AccountingError(
          "Voting release execution is blocked while vault or protocol is paused.",
        );
      }

      // Compute investor voting weight strictly from deposited capital in this project
      const investorWeight = roundCurrency(
        project.deposits
          .filter((d) => d.investorId === user.id)
          .reduce((s, d) => s + d.amount, 0),
      );
      if (investorWeight <= 0) {
        throw new AccountingError(
          "Only investors with deposited capital in this project vault can vote.",
        );
      }

      const alreadyVoted = project.votes.some(
        (v) =>
          v.investorId === user.id &&
          v.proposalType === parsed.data.proposalType &&
          v.targetId === parsed.data.targetId,
      );
      if (alreadyVoted) {
        throw new AccountingError("You have already cast your vote on this proposal.");
      }

      const now = new Date().toISOString();
      const txHash = generateDeterministicTxHash(
        `vote-${project.id}-${user.id}-${parsed.data.targetId}-${now}`,
      );

      const vote = {
        id: `vote-${Date.now()}`,
        projectId: project.id,
        investorId: user.id,
        investorName: user.fullName,
        proposalType: parsed.data.proposalType,
        targetId: parsed.data.targetId,
        choice: parsed.data.choice,
        votingWeight: investorWeight,
        txHash,
        createdAt: now,
      };
      project.votes.unshift(vote);

      // Tally votes for this target
      const targetVotes = project.votes.filter(
        (v) =>
          v.proposalType === parsed.data.proposalType &&
          v.targetId === parsed.data.targetId,
      );
      const totalVoted = targetVotes.reduce((s, v) => s + v.votingWeight, 0);
      const approveWeight = targetVotes
        .filter((v) => v.choice === "approve")
        .reduce((s, v) => s + v.votingWeight, 0);
      const rejectWeight = targetVotes
        .filter((v) => v.choice === "reject")
        .reduce((s, v) => s + v.votingWeight, 0);

      const quorumNeeded =
        (project.vault.depositedCapital * project.quorumBps) / 10000;
      const quorumMet = totalVoted >= quorumNeeded;
      const approvalDenominator = approveWeight + rejectWeight;
      const approvalRatioBps =
        approvalDenominator > 0 ? (approveWeight / approvalDenominator) * 10000 : 0;
      const approved = quorumMet && approvalRatioBps >= project.approvalThresholdBps;

      let released = false;

      if (parsed.data.proposalType === "initial_financing" && approved) {
        project.loan.investorQuorumApproved = true;
        if (project.loan.evaluatorApprovedBy) {
          project.loan.status = "approved";
          project.status = "active";
        }
      }

      if (parsed.data.proposalType === "milestone_release" && approved) {
        const msIndex = project.milestones.findIndex(
          (m) => m.id === parsed.data.targetId,
        );
        const ms = msIndex >= 0 ? project.milestones[msIndex] : undefined;
        if (ms && ms.status === "voting_open") {
          const releaseResult = applyMilestoneReleaseToVault({
            vault: project.vault,
            milestone: ms,
          });
          project.vault = releaseResult.vault;
          project.milestones[msIndex] = releaseResult.milestone;
          released = true;

          const allReleased = project.milestones.every(
            (m) => m.status === "approved_released",
          );
          project.status = allReleased ? "milestone_completed" : "active";

          const releaseTxHash = generateDeterministicTxHash(
            `ms-release-${project.id}-${ms.id}-${now}`,
          );
          draft.transactions.unshift({
            id: `tx-${Date.now()}`,
            projectId: project.id,
            projectTitle: project.startupName,
            actorId: user.id,
            txType: "MILESTONE_RELEASE",
            amount: ms.budgetAllocation,
            tokenSymbol: "sINR",
            recipientLabel: `${project.startupName} Treasury`,
            purpose: `Milestone ${ms.sequenceNumber} (${ms.name}) released after evaluator + quorum vote`,
            txHash: releaseTxHash,
            chainId: draft.protocolConfig.chainId,
            status: "confirmed",
            verificationTier: "on_chain_verified",
            createdAt: now,
          });

          draft.notifications.unshift({
            id: `not-${Date.now()}`,
            recipientId: project.founderId,
            projectId: project.id,
            title: `Milestone ${ms.sequenceNumber} Funds Released!`,
            message: `Investor quorum approved release of ₹${ms.budgetAllocation.toLocaleString("en-IN")} sINR for "${ms.name}".`,
            severity: "success",
            isRead: false,
            actionUrl: "/startup/milestones",
            createdAt: now,
          });
        }
      }

      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: user.id,
        actorRole: activeRole,
        action: "INVESTOR_GOVERNANCE_VOTE",
        entityType: parsed.data.proposalType,
        entityId: parsed.data.targetId,
        metadata: {
          projectId: project.id,
          choice: parsed.data.choice,
          weight: investorWeight,
          quorumMet,
          approved,
          released,
        },
        createdAt: now,
      });

      return {
        vote,
        quorumMet,
        approved,
        released,
        totalVoted,
        quorumNeeded,
      };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Vote failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
