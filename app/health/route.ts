import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const base = process.env.YATRAMIND_BACKEND_URL ?? "http://127.0.0.1:8000";
  try {
    const api = await fetch(new URL("/health/ready", base), { cache: "no-store", signal: AbortSignal.timeout(3000) });
    if (!api.ok) return NextResponse.json({ status: "not_ready", service: "yatramind" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ status: "ok", service: "yatramind" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "not_ready", service: "yatramind" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
