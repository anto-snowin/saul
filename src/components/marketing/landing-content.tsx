"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Minus, Plus } from "lucide-react";
import type { StartupProject } from "@/types/saul";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Vault3DScene,
  type VaultStageIndex,
} from "@/components/vault/vault-3d-scene";

const PROTOCOL_STEPS = [
  {
    num: "01",
    title: "Segregated Project Vaults",
    body: "Investors fund a specific startup vault in sINR. Unfunded pledges stay separated from settled liquidity—never commingled across startups.",
  },
  {
    num: "02",
    title: "Conditional Initial Runway",
    body: "Up to ₹2,00,000 unlocks as a conditional financing obligation governed by approved category caps and whitelisted vendor wallets.",
  },
  {
    num: "03",
    title: "Evaluator + Quorum Release",
    body: "Remaining ₹8,00,000 milestone capital stays locked until independent evaluators verify deliverables and investors reach voting quorum.",
  },
  {
    num: "04",
    title: "Hybrid Settlement or Protection",
    body: "Verified success settles via debt forgiveness, simulated equity, or revenue sharing. Honest failure refunds locked funds; misuse freezes the vault.",
  },
];

const SAFEGUARDS = [
  {
    title: "Per-Project Accounting Isolation",
    detail:
      "Every startup deploys an isolated escrow ledger enforcing exact conservation across available, reserved, disbursed, and refunded capital.",
  },
  {
    title: "Category-Level Spending Ceilings",
    detail:
      "DisbursementController blocks draws exceeding approved Developer, Infrastructure, Testing, or Operational allowances.",
  },
  {
    title: "Recipient & Invoice Idempotency",
    detail:
      "Transfers route strictly to pre-approved vendor wallets with cryptographic invoice keys preventing duplicate payouts.",
  },
  {
    title: "Independent Human Verification",
    detail:
      "On-chain transfers never prove real-world delivery. Evaluators inspect invoices and pilot telemetry prior to investor release votes.",
  },
  {
    title: "Grace Periods Instead of Abrupt Kills",
    detail:
      "Rejected milestones open a 14-day revision and resubmission window rather than triggering automatic project termination.",
  },
  {
    title: "Failure vs. Misuse Separation",
    detail:
      "Genuine business failure forgives conditional debt and returns unused reserves; deliberate misuse triggers pause and contractual recovery.",
  },
];

