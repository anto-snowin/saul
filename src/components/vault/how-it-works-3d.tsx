"use client";

import React, { useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "framer-motion";
import {
  Vault3DScene,
  VAULT_STAGES,
  type VaultStageIndex,
} from "@/components/vault/vault-3d-scene";
import { VaultSimulator } from "@/components/marketing/vault-simulator";

export function HowItWorks3DShowcase() {
  const [stage, setStage] = useState<VaultStageIndex>(0);
  const [scrollVal, setScrollVal] = useState(0);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: boxRef,
    offset: ["start end", "end start"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setScrollVal(v);
  });

  return (
    <div ref={boxRef} className="space-y-10">
      <div className="grid gap-6 lg:grid-cols-12 items-center rounded-2xl border border-[#64748B]/30 bg-[#17243A]/45 p-4 sm:p-6">
        <div className="lg:col-span-8">
          <Vault3DScene
            activeStage={stage}
            onSelectStage={setStage}
            scrollProgress={scrollVal}
          />
        </div>
        <div className="lg:col-span-4 space-y-3 border-t lg:border-t-0 lg:border-l border-[#64748B]/25 pt-4 lg:pt-0 lg:pl-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8C2CC]">
            Interactive Architecture Explorer
          </p>
          <div className="space-y-2">
            {VAULT_STAGES.map((item) => {
              const active = item.id === stage;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStage(item.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[#F5F7FA]/55 bg-[#0B1426] text-[#F5F7FA]"
                      : "border-[#64748B]/25 bg-[#0B1426]/45 text-[#B8C2CC]/75 hover:border-[#B8C2CC]/45 hover:text-[#F5F7FA]"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span>
                      [{item.code}] {item.label}
                    </span>
                    <span className="text-[#F5F7FA]">{item.amount}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-85">
                    {item.caption}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <VaultSimulator />
    </div>
  );
}
