"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import type { SettlementOption } from "@/types/saul";

export default function StartupFundingWizardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [submitting, setSubmitting] = useState(false);

  const [startupName, setStartupName] = useState("");
  const [logoText, setLogoText] = useState("NV");
  const [industry, setIndustry] = useState("CleanTech");
  const [founderTitle, setFounderTitle] = useState("Co-Founder & CEO");
  const [tagline, setTagline] = useState("");
  const [problemStatement, setProblemStatement] = useState("");
  const [proposedSolution, setProposedSolution] = useState("");

  const [fundingTarget, setFundingTarget] = useState(1000000);
  const [initialFinancing, setInitialFinancing] = useState(200000);
  const [timelineMonths, setTimelineMonths] = useState(12);
  const [budgets, setBudgets] = useState([
    { category: "Developer payments", allocatedAmount: 80000 },
    { category: "Infrastructure", allocatedAmount: 50000 },
    { category: "Testing", allocatedAmount: 40000 },
    { category: "Operational allowance", allocatedAmount: 30000 },
  ]);

  const [milestones, setMilestones] = useState([
    {
      name: "Core Prototype & Architecture Audit",
      description: "Complete foundational build and pass independent benchmark QA.",
      budgetAllocation: 200000,
      startDate: "2027-01-01",
      expectedCompletionDate: "2027-03-31",
      deliverablesText: "Architecture specification, QA test suite",
    },
    {
      name: "Customer Pilot Deployment",
      description: "Deploy pilot with initial institutional partners and telemetry.",
      budgetAllocation: 300000,
      startDate: "2027-04-01",
      expectedCompletionDate: "2027-07-31",
      deliverablesText: "Pilot MoU sign-off, live telemetry report",
    },
    {
      name: "Commercial Rollout & Compliance",
      description: "Full commercial launch and regulatory audit completion.",
      budgetAllocation: 300000,
      startDate: "2027-08-01",
      expectedCompletionDate: "2027-12-15",
      deliverablesText: "Commercial SLA contracts, final audit",
    },
  ]);

  const [settlementOption, setSettlementOption] =
    useState<SettlementOption>("revenue_sharing");
  const [equityValuation, setEquityValuation] = useState(10000000);
  const [revenueShareBps, setRevenueShareBps] = useState(800);
  const [repaymentCap, setRepaymentCap] = useState(250000);
  const [riskDisclosure, setRiskDisclosure] = useState(
    "Simulated prototype proposal. Early-stage startup milestones carry execution, regulatory, and market-adoption risks.",
  );

  const budgetSum = budgets.reduce((s, b) => s + Number(b.allocatedAmount || 0), 0);
  const milestoneSum = milestones.reduce(
    (s, m) => s + Number(m.budgetAllocation || 0),
    0,
  );

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startupName,
          logoText,
          industry,
          tagline,
          problemStatement,
          proposedSolution,
          founderTitle,
          fundingTarget,
          initialFinancingAllocation: initialFinancing,
          developmentTimelineMonths: timelineMonths,
          settlementOption,
          riskDisclosure,
          equityValuation:
            settlementOption === "equity_conversion" ? equityValuation : undefined,
          revenueShareBps:
            settlementOption === "revenue_sharing" ? revenueShareBps : undefined,
          repaymentCap:
            settlementOption === "revenue_sharing" ? repaymentCap : undefined,
          budgets,
          milestones: milestones.map((m) => ({
            name: m.name,
            description: m.description,
            budgetAllocation: m.budgetAllocation,
            startDate: m.startDate,
            expectedCompletionDate: m.expectedCompletionDate,
            requiredDeliverables: m.deliverablesText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          })),
        }),
      });
      const data = (await res.json()) as { error?: string; project?: { slug: string } };
      if (!res.ok) throw new Error(data.error || "Proposal submission failed");
      await reload();
      toast({
        title: "Startup Proposal Submitted!",
        description: "Segregated InvestmentVault created and routed for evaluator review.",
        variant: "success",
      });
      router.push("/startup/dashboard");
    } catch (err) {
      toast({
        title: "Proposal Validation Error",
        description: err instanceof Error ? err.message : "Failed to submit",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      requiredRole="founder"
      title="Startup Onboarding & Proposal Wizard"
      subtitle="Configure segregated vault targets, initial conditional budget caps, milestone tranches, and settlement terms."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Stepper */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { num: 1, label: "1. Identity & Pitch" },
            { num: 2, label: "2. Capital & Budget" },
            { num: 3, label: "3. Milestones" },
            { num: 4, label: "4. Settlement & Submit" },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num as 1 | 2 | 3 | 4)}
              className={`rounded-xl border p-3 text-left text-xs font-semibold transition-all cursor-pointer ${
                step === s.num
                  ? "border-[#F5F7FA] bg-[#0B1426] text-[#F5F7FA]"
                  : "border-[#64748B]/30 bg-[#17243A]/75 text-[#B8C2CC]/75 hover:text-[#F5F7FA]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <Card className="bg-[#17243A]/75">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                {step === 1 && "Startup Identity & Problem Statement"}
                {step === 2 && "Funding Target & Conditional Budget Breakdown"}
                {step === 3 && "Milestone Tranches Configuration"}
                {step === 4 && "Hybrid Settlement & Risk Disclosure"}
              </CardTitle>
              <Badge variant="emerald">Founder: {user?.fullName}</Badge>
            </div>
            <CardDescription>
              All financial allocations are checked server-side for exact conservation.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {step === 1 ? (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="text-xs text-[#B8C2CC]">Startup Name</label>
                    <Input
                      value={startupName}
                      onChange={(e) => setStartupName(e.target.value)}
                      placeholder="e.g. BioPulse Diagnostics"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#B8C2CC]">Monogram (2-4 chars)</label>
                    <Input
                      value={logoText}
                      maxLength={4}
                      onChange={(e) => setLogoText(e.target.value.toUpperCase())}
                      className="mt-1 font-mono"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs text-[#B8C2CC]">Industry</label>
                    <Input
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#B8C2CC]">Founder Role Title</label>
                    <Input
                      value={founderTitle}
                      onChange={(e) => setFounderTitle(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-[#B8C2CC]">One-Line Tagline</label>
                  <Input
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Concise description of your startup value proposition"
                    className="mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs text-[#B8C2CC]">Problem Statement</label>
                  <Textarea
                    value={problemStatement}
                    onChange={(e) => setProblemStatement(e.target.value)}
                    placeholder="Detail the measurable market or infrastructure problem (min 20 chars)..."
                    className="mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs text-[#B8C2CC]">Proposed Solution</label>
                  <Textarea
                    value={proposedSolution}
                    onChange={(e) => setProposedSolution(e.target.value)}
                    placeholder="Explain your technical architecture and delivery plan (min 20 chars)..."
                    className="mt-1"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button onClick={() => setStep(2)}>Next: Capital &amp; Budget</Button>
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Total Funding Target (₹)
                    </label>
                    <Input
                      type="number"
                      value={fundingTarget}
                      onChange={(e) => setFundingTarget(Number(e.target.value))}
                      className="mt-1 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Initial Conditional Financing (₹)
                    </label>
                    <Input
                      type="number"
                      value={initialFinancing}
                      onChange={(e) => setInitialFinancing(Number(e.target.value))}
                      className="mt-1 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Timeline (Months)
                    </label>
                    <Input
                      type="number"
                      value={timelineMonths}
                      onChange={(e) => setTimelineMonths(Number(e.target.value))}
                      className="mt-1 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-3 border-t border-[#64748B]/25 pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#F5F7FA]">
                      Conditional Initial Budget Categories
                    </p>
                    <Badge
                      variant={
                        budgetSum === initialFinancing ? "emerald" : "rose"
                      }
                    >
                      Sum: {formatINR(budgetSum)} / Target: {formatINR(initialFinancing)}
                    </Badge>
                  </div>

                  {budgets.map((b, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        value={b.category}
                        onChange={(e) => {
                          const next = [...budgets];
                          next[idx] = { ...b, category: e.target.value };
                          setBudgets(next);
                        }}
                      />
                      <Input
                        type="number"
                        value={b.allocatedAmount}
                        onChange={(e) => {
                          const next = [...budgets];
                          next[idx] = {
                            ...b,
                            allocatedAmount: Number(e.target.value),
                          };
                          setBudgets(next);
                        }}
                        className="w-40 font-mono"
                      />
                      {budgets.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            setBudgets(budgets.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 className="h-4 w-4 text-rose-400" />
                        </Button>
                      ) : null}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setBudgets([
                        ...budgets,
                        { category: "New Category", allocatedAmount: 0 },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Budget Category
                  </Button>
                </div>

                <div className="flex justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button onClick={() => setStep(3)}>Next: Milestones</Button>
                </div>
              </>
            ) : null}

            {step === 3 ? (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#F5F7FA]">
                    Remaining Milestone Pool Allocation
                  </p>
                  <Badge
                    variant={
                      initialFinancing + milestoneSum === fundingTarget
                        ? "emerald"
                        : "rose"
                    }
                  >
                    Milestones: {formatINR(milestoneSum)} (Expected:{" "}
                    {formatINR(fundingTarget - initialFinancing)})
                  </Badge>
                </div>

                <div className="space-y-4">
                  {milestones.map((m, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-[#F5F7FA]">
                          Milestone {idx + 1}
                        </span>
                        {milestones.length > 1 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setMilestones(milestones.filter((_, i) => i !== idx))
                            }
                            className="text-xs text-rose-400 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <Input
                          value={m.name}
                          onChange={(e) => {
                            const next = [...milestones];
                            next[idx] = { ...m, name: e.target.value };
                            setMilestones(next);
                          }}
                          className="sm:col-span-2"
                        />
                        <Input
                          type="number"
                          value={m.budgetAllocation}
                          onChange={(e) => {
                            const next = [...milestones];
                            next[idx] = {
                              ...m,
                              budgetAllocation: Number(e.target.value),
                            };
                            setMilestones(next);
                          }}
                          className="font-mono"
                        />
                      </div>
                      <Input
                        value={m.description}
                        onChange={(e) => {
                          const next = [...milestones];
                          next[idx] = { ...m, description: e.target.value };
                          setMilestones(next);
                        }}
                        placeholder="Deliverables description"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button onClick={() => setStep(4)}>Next: Settlement</Button>
                </div>
              </>
            ) : null}

            {step === 4 ? (
              <>
                <div>
                  <label className="text-xs text-[#B8C2CC]">
                    Preferred Conditional Financing Settlement Option
                  </label>
                  <Select
                    value={settlementOption}
                    onChange={(e) =>
                      setSettlementOption(e.target.value as SettlementOption)
                    }
                    className="mt-1"
                  >
                    <option value="debt_forgiveness">
                      Option A: Debt Forgiveness upon Verified Success
                    </option>
                    <option value="equity_conversion">
                      Option B: Simulated Equity Entitlement Conversion
                    </option>
                    <option value="revenue_sharing">
                      Option C: Revenue Sharing until Repayment Cap
                    </option>
                  </Select>
                </div>

                {settlementOption === "equity_conversion" ? (
                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Pre-Money Simulated Valuation Cap (₹)
                    </label>
                    <Input
                      type="number"
                      value={equityValuation}
                      onChange={(e) => setEquityValuation(Number(e.target.value))}
                      className="mt-1 font-mono"
                    />
                  </div>
                ) : null}

                {settlementOption === "revenue_sharing" ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-[#B8C2CC]">
                        Revenue Share (bps, e.g. 800 = 8%)
                      </label>
                      <Input
                        type="number"
                        value={revenueShareBps}
                        onChange={(e) => setRevenueShareBps(Number(e.target.value))}
                        className="mt-1 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#B8C2CC]">
                        Repayment Cap (₹)
                      </label>
                      <Input
                        type="number"
                        value={repaymentCap}
                        onChange={(e) => setRepaymentCap(Number(e.target.value))}
                        className="mt-1 font-mono"
                      />
                    </div>
                  </div>
                ) : null}

                <div>
                  <label className="text-xs text-[#B8C2CC]">
                    Financial Risk Disclosure Statement
                  </label>
                  <Textarea
                    value={riskDisclosure}
                    onChange={(e) => setRiskDisclosure(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div className="flex justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep(3)}>
                    Back
                  </Button>
                  <Button disabled={submitting} onClick={handleSubmit}>
                    <CheckCircle2 className="h-4 w-4" />
                    {submitting ? "Deploying Vault..." : "Submit Startup Proposal"}
                  </Button>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
