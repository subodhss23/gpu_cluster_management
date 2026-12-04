import { NextResponse } from "next/server";
import { buildPlanCookie, COOKIE_NAMES } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Dev-only entitlement unlock. Disabled in production, where Stripe drives
 * entitlement through the webhook. This exists so the paywall can be tested
 * without a Stripe account.
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "disabled in production" }, { status: 403 });
  }
  const form = await request.formData().catch(() => null);
  const next = (form?.get("next") as string) || "/pricing";
  const res = NextResponse.redirect(new URL(next, request.url));
  res.cookies.set(COOKIE_NAMES.plan, buildPlanCookie("pro"), {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
