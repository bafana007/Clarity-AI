import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, Sparkles, User } from "lucide-react";
import { auth } from "./firebase.js";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "firebase/auth";

export default function LoginLanding({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      setChecking(false);
      if (user) onAuthenticated(user);
    });
    return unsub;
  }, [onAuthenticated]);

  const handleAuth = async e => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(err.code === "auth/wrong-password" || err.code === "auth/invalid-email" || err.code === "auth/user-not-found"
        ? "Invalid email or password."
        : err.code === "auth/email-already-in-use"
          ? "An account already exists for this email."
          : err.message || "Authentication failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="public-site">
        <div style={{display:"flex",justifyContent:"center",alignItems:"center",minHeight:"80vh",color:"#a2abc0"}}>
          Signing in…
        </div>
      </div>
    );
  }

  return (
    <div className="public-site">
      <nav className="public-nav">
        <button className="public-brand" aria-label="Clarity home">clarity<span className="brand-dot">.</span></button>
        <div className="public-nav-links">
          <button className="public-login-link" onClick={()=>setMode("login")}>{mode==="login"?"Log in":"Sign in"}</button>
          <button className="public-login-link" onClick={()=>setMode("signup")}>{mode==="login"?"Create account":"Sign up"}</button>
        </div>
      </nav>

      <div className="index-shell">
        <aside className="index-login-side">
          <div className="login-card">
            <div className="login-card-icon"><Lock size={19}/></div>
            <h2>{mode==="login"?"Welcome back":"Create your account"}</h2>
            <p className="login-intro">{mode==="login"?"Sign in to your workspace to organise notes, extract text from images, and turn thoughts into action.":"Join Clarity to keep your notes and tasks synced across your devices."}</p>
            <form onSubmit={handleAuth} className="login-form">
              <label>Email address</label>
              <input type="email" autoComplete={mode==="login"?"email":"new-email"} required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@clarity.ai" />
              <label>Password</label>
              <div className="pw-group">
                <input type={showPw?"text":"password"} autoComplete={mode==="login"?"current-password":"new-password"} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" />
                <button type="button" className="index-toggle-pw" onClick={()=>setShowPw(!showPw)} aria-label={showPw?"Hide password":"Show password"}>{showPw?<EyeOff size={14}/>:<Eye size={14}/>}</button>
              </div>
              {error&&<div className="index-error">{error}</div>}
              <button className="login-submit" type="submit" disabled={busy}>{busy?<><span className="spinner" style={{width:14,height:14}}/> {mode==="login"?"Signing in…":"Creating account…"}</>:<><Mail size={15}/> {mode==="login"?"Sign in":"Create account"}</>}</button>
            </form>
            <div className="login-divider"><span>{mode==="login"?"Or":"Already have an account?"}</span><span/></div>
            <button type="button" className="login-demo-button" onClick={()=>setMode(mode==="login"?"signup":"login")}>
              {mode==="login"?"Create an account":"Sign in instead"}
            </button>
            <div className="login-privacy"><Check size={12}/><span>Private by default — your notes stay on this device and sync to your account.</span></div>
          </div>
          <div className="index-login-footer">
            <button className="index-signup-link" onClick={()=>{setEmail("");setPassword("");setError("");}}>Back to home</button>
          </div>
        </aside>

        <section className="index-hero-side">
          <div className="index-eyebrow"><span/> YOUR PERSONAL AI ORGANIZER</div>
          <h1>Capture everything.<br/><strong>Clarity does the rest.</strong></h1>
          <p>Pull text from handwritten notes, screenshots, scans, diagrams and tables. Get instant summaries, key points and actionable tasks — all in one workspace.</p>
          <div className="index-actions">
            <button className="landing-primary">Start free <ArrowRight size={16}/></button>
            <button className="landing-secondary">Watch demo</button>
          </div>
          <div className="index-proof">
            <span><Check size={11}/> Handwritten notes</span>
            <span><Check size={11}/> Screenshots &amp; scans</span>
            <span><Check size={11}/> Diagrams &amp; tables</span>
            <span><Check size={11}/> Auto summaries</span>
          </div>
          <div className="index-visual">
            <div className="index-card index-card-a">
              <div className="index-card-head"><Sparkles size={13}/><span>Clarity AI</span></div>
              <div className="index-card-body">
                <div className="index-stat"><strong>4</strong><small>action items</small></div>
                <div className="index-stat"><strong>2</strong><small>key points</small></div>
              </div>
              <div className="index-card-foot">
                <div className="index-task"><div className="index-check">✓</div><div><strong>Review mobile page</strong><small>Today · High</small></div></div>
                <div className="index-task"><div className="index-check index-check-empty"/><div><strong>Send final copy</strong><small>Fri · Medium</small></div></div>
              </div>
            </div>
            <div className="index-card index-card-b">
              <div className="index-chip">Image → text</div>
              <div className="index-note-preview">"Revise 1NF to BCNF and practise SQL joins this weekend."</div>
              <div className="index-note-meta">Scanned study notes · 2 min read</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