const FAQS = [
  {
    q: "Why record the initial ₹2,00,000 as conditional financing instead of an unconditional grant?",
    a: "Founders need upfront capital to prove technical traction, yet lump-sum transfers invite misuse. Recording initial capital as a conditional obligation gives teams operational runway under enforceable spending limits until final milestone conditions or honest failure are verified.",
  },
  {
    q: "Does an on-chain transaction prove off-chain deliverables were completed?",
    a: "No. SAUL explicitly separates On-Chain Verified ledger state from Evaluator-Verified off-chain evidence and Unverified Founder Submissions.",
  },
  {
    q: "How are honest startup failures handled?",
    a: "When a founder files a wind-down report and an evaluator confirms compliant historical spending, the conditional loan is forgiven and remaining locked milestone reserves are refunded pro-rata to depositors.",
  },
  {
    q: "Can platform administrators withdraw investor vault funds?",
    a: "No. Neither the backend services nor InvestmentVault.sol permit arbitrary admin withdrawals. Multisig guardians can only trigger emergency pauses.",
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
  const [vaultStage, setVaultStage] = useState<VaultStageIndex>(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-[#05070c] text-slate-100">
      {/* HERO: Open spatial 3D stage with generous breathing room */}
      <section className="relative overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-7">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-emerald-400">
                SAUL Protocol • Base Sepolia Prototype
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-white leading-[1.06]">
                Capital That Moves{" "}
                <span className="text-emerald-400">With Accountability.</span>
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-slate-400 max-w-lg">
                Finance ambitious startups through segregated investment vaults,
                conditional initial runway, and milestone-gated capital release.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link href="/startups">
                  <Button size="lg" className="rounded-full px-7">
                    Explore Startups
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/startup/dashboard">
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-full px-7 border-white/15 hover:border-emerald-400/50"
                  >
                    Launch Your Startup
                  </Button>
                </Link>
              </div>

              <div className="pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-lime-300 transition-colors"
                >
                  Open Role Demo Workspace (Investor, Founder, Evaluator, Admin)
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Vault3DScene
                activeStage={vaultStage}
                onSelectStage={setVaultStage}
              />
            </div>
          </div>

          {/* Crisp Hairline Telemetry Strip (Zero Card Clutter) */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 border-t border-white/10 pt-8">
            <div>
              <p className="text-xs text-slate-500">Vault Capital Deposited</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white">
                {formatINR(stats.totalDeposited)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Milestone Reserve Locked</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-emerald-400">
                {formatINR(stats.totalReserved)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Verified Capital Released</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-sky-400">
                {formatINR(stats.totalDisbursed)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Failure Refunds Protected</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-lime-300">
                {formatINR(stats.totalRefunded)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Interactive Protocol Architecture (Clean Editorial Split) */}
      <section className="border-t border-white/10 py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-14 lg:grid-cols-12 items-start">
            <div className="lg:col-span-6 space-y-10">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
                  How SAUL Works
                </p>
                <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                  Fund Startups. Enforce Accountability.
                </h2>
              </div>

              <div className="divide-y divide-white/10">
                {PROTOCOL_STEPS.map((step, idx) => {
                  const active = vaultStage === idx;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      onClick={() => setVaultStage(idx as VaultStageIndex)}
                      className="w-full py-6 text-left flex gap-5 group cursor-pointer"
                    >
                      <span
                        className={`font-mono text-xs pt-1 ${
                          active ? "text-emerald-400" : "text-slate-500"
                        }`}
                      >
                        {step.num}
                      </span>
                      <div>
                        <h3
                          className={`text-lg font-medium transition-colors ${
                            active
                              ? "text-white"
                              : "text-slate-300 group-hover:text-white"
                          }`}
                        >
                          {step.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-400">
                          {step.body}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Single Clean Reference Financial Breakdown */}
            <div className="lg:col-span-6 lg:sticky lg:top-24 rounded-2xl border border-white/10 bg-[#090d16] p-7 sm:p-9 space-y-8">
              <div className="flex items-baseline justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    Reference Project Configuration
                  </p>
                  <p className="mt-1 text-xl font-semibold text-white">
                    ₹10,00,000 Segregated Vault
                  </p>
                </div>
                <span className="font-mono text-xs text-emerald-400">
                  1 sINR = ₹1
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-emerald-300">
                    Initial Conditional Financing
                  </span>
                  <span className="font-mono font-semibold text-white">
                    ₹2,00,000
                  </span>
                </div>
                <div className="space-y-3 pl-4 border-l border-emerald-500/30 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span>Developer Payments</span>
                    <span className="font-mono text-slate-200">₹80,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Infrastructure</span>
                    <span className="font-mono text-slate-200">₹50,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Testing &amp; QA</span>
                    <span className="font-mono text-slate-200">₹40,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Operational Allowance</span>
                    <span className="font-mono text-slate-200">₹30,000</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-sky-300">
                    Milestone Escrow Reserve
                  </span>
                  <span className="font-mono font-semibold text-white">
                    ₹8,00,000
                  </span>
                </div>
                <div className="space-y-3 pl-4 border-l border-sky-500/30 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span>Milestone 1 — Prototype &amp; Validation</span>
                    <span className="font-mono text-slate-200">₹2,00,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Milestone 2 — Customer Pilot</span>
                    <span className="font-mono text-slate-200">₹3,00,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Milestone 3 — Commercial Rollout</span>
                    <span className="font-mono text-slate-200">₹3,00,000</span>
                  </div>
                </div>
              </div>

              <p className="border-t border-white/10 pt-4 text-[11px] leading-relaxed text-slate-500">
                Strict invariant: commitments never inflate deposited liquidity,
                and initial financing can never draw from reserved milestone capital.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Architectural Safeguards & Epistemic Verification */}
      <section className="border-t border-white/10 py-20 lg:py-28 bg-[#070a11]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-lime-300">
              Financial Protection &amp; Verification
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Built to Separate Honest Risk From Fund Misuse.
            </h2>
          </div>

          <div className="grid gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {SAFEGUARDS.map((item) => (
              <div key={item.title} className="border-t border-white/10 pt-5">
                <h3 className="text-base font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          {/* 3-Tier Epistemic Separation Strip */}
          <div className="grid gap-6 md:grid-cols-3 border-t border-white/10 pt-10">
            <div>
              <span className="font-mono text-xs text-emerald-400">
                TIER 01 • ON-CHAIN VERIFIED
              </span>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Vault deposits, locked reserves, payout caps, and investor quorum ballots.
              </p>
            </div>
            <div>
              <span className="font-mono text-xs text-sky-400">
                TIER 02 • EVALUATOR VERIFIED
              </span>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Off-chain vendor invoices, clinical/field proofs, and forensic dispute rulings.
              </p>
            </div>
            <div>
              <span className="font-mono text-xs text-amber-400">
                TIER 03 • UNVERIFIED SUBMISSION
              </span>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Founder uploads explicitly flagged until independent human review completes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Active Simulated Cohort Vaults (Spacious Minimal Showcase) */}
      <section className="border-t border-white/10 py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
                Simulated Demo Cohort
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white">
                Explore Live Segregated Vaults
              </h2>
            </div>
            <Link
              href="/startups"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400 hover:text-emerald-300"
            >
              View all {projects.length} vaults
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="divide-y divide-white/10 border-y border-white/10">
            {projects.map((p) => {
              const pct =
                p.fundingTarget > 0
                  ? Math.round(
                      (p.vault.depositedCapital / p.fundingTarget) * 100,
                    )
                  : 0;
              return (
                <div
                  key={p.id}
                  className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:bg-white/[0.02] px-2 transition-colors"
                >
                  <div className="flex items-start gap-4 max-w-xl">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.03] font-mono text-xs font-bold text-emerald-300">
                      {p.logoText}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-base font-semibold text-white">
                          {p.startupName}
                        </h3>
                        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                          {p.industry}
                        </span>
                        <span className="font-mono text-[11px] uppercase text-emerald-400">
                          • {p.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-400">{p.tagline}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-8 lg:gap-12">
                    <div>
                      <p className="text-[11px] text-slate-500">Vault Deposited</p>
                      <p className="font-mono text-sm font-semibold text-white">
                        {formatINR(p.vault.depositedCapital)}{" "}
                        <span className="text-slate-500">({pct}%)</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Locked Reserve</p>
                      <p className="font-mono text-sm font-semibold text-sky-300">
                        {formatINR(p.vault.reservedMilestoneCapital)}
                      </p>
                    </div>
                    <Link href={`/investor/startups/${p.slug}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full border-white/15 hover:border-emerald-400/50"
                      >
                        Inspect Vault
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: Minimal FAQ & Closing Action */}
      <section className="border-t border-white/10 py-20 lg:py-28 bg-[#070a11]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Protocol Questions
          </h2>

          <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-sm font-medium text-white hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <Minus className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Plus className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                  </button>
                  {isOpen ? (
                    <p className="pb-5 text-sm leading-relaxed text-slate-400">
                      {item.a}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-semibold text-white">
                Experience all 6 protocol workflows interactively.
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Simulated Base Sepolia vault prototype with instant role personas.
              </p>
            </div>
            <Link href="/login">
              <Button size="lg" className="rounded-full px-7">
                Enter Demo Workspace
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
