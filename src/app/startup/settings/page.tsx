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
      <Card className="bg-[#17243A]/75 max-w-2xl">
        <CardHeader>
          <CardTitle>Founder Identity &amp; Separation of Duties</CardTitle>
          <CardDescription>
            Founders can never self-approve financing proposals, budget revisions, or milestone releases.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex justify-between">
            <span className="text-[#B8C2CC]/75">Founder Name</span>
            <span className="font-semibold text-[#F5F7FA]">{user?.fullName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#B8C2CC]/75">Organization</span>
            <span className="text-[#B8C2CC]">{user?.organization}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#B8C2CC]/75">Wallet Address</span>
            <span className="font-mono text-[#F5F7FA]">{user?.walletAddress}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#B8C2CC]/75">Role Permissions</span>
            <Badge variant="sky">Founder (Submission Only)</Badge>
          </div>
        </CardContent>
      </Card>
    </PortalShell>
  );
}
