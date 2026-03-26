"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

const drawOptions = [
  {
    id: "random",
    title: "Random Match",
    copy: "A classic lottery-style pull every month.",
  },
  {
    id: "algorithmic",
    title: "Algorithmic Match",
    copy: "Weighted by the most/least frequent scores across subscribers.",
  },
] as const;

export default function HomePage() {
  const [drawMode, setDrawMode] = useState<(typeof drawOptions)[number]["id"]>("random");
  const [featured, setFeatured] = useState<Array<{ id: string; name: string; image_url?: string }>>([]);

  const activeOption = useMemo(() => {
    return drawOptions.find((o) => o.id === drawMode) ?? drawOptions[0];
  }, [drawMode]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/charities");
        const json = await res.json().catch(() => null);
        const items = (json?.data ?? json?.charities ?? []) as Array<any>;
        const featuredItems = items.filter((c) => c.featured).slice(0, 3).map((c) => ({
          id: c.id,
          name: c.name,
          image_url: c.image_url,
        }));
        if (!cancelled) setFeatured(featuredItems);
      } catch {
        // Non-blocking: homepage still renders without the spotlight section.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="pb-16 pt-10">
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white/70 p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0">
          <motion.div
            className="absolute -top-24 left-1/2 h-[260px] w-[260px] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-2xl"
            animate={{ scale: [1, 1.12, 1], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute bottom-[-120px] right-[-120px] h-[280px] w-[280px] rounded-full bg-emerald-500/10 blur-2xl"
            animate={{ scale: [1, 1.08, 1], opacity: [0.7, 0.95, 0.7] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
              Monthly draws + charity impact
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Scores you enter.
              <span className="block text-indigo-700">Good you fund.</span>
            </h1>
            <p className="mt-4 text-slate-700">
              Subscribe to Digital Heroes, add your latest five Stableford scores, and join the monthly
              draw pool that splits prizes across 5-, 4-, and 3-number match tiers.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/subscribe"
                className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-medium text-white hover:bg-slate-800"
              >
                Choose a plan
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-medium text-slate-900 hover:bg-slate-50"
              >
                Create account
              </Link>
              <Link href="/charities" className="inline-flex justify-center rounded-full px-6 py-3 text-sm font-medium text-slate-800 hover:bg-slate-100">
                Browse charities
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 p-5 text-white">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium">Draw logic preview</div>
              <div className="inline-flex rounded-full bg-white/10 p-1">
                {drawOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setDrawMode(opt.id)}
                    className={[
                      "rounded-full px-3 py-1 text-xs font-medium transition",
                      drawMode === opt.id ? "bg-white text-slate-900" : "text-white/80 hover:text-white",
                    ].join(" ")}
                    type="button"
                  >
                    {opt.id === "random" ? "Random" : "Algorithm"}
                  </button>
                ))}
              </div>
            </div>
            <motion.div
              key={drawMode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mt-4 space-y-2"
            >
              <div className="text-lg font-semibold">{activeOption.title}</div>
              <div className="text-sm text-white/80">{activeOption.copy}</div>
              <div className="mt-3 rounded-xl border border-white/15 bg-white/5 p-4 text-xs leading-relaxed">
                Tip: Enter your latest 5 scores (Stableford, 1–45). The platform compares your set
                against the monthly 5-, 4-, and 3-number match draws.
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          { title: "Subscribe", body: "Monthly or yearly billing through Stripe, with subscription gating." },
          { title: "Enter scores", body: "Submit up to 5 dates. Only the latest 5 are kept and shown newest-first." },
          { title: "Win + fund charity", body: "Prizes split by match tier. Winners verify proof via admin review." },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-sm font-semibold text-slate-900">{card.title}</div>
            <div className="mt-2 text-sm text-slate-700">{card.body}</div>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
        <div className="text-lg font-semibold text-slate-900">Match tiers (monthly)</div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            { tier: "5-Number Match", share: "40%", rollover: "Jackpot rolls over if no winner" },
            { tier: "4-Number Match", share: "35%", rollover: "No rollover" },
            { tier: "3-Number Match", share: "25%", rollover: "No rollover" },
          ].map((t) => (
            <div key={t.tier} className="rounded-2xl bg-slate-50 p-5">
              <div className="text-sm font-semibold text-slate-900">{t.tier}</div>
              <div className="mt-2 text-2xl font-semibold text-indigo-700">{t.share}</div>
              <div className="mt-2 text-sm text-slate-700">{t.rollover}</div>
            </div>
          ))}
        </div>
      </section>

      {featured.length > 0 ? (
        <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-lg font-semibold text-slate-900">Spotlight charity</div>
              <div className="mt-1 text-sm text-slate-600">A few featured causes to start with.</div>
            </div>
            <Link href="/charities" className="text-sm font-medium text-indigo-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {featured.map((c) => (
              <Link
                key={c.id}
                href={`/charities/${c.id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-4 hover:border-indigo-200"
              >
                <div className="relative h-20 w-20 overflow-hidden rounded-2xl bg-slate-50">
                  {c.image_url ? <Image src={c.image_url} alt={c.name} fill className="object-cover" /> : null}
                </div>
                <div className="mt-3 font-semibold text-slate-900 group-hover:text-indigo-700">{c.name}</div>
                <div className="mt-1 text-xs text-slate-500">Tap to learn more</div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

