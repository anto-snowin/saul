import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  encodeSessionToken,
  verifyWalletAuthSignature,
} from "@/lib/auth/session";
import { mutateStore } from "@/services/persistence/saul-store";
import { walletAddressSchema } from "@/lib/validation/schemas";
import type { UserProfile, UserRole } from "@/types/saul";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      walletAddress?: string;
      message?: string;
      signature?: string;
      role?: UserRole;
    };

    const addrCheck = walletAddressSchema.safeParse(body.walletAddress);
    if (!addrCheck.success || !body.message || !body.signature) {
      return NextResponse.json(
        { error: "walletAddress, message, and signature are required." },
        { status: 400 },
      );
    }

    const isValidSig = await verifyWalletAuthSignature({
      walletAddress: addrCheck.data,
      message: body.message,
      signature: body.signature as `0x${string}`,
    });

    if (!isValidSig) {
      return NextResponse.json(
        { error: "Wallet signature verification failed or nonce expired." },
        { status: 401 },
      );
    }

    const { user, activeRole } = await mutateStore((draft) => {
      const normalized = addrCheck.data.toLowerCase();
      let found = draft.users.find(
        (u) => u.walletAddress.toLowerCase() === normalized,
      );

      if (!found) {
        const newUser: UserProfile = {
          id: `usr-${Date.now()}`,
          email: `${normalized.slice(0, 10)}@wallet.saul.local`,
          fullName: `Wallet ${addrCheck.data.slice(0, 6)}...${addrCheck.data.slice(-4)}`,
          walletAddress: addrCheck.data,
          organization: "Connected Web3 Wallet",
          roles: ["investor"],
          kycVerified: true,
          isSimulated: true,
          mockStablecoinBalance: 1500000,
        };
        draft.users.push(newUser);
        found = newUser;
      }

      const chosenRole =
        body.role && found.roles.includes(body.role) ? body.role : found.roles[0]!;

      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorId: found.id,
        actorRole: chosenRole,
        action: "WALLET_NONCE_LOGIN",
        entityType: "profile",
        entityId: found.id,
        metadata: { walletAddress: addrCheck.data },
        createdAt: new Date().toISOString(),
      });

      return { user: found, activeRole: chosenRole };
    });

    const token = encodeSessionToken({
      userId: user.id,
      activeRole,
      walletAddress: user.walletAddress,
    });

    const response = NextResponse.json({
      authenticated: true,
      user,
      activeRole,
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed" },
      { status: 500 },
    );
  }
}
