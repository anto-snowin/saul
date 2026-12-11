import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { adminActionSchema } from "@/lib/validation/schemas";
import { mutateStore } from "@/services/persistence/saul-store";
import { generateDeterministicTxHash } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["admin"]);
    const body = await req.json();
    const parsed = adminActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid admin command" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const now = new Date().toISOString();

    const updated = await mutateStore((draft) => {
      if (data.action === "toggle_project_pause") {
        const project = draft.projects.find((p) => p.id === data.projectId);
        if (!project) throw new Error("Project not found");
        project.vault.isPaused = data.paused;
        project.vault.pauseReason = data.paused
          ? `Multisig Admin Pause (${data.multisigSignersConfirmed}/3): ${data.reason}`
          : undefined;
        draft.transactions.unshift({
          id: `tx-${Date.now()}`,
          projectId: project.id,
          projectTitle: project.startupName,
          actorId: user.id,
          txType: "VAULT_PAUSE",
          amount: 0,
          tokenSymbol: "sINR",
          recipientLabel: `Vault: ${project.startupName}`,
          purpose: data.paused
            ? `Emergency pause activated (${data.reason})`
            : `Emergency pause lifted (${data.reason})`,
          txHash: generateDeterministicTxHash(`admin-pause-${project.id}-${now}`),
          chainId: draft.protocolConfig.chainId,
          status: "confirmed",
          verificationTier: "on_chain_verified",
          createdAt: now,
        });
        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: data.paused ? "MULTISIG_VAULT_PAUSED" : "MULTISIG_VAULT_RESUMED",
          entityType: "vault",
          entityId: project.vault.id,
          metadata: {
            reason: data.reason,
            signers: data.multisigSignersConfirmed,
          },
          createdAt: now,
        });
        return { vault: project.vault };
      }

      if (data.action === "update_protocol_config") {
        draft.protocolConfig.defaultQuorumBps = data.defaultQuorumBps;
        draft.protocolConfig.defaultApprovalThresholdBps =
          data.defaultApprovalThresholdBps;
        draft.protocolConfig.globalEmergencyPause = data.globalEmergencyPause;
        draft.protocolConfig.lastUpdatedAt = now;
        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "PROTOCOL_PARAMETERS_UPDATED",
          entityType: "protocol_config",
          metadata: {
            quorumBps: data.defaultQuorumBps,
            approvalThresholdBps: data.defaultApprovalThresholdBps,
            globalEmergencyPause: data.globalEmergencyPause,
            multisigSignersConfirmed: data.multisigSignersConfirmed,
          },
          createdAt: now,
        });
        return { protocolConfig: draft.protocolConfig };
      }

      if (data.action === "assign_evaluator") {
        const project = draft.projects.find((p) => p.id === data.projectId);
        const evaluator = draft.users.find(
          (u) => u.id === data.evaluatorId && u.roles.includes("evaluator"),
        );
        if (!project || !evaluator) {
          throw new Error("Project or evaluator not found");
        }
        project.assignedEvaluatorId = evaluator.id;
        project.assignedEvaluatorName = evaluator.fullName;
        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: user.id,
          actorRole: activeRole,
          action: "EVALUATOR_REASSIGNED",
          entityType: "project",
          entityId: project.id,
          metadata: { evaluatorId: evaluator.id, evaluatorName: evaluator.fullName },
          createdAt: now,
        });
        return { projectId: project.id, evaluatorName: evaluator.fullName };
      }

      // update_user_role
      const targetUser = draft.users.find((u) => u.id === data.userId);
      if (!targetUser) throw new Error("User not found");
      if (!targetUser.roles.includes(data.role)) {
        targetUser.roles = [data.role];
      }
      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: user.id,
        actorRole: activeRole,
        action: "USER_ROLE_UPDATED",
        entityType: "profile",
        entityId: targetUser.id,
        metadata: { newRole: data.role },
        createdAt: now,
      });
      return { user: targetUser };
    });

    return NextResponse.json({ ok: true, ...updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Admin action failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
