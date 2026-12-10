import React from "react";
import { cn } from "@/lib/utils";

export function SaulLogo({
  className,
  showTagline = false,
}: {
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/20 via-[#0d131f] to-lime-400/15 shadow-[0_0_24px_-6px_rgba(16,185,129,0.55)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L4.5 6V12.2C4.5 16.9 7.7 21.1 12 22.3C16.3 21.1 19.5 16.9 19.5 12.2V6L12 2.5Z"
            stroke="#10b981"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.8 12.4L11 14.6L15.4 9.8"
            stroke="#a3e635"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span className="text-base font-bold tracking-wider text-white">
            SAUL
          </span>
          <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
            Protocol
          </span>
        </div>
        {showTagline ? (
          <span className="mt-1 text-[11px] text-slate-400">
            Startup Accountability &amp; Unified Lending
          </span>
        ) : null}
      </div>
    </div>
  );
}
