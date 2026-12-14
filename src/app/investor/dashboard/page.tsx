"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Coins,
  Gavel,
  Layers,
  Lock,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ProjectStatusBadge } from "@/components/ui/verification-badge";
import {
  BudgetUtilizationBarChart,
  PortfolioAllocationChart,
  VaultCapitalTimelineChart,
} from "@/components/charts/saul-charts";
import { Portfolio3DScene } from "@/components/charts/portfolio-3d-scene";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { formatINR } from "@/lib/utils";

export default function InvestorDashboardPage() {
  const { user, refreshSession } = useAuth();
  const { toast } = useToast();
  const { projects, transactions, notifications, markAllNotificationsRead, reload } =
    useSaulState();
  const [minting, setMinting] = useState(false);

  const metrics = useMemo(() => {
    const myDeposits = projects.flatMap((p) =>
      p.deposits
        .filter((d) => d.investorId === user?.id)
        .map((d) => ({ project: p, deposit: d })),
    );
    const totalInvested = myDeposits.reduce((s, item) => s + item.deposit.amount, 0);

    const projectShares = new Map<string, number>();
    for (const item of myDeposits) {
      projectShares.set(
        item.project.id,
        (projectShares.get(item.project.id) ?? 0) + item.deposit.amount,
      );
    }

    let lockedCapital = 0;
    let disbursedCapital = 0;
    let refundedCapital = 0;

    for (const p of projects) {
      const myAmt = projectShares.get(p.id) ?? 0;
      if (myAmt <= 0 || p.vault.depositedCapital <= 0) continue;
      const ratio = myAmt / p.vault.depositedCapital;
      lockedCapital +=
        (p.vault.availableVaultBalance + p.vault.reservedMilestoneCapital) * ratio;
      disbursedCapital +=
        (p.vault.disbursedInitialFinancing + p.vault.disbursedMilestoneCapital) *
        ratio;
      refundedCapital += p.vault.refundedCapital * ratio;
    }

    const activeInvestments = Array.from(projectShares.keys()).length;
    const openVotes = projects.flatMap((p) =>
      p.milestones
        .filter((m) => m.status === "voting_open")
        .map((m) => ({ project: p, milestone: m })),
    );

    const allocationData = Array.from(projectShares.entries()).map(([pid, amt]) => {
      const p = projects.find((proj) => proj.id === pid);
      return { name: p?.startupName ?? pid, value: amt };
    });

    const timelineData = projects.map((p) => ({
      label: p.startupName,
      deposited: p.vault.depositedCapital,
      locked: p.vault.reservedMilestoneCapital,
      disbursed:
        p.vault.disbursedInitialFinancing + p.vault.disbursedMilestoneCapital,
    }));

    const budgetUtilization = projects
      .filter((p) => projectShares.has(p.id) || p.slug === "medicore-ai")
      .slice(0, 1)
      .flatMap((p) =>
        p.budgets.map((b) => ({
          category: b.category.split(" ")[0] ?? b.category,
          allocated: b.allocatedAmount,
          spent: b.spentAmount,
        })),
      );

    return {
      totalInvested,
      portfolioValue: Math.round(totalInvested + (user?.mockStablecoinBalance ?? 0)),
      activeInvestments,
      lockedCapital: Math.round(lockedCapital),
      disbursedCapital: Math.round(disbursedCapital),
      refundedCapital: Math.round(refundedCapital),
      openVotes,
      allocationData,
      timelineData,
      budgetUtilization,
    };
  }, [projects, user]);

  const handleMintDemoTokens = async () => {
    setMinting(true);
    const res = await fetch("/api/faucet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: 500000 }),
    });
    setMinting(false);
    if (res.ok) {
      await refreshSession();
      await reload();
      toast({
        title: "Minted ₹5,00,000 simulated sINR",
        description: "Mock stablecoins credited to your investor wallet balance.",
        variant: "success",
      });
    } else {
      toast({ title: "Faucet request failed", variant: "error" });
    }
  };

  return (
    <PortalShell
      requiredRole="investor"
      title="Investor Portfolio & Accountability Overview"
      subtitle="Segregated vault positions, milestone release gates, and capital utilization analytics."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        {/* Top Action Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#B8C2CC]/25 bg-gradient-to-r from-[#17243A] via-[#17243A]/90 to-[#0B1426] p-5">
          <div>
            <Badge variant="emerald">Mock Stablecoin Balance (sINR)</Badge>
            <p className="mt-2 font-mono text-2xl font-bold text-[#F5F7FA]">
              {formatINR(user?.mockStablecoinBalance ?? 0)} sINR
            </p>
            <p className="text-xs text-[#B8C2CC]/80 mt-0.5">
              1 sINR = ₹1 simulated ERC-20 stablecoin for Base Sepolia prototype deposits.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={handleMintDemoTokens}
              disabled={minting}
            >
              <Coins className="h-4 w-4 text-[#B8C2CC]" />
              {minting ? "Minting..." : "Mint ₹5L Mock sINR"}
            </Button>
            <Link href="/investor/startups">
              <Button>
                Browse &amp; Fund Startups
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: "Total Portfolio Value",
              value: formatINR(metrics.portfolioValue),
              sub: "Invested + Liquid sINR",
              icon: Wallet,
            },
            {
              label: "Total Invested Capital",
              value: formatINR(metrics.totalInvested),
              sub: `${metrics.activeInvestments} Project Vaults`,
              icon: TrendingUp,
            },
            {
              label: "Funds Currently Locked",
              value: formatINR(metrics.lockedCapital),
              sub: "Protected Vault Escrow",
              icon: Lock,
            },
            {
              label: "Capital Disbursed",
              value: formatINR(metrics.disbursedCapital),
              sub: "Approved Tranches Only",
              icon: Layers,
            },
            {
              label: "Open Milestone Votes",
              value: String(metrics.openVotes.length),
              sub: "Awaiting Investor Quorum",
              icon: Gavel,
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card key={kpi.label} className="p-4 bg-[#17243A]/75 border-[#64748B]/30">
                <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
                  <span>{kpi.label}</span>
                  <Icon className="h-4 w-4 text-[#B8C2CC]" />
                </div>
                <p className="mt-2 font-mono text-xl font-bold text-[#F5F7FA]">
                  {kpi.value}
                </p>
                <p className="mt-1 text-[11px] text-[#64748B]">{kpi.sub}</p>
              </Card>
            );
          })}
        </div>

        {/* 3D Capital Constellation */}
        <Portfolio3DScene projects={projects} investorId={user?.id} />

        {/* Interactive Charts Row */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Portfolio Allocation</CardTitle>
              <CardDescription>
                Proportional exposure across funded startup vaults
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PortfolioAllocationChart data={metrics.allocationData} />
            </CardContent>
          </Card>

          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Vault Capital Conservation</CardTitle>
              <CardDescription>
                Deposited vs. milestone-locked capital across cohort
              </CardDescription>
            </CardHeader>
            <CardContent>
              <VaultCapitalTimelineChart data={metrics.timelineData} />
            </CardContent>
          </Card>

          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Initial Financing Spend Caps</CardTitle>
              <CardDescription>
                Budgeted ₹2L limit vs. verified disbursement
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BudgetUtilizationBarChart data={metrics.budgetUtilization} />
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Milestone Votes + Cohort Status */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Upcoming Milestone Approvals</CardTitle>
                <Link
                  href="/investor/governance"
                  className="text-xs font-medium text-[#B8C2CC] hover:text-[#F5F7FA] hover:underline"
                >
                  Open Governance
                </Link>
              </div>
              <CardDescription>
                Milestones cleared by independent evaluators awaiting investor votes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {metrics.openVotes.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#64748B]">
                  No milestone releases currently awaiting your vote.
                </p>
              ) : (
                metrics.openVotes.map(({ project, milestone }) => (
                  <div
                    key={milestone.id}
                    className="rounded-xl border border-[#B8C2CC]/30 bg-[#0B1426] p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-[#B8C2CC] font-semibold">
                        {project.startupName} • Milestone {milestone.sequenceNumber}
                      </p>
                      <p className="text-sm font-bold text-[#F5F7FA] mt-0.5">
                        {milestone.name}
                      </p>
                      <p className="text-xs text-[#B8C2CC]/75 mt-1">
                        Release Tranche: {formatINR(milestone.budgetAllocation)}
                      </p>
                    </div>
                    <Link href="/investor/governance">
                      <Button size="sm">Vote Now</Button>
                    </Link>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Cohort Status &amp; Settlement Distribution</CardTitle>
              <CardDescription>
                Live health across all segregated startup vaults
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/investor/startups/${p.slug}`}
                      className="text-sm font-semibold text-[#F5F7FA] hover:text-[#B8C2CC]"
                    >
                      {p.startupName}
                    </Link>
                    <ProjectStatusBadge status={p.status} />
                  </div>
                  <Progress
                    value={p.vault.depositedCapital}
                    max={p.fundingTarget}
                  />
                  <div className="flex items-center justify-between text-[11px] text-[#B8C2CC]/80">
                    <span>
                      Deposited: {formatINR(p.vault.depositedCapital)} /{" "}
                      {formatINR(p.fundingTarget)}
                    </span>
                    <span className="capitalize text-[#F5F7FA]">
                      {p.settlementOption.replace("_", " ")}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Protocol Ledger Transactions</CardTitle>
              <Link
                href="/investor/transactions"
                className="text-xs font-medium text-[#B8C2CC] hover:text-[#F5F7FA] hover:underline"
              >
                Full Ledger
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <TransactionTable transactions={transactions.slice(0, 6)} />
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

