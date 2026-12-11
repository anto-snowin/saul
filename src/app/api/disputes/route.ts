import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import {
  disputeCreateSchema,
  disputeRespondSchema,
  investigationOutcomeSchema,
} from "@/lib/validation/schemas";
import { mutateStore } from "@/services/persistence/saul-store";
import {
  AccountingError,
  applyDebtForgiveness,
  applyMisuseRecovery,
  applyVaultRefund,
  computeProRataInvestorRefunds,
  roundCurrency,
} from "@/lib/accounting/vault-math";
import { generateDeterministicTxHash } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { action?: string; [k: string]: unknown };

    if (body.action === "raise_dispute") {
      const { user, activeRole } = await requireRole([
        "investor",
        "founder",
        "evaluator",
      ]);
      const parsed = disputeCreateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid dispute submission" },
          { status: 400 },
        );
      }

      const dispute = await mutateStore((draft) => {
        const project = draft.projects.find((p) => p.id === parsed.data.projectId);
        if (!project) throw new Error("Project not found");

        if (activeRole === "founder" && project.founderId !== user.id) {
          throw new Error("FORBIDDEN");
        }

        const now = new Date().toISOString();
        const item = {
          id: `dsp-${Date.now()}`,
          projectId: project.id,
          raisedBy: user.id,
          raisedByName: user.fullName,
          category: parsed.data.category,
          title: parsed.data.title,
          description: parsed.data.description,
          supportingEvidenceCid: parsed.data.supportingEvidenceCid,
          status: "open" as const,
          disbursementsSuspended: true,
          createdAt: now,
          updatedAt: now,
        };

        project.disputes.unshift(item);
        project.vault.isPaused = true;
        project.vault.pauseReason = `Disbursements suspended pending review of ${item.category.replace(/_/g, " ")}: ${item.title}`;
        project.loan.status = "paused";
        project.status = "under_investigation";

        const txHash = generateDeterministicTxHash(
          `pause-${project.id}-${item.id}-${now}`,
        );
        draft.transactions.unshift({
          id: `tx-${Date.now()}`,
          projectId: project.id,
          projectTitle: project.startupName,
          actorId: user.id,
          txType: "VAULT_PAUSE",
          amount: 0,
          tokenSymbol: "sINR",
          recipientLabel: `Vault: ${project.startupName}`,
          purpose: `Disbursements frozen by dispute (${item.title})`,
          txHash,
          chainId: draft.protocolConfig.chainId,
          status: "confirmed",
          verificationTier: "on_chain_verified",
          createdAt: now,
        });

        draft.notifications.unshift(
          {
            id: `not-${Date.now()}-ev`,
            recipientId: project.assignedEvaluatorId,
            projectId: project.id,
            title: `Investigation Required: ${project.startupName}`,
            message: `${user.fullName} opened "${item.title}". Vault disbursements suspended.`,
            severity: "critical",
            isRead: false,
            actionUrl: "/evaluator/disputes",
            createdAt: now,
          },
          {
            id: `not-${Date.now()}-fn`,
            recipientId: project.founderId,
            projectId: project.id,
            title: `Dispute Opened — Vault Paused`,
            message: `${item.title}. Submit your explanation in the Startup Disputes console.`,
            severity: "warning",
            isRead: false,
            actionUrl: "/startup/disputes",
            createdAt: now,
          },
        );

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "DISPUTE_OPENED_VAULT_SUSPENDED",
          entityType: "dispute",
          entityId: item.id,
          metadata: { projectId: project.id, category: item.category },
          createdAt: now,
        });

        return item;
      });

      return NextResponse.json({ ok: true, dispute });
    }

    if (body.action === "respond") {
      const { user, activeRole } = await requireRole(["founder"]);
      const parsed = disputeRespondSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid response" },
          { status: 400 },
        );
      }

      const dispute = await mutateStore((draft) => {
        const project = draft.projects.find((p) => p.id === parsed.data.projectId);
        if (!project) throw new Error("Project not found");
        if (project.founderId !== user.id) throw new Error("FORBIDDEN");

        const item = project.disputes.find((d) => d.id === parsed.data.disputeId);
        if (!item) throw new Error("Dispute not found");

        const now = new Date().toISOString();
        item.founderResponse = parsed.data.founderResponse;
        item.founderRespondedAt = now;
        item.status = "founder_responded";
        item.updatedAt = now;

        draft.notifications.unshift({
          id: `not-${Date.now()}`,
          recipientId: project.assignedEvaluatorId,
          projectId: project.id,
          title: `Founder Responded to Dispute: ${project.startupName}`,
          message: `Review founder explanation and issue investigation outcome.`,
          severity: "info",
          isRead: false,
          actionUrl: "/evaluator/disputes",
          createdAt: now,
        });

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "DISPUTE_FOUNDER_RESPONDED",
          entityType: "dispute",
          entityId: item.id,
          metadata: { projectId: project.id },
          createdAt: now,
        });

        return item;
      });

      return NextResponse.json({ ok: true, dispute });
    }

    if (body.action === "investigate") {
      const { user, activeRole } = await requireRole(["evaluator"]);
      const parsed = investigationOutcomeSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid investigation outcome" },
          { status: 400 },
        );
      }

      const result = await mutateStore((draft) => {
        const project = draft.projects.find((p) => p.id === parsed.data.projectId);
        if (!project) throw new Error("Project not found");
        if (project.founderId === user.id) {
          throw new AccountingError(
            "Evaluators cannot investigate their own startup.",
          );
        }

        const dispute = project.disputes.find(
          (d) => d.id === parsed.data.disputeId,
        );
        if (!dispute) throw new Error("Dispute not found");

        const now = new Date().toISOString();
        const outcome = parsed.data.outcome;
        const txHash = generateDeterministicTxHash(
          `inv-${project.id}-${dispute.id}-${outcome}-${now}`,
        );

        const invRecord = {
          id: `invrec-${Date.now()}`,
          disputeId: dispute.id,
          projectId: project.id,
          evaluatorId: user.id,
          evaluatorName: user.fullName,
          findings: parsed.data.findings,
          outcome,
          recoveryAmount:
            outcome === "deliberate_misuse"
              ? roundCurrency(parsed.data.recoveryAmount)
              : 0,
          legalRecoveryReference: parsed.data.legalRecoveryReference,
          createdAt: now,
        };
        project.investigations.unshift(invRecord);

        if (outcome === "cleared") {
          dispute.status = "resolved_cleared";
          dispute.disbursementsSuspended = false;
          dispute.updatedAt = now;
          project.vault.isPaused = false;
          project.vault.pauseReason = undefined;
          project.loan.status =
            project.loan.disbursedPrincipal > 0 ? "active" : "approved";
          project.status = "active";
        } else if (outcome === "genuine_failure") {
          dispute.status = "resolved_genuine_failure";
          dispute.updatedAt = now;
          project.status = "genuine_failure";

          // 1. Forgive conditional loan obligation (no misconduct penalty)
          const forg = applyDebtForgiveness({
            loan: project.loan,
            settlement: project.settlement,
          });
          project.loan = forg.loan;
          project.settlement = forg.settlement;

          // 2. Refund unused locked vault capital pro-rata to depositors
          const proRata = computeProRataInvestorRefunds({
            vault: project.vault,
            deposits: project.deposits,
          });
          const refundRes = applyVaultRefund(project.vault);
          project.vault = {
            ...refundRes.vault,
            isPaused: true,
            pauseReason: "Project concluded as Genuine Failure — unused capital refunded.",
          };

          for (const alloc of proRata.allocations) {
            const invUser = draft.users.find((u) => u.id === alloc.investorId);
            if (invUser) {
              invUser.mockStablecoinBalance = roundCurrency(
                invUser.mockStablecoinBalance + alloc.amount,
              );
            }
            project.refunds.unshift({
              id: `ref-${Date.now()}-${alloc.investorId}`,
              projectId: project.id,
              investorId: alloc.investorId,
              investorName: alloc.investorName,
              amount: alloc.amount,
              reason: "genuine_failure",
              txHash,
              refundedAt: now,
            });
          }

          if (proRata.refundableTotal > 0) {
            draft.transactions.unshift({
              id: `tx-${Date.now()}`,
              projectId: project.id,
              projectTitle: project.startupName,
              actorId: user.id,
              txType: "REFUND",
              amount: proRata.refundableTotal,
              tokenSymbol: "sINR",
              recipientLabel: `${project.startupName} Depositors (Pro-Rata)`,
              purpose:
                "Genuine Failure confirmed: conditional loan forgiven & unused locked funds refunded",
              txHash,
              chainId: draft.protocolConfig.chainId,
              status: "confirmed",
              verificationTier: "on_chain_verified",
              createdAt: now,
            });
          }
        } else {
          // Deliberate misuse confirmed
          dispute.status = "resolved_misuse_confirmed";
          dispute.updatedAt = now;
          project.status = "misuse_confirmed";

          const proRata = computeProRataInvestorRefunds({
            vault: project.vault,
            deposits: project.deposits,
          });

          const recovery = applyMisuseRecovery({
            vault: project.vault,
            loan: project.loan,
            recoveryAmount: parsed.data.recoveryAmount,
          });
          project.vault = recovery.vault;
          project.loan = recovery.loan;

          for (const alloc of proRata.allocations) {
            const invUser = draft.users.find((u) => u.id === alloc.investorId);
            if (invUser) {
              invUser.mockStablecoinBalance = roundCurrency(
                invUser.mockStablecoinBalance + alloc.amount,
              );
            }
            project.refunds.unshift({
              id: `ref-${Date.now()}-${alloc.investorId}`,
              projectId: project.id,
              investorId: alloc.investorId,
              investorName: alloc.investorName,
              amount: alloc.amount,
              reason: "misuse_recovery",
              txHash,
              refundedAt: now,
            });
          }

          draft.transactions.unshift({
            id: `tx-${Date.now()}`,
            projectId: project.id,
            projectTitle: project.startupName,
            actorId: user.id,
            txType: "RECOVERY",
            amount: recovery.refundedFromLocked + recovery.loan.recoveredPrincipal,
            tokenSymbol: "sINR",
            recipientLabel: `${project.startupName} Recovery & Protected Refund`,
            purpose: `Misuse confirmed: ₹${recovery.refundedFromLocked.toLocaleString("en-IN")} protected & refunded; ₹${recovery.loan.recoveredPrincipal.toLocaleString("en-IN")} recovery claim recorded`,
            txHash,
            chainId: draft.protocolConfig.chainId,
            status: "confirmed",
            verificationTier: "on_chain_verified",
            createdAt: now,
          });
        }

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: `INVESTIGATION_${outcome.toUpperCase()}`,
          entityType: "dispute",
          entityId: dispute.id,
          metadata: {
            projectId: project.id,
            outcome,
            recoveryAmount: invRecord.recoveryAmount,
          },
          createdAt: now,
        });

        return { invRecord, projectStatus: project.status, vault: project.vault };
      });

      return NextResponse.json({ ok: true, ...result });
    }

    return NextResponse.json({ error: "Unknown dispute action" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Dispute error";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
