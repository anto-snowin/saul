"use client";

import React, { useState } from "react";
import {
  Vault3DScene,
  type VaultStageIndex,
} from "@/components/vault/vault-3d-scene";

export function HowItWorks3DShowcase() {
  const [stage, setStage] = useState<VaultStageIndex>(0);

  return (
    <div className="rounded-2xl border border-[#64748B]/30 bg-[#17243A]/45 p-4 sm:p-6">
      <Vault3DScene activeStage={stage} onSelectStage={setStage} />
    </div>
  );
}
