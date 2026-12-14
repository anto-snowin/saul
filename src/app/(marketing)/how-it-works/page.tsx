import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { PageElementTransition } from "@/components/providers/page-transition-layer";
import { HowItWorks3DShowcase } from "@/components/vault/how-it-works-3d";

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-transparent">
      <MarketingNavbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <PageElementTransition className="space-y-16">
        <div className="max-w-3xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#B8C2CC]">
            Protocol Specification • 3D Architecture
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#F5F7FA]">
            How SAUL Balances Founder Runway With Investor Protection
          </h1>
          <p className="text-[#B8C2CC]/85 text-base leading-relaxed">
            Traditional seed investing writes an unconditional check and hopes for
            honest governance. SAUL splits every ₹10,00,000 target into a
            budget-controlled ₹2,00,000 conditional initial loan and an ₹8,00,000
            milestone-locked vault.
          </p>
        </div>

        <HowItWorks3DShowcase />

        <div className="grid gap-10 md:grid-cols-3 border-t border-[#64748B]/30 pt-12">
          <ScrollReveal delay={0}>
            <span className="font-mono text-xs text-[#B8C2CC]">01</span>
            <h2 className="mt-2 text-lg font-semibold text-[#F5F7FA]">
              Segregated Vault Math
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#B8C2CC]/80">
              Commitments never inflate deposited capital. Deposited sINR is
              strictly partitioned into Available Initial Financing, Reserved
              Milestone Capital, Disbursed Initial Financing, Disbursed
              Milestone Capital, and Refunded Capital.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.08}>
            <span className="font-mono text-xs text-[#F5F7FA]">02</span>
            <h2 className="mt-2 text-lg font-semibold text-[#F5F7FA]">
              Hybrid Settlement Engine
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#B8C2CC]/80">
              Before financing activates, founder and investors lock in one of
              three conditional loan settlements: Debt Forgiveness, Simulated
              Equity Conversion, or Revenue Sharing with a predefined cap.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.16}>
            <span className="font-mono text-xs text-[#64748B]">03</span>
            <h2 className="mt-2 text-lg font-semibold text-[#F5F7FA]">
              Genuine Failure vs. Misuse
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#B8C2CC]/80">
              Honest business failure forgives the conditional obligation and
              returns unused vault reserves. Confirmed misuse freezes
              disbursements and initiates contractual recovery.
            </p>
          </ScrollReveal>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-[#64748B]/30 pt-10">
          <Link href="/login">
            <Button size="lg" className="rounded-full px-7">
              <CheckCircle2 className="h-4 w-4" />
              Try Interactive Role Demos
            </Button>
          </Link>
          <Link href="/startups">
            <Button size="lg" variant="outline" className="rounded-full px-7 border-[#64748B]/50">
              Browse Active Vaults
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        </PageElementTransition>
      </main>
      <MarketingFooter />
    </div>
  );
}
