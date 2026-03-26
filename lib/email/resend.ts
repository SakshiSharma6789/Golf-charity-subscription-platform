import { Resend } from "resend";
import type { SupabaseClient } from "@supabase/supabase-js";

function getClient() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

export type SendResult = { ok: true; id?: string } | { ok: false; skipped: true; reason: string };

export async function sendTransactionalEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<SendResult> {
  const from = process.env.RESEND_FROM_EMAIL;
  const resend = getClient();
  if (!resend || !from) {
    return { ok: false, skipped: true, reason: "RESEND_API_KEY or RESEND_FROM_EMAIL not set" };
  }

  const { data, error } = await resend.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
  });

  if (error) throw new Error(error.message);
  return { ok: true, id: data?.id };
}

function formatMoneyCents(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export async function notifyDrawWinnersAfterPublish(
  admin: SupabaseClient,
  params: { drawId: string; periodMonth: string; drawnNumbers: number[] },
): Promise<{ sent: number; skipped: number }> {
  const { data: results, error } = await admin
    .from("draw_results")
    .select("user_id, prize_tier, prize_cents, match_count")
    .eq("draw_id", params.drawId)
    .gt("prize_cents", 0);

  if (error) throw error;

  let sent = 0;
  let skipped = 0;

  const drawn = params.drawnNumbers.join(", ");
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://your-deployment.vercel.app";

  for (const row of results ?? []) {
    const { data: authData, error: authErr } = await admin.auth.admin.getUserById(row.user_id as string);
    if (authErr || !authData.user.email) {
      skipped += 1;
      continue;
    }

    const r = await sendTransactionalEmail({
      to: authData.user.email,
      subject: `Digital Heroes — ${params.periodMonth} draw: ${row.prize_tier}-match prize`,
      html: `
        <p>Hi,</p>
        <p>The official draw for <strong>${params.periodMonth}</strong> is published.</p>
        <p>Draw numbers: <strong>${drawn}</strong></p>
        <p>Your result: <strong>${row.match_count}-number match</strong> (tier <strong>${row.prize_tier}</strong>).</p>
        <p>Indicative prize share: <strong>${formatMoneyCents(Number(row.prize_cents))}</strong> (subject to admin verification).</p>
        <p>Upload winner proof if requested: <a href="${site}/winner-proof">${site}/winner-proof</a></p>
        <p>— Digital Heroes</p>
      `,
    });
    if (r.ok) sent += 1;
    else skipped += 1;
  }

  return { sent, skipped };
}

export async function notifyWinnerVerificationDecision(
  admin: SupabaseClient,
  params: { userId: string; drawId: string; status: "approved" | "rejected" },
): Promise<SendResult> {
  const { data: authData, error: authErr } = await admin.auth.admin.getUserById(params.userId);
  if (authErr || !authData.user.email) {
    return { ok: false, skipped: true, reason: "No email for user" };
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return sendTransactionalEmail({
    to: authData.user.email,
    subject:
      params.status === "approved"
        ? "Digital Heroes — Winner proof approved"
        : "Digital Heroes — Winner proof update",
    html:
      params.status === "approved"
        ? `
        <p>Hi,</p>
        <p>Your winner proof for draw <code>${params.drawId}</code> was <strong>approved</strong>.</p>
        <p>Payout will move to processing. You can check status in your dashboard.</p>
        ${site ? `<p><a href="${site}/dashboard">Open dashboard</a></p>` : ""}
        <p>— Digital Heroes</p>
      `
        : `
        <p>Hi,</p>
        <p>Your winner proof for draw <code>${params.drawId}</code> was <strong>not approved</strong>.</p>
        <p>Please contact support if you believe this is a mistake.</p>
        ${site ? `<p><a href="${site}/dashboard">Open dashboard</a></p>` : ""}
        <p>— Digital Heroes</p>
      `,
  });
}
