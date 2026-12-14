"use client";

import React, { useMemo, useState } from "react";
import { FileCheck2, FileUp, ShieldCheck } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function StartupEvidencePage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const project = useMemo(
    () => projects.find((p) => p.founderId === user?.id) ?? projects[0] ?? null,
    [projects, user],
  );

  const submittableMilestones = useMemo(
    () =>
      project?.milestones.filter((m) => m.status !== "approved_released") ?? [],
    [project],
  );

  const [milestoneId, setMilestoneId] = useState("");
  const [summary, setSummary] = useState("");
  const [deliverablesNotes, setDeliverablesNotes] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{
    fileName: string;
    fileMimeType: "application/pdf" | "image/png" | "image/jpeg" | "text/plain" | "application/json";
    fileSizeBytes: number;
    evidenceSha256: string;
    evidenceCid: string;
    ipfsMode: string;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const activeMilestoneId = milestoneId || submittableMilestones[0]?.id || "";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/evidence", { method: "POST", body: formData });
      const data = (await res.json()) as {
        error?: string;
        fileName: string;
        fileMimeType: "application/pdf" | "image/png" | "image/jpeg" | "text/plain" | "application/json";
        fileSizeBytes: number;
        evidenceSha256: string;
        evidenceCid: string;
        ipfsMode: string;
      };
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setUploadedFile(data);
      toast({
        title: "Evidence File Hashed & Pinned",
        description: `SHA-256: ${data.evidenceSha256.slice(0, 16)}...`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "File rejected",
        description: err instanceof Error ? err.message : "Invalid file",
        variant: "error",
      });
    } finally {
      setUploading(false);
    }
  };

  const attachSimulatedReport = async () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            project: project?.startupName,
            milestoneId: activeMilestoneId,
            benchmarkPassed: true,
            generatedAt: new Date().toISOString(),
            simulatedReport: true,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const file = new File([blob], "milestone-verification-bundle.json", {
      type: "application/json",
    });
    const formData = new FormData();
    formData.append("file", file);
    setUploading(true);
    const res = await fetch("/api/evidence", { method: "POST", body: formData });
    setUploading(false);
    if (res.ok) {
      const data = await res.json();
      setUploadedFile(data);
      toast({
        title: "Simulated Report Bundle Attached",
        description: "Content hash computed and staged for submission.",
        variant: "info",
      });
    }
  };

  const handleSubmitEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !activeMilestoneId) return;
    const attachment = uploadedFile ?? {
      fileName: "milestone-deliverable-report.pdf",
      fileMimeType: "application/pdf" as const,
      fileSizeBytes: 124800,
      evidenceSha256: undefined,
    };

    setSubmitting(true);
    try {
      const res = await fetch("/api/milestones/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          milestoneId: activeMilestoneId,
          summary,
          deliverablesNotes,
          fileName: attachment.fileName,
          fileMimeType: attachment.fileMimeType,
          fileSizeBytes: attachment.fileSizeBytes,
          evidenceSha256: attachment.evidenceSha256,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Submission failed");

      await reload();
      setSummary("");
      setDeliverablesNotes("");
      setUploadedFile(null);
      toast({
        title: "Milestone Evidence Submitted",
        description: "Assigned evaluator notified. Status marked Unverified Submission until audited.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Submission error",
        description: err instanceof Error ? err.message : "Failed",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      requiredRole="founder"
      title="Milestone Evidence Submissions"
      subtitle="Upload deliverable artifacts (PDF, PNG, JPEG, TXT, JSON <= 15MB) with cryptographic SHA-256 digests."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!project ? null : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6 bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Submit Milestone Evidence</CardTitle>
              <CardDescription>
                Submissions carry an &ldquo;Unverified Submission&rdquo; badge until signed off by an independent evaluator.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submittableMilestones.length === 0 ? (
                <p className="text-xs text-[#B8C2CC]/75">
                  All milestones for {project.startupName} have already been released.
                </p>
              ) : (
                <form onSubmit={handleSubmitEvidence} className="space-y-4">
                  <div>
                    <label className="text-xs text-[#B8C2CC]">Target Milestone</label>
                    <Select
                      value={activeMilestoneId}
                      onChange={(e) => setMilestoneId(e.target.value)}
                      className="mt-1"
                    >
                      {submittableMilestones.map((m) => (
                        <option key={m.id} value={m.id}>
                          M{m.sequenceNumber}: {m.name} ({formatINR(m.budgetAllocation)})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Completion Summary
                    </label>
                    <Textarea
                      required
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="Summarize KPIs met, test results, and pilot sign-offs..."
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Deliverables Verification Notes
                    </label>
                    <Input
                      required
                      value={deliverablesNotes}
                      onChange={(e) => setDeliverablesNotes(e.target.value)}
                      placeholder="e.g. Attached signed clinic pilot audit & CI benchmark logs"
                      className="mt-1"
                    />
                  </div>

                  <div className="rounded-xl border border-dashed border-[#64748B]/45 bg-[#0B1426] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#F5F7FA] flex items-center gap-1.5">
                        <FileUp className="h-4 w-4 text-[#B8C2CC]" />
                        Attach Evidence Document
                      </span>
                      <button
                        type="button"
                        onClick={attachSimulatedReport}
                        className="text-[11px] text-[#B8C2CC] hover:text-[#F5F7FA] hover:underline cursor-pointer"
                      >
                        Generate Simulated JSON Bundle
                      </button>
                    </div>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.txt,.json"
                      onChange={handleFileChange}
                      className="block w-full text-xs text-[#B8C2CC] file:mr-3 file:rounded-lg file:border file:border-[#64748B]/30 file:bg-[#17243A] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#F5F7FA] hover:file:bg-[#64748B]/30"
                    />
                    {uploadedFile ? (
                      <div className="rounded-lg border border-[#B8C2CC]/30 bg-[#17243A]/75 p-2.5 text-[11px] space-y-1">
                        <p className="font-semibold text-[#F5F7FA] flex items-center gap-1.5">
                          <FileCheck2 className="h-3.5 w-3.5 text-[#B8C2CC]" />
                          {uploadedFile.fileName} ({Math.round(uploadedFile.fileSizeBytes / 1024)} KB)
                        </p>
                        <p className="font-mono text-[#B8C2CC]/75 break-all">
                          CID ({uploadedFile.ipfsMode}): {uploadedFile.evidenceCid}
                        </p>
                        <p className="font-mono text-[#64748B] break-all">
                          SHA-256: {uploadedFile.evidenceSha256}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  <Button
                    type="submit"
                    disabled={uploading || submitting}
                    className="w-full"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {submitting ? "Submitting..." : "Submit Milestone Evidence"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-6 bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Submission History &amp; Document Previews</CardTitle>
              <CardDescription>
                Immutable content hashes stored per submission version
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {project.submissions.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">
                  No milestone evidence uploaded yet.
                </p>
              ) : (
                project.submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="slate">v{sub.submissionVersion}</Badge>
                        <span className="font-semibold text-[#F5F7FA]">
                          {sub.fileName}
                        </span>
                      </div>
                      <VerificationBadge tier={sub.verificationTier} />
                    </div>
                    <p className="text-[#B8C2CC]">{sub.summary}</p>
                    <p className="text-[#B8C2CC]/75">{sub.deliverablesNotes}</p>
                    <div className="rounded-lg border border-[#64748B]/20 bg-[#17243A]/60 p-2 font-mono text-[10px] text-[#B8C2CC]/80 break-all">
                      <div>CID: {sub.evidenceCid}</div>
                      <div>SHA-256: {sub.evidenceSha256}</div>
                      <div>Submitted: {formatDateTime(sub.createdAt)}</div>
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
