"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileText,
  FolderKanban,
  Gavel,
  Landmark,
  Layers,
  LayoutDashboard,
  Lock,
  Menu,
  Receipt,
  Scale,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  Vault,
  Wallet,
  X,
} from "lucide-react";
import type { NotificationItem, UserRole } from "@/types/saul";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { SaulLogo } from "@/components/ui/saul-logo";
import { WalletStatusControl } from "@/components/wallet/wallet-connect-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime, formatINR } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_NAVS: Record<UserRole, NavItem[]> = {
  investor: [
    { label: "Overview", href: "/investor/dashboard", icon: LayoutDashboard },
    { label: "Discover Startups", href: "/investor/startups", icon: Compass },
    { label: "My Investments", href: "/investor/investments", icon: Wallet },
    { label: "Investment Vaults", href: "/investor/vaults", icon: Vault },
    { label: "Milestones", href: "/investor/milestones", icon: Layers },
    { label: "Governance", href: "/investor/governance", icon: Gavel },
    { label: "Transactions", href: "/investor/transactions", icon: Receipt },
    { label: "Disputes", href: "/investor/disputes", icon: ShieldAlert },
    { label: "Settings", href: "/investor/settings", icon: Settings },
  ],
  founder: [
    { label: "Overview", href: "/startup/dashboard", icon: LayoutDashboard },
    { label: "My Project", href: "/startup/project", icon: Building2 },
    { label: "Funding Requests", href: "/startup/funding", icon: FolderKanban },
    { label: "Conditional Financing", href: "/startup/financing", icon: Landmark },
    { label: "Expense Management", href: "/startup/expenses", icon: Receipt },
    { label: "Milestones", href: "/startup/milestones", icon: Layers },
    { label: "Evidence Submissions", href: "/startup/evidence", icon: FileText },
    { label: "Settlement", href: "/startup/settlement", icon: Scale },
    { label: "Disputes", href: "/startup/disputes", icon: ShieldAlert },
    { label: "Settings", href: "/startup/settings", icon: Settings },
  ],
  evaluator: [
    { label: "Overview", href: "/evaluator/dashboard", icon: LayoutDashboard },
    { label: "Pending Verification", href: "/evaluator/verification", icon: ShieldCheck },
    { label: "Reviews & Expenses", href: "/evaluator/reviews", icon: FileCheck2 },
    { label: "Disputes & Inquiries", href: "/evaluator/disputes", icon: AlertTriangle },
  ],
  admin: [
    { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Users & Roles", href: "/admin/users", icon: Users },
    { label: "Startups & Vaults", href: "/admin/projects", icon: Activity },
    { label: "Protocol Settings", href: "/admin/settings", icon: Lock },
  ],
};

const QUICK_PERSONA_FOR_ROLE: Record<
  UserRole,
  { id: string; label: string }
> = {
  investor: { id: "inv-01", label: "Arjun Mehta (Investor)" },
  founder: { id: "fnd-01", label: "Dr. Aditi Sharma (MediCore Founder)" },
  evaluator: { id: "evl-01", label: "Rajesh Subramanian (Evaluator)" },
  admin: { id: "adm-01", label: "Vikramaditya Sen (Admin Multisig)" },
};

