import { NextResponse } from "next/server";
import { authorizeCronRequest } from "@/lib/cron/authorize";
import { runOfficialMonthlyDraw } from "@/lib/cron/run-official-monthly-draw";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Secured monthly draw runner for Vercel Cron or any scheduler.
 * Send header: Authorization: Bearer <CRON_SECRET> (or x-cron-secret: <CRON_SECRET>).
 *
 * Optional query: ?period_month=2026-03 (defaults to current UTC month).
 */
export async function GET(req: Request) {
  return handleCron(req);
}

export async function POST(req: Request) {
  return handleCron(req);
}

async function handleCron(req: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }
  if (!authorizeCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const periodParam = url.searchParams.get("period_month");
  const periodMonth = periodParam && /^\d{4}-\d{2}$/.test(periodParam) ? periodParam : undefined;

  try {
    const admin = createSupabaseAdminClient();
    const result = await runOfficialMonthlyDraw(admin, { periodMonth });
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Cron draw failed";
    console.error("[cron/monthly-draw]", e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
