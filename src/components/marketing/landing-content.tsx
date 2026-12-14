"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { animate, stagger } from "animejs";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Minus,
  Plus,
} from "lucide-react";
import type { StartupProject } from "@/types/saul";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AnimatedINRCounter,
  ScrollReveal,
} from "@/components/ui/scroll-reveal";
import { VaultSimulator } from "@/components/marketing/vault-simulator";
import {
  Vault3DScene,
  type VaultStageIndex,
} from "@/components/vault/vault-3d-scene";

type VerificationTierKey =
  | "all"
  | "on_chain_verified"
  | "evaluator_verified"
  | "unverified_submission";

type CohortFilterKey = "all" | "active_funding" | "completed" | "flagged";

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

const SAFEGUARDS: Array<{
  title: string;
  tier: Exclude<VerificationTierKey, "all">;
  detail: string;
}> = [
  {
    title: "Per-Project Accounting Isolation",
    tier: "on_chain_verified",
    detail:
      "Every startup deploys an isolated escrow ledger enforcing exact conservation across available, reserved, disbursed, and refunded capital.",
  },
  {
    title: "Category-Level Spending Ceilings",
    tier: "on_chain_verified",
    detail:
      "DisbursementController blocks draws exceeding approved Developer, Infrastructure, Testing, or Operational allowances.",
  },
  {
    title: "Recipient & Invoice Idempotency",
    tier: "on_chain_verified",
    detail:
      "Transfers route strictly to pre-approved vendor wallets with cryptographic invoice keys preventing duplicate payouts.",
  },
  {
    title: "Independent Human Verification",
    tier: "evaluator_verified",
    detail:
      "On-chain transfers never prove real-world delivery. Evaluators inspect invoices and pilot telemetry prior to investor release votes.",
  },
  {
    title: "Grace Periods Instead of Abrupt Kills",
    tier: "unverified_submission",
    detail:
      "Rejected milestones open a 14-day revision and resubmission window rather than triggering automatic project termination.",
  },
  {
    title: "Failure vs. Misuse Separation",
    tier: "evaluator_verified",
    detail:
      "Genuine business failure forgives conditional debt and returns unused reserves; deliberate misuse triggers pause and contractual recovery.",
  },
];

