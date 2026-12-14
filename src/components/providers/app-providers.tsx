"use client";

import React, { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { RainbowKitProvider, darkTheme } from "@rainbow-me/rainbowkit";
import "@rainbow-me/rainbowkit/styles.css";
import { wagmiConfig } from "@/lib/blockchain/wagmi-config";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { Global3DBackdrop } from "@/components/vault/global-3d-backdrop";

const saulRainbowTheme = darkTheme({
  accentColor: "#B8C2CC",
  accentColorForeground: "#0B1426",
  borderRadius: "medium",
  fontStack: "system",
  overlayBlur: "small",
});

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={saulRainbowTheme} modalSize="compact">
          <AuthProvider>
            <ToastProvider>
              <Global3DBackdrop />
              <div className="relative z-10">{children}</div>
            </ToastProvider>
          </AuthProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
