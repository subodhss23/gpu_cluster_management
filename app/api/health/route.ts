import { NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const identity = await getIdentity();
  return NextResponse.json({
    identity: identity
      ? { userId: identity.userId, name: identity.name, plan: identity.plan, demo: identity.demo }
      : null,
    plan: identity?.plan ?? "free",
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    dbConfigured: Boolean(process.env.DATABASE_URL),
    posthogConfigured: Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY),
  });
}
