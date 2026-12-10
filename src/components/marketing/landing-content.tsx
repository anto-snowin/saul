"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Gavel,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Wallet,
} from "lucide-react";
import type { StartupProject } from "@/types/saul";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ProjectStatusBadge } from "@/components/ui/verification-badge";
import { AnimatedVaultFlow } from "@/components/vault/animated-vault-flow";

const PROTECTION_MECHANISMS = [
  {
    icon: Lock,
    title: "Segregated Project Vaults",
    desc: "Every startup has its own isolated InvestmentVault accounting ledger. Funds committed to Startup A can never subsidize Startup B.",
  },
  {
    icon: Layers,
    title: "Category-Capped Disbursements",
    desc: "Initial financing (e.g. ₹2,00,000) is enforced per line item—Developer, Infra, Testing, Ops—blocking overruns automatically.",
  },
  {
    icon: UserCheck,
    title: "Approved Recipient Whitelist",
    desc: "Payments execute only to verified vendor/contractor addresses with duplicate-invoice idempotency protection.",
  },
  {
    icon: FileCheck2,
    title: "Independent Evaluator Gate",
    desc: "Off-chain invoices, clinical pilots, and hardware tests are reviewed by independent evaluators before investor release votes open.",
  },
  {
    icon: Gavel,
    title: "Investor Quorum Voting",
    desc: "Milestone tranches (₹2L / ₹3L / ₹3L) remain locked in reserve until investors vote above quorum and approval thresholds.",
  },
  {
    icon: ShieldAlert,
    title: "Failure vs. Misuse Separation",
    desc: "Genuine business failure triggers debt forgiveness and pro-rata refunds; verified misuse pauses disbursements and initiates recovery.",
  },
];

const BUDGET_BREAKDOWN = [
  { label: "Developer Payments", amount: 80000, pct: 40, color: "bg-emerald-400" },
  { label: "Infrastructure", amount: 50000, pct: 25, color: "bg-lime-400" },
  { label: "Testing & QA", amount: 40000, pct: 20, color: "bg-sky-400" },
  { label: "Operational Allowance", amount: 30000, pct: 15, color: "bg-teal-300" },
];

const FAQS = [
  {
    q: "Why does SAUL record the initial ₹2,00,000 as a conditional loan instead of a grant?",
    a: "Startups need early capital to produce real proof, yet unconditional cash creates moral hazard. Treating initial capital as a conditional obligation gives founders runway to build while keeping budget limits, recipient whitelists, and accountability in force until final success conditions or genuine failure are verified.",
  },
  {
    q: "Does an on-chain transaction prove a real-world milestone or invoice was genuinely delivered?",
    a: "No. SAUL explicitly separates On-Chain Verified ledger events from Evaluator-Verified off-chain evidence and Unverified Founder Submissions. Independent human evaluators audit invoices, repository artifacts, and field reports before investor voting begins.",
  },
  {
    q: "What happens if a startup genuinely fails despite honest execution?",
    a: "Genuine failure is never treated as misconduct automatically. After the founder files a transparent failure report and an independent evaluator confirms clean spending, the outstanding conditional financing is forgiven and 100% of unused locked milestone capital is refunded pro-rata to investors.",
  },
  {
    q: "Can a platform administrator unilaterally withdraw investor vault funds?",
    a: "Never. Neither InvestmentVault.sol nor the server backend permits arbitrary admin withdrawals. Administrators can only trigger multisignature emergency pauses or protocol parameter updates.",
  },
  {
    q: "Are real money or legally enforceable securities active in this prototype?",
    a: "No. This prototype operates on Base Sepolia using simulated mock stablecoins (sINR) and simulated equity/revenue-sharing legal records clearly labeled across all interfaces.",
  },
];

