import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getIdentity } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const PRICE_ENV: Record<string, string | undefined> = {
  pro_monthly: process.env.STRIPE_PRICE_PRO_MONTHLY,
  pro_yearly: process.env.STRIPE_PRICE_PRO_YEARLY,
  team_seat: process.env.STRIPE_PRICE_TEAM_SEAT,
};

export async function POST(request: Request) {
  const identity = await getIdentity();
  if (!identity) {
    return NextResponse.redirect(new URL("/signin", request.url));
  }
  const form = await request.formData().catch(() => null);
  const planKey = String(form?.get("plan") ?? "pro_monthly");
  const key = process.env.STRIPE_SECRET_KEY;
  const price = PRICE_ENV[planKey];

  if (!key || !price) {
    return NextResponse.redirect(new URL("/pricing?checkout=unconfigured", request.url));
  }

  const stripe = new Stripe(key);
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: planKey === "team_seat" ? 5 : 1 }],
    success_url: `${origin}/api/stripe/sync?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing?checkout=canceled`,
    client_reference_id: identity.userId,
    customer_email: identity.demo ? undefined : identity.email,
    allow_promotion_codes: true,
    metadata: { plan: planKey === "team_seat" ? "team" : "pro", userId: identity.userId },
    subscription_data: { metadata: { plan: planKey === "team_seat" ? "team" : "pro", userId: identity.userId } },
  });

  if (!session.url) {
    return NextResponse.redirect(new URL("/pricing?checkout=error", request.url));
  }
  return NextResponse.redirect(session.url, 303);
}
