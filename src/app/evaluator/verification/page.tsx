"use client";

import React, { useState } from "react";
import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { formatINR } from "@/lib/utils";

export default function EvaluatorVerificationPage() {
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();
  const [notesByProject, setNotesByProject] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const submitReview = async (
    projectId: string,
    targetType: "startup" | "loan",
    targetId: string,
    decision: "approved" | "rejected",
  ) => {
    const comments =
      notesByProject[targetId]?.trim() ||
      (decision === "approved"
        ? "Verified founder incorporation, budget breakdown, and milestone allocations."
        : "Requires additional documentation before approval.");
    setBusyId(targetId);
    const res = await fetch("/api/evaluator/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, targetType, targetId, decision, comments }),
    });
    const data = (await res.json()) as { error?: string };
    setBusyId(null);
    if (res.ok) {
      await reload();
      toast({
        title: `Evaluator ${decision.toUpperCase()} recorded`,
        description: "Audit trail and founder notification updated.",
        variant: decision === "approved" ? "success" : "warning",
      });
    } else {
      toast({ title: "Review failed", description: data.error, variant: "error" });
    }
  };

  return (
    <PortalShell
      requiredRole="evaluator"
      title="Startup & Conditional Loan Verification"
      subtitle="Independently verify founder proposals and ₹2,00,000 conditional financing budgets."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        {projects.map((p) => (
          <Card key={p.id} className="bg-[#17243A]/75">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    {p.startupName} — {p.industry}
                  </CardTitle>
                  <CardDescription>
                    Founder: {p.founderName} • Target: {formatINR(p.fundingTarget)} •
                    Initial Loan: {formatINR(p.initialFinancingAllocation)}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge
                    variant={
                      p.verificationStatus === "verified" ? "emerald" : "amber"
                    }
                  >
                    Startup: {p.verificationStatus}
                  </Badge>
                  <Badge
                    variant={
                      p.loan.evaluatorApprovedBy ? "lime" : "amber"
                    }
                  >
                    Loan Review:{" "}
                    {p.loan.evaluatorApprovedBy ? "Approved" : "Pending"}
                  </Badge>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 text-xs">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#F5F7FA]">
                    Proposal Summary &amp; Risk
                  </p>
                  <p className="text-[#B8C2CC]/80">{p.problemStatement}</p>
                  <p className="text-amber-300/90 mt-1">{p.riskDisclosure}</p>
                </div>

                <div className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3.5 space-y-2">
                  <p className="font-semibold text-[#F5F7FA]">
                    Proposed Conditional Budget Caps
                  </p>
                  {p.budgets.map((b) => (
                    <div key={b.id} className="flex justify-between text-[#B8C2CC]">
                      <span>{b.category}</span>
                      <span className="font-mono text-[#F5F7FA]">
                        {formatINR(b.allocatedAmount)} (
                        {b.isApproved ? "Approved" : "Pending"})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {(p.verificationStatus === "pending" || !p.loan.evaluatorApprovedBy) ? (
                <div className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-3">
                  <Textarea
                    value={notesByProject[p.loan.id] ?? ""}
                    onChange={(e) =>
                      setNotesByProject((prev) => ({
                        ...prev,
                        [p.loan.id]: e.target.value,
                      }))
                    }
                    placeholder="Evaluator assurance notes (e.g., KYC & incorporation verified, vendor caps reasonable)..."
                  />
                  <div className="flex flex-wrap gap-2.5">
                    {p.verificationStatus === "pending" ? (
                      <Button
                        size="sm"
                        disabled={busyId === p.id}
                        onClick={() =>
                          submitReview(p.id, "startup", p.id, "approved")
                        }
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Verify Startup Identity
                      </Button>
                    ) : null}

                    {!p.loan.evaluatorApprovedBy ? (
                      <>
                        <Button
                          size="sm"
                          disabled={busyId === p.loan.id}
                          onClick={() =>
                            submitReview(p.id, "loan", p.loan.id, "approved")
                          }
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve Conditional Financing &amp; Budget
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={busyId === p.loan.id}
                          onClick={() =>
                            submitReview(p.id, "loan", p.loan.id, "rejected")
                          }
                        >
                          <XCircle className="h-4 w-4" />
                          Reject Loan Proposal
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </PortalShell>
  );
}
