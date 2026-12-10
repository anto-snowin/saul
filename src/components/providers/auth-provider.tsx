"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { UserProfile, UserRole } from "@/types/saul";

interface AuthContextValue {
  user: UserProfile | null;
  activeRole: UserRole | null;
  loading: boolean;
  refreshSession: () => Promise<void>;
  signInAsDemo: (userId: string, role?: UserRole) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated: boolean;
          user: UserProfile | null;
          activeRole: UserRole | null;
        };
        setUser(data.user);
        setActiveRole(data.activeRole);
      } else {
        setUser(null);
        setActiveRole(null);
      }
    } catch {
      setUser(null);
      setActiveRole(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const data = (await res.json()) as {
            authenticated: boolean;
            user: UserProfile | null;
            activeRole: UserRole | null;
          };
          if (!active) return;
          setUser(data.user);
          setActiveRole(data.activeRole);
        } else {
          setUser(null);
          setActiveRole(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setActiveRole(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const signInAsDemo = useCallback(
    async (userId: string, role?: UserRole): Promise<boolean> => {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "demo", userId, role }),
      });
      if (!res.ok) return false;
      await refreshSession();
      return true;
    },
    [refreshSession],
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setActiveRole(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, activeRole, loading, refreshSession, signInAsDemo, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
