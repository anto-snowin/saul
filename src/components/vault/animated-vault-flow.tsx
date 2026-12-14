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
    <div className="relative overflow-hidden rounded-3xl border border-[#64748B]/30 bg-[#17243A]/90 p-5 sm:p-7 shadow-[0_24px_80px_-24px_rgba(184,194,204,0.16)]">
      {/* Subtle glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#B8C2CC]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[#64748B]/10 blur-3xl" />

      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#64748B]/25 pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#B8C2CC]">
            Live Vault Flow Architecture
          </p>
          <h3 className="text-base font-semibold text-[#F5F7FA]">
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
                  ? "border-[#B8C2CC]/75 bg-[#0B1426] shadow-[0_0_20px_-8px_rgba(184,194,204,0.5)]"
                  : "border-[#64748B]/25 bg-[#0B1426]/60 hover:border-[#B8C2CC]/45"
              }`}
            >
              <p className="text-[11px] font-medium text-[#B8C2CC]/75">
                {stage.label}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-[#F5F7FA]">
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
            borderColor: activeStage === 0 ? "rgba(184,194,204,0.75)" : "rgba(100,116,139,0.3)",
          }}
          className="rounded-2xl border bg-[#0B1426] p-4 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5F7FA]">
              <Users className="h-4 w-4 text-[#B8C2CC]" />
              Investor Syndicate
            </span>
            <Badge variant="emerald">sINR Escrow</Badge>
          </div>
          <div className="my-4 space-y-2">
            <div className="flex items-center justify-between rounded-lg bg-[#17243A]/75 px-3 py-2 text-xs">
              <span className="text-[#B8C2CC]/80">Deposited Capital</span>
              <span className="font-mono font-semibold text-[#F5F7FA]">
                ₹10,00,000
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#17243A]/75 px-3 py-2 text-xs">
              <span className="text-[#B8C2CC]/80">Unfunded Commitments</span>
              <span className="font-mono text-[#64748B]">Tracked Separately</span>
            </div>
          </div>
          <p className="text-[11px] text-[#64748B]">
            Deposits stay isolated per startup in dedicated vault contracts.
          </p>
        </motion.div>

        {/* Column 2: Vault & Controls */}
        <motion.div
          animate={{
            borderColor:
              activeStage === 1 || activeStage === 2
                ? "rgba(245,247,250,0.75)"
                : "rgba(100,116,139,0.3)",
          }}
          className="relative rounded-2xl border bg-gradient-to-b from-[#17243A] to-[#0B1426] p-4 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5F7FA]">
              <Lock className="h-4 w-4 text-[#B8C2CC]" />
              Segregated Investment Vault
            </span>
            <span className="font-mono text-[10px] text-[#B8C2CC]">
              Base Sepolia
            </span>
          </div>

          <div className="my-4 space-y-2.5">
            <div className="rounded-xl border border-[#B8C2CC]/30 bg-[#0B1426]/90 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#F5F7FA]">
                  Conditional Loan Tranche
                </span>
                <span className="font-mono font-bold text-[#F5F7FA]">
                  ₹2,00,000
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] text-[#B8C2CC]">
                <span>Dev: ₹80,000</span>
                <span>Infra: ₹50,000</span>
                <span>Testing: ₹40,000</span>
                <span>Ops: ₹30,000</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#64748B]/35 bg-[#0B1426]/60 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#B8C2CC]">
                  Reserved Milestone Pool
                </span>
                <span className="font-mono font-bold text-[#B8C2CC]">
                  ₹8,00,000
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-[#B8C2CC]">
                <span>M1: ₹2L</span>
                <ArrowRight className="h-3 w-3 text-[#64748B]" />
                <span>M2: ₹3L</span>
                <ArrowRight className="h-3 w-3 text-[#64748B]" />
                <span>M3: ₹3L</span>
              </div>
            </div>
          </div>

          {/* Animated flow indicator bar */}
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#0B1426]">
            <motion.div
              className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#64748B] via-[#B8C2CC] to-[#F5F7FA]"
              animate={{ x: ["-100%", "300%"] }}
              transition={{ repeat: Infinity, duration: 2.6, ease: "linear" }}
            />
          </div>
        </motion.div>

        {/* Column 3: Verification & Outcomes */}
        <motion.div
          animate={{
            borderColor: activeStage === 3 ? "rgba(184,194,204,0.75)" : "rgba(100,116,139,0.3)",
          }}
          className="rounded-2xl border bg-[#0B1426] p-4 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5F7FA]">
              <ShieldCheck className="h-4 w-4 text-[#B8C2CC]" />
              Accountability &amp; Settlement
            </span>
            <Badge variant="slate">3 Outcomes</Badge>
          </div>
          <div className="my-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 rounded-lg border border-[#B8C2CC]/30 bg-[#17243A]/70 px-3 py-2">
              <CheckCircle2 className="h-4 w-4 text-[#F5F7FA] shrink-0" />
              <div>
                <p className="font-medium text-[#F5F7FA]">Verified Success</p>
                <p className="text-[11px] text-[#B8C2CC]/75">
                  Forgive debt, convert equity, or share revenue
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[#64748B]/30 bg-[#17243A]/45 px-3 py-2">
              <Wallet className="h-4 w-4 text-[#B8C2CC] shrink-0" />
              <div>
                <p className="font-medium text-[#F5F7FA]">Genuine Failure</p>
                <p className="text-[11px] text-[#B8C2CC]/75">
                  Forgive loan &amp; refund unused ₹8L+ pro-rata
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/5 px-3 py-2">
              <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
              <div>
                <p className="font-medium text-rose-200">Deliberate Misuse</p>
                <p className="text-[11px] text-[#B8C2CC]/75">
                  Freeze vault, investigate &amp; trigger recovery
                </p>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[#B8C2CC] font-medium">
            {STAGES[activeStage]?.detail}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
