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
    <div className="bg-[#0B1426] text-[#F5F7FA]">
      {/* HERO: Midnight Navy & Platinum Spatial 3D Stage */}
      <section className="relative overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-7">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#B8C2CC]">
                SAUL Protocol • Base Sepolia Prototype
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-[#F5F7FA] leading-[1.06]">
                Capital That Moves{" "}
                <span className="text-[#B8C2CC]">With Accountability.</span>
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-[#B8C2CC]/85 max-w-lg">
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
                    className="rounded-full px-7 border-[#64748B]/50 hover:border-[#B8C2CC]"
                  >
                    Launch Your Startup
                  </Button>
                </Link>
              </div>

              <div className="pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8C2CC] hover:text-[#F5F7FA] transition-colors"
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

          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 border-t border-[#64748B]/30 pt-8">
            <div>
              <p className="text-xs text-[#64748B]">Vault Capital Deposited</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#F5F7FA]">
                {formatINR(stats.totalDeposited)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Milestone Reserve Locked</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#B8C2CC]">
                {formatINR(stats.totalReserved)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Verified Capital Released</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#F5F7FA]">
                {formatINR(stats.totalDisbursed)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Failure Refunds Protected</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#B8C2CC]">
                {formatINR(stats.totalRefunded)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Interactive Protocol Architecture */}
      <section className="border-t border-[#64748B]/25 py-20 lg:py-28 bg-[#0E182D]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-14 lg:grid-cols-12 items-start">
            <div className="lg:col-span-6 space-y-10">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#B8C2CC]">
                  How SAUL Works
                </p>
                <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F7FA]">
                  Fund Startups. Enforce Accountability.
                </h2>
              </div>

              <div className="divide-y divide-[#64748B]/25">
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
                          active ? "text-[#F5F7FA]" : "text-[#64748B]"
                        }`}
                      >
                        {step.num}
                      </span>
                      <div>
                        <h3
                          className={`text-lg font-medium transition-colors ${
                            active
                              ? "text-[#F5F7FA]"
                              : "text-[#B8C2CC] group-hover:text-[#F5F7FA]"
                          }`}
                        >
                          {step.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#64748B] group-hover:text-[#B8C2CC]/80 transition-colors">
                          {step.body}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 lg:sticky lg:top-24 rounded-2xl border border-[#64748B]/30 bg-[#17243A] p-7 sm:p-9 space-y-8 shadow-2xl">
              <div className="flex items-baseline justify-between border-b border-[#64748B]/30 pb-5">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8C2CC]">
                    Reference Project Configuration
                  </p>
                  <p className="mt-1 text-xl font-semibold text-[#F5F7FA]">
                    ₹10,00,000 Segregated Vault
                  </p>
                </div>
                <span className="font-mono text-xs text-[#F5F7FA]">
                  1 sINR = ₹1
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#F5F7FA]">
                    Initial Conditional Financing
                  </span>
                  <span className="font-mono font-semibold text-[#F5F7FA]">
                    ₹2,00,000
                  </span>
                </div>
                <div className="space-y-3 pl-4 border-l border-[#B8C2CC]/40 text-xs text-[#B8C2CC]">
                  <div className="flex justify-between">
                    <span>Developer Payments</span>
                    <span className="font-mono text-[#F5F7FA]">₹80,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Infrastructure</span>
                    <span className="font-mono text-[#F5F7FA]">₹50,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Testing &amp; QA</span>
                    <span className="font-mono text-[#F5F7FA]">₹40,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Operational Allowance</span>
                    <span className="font-mono text-[#F5F7FA]">₹30,000</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-[#64748B]/30 pt-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#B8C2CC]">
                    Milestone Escrow Reserve
                  </span>
                  <span className="font-mono font-semibold text-[#F5F7FA]">
                    ₹8,00,000
                  </span>
                </div>
                <div className="space-y-3 pl-4 border-l border-[#64748B]/60 text-xs text-[#B8C2CC]">
                  <div className="flex justify-between">
                    <span>Milestone 1 — Prototype &amp; Validation</span>
                    <span className="font-mono text-[#F5F7FA]">₹2,00,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Milestone 2 — Customer Pilot</span>
                    <span className="font-mono text-[#F5F7FA]">₹3,00,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Milestone 3 — Commercial Rollout</span>
                    <span className="font-mono text-[#F5F7FA]">₹3,00,000</span>
                  </div>
                </div>
              </div>

              <p className="border-t border-[#64748B]/30 pt-4 text-[11px] leading-relaxed text-[#64748B]">
                Strict invariant: commitments never inflate deposited liquidity,
                and initial financing can never draw from reserved milestone capital.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Architectural Safeguards & Epistemic Verification */}
      <section className="border-t border-[#64748B]/25 py-20 lg:py-28 bg-[#0B1426]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#B8C2CC]">
              Financial Protection &amp; Verification
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F7FA]">
              Built to Separate Honest Risk From Fund Misuse.
            </h2>
          </div>

          <div className="grid gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {SAFEGUARDS.map((item) => (
              <div key={item.title} className="border-t border-[#64748B]/30 pt-5">
                <h3 className="text-base font-semibold text-[#F5F7FA]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#B8C2CC]/80">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-3 border-t border-[#64748B]/30 pt-10">
            <div>
              <span className="font-mono text-xs text-[#F5F7FA]">
                TIER 01 • ON-CHAIN VERIFIED
              </span>
              <p className="mt-2 text-sm text-[#B8C2CC] leading-relaxed">
                Vault deposits, locked reserves, payout caps, and investor quorum ballots.
              </p>
            </div>
            <div>
              <span className="font-mono text-xs text-[#B8C2CC]">
                TIER 02 • EVALUATOR VERIFIED
              </span>
              <p className="mt-2 text-sm text-[#B8C2CC] leading-relaxed">
                Off-chain vendor invoices, clinical/field proofs, and forensic dispute rulings.
              </p>
            </div>
            <div>
              <span className="font-mono text-xs text-[#64748B]">
                TIER 03 • UNVERIFIED SUBMISSION
              </span>
              <p className="mt-2 text-sm text-[#B8C2CC] leading-relaxed">
                Founder uploads explicitly flagged until independent human review completes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Active Simulated Cohort Vaults */}
      <section className="border-t border-[#64748B]/25 py-20 lg:py-28 bg-[#0E182D]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#B8C2CC]">
                Simulated Demo Cohort
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#F5F7FA]">
                Explore Live Segregated Vaults
              </h2>
            </div>
            <Link
              href="/startups"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F5F7FA] hover:text-[#B8C2CC]"
            >
              View all {projects.length} vaults
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="divide-y divide-[#64748B]/25 border-y border-[#64748B]/25">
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
                  className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:bg-[#17243A]/55 px-3 rounded-lg transition-colors"
                >
                  <div className="flex items-start gap-4 max-w-xl">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#B8C2CC]/30 bg-[#17243A] font-mono text-xs font-bold text-[#F5F7FA]">
                      {p.logoText}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-base font-semibold text-[#F5F7FA]">
                          {p.startupName}
                        </h3>
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[#64748B]">
                          {p.industry}
                        </span>
                        <span className="font-mono text-[11px] uppercase text-[#B8C2CC]">
                          • {p.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#B8C2CC]/80">{p.tagline}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-8 lg:gap-12">
                    <div>
                      <p className="text-[11px] text-[#64748B]">Vault Deposited</p>
                      <p className="font-mono text-sm font-semibold text-[#F5F7FA]">
                        {formatINR(p.vault.depositedCapital)}{" "}
                        <span className="text-[#64748B]">({pct}%)</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#64748B]">Locked Reserve</p>
                      <p className="font-mono text-sm font-semibold text-[#B8C2CC]">
                        {formatINR(p.vault.reservedMilestoneCapital)}
                      </p>
                    </div>
                    <Link href={`/investor/startups/${p.slug}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full border-[#64748B]/50 hover:border-[#F5F7FA]"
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
      <section className="border-t border-[#64748B]/25 py-20 lg:py-28 bg-[#0B1426]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F7FA]">
            Protocol Questions
          </h2>

          <div className="mt-8 divide-y divide-[#64748B]/25 border-y border-[#64748B]/25">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-sm font-medium text-[#F5F7FA] hover:text-[#B8C2CC] transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <Minus className="h-4 w-4 shrink-0 text-[#F5F7FA]" />
                    ) : (
                      <Plus className="h-4 w-4 shrink-0 text-[#64748B]" />
                    )}
                  </button>
                  {isOpen ? (
                    <p className="pb-5 text-sm leading-relaxed text-[#B8C2CC]/85">
                      {item.a}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-semibold text-[#F5F7FA]">
                Experience all 6 protocol workflows interactively.
              </h3>
              <p className="mt-1 text-sm text-[#B8C2CC]/80">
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
