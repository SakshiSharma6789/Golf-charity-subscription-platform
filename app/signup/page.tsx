"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Charity = {
  id: string;
  name: string;
  description?: string;
  image_url?: string;
};

const DEFAULT_MIN_PERCENT = 10;

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loadingCharities, setLoadingCharities] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [selectedCharityId, setSelectedCharityId] = useState<string>("");
  const [charityPct, setCharityPct] = useState<number>(DEFAULT_MIN_PERCENT);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoadingCharities(true);
      try {
        const res = await fetch("/api/charities");
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          const msg =
            (json && typeof json.error === "string" && json.error) ||
            `Failed to load charities (HTTP ${res.status}).`;
          if (!cancelled) setError(msg);
          return;
        }

        const items: Charity[] = (json?.data ?? json?.charities ?? []) as Charity[];
        if (!cancelled) {
          setCharities(items);
          if (items[0]?.id) setSelectedCharityId(items[0].id);
        }
      } catch (err) {
        if (!cancelled) setError("Failed to load charities. Check Supabase configuration/migrations.");
      } finally {
        if (!cancelled) setLoadingCharities(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const canSubmit = useMemo(() => {
    if (!email || !password) return false;
    if (charities.length > 0 && !selectedCharityId) return false;
    if (Number.isNaN(charityPct)) return false;
    if (charityPct < DEFAULT_MIN_PERCENT || charityPct > 100) return false;
    return true;
  }, [charityPct, email, charities.length, password, selectedCharityId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    let supabase;
    try {
      supabase = getSupabaseBrowserClient();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Supabase not configured.");
      setLoading(false);
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({ email, password });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    // If email confirmations are enabled, session can be null.
    if (!data.session) {
      setError("Account created. Please confirm your email, then log in.");
      setLoading(false);
      return;
    }

    const res = await fetch("/api/profile/init", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        charity_id: selectedCharityId,
        charity_pct: charityPct,
      }),
    });

    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setError(json?.error ?? "Profile initialization failed.");
      setLoading(false);
      return;
    }

    router.push("/subscribe");
  }

  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="text-2xl font-semibold text-slate-900">Subscribe & Set Your Charity</h1>
      <p className="mt-2 text-sm text-slate-600">
        Create your account, then choose a charity (and your contribution percentage).
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <label className="block">
          <div className="text-sm font-medium text-slate-800">Email</div>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </label>

        <label className="block">
          <div className="text-sm font-medium text-slate-800">Password</div>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </label>

        <label className="block">
          <div className="text-sm font-medium text-slate-800">Choose a charity</div>
          <select
            value={selectedCharityId}
            onChange={(e) => setSelectedCharityId(e.target.value)}
            disabled={loadingCharities || charities.length === 0}
            required
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            {loadingCharities ? <option value="">Loading...</option> : null}
            {charities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {!loadingCharities && charities.length === 0 && !error ? (
            <div className="mt-1 text-xs text-amber-700">
              No charities found. Run Supabase migration `001_initial.sql` (it seeds demo charities).
            </div>
          ) : null}
        </label>

        <label className="block">
          <div className="flex items-center justify-between gap-3 text-sm font-medium text-slate-800">
            <span>Charity contribution percentage</span>
            <span className="text-xs text-slate-500">{charityPct}%</span>
          </div>
          <input
            value={charityPct}
            onChange={(e) => setCharityPct(Number(e.target.value))}
            type="number"
            min={DEFAULT_MIN_PERCENT}
            max={100}
            required
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <div className="mt-1 text-xs text-slate-500">Minimum is {DEFAULT_MIN_PERCENT}% (PRD requirement).</div>
        </label>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}

        <button
          type="submit"
          disabled={!canSubmit || loading}
          className="w-full rounded-full bg-indigo-700 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60"
        >
          {loading ? "Creating..." : "Create account"}
        </button>
      </form>

      <div className="mt-4 text-xs text-slate-500">
        Already have an account?{" "}
        <button type="button" onClick={() => router.push("/login")} className="font-medium text-indigo-700 hover:underline">
          Login
        </button>
      </div>
    </div>
  );
}

