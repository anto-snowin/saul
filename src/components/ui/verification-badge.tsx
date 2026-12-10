import React from "react";
import { ShieldCheck, FileCheck2, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ProjectStatus, VerificationTier } from "@/types/saul";

export function VerificationBadge({ tier }: { tier: VerificationTier }) {
  switch (tier) {
    case "on_chain_verified":
      return (
        <Badge variant="emerald" title="Recorded in vault / EVM ledger">
          <ShieldCheck className="h-3.5 w-3.5" />
          On-Chain Verified
        </Badge>
      );
    case "evaluator_verified":
      return (
        <Badge variant="sky" title="Independently verified by SAUL evaluator">
          <FileCheck2 className="h-3.5 w-3.5" />
          Evaluator Verified
        </Badge>
      );
    case "unverified_submission":
      return (
        <Badge variant="amber" title="Founder-submitted; awaiting verification">
          <AlertCircle className="h-3.5 w-3.5" />
          Unverified Submission
        </Badge>
      );
  }
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  switch (status) {
    case "funding":
      return <Badge variant="sky">Funding Open</Badge>;
    case "active":
      return <Badge variant="emerald">Active Execution</Badge>;
    case "awaiting_verification":
      return <Badge variant="amber">Awaiting Verification</Badge>;
    case "milestone_completed":
      return <Badge variant="lime">Milestone Verified</Badge>;
    case "under_investigation":
      return <Badge variant="rose">Under Investigation</Badge>;
    case "completed":
      return <Badge variant="lime">Completed &amp; Settled</Badge>;
    case "genuine_failure":
      return <Badge variant="slate">Genuine Failure (Refunded)</Badge>;
    case "misuse_confirmed":
      return <Badge variant="rose">Misuse Confirmed</Badge>;
    default:
      return <Badge variant="slate">Draft</Badge>;
  }
}
