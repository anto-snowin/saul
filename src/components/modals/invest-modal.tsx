"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Lock, ShieldCheck, X } from "lucide-react";
import type { StartupProject } from "@/types/saul";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";

export function InvestModal({
  project,
  open,
  onClose,
  onSuccess,
}: {
  project: StartupProject;
  open: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}) {
  const { user, activeRole, refreshSession } = useAuth();
  const { toast } = useToast();

  const remainingCapacity = Math.max(
    0,
    project.fundingTarget - project.vault.depositedCapital,
  );
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [mode, setMode] = useState<"deposit" | "commitment">("deposit");
  const [amountInput, setAmountInput] = useState<string>(
    String(Math.min(100000, remainingCapacity || 100000)),
  );
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const amount = Number(amountInput) || 0;

  const partitionPreview = useMemo(() => {
    const fundedInitial =
      project.vault.availableVaultBalance +
      project.vault.disbursedInitialFinancing;
    const remainingInitial = Math.max(
      0,
      project.initialFinancingAllocation - fundedInitial,
    );
    const toInitial = Math.min(amount, remainingInitial);
    const toMilestone = Math.max(0, amount - toInitial);
    return { toInitial, toMilestone };
  }, [amount, project]);

  if (!open) return null;

  const handleExecute = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/investments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          amount,
          mode,
          riskAcknowledged,
        }),
      });
      const data = (await res.json()) as { error?: string; txHash?: string };
      if (!res.ok) {
        throw new Error(data.error || "Transaction failed");
      }
      await refreshSession();
      await onSuccess();
      toast({
        title:
          mode === "deposit"
            ? `Deposited ${formatINR(amount)} into ${project.startupName} Vault`
            : `Recorded ${formatINR(amount)} Commitment`,
        description:
          mode === "deposit"
            ? `Segregated vault balance updated. Hash: ${data.txHash?.slice(0, 14)}...`
            : "Commitments remain separate until sINR escrow deposit settles.",
        variant: "success",
      });
      setStep(1);
      setRiskAcknowledged(false);
      onClose();
    } catch (err) {
      toast({
        title: "Investment operation rejected",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#0c1320] p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <Badge variant="emerald">Step {step} of 3 • Segregated Vault Flow</Badge>
            <h3 className="mt-1.5 text-lg font-bold text-white">
              Fund {project.startupName}
            </h3>
            <p className="text-xs text-slate-400">
              Remaining Target Capacity: {formatINR(remainingCapacity)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {activeRole !== "investor" ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
            Sign in with an Investor role profile to deposit mock sINR into this vault.
          </div>
        ) : step === 1 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode("deposit")}
                className={`rounded-xl border p-3 text-left text-xs transition-all cursor-pointer ${
                  mode === "deposit"
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                    : "border-slate-800 bg-[#080d16] text-slate-400"
                }`}
              >
                <p className="font-semibold">Escrow Deposit (sINR)</p>
                <p className="mt-1 text-[11px] opacity-80">
                  Locks mock stablecoins inside project vault
                </p>
              </button>
              <button
                type="button"
                onClick={() => setMode("commitment")}
                className={`rounded-xl border p-3 text-left text-xs transition-all cursor-pointer ${
                  mode === "commitment"
                    ? "border-sky-500 bg-sky-500/15 text-sky-200"
                    : "border-slate-800 bg-[#080d16] text-slate-400"
                }`}
              >
                <p className="font-semibold">Non-Binding Commitment</p>
                <p className="mt-1 text-[11px] opacity-80">
                  Tracked separately; not counted as deposited
                </p>
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Amount (₹ / sINR)</span>
                <span className="font-mono text-lime-300">
                  Available: {formatINR(user?.mockStablecoinBalance ?? 0)}
                </span>
              </div>
              <Input
                type="number"
                min={1000}
                max={mode === "deposit" ? remainingCapacity : 10000000}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="mt-1.5 font-mono"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {[50000, 100000, 250000, 550000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(String(preset))}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-emerald-500/60 cursor-pointer"
                  >
                    {formatINR(preset, { compact: true })}
                  </button>
                ))}
              </div>
            </div>

            {mode === "deposit" && amount > 0 ? (
              <div className="rounded-xl border border-slate-800 bg-[#080d16] p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-slate-200">
                  Projected Segregated Accounting Split
                </p>
                <div className="flex justify-between text-slate-400">
                  <span>Available Initial Conditional Pool:</span>
                  <span className="font-mono text-emerald-300">
                    {formatINR(partitionPreview.toInitial)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Locked Milestone Escrow Reserve:</span>
                  <span className="font-mono text-sky-300">
                    {formatINR(partitionPreview.toMilestone)}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                disabled={
                  amount <= 0 ||
                  (mode === "deposit" && amount > remainingCapacity)
                }
                onClick={() => setStep(2)}
              >
                Review Risk Disclosure
              </Button>
            </div>
          </div>
        ) : step === 2 ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2 text-xs text-amber-100">
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Mandatory Financial Risk &amp; Prototype Disclosure
              </div>
              <p className="leading-relaxed">{project.riskDisclosure}</p>
              <p className="leading-relaxed text-amber-200/80">
                Settlement Charter ({project.settlementOption.replace("_", " ")}):{" "}
                {project.settlement.termsSummary}
              </p>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={riskAcknowledged}
                onChange={(e) => setRiskAcknowledged(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-emerald-500"
              />
              <span>
                I acknowledge the startup risk disclosure, understand that mock
                sINR tokens are simulated, and verify that milestone releases
                require evaluator verification + investor voting.
              </span>
            </label>

            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                disabled={!riskAcknowledged}
                onClick={() => setStep(3)}
              >
                Continue to Confirmation
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                <Lock className="h-4 w-4" />
                Confirm Vault Transaction
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-slate-400">Target Project Vault:</span>
                <span className="font-semibold text-white">{project.startupName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Operation Type:</span>
                <span className="uppercase font-mono text-lime-300">{mode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Amount:</span>
                <span className="font-mono font-bold text-white">
                  {formatINR(amount)} sINR
                </span>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button disabled={submitting} onClick={handleExecute}>
                <ShieldCheck className="h-4 w-4" />
                {submitting ? "Executing..." : "Confirm & Execute"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
