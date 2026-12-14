"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { animate, createTimeline, stagger } from "animejs";
import type { UserRole } from "@/types/saul";

const ROLE_STAGE_COPY: Record<
  UserRole | "public",
  {
    code: string;
    label: string;
    layers: [string, string, string];
  }
> = {
  investor: {
    code: "VAULT-INV",
    label: "Escrow Isolation Engine",
    layers: ["Deposited sINR", "Milestone Lock", "Pro-Rata Refunds"],
  },
  founder: {
    code: "RUNWAY-FND",
    label: "Controlled Disbursement Stack",
    layers: ["₹2L Conditional", "Category Caps", "IPFS Evidence"],
  },
  evaluator: {
    code: "AUDIT-EVL",
    label: "Independent Verification Matrix",
    layers: ["Invoice Proof", "Milestone Gate", "Dispute Ruling"],
  },
  admin: {
    code: "GUARD-ADM",
    label: "Multisig Circuit-Breaker Lattice",
    layers: ["2/3 Quorum", "Role RBAC", "Emergency Pause"],
  },
  public: {
    code: "SAUL-CORE",
    label: "3D Spatial Vault Blueprint",
    layers: ["Segregated Vault", "Budget Caps", "Milestone Gates"],
  },
};

export function AnimePortalStage({
  role = "public",
  compact = false,
}: {
  role?: UserRole | "public";
  compact?: boolean;
}) {
  const pathname = usePathname() || "/";
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [exploded, setExploded] = useState(false);

  const meta = ROLE_STAGE_COPY[role];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const nodes = root.querySelectorAll("[data-anime-layer]");
    const dots = root.querySelectorAll("[data-anime-node]");
    const line = root.querySelector("[data-anime-beam]");

    const tl = createTimeline({
      defaults: { ease: "outExpo" },
    });

    tl.add(nodes, {
      translateY: [-10, 0],
      rotateX: [62, 54],
      rotateZ: [-38, -28],
      opacity: [0, 1],
      duration: 650,
      delay: stagger(80),
    });

    if (line) {
      tl.add(
        line,
        {
          scaleX: [0, 1],
          duration: 550,
        },
        "-=450",
      );
    }

    let idleAnim: ReturnType<typeof animate> | null = null;
    if (dots.length > 0) {
      idleAnim = animate(dots, {
        scale: [0.85, 1.35],
        opacity: [0.45, 1],
        duration: 1400,
        delay: stagger(160),
        loop: true,
        alternate: true,
        ease: "inOutSine",
      });
    }

    return () => {
      tl.revert();
      idleAnim?.revert();
    };
  }, [pathname, role]);

  const handleToggleExplode = () => {
    const next = !exploded;
    setExploded(next);

    const root = rootRef.current;
    if (!root) return;
    const layers = root.querySelectorAll("[data-anime-layer]");
    animate(layers, {
      translateZ: (_el: unknown, idx = 0) => (next ? (2 - idx) * 18 : 0),
      rotateX: next ? 46 : 54,
      rotateZ: next ? -18 : -28,
      duration: 520,
      delay: stagger(45),
      ease: "outBack(1.4)",
    });
  };

  if (compact) {
    return (
      <div
        ref={rootRef}
        onClick={handleToggleExplode}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleToggleExplode();
          }
        }}
        title="Click to inspect 3D vault layer stack"
        className="group relative flex items-center justify-between gap-3 rounded-xl border border-[#64748B]/30 bg-[#0B1426]/80 px-3 py-2.5 cursor-pointer hover:border-[#B8C2CC]/50 transition-colors"
      >
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#B8C2CC]">
            {meta.code} • 3D Core
          </p>
          <p className="text-[11px] font-medium text-[#F5F7FA] mt-0.5">
            {exploded ? "Inspecting Layers" : meta.label}
          </p>
        </div>

        {/* Isometric CSS-3D Vault Stack driven by anime.js */}
        <div
          className="relative h-10 w-12 shrink-0 flex items-center justify-center"
          style={{ perspective: "420px", transformStyle: "preserve-3d" }}
        >
          {meta.layers.map((layer, idx) => (
            <div
              key={layer}
              data-anime-layer
              className="absolute h-6 w-6 rounded-[4px] border border-[#F5F7FA]/55 bg-[#17243A]/90 shadow-sm"
              style={{
                top: `${4 + idx * 5}px`,
                transform: "rotateX(54deg) rotateZ(-28deg)",
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      onClick={handleToggleExplode}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleToggleExplode();
        }
      }}
      className="relative mb-6 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-[#64748B]/30 bg-[#17243A]/70 backdrop-blur-md px-5 py-4 cursor-pointer hover:border-[#B8C2CC]/45 transition-colors"
    >
      <div className="space-y-1.5 min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-[#F5F7FA]">
            [{meta.code}] {meta.label}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#B8C2CC]">
            <span
              data-anime-node
              className="h-1.5 w-1.5 rounded-full bg-[#F5F7FA]"
            />
            <span
              data-anime-node
              className="h-1.5 w-1.5 rounded-full bg-[#B8C2CC]"
            />
            <span
              data-anime-node
              className="h-1.5 w-1.5 rounded-full bg-[#64748B]"
            />
            Interactive 3D Stack (click to expand)
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[#B8C2CC]">
          {meta.layers.map((layer, i) => (
            <span
              key={layer}
              className="rounded-md border border-[#64748B]/35 bg-[#0B1426]/80 px-2 py-0.5"
            >
              0{i + 1} {layer}
            </span>
          ))}
        </div>

        <div className="h-[1px] w-full max-w-md bg-[#64748B]/25 overflow-hidden">
          <div
            data-anime-beam
            style={{ transformOrigin: "0% 50%" }}
            className="h-full w-full bg-gradient-to-r from-[#F5F7FA] via-[#B8C2CC] to-transparent"
          />
        </div>
      </div>

      {/* Isometric Interactive 3D Plate Architecture driven by anime.js */}
      <div
        className="relative h-16 w-20 shrink-0 flex items-center justify-center"
        style={{ perspective: "600px", transformStyle: "preserve-3d" }}
      >
        {meta.layers.map((layer, idx) => (
          <div
            key={layer}
            data-anime-layer
            className="absolute h-10 w-10 rounded-md border border-[#F5F7FA]/60 bg-gradient-to-br from-[#17243A] to-[#0B1426] shadow-lg"
            style={{
              top: `${6 + idx * 8}px`,
              transform: "rotateX(54deg) rotateZ(-28deg)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
