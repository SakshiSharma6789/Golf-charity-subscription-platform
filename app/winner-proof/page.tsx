"use client";

import { useState } from "react";

export default function WinnerProofPage() {
  const [drawId, setDrawId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (!file) {
      setMessage("Please choose a file.");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.set("draw_id", drawId);
      fd.set("file", file);
      const res = await fetch("/api/winner-proof", { method: "POST", body: fd });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(json?.error ?? "Upload failed");
        return;
      }
      setMessage("Proof uploaded. Admin will verify your submission.");
      setFile(null);
    } catch {
      setMessage("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg py-10">
      <h1 className="text-2xl font-semibold text-slate-900">Winner proof</h1>
      <p className="mt-2 text-sm text-slate-600">
        Upload a screenshot from your golf scoring app. This is only required if you have been notified as a winner for
        a specific draw.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <label className="block">
          <div className="text-sm font-medium text-slate-800">Draw ID</div>
          <input
            value={drawId}
            onChange={(e) => setDrawId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            placeholder="UUID from your winner notification / admin"
            required
          />
        </label>
        <label className="block">
          <div className="text-sm font-medium text-slate-800">Screenshot file</div>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1 w-full text-sm"
            required
          />
        </label>

        {message ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">{message}</div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-indigo-700 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60"
        >
          {loading ? "Uploading..." : "Upload proof"}
        </button>
      </form>
    </div>
  );
}
