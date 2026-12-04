import { NextResponse } from "next/server";
import Stripe from "stripe";
import { buildPlanCookie, COOKIE_NAMES } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  const key = process.env.STRIPE_SECRET_KEY;
  if (!sessionId || !key) {
    return NextResponse.redirect(new URL("/pricing?checkout=error", request.url));
  }
  try {
    const stripe = new Stripe(key);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.status !== "complete") {
      return NextResponse.redirect(new URL("/pricing?checkout=incomplete", request.url));
    }
    const plan = session.metadata?.plan === "team" ? "team" : "pro";
    const res = NextResponse.redirect(new URL("/checkout/success", request.url));
    res.cookies.set(COOKIE_NAMES.plan, buildPlanCookie(plan), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  } catch {
    return NextResponse.redirect(new URL("/pricing?checkout=error", request.url));
  }
}
