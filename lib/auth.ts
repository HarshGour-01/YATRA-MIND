import { jwtVerify } from "jose";
import type { NextRequest } from "next/server";

export type AppUser = { id: string; name: string | null; email: string | null; provider: "manus" };

function baseApi() {
  return process.env.MANUS_OAUTH_API_URL?.replace(/\/$/, "") ?? "";
}

async function identityForAccessToken(accessToken: string): Promise<AppUser | null> {
  const api = baseApi();
  if (!api) return null;
  try {
    const response = await fetch(`${api}/webdev.v1.WebDevAuthPublicService/GetUserInfo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return null;
    const info = await response.json() as { openId?: string; name?: string; email?: string };
    if (!info.openId) return null;
    return { id: info.openId, name: info.name ?? null, email: info.email ?? null, provider: "manus" };
  } catch {
    return null;
  }
}

export async function getCurrentUser(request: NextRequest): Promise<AppUser | null> {
  const token = request.cookies.get("webdev_app_session")?.value;
  if (!token) return null;

  const jwtSecret = process.env.MANUS_JWT_SECRET;
  const projectId = process.env.MANUS_PROJECT_ID;
  if (jwtSecret && projectId) {
    try {
      const verified = await jwtVerify(token, new TextEncoder().encode(jwtSecret), { algorithms: ["HS256"] });
      const claims = verified.payload;
      if (claims.appId === projectId && typeof claims.openId === "string" && claims.openId.length > 0) {
        return {
          id: claims.openId,
          name: typeof claims.name === "string" ? claims.name : null,
          email: typeof claims.email === "string" ? claims.email : null,
          provider: "manus"
        };
      }
    } catch {
      // OAuth access tokens are opaque; validate those through the identity endpoint below.
    }
  }

  return identityForAccessToken(token);
}

export async function getManusIdentity(accessToken: string) {
  return identityForAccessToken(accessToken);
}
