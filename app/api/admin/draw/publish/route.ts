import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { notifyDrawWinnersAfterPublish } from "@/lib/email/resend";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const bodySchema = z.object({
  draw_id: z.string().uuid(),
});

export async function POST(req: Request) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();

  const { data: draw, error: dErr } = await admin
    .from("draws")
    .select("id, period_month, is_simulation")
    .eq("id", parsed.data.draw_id)
    .maybeSingle();

  if (dErr || !draw) return NextResponse.json({ error: "Draw not found" }, { status: 404 });
  if (!draw.is_simulation) {
    return NextResponse.json({ error: "Only simulation draws can be published via this endpoint." }, { status: 400 });
  }

  const { data: clash } = await admin
    .from("draws")
    .select("id")
    .eq("period_month", draw.period_month)
    .eq("is_simulation", false)
    .not("published_at", "is", null)
    .maybeSingle();

  if (clash) {
    return NextResponse.json({ error: "A published draw already exists for this month." }, { status: 409 });
  }

  const now = new Date().toISOString();
  const { error: uErr } = await admin
    .from("draws")
    .update({ is_simulation: false, published_at: now })
    .eq("id", draw.id);

  if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });

  let emails = { sent: 0, skipped: 0 };
  try {
    const row = draw as { id: string; period_month: string; drawn_numbers?: number[] | null };
    const nums = row.drawn_numbers ?? [];
    emails = await notifyDrawWinnersAfterPublish(admin, {
      drawId: row.id,
      periodMonth: row.period_month,
      drawnNumbers: nums,
    });
  } catch (emailErr) {
    console.error("[publish] winner emails failed:", emailErr);
  }

  return NextResponse.json({ ok: true, published_at: now, emails });
}
