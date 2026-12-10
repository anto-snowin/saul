"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { SaulLogo } from "@/components/ui/saul-logo";
import { WalletStatusControl } from "@/components/wallet/wallet-connect-button";
import { useAuth } from "@/components/providers/auth-provider";

const NAV_LINKS = [
  { label: "Startups", href: "/startups" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Investor Portal", href: "/investor/dashboard" },
  { label: "Startup Portal", href: "/startup/dashboard" },
  { label: "Evaluator", href: "/evaluator/dashboard" },
];

export function MarketingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { activeRole } = useAuth();

  const portalHref =
    activeRole === "founder"
      ? "/startup/dashboard"
      : activeRole === "evaluator"
        ? "/evaluator/dashboard"
        : activeRole === "admin"
          ? "/admin/dashboard"
          : "/investor/dashboard";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070a10]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0">
          <SaulLogo />
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-300 hover:text-emerald-300 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {activeRole ? (
            <Link
              href={portalHref}
              className="rounded-lg border border-lime-400/30 bg-lime-400/10 px-3 py-1.5 text-xs font-semibold text-lime-300 hover:bg-lime-400/20 transition-colors"
            >
              Open {activeRole} workspace
            </Link>
          ) : null}
          <WalletStatusControl />
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex lg:hidden items-center justify-center rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-slate-800 bg-[#0a0f1a] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-800">
              <WalletStatusControl />
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
