import { describe, expect, it } from "vitest";
import { decodeSessionToken, encodeSessionToken } from "./session";

describe("SAUL Signed Session Cookies", () => {
  it("encodes and verifies an HMAC-signed session token and rejects tampering", () => {
    const token = encodeSessionToken({
      userId: "inv-01",
      activeRole: "investor",
      walletAddress: "0x71C9A4F2B8E10D9A31F0942B30C123456789A101",
    });
    const decoded = decodeSessionToken(token);
    expect(decoded?.userId).toBe("inv-01");
    expect(decoded?.activeRole).toBe("investor");

    // Tamper signature
    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(decodeSessionToken(tampered)).toBeNull();
  });
});

