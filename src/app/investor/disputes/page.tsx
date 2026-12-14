"use client";

import React, { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function InvestorDisputesPage() {
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const [projectId, setProjectId] = useState("");
  const [category, setCategory] = useState<
    "suspected_misuse" | "milestone_dispute" | "budget_violation"
  >("suspected_misuse");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedProjectId = projectId || projects[0]?.id || "";

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    setSubmitting(true);
    const res = await fetch("/api/disputes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "raise_dispute",
        projectId: selectedProjectId,
        category,
        title,
        description,
      }),
    });
    const data = (await res.json()) as { error?: string };
    setSubmitting(false);
    if (res.ok) {
      setTitle("");
      setDescription("");
      await reload();
      toast({
        title: "Dispute Filed & Vault Paused",
        description:
          "Future disbursements suspended immediately while independent evaluator investigates.",
        variant: "warning",
      });
    } else {
      toast({ title: "Complaint rejected", description: data.error, variant: "error" });
    }
  };

  const allDisputes = projects.flatMap((p) =>
    p.disputes.map((d) => ({ project: p, dispute: d })),
  );

  return (
    <PortalShell
      requiredRole="investor"
      title="Investor Disputes & Misuse Protection"
      subtitle="Report suspicious spending or deliverable issues; future vault disbursements pause immediately upon complaint."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 bg-[#17243A]/75">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-400" />
              File Misuse / Governance Complaint
            </CardTitle>
            <CardDescription>
              Initiating a complaint suspends disbursements until an independent evaluator investigates (never auto-labels fraud without investigation).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRaiseDispute} className="space-y-3">
              <div>
                <label className="text-xs text-[#B8C2CC]">Startup Project</label>
                <Select
                  value={selectedProjectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="mt-1"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.startupName} ({p.status.replace(/_/g, " ")})
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="text-xs text-[#B8C2CC]">Dispute Category</label>
                <Select
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as
                        | "suspected_misuse"
                        | "milestone_dispute"
                        | "budget_violation",
                    )
                  }
                  className="mt-1"
                >
                  <option value="suspected_misuse">Suspected Fund Misuse</option>
                  <option value="budget_violation">Budget Category Violation</option>
                  <option value="milestone_dispute">Milestone Deliverable Dispute</option>
                </Select>
              </div>

              <div>
                <label className="text-xs text-[#B8C2CC]">Complaint Title</label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Unverified vendor invoice discrepancy"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-[#B8C2CC]">
                  Supporting Details &amp; Evidence Reference
                </label>
                <Textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detail transaction IDs, invoice discrepancies, or missed deliverables..."
                  className="mt-1"
                />
              </div>

              <Button
                type="submit"
                variant="destructive"
                disabled={submitting}
                className="w-full"
              >
                Submit Complaint &amp; Pause Disbursements
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Protocol Dispute &amp; Investigation Ledger</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {allDisputes.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">
                No disputes currently on record.
              </p>
            ) : (
              allDisputes.map(({ project, dispute }) => {
                const inv = project.investigations.find(
                  (i) => i.disputeId === dispute.id,
                );
                return (
                  <div
                    key={dispute.id}
                    className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#F5F7FA]">
                        {project.startupName} • {dispute.category.replace(/_/g, " ")}
                      </span>
                      <Badge
                        variant={
                          dispute.status.includes("misuse")
                            ? "rose"
                            : dispute.status.includes("genuine_failure")
                              ? "slate"
                              : dispute.status === "resolved_cleared"
                                ? "emerald"
                                : "amber"
                        }
                      >
                        {dispute.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-[#F5F7FA]">{dispute.title}</p>
                    <p className="text-[#B8C2CC]">{dispute.description}</p>
                    {dispute.founderResponse ? (
                      <div className="rounded-lg border border-[#64748B]/25 bg-[#17243A]/70 p-2.5 text-[#B8C2CC]">
                        <strong className="text-[#F5F7FA]">Founder Response:</strong>{" "}
                        {dispute.founderResponse}
                      </div>
                    ) : null}
                    {inv ? (
                      <div className="rounded-lg border border-[#B8C2CC]/25 bg-[#17243A]/70 p-2.5 text-[#F5F7FA]">
                        <strong className="text-[#B8C2CC]">
                          Evaluator Outcome ({inv.outcome.replace(/_/g, " ")}):
                        </strong>{" "}
                        {inv.findings}
                        {inv.recoveryAmount > 0
                          ? ` • Recovery Claim: ${formatINR(inv.recoveryAmount)}`
                          : ""}
                      </div>
                    ) : null}
                    <p className="font-mono text-[10px] text-[#64748B]">
                      Opened {formatDateTime(dispute.createdAt)} by {dispute.raisedByName}
                    </p>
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
