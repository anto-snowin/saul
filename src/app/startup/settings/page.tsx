"use client";

import React from "react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function StartupSettingsPage() {
  const { user } = useAuth();
  const { notifications, markAllNotificationsRead } = useSaulState();

  return (
    <PortalShell
      requiredRole="founder"
      title="Founder Profile & Governance Rules"
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <Card className="bg-[#0c1320] max-w-2xl">
        <CardHeader>
          <CardTitle>Founder Identity &amp; Separation of Duties</CardTitle>
          <CardDescription>
            Founders can never self-approve financing proposals, budget revisions, or milestone releases.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-400">Founder Name</span>
            <span className="font-semibold text-white">{user?.fullName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Organization</span>
            <span className="text-slate-200">{user?.organization}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Wallet Address</span>
            <span className="font-mono text-emerald-300">{user?.walletAddress}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Role Permissions</span>
            <Badge variant="sky">Founder (Submission Only)</Badge>
          </div>
        </CardContent>
      </Card>
    </PortalShell>
  );
}
