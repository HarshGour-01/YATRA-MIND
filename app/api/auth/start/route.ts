import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const portal = process.env.MANUS_OAUTH_PORTAL_URL?.replace(/\/$/, "");
  const appId = process.env.MANUS_PROJECT_ID;
  if (!portal || !appId) return NextResponse.json({ error: "Manus sign-in is not configured for this project." }, { status: 503 });

  let payload: { origin?: string };
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid sign-in request." }, { status: 400 }); }
  const browserOrigin = request.headers.get("origin");
  let originUrl: URL;
  try { originUrl = new URL(payload.origin ?? ""); } catch { return NextResponse.json({ error: "A valid browser origin is required." }, { status: 400 }); }
  if (!browserOrigin || originUrl.origin !== browserOrigin || !["https:", "http:"].includes(originUrl.protocol) || originUrl.username || originUrl.password) {
    return NextResponse.json({ error: "The sign-in origin could not be validated." }, { status: 400 });
  }

  const redirectUri = `${originUrl.origin}/api/auth/callback`;
  const nonce = randomBytes(32).toString("base64url");
  const issuedAt = Date.now();
  const state = Buffer.from(JSON.stringify({ redirectUri, nonce, issuedAt }), "utf8").toString("base64");
  const authorization = new URL(`${portal}/app-auth`);
  authorization.searchParams.set("appId", appId);
  authorization.searchParams.set("redirectUri", redirectUri);
  authorization.searchParams.set("state", state);
  authorization.searchParams.set("responseType", "code");

  const response = NextResponse.json({ authorizationUrl: authorization.toString() });
  const https = originUrl.protocol === "https:";
  response.cookies.set("yatramind_oauth_nonce", nonce, {
    httpOnly: true,
    secure: https,
    sameSite: https ? "none" : "lax",
    path: "/api/auth/callback",
    maxAge: 600
  });
  return response;
}
