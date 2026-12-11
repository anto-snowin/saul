"use client";

import React, { useState } from "react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";

export default function InvestorSettingsPage() {
  const { user, refreshSession } = useAuth();
  const { notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();
  const [minting, setMinting] = useState(false);

  const handleMint = async () => {
    setMinting(true);
    const res = await fetch("/api/faucet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: 500000 }),
    });
    setMinting(false);
    if (res.ok) {
      await refreshSession();
      await reload();
      toast({
        title: "Simulated sINR Minted",
        description: "Credited ₹5,00,000 sINR to your test balance.",
        variant: "success",
      });
    }
  };

  return (
    <PortalShell
      requiredRole="investor"
      title="Investor Account & Wallet Settings"
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-[#0c1320]">
          <CardHeader>
            <CardTitle>Profile Identity</CardTitle>
            <CardDescription>Server-verified investor credentials</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Name</span>
              <span className="font-semibold text-white">{user?.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Email</span>
              <span className="text-slate-200">{user?.email}</span>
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
              <span className="text-slate-400">KYC Status</span>
              <Badge variant="emerald">Verified</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0c1320]">
          <CardHeader>
            <CardTitle>Simulated Stablecoin Faucet (sINR)</CardTitle>
            <CardDescription>
              Mint mock sINR test tokens for Base Sepolia vault demonstrations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-[#080d16] p-4">
              <p className="text-xs text-slate-400">Current Liquid sINR Balance</p>
              <p className="mt-1 font-mono text-2xl font-bold text-lime-300">
                {formatINR(user?.mockStablecoinBalance ?? 0)} sINR
              </p>
            </div>
            <Button onClick={handleMint} disabled={minting}>
              {minting ? "Minting..." : "Mint ₹5,00,000 Mock sINR"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
