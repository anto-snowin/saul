"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import type { ProjectStatus, SettlementOption, StartupProject } from "@/types/saul";
import { formatINR } from "@/lib/utils";
import { Input, Select } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProjectStatusBadge } from "@/components/ui/verification-badge";

export function StartupsBrowser({
  projects,
  basePath = "/investor/startups",
}: {
  projects: StartupProject[];
  basePath?: string;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [settlementFilter, setSettlementFilter] = useState<SettlementOption | "all">("all");
  const [sortBy, setSortBy] = useState<"funded" | "target" | "newest">("funded");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (statusFilter !== "all" && p.status !== statusFilter) return false;
        if (settlementFilter !== "all" && p.settlementOption !== settlementFilter) {
          return false;
        }
        if (!q) return true;
        return (
          p.startupName.toLowerCase().includes(q) ||
          p.industry.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.founderName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "funded") {
          return b.vault.depositedCapital - a.vault.depositedCapital;
        }
        if (sortBy === "target") {
          return b.fundingTarget - a.fundingTarget;
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [projects, query, statusFilter, settlementFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-2xl border border-slate-800 bg-[#0b111d] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search startup, industry, founder..."
            className="pl-9"
            aria-label="Search startups"
          />
        </div>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | "all")}
          aria-label="Filter by status"
        >
          <option value="all">All Project Statuses</option>
          <option value="funding">Funding Open</option>
          <option value="active">Active Execution</option>
          <option value="awaiting_verification">Awaiting Verification</option>
          <option value="under_investigation">Under Investigation</option>
          <option value="completed">Completed &amp; Settled</option>
          <option value="genuine_failure">Genuine Failure</option>
        </Select>

        <Select
          value={settlementFilter}
          onChange={(e) =>
            setSettlementFilter(e.target.value as SettlementOption | "all")
          }
          aria-label="Filter by settlement option"
        >
          <option value="all">All Settlement Options</option>
          <option value="debt_forgiveness">Debt Forgiveness</option>
          <option value="equity_conversion">Simulated Equity Conversion</option>
          <option value="revenue_sharing">Revenue Sharing</option>
        </Select>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0" />
          <Select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "funded" | "target" | "newest")
            }
            aria-label="Sort startups"
          >
            <option value="funded">Sort: Highest Deposited</option>
            <option value="target">Sort: Highest Target</option>
            <option value="newest">Sort: Newest Listed</option>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0b111d] p-12 text-center">
          <p className="text-sm font-semibold text-slate-200">
            No matching startup vaults found
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Adjust your search query or filter criteria to inspect available startup proposals.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setQuery("");
              setStatusFilter("all");
              setSettlementFilter("all");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const pct =
              project.fundingTarget > 0
                ? Math.round(
                    (project.vault.depositedCapital / project.fundingTarget) * 100,
                  )
                : 0;
            return (
              <Card
                key={project.id}
                className="flex flex-col justify-between bg-[#0c1320] hover:border-emerald-500/40 transition-colors"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 font-mono text-sm font-bold text-emerald-300">
                        {project.logoText}
                      </div>
                      <div>
                        <CardTitle>{project.startupName}</CardTitle>
                        <p className="text-xs text-slate-400">{project.industry}</p>
                      </div>
                    </div>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="text-xs leading-relaxed text-slate-300">
                    {project.tagline}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="slate">Founder: {project.founderName}</Badge>
                    {project.vault.isPaused ? (
                      <Badge variant="rose">Vault Paused</Badge>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">
                        Deposited ({pct}%)
                      </span>
                      <span className="font-mono font-semibold text-white">
                        {formatINR(project.vault.depositedCapital)} /{" "}
                        {formatINR(project.fundingTarget)}
                      </span>
                    </div>
                    <Progress
                      value={project.vault.depositedCapital}
                      max={project.fundingTarget}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-900/80 p-2.5 text-[11px]">
                    <div>
                      <p className="text-slate-400">Available</p>
                      <p className="font-mono font-semibold text-emerald-300">
                        {formatINR(project.vault.availableVaultBalance, {
                          compact: true,
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Reserved</p>
                      <p className="font-mono font-semibold text-sky-300">
                        {formatINR(project.vault.reservedMilestoneCapital, {
                          compact: true,
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Loan Out</p>
                      <p className="font-mono font-semibold text-lime-300">
                        {formatINR(project.loan.outstandingPrincipal, {
                          compact: true,
                        })}
                      </p>
                    </div>
                  </div>

                  <Link href={`${basePath}/${project.slug}`} className="block">
                    <Button size="sm" variant="default" className="w-full">
                      Open Vault &amp; Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
