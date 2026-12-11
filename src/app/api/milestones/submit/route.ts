import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { milestoneSubmissionSchema } from "@/lib/validation/schemas";
import { mutateStore } from "@/services/persistence/saul-store";
import { AccountingError } from "@/lib/accounting/vault-math";

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["founder"]);
    const body = await req.json();
    const parsed = milestoneSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid milestone submission" },
        { status: 400 },
      );
    }

    const submission = await mutateStore((draft) => {
      const project = draft.projects.find((p) => p.id === parsed.data.projectId);
      if (!project) throw new Error("Project not found");
      if (project.founderId !== user.id) throw new Error("FORBIDDEN");
      if (project.vault.isPaused) {
        throw new AccountingError(
          "Cannot submit milestone for release while vault is paused.",
        );
      }

      const milestone = project.milestones.find(
        (m) => m.id === parsed.data.milestoneId,
      );
      if (!milestone) throw new Error("Milestone not found");
      if (milestone.status === "approved_released") {
        throw new AccountingError("This milestone has already been released.");
      }

      const prevCount = project.submissions.filter(
        (s) => s.milestoneId === milestone.id,
      ).length;
      const now = new Date().toISOString();
      const sha256 =
        parsed.data.evidenceSha256 ||
        crypto
          .createHash("sha256")
          .update(`${milestone.id}-${parsed.data.summary}-${now}`)
          .digest("hex");

      const item = {
        id: `sub-${Date.now()}`,
        milestoneId: milestone.id,
        projectId: project.id,
        submittedBy: user.id,
        summary: parsed.data.summary,
        deliverablesNotes: parsed.data.deliverablesNotes,
        evidenceCid: `bafybeisaul${sha256.slice(0, 44)}`,
        evidenceSha256: sha256,
        fileName: parsed.data.fileName,
        fileMimeType: parsed.data.fileMimeType,
        fileSizeBytes: parsed.data.fileSizeBytes,
        submissionVersion: prevCount + 1,
        verificationTier: "unverified_submission" as const,
        createdAt: now,
      };

      project.submissions.unshift(item);
      milestone.status = "submitted";
      project.status = "awaiting_verification";

      draft.notifications.unshift({
        id: `not-${Date.now()}`,
        recipientId: project.assignedEvaluatorId,
        projectId: project.id,
        title: `Milestone ${milestone.sequenceNumber} Submitted: ${project.startupName}`,
        message: `${user.fullName} uploaded "${item.fileName}" (v${item.submissionVersion}) for independent verification.`,
        severity: "info",
        isRead: false,
        actionUrl: "/evaluator/reviews",
        createdAt: now,
      });

      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: user.id,
        actorRole: activeRole,
        action: "MILESTONE_EVIDENCE_SUBMITTED",
        entityType: "milestone",
        entityId: milestone.id,
        metadata: {
          projectId: project.id,
          version: item.submissionVersion,
          sha256: item.evidenceSha256,
        },
        createdAt: now,
      });

      return item;
    });

    return NextResponse.json({ ok: true, submission });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Submission failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
