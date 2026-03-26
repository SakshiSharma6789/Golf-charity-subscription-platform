"use client";

import { useMemo, useState } from "react";
import AddScoreForm from "@/components/scores/AddScoreForm";

type Profile = {
  id: string;
  charity_id: string | null;
  charity_pct: number | null;
};

type Subscription = {
  status: string | null;
  current_period_end: string | null;
};

type Score = {
  id: string;
  score: number;
  score_date: string;
};

export default function DashboardClient({
  profile,
  subscription,
  scores,
}: {
  profile: Profile;
  subscription: Subscription | null;
  scores: Score[];
}) {
  const [localError, setLocalError] = useState<string | null>(null);

  const renewalLabel = useMemo(() => {
    if (!subscription?.current_period_end) return null;
    const d = new Date(subscription.current_period_end);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString();
  }, [subscription?.current_period_end]);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Your setup</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Subscription</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {subscription?.status ?? "inactive"}
              </div>
              {renewalLabel ? (
                <div className="mt-1 text-xs text-slate-600">Renews: {renewalLabel}</div>
              ) : null}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Charity</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {profile?.charity_id ? "Selected" : "Not selected"}
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Contribution: {profile?.charity_pct ?? 0}%
              </div>
            </div>
          </div>

          <div className="mt-4 text-sm text-slate-600">
            You must have an active subscription to enter draws. Your last five scores power your monthly match.
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Add a new score</h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter your latest Stableford score (1–45) and its date. Only the latest 5 are retained.
          </p>

          <div className="mt-5">
            <AddScoreForm onError={(msg) => setLocalError(msg)} />
          </div>

          {localError ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {localError}
            </div>
          ) : null}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Your latest scores</h2>
          <p className="mt-1 text-sm text-slate-600">Most recent first.</p>

          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-600">Date</th>
                  <th className="px-4 py-3 font-medium text-slate-600">Score</th>
                </tr>
              </thead>
              <tbody>
                {scores.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-4 py-4 text-slate-600">
                      No scores yet. Add your first score above.
                    </td>
                  </tr>
                ) : (
                  scores.map((s) => (
                    <tr key={s.id} className="border-t border-slate-100">
                      <td className="px-4 py-3 text-slate-800">
                        {new Date(s.score_date).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 font-semibold text-indigo-700">{s.score}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Participation & winnings</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Upcoming draws
              </div>
              <div className="mt-1 font-semibold">Auto-enabled monthly</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total won
              </div>
              <div className="mt-1 font-semibold">Coming soon</div>
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-500">
            Winner verification requires proof upload and admin approval (PRD requirement).
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Winner proof</h2>
          <p className="mt-1 text-sm text-slate-600">
            If you match and are selected, you will upload screenshot proof for admin verification.
          </p>
          <a
            href="/winner-proof"
            className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-600"
          >
            Upload proof (if selected)
          </a>
        </section>
      </aside>
    </div>
  );
}

