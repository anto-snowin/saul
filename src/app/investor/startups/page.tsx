"use client";

import React from "react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useSaulState } from "@/hooks/use-saul-state";
import { StartupsBrowser } from "@/components/investor/startups-browser";

export default function InvestorStartupsPage() {
  const { projects, notifications, markAllNotificationsRead } = useSaulState();

  return (
    <PortalShell
      requiredRole="investor"
      title="Discover Verified Startups"
      subtitle="Evaluate proposals, risk disclosures, segregated vault reserves, and conditional financing limits."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <StartupsBrowser projects={projects} basePath="/investor/startups" />
    </PortalShell>
  );
}
