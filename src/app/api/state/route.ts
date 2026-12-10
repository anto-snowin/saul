import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { readStore } from "@/services/persistence/saul-store";

export async function GET() {
  const session = await getSessionUser();
  const store = await readStore();

  const isPrivileged =
    session?.activeRole === "admin" || session?.activeRole === "evaluator";

  const notifications = session
    ? store.notifications.filter((n) => n.recipientId === session.user.id)
    : [];

  return NextResponse.json({
    protocolConfig: store.protocolConfig,
    projects: store.projects,
    transactions: store.transactions,
    notifications,
    demoDirectory: store.users
      .filter((u) => u.isSimulated)
      .map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        organization: u.organization,
        roles: u.roles,
        walletAddress: u.walletAddress,
      })),
    users: isPrivileged ? store.users : [],
    auditLogs: isPrivileged ? store.auditLogs : [],
  });
}
