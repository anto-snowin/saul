import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { depositSchema } from "@/lib/validation/schemas";
import { mutateStore } from "@/services/persistence/saul-store";
import {
  AccountingError,
  applyCommitmentToVault,
  applyDepositToVault,
  roundCurrency,
} from "@/lib/accounting/vault-math";
import { generateDeterministicTxHash } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["investor"]);
    const body = await req.json();
    const parsed = depositSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid investment request" },
        { status: 400 },
      );
    }

    const { projectId, amount, mode, txHash } = parsed.data;
    const roundedAmount = roundCurrency(amount);

    const result = await mutateStore((draft) => {
      if (draft.protocolConfig.globalEmergencyPause) {
        throw new AccountingError(
          "Protocol global emergency pause is active. Investments are temporarily suspended.",
        );
      }

      const project = draft.projects.find((p) => p.id === projectId);
      if (!project) {
        throw new Error("Project vault not found");
      }
      if (
        project.status === "completed" ||
        project.status === "genuine_failure" ||
        project.status === "misuse_confirmed"
      ) {
        throw new AccountingError(
          `Cannot invest in project with closed status (${project.status}).`,
        );
      }

      const investor = draft.users.find((u) => u.id === user.id);
      if (!investor) {
        throw new Error("Investor account not found");
      }

      const now = new Date().toISOString();
      const effectiveTxHash =
        txHash && txHash.startsWith("0x")
          ? txHash
          : generateDeterministicTxHash(`${user.id}-${projectId}-${now}-${roundedAmount}`);

      if (mode === "commitment") {
        project.vault = applyCommitmentToVault(project.vault, roundedAmount);
        project.commitments.unshift({
          id: `com-${Date.now()}`,
          projectId: project.id,
          investorId: investor.id,
          amount: roundedAmount,
          status: "pending_deposit",
          createdAt: now,
        });

        draft.transactions.unshift({
          id: `tx-${Date.now()}`,
          projectId: project.id,
          projectTitle: project.startupName,
          actorId: investor.id,
          txType: "COMMITMENT",
          amount: roundedAmount,
          tokenSymbol: "sINR",
          recipientLabel: `Commitment: ${project.startupName}`,
          purpose: "Non-deposited investor capital commitment recorded",
          txHash: effectiveTxHash,
          chainId: draft.protocolConfig.chainId,
          status: "confirmed",
          verificationTier: "unverified_submission",
          createdAt: now,
        });

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: investor.id,
          actorRole: activeRole,
          action: "INVESTOR_COMMITMENT_RECORDED",
          entityType: "vault",
          entityId: project.vault.id,
          metadata: { projectId: project.id, amount: roundedAmount },
          createdAt: now,
        });

        return {
          mode,
          vault: project.vault,
          remainingBalance: investor.mockStablecoinBalance,
        };
      }

      // Deposit mode: verify sufficient mock stablecoin balance
      if (investor.mockStablecoinBalance < roundedAmount) {
        throw new AccountingError(
          `Insufficient mock sINR balance (${investor.mockStablecoinBalance}). Use the Faucet to mint additional sINR.`,
        );
      }

      project.vault = applyDepositToVault(project.vault, {
        fundingTarget: project.fundingTarget,
        initialFinancingAllocation: project.initialFinancingAllocation,
        amount: roundedAmount,
      });

      investor.mockStablecoinBalance = roundCurrency(
        investor.mockStablecoinBalance - roundedAmount,
      );

      // Mark any matching pending commitment as fulfilled if covered
      const pendingCom = project.commitments.find(
        (c) =>
          c.investorId === investor.id &&
          c.status === "pending_deposit" &&
          c.amount <= roundedAmount,
      );
      if (pendingCom) {
        pendingCom.status = "fulfilled";
        project.vault.committedCapital = Math.max(
          0,
          roundCurrency(project.vault.committedCapital - pendingCom.amount),
        );
      }

      project.deposits.unshift({
        id: `dep-${Date.now()}`,
        projectId: project.id,
        investorId: investor.id,
        investorName: investor.fullName,
        amount: roundedAmount,
        tokenSymbol: "sINR",
        txHash: effectiveTxHash,
        verificationTier: "on_chain_verified",
        depositedAt: now,
      });

      draft.transactions.unshift({
        id: `tx-${Date.now()}`,
        projectId: project.id,
        projectTitle: project.startupName,
        actorId: investor.id,
        txType: "DEPOSIT",
        amount: roundedAmount,
        tokenSymbol: "sINR",
        recipientLabel: `Vault: ${project.startupName}`,
        purpose: "Segregated project vault deposit (sINR escrow)",
        txHash: effectiveTxHash,
        chainId: draft.protocolConfig.chainId,
        status: "confirmed",
        verificationTier: "on_chain_verified",
        createdAt: now,
      });

      draft.notifications.unshift({
        id: `not-${Date.now()}`,
        recipientId: project.founderId,
        projectId: project.id,
        title: `New Vault Deposit: ${project.startupName}`,
        message: `${investor.fullName} deposited ₹${roundedAmount.toLocaleString("en-IN")} sINR into your project vault.`,
        severity: "success",
        isRead: false,
        actionUrl: "/startup/dashboard",
        createdAt: now,
      });

      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: investor.id,
        actorRole: activeRole,
        action: "INVESTOR_VAULT_DEPOSIT",
        entityType: "vault",
        entityId: project.vault.id,
        metadata: {
          projectId: project.id,
          amount: roundedAmount,
          txHash: effectiveTxHash,
        },
        createdAt: now,
      });

      return {
        mode,
        vault: project.vault,
        remainingBalance: investor.mockStablecoinBalance,
        txHash: effectiveTxHash,
      };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Investment failed";
    const status =
      msg === "UNAUTHORIZED"
        ? 401
        : msg === "FORBIDDEN"
          ? 403
          : err instanceof AccountingError
            ? 400
            : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
