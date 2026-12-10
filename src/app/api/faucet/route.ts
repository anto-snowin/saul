import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { mutateStore } from "@/services/persistence/saul-store";

export async function POST(req: Request) {
  try {
    const { user, activeRole } = await requireRole(["investor"]);
    const body = (await req.json().catch(() => ({}))) as { amount?: number };
    const mintAmount = Math.min(Math.max(Number(body.amount) || 500000, 10000), 2000000);

    const updatedUser = await mutateStore((draft) => {
      const target = draft.users.find((u) => u.id === user.id);
      if (!target) throw new Error("Investor profile not found");
      target.mockStablecoinBalance += mintAmount;
      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: user.id,
        actorRole: activeRole,
        action: "MOCK_SINR_FAUCET_MINT",
        entityType: "profile",
        entityId: user.id,
        metadata: { amount: mintAmount },
        createdAt: new Date().toISOString(),
      });
      return target;
    });

    return NextResponse.json({
      ok: true,
      mockStablecoinBalance: updatedUser.mockStablecoinBalance,
      minted: mintAmount,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Faucet failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
