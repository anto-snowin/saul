"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAccount, useSignMessage } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import {
  ArrowRight,
  Building2,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AnimePortalStage } from "@/components/vault/anime-spatial-stage";
import { PageElementTransition } from "@/components/providers/page-transition-layer";
import type { UserRole } from "@/types/saul";

interface DemoAccountSummary {
  id: string;
  fullName: string;
  email: string;
  organization: string;
  roles: UserRole[];
  walletAddress: string;
}

const ROLE_DESTINATIONS: Record<UserRole, string> = {
  investor: "/investor/dashboard",
  founder: "/startup/dashboard",
  evaluator: "/evaluator/dashboard",
  admin: "/admin/dashboard",
};

export default function LoginPage() {
  const router = useRouter();
  const { signInAsDemo, refreshSession } = useAuth();
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();

  const [demoAccounts, setDemoAccounts] = useState<DemoAccountSummary[]>([]);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/state")
      .then((r) => r.json())
      .then((d: { demoDirectory?: DemoAccountSummary[] }) => {
        setDemoAccounts(d.demoDirectory ?? []);
      })
      .catch(() => {});
  }, []);

  const handleDemoSignIn = async (acct: DemoAccountSummary) => {
    setSubmitting(true);
    const role = acct.roles[0] ?? "investor";
    const ok = await signInAsDemo(acct.id, role);
    setSubmitting(false);
    if (ok) {
      toast({
        title: `Signed in as ${acct.fullName}`,
        description: `Active Role: ${role.toUpperCase()}`,
        variant: "success",
      });
      router.push(ROLE_DESTINATIONS[role]);
    } else {
      toast({ title: "Sign-in failed", variant: "error" });
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "email", email }),
    });
    const data = (await res.json()) as {
      error?: string;
      activeRole?: UserRole;
      user?: { fullName: string };
    };
    setSubmitting(false);
    if (!res.ok) {
      toast({
        title: "Account not found",
        description: data.error ?? "Check email or register a new profile.",
        variant: "error",
      });
      return;
    }
    await refreshSession();
    const role = data.activeRole ?? "investor";
    toast({
      title: `Welcome back, ${data.user?.fullName}`,
      variant: "success",
    });
    router.push(ROLE_DESTINATIONS[role]);
  };

  const handleWalletSignIn = async () => {
    if (!address) return;
    setSubmitting(true);
    try {
      const nonceRes = await fetch("/api/auth/nonce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress: address }),
      });
      const nonceData = (await nonceRes.json()) as { message: string; error?: string };
      if (!nonceRes.ok) throw new Error(nonceData.error || "Failed to generate nonce");

      const signature = await signMessageAsync({ message: nonceData.message });
      const verifyRes = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletAddress: address,
          message: nonceData.message,
          signature,
        }),
      });
      const verifyData = (await verifyRes.json()) as {
        error?: string;
        activeRole?: UserRole;
      };
      if (!verifyRes.ok) throw new Error(verifyData.error || "Verification failed");

      await refreshSession();
      toast({
        title: "Wallet signature verified",
        description: "Authenticated via EIP-191 nonce challenge.",
        variant: "success",
      });
      router.push(ROLE_DESTINATIONS[verifyData.activeRole ?? "investor"]);
    } catch (err) {
      toast({
        title: "Wallet sign-in failed",
        description: err instanceof Error ? err.message : "Rejected signature",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const featuredDemoIds = new Set([
    "inv-01",
    "inv-07",
    "fnd-01",
    "fnd-02",
    "fnd-04",
    "evl-01",
    "evl-02",
    "adm-01",
  ]);
  const quickProfiles = demoAccounts.filter((d) => featuredDemoIds.has(d.id));

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent">
      <MarketingNavbar />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <PageElementTransition className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="emerald">Nonce-Verified &amp; Role-Scoped Access</Badge>
            <h1 className="mt-2 text-3xl font-bold text-[#F5F7FA]">
              Sign In to SAUL Protocol
            </h1>
            <p className="mt-1 text-sm text-[#B8C2CC]/80">
              Authenticate via Web3 wallet signature, registered email, or instant simulated role personas.
            </p>
          </div>
          <Link href="/register">
            <Button variant="outline">Create New Account</Button>
          </Link>
        </div>

        <AnimePortalStage role="public" />

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Wallet + Email Column */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="bg-[#17243A]/85 border-[#64748B]/30">
              <CardHeader>
                <div className="flex items-center gap-2 text-[#F5F7FA]">
                  <Wallet className="h-5 w-5 text-[#B8C2CC]" />
                  <CardTitle>Web3 Wallet Authentication</CardTitle>
                </div>
                <CardDescription>
                  Cryptographic nonce challenge signed via wagmi/viem (zero gas required).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ConnectButton />
                {isConnected && address ? (
                  <Button
                    type="button"
                    disabled={submitting}
                    onClick={handleWalletSignIn}
                    className="w-full"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Sign Nonce &amp; Verify Wallet
                  </Button>
                ) : (
                  <p className="text-xs text-[#64748B]">
                    Connect MetaMask, Coinbase Wallet, or any injected EVM wallet to sign a login nonce.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="bg-[#17243A]/85 border-[#64748B]/30">
              <CardHeader>
                <div className="flex items-center gap-2 text-[#F5F7FA]">
                  <KeyRound className="h-5 w-5 text-[#B8C2CC]" />
                  <CardTitle>Email Account Login</CardTitle>
                </div>
                <CardDescription>
                  Sign in with a registered or demo SAUL email address.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleEmailLogin} className="space-y-3">
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. arjun.mehta@saul.demo"
                  />
                  <Button type="submit" disabled={submitting} className="w-full">
                    Continue with Email
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Instant Role Demo Profiles */}
          <div className="lg:col-span-7">
            <Card className="bg-[#17243A]/85 border-[#B8C2CC]/25">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#F5F7FA]">
                    <UserCheck className="h-5 w-5 text-[#B8C2CC]" />
                    <CardTitle>Simulated Role Personas (End-to-End Demo)</CardTitle>
                  </div>
                  <Badge variant="amber">Simulated Accounts</Badge>
                </div>
                <CardDescription>
                  One-click authenticated HTTP-only cookie login to inspect and operate any RBAC role.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {quickProfiles.map((acct) => {
                  const role = acct.roles[0] ?? "investor";
                  return (
                    <button
                      key={acct.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDemoSignIn(acct)}
                      className="flex flex-col justify-between rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 text-left hover:border-[#B8C2CC]/60 hover:bg-[#17243A] transition-all cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#F5F7FA]">
                            {acct.fullName}
                          </p>
                          <p className="text-xs text-[#B8C2CC]/75 mt-0.5 flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            {acct.organization}
                          </p>
                        </div>
                        <Badge
                          variant={
                            role === "investor"
                              ? "emerald"
                              : role === "founder"
                                ? "sky"
                                : role === "evaluator"
                                  ? "lime"
                                  : "rose"
                          }
                        >
                          {role}
                        </Badge>
                      </div>
                      <p className="mt-3 font-mono text-[11px] text-slate-500">
                        {acct.email}
                      </p>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
        </PageElementTransition>
      </main>
      <MarketingFooter />
    </div>
  );
}
