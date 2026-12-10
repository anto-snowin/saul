import { NextResponse } from "next/server";
import { readStore } from "@/services/persistence/saul-store";

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    projects: store.projects,
    protocolConfig: store.protocolConfig,
  });
}
