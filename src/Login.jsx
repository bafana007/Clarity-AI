import React, { useState } from "react";
import { Check, Eye, EyeOff, Lock, Mail, Sparkles } from "lucide-react";
import { auth } from "./firebase.js";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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

  return (
    <main className="public-site">
      <header className="public-nav">
        <button className="public-brand" aria-label="Clarity home">clarity<span className="brand-dot">.</span></button>
        <nav className="public-nav-links" aria-label="Main navigation">
          <button className="public-login-link">Create account</button>
        </nav>
      </header>

      <section className="login-layout">
        <div className="login-story">
          <div className="public-eyebrow"><span/> YOUR SPACE, READY WHEN YOU ARE</div>
          <h1>Welcome back to<br/><span>your clear mind.</span></h1>
          <p>Your notes, next steps, and plans belong in one calm place. Sign in to pick up where your best thinking happens.</p>
          <div className="login-story-note"><Sparkles size={17}/><span>Less noise. More meaningful progress.</span></div>
        </div>
        <div className="login-card">
          <div className="login-card-icon"><Lock size={19}/></div>
          <h2>{mode === "login" ? "Log in to Clarity" : "Create your account"}</h2>
          <p className="login-intro">{mode === "login" ? "Pick up where your best thinking happens." : "Join Clarity to keep your notes and tasks synced across your devices."}</p>
          <form onSubmit={handleAuth} className="login-form">
            <label>Email address</label>
            <input type="email" autoComplete={mode === "login" ? "email" : "new-email"} required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@clarity.ai" />
            <label>Password</label>
            <div className="pw-group">
              <input type={showPw ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
              <button type="button" className="index-toggle-pw" onClick={() => setShowPw(!showPw)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? <EyeOff size={14}/> : <Eye size={14}/>}</button>
            </div>
            {error && <div className="index-error">{error}</div>}
            <button className="login-submit" type="submit" disabled={busy}>{busy ? <><span className="spinner" style={{ width: 14, height: 14 }} /> {mode === "login" ? "Signing in…" : "Creating account…"}</> : <><Mail size={15}/> {mode === "login" ? "Sign in" : "Create account"}</>}</button>
          </form>
          <div className="login-divider"><span>{mode === "login" ? "Or" : "Already have an account?"}</span><span/></div>
          <button type="button" className="login-demo-button" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
            {mode === "login" ? "Create an account" : "Sign in instead"}
          </button>
          <p className="login-privacy"><Check size={14}/> Private by default — your notes stay on this device and sync to your account.</p>
        </div>
      </section>

      <footer className="public-footer"><span>CLARITY</span><span>© 2026 Clarity AI. All rights reserved.</span></footer>
    </main>
  );
}
