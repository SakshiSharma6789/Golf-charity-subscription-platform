import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { runMonthlyDraw } from "@/lib/draw/run-draw";

const bodySchema = z.object({
  period_month: z.string().regex(/^\d{4}-\d{2}$/),
  logic_mode: z.enum(["random", "algorithmic"]),
});

export async function POST(req: Request) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const admin = createSupabaseAdminClient();
    const result = await runMonthlyDraw({
      admin,
      periodMonth: parsed.data.period_month,
      logicMode: parsed.data.logic_mode,
      isSimulation: true,
    });
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Draw simulation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
