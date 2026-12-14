"use client";

import React from "react";
import Link from "next/link";
import { Activity, Lock, ShieldCheck, Users } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatINR } from "@/lib/utils";

export default function AdminDashboardPage() {
  const {
    projects,
    users,
    protocolConfig,
    auditLogs,
    notifications,
    markAllNotificationsRead,
  } = useSaulState();

  const totalDeposited = projects.reduce(
    (s, p) => s + p.vault.depositedCapital,
    0,
  );
  const pausedVaults = projects.filter((p) => p.vault.isPaused).length;

  return (
    <PortalShell
      requiredRole="admin"
      title="Protocol Administration & Multisig Oversight"
      subtitle="Manage user role assignments, evaluator routing, protocol quorum parameters, and emergency pauses."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#B8C2CC]/30 bg-[#17243A]/75 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#F5F7FA]">
              Non-Custodial Multisig Guardrail Active
            </p>
            <p className="text-xs text-[#B8C2CC]/80 mt-0.5">
              Administrators cannot arbitrarily withdraw investor funds. Critical pauses &amp; parameter updates enforce {protocolConfig?.multisigThreshold ?? "2-of-3"} confirmation.
            </p>
          </div>
          <Link href="/admin/settings">
            <Button size="sm" variant="outline">
              Protocol Parameters
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4 bg-[#17243A]/75">
            <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
              <span>Registered Accounts</span>
              <Users className="h-4 w-4 text-[#B8C2CC]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#F5F7FA]">
              {users.length}
            </p>
          </Card>

          <Card className="p-4 bg-[#17243A]/75">
            <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
              <span>Active Vault TVL</span>
              <Activity className="h-4 w-4 text-[#B8C2CC]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#F5F7FA]">
              {formatINR(totalDeposited)}
            </p>
          </Card>

          <Card className="p-4 bg-[#17243A]/75">
            <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
              <span>Paused Vaults</span>
              <Lock className="h-4 w-4 text-rose-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-rose-300">
              {pausedVaults}
            </p>
          </Card>

          <Card className="p-4 bg-[#17243A]/75">
            <div className="flex items-center justify-between text-xs text-[#B8C2CC]/80">
              <span>Default Quorum / Approval</span>
              <ShieldCheck className="h-4 w-4 text-[#B8C2CC]" />
            </div>
            <p className="mt-2 font-mono text-xl font-bold text-[#F5F7FA]">
              {((protocolConfig?.defaultQuorumBps ?? 6000) / 100).toFixed(0)}% /{" "}
              {((protocolConfig?.defaultApprovalThresholdBps ?? 6600) / 100).toFixed(0)}%
            </p>
          </Card>
        </div>

        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>System Audit Log Stream</CardTitle>
            <CardDescription>
              Immutable server-side record of privileged, financial, and governance actions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {auditLogs.slice(0, 12).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#64748B]/30 bg-[#0B1426] px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <Badge variant="slate" className="uppercase">
                    {log.actorRole}
                  </Badge>
                  <span className="font-mono font-semibold text-[#F5F7FA]">
                    {log.action}
                  </span>
                  <span className="text-[#B8C2CC]/75">
                    ({log.entityType})
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#64748B]">
                  {formatDateTime(log.createdAt)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
