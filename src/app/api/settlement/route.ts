import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { settlementActionSchema } from "@/lib/validation/schemas";
import { mutateStore } from "@/services/persistence/saul-store";
import {
  AccountingError,
  applyDebtForgiveness,
  applyRevenueSharePayment,
  applySimulatedEquityConversion,
  roundCurrency,
} from "@/lib/accounting/vault-math";
import { generateDeterministicTxHash } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["founder", "evaluator", "admin"]);
    const body = await req.json();
    const parsed = settlementActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settlement action" },
        { status: 400 },
      );
    }

    const result = await mutateStore((draft) => {
      const project = draft.projects.find((p) => p.id === parsed.data.projectId);
      if (!project) throw new Error("Project not found");

      if (activeRole === "founder" && project.founderId !== user.id) {
        throw new Error("FORBIDDEN");
      }
      if (project.vault.isPaused) {
        throw new AccountingError(
          "Settlement cannot proceed while the project vault is paused.",
        );
      }

      const now = new Date().toISOString();
      const txHash = generateDeterministicTxHash(
        `settlement-${project.id}-${parsed.data.action}-${now}`,
      );

      if (parsed.data.action === "execute_forgiveness") {
        if (project.settlement.settlementOption !== "debt_forgiveness") {
          throw new AccountingError(
            "Project settlement agreement is not configured for Debt Forgiveness.",
          );
        }
        const allMilestonesReleased = project.milestones.every(
          (m) => m.status === "approved_released",
        );
        if (!allMilestonesReleased && activeRole === "founder") {
          throw new AccountingError(
            "All milestones must be verified & released before founders can finalize Debt Forgiveness.",
          );
        }

        const res = applyDebtForgiveness({
          loan: project.loan,
          settlement: project.settlement,
        });
        project.loan = res.loan;
        project.settlement = res.settlement;
        project.status = "completed";

        draft.transactions.unshift({
          id: `tx-${Date.now()}`,
          projectId: project.id,
          projectTitle: project.startupName,
          actorId: user.id,
          txType: "DEBT_FORGIVENESS",
          amount: res.forgivenAmount,
          tokenSymbol: "sINR",
          recipientLabel: `${project.startupName} Conditional Loan`,
          purpose: "Option A Settlement: Conditional debt forgiven upon verified completion",
          txHash,
          chainId: draft.protocolConfig.chainId,
          status: "confirmed",
          verificationTier: "on_chain_verified",
          createdAt: now,
        });

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "SETTLEMENT_DEBT_FORGIVENESS",
          entityType: "settlement",
          entityId: project.settlement.id,
          metadata: { projectId: project.id, forgivenAmount: res.forgivenAmount },
          createdAt: now,
        });

        return { settledAmount: res.forgivenAmount, status: project.status };
      }

      if (parsed.data.action === "execute_equity_conversion") {
        if (project.settlement.settlementOption !== "equity_conversion") {
          throw new AccountingError(
            "Project settlement agreement is not configured for Equity Conversion.",
          );
        }
        const res = applySimulatedEquityConversion({
          loan: project.loan,
          settlement: project.settlement,
          deposits: project.deposits,
        });
        project.loan = res.loan;
        project.settlement = res.settlement;
        project.status = "completed";

        draft.transactions.unshift({
          id: `tx-${Date.now()}`,
          projectId: project.id,
          projectTitle: project.startupName,
          actorId: user.id,
          txType: "EQUITY_CONVERSION",
          amount: res.convertedAmount,
          tokenSymbol: "sINR",
          recipientLabel: `${project.startupName} Depositors (Simulated Equity)`,
          purpose:
            "Option B Settlement: Simulated equity entitlement recorded (prototype non-legal shares)",
          txHash,
          chainId: draft.protocolConfig.chainId,
          status: "confirmed",
          verificationTier: "on_chain_verified",
          createdAt: now,
        });

        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "SETTLEMENT_SIMULATED_EQUITY_CONVERSION",
          entityType: "settlement",
          entityId: project.settlement.id,
          metadata: { projectId: project.id, convertedAmount: res.convertedAmount },
          createdAt: now,
        });

        return {
          settledAmount: res.convertedAmount,
          entitlements: res.settlement.equityEntitlements,
          status: project.status,
        };
      }

      // record_simulated_revenue
      const reportedRevenue = Number(parsed.data.reportedRevenue ?? 0);
      const period = parsed.data.period?.trim() || now.slice(0, 7);
      const res = applyRevenueSharePayment({
        loan: project.loan,
        settlement: project.settlement,
        reportedRevenue,
        period,
      });
      project.loan = res.loan;
      project.settlement = res.settlement;
      if (res.loan.status === "settled") {
        project.status = "completed";
      }

      // Distribute simulated repayment pro-rata to investor mock sINR balances
      const totalDeposits = project.deposits.reduce((s, d) => s + d.amount, 0);
      if (totalDeposits > 0) {
        for (const dep of project.deposits) {
          const share = roundCurrency(
            (res.remittedAmount * dep.amount) / totalDeposits,
          );
          const inv = draft.users.find((u) => u.id === dep.investorId);
          if (inv) {
            inv.mockStablecoinBalance = roundCurrency(
              inv.mockStablecoinBalance + share,
            );
          }
        }
      }

      draft.transactions.unshift({
        id: `tx-${Date.now()}`,
        projectId: project.id,
        projectTitle: project.startupName,
        actorId: user.id,
        txType: "REVENUE_REPAYMENT",
        amount: res.remittedAmount,
        tokenSymbol: "sINR",
        recipientLabel: `${project.startupName} Depositors (Pro-Rata)`,
        purpose: `Option C Settlement (Simulated): ${period} revenue share remittance`,
        txHash,
        chainId: draft.protocolConfig.chainId,
        status: "confirmed",
        verificationTier: "on_chain_verified",
        createdAt: now,
      });

      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: user.id,
        actorRole: activeRole,
        action: "SETTLEMENT_REVENUE_REPAYMENT",
        entityType: "settlement",
        entityId: project.settlement.id,
        metadata: {
          projectId: project.id,
          period,
          reportedRevenue,
          remittedAmount: res.remittedAmount,
        },
        createdAt: now,
      });

      return {
        remittedAmount: res.remittedAmount,
        loan: project.loan,
        settlement: project.settlement,
      };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Settlement error";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