const VERIFICATION_TIERS: Array<{
  key: Exclude<VerificationTierKey, "all">;
  badge: string;
  title: string;
  summary: string;
  sampleProof: string;
}> = [
  {
    key: "on_chain_verified",
    badge: "TIER 01 • ON-CHAIN VERIFIED",
    title: "Deterministic Smart Contract State",
    summary:
      "Vault deposits, locked reserves, payout caps, and investor quorum ballots.",
    sampleProof:
      "vault.deposited(₹10,00,000) == available(₹2,00,000) + reserved(₹8,00,000) + disbursed(₹0) [Base Sepolia]",
  },
  {
    key: "evaluator_verified",
    badge: "TIER 02 • EVALUATOR VERIFIED",
    title: "Independent Off-Chain Audit",
    summary:
      "Off-chain vendor invoices, clinical/field proofs, and forensic dispute rulings.",
    sampleProof:
      "evaluator_signoff: PASS • invoice_ref: INV-MC-204 • CID: bafybeig...k49z [Signed by Independent Auditor]",
  },
  {
    key: "unverified_submission",
    badge: "TIER 03 • UNVERIFIED SUBMISSION",
    title: "Founder Claims Marked Pending",
    summary:
      "Founder uploads explicitly flagged until independent human review completes.",
    sampleProof:
      "submission_status: UNVERIFIED_SUBMISSION • 14-day revision grace window enforced prior to voting.",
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
  const [activeTier, setActiveTier] = useState<VerificationTierKey>("all");
  const [cohortFilter, setCohortFilter] = useState<CohortFilterKey>("all");
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    projects[0]?.id ?? null,
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const kpiStripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const strip = kpiStripRef.current;
    if (!strip) return;
    const anim = animate(strip.children, {
      translateY: [14, 0],
      opacity: [0.4, 1],
      duration: 600,
      delay: stagger(75),
      ease: "outExpo",
    });
    return () => {
      anim.revert();
    };
  }, []);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ["start start", "end start"],
  });
  const heroVaultY = useTransform(heroScrollProgress, [0, 1], [0, 48]);
  const heroTextY = useTransform(heroScrollProgress, [0, 1], [0, 24]);

  const architectureRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: archScrollProgress } = useScroll({
    target: architectureRef,
    offset: ["start 0.75", "end 0.55"],
  });

  const filteredProjects = useMemo(() => {
    switch (cohortFilter) {
      case "active_funding":
        return projects.filter(
          (p) =>
            p.status === "funding" ||
            p.status === "active" ||
            p.status === "awaiting_verification",
        );
      case "completed":
        return projects.filter(
          (p) =>
            p.status === "completed" || p.status === "milestone_completed",
        );
      case "flagged":
        return projects.filter(
          (p) =>
            p.status === "under_investigation" ||
            p.status === "genuine_failure" ||
            p.status === "misuse_confirmed",
        );
      default:
        return projects;
    }
  }, [projects, cohortFilter]);

  const activeTierMeta = VERIFICATION_TIERS.find((t) => t.key === activeTier);

  return (
    <div className="bg-transparent text-[#F5F7FA] overflow-x-clip">
      {/* HERO: Scroll-Linked Spatial 3D Vault Stage */}
      <section
        ref={heroSectionRef}
        className="relative overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-28 bg-[#0B1426]/65"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <motion.div
              style={{ y: heroTextY }}
              className="lg:col-span-5 space-y-7"
            >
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
            </motion.div>

            <motion.div style={{ y: heroVaultY }} className="lg:col-span-7">
              <Vault3DScene
                activeStage={vaultStage}
                onSelectStage={setVaultStage}
              />
            </motion.div>
          </div>

          <ScrollReveal
            delay={0.05}
            className="mt-16 border-t border-[#64748B]/30 pt-8"
          >
            <div ref={kpiStripRef} className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <p className="text-xs text-[#64748B]">Vault Capital Deposited</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#F5F7FA]">
                <AnimatedINRCounter value={stats.totalDeposited} />
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Milestone Reserve Locked</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#B8C2CC]">
                <AnimatedINRCounter value={stats.totalReserved} />
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Verified Capital Released</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#F5F7FA]">
                <AnimatedINRCounter value={stats.totalDisbursed} />
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Failure Refunds Protected</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#B8C2CC]">
                <AnimatedINRCounter value={stats.totalRefunded} />
              </p>
            </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* SECTION 2: Scroll-Tracked Architecture + Interactive Simulator */}
      <section className="border-t border-[#64748B]/25 py-20 lg:py-28 bg-[#0E182D]/78 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-14 lg:grid-cols-12 items-start">
            <div ref={architectureRef} className="lg:col-span-6 space-y-10">
              <ScrollReveal>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#B8C2CC]">
                  How SAUL Works
                </p>
                <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F7FA]">
                  Fund Startups. Enforce Accountability.
                </h2>
              </ScrollReveal>

              <div className="relative pl-6">
                {/* Scroll-driven platinum progress spine */}
                <div className="absolute left-0 top-3 bottom-3 w-[2px] bg-[#64748B]/25 rounded-full overflow-hidden">
                  <motion.div
                    style={{
                      scaleY: archScrollProgress,
                      transformOrigin: "50% 0%",
                    }}
                    className="h-full w-full bg-gradient-to-b from-[#F5F7FA] via-[#B8C2CC] to-[#64748B]"
                  />
                </div>

                <div className="divide-y divide-[#64748B]/25">
                  {PROTOCOL_STEPS.map((step, idx) => {
                    const active = vaultStage === idx;
                    return (
                      <ScrollReveal key={step.num} delay={idx * 0.06}>
                        <button
                          type="button"
                          onClick={() => setVaultStage(idx as VaultStageIndex)}
                          className="w-full py-6 text-left flex gap-5 group cursor-pointer"
                        >
                          <span
                            className={`font-mono text-xs pt-1 transition-colors ${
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
                      </ScrollReveal>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <VaultSimulator />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Architectural Safeguards & Interactive Epistemic Filter */}
      <section className="border-t border-[#64748B]/25 py-20 lg:py-28 bg-[#0B1426]/72 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ScrollReveal className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#B8C2CC]">
                Financial Protection &amp; Verification
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F7FA]">
                Built to Separate Honest Risk From Fund Misuse.
              </h2>
            </div>

            {activeTier !== "all" ? (
              <button
                type="button"
                onClick={() => setActiveTier("all")}
                className="rounded-full border border-[#64748B]/40 px-4 py-1.5 text-xs font-mono text-[#B8C2CC] hover:border-[#F5F7FA] hover:text-[#F5F7FA] transition-colors cursor-pointer"
              >
                Show All Verification Tiers
              </button>
            ) : null}
          </ScrollReveal>

          <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {SAFEGUARDS.map((item, idx) => {
              const highlighted = activeTier === "all" || activeTier === item.tier;
              return (
                <ScrollReveal key={item.title} delay={idx * 0.05}>
                  <div
                    className={`border-t pt-5 transition-all duration-300 ${
                      highlighted
                        ? "border-[#B8C2CC]/60 opacity-100"
                        : "border-[#64748B]/20 opacity-40"
                    }`}
                  >
                    <h3 className="text-base font-semibold text-[#F5F7FA]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#B8C2CC]/80">
                      {item.detail}
                    </p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          <div className="space-y-4 border-t border-[#64748B]/30 pt-10">
            <div className="grid gap-4 md:grid-cols-3">
              {VERIFICATION_TIERS.map((tier) => {
                const selected = activeTier === tier.key;
                return (
                  <button
                    key={tier.key}
                    type="button"
                    onClick={() =>
                      setActiveTier(selected ? "all" : tier.key)
                    }
                    className={`rounded-xl border p-5 text-left transition-all cursor-pointer ${
                      selected
                        ? "border-[#F5F7FA]/60 bg-[#17243A]"
                        : "border-[#64748B]/30 bg-[#17243A]/40 hover:border-[#B8C2CC]/50 hover:bg-[#17243A]/75"
                    }`}
                  >
                    <span className="font-mono text-xs text-[#F5F7FA]">
                      {tier.badge}
                    </span>
                    <p className="mt-2 text-sm text-[#B8C2CC] leading-relaxed">
                      {tier.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {activeTierMeta ? (
                <motion.div
                  key={activeTierMeta.key}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-xl border border-[#B8C2CC]/30 bg-[#17243A] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#F5F7FA]">
                      {activeTierMeta.title} — Specimen Verification Payload
                    </p>
                    <p className="mt-1 font-mono text-xs text-[#B8C2CC]">
                      {activeTierMeta.sampleProof}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] uppercase text-[#64748B]">
                    Click card again to clear filter
                  </span>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* SECTION 4: Filterable & Expandable Live Cohort Vaults */}
      <section className="border-t border-[#64748B]/25 py-20 lg:py-28 bg-[#0E182D]/78 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#B8C2CC]">
                Simulated Demo Cohort
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#F5F7FA]">
                Explore Live Segregated Vaults
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex flex-wrap rounded-full border border-[#64748B]/35 bg-[#0B1426] p-1 text-xs">
                {(
                  [
                    ["all", "All Vaults"],
                    ["active_funding", "Funding & Active"],
                    ["completed", "Completed"],
                    ["flagged", "Dispute / Failure"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCohortFilter(key)}
                    className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
                      cohortFilter === key
                        ? "bg-[#F5F7FA] text-[#0B1426] font-semibold"
                        : "text-[#B8C2CC] hover:text-[#F5F7FA]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <Link
                href="/startups"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F5F7FA] hover:text-[#B8C2CC]"
              >
                View all {projects.length} vaults
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>

          <div className="divide-y divide-[#64748B]/25 border-y border-[#64748B]/25">
            {filteredProjects.map((p) => {
              const pct =
                p.fundingTarget > 0
                  ? Math.round(
                      (p.vault.depositedCapital / p.fundingTarget) * 100,
                    )
                  : 0;
              const isExpanded = expandedProjectId === p.id;
              const disbursedTotal =
                p.vault.disbursedInitialFinancing +
                p.vault.disbursedMilestoneCapital;

              return (
                <div
                  key={p.id}
                  className="py-5 px-3 transition-colors hover:bg-[#17243A]/45 rounded-lg"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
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
                        <p className="mt-1 text-sm text-[#B8C2CC]/80">
                          {p.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 lg:gap-10">
                      <div>
                        <p className="text-[11px] text-[#64748B]">
                          Vault Deposited
                        </p>
                        <p className="font-mono text-sm font-semibold text-[#F5F7FA]">
                          {formatINR(p.vault.depositedCapital)}{" "}
                          <span className="text-[#64748B]">({pct}%)</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#64748B]">
                          Locked Reserve
                        </p>
                        <p className="font-mono text-sm font-semibold text-[#B8C2CC]">
                          {formatINR(p.vault.reservedMilestoneCapital)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedProjectId(isExpanded ? null : p.id)
                          }
                          className="inline-flex h-9 items-center gap-1 rounded-full border border-[#64748B]/40 px-3 text-xs font-medium text-[#B8C2CC] hover:border-[#B8C2CC] hover:text-[#F5F7FA] transition-colors cursor-pointer"
                        >
                          Telemetry
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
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
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 grid gap-3 sm:grid-cols-4 rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 text-xs">
                          <div>
                            <p className="text-[#64748B]">Available Runway</p>
                            <p className="mt-0.5 font-mono font-semibold text-[#F5F7FA]">
                              {formatINR(p.vault.availableVaultBalance)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#64748B]">Disbursed Capital</p>
                            <p className="mt-0.5 font-mono font-semibold text-[#B8C2CC]">
                              {formatINR(disbursedTotal)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#64748B]">
                              Milestones Released
                            </p>
                            <p className="mt-0.5 font-mono font-semibold text-[#F5F7FA]">
                              {
                                p.milestones.filter(
                                  (m) => m.status === "approved_released",
                                ).length
                              }{" "}
                              / {p.milestones.length} Gates
                            </p>
                          </div>
                          <div>
                            <p className="text-[#64748B]">Settlement Charter</p>
                            <p className="mt-0.5 capitalize font-semibold text-[#B8C2CC]">
                              {p.settlementOption.replace("_", " ")}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: Animated FAQ & Closing Action */}
      <section className="border-t border-[#64748B]/25 py-20 lg:py-28 bg-[#0B1426]/75 backdrop-blur-sm">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F7FA]">
              Protocol Questions
            </h2>
          </ScrollReveal>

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
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 text-sm leading-relaxed text-[#B8C2CC]/85">
                          {item.a}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          <ScrollReveal
            delay={0.1}
            className="mt-14 flex flex-wrap items-center justify-between gap-6"
          >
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
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
