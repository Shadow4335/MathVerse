import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth";
export async function POST() { const r = NextResponse.json({ ok: true }); r.cookies.delete(AUTH_COOKIE); return r; }
