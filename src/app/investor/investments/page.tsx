"use client";

import React from "react";
import Link from "next/link";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProjectStatusBadge, VerificationBadge } from "@/components/ui/verification-badge";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function InvestorInvestmentsPage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead } = useSaulState();

  const myDeposits = projects.flatMap((p) =>
    p.deposits
      .filter((d) => d.investorId === user?.id)
      .map((d) => ({ project: p, deposit: d })),
  );
  const myCommitments = projects.flatMap((p) =>
    p.commitments
      .filter((c) => c.investorId === user?.id)
      .map((c) => ({ project: p, commitment: c })),
  );
  const myRefunds = projects.flatMap((p) =>
    p.refunds
      .filter((r) => r.investorId === user?.id)
      .map((r) => ({ project: p, refund: r })),
  );

  return (
    <PortalShell
      requiredRole="investor"
      title="My Investments & Commitments"
      subtitle="Clear accounting separation between settled vault deposits, non-deposited commitments, and refunds."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Settled Vault Deposits</CardTitle>
            <CardDescription>
              Capital actively protected inside project-specific escrow vaults
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {myDeposits.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-xs text-[#B8C2CC]/75">
                  You have not deposited sINR into any project vault yet.
                </p>
                <Link href="/investor/startups">
                  <Button size="sm">Explore Startups</Button>
                </Link>
              </div>
            ) : (
              myDeposits.map(({ project, deposit }) => (
                <div
                  key={deposit.id}
                  className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/investor/startups/${project.slug}`}
                        className="text-sm font-bold text-[#F5F7FA] hover:text-[#B8C2CC]"
                      >
                        {project.startupName}
                      </Link>
                      <ProjectStatusBadge status={project.status} />
                    </div>
                    <p className="text-xs text-[#B8C2CC]/75 mt-1">
                      Deposited {formatDateTime(deposit.depositedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <VerificationBadge tier={deposit.verificationTier} />
                    <span className="font-mono text-base font-bold text-[#F5F7FA]">
                      {formatINR(deposit.amount)} {deposit.tokenSymbol}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Pending Commitments (Non-Deposited)</CardTitle>
              <CardDescription>
                Commitments are never treated as deposited liquidity until settled on-chain
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {myCommitments.length === 0 ? (
                <p className="py-4 text-xs text-[#64748B]">
                  No open unfunded commitments.
                </p>
              ) : (
                myCommitments.map(({ project, commitment }) => (
                  <div
                    key={commitment.id}
                    className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#F5F7FA]">
                        {project.startupName}
                      </p>
                      <Badge variant="amber" className="mt-1">
                        {commitment.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <span className="font-mono font-bold text-[#B8C2CC]">
                      {formatINR(commitment.amount)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Protected Refunds Received</CardTitle>
              <CardDescription>
                Unused locked funds returned via genuine failure or misuse recovery
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {myRefunds.length === 0 ? (
                <p className="py-4 text-xs text-[#64748B]">
                  No failure or recovery refunds recorded for this account.
                </p>
              ) : (
                myRefunds.map(({ project, refund }) => (
                  <div
                    key={refund.id}
                    className="rounded-xl border border-[#B8C2CC]/30 bg-[#0B1426] p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#F5F7FA]">
                        {project.startupName}
                      </p>
                      <p className="text-xs text-[#B8C2CC]/75 capitalize">
                        Reason: {refund.reason.replace("_", " ")}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#F5F7FA]">
                      +{formatINR(refund.amount)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Project Comparison Table */}
        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Startup Vault Comparison Matrix</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#64748B]/30 text-[11px] uppercase text-[#B8C2CC]">
                <tr>
                  <th className="py-2.5 pr-4">Startup</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Deposited</th>
                  <th className="py-2.5 px-3">Milestone Locked</th>
                  <th className="py-2.5 px-3">Loan Outstanding</th>
                  <th className="py-2.5 pl-3">Settlement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#64748B]/20">
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-semibold text-[#F5F7FA]">
                      <Link
                        href={`/investor/startups/${p.slug}`}
                        className="hover:text-[#B8C2CC]"
                      >
                        {p.startupName}
                      </Link>
                    </td>
                    <td className="py-3 px-3">
                      <ProjectStatusBadge status={p.status} />
                    </td>
                    <td className="py-3 px-3 font-mono text-[#F5F7FA]">
                      {formatINR(p.vault.depositedCapital)}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#B8C2CC]">
                      {formatINR(p.vault.reservedMilestoneCapital)}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#B8C2CC]">
                      {formatINR(p.loan.outstandingPrincipal)}
                    </td>
                    <td className="py-3 pl-3 capitalize text-[#B8C2CC]">
                      {p.settlementOption.replace("_", " ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
