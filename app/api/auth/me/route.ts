import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const cookie = request.headers.get("cookie");
  if (!cookie?.split(";").some((part) => part.trim().startsWith("webdev_app_session="))) {
    return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
  }
  const base = process.env.YATRAMIND_BACKEND_URL ?? "http://127.0.0.1:8000";
  try {
    const upstream = await fetch(new URL("/api/v1/auth/me", base), {
      headers: { Cookie: cookie, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000)
    });
    const body = await upstream.text();
    return new NextResponse(body, {
      status: upstream.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  } catch {
    return NextResponse.json({ user: null, error: "Account storage is unavailable. Please retry shortly." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
