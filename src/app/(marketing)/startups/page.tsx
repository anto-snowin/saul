import React from "react";
import Link from "next/link";
import { readStore } from "@/services/persistence/saul-store";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { StartupsBrowser } from "@/components/investor/startups-browser";
import { AnimePortalStage } from "@/components/vault/anime-spatial-stage";
import { PageElementTransition } from "@/components/providers/page-transition-layer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function PublicStartupsPage() {
  const store = await readStore();

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent">
      <MarketingNavbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <PageElementTransition className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#64748B]/30 pb-6">
            <div>
              <Badge variant="emerald">Verified Protocol Vaults</Badge>
              <h1 className="mt-2 text-3xl font-bold text-[#F5F7FA]">
                Explore Startups on SAUL
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#B8C2CC]/80">
                Every startup operates its own segregated vault, conditional initial
                loan limits, and evaluator-gated milestones. All data shown is simulated demo cohort data.
              </p>
            </div>
            <Link href="/investor/dashboard">
              <Button>Open Investor Workspace</Button>
            </Link>
          </div>

          <AnimePortalStage role="public" />
          <StartupsBrowser projects={store.projects} basePath="/investor/startups" />
        </PageElementTransition>
      </main>
      <MarketingFooter />
    </div>
  );
}
