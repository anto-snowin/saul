"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Gavel, ShieldAlert } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function EvaluatorDisputesPage() {
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const [findingsMap, setFindingsMap] = useState<Record<string, string>>({});
  const [recoveryMap, setRecoveryMap] = useState<Record<string, string>>({});
  const [legalRefMap, setLegalRefMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const resolveDispute = async (
    projectId: string,
    disputeId: string,
    outcome: "cleared" | "genuine_failure" | "deliberate_misuse",
  ) => {
    const findings =
      findingsMap[disputeId]?.trim() ||
      (outcome === "cleared"
        ? "Audited receipts and delivery records; expenditure compliant. Unpausing vault."
        : outcome === "genuine_failure"
          ? "Verified honest R&D spending and external business obstacle. Forgiving conditional loan and refunding unused vault capital."
          : "Confirmed off-budget diversion on flagged invoice. Freezing remaining vault funds, refunding locked balance, and initiating recovery.");

    setBusyId(disputeId);
    const res = await fetch("/api/disputes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "investigate",
        projectId,
        disputeId,
        outcome,
        findings,
        recoveryAmount: Number(recoveryMap[disputeId] ?? 75000),
        legalRecoveryReference:
          legalRefMap[disputeId]?.trim() || "SAUL-REC-2026-AUDIT",
      }),
    });
    const data = (await res.json()) as { error?: string };
    setBusyId(null);
    if (res.ok) {
      await reload();
      toast({
        title: `Investigation Resolved: ${outcome.replace(/_/g, " ").toUpperCase()}`,
        description:
          outcome === "genuine_failure"
            ? "Conditional loan forgiven & pro-rata investor refunds executed."
            : outcome === "deliberate_misuse"
              ? "Remaining vault capital protected & recovery claim recorded."
              : "Vault resumed to active status.",
        variant: outcome === "deliberate_misuse" ? "warning" : "success",
      });
    } else {
      toast({ title: "Resolution error", description: data.error, variant: "error" });
    }
  };

  const disputes = projects.flatMap((p) =>
    p.disputes.map((d) => ({ project: p, dispute: d })),
  );

  return (
    <PortalShell
      requiredRole="evaluator"
      title="Auditable Dispute Investigation Desk"
      subtitle="Distinguish honest startup failure from deliberate fund misuse with full evidence review."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        {disputes.map(({ project, dispute }) => {
          const isResolved = dispute.status.startsWith("resolved_");
          const inv = project.investigations.find(
            (i) => i.disputeId === dispute.id,
          );
          return (
            <Card key={dispute.id} className="bg-[#17243A]/75">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Badge variant="rose">
                      {project.startupName} • {dispute.category.replace(/_/g, " ")}
                    </Badge>
                    <CardTitle className="mt-2 text-lg">{dispute.title}</CardTitle>
                    <CardDescription>
                      Raised by {dispute.raisedByName} on{" "}
                      {formatDateTime(dispute.createdAt)} • Protected Locked Vault:{" "}
                      {formatINR(
                        project.vault.availableVaultBalance +
                          project.vault.reservedMilestoneCapital,
                      )}
                    </CardDescription>
                  </div>
                  <Badge variant={isResolved ? "emerald" : "amber"}>
                    {dispute.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 text-xs">
                <p className="text-[#B8C2CC] leading-relaxed">{dispute.description}</p>

                {dispute.founderResponse ? (
                  <div className="rounded-xl border border-[#B8C2CC]/30 bg-[#0B1426] p-3">
                    <p className="font-semibold text-[#F5F7FA]">
                      Founder Explanation
                    </p>
                    <p className="mt-1 text-[#B8C2CC]">{dispute.founderResponse}</p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3 text-[#64748B]">
                    Founder has not submitted a written explanation yet.
                  </div>
                )}

                {inv ? (
                  <div className="rounded-xl border border-[#B8C2CC]/30 bg-[#0B1426] p-3.5 space-y-1">
                    <p className="font-semibold text-[#F5F7FA]">
                      Final Investigation Decision: {inv.outcome.replace(/_/g, " ")}
                    </p>
                    <p className="text-[#B8C2CC]">{inv.findings}</p>
                    {inv.recoveryAmount > 0 ? (
                      <p className="font-mono text-rose-300">
                        Recovery Claim: {formatINR(inv.recoveryAmount)} (Ref:{" "}
                        {inv.legalRecoveryReference})
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-3">
                    <Textarea
                      value={findingsMap[dispute.id] ?? ""}
                      onChange={(e) =>
                        setFindingsMap((prev) => ({
                          ...prev,
                          [dispute.id]: e.target.value,
                        }))
                      }
                      placeholder="Document forensic audit findings, invoice verification, and evidence review..."
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-[#B8C2CC]/80">
                          Recovery Amount if Misuse Confirmed (₹)
                        </label>
                        <Input
                          type="number"
                          value={recoveryMap[dispute.id] ?? "75000"}
                          onChange={(e) =>
                            setRecoveryMap((prev) => ({
                              ...prev,
                              [dispute.id]: e.target.value,
                            }))
                          }
                          className="mt-1 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[#B8C2CC]/80">
                          Contractual Recovery Reference
                        </label>
                        <Input
                          value={legalRefMap[dispute.id] ?? "SAUL-REC-2026-01"}
                          onChange={(e) =>
                            setLegalRefMap((prev) => ({
                              ...prev,
                              [dispute.id]: e.target.value,
                            }))
                          }
                          className="mt-1 font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <Button
                        size="sm"
                        disabled={busyId === dispute.id}
                        onClick={() =>
                          resolveDispute(project.id, dispute.id, "cleared")
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Clear &amp; Resume Vault
                      </Button>
                      <Button
                        size="sm"
                        variant="warning"
                        disabled={busyId === dispute.id}
                        onClick={() =>
                          resolveDispute(project.id, dispute.id, "genuine_failure")
                        }
                      >
                        <AlertTriangle className="h-4 w-4" />
                        Confirm Genuine Failure (Forgive &amp; Refund)
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busyId === dispute.id}
                        onClick={() =>
                          resolveDispute(project.id, dispute.id, "deliberate_misuse")
                        }
                      >
                        <ShieldAlert className="h-4 w-4" />
                        Confirm Misuse &amp; Trigger Recovery
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        {disputes.length === 0 ? (
          <Card className="p-8 text-center bg-[#17243A]/75 text-xs text-[#B8C2CC]/75">
            <Gavel className="mx-auto h-6 w-6 text-[#64748B] mb-2" />
            No dispute cases logged yet.
          </Card>
        ) : null}
      </div>
    </PortalShell>
  );
}
