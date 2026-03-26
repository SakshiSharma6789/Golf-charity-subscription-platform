import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { notifyWinnerVerificationDecision } from "@/lib/email/resend";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const bodySchema = z.object({
  draw_id: z.string().uuid(),
  user_id: z.string().uuid(),
  verification_status: z.enum(["approved", "rejected"]),
});

export async function POST(req: Request) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("draw_results")
    .update({ verification_status: parsed.data.verification_status })
    .eq("draw_id", parsed.data.draw_id)
    .eq("user_id", parsed.data.user_id)
    .neq("prize_tier", "none");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  try {
    await notifyWinnerVerificationDecision(admin, {
      userId: parsed.data.user_id,
      drawId: parsed.data.draw_id,
      status: parsed.data.verification_status,
    });
  } catch (emailErr) {
    console.error("[verify] email failed:", emailErr);
  }

  return NextResponse.json({ ok: true });
}
