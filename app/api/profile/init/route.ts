import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guards";

const bodySchema = z.object({
  charity_id: z.string().uuid(),
  charity_pct: z.coerce.number().int().min(10).max(100),
});

export async function POST(req: Request) {
  const ctx = await requireUser();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }

  const { charity_id, charity_pct } = parsed.data;
  const now = new Date().toISOString();

  const { error } = await ctx.supabase.from("profiles").upsert(
    {
      id: ctx.user.id,
      charity_id,
      charity_pct,
      updated_at: now,
    },
    { onConflict: "id" },
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
