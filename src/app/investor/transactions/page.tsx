"use client";

import React from "react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useSaulState } from "@/hooks/use-saul-state";
import { TransactionTable } from "@/components/transactions/transaction-table";

export default function InvestorTransactionsPage() {
  const { transactions, notifications, markAllNotificationsRead } = useSaulState();

  return (
    <PortalShell
      requiredRole="investor"
      title="Protocol Transaction History"
      subtitle="Full immutable audit trail of deposits, commitments, disbursements, milestone releases, and refunds."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <TransactionTable transactions={transactions} />
    </PortalShell>
  );
}
