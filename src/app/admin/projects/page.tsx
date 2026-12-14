"use client";

import React, { useState } from "react";
import { Lock, Play, ShieldAlert } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { ProjectStatusBadge } from "@/components/ui/verification-badge";
import { formatINR } from "@/lib/utils";

export default function AdminProjectsPage() {
  const { projects, users, notifications, markAllNotificationsRead, reload } =
    useSaulState();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const evaluators = users.filter((u) => u.roles.includes("evaluator"));

  const togglePause = async (projectId: string, paused: boolean) => {
    setBusyId(projectId);
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_project_pause",
        projectId,
        paused,
        reason: paused
          ? "Multisig administrative freeze triggered"
          : "Multisig administrative freeze lifted",
        multisigSignersConfirmed: 2,
      }),
    });
    setBusyId(null);
    if (res.ok) {
      await reload();
      toast({
        title: paused ? "Vault Emergency Paused" : "Vault Pause Lifted",
        variant: paused ? "warning" : "success",
      });
    }
  };

  const assignEvaluator = async (projectId: string, evaluatorId: string) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "assign_evaluator",
        projectId,
        evaluatorId,
      }),
    });
    if (res.ok) {
      await reload();
      toast({ title: "Evaluator reassigned", variant: "success" });
    }
  };

  return (
    <PortalShell
      requiredRole="admin"
      title="Startup Vaults & Evaluator Assignments"
      subtitle="Assign independent evaluators and execute multisig emergency pauses without custodial withdrawal capability."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-4">
        {projects.map((p) => (
          <Card key={p.id} className="bg-[#17243A]/75">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>{p.startupName}</CardTitle>
                  <CardDescription>
                    Deposited: {formatINR(p.vault.depositedCapital)} • Locked:{" "}
                    {formatINR(
                      p.vault.availableVaultBalance +
                        p.vault.reservedMilestoneCapital,
                    )}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <ProjectStatusBadge status={p.status} />
                  {p.vault.isPaused ? (
                    <Badge variant="rose">
                      <ShieldAlert className="h-3 w-3" />
                      Paused
                    </Badge>
                  ) : null}
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[#B8C2CC]/80">Assigned Evaluator:</span>
                <Select
                  value={p.assignedEvaluatorId}
                  onChange={(e) => assignEvaluator(p.id, e.target.value)}
                  className="h-8 w-64 text-xs"
                >
                  {evaluators.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.fullName}
                    </option>
                  ))}
                </Select>
              </div>

              <Button
                size="sm"
                variant={p.vault.isPaused ? "outline" : "destructive"}
                disabled={busyId === p.id}
                onClick={() => togglePause(p.id, !p.vault.isPaused)}
              >
                {p.vault.isPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Lift Multisig Pause (2/3)
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Multisig Emergency Pause (2/3)
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </PortalShell>
  );
}
