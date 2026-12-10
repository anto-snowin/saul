import React from "react";
import Link from "next/link";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnimatedVaultFlow } from "@/components/vault/animated-vault-flow";
import { ArrowRight, CheckCircle2, Lock, Scale, ShieldAlert } from "lucide-react";

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <MarketingNavbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <div className="max-w-3xl space-y-3">
          <Badge variant="lime">Protocol Specification</Badge>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">
            How SAUL Balances Founder Runway With Investor Protection
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            Traditional seed investing writes an unconditional check and hopes for
            honest governance. SAUL splits every ₹10,00,000 target into a
            budget-controlled ₹2,00,000 conditional initial loan and an ₹8,00,000
            milestone-locked vault.
          </p>
        </div>

        <AnimatedVaultFlow />

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="bg-[#0c1320]">
            <CardHeader>
              <Lock className="h-6 w-6 text-emerald-400" />
              <CardTitle className="mt-2">1. Segregated Vault Math</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-400 space-y-2">
              <p>
                Commitments never inflate deposited capital. Deposited sINR is
                strictly partitioned into Available Initial Financing, Reserved
                Milestone Capital, Disbursed Initial Financing, Disbursed
                Milestone Capital, and Refunded Capital.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#0c1320]">
            <CardHeader>
              <Scale className="h-6 w-6 text-lime-300" />
              <CardTitle className="mt-2">2. Hybrid Settlement Engine</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-400 space-y-2">
              <p>
                Before financing activates, founder and investors lock in one of
                three conditional loan settlements: Debt Forgiveness, Simulated
                Equity Conversion, or Revenue Sharing with a predefined cap.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#0c1320]">
            <CardHeader>
              <ShieldAlert className="h-6 w-6 text-rose-400" />
              <CardTitle className="mt-2">3. Genuine Failure vs. Misuse</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-400 space-y-2">
              <p>
                Honest business failure forgives the conditional obligation and
                returns unused vault reserves. Confirmed misuse freezes
                disbursements and initiates contractual recovery.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/login">
            <Button size="lg">
              <CheckCircle2 className="h-4 w-4" />
              Try Interactive Role Demos
            </Button>
          </Link>
          <Link href="/startups">
            <Button size="lg" variant="outline">
              Browse Active Vaults
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
