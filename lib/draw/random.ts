export type DrawLogicMode = "random" | "algorithmic";

export function pickUniqueRandom(count: number, min: number, max: number): number[] {
  const out = new Set<number>();
  while (out.size < count) {
    out.add(Math.floor(Math.random() * (max - min + 1)) + min);
  }
  return [...out];
}

/** Frequency-weighted draw without replacement on integers min..max inclusive. */
export function weightedDrawWithoutReplacement(
  min: number,
  max: number,
  count: number,
  histogram: Map<number, number>,
): number[] {
  const candidates: number[] = [];
  for (let i = min; i <= max; i++) candidates.push(i);
  const picked: number[] = [];
  let maxFreq = 0;
  for (let i = min; i <= max; i++) maxFreq = Math.max(maxFreq, histogram.get(i) ?? 0);

  for (let k = 0; k < count; k++) {
    let totalWeight = 0;
    for (const c of candidates) {
      const freq = histogram.get(c) ?? 0;
      // Emphasize both most- and least-frequent numbers:
      // - if freq is high => maxFreq - freq is low but freq itself is high
      // - if freq is low (including 0) => maxFreq - freq is high
      totalWeight += 1 + Math.max(freq, maxFreq - freq);
    }

    let r = Math.random() * totalWeight;
    let chosen = candidates[0]!;
    for (const c of candidates) {
      const freq = histogram.get(c) ?? 0;
      const w = 1 + Math.max(freq, maxFreq - freq);
      r -= w;
      if (r <= 0) {
        chosen = c;
        break;
      }
    }

    picked.push(chosen);
    const idx = candidates.indexOf(chosen);
    candidates.splice(idx, 1);
  }

  return picked;
}

export function buildScoreHistogram(scores: number[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const s of scores) {
    m.set(s, (m.get(s) ?? 0) + 1);
  }
  return m;
}

export function drawTicketNumbers(mode: DrawLogicMode, histogram: Map<number, number>): number[] {
  if (mode === "random") return pickUniqueRandom(5, 1, 45);
  return weightedDrawWithoutReplacement(1, 45, 5, histogram);
}

/** How many of the user's last *unique* scores appear in the drawn ticket. */
export function matchCount(userScores: number[], drawn: number[]): number {
  const d = new Set(drawn);
  const u = new Set(userScores);
  let count = 0;
  for (const s of u) {
    if (d.has(s)) count += 1;
  }
  return count;
}

function splitEven(totalCents: number, winners: number): number[] {
  if (winners <= 0) return [];
  const base = Math.floor(totalCents / winners);
  let rem = totalCents - base * winners;
  return Array.from({ length: winners }, (_, i) => base + (i < rem ? 1 : 0));
}

export function allocateTierPrizes(
  tierPoolCents: number,
  userIds: string[],
): Map<string, number> {
  const out = new Map<string, number>();
  if (userIds.length === 0) return out;
  const parts = splitEven(tierPoolCents, userIds.length);
  userIds.forEach((id, idx) => out.set(id, parts[idx] ?? 0));
  return out;
}
