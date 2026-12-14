"use client";

import React from "react";
import { useAccount, useChainId, useReadContract } from "wagmi";
import { formatUnits } from "viem";
import { Link2, ShieldCheck } from "lucide-react";
import {
  CONTRACT_ADDRESSES,
  hasLiveContractDeployment,
} from "@/lib/blockchain/wagmi-config";
import { MOCK_STABLECOIN_ABI } from "@/lib/blockchain/abis/saul-abis";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { shortenAddress } from "@/lib/utils";

export function ContractStatusCard() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const liveDeployed = hasLiveContractDeployment();

  const { data: onChainBalance } = useReadContract({
    address: CONTRACT_ADDRESSES.mockStablecoin as `0x${string}`,
    abi: MOCK_STABLECOIN_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {
      enabled: Boolean(liveDeployed && isConnected && address),
    },
  });

  return (
    <Card className="bg-[#17243A]/75 border-[#64748B]/30">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#B8C2CC]" />
            <CardTitle>Smart Contract &amp; Base Sepolia Binding</CardTitle>
          </div>
          <Badge variant={liveDeployed ? "emerald" : "amber"}>
            {liveDeployed ? "Live EVM Deployment" : "Simulated Prototype Ledger"}
          </Badge>
        </div>
        <CardDescription>
          Explicit separation: on-chain reads via wagmi/viem activate automatically once deployed contract addresses are configured in environment variables.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            ["ProjectRegistry.sol", CONTRACT_ADDRESSES.projectRegistry],
            ["InvestmentVault.sol", CONTRACT_ADDRESSES.vaultFactory],
            ["ConditionalLoan.sol", CONTRACT_ADDRESSES.conditionalLoan],
            ["DisbursementController.sol", CONTRACT_ADDRESSES.disbursementController],
            ["MilestoneManager.sol", CONTRACT_ADDRESSES.milestoneManager],
            ["GovernanceDispute.sol", CONTRACT_ADDRESSES.governanceDispute],
          ].map(([label, addr]) => (
            <div
              key={label}
              className="flex items-center justify-between rounded-lg border border-[#64748B]/25 bg-[#0B1426] px-3 py-2"
            >
              <span className="text-[#F5F7FA]">{label}</span>
              <span className="font-mono text-[#B8C2CC]/75">
                {liveDeployed ? shortenAddress(addr) : "Pending Deploy"}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#B8C2CC]" />
            Active Network: {chainId === 84532 ? "Base Sepolia (84532)" : `Chain ${chainId}`}
          </span>
          {liveDeployed && onChainBalance !== undefined ? (
            <span className="font-mono text-[#F5F7FA]">
              On-Chain sINR: {formatUnits(onChainBalance, 18)} sINR
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
