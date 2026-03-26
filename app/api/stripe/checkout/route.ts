import { NextResponse } from "next/server";
import { z } from "zod";
import Stripe from "stripe";
import { requireUser } from "@/lib/auth/guards";

const bodySchema = z.object({
  plan: z.enum(["monthly", "yearly"]),
});

export async function POST(req: Request) {
  const ctx = await requireUser();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const secret = process.env.STRIPE_SECRET_KEY;
  const priceMonthly = process.env.STRIPE_PRICE_MONTHLY_ID;
  const priceYearly = process.env.STRIPE_PRICE_YEARLY_ID;
  if (!secret || !priceMonthly || !priceYearly) {
    return NextResponse.json({ error: "Stripe is not configured on the server." }, { status: 500 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }

  const stripe = new Stripe(secret);
  const priceId = parsed.data.plan === "monthly" ? priceMonthly : priceYearly;

  const origin =
    req.headers.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${origin}/dashboard?checkout=success`,
    cancel_url: `${origin}/subscribe`,
    customer_email: ctx.user.email ?? undefined,
    client_reference_id: ctx.user.id,
    metadata: { user_id: ctx.user.id },
    subscription_data: {
      metadata: { user_id: ctx.user.id },
    },
  });

  return NextResponse.json({ url: session.url });
}
