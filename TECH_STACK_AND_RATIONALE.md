# Tech Stack & Rationale (Golf Charity Subscription Platform)

This file explains the chosen stack for the PRD requirements: subscriptions (monthly/yearly), secure auth, score tracking, a monthly draw engine (random + algorithmic), charity contributions, admin verification, winner proof uploads, and analytics—deployed on Vercel with a fresh Supabase project.

## 1) Frontend: Next.js + TypeScript + Tailwind + Framer Motion

- **Next.js (React)**
  - Enables a single codebase for both UI and server-side route handlers.
  - Fits well with Vercel deployment and supports mobile-first responsive pages required by the PRD.
- **TypeScript**
  - Helps enforce correctness for score logic (Stableford range checks, “latest 5 scores” rule), draw/payout calculations, and role-based UI flows.
- **Tailwind CSS**
  - Produces fast iteration on a clean, emotion-driven UI without heavy component overhead.
  - Ensures consistent responsive styling across homepage, subscriber dashboard, and admin dashboard.
- **Framer Motion**
  - Provides subtle micro-interactions and motion-enhanced UX demanded in the PRD (without mimicking a traditional golf aesthetic).

## 2) Backend/API: Next.js Route Handlers + Zod

- **Next.js Route Handlers**
  - Centralizes API logic with the frontend app for simpler deployment and shared typing.
  - Makes it straightforward to implement server-only operations like draw execution, subscription validation, and admin-only actions.
- **Zod (request validation)**
  - Ensures input validation for score submissions, draw configuration, and winner proof workflows.
  - Reduces bugs in edge cases (invalid score range, missing dates, incorrect match selections).

## 3) Auth + Database: Supabase (Postgres + JWT/session + RLS)

- **Supabase Auth**
  - Provides secure authentication aligned with the PRD requirement (JWT or session based; Supabase uses JWT under the hood).
  - Simplifies user lifecycle handling (sign-up/login) for subscribers and admins.
- **Supabase Postgres**
  - Offers a solid relational model for:
    - subscriptions + renewal dates
    - score history (keep latest 5 per user)
    - charity selections + contribution percentages
    - draw results, winners, and payout status
    - winner verification submissions
- **Row Level Security (RLS)**
  - Enforces “subscribers get access, non-subscribers are restricted” directly at the database layer.
  - Enables admin-only visibility for winner verification and draw publishing, matching the PRD’s access control goals.

## 4) Payments: Stripe + Webhooks

- **Stripe subscriptions (monthly + yearly)**
  - Meets the PRD’s “Gateway Stripe (or equivalent PCI-compliant provider)” requirement.
  - Provides robust billing, renewal, cancellation, and payment state tracking.
- **Webhooks**
  - Ensures the database stays consistent with Stripe’s authoritative subscription state.
  - Lets us update Supabase records in real time for “active/inactive/renewal date” and draw eligibility checks.

## 5) Draw Engine + Cadence: TypeScript logic + Scheduled execution

- **Algorithm in TypeScript**
  - Keeps draw logic auditable and testable (random generation, plus algorithmic weighting by score frequency).
  - Supports multiple tiers (5-number, 4-number, 3-number matches) and payout splitting rules.
- **Monthly execution via scheduler**
  - The PRD requires once-per-month cadence plus admin simulation/publish controls.
  - Using a hosted scheduler (e.g., Vercel Cron or Supabase scheduled function) ensures consistent cadence in production.

## 6) Winner Proof Uploads: Supabase Storage

- **Supabase Storage**
  - Provides straightforward, secure file storage for “screenshot proof” uploads.
  - Integrates naturally with authenticated users and RLS patterns.

## 7) Email Notifications: Resend

- **Resend**
  - Simplifies transactional email delivery for:
    - system updates
    - draw results
    - winner alerts
  - Works cleanly with Vercel/server environments and avoids heavy email infrastructure setup for the assignment.

## 8) Admin Analytics UI: Chart.js (lightweight)

- **Chart.js (optional but practical)**
  - Enables admin “Reports & Analytics” with readable charts without adding complex infrastructure.
  - Keeps the admin UI fast and focused on decision-making.

## 9) Testing: Playwright (key user journeys)

- **Playwright**
  - Validates critical flows listed in the PRD testing checklist:
    - signup/login
    - subscription gating
    - score entry with “latest 5” rolling logic
    - draw publish and winner verification
    - dashboard functionality (subscriber + admin)

## Summary

This stack is chosen to directly satisfy the PRD features with minimal operational complexity:
- Supabase handles auth, data, RLS, and storage.
- Stripe handles subscription billing and payment lifecycle.
- Next.js + TypeScript ensures a cohesive full-stack implementation with strong typing.
- A scheduler + TypeScript draw logic ensures monthly cadence and correct payout computations.
