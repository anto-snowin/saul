"use client";

import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Lock,
  Wallet,
} from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ProjectStatusBadge,
  VerificationBadge,
} from "@/components/ui/verification-badge";
import { InvestModal } from "@/components/modals/invest-modal";
import { ProjectVault3D } from "@/components/vault/project-vault-3d";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { formatINR, shortenAddress } from "@/lib/utils";

export default function InvestorStartupDetailPage() {
  const params = useParams<{ slug: string }>();
  const { projects, transactions, notifications, markAllNotificationsRead, reload } =
    useSaulState();
  const [investOpen, setInvestOpen] = useState(false);

  const project = useMemo(
    () => projects.find((p) => p.slug === params.slug) ?? null,
    [projects, params.slug],
  );

  const projectTransactions = useMemo(
    () =>
      project
        ? transactions.filter((t) => t.projectId === project.id)
        : [],
    [transactions, project],
  );

  return (
    <PortalShell
      requiredRole="investor"
      title={project ? `${project.startupName} — Vault & Proposal` : "Startup Vault"}
      subtitle={project?.tagline || "Inspect segregated vault accounting and milestone gates."}
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!project ? (
        <Card className="p-8 text-center bg-[#0c1320] space-y-3">
          <p className="text-base font-semibold text-white">Startup not found</p>
          <Link href="/investor/startups">
            <Button variant="outline">Back to Startups</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/investor/startups"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-emerald-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Discover Startups
            </Link>

            <div className="flex items-center gap-2.5">
              <ProjectStatusBadge status={project.status} />
              <Badge variant={project.verificationStatus === "verified" ? "emerald" : "amber"}>
                Founder {project.verificationStatus}
              </Badge>
              <Button
                disabled={
                  project.vault.isPaused ||
                  project.vault.depositedCapital >= project.fundingTarget ||
                  project.status === "completed" ||
                  project.status === "genuine_failure"
                }
                onClick={() => setInvestOpen(true)}
              >
                <Wallet className="h-4 w-4" />
                Deposit / Commit sINR
              </Button>
            </div>
          </div>

          {/* Proposal Header */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2 bg-[#0c1320]">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 font-mono text-base font-bold text-emerald-300">
                    {project.logoText}
                  </div>
                  <div>
                    <CardTitle className="text-xl">{project.startupName}</CardTitle>
                    <CardDescription>
                      {project.industry} • Founder: {project.founderName} ({project.founderTitle})
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Problem Statement
                  </p>
                  <p className="mt-1 text-slate-300 leading-relaxed">
                    {project.problemStatement}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Proposed Solution
                  </p>
                  <p className="mt-1 text-slate-300 leading-relaxed">
                    {project.proposedSolution}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-100">
                  <p className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    Financial Risk Disclosure
                  </p>
                  <p className="mt-1 leading-relaxed">{project.riskDisclosure}</p>
                </div>
              </CardContent>
            </Card>

            {/* Segregated Vault Conservation Card */}
            <Card className="bg-[#0c1320] border-emerald-500/25">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Segregated Vault Ledger</CardTitle>
                  <Lock className="h-4 w-4 text-emerald-400" />
                </div>
                <CardDescription className="font-mono text-[11px]">
                  {shortenAddress(project.vault.contractAddress)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <ProjectVault3D project={project} />
                <Progress
                  value={project.vault.depositedCapital}
                  max={project.fundingTarget}
                />
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400">Deposited / Target</span>
                  <span className="font-bold text-white">
                    {formatINR(project.vault.depositedCapital)} /{" "}
                    {formatINR(project.fundingTarget)}
                  </span>
                </div>

                <div className="border-t border-slate-800 pt-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Available Initial Pool</span>
                    <span className="font-mono text-emerald-300">
                      {formatINR(project.vault.availableVaultBalance)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Reserved Milestone Pool</span>
                    <span className="font-mono text-sky-300">
                      {formatINR(project.vault.reservedMilestoneCapital)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Disbursed Initial Loan</span>
                    <span className="font-mono text-slate-200">
                      {formatINR(project.vault.disbursedInitialFinancing)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Disbursed Milestones</span>
                    <span className="font-mono text-slate-200">
                      {formatINR(project.vault.disbursedMilestoneCapital)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Refunded to Investors</span>
                    <span className="font-mono text-lime-300">
                      {formatINR(project.vault.refundedCapital)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-800 pt-2">
                    <span className="text-slate-400">Unfunded Commitments</span>
                    <span className="font-mono text-amber-300">
                      {formatINR(project.vault.committedCapital)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Conditional Initial Financing Utilization + Milestones */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="bg-[#0c1320]">
              <CardHeader>
                <CardTitle>Conditional Initial Financing Utilization</CardTitle>
                <CardDescription>
                  Outstanding Loan: {formatINR(project.loan.outstandingPrincipal)} •
                  Status: {project.loan.status.replace(/_/g, " ")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {project.budgets.map((b) => (
                  <div key={b.id} className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="font-medium text-slate-200">{b.category}</span>
                      <span className="font-mono text-slate-300">
                        {formatINR(b.spentAmount)} / {formatINR(b.allocatedAmount)}
                      </span>
                    </div>
                    <Progress value={b.spentAmount} max={b.allocatedAmount} />
                  </div>
                ))}

                {project.disbursements.length > 0 ? (
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <p className="text-xs font-semibold text-slate-300">
                      Recent Controlled Disbursements
                    </p>
                    {project.disbursements.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-xl border border-slate-800 bg-[#080d16] p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-white">
                            {d.recipientName} ({d.category})
                          </p>
                          <p className="text-slate-400 mt-0.5">{d.purpose}</p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="font-mono font-bold text-emerald-300">
                            {formatINR(d.amount)}
                          </p>
                          <VerificationBadge tier={d.verificationTier} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card className="bg-[#0c1320]">
              <CardHeader>
                <CardTitle>Milestone Release Schedule &amp; Settlement Terms</CardTitle>
                <CardDescription>{project.settlement.termsSummary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {project.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-800 bg-[#080d16] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-emerald-400">
                        Milestone {m.sequenceNumber} • {formatINR(m.budgetAllocation)}
                      </span>
                      <Badge
                        variant={
                          m.status === "approved_released"
                            ? "lime"
                            : m.status === "voting_open"
                              ? "emerald"
                              : "slate"
                        }
                      >
                        {m.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-white">{m.name}</p>
                    <p className="text-xs text-slate-400">{m.description}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card className="bg-[#0c1320]">
            <CardHeader>
              <CardTitle>Vault Transaction Ledger</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionTable transactions={projectTransactions} />
            </CardContent>
          </Card>

          <InvestModal
            project={project}
            open={investOpen}
            onClose={() => setInvestOpen(false)}
            onSuccess={reload}
          />
        </div>
      )}
    </PortalShell>
  );
}
