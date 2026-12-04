import { NextResponse } from "next/server";
import Stripe from "stripe";

export const dynamic = "force-dynamic";

/**
 * Stripe webhook. With no database configured this validates the signature and
 * acknowledges the event; entitlement for the current browser is applied by
 * /api/stripe/sync. Wire the handlers to Postgres when DATABASE_URL is set.
 */
export async function POST(request: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !secret) {
    return NextResponse.json({ error: "stripe not configured" }, { status: 400 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "missing signature" }, { status: 400 });
  }
  const body = await request.text();
  let event: Stripe.Event;
  try {
    const stripe = new Stripe(key);
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    return NextResponse.json({ error: `invalid signature: ${(err as Error).message}` }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      // Persist entitlement here once Postgres is configured. The event is
      // idempotent by event.id in the billing_events table.
      console.info("[stripe]", event.type, event.id);
      break;
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
