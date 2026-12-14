"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useScroll, useSpring } from "framer-motion";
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
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { activeRole } = useAuth();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const portalHref =
    activeRole === "founder"
      ? "/startup/dashboard"
      : activeRole === "evaluator"
        ? "/evaluator/dashboard"
        : activeRole === "admin"
          ? "/admin/dashboard"
          : "/investor/dashboard";

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-300 border-b ${
        scrolled
          ? "border-[#B8C2CC]/25 bg-[#0B1426]/95 shadow-lg shadow-black/30"
          : "border-[#64748B]/20 bg-[#0B1426]/80"
      } backdrop-blur-xl`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0">
          <SaulLogo />
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 text-sm font-medium transition-colors ${
                  active
                    ? "text-[#F5F7FA]"
                    : "text-[#B8C2CC] hover:text-[#F5F7FA]"
                }`}
              >
                {item.label}
                {active ? (
                  <motion.span
                    layoutId="saul-nav-underline"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#F5F7FA]"
                  />
                ) : null}
              </Link>
            );
          })}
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
      {/* Live Scroll Telemetry Rail */}
      <motion.div
        style={{ scaleX, transformOrigin: "0% 50%" }}
        className="pointer-events-none h-[2px] w-full bg-gradient-to-r from-[#64748B] via-[#B8C2CC] to-[#F5F7FA]"
      />
    </header>
  );
}
