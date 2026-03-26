# Digital Heroes — Golf Charity Subscription Platform

Full-stack reference implementation for the **Golf Charity Subscription** PRD: Stripe subscriptions, Stableford score entry with a rolling “latest 5”, monthly draw engine (random + score-weighted), charity selection, winner proof uploads, and an admin control panel.

## Tech

- **Next.js (App Router) + TypeScript + Tailwind + Framer Motion**
- **Supabase** (Auth, Postgres, Row Level Security, Storage bucket `winner-proofs`)
- **Stripe** (Checkout subscriptions + webhooks)
- **Resend** (transactional email for draw winners + verification outcomes when `RESEND_*` is set)

See `TECH_STACK_AND_RATIONALE.md` for design notes.

## Local setup

1. Copy `env.example` → `.env.local` and fill in keys.
2. In Supabase SQL editor, run `supabase/migrations/001_initial.sql`.
3. Create Stripe Products/Prices for monthly + yearly plans; copy price IDs into `.env.local`.
4. Install & run:

```bash
npm install
npm run dev
```

5. Create a subscriber account via `/signup`, complete **`/subscribe`** checkout (Stripe test mode is fine), then use **`/dashboard`** for scores.
6. Promote your user to admin (SQL in Supabase):

```sql
update public.profiles
set role = 'admin'
where id = '<your auth.users id>';
```

7. Open **`/admin`** to simulate draws, publish a month, and approve/reject proof.

## Email (Resend)

Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `.env.local` (verified domain or Resend’s test sender).

- **Admin publishes a simulation draw** → emails go to every **prize winner** for that draw (`/api/admin/draw/publish`).
- **Admin approves/rejects proof** → email to that subscriber (`/api/admin/verify`).
- **Cron runs the official monthly draw** → same winner emails as above (`/api/cron/monthly-draw`).

If Resend is not configured, the app still works; emails are skipped and errors are logged where applicable.

## Monthly cron (Vercel)

1. Set **`CRON_SECRET`** in Vercel Environment Variables (long random string).
2. Vercel Cron will call **`GET /api/cron/monthly-draw`** per `vercel.json` (default: **12:00 UTC on the 1st** of each month). Vercel attaches `Authorization: Bearer <CRON_SECRET>` automatically when `CRON_SECRET` is set.
3. Optional: override logic with **`DRAW_LOGIC_MODE=random`** or **`algorithmic`**.
4. Optional: **`GET /api/cron/monthly-draw?period_month=2026-03`** for a specific month (still requires auth).

Local manual test:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" "http://localhost:3000/api/cron/monthly-draw"
```

## Next.js proxy (auth session refresh)

`middleware.ts` was migrated to **`proxy.ts`** (Next.js 16 naming). It refreshes the Supabase session cookie on each matched request, same behaviour as before.

## Draw engine behaviour

- **Eligibility**: active subscriptions (`status = active`, `current_period_end` in the future) with **exactly five** saved scores.
- **Ticket**: five distinct integers from **1–45** (random uniform, or weighted by global frequency of eligible subscribers’ scores).
- **Match**: count of a user’s scores that appear in the ticket set; prize tiers at **5 / 4 / 3** matches.
- **Pools** (PRD split): **40% / 35% / 25%** of `PRIZE_POOL_CENTS_PER_ACTIVE_SUB * active_subscriber_count`, with **tier-5 jackpot carry** when nobody hits five matches.
- **Simulation draws** ignore jackpot carry and are not visible to public queries until published.

## Deployment notes (PRD)

- Deploy frontend/API to **Vercel** (new account per assignment brief).
- Use a **fresh Supabase** project; keep service role + Stripe secrets in Vercel env vars only.
- Configure Stripe webhook URL → `/api/stripe/webhook` with the signing secret from Stripe.

## Project structure (high level)

- `app/` — marketing pages, dashboards, Route Handlers (`app/api/*`)
- `lib/draw/` — draw + prize allocation helpers
- `lib/supabase/*` — browser, server (cookies), service-role admin, anon public client
- `supabase/migrations/` — SQL schema, RLS, storage policies, seed charities
