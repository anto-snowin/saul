import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { mutateStore, readStore } from "@/services/persistence/saul-store";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const store = await readStore();
  return NextResponse.json({
    notifications: store.notifications.filter(
      (n) => n.recipientId === session.user.id,
    ),
  });
}

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { notificationId?: string };

  const updated = await mutateStore((draft) => {
    for (const item of draft.notifications) {
      if (item.recipientId !== session.user.id) continue;
      if (!body.notificationId || item.id === body.notificationId) {
        item.isRead = true;
      }
    }
    return draft.notifications.filter((n) => n.recipientId === session.user.id);
  });

  return NextResponse.json({ notifications: updated });
}
