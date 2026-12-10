import React from "react";
import Link from "next/link";
import { readStore } from "@/services/persistence/saul-store";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { StartupsBrowser } from "@/components/investor/startups-browser";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function PublicStartupsPage() {
  const store = await readStore();

  return (
    <div className="min-h-screen flex flex-col">
      <MarketingNavbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <Badge variant="emerald">Verified Protocol Vaults</Badge>
            <h1 className="mt-2 text-3xl font-bold text-white">
              Explore Startups on SAUL
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Every startup operates its own segregated vault, conditional initial
              loan limits, and evaluator-gated milestones. All data shown is simulated demo cohort data.
            </p>
          </div>
          <Link href="/investor/dashboard">
            <Button>Open Investor Workspace</Button>
          </Link>
        </div>

        <StartupsBrowser projects={store.projects} basePath="/investor/startups" />
      </main>
      <MarketingFooter />
    </div>
  );
}
