"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { CalendarClock, FileText, Layers } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { MilestoneTower3D } from "@/components/vault/milestone-tower-3d";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function StartupMilestonesPage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead } = useSaulState();

  const project = useMemo(
    () => projects.find((p) => p.founderId === user?.id) ?? projects[0] ?? null,
    [projects, user],
  );

  return (
    <PortalShell
      requiredRole="founder"
      title="Project Milestones & Evaluator Feedback"
      subtitle="Track deliverables, grace periods for revisions, investor quorum votes, and released capital."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!project ? null : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-[#B8C2CC]">
              <Layers className="h-4 w-4 text-[#B8C2CC]" />
              <span>
                Reserved Milestone Pool:{" "}
                <strong className="font-mono text-[#F5F7FA]">
                  {formatINR(project.vault.reservedMilestoneCapital)}
                </strong>
              </span>
            </div>
            <Link href="/startup/evidence">
              <Button size="sm">
                <FileText className="h-4 w-4" />
                Submit / Resubmit Milestone Evidence
              </Button>
            </Link>
          </div>

          <MilestoneTower3D project={project} />

          <div className="space-y-4">
            {project.milestones.map((ms) => {
              const subs = project.submissions.filter(
                (s) => s.milestoneId === ms.id,
              );
              const revs = project.reviews.filter((r) => r.targetId === ms.id);
              const votes = project.votes.filter((v) => v.targetId === ms.id);
              const approveWeight = votes
                .filter((v) => v.choice === "approve")
                .reduce((s, v) => s + v.votingWeight, 0);

              return (
                <Card key={ms.id} className="bg-[#17243A]/75">
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs text-[#F5F7FA]">
                          Milestone {ms.sequenceNumber} •{" "}
                          {formatINR(ms.budgetAllocation)}
                        </span>
                        <CardTitle className="mt-1 text-lg">{ms.name}</CardTitle>
                        <CardDescription className="mt-1">
                          Window: {ms.startDate} to {ms.expectedCompletionDate}
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          ms.status === "approved_released"
                            ? "lime"
                            : ms.status === "voting_open"
                              ? "emerald"
                              : ms.status === "revision_requested"
                                ? "amber"
                                : ms.status === "evaluator_rejected" ||
                                    ms.status === "disputed"
                                  ? "rose"
                                  : "slate"
                        }
                      >
                        {ms.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 text-xs">
                    <p className="text-[#B8C2CC] leading-relaxed">{ms.description}</p>

                    <div className="rounded-xl border border-[#64748B]/20 bg-[#0B1426] p-3">
                      <p className="font-semibold text-[#F5F7FA]">
                        Required Deliverables
                      </p>
                      <ul className="mt-1.5 list-disc pl-4 space-y-1 text-[#B8C2CC]/75">
                        {ms.requiredDeliverables.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>

                    {ms.gracePeriodUntil ? (
                      <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-amber-200">
                        <CalendarClock className="h-4 w-4 shrink-0" />
                        <span>
                          Revision / Resubmission Grace Period Active Until:{" "}
                          {formatDateTime(ms.gracePeriodUntil)}
                        </span>
                      </div>
                    ) : null}

                    {subs.length > 0 ? (
                      <div className="space-y-2">
                        <p className="font-semibold text-[#F5F7FA]">
                          Uploaded Evidence Submissions
                        </p>
                        {subs.map((sub) => (
                          <div
                            key={sub.id}
                            className="rounded-lg border border-[#64748B]/30 bg-[#0B1426] p-3 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <p className="font-semibold text-[#F5F7FA]">
                                v{sub.submissionVersion}: {sub.fileName}
                              </p>
                              <p className="text-[#B8C2CC]/75 mt-0.5">
                                {sub.summary}
                              </p>
                              <p className="font-mono text-[10px] text-[#64748B] mt-1">
                                SHA-256: {sub.evidenceSha256.slice(0, 24)}...
                              </p>
                            </div>
                            <VerificationBadge tier={sub.verificationTier} />
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {revs.length > 0 ? (
                      <div className="space-y-2">
                        <p className="font-semibold text-[#F5F7FA]">
                          Evaluator Comments
                        </p>
                        {revs.map((rev) => (
                          <div
                            key={rev.id}
                            className="rounded-lg border border-[#64748B]/35 bg-[#0B1426] p-3"
                          >
                            <p className="font-semibold text-[#F5F7FA]">
                              {rev.evaluatorName} ({rev.decision})
                            </p>
                            <p className="mt-1 text-[#B8C2CC]">{rev.comments}</p>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {votes.length > 0 ? (
                      <div className="rounded-lg border border-[#B8C2CC]/30 bg-[#0B1426] p-3 flex items-center justify-between">
                        <span className="text-[#B8C2CC]">
                          Investor Voting Tally ({votes.length} ballots cast)
                        </span>
                        <span className="font-mono font-bold text-[#F5F7FA]">
                          Approve Weight: {formatINR(approveWeight)}
                        </span>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </PortalShell>
  );
}
