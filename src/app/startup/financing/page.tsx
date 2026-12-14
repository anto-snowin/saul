"use client";

import React, { useMemo, useState } from "react";
import { Landmark, RefreshCw } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { formatINR } from "@/lib/utils";

export default function StartupFinancingPage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const project = useMemo(
    () => projects.find((p) => p.founderId === user?.id) ?? projects[0] ?? null,
    [projects, user],
  );

  const [revCats, setRevCats] = useState<Array<{ category: string; allocatedAmount: number }> | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  const editableBudgets = useMemo(
    () =>
      revCats ??
      project?.budgets.map((b) => ({
        category: b.category,
        allocatedAmount: b.allocatedAmount,
      })) ??
      [],
    [revCats, project],
  );

  const handleRequestLoan = async () => {
    if (!project) return;
    setSubmitting(true);
    const res = await fetch("/api/financing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request_loan", projectId: project.id }),
    });
    setSubmitting(false);
    if (res.ok) {
      await reload();
      toast({
        title: "Conditional Financing Request Sent",
        description: "Evaluator notified to review budget & authorize conditional loan.",
        variant: "success",
      });
    } else {
      const err = (await res.json()) as { error?: string };
      toast({ title: "Request failed", description: err.error, variant: "error" });
    }
  };

  const handleReviseBudget = async () => {
    if (!project) return;
    setSubmitting(true);
    const res = await fetch("/api/financing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "revise_budget",
        projectId: project.id,
        categories: editableBudgets,
      }),
    });
    const data = (await res.json()) as { error?: string };
    setSubmitting(false);
    if (res.ok) {
      setRevCats(null);
      await reload();
      toast({
        title: "Budget Revision Submitted",
        description: "New revision awaits evaluator re-authorization before disbursements resume.",
        variant: "info",
      });
    } else {
      toast({ title: "Revision rejected", description: data.error, variant: "error" });
    }
  };

  return (
    <PortalShell
      requiredRole="founder"
      title="Conditional Initial Financing"
      subtitle="Track conditional loan authorization, evaluator & investor approvals, and request authorized budget revisions."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!project ? null : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/75">Authorized Principal</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA]">
                {formatINR(project.loan.authorizedPrincipal)}
              </p>
            </Card>
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/75">Disbursed So Far</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA]">
                {formatINR(project.loan.disbursedPrincipal)}
              </p>
            </Card>
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/75">Outstanding Obligation</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-amber-300">
                {formatINR(project.loan.outstandingPrincipal)}
              </p>
            </Card>
            <Card className="p-4 bg-[#17243A]/75">
              <p className="text-xs text-[#B8C2CC]/75">Approval Gates</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant={project.loan.evaluatorApprovedBy ? "emerald" : "amber"}>
                  Evaluator: {project.loan.evaluatorApprovedBy ? "Approved" : "Pending"}
                </Badge>
                <Badge variant={project.loan.investorQuorumApproved ? "emerald" : "amber"}>
                  Investors: {project.loan.investorQuorumApproved ? "Approved" : "Pending"}
                </Badge>
              </div>
            </Card>
          </div>

          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Landmark className="h-5 w-5 text-[#B8C2CC]" />
                    Approved Expense Budget Caps (Revision v
                    {project.budgets[0]?.revisionVersion ?? 1})
                  </CardTitle>
                  <CardDescription>
                    Unauthorized budget edits are prevented; revisions require fresh evaluator authorization.
                  </CardDescription>
                </div>
                {project.loan.status === "requested" ? (
                  <Button size="sm" onClick={handleRequestLoan} disabled={submitting}>
                    Notify Evaluator for Review
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {project.budgets.map((b, idx) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#F5F7FA]">
                        {b.category}
                      </span>
                      <Badge variant={b.isApproved ? "emerald" : "amber"}>
                        {b.isApproved ? "Authorized" : "Awaiting Approval"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[#B8C2CC]/75 font-mono">
                        Spent: {formatINR(b.spentAmount)}
                      </span>
                      <Input
                        type="number"
                        value={editableBudgets[idx]?.allocatedAmount ?? b.allocatedAmount}
                        onChange={(e) => {
                          const next = [...editableBudgets];
                          next[idx] = {
                            category: b.category,
                            allocatedAmount: Number(e.target.value),
                          };
                          setRevCats(next);
                        }}
                        className="w-36 h-8 font-mono text-xs"
                      />
                    </div>
                  </div>
                  <Progress value={b.spentAmount} max={b.allocatedAmount} />
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-[#B8C2CC]/80">
                  Revision Total:{" "}
                  <span className="font-mono font-bold text-[#F5F7FA]">
                    {formatINR(
                      editableBudgets.reduce(
                        (s, c) => s + Number(c.allocatedAmount || 0),
                        0,
                      ),
                    )}
                  </span>{" "}
                  (Must equal {formatINR(project.loan.authorizedPrincipal)})
                </p>
                <Button
                  variant="outline"
                  onClick={handleReviseBudget}
                  disabled={submitting || !revCats}
                >
                  <RefreshCw className="h-4 w-4" />
                  Submit Authorized Budget Revision
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
