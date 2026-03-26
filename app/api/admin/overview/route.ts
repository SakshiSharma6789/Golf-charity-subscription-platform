import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const admin = createSupabaseAdminClient();

  const [profiles, scores, charities, subs, draws, results] = await Promise.all([
    admin.from("profiles").select("*", { count: "exact", head: true }),
    admin.from("scores").select("*", { count: "exact", head: true }),
    admin.from("charities").select("*", { count: "exact", head: true }),
    admin.from("subscriptions").select("*", { count: "exact", head: true }),
    admin.from("draws").select("*", { count: "exact", head: true }),
    admin.from("draw_results").select("*", { count: "exact", head: true }),
  ]);

  return NextResponse.json({
    users: profiles.count ?? 0,
    scores: scores.count ?? 0,
    charities: charities.count ?? 0,
    subscriptions: subs.count ?? 0,
    draws: draws.count ?? 0,
    draw_results: results.count ?? 0,
  });
}
