import React from "react";
import Link from "next/link";
import { SaulLogo } from "@/components/ui/saul-logo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-[#64748B]/25 bg-[#081020] py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <SaulLogo showTagline />
            <p className="max-w-md text-xs leading-relaxed text-[#B8C2CC]/80">
              Fund Startups. Enforce Accountability. SAUL separates conditional initial
              financing from milestone-locked capital using segregated project vaults,
              budget-capped disbursements, and independent evaluator reviews.
            </p>
            <p className="inline-flex items-center gap-2 rounded-md border border-[#64748B]/40 bg-[#17243A] px-2.5 py-1 text-[11px] font-medium text-[#B8C2CC]">
              Prototype Notice: Uses mock stablecoins (sINR) &amp; simulated legal/equity settlement on Base Sepolia.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
              Protocol Portals
            </p>
            <ul className="space-y-2 text-sm text-[#B8C2CC]/80">
              <li>
                <Link href="/investor/dashboard" className="hover:text-[#F5F7FA]">
                  Investor Dashboard
                </Link>
              </li>
              <li>
                <Link href="/startup/dashboard" className="hover:text-[#F5F7FA]">
                  Startup Founder Portal
                </Link>
              </li>
              <li>
                <Link href="/evaluator/dashboard" className="hover:text-[#F5F7FA]">
                  Evaluator Assurance Desk
                </Link>
              </li>
              <li>
                <Link href="/admin/dashboard" className="hover:text-[#F5F7FA]">
                  Admin &amp; Multisig Controls
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
              Architecture &amp; Safety
            </p>
            <ul className="space-y-2 text-sm text-[#B8C2CC]/80">
              <li>
                <Link href="/how-it-works" className="hover:text-[#F5F7FA]">
                  Conditional Financing Model
                </Link>
              </li>
              <li>
                <Link href="/startups" className="hover:text-[#F5F7FA]">
                  Verified Startups Directory
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#F5F7FA]">
                  Wallet &amp; Demo Authentication
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#64748B]/25 pt-6 text-xs text-[#64748B]">
          <p>© {new Date().getFullYear()} SAUL Protocol — Startup Accountability &amp; Unified Lending.</p>
          <p className="font-mono">Base Sepolia Testnet • Non-Custodial Segregated Vault Prototype</p>
        </div>
      </div>
    </footer>
  );
}
