import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set("webdev_app_session", "", { httpOnly: true, secure: true, sameSite: "none", path: "/", maxAge: 0 });
  response.cookies.set("yatramind_oauth_nonce", "", { httpOnly: true, secure: true, sameSite: "none", path: "/api/auth/callback", maxAge: 0 });
  return response;
}
