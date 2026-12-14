"use client";

import React, { useState } from "react";
import { CheckCircle2, FileCheck2, RotateCcw, XCircle } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function EvaluatorReviewsPage() {
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();
  const [commentsMap, setCommentsMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleDecision = async (
    projectId: string,
    targetType: "milestone" | "expense",
    targetId: string,
    decision: "approved" | "revision_requested" | "rejected" | "flagged",
  ) => {
    const comments =
      commentsMap[targetId]?.trim() ||
      (decision === "approved"
        ? "Off-chain deliverables, invoices, and telemetry verified."
        : decision === "revision_requested"
          ? "Please attach clearer raw audit logs within the 14-day grace period."
          : "Evidence discrepancy flagged for review.");

    setBusyId(targetId);
    const res = await fetch("/api/evaluator/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        targetType,
        targetId,
        decision,
        comments,
      }),
    });
    const data = (await res.json()) as { error?: string };
    setBusyId(null);
    if (res.ok) {
      await reload();
      toast({
        title: `Decision "${decision}" recorded`,
        variant: decision === "approved" ? "success" : "warning",
      });
    } else {
      toast({ title: "Review error", description: data.error, variant: "error" });
    }
  };

  const milestoneQueue = projects.flatMap((p) =>
    p.milestones
      .filter(
        (m) =>
          m.status === "submitted" ||
          m.status === "revision_requested" ||
          m.status === "evaluator_rejected",
      )
      .map((m) => ({ project: p, milestone: m })),
  );

  const expenseQueue = projects.flatMap((p) =>
    p.disbursements
      .filter((d) => d.verificationTier === "unverified_submission")
      .map((d) => ({ project: p, disbursement: d })),
  );

  return (
    <PortalShell
      requiredRole="evaluator"
      title="Milestone Evidence & Expense Invoice Reviews"
      subtitle="Audit submitted milestone documents and verify off-chain invoice delivery before investor voting opens."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Milestone Evidence Review Queue</CardTitle>
            <CardDescription>
              Approve opens investor voting; Request Revision / Reject opens a 14-day grace period without destroying the project.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {milestoneQueue.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">
                No milestone evidence submissions currently awaiting review.
              </p>
            ) : (
              milestoneQueue.map(({ project, milestone }) => {
                const latestSub = project.submissions.find(
                  (s) => s.milestoneId === milestone.id,
                );
                return (
                  <div
                    key={milestone.id}
                    className="rounded-2xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[#F5F7FA]">
                          {project.startupName} • Milestone {milestone.sequenceNumber} (
                          {formatINR(milestone.budgetAllocation)})
                        </span>
                        <h4 className="text-sm font-bold text-[#F5F7FA] mt-0.5">
                          {milestone.name}
                        </h4>
                      </div>
                      <Badge variant="amber">
                        {milestone.status.replace(/_/g, " ")}
                      </Badge>
                    </div>

                    {latestSub ? (
                      <div className="rounded-xl border border-[#64748B]/25 bg-[#17243A]/70 p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#F5F7FA]">
                            Document: {latestSub.fileName} (v
                            {latestSub.submissionVersion})
                          </span>
                          <VerificationBadge tier={latestSub.verificationTier} />
                        </div>
                        <p className="text-[#B8C2CC]">{latestSub.summary}</p>
                        <p className="font-mono text-[10px] text-[#64748B]">
                          CID: {latestSub.evidenceCid} • SHA-256:{" "}
                          {latestSub.evidenceSha256}
                        </p>
                      </div>
                    ) : null}

                    <Textarea
                      value={commentsMap[milestone.id] ?? ""}
                      onChange={(e) =>
                        setCommentsMap((prev) => ({
                          ...prev,
                          [milestone.id]: e.target.value,
                        }))
                      }
                      placeholder="Write detailed evaluator audit feedback..."
                    />

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === milestone.id}
                        onClick={() =>
                          handleDecision(
                            project.id,
                            "milestone",
                            milestone.id,
                            "approved",
                          )
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve &amp; Open Investor Vote
                      </Button>
                      <Button
                        size="sm"
                        variant="warning"
                        disabled={busyId === milestone.id}
                        onClick={() =>
                          handleDecision(
                            project.id,
                            "milestone",
                            milestone.id,
                            "revision_requested",
                          )
                        }
                      >
                        <RotateCcw className="h-4 w-4" />
                        Request Revision
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busyId === milestone.id}
                        onClick={() =>
                          handleDecision(
                            project.id,
                            "milestone",
                            milestone.id,
                            "rejected",
                          )
                        }
                      >
                        <XCircle className="h-4 w-4" />
                        Reject (Grace Period)
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Unverified Expense Disbursements Audit</CardTitle>
            <CardDescription>
              Verify vendor invoices after controlled conditional financing payouts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {expenseQueue.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">
                All recorded disbursements have been audited.
              </p>
            ) : (
              expenseQueue.map(({ project, disbursement }) => (
                <div
                  key={disbursement.id}
                  className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#F5F7FA]">
                        {project.startupName} • {disbursement.recipientName} (
                        {disbursement.category})
                      </p>
                      <p className="text-[#B8C2CC]/75 mt-0.5">
                        {disbursement.purpose} • Invoice:{" "}
                        {disbursement.invoiceReference} •{" "}
                        {formatDateTime(disbursement.disbursedAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-base font-bold text-[#F5F7FA]">
                        {formatINR(disbursement.amount)}
                      </p>
                      <VerificationBadge tier={disbursement.verificationTier} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={busyId === disbursement.id}
                      onClick={() =>
                        handleDecision(
                          project.id,
                          "expense",
                          disbursement.id,
                          "approved",
                        )
                      }
                    >
                      <FileCheck2 className="h-4 w-4" />
                      Verify Invoice
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={busyId === disbursement.id}
                      onClick={() =>
                        handleDecision(
                          project.id,
                          "expense",
                          disbursement.id,
                          "flagged",
                        )
                      }
                    >
                      Flag Discrepancy
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
