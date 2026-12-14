"use client";

import React from "react";
import Link from "next/link";
import { Lock, ShieldAlert } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ContractStatusCard } from "@/components/wallet/contract-status-card";
import { ProjectVault3D } from "@/components/vault/project-vault-3d";
import { formatINR, shortenAddress } from "@/lib/utils";

export default function InvestorVaultsPage() {
  const { projects, notifications, markAllNotificationsRead } = useSaulState();

  return (
    <PortalShell
      requiredRole="investor"
      title="Segregated Project Investment Vaults"
      subtitle="Zero pooled commingling: every startup maintains an independently conserved escrow ledger."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="space-y-6">
        <ContractStatusCard />
        <div className="grid gap-6 lg:grid-cols-2">
        {projects.map((p) => {
          const v = p.vault;
          const partitionedSum =
            v.availableVaultBalance +
            v.reservedMilestoneCapital +
            v.disbursedInitialFinancing +
            v.disbursedMilestoneCapital +
            v.refundedCapital;

          return (
            <Card
              key={p.id}
              className={`bg-[#17243A]/75 ${
                v.isPaused ? "border-rose-500/40" : "border-[#64748B]/30"
              }`}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>{p.startupName} Vault</CardTitle>
                    <CardDescription className="font-mono text-[11px]">
                      Contract: {shortenAddress(v.contractAddress)} • {v.tokenSymbol}
                    </CardDescription>
                  </div>
                  {v.isPaused ? (
                    <Badge variant="rose">
                      <ShieldAlert className="h-3 w-3" />
                      Paused
                    </Badge>
                  ) : (
                    <Badge variant="emerald">
                      <Lock className="h-3 w-3" />
                      Active Escrow
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <ProjectVault3D project={p} />
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#64748B]/20 bg-[#0B1426] p-3">
                  <div>
                    <p className="text-[#64748B]">Deposited Capital</p>
                    <p className="font-mono font-bold text-[#F5F7FA]">
                      {formatINR(v.depositedCapital)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Unfunded Commitments</p>
                    <p className="font-mono font-semibold text-amber-300">
                      {formatINR(v.committedCapital)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Available Initial Balance</p>
                    <p className="font-mono font-semibold text-[#F5F7FA]">
                      {formatINR(v.availableVaultBalance)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Reserved Milestone Pool</p>
                    <p className="font-mono font-semibold text-[#B8C2CC]">
                      {formatINR(v.reservedMilestoneCapital)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Disbursed (Loan + MS)</p>
                    <p className="font-mono text-[#B8C2CC]">
                      {formatINR(
                        v.disbursedInitialFinancing + v.disbursedMilestoneCapital,
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Refunded to Investors</p>
                    <p className="font-mono text-[#F5F7FA]">
                      {formatINR(v.refundedCapital)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#64748B]/25 pt-2.5">
                  <span className="font-mono text-[11px] text-[#B8C2CC]">
                    Invariant Check: {formatINR(partitionedSum)} =={" "}
                    {formatINR(v.depositedCapital)}
                  </span>
                  <Link href={`/investor/startups/${p.slug}`}>
                    <Button size="sm" variant="outline">
                      Open Vault
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
        </div>
      </div>
    </PortalShell>
  );
}