export function LandingContent({
  projects,
  stats,
}: {
  projects: StartupProject[];
  stats: {
    totalDeposited: number;
    totalReserved: number;
    totalDisbursed: number;
    totalRefunded: number;
    activeProjectsCount: number;
    investorsCount: number;
  };
}) {
  const [selectedMilestoneIdx, setSelectedMilestoneIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const milestoneDemo = [
    {
      step: "Milestone 1",
      amount: 200000,
      title: "Core Architecture & Prototype Validation",
      gate: "Evidence Uploaded -> Evaluator Verified -> 60% Investor Quorum",
      desc: "Locked in vault reserve until technical benchmarks and expenditure receipts pass independent review.",
    },
    {
      step: "Milestone 2",
      amount: 300000,
      title: "Live Customer Pilot & Telemetry Audit",
      gate: "Pilot Sign-offs -> Evaluator Audit -> Investor Vote Release",
      desc: "Unlocks ₹3,00,000 scaling capital only after real-world pilot KPIs are verified off-chain.",
    },
    {
      step: "Milestone 3",
      amount: 300000,
      title: "Commercial Rollout & Hybrid Settlement",
      gate: "Final Deliverables -> Settlement Execution (Forgive / Equity / Rev-Share)",
      desc: "Releases final milestone tranche and settles the ₹2,00,000 conditional initial financing obligation.",
    },
  ];

  return (
    <div className="saul-grid-bg">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="emerald">
                  <Sparkles className="h-3.5 w-3.5" />
                  Fund Startups. Enforce Accountability.
                </Badge>
                <Badge variant="amber">Simulated Base Sepolia Prototype</Badge>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08]">
                Capital That Moves{" "}
                <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-lime-300 bg-clip-text text-transparent">
                  With Accountability.
                </span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-300">
                Finance ambitious startups with programmable capital, controlled
                spending and verified progress. Segregated project vaults ensure
                investor money is never released without predefined accountability.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link href="/startups">
                  <Button size="lg">
                    Explore Startups
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/startup/dashboard">
                  <Button size="lg" variant="outline">
                    Launch Your Startup
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="ghost">
                    Role Demo Access
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-6">
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-white">
                    {formatINR(stats.totalDeposited, { compact: true })}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Vault Capital Deposited
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-400">
                    {formatINR(stats.totalReserved, { compact: true })}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Milestone Locked Reserve
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-lime-300">
                    {stats.activeProjectsCount} Vaults
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {stats.investorsCount} Verified Investors
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <AnimatedVaultFlow />
            </motion.div>
          </div>
        </div>
      </section>

      {/* HOW SAUL WORKS */}
      <section className="border-t border-slate-800/80 bg-[#080c14]/90 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              Protocol Lifecycle
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
              How SAUL Protects Both Investors &amp; Honest Founders
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              Every rupee deposited stays accounted for across mutually exclusive buckets—never
              treated as an unrestricted founder slush fund.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Dedicated Vault Deposit",
                body: "Investors select a specific startup and deposit mock sINR into its isolated project vault. Commitments are tracked separately from settled funds.",
              },
              {
                step: "02",
                title: "Conditional Initial Loan",
                body: "Up to ₹2,00,000 unlocks as a conditional financing obligation governed by category limits and whitelisted vendors.",
              },
              {
                step: "03",
                title: "Verified Milestone Releases",
                body: "Remaining ₹8,00,000 stays locked until deliverables are uploaded, audited by an independent evaluator, and approved by investor vote.",
              },
              {
                step: "04",
                title: "Hybrid Settlement or Recovery",
                body: "Success settles via debt forgiveness, simulated equity, or revenue sharing. Genuine failure refunds unused funds; misuse freezes the vault.",
              },
            ].map((item) => (
              <Card key={item.step} className="border-slate-800/80 bg-[#0c121e]">
                <CardHeader>
                  <span className="font-mono text-xs font-bold text-lime-300">
                    STEP {item.step}
                  </span>
                  <CardTitle className="mt-1 text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {item.body}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CONDITIONAL FINANCING & MILESTONE VISUALIZATION */}
      <section className="border-t border-slate-800/80 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Conditional Financing Card */}
            <Card className="border-emerald-500/25 bg-[#0c1320] p-6">
              <Badge variant="emerald">Conditional Initial Financing</Badge>
              <h3 className="mt-3 text-xl font-bold text-white">
                Budget-Enforced ₹2,00,000 Runway Controls
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Before any disbursement leaves the vault, category allocations,
                approved recipients, and invoice idempotency keys are verified.
                Unapproved transfers or over-budget draws are blocked automatically.
              </p>

              <div className="mt-6 space-y-4">
                {BUDGET_BREAKDOWN.map((cat) => (
                  <div key={cat.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{cat.label}</span>
                      <span className="font-mono text-slate-300">
                        {formatINR(cat.amount)} ({cat.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${cat.color}`}
                        style={{ width: `${cat.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Milestone Funding Interactive Stepper */}
            <Card className="border-sky-500/25 bg-[#0c1320] p-6">
              <Badge variant="sky">Milestone Escrow Pool</Badge>
              <h3 className="mt-3 text-xl font-bold text-white">
                ₹8,00,000 Gated Milestone Tranches
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Inspect each milestone stage. A rejected milestone triggers a
                revision grace period and dispute workflow—not abrupt project
                destruction.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {milestoneDemo.map((ms, idx) => (
                  <button
                    key={ms.step}
                    type="button"
                    onClick={() => setSelectedMilestoneIdx(idx)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      selectedMilestoneIdx === idx
                        ? "border-lime-400 bg-lime-400/15 text-lime-300"
                        : "border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {ms.step} • {formatINR(ms.amount)}
                  </button>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-slate-800 bg-[#080c15] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">
                    {milestoneDemo[selectedMilestoneIdx]?.title}
                  </p>
                  <span className="font-mono text-sm font-bold text-emerald-400">
                    {formatINR(milestoneDemo[selectedMilestoneIdx]?.amount ?? 0)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-lime-300 font-mono">
                  {milestoneDemo[selectedMilestoneIdx]?.gate}
                </p>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  {milestoneDemo[selectedMilestoneIdx]?.desc}
                </p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* FINANCIAL PROTECTION MECHANISMS */}
      <section className="border-t border-slate-800/80 bg-[#080c14]/90 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="font-mono text-xs uppercase tracking-widest text-lime-300">
              Investor Protection Architecture
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
              Six Structural Safeguards Built Into Every Vault
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PROTECTION_MECHANISMS.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.title}
                  className="border-slate-800/80 bg-[#0c121e] hover:border-emerald-500/40 transition-colors"
                >
                  <CardHeader>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="mt-3">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED STARTUPS */}
      <section className="border-t border-slate-800/80 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                Simulated Protocol Cohort
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
                Featured Verified Startup Vaults
              </h2>
            </div>
            <Link href="/startups">
              <Button variant="outline" size="sm">
                View All Startups
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Card
                key={project.id}
                className="flex flex-col justify-between border-slate-800/90 bg-[#0c1320] hover:border-emerald-500/40 transition-colors"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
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

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Vault Funded</span>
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

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-900/80 p-3 text-xs">
                    <div>
                      <p className="text-slate-400">Reserved Pool</p>
                      <p className="font-mono font-semibold text-sky-300">
                        {formatINR(project.vault.reservedMilestoneCapital)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Settlement</p>
                      <p className="font-medium capitalize text-lime-300">
                        {project.settlementOption.replace("_", " ")}
                      </p>
                    </div>
                  </div>

                  <Link href={`/investor/startups/${project.slug}`} className="block">
                    <Button variant="secondary" size="sm" className="w-full">
                      Inspect Vault &amp; Proposal
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORM STATISTICS + SECURITY & TRANSPARENCY */}
      <section className="border-t border-slate-800/80 bg-[#080c14]/90 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Total Vault Deposits",
                value: formatINR(stats.totalDeposited),
                icon: Wallet,
              },
              {
                label: "Locked Milestone Reserves",
                value: formatINR(stats.totalReserved),
                icon: Lock,
              },
              {
                label: "Verified Capital Disbursed",
                value: formatINR(stats.totalDisbursed),
                icon: TrendingUp,
              },
              {
                label: "Failure Refunds Protected",
                value: formatINR(stats.totalRefunded),
                icon: ShieldCheck,
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.label} className="p-5 bg-[#0c121e]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">{stat.label}</span>
                    <Icon className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-white">
                    {stat.value}
                  </p>
                </Card>
              );
            })}
          </div>

          <div className="rounded-3xl border border-slate-800 bg-[#0c1320] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <Badge variant="emerald">Security &amp; Epistemic Clarity</Badge>
                <h3 className="mt-2 text-xl font-bold text-white">
                  Clear Separation Between On-Chain Proofs &amp; Off-Chain Reality
                </h3>
              </div>
              <Building2 className="h-8 w-8 text-emerald-400" />
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                <p className="text-sm font-semibold text-emerald-300">
                  1. On-Chain Verified
                </p>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  Token deposits, vault escrow balances, investor votes, and
                  disbursement ceilings verified cryptographically on Base Sepolia.
                </p>
              </div>
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
                <p className="text-sm font-semibold text-sky-300">
                  2. Evaluator Verified
                </p>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  Real-world invoices, clinical trials, hardware telemetry, and
                  founder audit trails signed by independent evaluators.
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                <p className="text-sm font-semibold text-amber-300">
                  3. Unverified Founder Submission
                </p>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  Newly uploaded invoices and milestone deliverables carry an
                  unverified label until human assurance completes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="border-t border-slate-800/80 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              Protocol FAQ
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-slate-800 bg-[#0c1320] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white hover:bg-slate-800/40 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform shrink-0 ${
                        isOpen ? "rotate-180 text-emerald-400" : ""
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-slate-800/80 px-5 py-4 text-sm leading-relaxed text-slate-300">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-12 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-[#0d131f] to-lime-400/10 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-white">
                Ready to inspect the full SAUL protocol?
              </h3>
              <p className="text-sm text-slate-300 mt-1">
                Sign in with instant demo profiles for Investor, Founder, Evaluator, or Admin roles.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/login">
                <Button size="lg">
                  <CheckCircle2 className="h-4 w-4" />
                  Enter Demo Workspace
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
