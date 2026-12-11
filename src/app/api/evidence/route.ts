import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";

const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "text/plain",
  "application/json",
]);
const MAX_SIZE_BYTES = 15 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    await requireRole(["founder", "investor", "evaluator"]);
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Evidence file is required." },
        { status: 400 },
      );
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        {
          error: `Unsupported file type "${file.type}". Allowed: PDF, PNG, JPEG, TXT, JSON.`,
        },
        { status: 400 },
      );
    }

    if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 15 MB." },
        { status: 400 },
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const sha256 = crypto.createHash("sha256").update(buf).digest("hex");

    // Attempt Pinata IPFS upload only if PINATA_JWT is configured with a real key
    const pinataJwt = process.env.PINATA_JWT;
    let cid = `bafybeisaul${sha256.slice(0, 44)}`;
    let ipfsMode: "pinata" | "simulated_ipfs" = "simulated_ipfs";

    if (pinataJwt && !pinataJwt.includes("placeholder")) {
      try {
        const pinData = new FormData();
        pinData.append("file", file);
        const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
          method: "POST",
          headers: { Authorization: `Bearer ${pinataJwt}` },
          body: pinData,
        });
        if (res.ok) {
          const json = (await res.json()) as { IpfsHash?: string };
          if (json.IpfsHash) {
            cid = json.IpfsHash;
            ipfsMode = "pinata";
          }
        }
      } catch {
        // Safe fallback to deterministic local digest CID in prototype mode
      }
    }

    return NextResponse.json({
      ok: true,
      fileName: file.name,
      fileMimeType: file.type,
      fileSizeBytes: file.size,
      evidenceSha256: sha256,
      evidenceCid: cid,
      ipfsMode,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Evidence upload failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 },
    );
  }
}
