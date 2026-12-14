"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function EvaluatorDashboardPage() {
  const { projects, notifications, markAllNotificationsRead } = useSaulState();

  const queues = useMemo(() => {
    const pendingStartups = projects.filter(
      (p) => p.verificationStatus === "pending",
    );
    const pendingLoans = projects.filter(
      (p) => p.loan.status === "requested" && !p.loan.evaluatorApprovedBy,
    );
    const pendingMilestones = projects.flatMap((p) =>
      p.milestones
        .filter((m) => m.status === "submitted")
        .map((m) => ({ project: p, milestone: m })),
    );
    const unverifiedExpenses = projects.flatMap((p) =>
      p.disbursements
        .filter((d) => d.verificationTier === "unverified_submission")
        .map((d) => ({ project: p, disbursement: d })),
    );
    const openDisputes = projects.flatMap((p) =>
      p.disputes
        .filter(
          (d) =>
            d.status === "open" ||
            d.status === "founder_responded" ||
            d.status === "under_investigation",
        )
        .map((d) => ({ project: p, dispute: d })),
    );
    const reviewHistory = projects.flatMap((p) =>
      p.reviews.map((r) => ({ project: p, review: r })),
    );

    return {
      pendingStartups,
      pendingLoans,
      pendingMilestones,
      unverifiedExpenses,
      openDisputes,
      reviewHistory,
    };
  }, [projects]);

  return (
    <PortalShell
      requiredRole="evaluator"
      title="Independent Evaluator Assurance Desk"
      subtitle="Verify startup legitimacy, audit expense receipts, approve milestones, and investigate disputes."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4 bg-[#17243A]/75">
            <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
              <span>Startup &amp; Loan Approvals</span>
              <ShieldCheck className="h-4 w-4 text-[#B8C2CC]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#F5F7FA]">
              {queues.pendingStartups.length + queues.pendingLoans.length}
            </p>
            <p className="text-[11px] text-[#64748B] mt-1">
              Pending initial verification
            </p>
          </Card>

          <Card className="p-4 bg-[#17243A]/75">
            <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
              <span>Milestone Submissions</span>
              <FileCheck2 className="h-4 w-4 text-[#B8C2CC]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#F5F7FA]">
              {queues.pendingMilestones.length}
            </p>
            <p className="text-[11px] text-[#64748B] mt-1">
              Awaiting evidence review
            </p>
          </Card>

          <Card className="p-4 bg-[#17243A]/75">
            <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
              <span>Unverified Disbursements</span>
              <CheckCircle2 className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#F5F7FA]">
              {queues.unverifiedExpenses.length}
            </p>
            <p className="text-[11px] text-[#64748B] mt-1">
              Invoices needing audit
            </p>
          </Card>

          <Card className="p-4 bg-[#17243A]/75">
            <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
              <span>Active Disputes</span>
              <AlertTriangle className="h-4 w-4 text-rose-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-rose-300">
              {queues.openDisputes.length}
            </p>
            <p className="text-[11px] text-[#64748B] mt-1">
              Investigations open
            </p>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Priority Verification Queue</CardTitle>
                <Link href="/evaluator/verification">
                  <Button size="sm" variant="outline">
                    Review Queue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
              <CardDescription>
                Conditional financing requests &amp; milestone submissions awaiting sign-off
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {queues.pendingLoans.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <Badge variant="amber">Initial Financing Review</Badge>
                    <p className="text-sm font-semibold text-[#F5F7FA] mt-1.5">
                      {p.startupName} — {formatINR(p.initialFinancingAllocation)}
                    </p>
                    <p className="text-xs text-[#B8C2CC]/75">
                      {p.budgets.length} expense budget categories proposed
                    </p>
                  </div>
                  <Link href="/evaluator/verification">
                    <Button size="sm">Inspect</Button>
                  </Link>
                </div>
              ))}
              {queues.pendingMilestones.map(({ project, milestone }) => (
                <div
                  key={milestone.id}
                  className="rounded-xl border border-[#B8C2CC]/30 bg-[#0B1426] p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <Badge variant="sky">Milestone Evidence</Badge>
                    <p className="text-sm font-semibold text-[#F5F7FA] mt-1.5">
                      {project.startupName} • M{milestone.sequenceNumber}:{" "}
                      {milestone.name}
                    </p>
                  </div>
                  <Link href="/evaluator/reviews">
                    <Button size="sm">Audit</Button>
                  </Link>
                </div>
              ))}
              {queues.pendingLoans.length === 0 &&
              queues.pendingMilestones.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#64748B]">
                  All submitted startup loans and milestones are currently reviewed.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Open Disputes &amp; Misuse Inquiries</CardTitle>
                <Link href="/evaluator/disputes">
                  <Button size="sm" variant="destructive">
                    Investigate
                  </Button>
                </Link>
              </div>
              <CardDescription>
                Suspected misuse alerts &amp; genuine failure filings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {queues.openDisputes.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#64748B]">
                  No active disputes requiring investigation.
                </p>
              ) : (
                queues.openDisputes.map(({ project, dispute }) => (
                  <div
                    key={dispute.id}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-rose-300">
                        {project.startupName}
                      </span>
                      <Badge variant="rose">{dispute.status.replace(/_/g, " ")}</Badge>
                    </div>
                    <p className="text-sm font-bold text-[#F5F7FA]">{dispute.title}</p>
                    <p className="text-xs text-[#B8C2CC]">{dispute.description}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Evaluator Decision Audit Trail</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {queues.reviewHistory.map(({ project, review }) => (
              <div
                key={review.id}
                className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3.5 flex flex-wrap items-start justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#F5F7FA]">
                    {project.startupName} • {review.targetType.toUpperCase()} ({review.decision})
                  </p>
                  <p className="text-xs text-[#B8C2CC] mt-1">{review.comments}</p>
                </div>
                <span className="font-mono text-[11px] text-[#64748B]">
                  {formatDateTime(review.createdAt)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

