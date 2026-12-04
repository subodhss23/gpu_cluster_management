import { NextResponse } from "next/server";
import { COOKIE_NAMES } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const res = NextResponse.redirect(new URL("/", request.url));
  for (const name of [COOKIE_NAMES.session, COOKIE_NAMES.demo, COOKIE_NAMES.plan]) {
    res.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return res;
}
