"use client";

import { useEffect, useState } from "react";

type Overview = {
  users: number;
  scores: number;
  charities: number;
  subscriptions: number;
  draws: number;
  draw_results: number;
};

export default function AdminDashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [periodMonth, setPeriodMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [logicMode, setLogicMode] = useState<"random" | "algorithmic">("random");
  const [simulateResult, setSimulateResult] = useState<unknown>(null);
  const [publishDrawId, setPublishDrawId] = useState("");
  const [verifyDrawId, setVerifyDrawId] = useState("");
  const [verifyUserId, setVerifyUserId] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/admin/overview");
      const json = await res.json().catch(() => null);
      if (!cancelled && res.ok) setOverview(json);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function simulate() {
    setBusy("simulate");
    setMessage(null);
    try {
      const res = await fetch("/api/admin/draw/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ period_month: periodMonth, logic_mode: logicMode }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(json?.error ?? "Simulation failed");
        return;
      }
      setSimulateResult(json);
      if (json?.drawId) setPublishDrawId(json.drawId);
    } catch {
      setMessage("Network error");
    } finally {
      setBusy(null);
    }
  }

  async function publish() {
    setBusy("publish");
    setMessage(null);
    try {
      const res = await fetch("/api/admin/draw/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ draw_id: publishDrawId }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(json?.error ?? "Publish failed");
        return;
      }
      setMessage("Published draw successfully.");
    } catch {
      setMessage("Network error");
    } finally {
      setBusy(null);
    }
  }

  async function verify(status: "approved" | "rejected") {
    setBusy("verify");
    setMessage(null);
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ draw_id: verifyDrawId, user_id: verifyUserId, verification_status: status }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(json?.error ?? "Verification update failed");
        return;
      }
      setMessage(`Marked as ${status}.`);
    } catch {
      setMessage("Network error");
    } finally {
      setBusy(null);
    }
  }

  async function markPaid() {
    setBusy("payout");
    setMessage(null);
    try {
      const res = await fetch("/api/admin/payout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ draw_id: verifyDrawId, user_id: verifyUserId }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(json?.error ?? "Payout update failed");
        return;
      }
      setMessage("Payout marked as paid.");
    } catch {
      setMessage("Network error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Metrics</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {overview ? (
            Object.entries(overview).map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{k.replaceAll("_", " ")}</div>
                <div className="mt-1 text-2xl font-semibold text-slate-900">{v}</div>
              </div>
            ))
          ) : (
            <div className="text-sm text-slate-600">Loading stats…</div>
          )}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Draw simulation</h2>
        <p className="mt-1 text-sm text-slate-600">
          Creates a non-published draw row plus winner rows for QA. Jackpots are ignored in simulations.
        </p>
        <div className="mt-4 grid gap-3">
          <label className="block text-sm">
            <div className="font-medium text-slate-800">Period (YYYY-MM)</div>
            <input
              value={periodMonth}
              onChange={(e) => setPeriodMonth(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <label className="block text-sm">
            <div className="font-medium text-slate-800">Logic</div>
            <select
              value={logicMode}
              onChange={(e) => setLogicMode(e.target.value as "random" | "algorithmic")}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="random">Random</option>
              <option value="algorithmic">Algorithmic (score-weighted)</option>
            </select>
          </label>
          <button
            type="button"
            onClick={simulate}
            disabled={busy !== null}
            className="rounded-full bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {busy === "simulate" ? "Running…" : "Run simulation"}
          </button>
        </div>

        {simulateResult ? (
          <pre className="mt-4 max-h-64 overflow-auto rounded-2xl bg-slate-950 p-4 text-xs text-emerald-100">
            {JSON.stringify(simulateResult, null, 2)}
          </pre>
        ) : null}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Publish official draw</h2>
        <p className="mt-1 text-sm text-slate-600">Turns the selected simulation draw into the published monthly result.</p>
        <label className="mt-4 block text-sm">
          <div className="font-medium text-slate-800">Draw ID</div>
          <input
            value={publishDrawId}
            onChange={(e) => setPublishDrawId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            placeholder="UUID returned from simulation"
          />
        </label>
        <button
          type="button"
          onClick={publish}
          disabled={busy !== null || !publishDrawId}
          className="mt-4 w-full rounded-full bg-indigo-700 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60"
        >
          {busy === "publish" ? "Publishing…" : "Publish"}
        </button>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Winner verification</h2>
        <p className="mt-1 text-sm text-slate-600">Approve or reject proof for a specific draw + subscriber.</p>
        <div className="mt-4 grid gap-3">
          <input
            value={verifyDrawId}
            onChange={(e) => setVerifyDrawId(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            placeholder="Draw ID"
          />
          <input
            value={verifyUserId}
            onChange={(e) => setVerifyUserId(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            placeholder="User ID"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => verify("approved")}
              disabled={busy !== null}
              className="flex-1 rounded-full bg-emerald-700 py-2.5 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => verify("rejected")}
              disabled={busy !== null}
              className="flex-1 rounded-full bg-rose-700 py-2.5 text-sm font-medium text-white hover:bg-rose-600 disabled:opacity-60"
            >
              Reject
            </button>
          </div>

          <button
            type="button"
            onClick={markPaid}
            disabled={busy !== null || !verifyDrawId || !verifyUserId}
            className="w-full rounded-full bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            Mark payout as paid
          </button>
        </div>
      </section>

      {message ? (
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">{message}</div>
      ) : null}
    </div>
  );
}
