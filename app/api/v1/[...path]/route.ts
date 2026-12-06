import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function allowedRoute(route: string) {
  if (["status", "integrations/status", "assistant/status", "destinations", "budget/estimate", "auth/me", "trips", "conversations", "food/outlets", "food/compare", "shopping/shops", "shopping/compare", "market/search", "market/nearby", "market/save", "market/saved"].includes(route)) return true;
  const parts = route.split("/");
  if (parts[0] === "food" && parts[1] === "outlets" && /^[a-z0-9-]{1,80}$/.test(parts[2] ?? "")) {
    return parts.length === 3 || (parts.length === 4 && parts[3] === "menu");
  }
  if (parts[0] === "shopping" && parts[1] === "shops" && /^[a-z0-9-]{1,80}$/.test(parts[2] ?? "")) {
    return parts.length === 3 || (parts.length === 4 && parts[3] === "products");
  }
  if (parts[0] === "market" && parts[1] === "saved" && idPattern.test(parts[2] ?? "")) return parts.length === 3;
  if (parts[0] === "conversations" && idPattern.test(parts[1] ?? "")) {
    return parts.length === 2 || (parts.length === 3 && parts[2] === "reply");
  }
  if (parts[0] !== "trips" || !idPattern.test(parts[1] ?? "")) return false;
  return parts.length === 2 || (parts.length === 3 && parts[2] === "itinerary");
}

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxy(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const route = path.join("/");
  if (!allowedRoute(route)) return NextResponse.json({ error: "API route not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const base = process.env.YATRAMIND_BACKEND_URL ?? "http://127.0.0.1:8000";
  const target = new URL(`/api/v1/${route}`, base);
  target.search = request.nextUrl.search;
  const headers = new Headers({ Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
      cache: "no-store",
      signal: AbortSignal.timeout(route.endsWith("/reply") ? 35000 : 10000)
    });
    const body = await upstream.arrayBuffer();
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store"
      }
    });
  } catch {
    return NextResponse.json({ error: "The YatraMind API is unavailable right now.", code: "BACKEND_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
