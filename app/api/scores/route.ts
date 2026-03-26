import { NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveSubscriber } from "@/lib/auth/guards";

const bodySchema = z.object({
  score: z.coerce.number().int().min(1).max(45),
  score_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(req: Request) {
  const ctx = await requireActiveSubscriber();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }

  const { score, score_date } = parsed.data;

  const { error: insErr } = await ctx.supabase.from("scores").insert({
    user_id: ctx.user.id,
    score,
    score_date,
  });
  if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });

  const { data: rows, error: listErr } = await ctx.supabase
    .from("scores")
    .select("id")
    .eq("user_id", ctx.user.id)
    .order("score_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (listErr) return NextResponse.json({ error: listErr.message }, { status: 500 });

  const extras = (rows ?? []).slice(5);
  if (extras.length > 0) {
    const { error: delErr } = await ctx.supabase
      .from("scores")
      .delete()
      .in(
        "id",
        extras.map((r) => r.id as string),
      );
    if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
