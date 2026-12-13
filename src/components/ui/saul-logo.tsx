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
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#B8C2CC]/35 bg-gradient-to-br from-[#17243A] via-[#0B1426] to-[#B8C2CC]/15 shadow-[0_0_24px_-8px_rgba(184,194,204,0.45)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L4.5 6V12.2C4.5 16.9 7.7 21.1 12 22.3C16.3 21.1 19.5 16.9 19.5 12.2V6L12 2.5Z"
            stroke="#B8C2CC"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.8 12.4L11 14.6L15.4 9.8"
            stroke="#F5F7FA"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span className="text-base font-bold tracking-wider text-[#F5F7FA]">
            SAUL
          </span>
          <span className="rounded border border-[#B8C2CC]/35 bg-[#17243A] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#B8C2CC]">
            Protocol
          </span>
        </div>
        {showTagline ? (
          <span className="mt-1 text-[11px] text-[#64748B]">
            Startup Accountability &amp; Unified Lending
          </span>
        ) : null}
      </div>
    </div>
  );
}
