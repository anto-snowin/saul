"use client";

import React from "react";
import Link from "next/link";
import { PortalShell } from "@/components/layout/portal-shell";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";

export default function InvestorMilestonesPage() {
  const { projects, notifications, markAllNotificationsRead } = useSaulState();

  return (
    <PortalShell
      requiredRole="investor"
      title="Milestone Monitoring Across Vaults"
      subtitle="Track deliverables, evaluator verification outcomes, and capital release schedules."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        {projects.map((p) => (
          <Card key={p.id} className="bg-[#17243A]/75">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{p.startupName}</CardTitle>
                  <CardDescription>
                    Reserved Milestone Pool:{" "}
                    {formatINR(p.vault.reservedMilestoneCapital)} • Released:{" "}
                    {formatINR(p.vault.disbursedMilestoneCapital)}
                  </CardDescription>
                </div>
                <Link href="/investor/governance">
                  <Button size="sm" variant="outline">
                    Governance Votes
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3">
              {p.milestones.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[#F5F7FA]">
                      M{m.sequenceNumber} • {formatINR(m.budgetAllocation)}
                    </span>
                    <Badge
                      variant={
                        m.status === "approved_released"
                          ? "lime"
                          : m.status === "voting_open"
                            ? "emerald"
                            : m.status === "disputed"
                              ? "rose"
                              : "slate"
                      }
                    >
                      {m.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <p className="font-semibold text-[#F5F7FA]">{m.name}</p>
                  <p className="text-[#B8C2CC]/75">{m.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </PortalShell>
  );
}
