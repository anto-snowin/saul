"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpDown, Search } from "lucide-react";
import type { LedgerTransaction } from "@/types/saul";
import { formatDateTime, formatINR, shortenAddress } from "@/lib/utils";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VerificationBadge } from "@/components/ui/verification-badge";

export function TransactionTable({
  transactions,
}: {
  transactions: LedgerTransaction[];
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [sortAsc, setSortAsc] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (typeFilter !== "all" && tx.txType !== typeFilter) return false;
        if (!q) return true;
        return (
          tx.recipientLabel.toLowerCase().includes(q) ||
          tx.purpose.toLowerCase().includes(q) ||
          (tx.projectTitle ?? "").toLowerCase().includes(q) ||
          tx.txHash.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortAsc
          ? a.createdAt.localeCompare(b.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
      );
  }, [transactions, search, typeFilter, sortAsc]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by project, recipient, purpose, or tx hash..."
            className="pl-9"
          />
        </div>

        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="w-full sm:w-56"
        >
          <option value="all">All Transaction Types</option>
          <option value="DEPOSIT">Vault Deposits</option>
          <option value="COMMITMENT">Commitments</option>
          <option value="LOAN_DISBURSEMENT">Loan Disbursements</option>
          <option value="MILESTONE_RELEASE">Milestone Releases</option>
          <option value="REVENUE_REPAYMENT">Revenue Repayments</option>
          <option value="DEBT_FORGIVENESS">Debt Forgiveness</option>
          <option value="EQUITY_CONVERSION">Equity Conversions</option>
          <option value="REFUND">Investor Refunds</option>
          <option value="VAULT_PAUSE">Vault Pauses</option>
          <option value="RECOVERY">Misuse Recovery</option>
        </Select>

        <button
          type="button"
          onClick={() => setSortAsc((s) => !s)}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#64748B]/40 bg-[#0B1426] px-3 text-xs font-medium text-[#B8C2CC] hover:text-[#F5F7FA] cursor-pointer"
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
          {sortAsc ? "Oldest First" : "Newest First"}
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#64748B]/30 bg-[#17243A]/70">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#64748B]/25 bg-[#0B1426]/80 text-[11px] uppercase tracking-wider text-[#B8C2CC]">
            <tr>
              <th className="px-4 py-3">Type &amp; Status</th>
              <th className="px-4 py-3">Project / Recipient</th>
              <th className="px-4 py-3">Purpose</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3">Timestamp &amp; Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#64748B]/20">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No matching ledger transactions recorded yet.
                </td>
              </tr>
            ) : (
              filtered.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#17243A] transition-colors">
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="font-mono font-semibold text-[#F5F7FA]">
                      {tx.txType}
                    </div>
                    <Badge
                      variant={
                        tx.status === "confirmed"
                          ? "emerald"
                          : tx.status === "pending"
                            ? "amber"
                            : "rose"
                      }
                      className="mt-1"
                    >
                      {tx.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[#F5F7FA]">
                      {tx.projectTitle || "Protocol"}
                    </p>
                    <p className="text-[#B8C2CC]/75 mt-0.5">{tx.recipientLabel}</p>
                  </td>
                  <td className="px-4 py-3.5 max-w-xs text-[#B8C2CC]">
                    {tx.purpose}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-[#F5F7FA]">
                    {tx.amount > 0 ? `${formatINR(tx.amount)} ${tx.tokenSymbol}` : "—"}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <VerificationBadge tier={tx.verificationTier} />
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap font-mono text-[11px] text-[#B8C2CC]/75">
                    <div>{formatDateTime(tx.createdAt)}</div>
                    <div className="text-[#64748B] mt-0.5">
                      {shortenAddress(tx.txHash)}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

