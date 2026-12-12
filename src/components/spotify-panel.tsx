"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Music2, RefreshCw, Unplug } from "lucide-react";

type SpotifyProfile = {
  display_name?: string;
  email?: string;
  images?: { url: string }[];
  external_url?: string;
  product?: string;
};

export default function SpotifyPanel() {
  const [profile, setProfile] = useState<SpotifyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProfile() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/spotify/me", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not check Spotify connection.");
      setProfile(data.connected ? data.profile : null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not connect to Spotify.");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadProfile(); }, []);

  async function disconnect() {
    await fetch("/api/spotify/disconnect", { method: "POST" });
    setProfile(null);
    setError("");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="panel overflow-hidden p-6 md:p-8">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1ed760]/10 text-[#1ed760]">
          <Music2 size={30}/>
        </div>
        <div className="text-[10px] font-extrabold tracking-[.2em] text-[#d6a83d]">AJEY × SPOTIFY</div>
        <h1 className="mt-2 text-2xl font-black">Your study music space</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-[#aaa1b4]">
          Connect your Spotify account to bring your listening profile into AJEY and keep your study music close.
        </p>
        {loading ? <p className="mt-6 text-xs text-[#aaa1b4]">Checking Spotify connection…</p> : profile ? (
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-[#3b3347] p-4">
            {profile.images?.[0]?.url ? <img src={profile.images[0].url} alt="" className="h-14 w-14 rounded-full object-cover"/> : <div className="grid h-14 w-14 place-items-center rounded-full bg-[#1ed760]/10 text-[#1ed760]"><Music2/></div>}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-extrabold">{profile.display_name || "Spotify listener"}</div>
              <div className="mt-1 text-xs text-[#aaa1b4]">{profile.email || "Spotify account connected"}</div>
              <div className="mt-1 text-[10px] text-[#1ed760]">Connected · {profile.product || "Spotify account"}</div>
            </div>
            {profile.external_url && <a href={profile.external_url} target="_blank" rel="noreferrer" className="text-xs font-bold text-[#1ed760]">Open Spotify <ExternalLink size={13} className="ml-1 inline"/></a>}
            <button onClick={disconnect} className="inline-flex items-center gap-2 rounded-xl border border-[#55475d] px-3 py-2 text-xs font-bold text-[#d5cddd]"><Unplug size={14}/> Disconnect</button>
          </div>
        ) : (
          <a href="/api/spotify/connect" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1ed760] px-5 py-3 text-xs font-extrabold text-[#102315] hover:bg-[#35e574]">
            <Music2 size={16}/> Connect Spotify
          </a>
        )}
        {error && <p role="status" className="mt-4 text-xs text-rose-300">{error}</p>}
        <button onClick={loadProfile} className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#aaa1b4]"><RefreshCw size={13}/> Refresh connection</button>
      </section>
      <section className="panel p-6">
        <h2 className="font-extrabold">Study playlist shortcut</h2>
        <p className="mt-2 text-xs leading-6 text-[#aaa1b4]">Explore focus music, instrumental study sessions and calm background sounds on Spotify.</p>
        <a href="https://open.spotify.com/search/study%20focus%20instrumental" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#1ed760]">Find study playlists <ExternalLink size={13}/></a>
      </section>
    </div>
  );
}
