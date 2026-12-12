import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const cookieStore = await cookies();
  let accessToken = cookieStore.get("spotify_access_token")?.value;
  const refreshToken = cookieStore.get("spotify_refresh_token")?.value;
  if (!accessToken && !refreshToken) {
    return NextResponse.json({ connected: false }, { status: 200 });
  }

  let profileResponse = accessToken
    ? await fetch("https://api.spotify.com/v1/me", {
        headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store",
      })
    : null;

  if (!profileResponse || profileResponse.status === 401) {
    const clientId = process.env.SPOTIFY_CLIENT_ID;
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
    if (!refreshToken || !clientId || !clientSecret) {
      return NextResponse.json({ connected: false, error: "Please reconnect Spotify." }, { status: 401 });
    }
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const refreshResponse = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
      cache: "no-store",
    });
    const refreshed = await refreshResponse.json();
    if (!refreshResponse.ok || typeof refreshed.access_token !== "string" || !refreshed.access_token) {
      return NextResponse.json({ connected: false, error: "Spotify session expired. Please reconnect." }, { status: 401 });
    }
    const refreshedAccessToken: string = refreshed.access_token;
    accessToken = refreshedAccessToken;
    cookieStore.set("spotify_access_token", refreshedAccessToken, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/", maxAge: Math.max(60, Number(refreshed.expires_in || 3600)),
    });
    if (refreshed.refresh_token) {
      cookieStore.set("spotify_refresh_token", refreshed.refresh_token, {
        httpOnly: true, secure: process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
      });
    }
    profileResponse = await fetch("https://api.spotify.com/v1/me", {
      headers: { Authorization: `Bearer ${refreshedAccessToken}` }, cache: "no-store",
    });
  }

  if (!profileResponse.ok) {
    return NextResponse.json({ connected: false, error: "Could not load your Spotify profile." }, { status: 502 });
  }
  const profile = await profileResponse.json();
  return NextResponse.json({
    connected: true,
    profile: {
      display_name: profile.display_name,
      email: profile.email,
      images: profile.images,
      external_url: profile.external_urls?.spotify,
      product: profile.product,
    },
  });
}
