import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import {
  addRecipientSchema,
  budgetRevisionSchema,
  disbursementRequestSchema,
} from "@/lib/validation/schemas";
import { mutateStore } from "@/services/persistence/saul-store";
import {
  AccountingError,
  roundCurrency,
  validateAndApplyDisbursement,
} from "@/lib/accounting/vault-math";
import { generateDeterministicTxHash } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["founder"]);
    const body = (await req.json()) as { action?: string; [k: string]: unknown };

    if (body.action === "add_recipient") {
      const parsed = addRecipientSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid recipient input" },
          { status: 400 },
        );
      }

      const recipient = await mutateStore((draft) => {
        const project = draft.projects.find((p) => p.id === parsed.data.projectId);
        if (!project) throw new Error("Project not found");
        if (project.founderId !== user.id) {
          throw new Error("FORBIDDEN");
        }
        const duplicate = project.approvedRecipients.some(
          (r) =>
            r.walletAddress.toLowerCase() ===
              parsed.data.walletAddress.toLowerCase() &&
            r.allowedCategory === parsed.data.allowedCategory,
        );
        if (duplicate) {
          throw new AccountingError(
            "Recipient wallet is already registered for this spending category.",
          );
        }

        const item = {
          id: `rec-${Date.now()}`,
          projectId: project.id,
          recipientName: parsed.data.recipientName,
          walletAddress: parsed.data.walletAddress,
          allowedCategory: parsed.data.allowedCategory,
          maxAllocation: roundCurrency(parsed.data.maxAllocation),
          isActive: true,
        };
        project.approvedRecipients.push(item);

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "APPROVED_RECIPIENT_ADDED",
          entityType: "project",
          entityId: project.id,
          metadata: {
            recipientName: item.recipientName,
            allowedCategory: item.allowedCategory,
          },
          createdAt: new Date().toISOString(),
        });

        return item;
      });

      return NextResponse.json({ ok: true, recipient });
    }

    if (body.action === "request_disbursement") {
      const parsed = disbursementRequestSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid disbursement input" },
          { status: 400 },
        );
      }

      const disbursement = await mutateStore((draft) => {
        if (draft.protocolConfig.globalEmergencyPause) {
          throw new AccountingError("Global emergency pause is active.");
        }
        const project = draft.projects.find((p) => p.id === parsed.data.projectId);
        if (!project) throw new Error("Project not found");
        if (project.founderId !== user.id) throw new Error("FORBIDDEN");

        const budget = project.budgets.find((b) => b.id === parsed.data.budgetId);
        if (!budget) throw new AccountingError("Expense budget category not found.");

        const recipient = project.approvedRecipients.find(
          (r) => r.id === parsed.data.recipientId,
        );
        if (!recipient) {
          throw new AccountingError(
            "Recipient is not on the approved whitelist for this startup.",
          );
        }

        const updated = validateAndApplyDisbursement({
          vault: project.vault,
          loan: project.loan,
          budget,
          recipient,
          existingDisbursements: project.disbursements,
          amount: parsed.data.amount,
          idempotencyKey: parsed.data.idempotencyKey,
        });

        project.vault = updated.vault;
        project.loan = updated.loan;
        const idx = project.budgets.findIndex((b) => b.id === budget.id);
        if (idx >= 0) project.budgets[idx] = updated.budget;

        const now = new Date().toISOString();
        const txHash = generateDeterministicTxHash(
          `disb-${project.id}-${parsed.data.idempotencyKey}-${now}`,
        );
        const item = {
          id: `disb-${Date.now()}`,
          loanId: project.loan.id,
          projectId: project.id,
          budgetId: budget.id,
          category: budget.category,
          recipientId: recipient.id,
          recipientName: recipient.recipientName,
          recipientAddress: recipient.walletAddress,
          amount: roundCurrency(parsed.data.amount),
          purpose: parsed.data.purpose,
          idempotencyKey: parsed.data.idempotencyKey,
          invoiceReference: parsed.data.invoiceReference,
          evidenceHash:
            parsed.data.evidenceHash ||
            `sha256:${txHash.slice(2, 34)}`,
          txHash,
          verificationTier: "unverified_submission" as const,
          status: "executed" as const,
          disbursedAt: now,
        };
        project.disbursements.unshift(item);

        draft.transactions.unshift({
          id: `tx-${Date.now()}`,
          projectId: project.id,
          projectTitle: project.startupName,
          actorId: user.id,
          txType: "LOAN_DISBURSEMENT",
          amount: item.amount,
          tokenSymbol: "sINR",
          recipientLabel: item.recipientName,
          purpose: `${item.category}: ${item.purpose} (${item.invoiceReference})`,
          txHash,
          chainId: draft.protocolConfig.chainId,
          status: "confirmed",
          verificationTier: "unverified_submission",
          createdAt: now,
        });

        draft.notifications.unshift({
          id: `not-${Date.now()}`,
          recipientId: project.assignedEvaluatorId,
          projectId: project.id,
          title: `Expense Audit Required: ${project.startupName}`,
          message: `Disbursement of ₹${item.amount.toLocaleString("en-IN")} to ${item.recipientName} (${item.invoiceReference}) awaits off-chain verification.`,
          severity: "info",
          isRead: false,
          actionUrl: "/evaluator/reviews",
          createdAt: now,
        });

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "CONDITIONAL_LOAN_DISBURSEMENT",
          entityType: "loan_disbursement",
          entityId: item.id,
          metadata: {
            projectId: project.id,
            category: item.category,
            amount: item.amount,
            idempotencyKey: item.idempotencyKey,
          },
          createdAt: now,
        });

        return item;
      });

      return NextResponse.json({ ok: true, disbursement });
    }

    if (body.action === "revise_budget") {
      const parsed = budgetRevisionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid budget revision" },
          { status: 400 },
        );
      }

      const result = await mutateStore((draft) => {
        const project = draft.projects.find((p) => p.id === parsed.data.projectId);
        if (!project) throw new Error("Project not found");
        if (project.founderId !== user.id) throw new Error("FORBIDDEN");

        const total = roundCurrency(
          parsed.data.categories.reduce((s, c) => s + c.allocatedAmount, 0),
        );
        if (Math.abs(total - project.loan.authorizedPrincipal) > 0.01) {
          throw new AccountingError(
            `Revised budget total (${total}) must match authorized conditional principal (${project.loan.authorizedPrincipal}).`,
          );
        }

        const spentMap = new Map<string, number>();
        for (const old of project.budgets) {
          spentMap.set(old.category, old.spentAmount);
        }

        const nextVersion =
          Math.max(1, ...project.budgets.map((b) => b.revisionVersion)) + 1;

        project.budgets = parsed.data.categories.map((cat, idx) => {
          const alreadySpent = spentMap.get(cat.category) ?? 0;
          if (cat.allocatedAmount < alreadySpent) {
            throw new AccountingError(
              `Revised cap for "${cat.category}" (${cat.allocatedAmount}) cannot be below already spent (${alreadySpent}).`,
            );
          }
          return {
            id: `bdg-${Date.now()}-${idx}`,
            projectId: project.id,
            loanId: project.loan.id,
            category: cat.category,
            allocatedAmount: roundCurrency(cat.allocatedAmount),
            spentAmount: alreadySpent,
            revisionVersion: nextVersion,
            isApproved: false,
          };
        });

        // Require re-authorization by evaluator after budget change
        project.loan.status = "requested";
        project.loan.evaluatorApprovedBy = undefined;
        project.loan.evaluatorApprovedAt = undefined;

        draft.notifications.unshift({
          id: `not-${Date.now()}`,
          recipientId: project.assignedEvaluatorId,
          projectId: project.id,
          title: `Budget Revision v${nextVersion}: ${project.startupName}`,
          message: `Founder submitted a budget reallocation requiring fresh evaluator authorization.`,
          severity: "warning",
          isRead: false,
          actionUrl: "/evaluator/verification",
          createdAt: new Date().toISOString(),
        });

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "BUDGET_REVISION_REQUESTED",
          entityType: "conditional_loan",
          entityId: project.loan.id,
          metadata: { projectId: project.id, version: nextVersion },
          createdAt: new Date().toISOString(),
        });

        return project.budgets;
      });

      return NextResponse.json({ ok: true, budgets: result });
    }

    if (body.action === "request_loan") {
      const projectId = String(body.projectId ?? "");
      if (!projectId) {
        return NextResponse.json({ error: "projectId is required" }, { status: 400 });
      }
      await mutateStore((draft) => {
        const project = draft.projects.find((p) => p.id === projectId);
        if (!project) throw new Error("Project not found");
        if (project.founderId !== user.id) throw new Error("FORBIDDEN");
        if (project.loan.status !== "requested") {
          project.loan.status = "requested";
        }
        draft.notifications.unshift({
          id: `not-${Date.now()}`,
          recipientId: project.assignedEvaluatorId,
          projectId: project.id,
          title: `Conditional Financing Request: ${project.startupName}`,
          message: `Initial financing request (₹${project.initialFinancingAllocation.toLocaleString("en-IN")}) submitted for evaluation.`,
          severity: "info",
          isRead: false,
          actionUrl: "/evaluator/verification",
          createdAt: new Date().toISOString(),
        });
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown financing action" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Financing operation failed";
    const status =
      msg === "UNAUTHORIZED"
        ? 401
        : msg === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
