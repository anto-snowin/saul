"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const STAGES = [
  {
    id: "deposit",
    label: "1. Investor Vault Deposit",
    amount: 1000000,
    detail: "Mock sINR locked into startup-specific InvestmentVault.sol",
  },
  {
    id: "conditional",
    label: "2. Conditional Initial Financing",
    amount: 200000,
    detail: "Budget-capped loan: Dev ₹80k • Infra ₹50k • Testing ₹40k • Ops ₹30k",
  },
  {
    id: "milestones",
    label: "3. Milestone-Gated Capital",
    amount: 800000,
    detail: "M1 ₹2L • M2 ₹3L • M3 ₹3L released only after Evaluator + Investor Vote",
  },
  {
    id: "settlement",
    label: "4. Hybrid Settlement / Protection",
    amount: 200000,
    detail: "Forgiveness, Simulated Equity, Revenue Share, or Misuse Pause & Refund",
  },
];

export function AnimatedVaultFlow() {
  const [activeStage, setActiveStage] = useState(0);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-[#0b101b]/95 p-5 sm:p-7 shadow-[0_24px_80px_-24px_rgba(16,185,129,0.25)]">
      {/* Subtle glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-lime-400/10 blur-3xl" />

      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-emerald-400">
            Live Vault Flow Architecture
          </p>
          <h3 className="text-base font-semibold text-white">
            ₹10,00,000 Programmable Capital Partition
          </h3>
        </div>
        <Badge variant="lime">
          <Sparkles className="h-3 w-3" />
          Zero Double-Counting Invariant
        </Badge>
      </div>

      {/* Stage selector tabs */}
      <div className="relative mt-5 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {STAGES.map((stage, index) => {
          const selected = activeStage === index;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setActiveStage(index)}
              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                selected
                  ? "border-emerald-500/70 bg-emerald-500/10 shadow-[0_0_20px_-8px_rgba(16,185,129,0.7)]"
                  : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
              }`}
            >
              <p className="text-[11px] font-medium text-slate-400">
                {stage.label}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-white">
                {formatINR(stage.amount)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Animated Vault Diagram */}
      <div className="relative mt-6 grid gap-4 lg:grid-cols-3 items-stretch">
        {/* Column 1: Investors */}
        <motion.div
          animate={{
            borderColor: activeStage === 0 ? "rgba(16,185,129,0.7)" : "rgba(30,41,59,0.9)",
          }}
          className="rounded-2xl border bg-[#070b13] p-4 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Users className="h-4 w-4 text-emerald-400" />
              Investor Syndicate
            </span>
            <Badge variant="emerald">sINR Escrow</Badge>
          </div>
          <div className="my-4 space-y-2">
            <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-2 text-xs">
              <span className="text-slate-400">Deposited Capital</span>
              <span className="font-mono font-semibold text-emerald-300">
                ₹10,00,000
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-2 text-xs">
              <span className="text-slate-400">Unfunded Commitments</span>
              <span className="font-mono text-slate-400">Tracked Separately</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Deposits stay isolated per startup in dedicated vault contracts.
          </p>
        </motion.div>

        {/* Column 2: Vault & Controls */}
        <motion.div
          animate={{
            borderColor:
              activeStage === 1 || activeStage === 2
                ? "rgba(163,230,53,0.75)"
                : "rgba(30,41,59,0.9)",
          }}
          className="relative rounded-2xl border bg-gradient-to-b from-[#0e1726] to-[#080d17] p-4 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
              <Lock className="h-4 w-4 text-lime-400" />
              Segregated Investment Vault
            </span>
            <span className="font-mono text-[10px] text-lime-300">
              Base Sepolia
            </span>
          </div>

          <div className="my-4 space-y-2.5">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-emerald-200">
                  Conditional Loan Tranche
                </span>
                <span className="font-mono font-bold text-emerald-300">
                  ₹2,00,000
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                <span>Dev: ₹80,000</span>
                <span>Infra: ₹50,000</span>
                <span>Testing: ₹40,000</span>
                <span>Ops: ₹30,000</span>
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-sky-200">
                  Reserved Milestone Pool
                </span>
                <span className="font-mono font-bold text-sky-300">
                  ₹8,00,000
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300">
                <span>M1: ₹2L</span>
                <ArrowRight className="h-3 w-3 text-slate-500" />
                <span>M2: ₹3L</span>
                <ArrowRight className="h-3 w-3 text-slate-500" />
                <span>M3: ₹3L</span>
              </div>
            </div>
          </div>

          {/* Animated flow indicator bar */}
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <motion.div
              className="h-full w-1/3 rounded-full bg-gradient-to-r from-emerald-400 to-lime-300"
              animate={{ x: ["-100%", "300%"] }}
              transition={{ repeat: Infinity, duration: 2.6, ease: "linear" }}
            />
          </div>
        </motion.div>

        {/* Column 3: Verification & Outcomes */}
        <motion.div
          animate={{
            borderColor: activeStage === 3 ? "rgba(16,185,129,0.75)" : "rgba(30,41,59,0.9)",
          }}
          className="rounded-2xl border bg-[#070b13] p-4 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Accountability &amp; Settlement
            </span>
            <Badge variant="slate">3 Outcomes</Badge>
          </div>
          <div className="my-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <p className="font-medium text-emerald-200">Verified Success</p>
                <p className="text-[11px] text-slate-400">
                  Forgive debt, convert equity, or share revenue
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2">
              <Wallet className="h-4 w-4 text-sky-400 shrink-0" />
              <div>
                <p className="font-medium text-slate-200">Genuine Failure</p>
                <p className="text-[11px] text-slate-400">
                  Forgive loan &amp; refund unused ₹8L+ pro-rata
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/5 px-3 py-2">
              <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
              <div>
                <p className="font-medium text-rose-200">Deliberate Misuse</p>
                <p className="text-[11px] text-slate-400">
                  Freeze vault, investigate &amp; trigger recovery
                </p>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-lime-300 font-medium">
            {STAGES[activeStage]?.detail}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
