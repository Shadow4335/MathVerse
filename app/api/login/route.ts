import { NextResponse } from "next/server";
import { AUTH_COOKIE, authToken } from "@/lib/auth";
export async function POST(req: Request) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return NextResponse.json({ ok: true, note: "APP_PASSWORD not set" });
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (password !== pw) return NextResponse.json({ ok: false }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, await authToken(pw), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 60 });
  return res;
}
