"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Send, ShieldAlert } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

export default function StartupDisputesPage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const project = useMemo(
    () => projects.find((p) => p.founderId === user?.id) ?? projects[0] ?? null,
    [projects, user],
  );

  const [responses, setResponses] = useState<Record<string, string>>({});
  const [failureTitle, setFailureTitle] = useState(
    "Voluntary Genuine Business Failure Report",
  );
  const [failureDescription, setFailureDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRespond = async (disputeId: string) => {
    if (!project) return;
    const founderResponse = responses[disputeId]?.trim();
    if (!founderResponse || founderResponse.length < 10) {
      toast({
        title: "Response too short",
        description: "Provide at least 10 characters explaining invoice/milestone records.",
        variant: "warning",
      });
      return;
    }

    setSubmitting(true);
    const res = await fetch("/api/disputes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "respond",
        projectId: project.id,
        disputeId,
        founderResponse,
      }),
    });
    const data = (await res.json()) as { error?: string };
    setSubmitting(false);
    if (res.ok) {
      await reload();
      toast({
        title: "Founder Explanation Recorded",
        description: "Independent evaluator notified to review your response.",
        variant: "success",
      });
    } else {
      toast({ title: "Submission failed", description: data.error, variant: "error" });
    }
  };

  const handleGenuineFailureReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setSubmitting(true);
    const res = await fetch("/api/disputes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "raise_dispute",
        projectId: project.id,
        category: "genuine_failure_claim",
        title: failureTitle,
        description: failureDescription,
      }),
    });
    const data = (await res.json()) as { error?: string };
    setSubmitting(false);
    if (res.ok) {
      setFailureDescription("");
      await reload();
      toast({
        title: "Genuine Failure Report Filed",
        description:
          "Disbursements paused cleanly. Evaluator will audit spending before forgiving conditional debt and refunding locked funds.",
        variant: "info",
      });
    } else {
      toast({ title: "Filing failed", description: data.error, variant: "error" });
    }
  };

  return (
    <PortalShell
      requiredRole="founder"
      title="Startup Disputes & Voluntary Failure Filing"
      subtitle="Respond transparently to investor complaints or file a genuine business failure wind-down report."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!project ? null : (
        <div className="space-y-6">
          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-rose-400" />
                Active &amp; Historical Disputes ({project.disputes.length})
              </CardTitle>
              <CardDescription>
                Founders always have the right to submit documented evidence before an evaluator decides.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {project.disputes.length === 0 ? (
                <p className="py-4 text-xs text-[#64748B]">
                  No disputes or complaints filed against {project.startupName}.
                </p>
              ) : (
                project.disputes.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Badge variant="rose">
                          {d.category.replace(/_/g, " ")}
                        </Badge>
                        <h4 className="mt-1.5 text-sm font-bold text-[#F5F7FA]">
                          {d.title}
                        </h4>
                        <p className="text-[#B8C2CC]/75 mt-0.5">
                          Raised by {d.raisedByName} • {formatDateTime(d.createdAt)}
                        </p>
                      </div>
                      <Badge variant="amber">{d.status.replace(/_/g, " ")}</Badge>
                    </div>
                    <p className="text-[#B8C2CC] leading-relaxed">{d.description}</p>

                    {d.founderResponse ? (
                      <div className="rounded-lg border border-[#B8C2CC]/30 bg-[#17243A]/70 p-3">
                        <p className="font-semibold text-[#F5F7FA]">
                          Your Submitted Explanation
                        </p>
                        <p className="mt-1 text-[#B8C2CC]">{d.founderResponse}</p>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-2 border-t border-[#64748B]/25">
                        <Textarea
                          value={responses[d.id] ?? ""}
                          onChange={(e) =>
                            setResponses((prev) => ({
                              ...prev,
                              [d.id]: e.target.value,
                            }))
                          }
                          placeholder="Provide invoice proofs, bank reconciliation notes, or audit context..."
                        />
                        <Button
                          size="sm"
                          disabled={submitting}
                          onClick={() => handleRespond(d.id)}
                        >
                          <Send className="h-3.5 w-3.5" />
                          Submit Founder Explanation
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="bg-[#17243A]/75 border-amber-500/25">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                Submit Genuine Business Failure Report
              </CardTitle>
              <CardDescription>
                Honest startups facing unrecoverable market or technical failure can trigger an evaluator audit to forgive conditional debt and refund unused locked funds.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenuineFailureReport} className="space-y-3">
                <Input
                  required
                  value={failureTitle}
                  onChange={(e) => setFailureTitle(e.target.value)}
                />
                <Textarea
                  required
                  value={failureDescription}
                  onChange={(e) => setFailureDescription(e.target.value)}
                  placeholder="Document external obstacles, spent funds reconciliation, and wind-down summary..."
                />
                <Button
                  type="submit"
                  variant="warning"
                  disabled={submitting || project.status === "genuine_failure"}
                >
                  File Genuine Failure Report for Evaluator Audit
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
