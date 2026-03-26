"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

type Charity = {
  id: string;
  name: string;
  description?: string;
  image_url?: string;
  featured?: boolean;
};

export default function CharitiesPage() {
  const [charities, setCharities] = useState<Charity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/charities");
        const json = await res.json();
        const items: Charity[] = json.data ?? json.charities ?? [];
        if (!cancelled) setCharities(items);
      } catch {
        if (!cancelled) setError("Failed to load charities.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = charities.filter((c) => {
    if (featuredOnly && !c.featured) return false;
    if (!q.trim()) return true;
    const s = q.trim().toLowerCase();
    return c.name.toLowerCase().includes(s) || (c.description?.toLowerCase().includes(s) ?? false);
  });

  return (
    <div className="py-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Charity Directory</h1>
          <p className="mt-1 text-sm text-slate-600">Pick the impact you want your subscription to support.</p>
        </div>
        <Link href="/signup" className="rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-600">
          Choose charity
        </Link>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <label className="md:col-span-2 block">
          <div className="text-sm font-medium text-slate-800">Search</div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or description"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </label>
        <label className="block">
          <div className="text-sm font-medium text-slate-800">Featured</div>
          <select
            value={featuredOnly ? "1" : "0"}
            onChange={(e) => setFeaturedOnly(e.target.value === "1")}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="0">All</option>
            <option value="1">Featured only</option>
          </select>
        </label>
      </div>

      {loading ? <div className="mt-8 text-sm text-slate-600">Loading...</div> : null}
      {error ? <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div> : null}

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="md:col-span-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
            No charities match your filters.
          </div>
        ) : null}
        {filtered.map((c) => (
          <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-4">
              <div className="relative h-14 w-14 overflow-hidden rounded-xl bg-slate-100">
                {c.image_url ? (
                  <Image src={c.image_url} alt={c.name} fill className="object-cover" />
                ) : (
                  <div className="h-full w-full" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Link href={`/charities/${c.id}`} className="font-semibold text-slate-900 hover:underline">
                    {c.name}
                  </Link>
                  {c.featured ? <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">Featured</span> : null}
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  {c.description ? (c.description.length > 90 ? c.description.slice(0, 90) + "..." : c.description) : "No description yet."}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

