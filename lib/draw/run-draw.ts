import type { SupabaseClient } from "@supabase/supabase-js";
import {
  allocateTierPrizes,
  buildScoreHistogram,
  drawTicketNumbers,
  matchCount,
  type DrawLogicMode,
} from "@/lib/draw/random";

export type RunDrawInput = {
  admin: SupabaseClient;
  periodMonth: string;
  logicMode: DrawLogicMode;
  isSimulation: boolean;
  /** When set (e.g. cron), the draw is stored as already published so the partial unique index prevents duplicate months. */
  publishedAt?: string | null;
};

type SubscriberState = {
  userId: string;
  scores: number[];
};

function centsPerActiveSubscriber(): number {
  return Number(process.env.PRIZE_POOL_CENTS_PER_ACTIVE_SUB ?? 800);
}

async function loadJackpotCarryIn(admin: SupabaseClient): Promise<number> {
  const { data } = await admin
    .from("draws")
    .select("jackpot_carry_out_cents")
    .eq("is_simulation", false)
    .not("published_at", "is", null)
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return Number(data?.jackpot_carry_out_cents ?? 0);
}

async function loadActiveSubscribers(admin: SupabaseClient) {
  const nowIso = new Date().toISOString();
  const { data, error } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("status", "active")
    .gt("current_period_end", nowIso);

  if (error) throw error;
  return [...new Set((data ?? []).map((r) => r.user_id as string))];
}

async function loadLastScores(admin: SupabaseClient, userIds: string[]): Promise<SubscriberState[]> {
  if (userIds.length === 0) return [];
  const { data, error } = await admin
    .from("scores")
    .select("user_id, score, score_date")
    .in("user_id", userIds)
    .order("score_date", { ascending: false });

  if (error) throw error;

  const byUser = new Map<string, number[]>();
  for (const row of data ?? []) {
    const uid = row.user_id as string;
    const arr = byUser.get(uid) ?? [];
    if (arr.length < 5) arr.push(Number(row.score));
    byUser.set(uid, arr);
  }

  return userIds
    .map((userId) => ({ userId, scores: byUser.get(userId) ?? [] }))
    .filter((s) => s.scores.length === 5);
}

export async function runMonthlyDraw(input: RunDrawInput) {
  const { admin, periodMonth, logicMode, isSimulation, publishedAt } = input;

  const activeUserIds = await loadActiveSubscribers(admin);
  const eligible = await loadLastScores(admin, activeUserIds);

  const histogram = buildScoreHistogram(eligible.flatMap((e) => e.scores));
  const drawn = drawTicketNumbers(logicMode, histogram);

  const poolTotalCents = Math.max(0, activeUserIds.length * centsPerActiveSubscriber());
  const tier5Pool = Math.floor(poolTotalCents * 0.4);
  const tier4Pool = Math.floor(poolTotalCents * 0.35);
  const tier3Pool = Math.floor(poolTotalCents * 0.25);

  const jackpotCarryIn = isSimulation ? 0 : await loadJackpotCarryIn(admin);
  const tier5Effective = tier5Pool + jackpotCarryIn;

  const tier5Winners: string[] = [];
  const tier4Winners: string[] = [];
  const tier3Winners: string[] = [];

  for (const sub of eligible) {
    const m = matchCount(sub.scores, drawn);
    if (m === 5) tier5Winners.push(sub.userId);
    else if (m === 4) tier4Winners.push(sub.userId);
    else if (m === 3) tier3Winners.push(sub.userId);
  }

  const tier5Prizes = allocateTierPrizes(tier5Effective, tier5Winners);
  const tier4Prizes = allocateTierPrizes(tier4Pool, tier4Winners);
  const tier3Prizes = allocateTierPrizes(tier3Pool, tier3Winners);

  const jackpotCarryOut = tier5Winners.length === 0 ? tier5Effective : 0;

  const { data: drawRow, error: drawErr } = await admin
    .from("draws")
    .insert({
      period_month: periodMonth,
      logic_mode: logicMode,
      drawn_numbers: drawn,
      pool_total_cents: poolTotalCents,
      tier5_pool_cents: tier5Effective,
      tier4_pool_cents: tier4Pool,
      tier3_pool_cents: tier3Pool,
      jackpot_carry_in_cents: jackpotCarryIn,
      jackpot_carry_out_cents: jackpotCarryOut,
      is_simulation: isSimulation,
      published_at: publishedAt ?? null,
    })
    .select("id")
    .single();

  if (drawErr) throw drawErr;
  const drawId = drawRow.id as string;

  const results: {
    user_id: string;
    match_count: number;
    prize_tier: "5" | "4" | "3" | "none";
    prize_cents: number;
  }[] = [];

  for (const sub of eligible) {
    const m = matchCount(sub.scores, drawn);
    let prizeTier: "5" | "4" | "3" | "none" = "none";
    let prizeCents = 0;
    if (m === 5) {
      prizeTier = "5";
      prizeCents = tier5Prizes.get(sub.userId) ?? 0;
    } else if (m === 4) {
      prizeTier = "4";
      prizeCents = tier4Prizes.get(sub.userId) ?? 0;
    } else if (m === 3) {
      prizeTier = "3";
      prizeCents = tier3Prizes.get(sub.userId) ?? 0;
    }

    results.push({
      user_id: sub.userId,
      match_count: m,
      prize_tier: prizeTier,
      prize_cents: prizeCents,
    });
  }

  if (results.length > 0) {
    const { error: resErr } = await admin.from("draw_results").insert(
      results.map((r) => ({
        draw_id: drawId,
        user_id: r.user_id,
        match_count: r.match_count,
        prize_tier: r.prize_tier,
        prize_cents: r.prize_cents,
      })),
    );
    if (resErr) throw resErr;
  }

  return {
    drawId,
    drawn,
    poolTotalCents,
    tier5PoolCents: tier5Effective,
    tier4PoolCents: tier4Pool,
    tier3PoolCents: tier3Pool,
    jackpotCarryInCents: jackpotCarryIn,
    jackpotCarryOutCents: jackpotCarryOut,
    eligibleCount: eligible.length,
    activeSubscriberCount: activeUserIds.length,
    winners: results,
  };
}
