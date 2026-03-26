import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!secret || !stripeSecret) {
    return NextResponse.json({ error: "Stripe webhook not configured" }, { status: 500 });
  }

  const stripe = new Stripe(stripeSecret);
  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Invalid signature";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.user_id ?? session.client_reference_id;
      const subId = session.subscription as string | null;
      const customerId = session.customer as string | null;
      if (!userId || !subId || !customerId) {
        return NextResponse.json({ received: true, warning: "missing metadata" });
      }

      const sub = await stripe.subscriptions.retrieve(subId);
      const item = sub.items.data[0];
      const priceId = typeof item?.price === "string" ? item.price : item?.price?.id;
      const plan =
        priceId === process.env.STRIPE_PRICE_MONTHLY_ID
          ? "monthly"
          : priceId === process.env.STRIPE_PRICE_YEARLY_ID
            ? "yearly"
            : null;

      const periodEndIso = subscriptionItemPeriodEndIso(item);

      await admin.from("subscriptions").upsert(
        {
          user_id: userId,
          stripe_customer_id: customerId,
          stripe_subscription_id: subId,
          plan,
          status: mapStripeStatus(sub.status),
          current_period_end: periodEndIso,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "stripe_subscription_id" },
      );
    }

    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.user_id;
      if (!userId) return NextResponse.json({ received: true });

      const item = sub.items.data[0];
      const priceId = typeof item?.price === "string" ? item.price : item?.price?.id;
      const periodEndIso = subscriptionItemPeriodEndIso(item);

      await admin.from("subscriptions").upsert(
        {
          user_id: userId,
          stripe_customer_id: sub.customer as string,
          stripe_subscription_id: sub.id,
          plan:
            priceId === process.env.STRIPE_PRICE_MONTHLY_ID
              ? "monthly"
              : priceId === process.env.STRIPE_PRICE_YEARLY_ID
                ? "yearly"
                : null,
          status:
            event.type === "customer.subscription.deleted" ? "canceled" : mapStripeStatus(sub.status),
          current_period_end: periodEndIso,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "stripe_subscription_id" },
      );
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Webhook handler failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

function mapStripeStatus(status: Stripe.Subscription.Status) {
  if (status === "active" || status === "trialing") return "active";
  if (status === "past_due") return "past_due";
  if (status === "canceled" || status === "unpaid") return "canceled";
  return status;
}

function subscriptionItemPeriodEndIso(item: Stripe.SubscriptionItem | undefined): string | null {
  if (!item?.current_period_end) return null;
  return new Date(item.current_period_end * 1000).toISOString();
}
