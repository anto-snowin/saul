"use client";

import React, { useState } from "react";
import { CheckCircle2, Gavel, ThumbsDown, ThumbsUp } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatINR } from "@/lib/utils";

export default function InvestorGovernancePage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const castVote = async (
    projectId: string,
    proposalType: "initial_financing" | "milestone_release",
    targetId: string,
    choice: "approve" | "reject" | "abstain",
  ) => {
    setBusyKey(`${proposalType}-${targetId}`);
    const res = await fetch("/api/governance/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, proposalType, targetId, choice }),
    });
    const data = (await res.json()) as {
      error?: string;
      released?: boolean;
      quorumMet?: boolean;
      approved?: boolean;
    };
    setBusyKey(null);
    if (res.ok) {
      await reload();
      toast({
        title: data.released
          ? "Quorum Reached — Milestone Funds Released!"
          : "Governance Vote Recorded",
        description: data.released
          ? "Vault accounting updated and milestone capital released."
          : data.approved
            ? "Threshold met and financing authorized."
            : "Your deposit-weighted ballot is logged on the governance ledger.",
        variant: "success",
      });
    } else {
      toast({ title: "Vote rejected", description: data.error, variant: "error" });
    }
  };

  const milestoneBallots = projects.flatMap((p) =>
    p.milestones
      .filter((m) => m.status === "voting_open")
      .map((m) => ({ project: p, milestone: m })),
  );

  const loanBallots = projects.filter(
    (p) =>
      p.loan.evaluatorApprovedBy &&
      !p.loan.investorQuorumApproved &&
      p.vault.depositedCapital > 0,
  );

  return (
    <PortalShell
      requiredRole="investor"
      title="Investor Governance & Capital Release Voting"
      subtitle="Vote using deposit-weighted power on evaluator-approved milestones and initial conditional loans."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        {/* Milestone Release Votes */}
        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gavel className="h-5 w-5 text-[#B8C2CC]" />
              Open Milestone Release Ballots
            </CardTitle>
            <CardDescription>
              Capital releases automatically from Reserved Milestone Capital once quorum &amp; approval thresholds pass.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {milestoneBallots.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">
                No evaluator-approved milestones currently open for voting.
              </p>
            ) : (
              milestoneBallots.map(({ project, milestone }) => {
                const myDeposit = project.deposits
                  .filter((d) => d.investorId === user?.id)
                  .reduce((s, d) => s + d.amount, 0);
                const votes = project.votes.filter(
                  (v) =>
                    v.proposalType === "milestone_release" &&
                    v.targetId === milestone.id,
                );
                const approveWeight = votes
                  .filter((v) => v.choice === "approve")
                  .reduce((s, v) => s + v.votingWeight, 0);
                const totalVoted = votes.reduce((s, v) => s + v.votingWeight, 0);
                const quorumTarget =
                  (project.vault.depositedCapital * project.quorumBps) / 10000;
                const alreadyVoted = votes.some((v) => v.investorId === user?.id);

                return (
                  <div
                    key={milestone.id}
                    className="rounded-2xl border border-[#B8C2CC]/30 bg-[#0B1426] p-5 space-y-4 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <Badge variant="emerald">Evaluator Verified</Badge>
                        <h4 className="mt-2 text-base font-bold text-[#F5F7FA]">
                          {project.startupName} — Milestone{" "}
                          {milestone.sequenceNumber}: {milestone.name}
                        </h4>
                        <p className="mt-1 text-[#B8C2CC]/80">
                          {milestone.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[#64748B]">Release Amount</p>
                        <p className="font-mono text-lg font-bold text-[#F5F7FA]">
                          {formatINR(milestone.budgetAllocation)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#B8C2CC]/80">
                          Quorum Progress ({(project.quorumBps / 100).toFixed(0)}%
                          required)
                        </span>
                        <span className="font-mono text-[#F5F7FA]">
                          {formatINR(totalVoted)} / {formatINR(quorumTarget)} (Approve:{" "}
                          {formatINR(approveWeight)})
                        </span>
                      </div>
                      <Progress value={totalVoted} max={quorumTarget} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#64748B]/25 pt-3">
                      <span className="font-mono text-[#B8C2CC]">
                        Your Voting Weight: {formatINR(myDeposit)}
                      </span>

                      {myDeposit <= 0 ? (
                        <Badge variant="slate">
                          Deposit into {project.startupName} to vote
                        </Badge>
                      ) : alreadyVoted ? (
                        <Badge variant="lime">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ballot Cast
                        </Badge>
                      ) : (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={
                              busyKey === `milestone_release-${milestone.id}`
                            }
                            onClick={() =>
                              castVote(
                                project.id,
                                "milestone_release",
                                milestone.id,
                                "approve",
                              )
                            }
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                            Approve Release
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={
                              busyKey === `milestone_release-${milestone.id}`
                            }
                            onClick={() =>
                              castVote(
                                project.id,
                                "milestone_release",
                                milestone.id,
                                "reject",
                              )
                            }
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Initial Financing Investor Approval Ballots */}
        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Initial Conditional Financing Approvals</CardTitle>
            <CardDescription>
              Authorize conditional initial loans after independent evaluator review
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loanBallots.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#64748B]">
                No initial conditional financing proposals awaiting investor quorum.
              </p>
            ) : (
              loanBallots.map((project) => {
                const myDeposit = project.deposits
                  .filter((d) => d.investorId === user?.id)
                  .reduce((s, d) => s + d.amount, 0);
                return (
                  <div
                    key={project.loan.id}
                    className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#F5F7FA]">
                        {project.startupName} — Conditional Loan{" "}
                        {formatINR(project.loan.authorizedPrincipal)}
                      </p>
                      <p className="text-[#B8C2CC]/75 mt-0.5">
                        Evaluator approved; awaiting investor authorization
                      </p>
                    </div>
                    {myDeposit > 0 ? (
                      <Button
                        size="sm"
                        disabled={
                          busyKey === `initial_financing-${project.loan.id}`
                        }
                        onClick={() =>
                          castVote(
                            project.id,
                            "initial_financing",
                            project.loan.id,
                            "approve",
                          )
                        }
                      >
                        Approve Conditional Loan
                      </Button>
                    ) : (
                      <Badge variant="slate">Depositors Only</Badge>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
