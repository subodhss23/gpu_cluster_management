import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Identity, Plan } from "@/lib/auth/types";

const SESSION_COOKIE = "goodput_session";
const DEMO_COOKIE = "goodput_demo";
const PLAN_COOKIE = "goodput_plan";
const SECRET = process.env.AUTH_SECRET || "goodput-dev-only-secret-change-me";

interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  picture?: string | null;
  plan: Plan;
  exp: number;
}

function sign(value: string): string {
  return createHmac("sha256", SECRET).update(value).digest("base64url");
}

function encode(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function decode(raw: string): SessionPayload | null {
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now() / 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  return decode(raw);
}

export async function getPlanFromCookie(): Promise<Plan | null> {
  const jar = await cookies();
  return verifyPlan(jar.get(PLAN_COOKIE)?.value);
}

export function verifyPlan(raw: string | undefined): Plan | null {
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (payload.length !== expected.length) {
    // still compare safely
  }
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const [plan, expRaw] = Buffer.from(payload, "base64url").toString("utf8").split("|");
    if (!["pro", "team"].includes(plan)) return null;
    if (Number(expRaw) < Date.now() / 1000) return null;
    return plan as Plan;
  } catch {
    return null;
  }
}

export async function getIdentifiedPlan(session: SessionPayload | null): Promise<Plan> {
  const cookiePlan = await getPlanFromCookie();
  if (cookiePlan) return cookiePlan;
  return session?.plan ?? "free";
}

export async function getIdentity(): Promise<Identity | null> {
  const session = await getSession();
  if (session) {
    return {
      userId: session.userId,
      email: session.email,
      name: session.name,
      picture: session.picture,
      plan: await getIdentifiedPlan(session),
      demo: false,
    };
  }
  const jar = await cookies();
  if (jar.get(DEMO_COOKIE)?.value === "1") {
    return {
      userId: "demo-operator",
      email: "demo@goodput.local",
      name: "Demo Operator",
      picture: null,
      plan: await getIdentifiedPlan(null),
      demo: true,
    };
  }
  return null;
}

export async function isGoogleConfigured(): Promise<boolean> {
  return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

export function buildSessionCookie(payload: Omit<SessionPayload, "exp">): string {
  return encode({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30 });
}

export function buildPlanCookie(plan: Plan): string {
  const body = Buffer.from(`${plan}|${Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365}`).toString("base64url");
  return `${body}.${sign(body)}`;
}

export const COOKIE_NAMES = { session: SESSION_COOKIE, demo: DEMO_COOKIE, plan: PLAN_COOKIE } as const;

export function verifyOauthState(state: string, cookie: string | undefined): boolean {
  if (!cookie || !state) return false;
  const expected = sign(state);
  try {
    return timingSafeEqual(Buffer.from(cookie), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function signState(state: string): string {
  return sign(state);
}
