"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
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
import { AnimePortalStage } from "@/components/vault/anime-spatial-stage";
import { PageElementTransition } from "@/components/providers/page-transition-layer";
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
    <div className="min-h-screen flex bg-[#0B1426]/65 text-[#F5F7FA]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#64748B]/25 bg-[#0E182D]/85 backdrop-blur-xl">
        <div className="flex h-16 items-center px-5 border-b border-[#64748B]/25">
          <Link href="/">
            <SaulLogo />
          </Link>
        </div>

        <div className="px-4 py-3 border-b border-[#64748B]/20">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
              Portal Workspace
            </span>
            <Badge variant="emerald" className="capitalize">
              {requiredRole}
            </Badge>
          </div>
          {user ? (
            <div className="mt-2">
              <p className="text-xs font-semibold text-[#F5F7FA] truncate">
                {user.fullName}
              </p>
              {activeRole === "investor" ? (
                <p className="mt-0.5 font-mono text-[11px] text-[#B8C2CC]">
                  Wallet Balance: {formatINR(user.mockStablecoinBalance)} sINR
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-[#64748B] truncate">
                  {user.organization}
                </p>
              )}
            </div>
          ) : null}
          <div className="mt-3">
            <AnimePortalStage role={requiredRole} compact />
          </div>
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
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "text-[#F5F7FA]"
                    : "text-[#B8C2CC]/75 hover:bg-[#17243A]/60 hover:text-[#F5F7FA]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId={`portal-nav-${requiredRole}`}
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-[#B8C2CC]/35 bg-[#17243A] -z-10"
                  />
                ) : null}
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#64748B]/25 p-3 space-y-2">
          <p className="px-2 font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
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
                        ? "border-[#B8C2CC]/50 bg-[#17243A] text-[#F5F7FA]"
                        : "border-[#64748B]/30 text-[#B8C2CC]/75 hover:text-[#F5F7FA]"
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
      <AnimatePresence>
        {sidebarOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/70"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex w-72 flex-col bg-[#0E182D] border-r border-[#64748B]/30"
            >
              <div className="flex h-16 items-center justify-between px-4 border-b border-[#64748B]/25">
                <SaulLogo />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1.5 text-[#B8C2CC] hover:bg-[#17243A]"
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
                          ? "bg-[#17243A] text-[#F5F7FA] border border-[#B8C2CC]/35"
                          : "text-[#B8C2CC]/75 hover:bg-[#17243A]/60 hover:text-[#F5F7FA]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#64748B]/25 bg-[#0B1426]/90 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-[#64748B]/40 p-2 text-[#B8C2CC] hover:bg-[#17243A]"
              aria-label="Open portal navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#F5F7FA] truncate">
                {title}
              </h1>
              {subtitle ? (
                <p className="hidden sm:block text-xs text-[#64748B] truncate">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge variant="slate" className="hidden xl:inline-flex">
              Simulated Demo Ledger
            </Badge>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg border border-[#64748B]/40 bg-[#17243A] p-2 text-[#B8C2CC] hover:border-[#B8C2CC] hover:text-[#F5F7FA] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F5F7FA] text-[10px] font-bold text-[#0B1426]">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              <AnimatePresence>
                {notifOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#64748B]/45 bg-[#17243A] p-3 shadow-2xl z-50"
                  >
                    <div className="flex items-center justify-between border-b border-[#64748B]/30 pb-2">
                      <span className="text-xs font-semibold text-[#F5F7FA]">
                        Protocol Notifications
                      </span>
                      {onMarkNotificationsRead && unreadCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => onMarkNotificationsRead()}
                          className="text-[11px] text-[#F5F7FA] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      ) : null}
                    </div>
                    <div className="mt-2 max-h-64 overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#64748B]">
                          No notifications for this account.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-xl border p-2.5 text-xs ${
                              n.isRead
                                ? "border-[#64748B]/25 bg-[#0B1426]/60 text-[#64748B]"
                                : "border-[#B8C2CC]/40 bg-[#0B1426] text-[#F5F7FA]"
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-1 text-[11px] opacity-85">
                              {n.message}
                            </p>
                            <p className="mt-1 font-mono text-[10px] text-[#64748B]">
                              {formatDateTime(n.createdAt)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <WalletStatusControl />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 rounded-2xl bg-[#17243A]/60 animate-pulse" />
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="h-32 rounded-2xl bg-[#17243A]/60 animate-pulse" />
                <div className="h-32 rounded-2xl bg-[#17243A]/60 animate-pulse" />
                <div className="h-32 rounded-2xl bg-[#17243A]/60 animate-pulse" />
              </div>
            </div>
          ) : !hasAccess ? (
            <Card className="mx-auto max-w-xl border-[#B8C2CC]/30 bg-[#17243A] p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#B8C2CC]/30 bg-[#0B1426] text-[#B8C2CC]">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-[#F5F7FA]">
                {user
                  ? `Switch to ${requiredRole.toUpperCase()} Role to Execute Actions`
                  : `${requiredRole.toUpperCase()} Authentication Required`}
              </h2>
              <p className="text-sm text-[#B8C2CC]/80">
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
            <PageElementTransition>
              <AnimePortalStage role={requiredRole} />
              {children}
            </PageElementTransition>
          )}
        </main>
      </div>
    </div>
  );
}

