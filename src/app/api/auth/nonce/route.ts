import { NextResponse } from "next/server";
import { walletAddressSchema } from "@/lib/validation/schemas";
import { createWalletAuthNonce } from "@/lib/auth/session";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { walletAddress?: string };
    const parsed = walletAddressSchema.safeParse(body.walletAddress);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid wallet address" },
        { status: 400 },
      );
    }

    const challenge = createWalletAuthNonce(parsed.data);
    return NextResponse.json(challenge);
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
