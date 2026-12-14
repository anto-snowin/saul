"use client";

import React from "react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useToast } from "@/components/providers/toast-provider";
import { useSaulState } from "@/hooks/use-saul-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { shortenAddress } from "@/lib/utils";
import type { UserRole } from "@/types/saul";

export default function AdminUsersPage() {
  const { users, notifications, markAllNotificationsRead, reload } = useSaulState();
  const { toast } = useToast();

  const updateRole = async (userId: string, role: UserRole) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_user_role", userId, role }),
    });
    if (res.ok) {
      await reload();
      toast({
        title: "Role updated",
        description: `Assigned ${role.toUpperCase()} permission.`,
        variant: "success",
      });
    } else {
      toast({ title: "Role update failed", variant: "error" });
    }
  };

  return (
    <PortalShell
      requiredRole="admin"
      title="User & Role Access Management"
      subtitle="Manage Investors, Startup Founders, Independent Evaluators, and Administrators."
      notifications={notifications}
      onMarkNotificationsRead={markAllNotificationsRead}
    >
      <Card className="bg-[#17243A]/75">
        <CardHeader>
          <CardTitle>Protocol Accounts ({users.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#64748B]/30 text-[11px] uppercase text-[#B8C2CC]">
              <tr>
                <th className="py-2.5 pr-4">Name &amp; Organization</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Wallet</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 pl-3">Assign Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#64748B]/20">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-[#F5F7FA]">{u.fullName}</p>
                    <p className="text-[#B8C2CC]/75">{u.organization}</p>
                  </td>
                  <td className="py-3 px-3 text-[#B8C2CC]">{u.email}</td>
                  <td className="py-3 px-3 font-mono text-[#64748B]">
                    {shortenAddress(u.walletAddress)}
                  </td>
                  <td className="py-3 px-3">
                    <Badge variant="emerald" className="uppercase">
                      {u.roles[0]}
                    </Badge>
                  </td>
                  <td className="py-3 pl-3">
                    <Select
                      value={u.roles[0]}
                      onChange={(e) =>
                        updateRole(u.id, e.target.value as UserRole)
                      }
                      className="h-8 w-36 text-xs"
                    >
                      <option value="investor">Investor</option>
                      <option value="founder">Founder</option>
                      <option value="evaluator">Evaluator</option>
                      <option value="admin">Admin</option>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </PortalShell>
  );
}
