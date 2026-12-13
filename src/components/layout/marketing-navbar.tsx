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
    <header className="sticky top-0 z-40 border-b border-[#64748B]/25 bg-[#0B1426]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0">
          <SaulLogo />
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#B8C2CC] hover:text-[#F5F7FA] transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {activeRole ? (
            <Link
              href={portalHref}
              className="rounded-lg border border-[#B8C2CC]/35 bg-[#17243A] px-3 py-1.5 text-xs font-semibold text-[#F5F7FA] hover:border-[#F5F7FA]/60 transition-colors"
            >
              Open {activeRole} workspace
            </Link>
          ) : null}
          <WalletStatusControl />
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#64748B]/40 p-2 text-[#B8C2CC] hover:bg-[#17243A]"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-[#64748B]/30 bg-[#17243A] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#F5F7FA] hover:bg-[#0B1426]/60"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-[#64748B]/30">
              <WalletStatusControl />
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
