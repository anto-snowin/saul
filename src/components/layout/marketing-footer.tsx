import React from "react";
import Link from "next/link";
import { SaulLogo } from "@/components/ui/saul-logo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#05070c] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <SaulLogo showTagline />
            <p className="max-w-md text-xs leading-relaxed text-slate-400">
              Fund Startups. Enforce Accountability. SAUL separates conditional initial
              financing from milestone-locked capital using segregated project vaults,
              budget-capped disbursements, and independent evaluator reviews.
            </p>
            <p className="inline-flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
              Prototype Notice: Uses mock stablecoins (sINR) &amp; simulated legal/equity settlement on Base Sepolia.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Protocol Portals
            </p>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/investor/dashboard" className="hover:text-emerald-300">
                  Investor Dashboard
                </Link>
              </li>
              <li>
                <Link href="/startup/dashboard" className="hover:text-emerald-300">
                  Startup Founder Portal
                </Link>
              </li>
              <li>
                <Link href="/evaluator/dashboard" className="hover:text-emerald-300">
                  Evaluator Assurance Desk
                </Link>
              </li>
              <li>
                <Link href="/admin/dashboard" className="hover:text-emerald-300">
                  Admin &amp; Multisig Controls
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Architecture &amp; Safety
            </p>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/how-it-works" className="hover:text-emerald-300">
                  Conditional Financing Model
                </Link>
              </li>
              <li>
                <Link href="/startups" className="hover:text-emerald-300">
                  Verified Startups Directory
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-emerald-300">
                  Wallet &amp; Demo Authentication
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SAUL Protocol — Startup Accountability &amp; Unified Lending.</p>
          <p className="font-mono">Base Sepolia Testnet • Non-Custodial Segregated Vault Prototype</p>
        </div>
      </div>
    </footer>
  );
}
