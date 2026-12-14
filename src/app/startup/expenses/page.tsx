"use client";

import React, { useMemo, useState } from "react";
import { Plus, Send, ShieldAlert } from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { formatDateTime, formatINR, shortenAddress } from "@/lib/utils";

export default function StartupExpensesPage() {
  const { user } = useAuth();
  const { projects, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const project = useMemo(
    () => projects.find((p) => p.founderId === user?.id) ?? projects[0] ?? null,
    [projects, user],
  );

  // Disbursement form state
  const [budgetId, setBudgetId] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [amount, setAmount] = useState("20000");
  const [purpose, setPurpose] = useState("");
  const [invoiceRef, setInvoiceRef] = useState("INV-2026-105");
  const [idempotencyKey, setIdempotencyKey] = useState("disb-key-105");

  // New recipient form state
  const [recName, setRecName] = useState("");
  const [recWallet, setRecWallet] = useState("0x9999000000000000000000000000000000001234");
  const [recCategory, setRecCategory] = useState("Developer payments");
  const [recMax, setRecMax] = useState("40000");
  const [submitting, setSubmitting] = useState(false);

  const selectedBudgetId = budgetId || project?.budgets[0]?.id || "";
  const selectedRecipientId =
    recipientId || project?.approvedRecipients[0]?.id || "";

  const handleDisburse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/financing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request_disbursement",
          projectId: project.id,
          budgetId: selectedBudgetId,
          recipientId: selectedRecipientId,
          amount: Number(amount),
          purpose,
          invoiceReference: invoiceRef,
          idempotencyKey,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Disbursement blocked");
      await reload();
      setPurpose("");
      setIdempotencyKey(`disb-key-${Date.now().toString().slice(-6)}`);
      toast({
        title: "Controlled Disbursement Executed",
        description: "Funds transferred to approved recipient; awaiting evaluator invoice verification.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Disbursement Blocked by Controller",
        description: err instanceof Error ? err.message : "Rejected",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddRecipient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/financing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_recipient",
          projectId: project.id,
          recipientName: recName,
          walletAddress: recWallet,
          allowedCategory: recCategory,
          maxAllocation: Number(recMax),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to add recipient");
      await reload();
      setRecName("");
      toast({
        title: "Approved Recipient Added",
        description: `${recName} whitelisted for ${recCategory}.`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Whitelist Error",
        description: err instanceof Error ? err.message : "Failed",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      requiredRole="founder"
      title="Controlled Expense & Disbursement Manager"
      subtitle="Enforces category budget caps, approved recipient whitelists, and duplicate-payment prevention."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      {!project ? null : (
        <div className="space-y-6">
          {project.vault.isPaused ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-center gap-3 text-xs text-rose-200">
              <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0" />
              <span>
                Vault paused ({project.vault.pauseReason}). New disbursements are automatically rejected by DisbursementController.
              </span>
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Request Disbursement Form */}
            <Card className="bg-[#17243A]/75">
              <CardHeader>
                <CardTitle>Execute Authorized Disbursement</CardTitle>
                <CardDescription>
                  Requests exceeding category caps, unapproved vendors, or duplicate keys are blocked.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleDisburse} className="space-y-3">
                  <div>
                    <label className="text-xs text-[#B8C2CC]">Budget Category</label>
                    <Select
                      value={selectedBudgetId}
                      onChange={(e) => setBudgetId(e.target.value)}
                      className="mt-1"
                    >
                      {project.budgets.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.category} (Remaining:{" "}
                          {formatINR(b.allocatedAmount - b.spentAmount)})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Approved Recipient
                    </label>
                    <Select
                      value={selectedRecipientId}
                      onChange={(e) => setRecipientId(e.target.value)}
                      className="mt-1"
                    >
                      {project.approvedRecipients.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.recipientName} — {r.allowedCategory}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-[#B8C2CC]">Amount (₹)</label>
                      <Input
                        type="number"
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="mt-1 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#B8C2CC]">
                        Invoice Reference
                      </label>
                      <Input
                        required
                        value={invoiceRef}
                        onChange={(e) => setInvoiceRef(e.target.value)}
                        className="mt-1 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-[#B8C2CC]">Purpose / Deliverable</label>
                    <Input
                      required
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      placeholder="e.g. Sprint 2 DICOM inference optimization"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Idempotency Key (Prevents Duplicate Payouts)
                    </label>
                    <Input
                      required
                      value={idempotencyKey}
                      onChange={(e) => setIdempotencyKey(e.target.value)}
                      className="mt-1 font-mono text-xs"
                    />
                  </div>

                  <Button type="submit" disabled={submitting} className="w-full">
                    <Send className="h-4 w-4" />
                    Execute Controlled Disbursement
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Register Approved Recipient */}
            <Card className="bg-[#17243A]/75">
              <CardHeader>
                <CardTitle>Register Approved Vendor / Recipient</CardTitle>
                <CardDescription>
                  Bind vendor wallet address to an approved spending category
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddRecipient} className="space-y-3">
                  <div>
                    <label className="text-xs text-[#B8C2CC]">Recipient Name</label>
                    <Input
                      required
                      value={recName}
                      onChange={(e) => setRecName(e.target.value)}
                      placeholder="e.g. CloudScale GPU India"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#B8C2CC]">
                      Recipient Wallet Address
                    </label>
                    <Input
                      required
                      value={recWallet}
                      onChange={(e) => setRecWallet(e.target.value)}
                      className="mt-1 font-mono text-xs"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-[#B8C2CC]">
                        Allowed Category
                      </label>
                      <Select
                        value={recCategory}
                        onChange={(e) => setRecCategory(e.target.value)}
                        className="mt-1"
                      >
                        {project.budgets.map((b) => (
                          <option key={b.id} value={b.category}>
                            {b.category}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs text-[#B8C2CC]">
                        Max Allocation (₹)
                      </label>
                      <Input
                        type="number"
                        required
                        value={recMax}
                        onChange={(e) => setRecMax(e.target.value)}
                        className="mt-1 font-mono"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={submitting}
                    className="w-full"
                  >
                    <Plus className="h-4 w-4" />
                    Add to Approved Whitelist
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Recorded Disbursements */}
          <Card className="bg-[#17243A]/75">
            <CardHeader>
              <CardTitle>Recorded Loan Disbursements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {project.disbursements.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4 text-center">
                  No disbursements executed yet.
                </p>
              ) : (
                project.disbursements.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-[#64748B]/30 bg-[#0B1426] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#F5F7FA]">
                        {d.recipientName} • {d.category}
                      </p>
                      <p className="text-[#B8C2CC]/75 mt-0.5">
                        {d.purpose} (Invoice: {d.invoiceReference})
                      </p>
                      <p className="font-mono text-[11px] text-[#64748B] mt-1">
                        {formatDateTime(d.disbursedAt)} • {shortenAddress(d.txHash)}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="font-mono text-base font-bold text-[#F5F7FA]">
                        {formatINR(d.amount)}
                      </p>
                      <VerificationBadge tier={d.verificationTier} />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
