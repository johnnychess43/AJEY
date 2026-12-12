import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://ajey-rosy.vercel.app";
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const cookieStore = await cookies();
  const returnedState = request.nextUrl.searchParams.get("state");
  const savedState = cookieStore.get("spotify_oauth_state")?.value;
  const code = request.nextUrl.searchParams.get("code");
  const denied = request.nextUrl.searchParams.get("error");

  cookieStore.delete("spotify_oauth_state");
  if (denied) return NextResponse.redirect(new URL("/?spotify_error=access_denied", origin));
  if (!code || !returnedState || !savedState || returnedState !== savedState) {
    return NextResponse.redirect(new URL("/?spotify_error=state_mismatch", origin));
  }
  if (!redirectUri || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/?spotify_error=missing_config", origin));
  }

  try {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    });
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
    });
    const tokens = await response.json();
    if (!response.ok || !tokens.access_token) {
      return NextResponse.redirect(new URL("/?spotify_error=token_exchange", origin));
    }

    const secure = process.env.NODE_ENV === "production";
    cookieStore.set("spotify_access_token", tokens.access_token, {
      httpOnly: true, secure, sameSite: "lax", path: "/",
      maxAge: Math.max(60, Number(tokens.expires_in || 3600)),
    });
    if (tokens.refresh_token) {
      cookieStore.set("spotify_refresh_token", tokens.refresh_token, {
        httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
      });
    }
    return NextResponse.redirect(new URL("/?spotify=connected", origin));
  } catch {
    return NextResponse.redirect(new URL("/?spotify_error=callback_failed", origin));
  }
}
