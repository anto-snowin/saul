"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProjectStatusBadge } from "@/components/ui/verification-badge";
import { formatINR, shortenAddress } from "@/lib/utils";

export default function StartupProjectPage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead } = useSaulState();

  const project = useMemo(
    () => projects.find((p) => p.founderId === user?.id) ?? projects[0] ?? null,
    [projects, user],
  );

  return (
    <PortalShell
      requiredRole="founder"
      title="My Startup Proposal & Verification"
      subtitle="Company overview, approved recipients whitelist, and evaluator verification record."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!project ? (
        <Card className="p-8 text-center bg-[#0c1320]">
          <Link href="/startup/funding">
            <Button>Launch Onboarding Wizard</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="bg-[#0c1320]">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-xl">{project.startupName}</CardTitle>
                  <CardDescription>
                    {project.industry} • {project.founderName} ({project.founderTitle})
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <ProjectStatusBadge status={project.status} />
                  <Badge
                    variant={
                      project.verificationStatus === "verified" ? "emerald" : "amber"
                    }
                  >
                    Verification: {project.verificationStatus}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <p className="text-xs uppercase text-slate-400 font-semibold">
                  Problem Statement
                </p>
                <p className="mt-1 text-slate-300">{project.problemStatement}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400 font-semibold">
                  Proposed Solution
                </p>
                <p className="mt-1 text-slate-300">{project.proposedSolution}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400">Funding Target</span>
                  <p className="font-mono font-bold text-white mt-0.5">
                    {formatINR(project.fundingTarget)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Initial Financing</span>
                  <p className="font-mono font-bold text-emerald-300 mt-0.5">
                    {formatINR(project.initialFinancingAllocation)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Milestone Pool</span>
                  <p className="font-mono font-bold text-sky-300 mt-0.5">
                    {formatINR(project.milestonePoolAllocation)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0c1320]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Approved Recipients Whitelist</CardTitle>
                <Link href="/startup/expenses">
                  <Button size="sm" variant="outline">
                    Add Recipient / Disburse
                  </Button>
                </Link>
              </div>
              <CardDescription>
                Disbursements are strictly blocked if sent to unapproved addresses
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {project.approvedRecipients.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No approved recipients registered yet.
                </p>
              ) : (
                project.approvedRecipients.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-800 bg-[#080d16] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{r.recipientName}</p>
                      <p className="font-mono text-slate-400">
                        {shortenAddress(r.walletAddress)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="slate">{r.allowedCategory}</Badge>
                      <span className="font-mono font-semibold text-emerald-300">
                        Max {formatINR(r.maxAllocation)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
