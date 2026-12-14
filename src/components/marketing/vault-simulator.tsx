"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, ShieldCheck, AlertTriangle, ShieldAlert } from "lucide-react";
import { formatINR } from "@/lib/utils";

type SettlementChoice = "debt_forgiveness" | "equity_conversion" | "revenue_sharing";
type OutcomeChoice = "success" | "genuine_failure" | "deliberate_misuse";

export function VaultSimulator() {
  const [fundingTarget, setFundingTarget] = useState<number>(1000000);
  const [initialPct, setInitialPct] = useState<number>(20);
  const [settlement, setSettlement] = useState<SettlementChoice>("debt_forgiveness");
  const [outcome, setOutcome] = useState<OutcomeChoice>("success");

  const breakdown = useMemo(() => {
    const initialCapital = Math.round((fundingTarget * initialPct) / 100);
    const milestoneReserve = fundingTarget - initialCapital;

    const dev = Math.round(initialCapital * 0.4);
    const infra = Math.round(initialCapital * 0.25);
    const testing = Math.round(initialCapital * 0.2);
    const ops = initialCapital - dev - infra - testing;

    const m1 = Math.round(milestoneReserve * 0.25);
    const m2 = Math.round(milestoneReserve * 0.375);
    const m3 = milestoneReserve - m1 - m2;

    const settlementLabel =
      outcome === "success"
        ? settlement === "debt_forgiveness"
          ? "Conditional loan permanently forgiven upon final milestone verification."
          : settlement === "equity_conversion"
            ? `${formatINR(initialCapital)} converts into simulated equity entitlement record.`
            : `Repaid via 8% simulated revenue share up to ${formatINR(Math.round(initialCapital * 1.25))} cap.`
        : outcome === "genuine_failure"
          ? `Evaluator audits honest spend; ${formatINR(initialCapital)} forgiven & ${formatINR(milestoneReserve)} refunded pro-rata.`
          : `All ${formatINR(milestoneReserve)} locked reserves freeze immediately; contractual recovery initiated on ${formatINR(initialCapital)}.`;

    return {
      initialCapital,
      milestoneReserve,
      dev,
      infra,
      testing,
      ops,
      m1,
      m2,
      m3,
      settlementLabel,
    };
  }, [fundingTarget, initialPct, settlement, outcome]);

  return (
    <div className="rounded-2xl border border-[#64748B]/35 bg-[#17243A] p-6 sm:p-8 space-y-6 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#64748B]/30 pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8C2CC] flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Interactive Partition Simulator
          </p>
          <p className="mt-1 text-xl font-semibold text-[#F5F7FA]">
            {formatINR(fundingTarget)} Segregated Vault
          </p>
        </div>
        <span className="rounded-full border border-[#B8C2CC]/30 bg-[#0B1426] px-3 py-1 font-mono text-xs text-[#F5F7FA]">
          1 sINR = ₹1
        </span>
      </div>

      {/* Interactive Sliders */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <label htmlFor="sim-target" className="text-[#B8C2CC]">
              Funding Target
            </label>
            <span className="font-mono font-semibold text-[#F5F7FA]">
              {formatINR(fundingTarget)}
            </span>
          </div>
          <input
            id="sim-target"
            type="range"
            min={500000}
            max={5000000}
            step={100000}
            value={fundingTarget}
            onChange={(e) => setFundingTarget(Number(e.target.value))}
            className="w-full accent-[#F5F7FA] cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#64748B]">
            <span>₹5L</span>
            <span>₹25L</span>
            <span>₹50L</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <label htmlFor="sim-initial" className="text-[#B8C2CC]">
              Initial Conditional Slice
            </label>
            <span className="font-mono font-semibold text-[#F5F7FA]">
              {initialPct}% ({formatINR(breakdown.initialCapital)})
            </span>
          </div>
          <input
            id="sim-initial"
            type="range"
            min={10}
            max={35}
            step={5}
            value={initialPct}
            onChange={(e) => setInitialPct(Number(e.target.value))}
            className="w-full accent-[#B8C2CC] cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#64748B]">
            <span>10% Conservative</span>
            <span>20% Default</span>
            <span>35% R&amp;D</span>
          </div>
        </div>
      </div>

      {/* Visual Split Bar */}
      <div className="space-y-1.5">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0B1426] flex">
          <motion.div
            layout
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            style={{ width: `${initialPct}%` }}
            className="h-full bg-[#F5F7FA]"
          />
          <motion.div
            layout
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            style={{ width: `${100 - initialPct}%` }}
            className="h-full bg-[#64748B]"
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono text-[#B8C2CC]">
          <span>Runway ({initialPct}%): {formatINR(breakdown.initialCapital)}</span>
          <span>Locked ({100 - initialPct}%): {formatINR(breakdown.milestoneReserve)}</span>
        </div>
      </div>

      {/* Category & Milestone Breakdown */}
      <div className="grid gap-5 sm:grid-cols-2 border-t border-[#64748B]/30 pt-5">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
            Conditional Runway Caps
          </p>
          <div className="space-y-2 pl-3 border-l border-[#B8C2CC]/45 text-xs text-[#B8C2CC]">
            <div className="flex justify-between">
              <span>Developer (40%)</span>
              <span className="font-mono text-[#F5F7FA]">{formatINR(breakdown.dev)}</span>
            </div>
            <div className="flex justify-between">
              <span>Infrastructure (25%)</span>
              <span className="font-mono text-[#F5F7FA]">{formatINR(breakdown.infra)}</span>
            </div>
            <div className="flex justify-between">
              <span>Testing &amp; QA (20%)</span>
              <span className="font-mono text-[#F5F7FA]">{formatINR(breakdown.testing)}</span>
            </div>
            <div className="flex justify-between">
              <span>Operations (15%)</span>
              <span className="font-mono text-[#F5F7FA]">{formatINR(breakdown.ops)}</span>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B8C2CC]">
            Milestone Lock Gates
          </p>
          <div className="space-y-2 pl-3 border-l border-[#64748B]/60 text-xs text-[#B8C2CC]">
            <div className="flex justify-between">
              <span>M1 • Prototype</span>
              <span className="font-mono text-[#F5F7FA]">{formatINR(breakdown.m1)}</span>
            </div>
            <div className="flex justify-between">
              <span>M2 • Customer Pilot</span>
              <span className="font-mono text-[#F5F7FA]">{formatINR(breakdown.m2)}</span>
            </div>
            <div className="flex justify-between">
              <span>M3 • Commercial Scale</span>
              <span className="font-mono text-[#F5F7FA]">{formatINR(breakdown.m3)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Settlement & Outcome Tester */}
      <div className="space-y-3 border-t border-[#64748B]/30 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#B8C2CC]">
            Settlement Mode:
          </span>
          <div className="inline-flex rounded-lg border border-[#64748B]/35 bg-[#0B1426] p-0.5 text-[11px]">
            {(
              [
                ["debt_forgiveness", "Forgiveness"],
                ["equity_conversion", "Sim Equity"],
                ["revenue_sharing", "Rev Share"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSettlement(key)}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                  settlement === key
                    ? "bg-[#F5F7FA] text-[#0B1426] font-semibold"
                    : "text-[#B8C2CC] hover:text-[#F5F7FA]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "success", label: "Verified Success", Icon: ShieldCheck },
              { id: "genuine_failure", label: "Honest Failure", Icon: AlertTriangle },
              { id: "deliberate_misuse", label: "Fund Misuse", Icon: ShieldAlert },
            ] as const
          ).map(({ id, label, Icon }) => {
            const selected = outcome === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setOutcome(id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] font-medium transition-all cursor-pointer ${
                  selected
                    ? id === "deliberate_misuse"
                      ? "border-rose-500/50 bg-rose-500/15 text-rose-200"
                      : id === "genuine_failure"
                        ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                        : "border-[#F5F7FA]/60 bg-[#0B1426] text-[#F5F7FA]"
                    : "border-[#64748B]/30 bg-[#0B1426]/50 text-[#B8C2CC]/80 hover:border-[#B8C2CC]/50"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${outcome}-${settlement}-${fundingTarget}-${initialPct}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-3.5 text-xs leading-relaxed text-[#F5F7FA]"
          >
            {breakdown.settlementLabel}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
