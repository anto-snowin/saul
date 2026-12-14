"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  FileText,
  Landmark,
  Layers,
  PlusCircle,
  Scale,
} from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ProjectStatusBadge } from "@/components/ui/verification-badge";
import { BudgetUtilizationBarChart } from "@/components/charts/saul-charts";
import { MilestoneTower3D } from "@/components/vault/milestone-tower-3d";
import { formatINR } from "@/lib/utils";

export default function StartupDashboardPage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead } = useSaulState();

  const myProject = useMemo(() => {
    return (
      projects.find((p) => p.founderId === user?.id) ?? projects[0] ?? null
    );
  }, [projects, user]);

  const budgetChartData = useMemo(() => {
    if (!myProject) return [];
    return myProject.budgets.map((b) => ({
      category: b.category.split(" ")[0] ?? b.category,
      allocated: b.allocatedAmount,
      spent: b.spentAmount,
    }));
  }, [myProject]);

  return (
    <PortalShell
      requiredRole="founder"
      title="Startup Founder Workspace"
      subtitle="Manage funding proposals, conditional financing draws, approved vendors, milestones, and settlement."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!myProject ? (
        <Card className="p-8 text-center bg-[#17243A]/75 space-y-4">
          <p className="text-lg font-bold text-[#F5F7FA]">No Startup Proposal Yet</p>
          <p className="text-sm text-[#B8C2CC]/80">
            Launch the multi-step onboarding wizard to configure your funding target, expense budget, and milestone tranches.
          </p>
          <Link href="/startup/funding">
            <Button>
              <PlusCircle className="h-4 w-4" />
              Create Funding Proposal
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#64748B]/30 bg-[#17243A]/75 p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#B8C2CC]/30 bg-[#0B1426] font-mono text-lg font-bold text-[#F5F7FA]">
                {myProject.logoText}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-[#F5F7FA]">
                    {myProject.startupName}
                  </h2>
                  <ProjectStatusBadge status={myProject.status} />
                  {myProject.vault.isPaused ? (
                    <Badge variant="rose">Vault Paused</Badge>
                  ) : null}
                </div>
                <p className="text-xs text-[#B8C2CC]/75 mt-1">
                  {myProject.industry} • Assigned Evaluator: {myProject.assignedEvaluatorName}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link href="/startup/funding">
                <Button variant="outline" size="sm">
                  <PlusCircle className="h-4 w-4" />
                  New Startup Wizard
                </Button>
              </Link>
              <Link href="/startup/expenses">
                <Button size="sm">
                  Request Disbursement
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          {myProject.vault.isPaused ? (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-rose-200">
                    Vault Disbursements Suspended
                  </p>
                  <p className="text-xs text-rose-300/80 mt-0.5">
                    {myProject.vault.pauseReason ||
                      "Disbursements are frozen due to an active investigation or emergency pause."}
                  </p>
                </div>
              </div>
              <Link href="/startup/disputes">
                <Button variant="destructive" size="sm">
                  Respond to Dispute
                </Button>
              </Link>
            </div>
          ) : null}

          {/* KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/80">Vault Deposited</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA]">
                {formatINR(myProject.vault.depositedCapital)}
              </p>
              <Progress
                value={myProject.vault.depositedCapital}
                max={myProject.fundingTarget}
                className="mt-2"
              />
              <p className="mt-1 text-[11px] text-[#64748B]">
                Target: {formatINR(myProject.fundingTarget)}
              </p>
            </Card>

            <Card className="p-4 bg-[#17243A]/75">
              <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
                <span>Available Initial Capital</span>
                <Landmark className="h-4 w-4 text-[#B8C2CC]" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA]">
                {formatINR(myProject.vault.availableVaultBalance)}
              </p>
              <p className="mt-2 text-[11px] text-[#B8C2CC]/75">
                Loan Status:{" "}
                <span className="uppercase text-[#F5F7FA] font-semibold">
                  {myProject.loan.status.replace(/_/g, " ")}
                </span>
              </p>
            </Card>

            <Card className="p-4 bg-[#17243A]/75">
              <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
                <span>Outstanding Conditional Loan</span>
                <Scale className="h-4 w-4 text-[#B8C2CC]" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA]">
                {formatINR(myProject.loan.outstandingPrincipal)}
              </p>
              <p className="mt-2 text-[11px] text-[#B8C2CC]/75 capitalize">
                Mode: {myProject.settlementOption.replace("_", " ")}
              </p>
            </Card>

            <Card className="p-4 bg-[#17243A]/75">
              <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
                <span>Reserved Milestone Pool</span>
                <Layers className="h-4 w-4 text-[#B8C2CC]" />
              </div>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#B8C2CC]">
                {formatINR(myProject.vault.reservedMilestoneCapital)}
              </p>
              <p className="mt-2 text-[11px] text-[#B8C2CC]/75">
                {myProject.milestones.filter((m) => m.status === "approved_released").length} /{" "}
                {myProject.milestones.length} Milestones Released
              </p>
            </Card>
          </div>

          {/* 3D Milestone Tower + Budget Utilization Chart */}
          <div className="grid gap-6 lg:grid-cols-2">
            <MilestoneTower3D project={myProject} />
            <Card className="bg-[#17243A]/75">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Conditional Budget Utilization</CardTitle>
                  <Link
                    href="/startup/expenses"
                    className="text-xs font-medium text-[#B8C2CC] hover:text-[#F5F7FA] hover:underline"
                  >
                    Manage Expenses
                  </Link>
                </div>
                <CardDescription>
                  Enforced category limits across approved spending tiers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BudgetUtilizationBarChart data={budgetChartData} />
              </CardContent>
            </Card>
          </div>

          <Card className="bg-[#17243A]/75">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Milestone Execution Timeline</CardTitle>
                  <Link
                    href="/startup/evidence"
                    className="text-xs font-medium text-[#B8C2CC] hover:text-[#F5F7FA] hover:underline"
                  >
                    Upload Evidence
                  </Link>
                </div>
                <CardDescription>
                  Deliverables, evaluator review outcomes, and release status
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-3">
                {myProject.milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-mono text-[#F5F7FA]">
                        Milestone {ms.sequenceNumber} • {formatINR(ms.budgetAllocation)}
                      </p>
                      <p className="text-sm font-semibold text-[#F5F7FA] mt-0.5">
                        {ms.name}
                      </p>
                      <p className="text-[11px] text-[#B8C2CC]/75 mt-0.5">
                        Due {ms.expectedCompletionDate}
                      </p>
                    </div>
                    <Badge
                      variant={
                        ms.status === "approved_released"
                          ? "lime"
                          : ms.status === "voting_open"
                            ? "emerald"
                            : ms.status === "disputed" ||
                                ms.status === "evaluator_rejected"
                              ? "rose"
                              : "slate"
                      }
                    >
                      {ms.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

          {/* Quick Actions Grid */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Link href="/startup/project">
              <Card className="p-4 bg-[#17243A]/75 hover:border-[#B8C2CC]/45 transition-colors cursor-pointer">
                <Building2 className="h-5 w-5 text-[#B8C2CC]" />
                <p className="mt-2 text-sm font-semibold text-[#F5F7FA]">
                  Inspect Startup Proposal
                </p>
                <p className="text-xs text-[#B8C2CC]/75 mt-0.5">
                  Review problem statement, deliverables &amp; risk disclosures.
                </p>
              </Card>
            </Link>
            <Link href="/startup/evidence">
              <Card className="p-4 bg-[#17243A]/75 hover:border-[#B8C2CC]/45 transition-colors cursor-pointer">
                <FileText className="h-5 w-5 text-[#B8C2CC]" />
                <p className="mt-2 text-sm font-semibold text-[#F5F7FA]">
                  Submit Milestone Evidence
                </p>
                <p className="text-xs text-[#B8C2CC]/75 mt-0.5">
                  Attach SHA-256 verified artifacts for independent review.
                </p>
              </Card>
            </Link>
            <Link href="/startup/settlement">
              <Card className="p-4 bg-[#17243A]/75 hover:border-[#B8C2CC]/45 transition-colors cursor-pointer">
                <Scale className="h-5 w-5 text-[#F5F7FA]" />
                <p className="mt-2 text-sm font-semibold text-[#F5F7FA]">
                  Hybrid Settlement Console
                </p>
                <p className="text-xs text-[#B8C2CC]/75 mt-0.5">
                  Report simulated revenue or inspect forgiveness/equity terms.
                </p>
              </Card>
            </Link>
          </div>
        </div>
      )}
    </PortalShell>
  );
}

