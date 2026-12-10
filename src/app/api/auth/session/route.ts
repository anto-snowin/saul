import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, encodeSessionToken } from "@/lib/auth/session";
import { mutateStore, readStore } from "@/services/persistence/saul-store";
import { registerSchema } from "@/lib/validation/schemas";
import type { UserProfile, UserRole } from "@/types/saul";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      mode?: "demo" | "email" | "register";
      userId?: string;
      email?: string;
      role?: UserRole;
      fullName?: string;
      organization?: string;
      walletAddress?: string;
    };

    if (body.mode === "register") {
      const parsed = registerSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid registration input" },
          { status: 400 },
        );
      }

      const created = await mutateStore((draft) => {
        const emailLower = parsed.data.email.toLowerCase();
        const walletLower = parsed.data.walletAddress.toLowerCase();
        if (draft.users.some((u) => u.email.toLowerCase() === emailLower)) {
          throw new Error("An account with this email already exists.");
        }
        if (draft.users.some((u) => u.walletAddress.toLowerCase() === walletLower)) {
          throw new Error("An account with this wallet address already exists.");
        }

        const newUser: UserProfile = {
          id: `usr-${Date.now()}`,
          email: parsed.data.email,
          fullName: parsed.data.fullName,
          walletAddress: parsed.data.walletAddress,
          organization: parsed.data.organization,
          roles: [parsed.data.role],
          kycVerified: true,
          isSimulated: true,
          mockStablecoinBalance: parsed.data.role === "investor" ? 1500000 : 0,
        };
        draft.users.push(newUser);
        draft.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: newUser.id,
          actorRole: parsed.data.role,
          action: "USER_REGISTERED",
          entityType: "profile",
          entityId: newUser.id,
          metadata: { role: parsed.data.role },
          createdAt: new Date().toISOString(),
        });
        return newUser;
      });

      const token = encodeSessionToken({
        userId: created.id,
        activeRole: created.roles[0]!,
        walletAddress: created.walletAddress,
      });

      const res = NextResponse.json({
        authenticated: true,
        user: created,
        activeRole: created.roles[0],
      });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    const store = await readStore();
    let matched: UserProfile | undefined;

    if (body.mode === "demo" && body.userId) {
      matched = store.users.find((u) => u.id === body.userId);
    } else if (body.mode === "email" && body.email) {
      matched = store.users.find(
        (u) => u.email.toLowerCase() === body.email!.trim().toLowerCase(),
      );
    }

    if (!matched) {
      return NextResponse.json(
        { error: "Account not found. Choose a demo profile or register first." },
        { status: 404 },
      );
    }

    const activeRole =
      body.role && matched.roles.includes(body.role)
        ? body.role
        : matched.roles[0]!;

    const token = encodeSessionToken({
      userId: matched.id,
      activeRole,
      walletAddress: matched.walletAddress,
    });

    const res = NextResponse.json({
      authenticated: true,
      user: matched,
      activeRole,
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Session error" },
      { status: 400 },
    );
  }
}
