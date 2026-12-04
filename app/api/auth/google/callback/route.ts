import { NextResponse } from "next/server";
import { buildSessionCookie, COOKIE_NAMES, verifyOauthState } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface TokenResponse {
  access_token?: string;
  id_token?: string;
  error?: string;
}

interface UserInfo {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = request.headers
    .get("cookie")
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("goodput_oauth_state="))
    ?.split("=")[1];

  if (!code || !state || !verifyOauthState(state, cookieState)) {
    return NextResponse.redirect(new URL("/signin?error=state", request.url));
  }

  const clientId = process.env.AUTH_GOOGLE_ID;
  const secret = process.env.AUTH_GOOGLE_SECRET;
  if (!clientId || !secret) {
    return NextResponse.redirect(new URL("/signin?error=google-unconfigured", request.url));
  }

  const redirectUri = new URL("/api/auth/google/callback", request.url).toString();
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: secret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  const token = (await tokenRes.json()) as TokenResponse;
  if (!token.access_token) {
    return NextResponse.redirect(new URL("/signin?error=token", request.url));
  }

  const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  if (!userRes.ok) {
    return NextResponse.redirect(new URL("/signin?error=userinfo", request.url));
  }
  const user = (await userRes.json()) as UserInfo;
  if (!user.email || !user.sub) {
    return NextResponse.redirect(new URL("/signin?error=profile", request.url));
  }

  const session = buildSessionCookie({
    userId: user.sub,
    email: user.email,
    name: user.name ?? user.email.split("@")[0],
    picture: user.picture ?? null,
    plan: "free",
  });

  const res = NextResponse.redirect(new URL("/welcome", request.url));
  res.cookies.set(COOKIE_NAMES.session, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  res.cookies.set("goodput_oauth_state", "", { path: "/", maxAge: 0 });
  return res;
}
