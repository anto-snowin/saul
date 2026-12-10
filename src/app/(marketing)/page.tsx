import React from "react";
import { readStore } from "@/services/persistence/saul-store";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { LandingContent } from "@/components/marketing/landing-content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const store = await readStore();
  const stats = {
    totalDeposited: store.projects.reduce((s, p) => s + p.vault.depositedCapital, 0),
    totalReserved: store.projects.reduce((s, p) => s + p.vault.reservedMilestoneCapital, 0),
    totalDisbursed: store.projects.reduce(
      (s, p) =>
        s + p.vault.disbursedInitialFinancing + p.vault.disbursedMilestoneCapital,
      0,
    ),
    totalRefunded: store.projects.reduce((s, p) => s + p.vault.refundedCapital, 0),
    activeProjectsCount: store.projects.length,
    investorsCount: store.users.filter((u) => u.roles.includes("investor")).length,
  };

  return (
    <div className="min-h-screen flex flex-col">
      <MarketingNavbar />
      <main className="flex-1">
        <LandingContent projects={store.projects} stats={stats} />
      </main>
      <MarketingFooter />
    </div>
  );
}
