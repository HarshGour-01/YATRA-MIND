import { NextRequest, NextResponse } from "next/server";
import { getManusIdentity } from "@/lib/auth";

export const runtime = "nodejs";

function consumeNonce(response: NextResponse, origin: string) {
  const secure = origin.startsWith("https://");
  response.cookies.set("yatramind_oauth_nonce", "", {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    path: "/api/auth/callback",
    maxAge: 0
  });
  return response;
}

function signInRedirect(origin: string, status: string) {
  const target = new URL("/sign-in", origin);
  target.searchParams.set("status", status);
  return consumeNonce(NextResponse.redirect(target), origin);
}

function invalidState() {
  const response = NextResponse.json({ error: "The sign-in state could not be validated. Start sign-in again." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  response.cookies.set("yatramind_oauth_nonce", "", { httpOnly: true, secure: true, sameSite: "none", path: "/api/auth/callback", maxAge: 0 });
  return response;
}

export async function GET(request: NextRequest) {
  const encodedState = request.nextUrl.searchParams.get("state");
  if (!encodedState) return invalidState();

  let state: { redirectUri?: string; nonce?: string; issuedAt?: number };
  try { state = JSON.parse(Buffer.from(encodedState, "base64").toString("utf8")); }
  catch { return invalidState(); }

  let callback: URL;
  try { callback = new URL(state.redirectUri ?? ""); }
  catch { return invalidState(); }

  const nonceCookie = request.cookies.get("yatramind_oauth_nonce")?.value;
  const stateAge = Date.now() - Number(state.issuedAt ?? 0);
  if (!nonceCookie || !state.nonce || nonceCookie !== state.nonce || stateAge < 0 || stateAge > 600_000 || callback.pathname !== "/api/auth/callback" || callback.search || callback.hash || callback.username || callback.password || !["https:", "http:"].includes(callback.protocol)) {
    return invalidState();
  }

  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) return signInRedirect(callback.origin, "cancelled");
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return signInRedirect(callback.origin, "exchange-failed");

  const api = process.env.MANUS_OAUTH_API_URL?.replace(/\/$/, "");
  const clientId = process.env.MANUS_PROJECT_ID;
  if (!api || !clientId) return signInRedirect(callback.origin, "not-configured");

  try {
    const exchange = await fetch(`${api}/webdev.v1.WebDevAuthPublicService/ExchangeToken`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, grantType: "authorization_code", code, redirectUri: callback.toString() }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000)
    });
    if (!exchange.ok) return signInRedirect(callback.origin, "exchange-failed");
    const tokens = await exchange.json() as { accessToken?: string };
    if (!tokens.accessToken) return signInRedirect(callback.origin, "exchange-failed");
    const user = await getManusIdentity(tokens.accessToken);
    if (!user) return signInRedirect(callback.origin, "identity-failed");

    const response = signInRedirect(callback.origin, "success");
    const https = callback.protocol === "https:";
    response.cookies.set("webdev_app_session", tokens.accessToken, {
      httpOnly: true,
      secure: https,
      sameSite: https ? "none" : "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30
    });
    return response;
  } catch {
    return signInRedirect(callback.origin, "exchange-failed");
  }
}
