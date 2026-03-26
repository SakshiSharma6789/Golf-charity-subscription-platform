"use client";

import { useState } from "react";
import Link from "next/link";

export default function SubscribePage() {
  const [loading, setLoading] = useState<null | "monthly" | "yearly">(null);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout(plan: "monthly" | "yearly") {
    setError(null);
    setLoading(plan);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error ?? "Checkout failed");
        return;
      }
      if (json.url) window.location.href = json.url;
      else setError("No checkout URL returned");
    } catch {
      setError("Network error starting checkout");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
        <h1 className="text-2xl font-semibold text-slate-900">Pick your plan</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Monthly and yearly subscriptions unlock score entry, monthly draws, and charity-directed contributions. You
          will be redirected to Stripe Checkout.
        </p>

        {error ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
        ) : null}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="text-sm font-semibold text-slate-900">Monthly</div>
            <p className="mt-2 text-sm text-slate-600">Flexible month-to-month access.</p>
            <button
              type="button"
              onClick={() => startCheckout("monthly")}
              disabled={loading !== null}
              className="mt-5 w-full rounded-full bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {loading === "monthly" ? "Redirecting..." : "Continue with monthly"}
            </button>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5">
            <div className="text-sm font-semibold text-slate-900">Yearly</div>
            <p className="mt-2 text-sm text-slate-600">Best value for committed members.</p>
            <button
              type="button"
              onClick={() => startCheckout("yearly")}
              disabled={loading !== null}
              className="mt-5 w-full rounded-full bg-indigo-700 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60"
            >
              {loading === "yearly" ? "Redirecting..." : "Continue with yearly"}
            </button>
          </div>
        </div>

        <p className="mt-6 text-sm text-slate-600">
          New here?{" "}
          <Link href="/signup" className="font-medium text-indigo-700 hover:underline">
            Create an account and choose a charity first
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
