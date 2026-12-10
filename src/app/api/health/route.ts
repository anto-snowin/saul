import { NextResponse } from "next/server";
import { readStore } from "@/services/persistence/saul-store";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    ok: true,
    protocol: "SAUL",
    chainId: store.protocolConfig.chainId,
    chainName: store.protocolConfig.chainName,
    supabaseConfigured: isSupabaseServerConfigured(),
    projectCount: store.projects.length,
    demoMode: true,
  });
}
