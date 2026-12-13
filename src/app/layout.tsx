import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SAUL — Startup Accountability & Unified Lending",
  description:
    "Fund Startups. Enforce Accountability. Programmable startup investment vaults, conditional initial financing, and milestone-verified capital release on Base Sepolia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#0B1426] font-sans text-[#F5F7FA] antialiased selection:bg-[#B8C2CC]/25 selection:text-[#F5F7FA]">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
