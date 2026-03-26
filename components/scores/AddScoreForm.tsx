"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export default function AddScoreForm({ onError }: { onError: (msg: string | null) => void }) {
  const router = useRouter();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [score, setScore] = useState<number>(18);
  const [scoreDate, setScoreDate] = useState<string>(today);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    onError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/scores", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ score, score_date: scoreDate }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => null);
        onError(json?.error ?? "Failed to save score.");
        return;
      }

      router.refresh();
    } catch {
      onError("Network error while saving score.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <div className="text-sm font-medium text-slate-800">Stableford score (1–45)</div>
          <input
            value={score}
            onChange={(e) => setScore(Number(e.target.value))}
            type="number"
            min={1}
            max={45}
            required
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </label>
        <label className="block">
          <div className="text-sm font-medium text-slate-800">Date</div>
          <input
            value={scoreDate}
            onChange={(e) => setScoreDate(e.target.value)}
            type="date"
            required
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-4 w-full rounded-full bg-indigo-700 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60 sm:w-auto sm:px-7"
      >
        {loading ? "Saving..." : "Save score"}
      </button>
    </form>
  );
}

