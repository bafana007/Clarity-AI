import React, { useState } from "react";
import { Check, Eye, EyeOff, Lock, Mail, Sparkles } from "lucide-react";
import { auth } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";

export function LoginCard() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAuth(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      if (onAuthenticated) onAuthenticated();
    } catch (authError) {
      setError(
        authError.code === "auth/wrong-password" ||
        authError.code === "auth/invalid-credential" ||
        authError.code === "auth/invalid-email" ||
        authError.code === "auth/user-not-found"
          ? "Invalid email or password."
          : authError.code === "auth/email-already-in-use"
            ? "An account already exists for this email."
            : authError.message || "Authentication failed. Try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-card">
      <div className="login-card-icon"><Lock size={19}/></div>
      <h2>{mode === "login" ? "Log in to Clarity" : "Create your account"}</h2>
      <p className="login-intro">
        {mode === "login"
          ? "Pick up where your best thinking happens."
          : "Create an account to keep your notes and tasks synced."}
      </p>
      <form onSubmit={handleAuth} className="login-form">
        <label htmlFor="clarity-email">Email address</label>
        <input
          id="clarity-email"
          type="email"
          autoComplete={mode === "login" ? "email" : "email"}
          required
          value={email}
          onChange={event => setEmail(event.target.value)}
          placeholder="you@example.com"
        />
        <label htmlFor="clarity-password">Password</label>
        <div className="pw-group">
          <input
            id="clarity-password"
            type={showPassword ? "text" : "password"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={6}
            required
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="At least 6 characters"
          />
          <button
            type="button"
            className="index-toggle-pw"
            onClick={() => setShowPassword(visible => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={14}/> : <Eye size={14}/>}
          </button>
        </div>
        {error && <div className="index-error" role="alert">{error}</div>}
        <button className="login-submit" type="submit" disabled={busy}>
          {busy
            ? <><span className="spinner" style={{ width: 14, height: 14 }}/> {mode === "login" ? "Signing in..." : "Creating account..."}</>
            : <><Mail size={15}/> {mode === "login" ? "Sign in" : "Create account"}</>}
        </button>
      </form>
      <div className="login-divider"><span>{mode === "login" ? "New to Clarity?" : "Already have an account?"}</span><span/></div>
      <button
        type="button"
        className="login-demo-button"
        onClick={() => { setMode(current => current === "login" ? "signup" : "login"); setError(""); }}
      >
        {mode === "login" ? "Create an account" : "Sign in instead"}
      </button>
      <p className="login-privacy"><Check size={14}/> Your workspace syncs securely to your account.</p>
    </div>
  );
}

export default function Login({ onAuthenticated }) {
  return (
    <main className="public-site">
      <header className="public-nav">
        <a className="public-brand" href="/" aria-label="Clarity home">clarity<span className="brand-dot">.</span></a>
        <nav className="public-nav-links" aria-label="Main navigation">
          <a href="/">Home</a>
        </nav>
      </header>
      <section className="login-layout">
        <div className="login-story">
          <div className="public-eyebrow"><span/> YOUR SPACE, READY WHEN YOU ARE</div>
          <h1>Welcome back to<br/><span>your clear mind.</span></h1>
          <p>Your notes, next steps, and plans belong in one calm place. Sign in to pick up where your best thinking happens.</p>
          <div className="login-story-note"><Sparkles size={17}/><span>Less noise. More meaningful progress.</span></div>
        </div>
        <LoginCard/>
      </section>
      <footer className="public-footer"><span>CLARITY</span><span>Less noise. More meaningful progress.</span></footer>
    </main>
  );
}
