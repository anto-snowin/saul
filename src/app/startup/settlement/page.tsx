"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Scale, TrendingUp } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function StartupSettlementPage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const project = useMemo(
    () => projects.find((p) => p.founderId === user?.id) ?? projects[0] ?? null,
    [projects, user],
  );

  const [reportedRevenue, setReportedRevenue] = useState("250000");
  const [period, setPeriod] = useState("2026-12");
  const [submitting, setSubmitting] = useState(false);

  const executeSettlementAction = async (
    action: "execute_forgiveness" | "execute_equity_conversion" | "record_simulated_revenue",
  ) => {
    if (!project) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/settlement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          action,
          reportedRevenue:
            action === "record_simulated_revenue"
              ? Number(reportedRevenue)
              : undefined,
          period: action === "record_simulated_revenue" ? period : undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        remittedAmount?: number;
        settledAmount?: number;
      };
      if (!res.ok) throw new Error(data.error || "Settlement operation failed");
      await reload();
      toast({
        title: "Settlement Executed",
        description:
          action === "record_simulated_revenue"
            ? `Simulated revenue share of ${formatINR(data.remittedAmount ?? 0)} remitted to depositors.`
            : `Conditional loan obligation (${formatINR(data.settledAmount ?? 0)}) settled.`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Settlement Blocked",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      requiredRole="founder"
      title="Hybrid Conditional Loan Settlement Engine"
      subtitle="Debt Forgiveness, Simulated Equity Conversion, and Revenue-Sharing Accounting."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!project ? null : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/75">Selected Charter</p>
              <p className="mt-1.5 text-lg font-bold capitalize text-[#F5F7FA]">
                {project.settlementOption.replace("_", " ")}
              </p>
            </Card>
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/75">Outstanding Loan Principal</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA]">
                {formatINR(project.loan.outstandingPrincipal)}
              </p>
            </Card>
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/75">Repaid / Forgiven / Converted</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#B8C2CC]">
                {formatINR(
                  project.loan.repaidPrincipal +
                    project.loan.forgivenPrincipal +
                    project.loan.convertedEquityPrincipal,
                )}
              </p>
            </Card>
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/75">Settlement Status</p>
              <Badge variant="emerald" className="mt-2 uppercase">
                {project.settlement.status.replace("_", " ")}
              </Badge>
            </Card>
          </div>

          <Card className="bg-[#17243A]/75 border-[#B8C2CC]/25">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Scale className="h-5 w-5 text-[#B8C2CC]" />
                  Settlement Terms &amp; Legal Prototype Notice
                </CardTitle>
                <Badge variant="amber">Simulated Legal / Financial Record</Badge>
              </div>
              <CardDescription>{project.settlement.termsSummary}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 text-xs">
              {project.settlementOption === "revenue_sharing" ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[#B8C2CC]/80">
                        Repayment Cap Progress (
                        {((project.settlement.revenueShareBps ?? 800) / 100).toFixed(1)}%
                        of Simulated Revenue)
                      </span>
                      <span className="font-mono font-bold text-[#F5F7FA]">
                        {formatINR(project.settlement.totalRepaid)} /{" "}
                        {formatINR(project.settlement.repaymentCap ?? 0)}
                      </span>
                    </div>
                    <Progress
                      value={project.settlement.totalRepaid}
                      max={project.settlement.repaymentCap ?? 1}
                    />
                  </div>

                  {project.loan.outstandingPrincipal > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-3 items-end rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4">
                      <div>
                        <label className="text-[#B8C2CC]">
                          Reporting Period (Simulated)
                        </label>
                        <Input
                          value={period}
                          onChange={(e) => setPeriod(e.target.value)}
                          className="mt-1 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[#B8C2CC]">
                          Simulated Monthly Revenue (₹)
                        </label>
                        <Input
                          type="number"
                          value={reportedRevenue}
                          onChange={(e) => setReportedRevenue(e.target.value)}
                          className="mt-1 font-mono"
                        />
                      </div>
                      <Button
                        disabled={submitting}
                        onClick={() =>
                          executeSettlementAction("record_simulated_revenue")
                        }
                      >
                        <TrendingUp className="h-4 w-4" />
                        Remit Revenue Share
                      </Button>
                    </div>
                  ) : null}

                  {project.settlement.simulatedRevenueHistory.length > 0 ? (
                    <div className="space-y-2">
                      <p className="font-semibold text-[#F5F7FA]">
                        Simulated Revenue Payment History
                      </p>
                      {project.settlement.simulatedRevenueHistory.map((row, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-[#64748B]/30 bg-[#0B1426] p-3 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-mono font-semibold text-[#F5F7FA]">
                              Period {row.period}
                            </span>
                            <span className="ml-2 text-[#B8C2CC]/75">
                              Reported: {formatINR(row.reportedRevenue)} (Simulated Data)
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-bold text-[#F5F7FA]">
                              Remitted: {formatINR(row.remittedAmount)}
                            </span>
                            <span className="text-[#64748B]">
                              {formatDateTime(row.recordedAt)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {project.settlementOption === "debt_forgiveness" ? (
                <div className="space-y-3">
                  <p className="text-[#B8C2CC]">
                    When all required milestones are verified and released, the
                    conditional financing obligation is permanently forgiven.
                  </p>
                  {project.loan.outstandingPrincipal > 0 ? (
                    <Button
                      disabled={submitting}
                      onClick={() => executeSettlementAction("execute_forgiveness")}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Execute Conditional Debt Forgiveness
                    </Button>
                  ) : (
                    <Badge variant="lime">
                      Conditional Debt Forgiven ({formatINR(project.loan.forgivenPrincipal)})
                    </Badge>
                  )}
                </div>
              ) : null}

              {project.settlementOption === "equity_conversion" ? (
                <div className="space-y-4">
                  <p className="text-[#B8C2CC]">
                    Converts outstanding conditional principal into a simulated
                    pro-rata equity entitlement record (prototype non-securities representation).
                  </p>
                  {project.loan.outstandingPrincipal > 0 ? (
                    <Button
                      disabled={submitting}
                      onClick={() =>
                        executeSettlementAction("execute_equity_conversion")
                      }
                    >
                      Record Simulated Equity Conversion
                    </Button>
                  ) : null}

                  {project.settlement.equityEntitlements?.length ? (
                    <div className="space-y-2">
                      <p className="font-semibold text-[#F5F7FA]">
                        Simulated Investor Equity Entitlement Ledger
                      </p>
                      {project.settlement.equityEntitlements.map((ent) => (
                        <div
                          key={ent.investorId}
                          className="rounded-lg border border-[#64748B]/30 bg-[#0B1426] p-3 flex justify-between"
                        >
                          <span className="text-[#F5F7FA]">{ent.investorName}</span>
                          <span className="font-mono text-[#B8C2CC]">
                            {formatINR(ent.principalConverted)} -&gt;{" "}
                            {(ent.simulatedEquityBps / 100).toFixed(2)}% (Simulated)
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
