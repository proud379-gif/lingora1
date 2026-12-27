import { NextResponse } from "next/server";
import { destroyLocalSession } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { isSupabaseConfigured } from "@/lib/env";

export async function POST(req: Request) {
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) await supabase.auth.signOut();
    }
    await destroyLocalSession(req);
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }
}
