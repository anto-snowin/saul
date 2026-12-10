"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AuditLogEntry,
  LedgerTransaction,
  NotificationItem,
  ProtocolConfig,
  StartupProject,
  UserProfile,
  UserRole,
} from "@/types/saul";

export interface DemoAccountRow {
  id: string;
  fullName: string;
  email: string;
  organization: string;
  roles: UserRole[];
  walletAddress: string;
}

export interface SaulStatePayload {
  protocolConfig: ProtocolConfig | null;
  projects: StartupProject[];
  transactions: LedgerTransaction[];
  notifications: NotificationItem[];
  demoDirectory: DemoAccountRow[];
  users: UserProfile[];
  auditLogs: AuditLogEntry[];
}

export function useSaulState() {
  const [data, setData] = useState<SaulStatePayload>({
    protocolConfig: null,
    projects: [],
    transactions: [],
    notifications: [],
    demoDirectory: [],
    users: [],
    auditLogs: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load protocol state");
      const json = (await res.json()) as SaulStatePayload;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "State loading failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/state", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) throw new Error("Failed to load protocol state");
        const json = (await res.json()) as SaulStatePayload;
        if (!active) return;
        setData(json);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "State loading failed");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await reload();
  }, [reload]);

  return {
    ...data,
    loading,
    error,
    reload,
    markAllNotificationsRead,
  };
}

