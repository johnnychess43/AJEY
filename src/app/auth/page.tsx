"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Mail, Lock, UserRound, Sparkles, Github } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import "./lamp-switch.css";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [lampOn, setLampOn] = useState(true);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const supabase = createClient();
    if (!supabase) {
      setError("AJEY authentication is not connected yet. Please check the Supabase environment settings.");
      setBusy(false); return;
    }
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email, password, options: { data: { display_name: name.trim() || "AJEY learner" } }
        });
        if (authError) throw authError;
        if (data.user && data.session) {
          await supabase.from("profiles").upsert({ id: data.user.id, display_name: name.trim() || "AJEY learner" });
          router.push("/"); router.refresh();
        } else {
          setNotice("Your account is ready. Check your email to confirm your address, then sign in.");
          setMode("login");
        }
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        if (data.user) {
          await supabase.from("profiles").upsert({
            id: data.user.id,
            display_name: data.user.user_metadata.display_name || "AJEY learner"
          });
        }
        router.push("/"); router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to authenticate. Please try again.");
    } finally { setBusy(false); }
  }

  async function resetPassword() {
    setError(""); setNotice("");
    const supabase = createClient();
    if (!supabase) { setError("Authentication is not connected yet."); return; }
    if (!email.trim()) { setError("Enter your email address first, then choose Forgot password."); return; }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`
    });
    if (resetError) setError(resetError.message);
    else setNotice("Password reset link sent. Check your email.");
  }

  async function socialSignIn(provider: "google" | "github") {
    setError(""); setNotice("");
    const supabase = createClient();
    if (!supabase) { setError("Authentication is not connected yet."); return; }
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth` }
    });
    if (oauthError) setError(oauthError.message);
  }

  return (
    <main className={`ajey-auth min-h-screen${lampOn ? "" : " lamp-is-off"}`}>
      <div className="auth-topbar">
        <Link href="/" className="auth-back"><ArrowLeft size={15}/> Back to AJEY</Link>
        <div className="auth-brand"><span className="auth-brand-mark">A</span><span>AJEY</span><small>LEARN · PLAN · GROW</small></div>
      </div>

      <div className="auth-stage">
        <section className="lamp-scene" aria-label={lampOn ? "Lit desk lamp. Pull the cord to switch it off." : "Unlit desk lamp. Pull the cord to switch it on."}>
          <div className="lamp-aura"/>
          <div className="lamp-light-cone"/>
          <div className="lamp">
            <div className="lamp-shade"><span/></div>
            <button
              type="button"
              className="lamp-pull-switch"
              onClick={() => setLampOn(current => !current)}
              aria-pressed={lampOn}
              aria-label={lampOn ? "Turn lamp off" : "Turn lamp on"}
              title={lampOn ? "Pull to switch the light off" : "Pull to switch the light on"}
            >
              <span className="lamp-pull-string" aria-hidden="true"/>
              <span className="lamp-pull-knob" aria-hidden="true"/>
              <span className="lamp-pull-label" aria-hidden="true">PULL</span>
            </button>
            <div className="lamp-upper-arm"/>
            <div className="lamp-joint"/>
            <div className="lamp-lower-arm"/>
            <div className="lamp-foot-joint"/>
            <div className="lamp-base"/>
            <div className="lamp-cord"/>
          </div>
          <div className="lamp-floor-glow"/>
          <div className="lamp-caption"><span className="lamp-caption-dot"/> YOUR SPACE TO THINK BIGGER</div>
          <div className="lamp-side-note">A little focus can change everything.</div>
        </section>

        <section className="auth-card-wrap">
          <div className="auth-card">
            <div className="auth-card-kicker"><Sparkles size={12}/> YOUR SPACE</div>
            <div className="auth-card-heading">
              <h1>{mode === "login" ? "Welcome" : "Sign Up"}</h1>
              <p>{mode === "login" ? "Log in to continue your journey." : "Create an account and get started."}</p>
            </div>
            <div className="auth-tabs">
              <button type="button" onClick={() => { setMode("login"); setError(""); setNotice(""); }} className={mode === "login" ? "active" : ""}>Login</button>
              <button type="button" onClick={() => { setMode("signup"); setError(""); setNotice(""); }} className={mode === "signup" ? "active" : ""}>Sign Up</button>
            </div>

            <form onSubmit={submit} className="auth-form">
              {mode === "signup" && <label className="auth-field"><span>Name</span><div className="auth-input"><UserRound size={15}/><input required value={name} onChange={e => setName(e.target.value)} placeholder="Your name" autoComplete="name"/></div></label>}
              <label className="auth-field"><span>Email</span><div className="auth-input"><Mail size={15}/><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email"/></div></label>
              <label className="auth-field"><span>Password</span><div className="auth-input"><Lock size={15}/><input required minLength={8} type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === "signup" ? "Create a password" : "Enter password"}/><button type="button" className="auth-eye" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={15}/> : <Eye size={15}/>}</button></div></label>

              {mode === "login" && <div className="auth-options"><label className="auth-remember"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/> <span>Remember me</span></label><button type="button" className="auth-forgot" onClick={resetPassword}>Forgot password?</button></div>}
              {error && <p role="alert" className="auth-error">{error}</p>}
              {notice && <p role="status" className="auth-notice">{notice}</p>}
              <button disabled={busy} className="auth-submit">{busy ? "Please wait…" : mode === "login" ? "Log In" : "Create Account"}</button>
            </form>

            <div className="auth-divider"><span/> <small>OR CONTINUE WITH</small> <span/></div>
            <div className="auth-socials">
              <button type="button" onClick={() => socialSignIn("google")}><span className="google-g">G</span> Google</button>
              <button type="button" onClick={() => socialSignIn("github")}><Github size={15}/> GitHub</button>
            </div>
            <p className="auth-terms">By continuing, you agree to use AJEY responsibly.</p>
          </div>
          <div className="auth-footer">AJEY <span>·</span> Learn. Plan. Remember. Grow.</div>
        </section>
      </div>
    </main>
  );
}
