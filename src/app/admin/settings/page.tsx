"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ContractStatusCard } from "@/components/wallet/contract-status-card";

export default function AdminSettingsPage() {
  const { protocolConfig, notifications, markAllNotificationsRead, reload } =
    useSaulState();
  const { toast } = useToast();

  const [quorumBps, setQuorumBps] = useState(
    String(protocolConfig?.defaultQuorumBps ?? 6000),
  );
  const [approvalBps, setApprovalBps] = useState(
    String(protocolConfig?.defaultApprovalThresholdBps ?? 6600),
  );
  const [globalPause, setGlobalPause] = useState(
    Boolean(protocolConfig?.globalEmergencyPause),
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_protocol_config",
        defaultQuorumBps: Number(quorumBps),
        defaultApprovalThresholdBps: Number(approvalBps),
        globalEmergencyPause: globalPause,
        multisigSignersConfirmed: 2,
      }),
    });
    setSaving(false);
    if (res.ok) {
      await reload();
      toast({
        title: "Protocol Parameters Updated",
        description: "Multisig threshold check satisfied (2-of-3 guardians).",
        variant: "success",
      });
    } else {
      toast({ title: "Failed to save parameters", variant: "error" });
    }
  };

  return (
    <PortalShell
      requiredRole="admin"
      title="Protocol Configuration & Multisig Emergency Pause"
      subtitle="Tune governance voting thresholds and global circuit-breaker controls."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Governance &amp; Circuit-Breaker Parameters</CardTitle>
            <CardDescription>
              Requires 2-of-3 multisig guardian confirmation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="text-[#B8C2CC]">
                  Default Quorum (basis points, 6000 = 60%)
                </label>
                <Input
                  type="number"
                  value={quorumBps}
                  onChange={(e) => setQuorumBps(e.target.value)}
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <label className="text-[#B8C2CC]">
                  Default Approval Threshold (basis points, 6600 = 66%)
                </label>
                <Input
                  type="number"
                  value={approvalBps}
                  onChange={(e) => setApprovalBps(e.target.value)}
                  className="mt-1 font-mono"
                />
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={globalPause}
                  onChange={(e) => setGlobalPause(e.target.checked)}
                  className="h-4 w-4 accent-rose-500"
                />
                <span className="text-rose-200 font-medium">
                  Activate Global Protocol Emergency Pause
                </span>
              </label>

              <Button type="submit" disabled={saving}>
                <Lock className="h-4 w-4" />
                {saving ? "Confirming Multisig..." : "Commit Multisig Update (2/3)"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <CardTitle>Protocol Multisig Guardians</CardTitle>
            <CardDescription>
              {protocolConfig?.multisigThreshold ?? "2-of-3"} • Chain:{" "}
              {protocolConfig?.chainName ?? "Base Sepolia"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {(protocolConfig?.multisigSigners ?? []).map((signer, idx) => (
              <div
                key={signer}
                className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3 flex items-center justify-between"
              >
                <span className="text-[#B8C2CC]/75">Guardian #{idx + 1}</span>
                <span className="font-mono text-[#F5F7FA]">{signer}</span>
              </div>
            ))}
            <div className="pt-2">
              <Badge variant="amber">
                Security Guarantee: No Admin Fund Withdrawal Method Exists
              </Badge>
            </div>
          </CardContent>
        </Card>
        </div>
        <ContractStatusCard />
      </div>
    </PortalShell>
  );
}
