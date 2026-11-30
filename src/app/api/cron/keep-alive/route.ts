import { NextRequest, NextResponse } from "next/server";
import { pingSupabaseKeepAlive } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (cronSecret) {
      const authHeader = req.headers.get("authorization") || "";
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    // Read-only ping to keep Supabase free-tier active — never overwrite noksha.db from a warm cron container
    const ping = await pingSupabaseKeepAlive();

    return NextResponse.json({
      ok: true,
      supabaseEnabled: ping.enabled,
      supabaseAlive: ping.ok,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Keep-alive cron error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