export function PortalShell({
  requiredRole,
  title,
  subtitle,
  notifications = [],
  onMarkNotificationsRead,
  children,
}: {
  requiredRole: UserRole;
  title: string;
  subtitle?: string;
  notifications?: NotificationItem[];
  onMarkNotificationsRead?: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, activeRole, loading, signInAsDemo } = useAuth();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems = ROLE_NAVS[requiredRole];
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const hasAccess = Boolean(user && activeRole === requiredRole);

  const handleQuickSwitch = async () => {
    const persona = QUICK_PERSONA_FOR_ROLE[requiredRole];
    const ok = await signInAsDemo(persona.id, requiredRole);
    if (ok) {
      toast({
        title: `Switched to ${persona.label}`,
        description: "Authenticated via server-signed HTTP-only session cookie.",
        variant: "success",
      });
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex bg-[#070a10] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#080c15]">
        <div className="flex h-16 items-center px-5 border-b border-slate-800/80">
          <Link href="/">
            <SaulLogo />
          </Link>
        </div>

        <div className="px-4 py-3 border-b border-slate-800/60">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Portal Workspace
            </span>
            <Badge variant="emerald" className="capitalize">
              {requiredRole}
            </Badge>
          </div>
          {user ? (
            <div className="mt-2">
              <p className="text-xs font-semibold text-white truncate">
                {user.fullName}
              </p>
              {activeRole === "investor" ? (
                <p className="mt-0.5 font-mono text-[11px] text-lime-300">
                  Wallet Balance: {formatINR(user.mockStablecoinBalance)} sINR
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-slate-400 truncate">
                  {user.organization}
                </p>
              )}
            </div>
          ) : null}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== `/${requiredRole}/dashboard` &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-3 space-y-2">
          <p className="px-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Switch Portal
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(["investor", "founder", "evaluator", "admin"] as UserRole[]).map(
              (role) => {
                const dest =
                  role === "founder"
                    ? "/startup/dashboard"
                    : `/${role}/dashboard`;
                return (
                  <Link
                    key={role}
                    href={dest}
                    className={`rounded-lg border px-2 py-1.5 text-center text-[11px] font-medium capitalize transition-colors ${
                      requiredRole === role
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {role}
                  </Link>
                );
              },
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#080c15] border-r border-slate-800">
            <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800">
              <SaulLogo />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070a10]/90 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800"
              aria-label="Open portal navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-white truncate">
                {title}
              </h1>
              {subtitle ? (
                <p className="hidden sm:block text-xs text-slate-400 truncate">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge variant="amber" className="hidden xl:inline-flex">
              Simulated Demo Ledger
            </Badge>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg border border-slate-800 bg-[#0c1320] p-2 text-slate-300 hover:border-slate-700 hover:text-white cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-slate-950">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {notifOpen ? (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-700/80 bg-[#0c1320] p-3 shadow-2xl z-50">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-semibold text-white">
                      Protocol Notifications
                    </span>
                    {onMarkNotificationsRead && unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationsRead()}
                        className="text-[11px] text-emerald-400 hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    ) : null}
                  </div>
                  <div className="mt-2 max-h-64 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        No notifications for this account.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-2.5 text-xs ${
                            n.isRead
                              ? "border-slate-800 bg-slate-900/40 text-slate-400"
                              : "border-emerald-500/30 bg-emerald-500/5 text-slate-200"
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-1 text-[11px] opacity-85">
                            {n.message}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-slate-500">
                            {formatDateTime(n.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <WalletStatusControl />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 rounded-2xl bg-slate-800/40 animate-pulse" />
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="h-32 rounded-2xl bg-slate-800/40 animate-pulse" />
                <div className="h-32 rounded-2xl bg-slate-800/40 animate-pulse" />
                <div className="h-32 rounded-2xl bg-slate-800/40 animate-pulse" />
              </div>
            </div>
          ) : !hasAccess ? (
            <Card className="mx-auto max-w-xl border-amber-500/30 bg-[#0c1320] p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-white">
                {user
                  ? `Switch to ${requiredRole.toUpperCase()} Role to Execute Actions`
                  : `${requiredRole.toUpperCase()} Authentication Required`}
              </h2>
              <p className="text-sm text-slate-400">
                {user
                  ? `You are currently signed in as ${user.fullName} (${activeRole}). SAUL enforces strict server-side RBAC on every mutation.`
                  : "Sign in via Web3 wallet signature, email, or select the instant demo persona for this workspace."}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button onClick={handleQuickSwitch}>
                  <CheckCircle2 className="h-4 w-4" />
                  Demo Sign-In as {QUICK_PERSONA_FOR_ROLE[requiredRole].label}
                </Button>
                <Link href="/login">
                  <Button variant="outline">Open Full Login Page</Button>
                </Link>
              </div>
            </Card>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}

