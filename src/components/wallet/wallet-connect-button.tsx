"use client";

import React, { useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Wallet, Shield, ChevronDown, LogOut, Copy, Check } from "lucide-react";
import { useAccount, useChainId } from "wagmi";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { shortenAddress } from "@/lib/utils";
import Link from "next/link";

export function WalletStatusControl() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { user, activeRole, logout } = useAuth();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const displayAddress = address || user?.walletAddress;
  const networkLabel =
    chainId === 84532
      ? "Base Sepolia"
      : chainId === 31337
        ? "Hardhat Local"
        : "Base Sepolia (Sim)";

  const copyAddr = () => {
    if (!displayAddress) return;
    void navigator.clipboard.writeText(displayAddress);
    setCopied(true);
    toast({
      title: "Wallet address copied",
      description: shortenAddress(displayAddress),
      variant: "info",
    });
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="relative flex items-center gap-2">
      <Badge variant="emerald" className="hidden sm:inline-flex">
        <span className="h-1.5 w-1.5 rounded-full bg-[#F5F7FA] animate-pulse" />
        {networkLabel}
      </Badge>

      <ConnectButton.Custom>
        {({
          account,
          chain,
          openAccountModal,
          openChainModal,
          openConnectModal,
          mounted,
        }) => {
          const ready = mounted;
          const connected = ready && account && chain;

          if (connected) {
            return (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={openChainModal}
                  className="hidden md:inline-flex font-mono text-xs"
                >
                  {chain.name}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={openAccountModal}
                  className="font-mono text-xs"
                >
                  <Wallet className="h-3.5 w-3.5 text-[#B8C2CC]" />
                  {account.displayName}
                </Button>
              </div>
            );
          }

          if (user) {
            return (
              <div className="relative">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="font-mono text-xs"
                >
                  <Shield className="h-3.5 w-3.5 text-[#F5F7FA]" />
                  <span>{shortenAddress(user.walletAddress)}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#B8C2CC]" />
                </Button>
                {menuOpen ? (
                  <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#64748B]/40 bg-[#0B1426] p-3 shadow-2xl z-50">
                    <div className="border-b border-[#64748B]/25 pb-2.5">
                      <p className="text-xs font-semibold text-[#F5F7FA]">
                        {user.fullName}
                      </p>
                      <p className="text-[11px] uppercase tracking-wider text-[#B8C2CC] mt-0.5">
                        Role: {activeRole}
                      </p>
                      <button
                        type="button"
                        onClick={copyAddr}
                        className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-[#64748B] hover:text-[#F5F7FA]"
                      >
                        {shortenAddress(user.walletAddress)}
                        {copied ? (
                          <Check className="h-3 w-3 text-[#F5F7FA]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                    <div className="mt-2.5 flex flex-col gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setMenuOpen(false);
                          openConnectModal();
                        }}
                        className="w-full justify-start"
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        Connect Browser Wallet
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          setMenuOpen(false);
                          await logout();
                          toast({
                            title: "Signed out",
                            description: "Your SAUL session cookie has been cleared.",
                            variant: "info",
                          });
                        }}
                        className="w-full justify-start text-rose-300 hover:text-rose-200"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          }

          return (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={openConnectModal}
              >
                <Wallet className="h-3.5 w-3.5 text-[#B8C2CC]" />
                {isConnected ? shortenAddress(address) : "Connect Wallet"}
              </Button>
              <Link href="/login">
                <Button type="button" size="sm" variant="default">
                  Sign In
                </Button>
              </Link>
            </div>
          );
        }}
      </ConnectButton.Custom>
    </div>
  );
}
