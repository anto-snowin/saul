import crypto from "crypto";
import { cookies } from "next/headers";
import { verifyMessage } from "viem";
import type { UserProfile, UserRole } from "@/types/saul";
import { readStore } from "@/services/persistence/saul-store";

export const SESSION_COOKIE_NAME = "saul_session";
const NONCE_TTL_MS = 10 * 60 * 1000;

interface SessionPayload {
  userId: string;
  activeRole: UserRole;
  walletAddress: string;
  exp: number;
}

interface NonceEntry {
  nonce: string;
  walletAddress: string;
  expiresAt: number;
}

const globalForAuth = globalThis as unknown as {
  __saulNonceMap?: Map<string, NonceEntry>;
  __saulFallbackSecret?: string;
};

function getNonceStore(): Map<string, NonceEntry> {
  if (!globalForAuth.__saulNonceMap) {
    globalForAuth.__saulNonceMap = new Map();
  }
  return globalForAuth.__saulNonceMap;
}

function getSessionSecret(): string {
  const envSecret = process.env.AUTH_SESSION_SECRET;
  if (envSecret && !envSecret.includes("replace_with")) {
    return envSecret;
  }
  if (!globalForAuth.__saulFallbackSecret) {
    // Ephemeral dev-only secret when .env.local isn't configured; never hardcoded in client bundles
    globalForAuth.__saulFallbackSecret = crypto
      .createHash("sha256")
      .update(`saul-local-dev-${process.cwd()}`)
      .digest("hex");
  }
  return globalForAuth.__saulFallbackSecret;
}

function signPayload(data: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
}

export function encodeSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function decodeSessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createWalletAuthNonce(walletAddress: string): {
  nonce: string;
  message: string;
  expiresAt: string;
} {
  const normalized = walletAddress.toLowerCase();
  const nonce = crypto.randomBytes(16).toString("hex");
  const expiresAtMs = Date.now() + NONCE_TTL_MS;
  const expiresAt = new Date(expiresAtMs).toISOString();
  getNonceStore().set(normalized, {
    nonce,
    walletAddress: normalized,
    expiresAt: expiresAtMs,
  });

  const message = [
    "SAUL Protocol Authentication",
    `Domain: ${process.env.SIWE_DOMAIN || "localhost:3000"}`,
    `Wallet: ${walletAddress}`,
    `Nonce: ${nonce}`,
    `Issued At: ${new Date().toISOString()}`,
    `Expires At: ${expiresAt}`,
    "Purpose: Sign-in verification only (no on-chain funds moved).",
  ].join("\n");

  return { nonce, message, expiresAt };
}

export async function verifyWalletAuthSignature(params: {
  walletAddress: string;
  message: string;
  signature: `0x${string}`;
}): Promise<boolean> {
  const normalized = params.walletAddress.toLowerCase();
  const entry = getNonceStore().get(normalized);
  if (!entry || Date.now() > entry.expiresAt) {
    return false;
  }
  if (!params.message.includes(entry.nonce)) {
    return false;
  }
  try {
    const valid = await verifyMessage({
      address: params.walletAddress as `0x${string}`,
      message: params.message,
      signature: params.signature,
    });
    if (valid) {
      getNonceStore().delete(normalized);
    }
    return valid;
  } catch {
    return false;
  }
}

export async function getSessionUser(): Promise<{
  user: UserProfile;
  activeRole: UserRole;
} | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = decodeSessionToken(raw);
  if (!payload) return null;

  const state = await readStore();
  const user = state.users.find((u) => u.id === payload.userId);
  if (!user) return null;
  if (!user.roles.includes(payload.activeRole)) return null;

  return { user, activeRole: payload.activeRole };
}

export async function requireRole(allowedRoles: UserRole[]): Promise<{
  user: UserProfile;
  activeRole: UserRole;
}> {
  const session = await getSessionUser();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  if (!allowedRoles.includes(session.activeRole)) {
    throw new Error("FORBIDDEN");
  }
  return session;
}
