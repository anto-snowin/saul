import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { readStore } from "@/services/persistence/saul-store";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      activeRole: null,
      notifications: [],
    });
  }

  const store = await readStore();
  const notifications = store.notifications.filter(
    (n) => n.recipientId === session.user.id,
  );

  return NextResponse.json({
    authenticated: true,
    user: session.user,
    activeRole: session.activeRole,
    notifications,
  });
}
