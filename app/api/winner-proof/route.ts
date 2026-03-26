import { NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveSubscriber } from "@/lib/auth/guards";

export async function POST(req: Request) {
  const ctx = await requireActiveSubscriber();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const drawIdParsed = z.string().uuid().safeParse(form.get("draw_id"));
  if (!drawIdParsed.success) {
    return NextResponse.json({ error: "Invalid draw_id" }, { status: 400 });
  }
  const drawId = drawIdParsed.data;

  // Only winners can upload proof, and only while the admin decision is still pending.
  const { data: drawResult, error: drErr } = await ctx.supabase
    .from("draw_results")
    .select("id, prize_tier, verification_status, prize_cents")
    .eq("draw_id", drawId)
    .eq("user_id", ctx.user.id)
    .maybeSingle();

  if (drErr) return NextResponse.json({ error: drErr.message }, { status: 500 });
  if (!drawResult || drawResult.prize_tier === "none" || Number(drawResult.prize_cents) <= 0) {
    return NextResponse.json(
      { error: "You are not eligible to upload proof for this draw." },
      { status: 403 },
    );
  }
  if (drawResult.verification_status !== "pending") {
    return NextResponse.json(
      { error: `Proof upload not allowed. Current status: ${drawResult.verification_status}` },
      { status: 409 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${ctx.user.id}/${drawId}/${Date.now()}-${safeName}`;

  const bytes = await file.arrayBuffer();
  const { error: upErr } = await ctx.supabase.storage.from("winner-proofs").upload(path, bytes, {
    contentType: file.type || "application/octet-stream",
    upsert: true,
  });

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

  const { error: dbErr } = await ctx.supabase
    .from("draw_results")
    .update({ proof_path: path, verification_status: "pending" })
    .eq("draw_id", drawId)
    .eq("user_id", ctx.user.id);

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });
  return NextResponse.json({ ok: true, path });
}
