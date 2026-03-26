import type { DrawLogicMode } from "@/lib/draw/random";
import { runMonthlyDraw } from "@/lib/draw/run-draw";
import { notifyDrawWinnersAfterPublish } from "@/lib/email/resend";
import type { SupabaseClient } from "@supabase/supabase-js";

export type OfficialDrawResult =
  | { skipped: true; reason: string; periodMonth: string }
  | {
      skipped: false;
      periodMonth: string;
      drawId: string;
      publishedAt: string;
      emails: { sent: number; skipped: number };
      draw: Awaited<ReturnType<typeof runMonthlyDraw>>;
    };

function currentPeriodMonthUtc(): string {
  return new Date().toISOString().slice(0, 7);
}

function parseLogicMode(): DrawLogicMode {
  const v = (process.env.DRAW_LOGIC_MODE ?? "random").toLowerCase();
  return v === "algorithmic" ? "algorithmic" : "random";
}

/**
 * Runs the official monthly draw for `periodMonth` (YYYY-MM), inserts it as already published, and emails winners (Resend).
 * The DB partial unique index on published official draws prevents two winners for the same month.
 */
export async function runOfficialMonthlyDraw(
  admin: SupabaseClient,
  options?: { periodMonth?: string },
): Promise<OfficialDrawResult> {
  const periodMonth = options?.periodMonth ?? currentPeriodMonthUtc();
  const logicMode = parseLogicMode();

  const { data: existing } = await admin
    .from("draws")
    .select("id")
    .eq("period_month", periodMonth)
    .eq("is_simulation", false)
    .not("published_at", "is", null)
    .maybeSingle();

  if (existing) {
    return { skipped: true, reason: "Published draw already exists for this month.", periodMonth };
  }

  const publishedAt = new Date().toISOString();

  try {
    const draw = await runMonthlyDraw({
      admin,
      periodMonth,
      logicMode,
      isSimulation: false,
      publishedAt,
    });

    const emails = await notifyDrawWinnersAfterPublish(admin, {
      drawId: draw.drawId,
      periodMonth,
      drawnNumbers: draw.drawn,
    });

    return {
      skipped: false,
      periodMonth,
      drawId: draw.drawId,
      publishedAt,
      emails,
      draw,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("duplicate key") || msg.includes("unique")) {
      return { skipped: true, reason: "Race: another worker published this month.", periodMonth };
    }
    throw e;
  }
}
