import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, Sparkles } from "lucide-react";
import App from "./App.jsx";

const DEMO = { email: "demo@clarity.ai", password: "clarity123" };

export default function LoginLanding() {
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("clarity-authed") === "true") setAuthed(true);
  }, []);

  function handleLogin(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    setTimeout(() => {
      if (email === DEMO.email && password === DEMO.password) {
        localStorage.setItem("clarity-authed", "true");
        setAuthed(true);
      } else {
        setError("Invalid email or password. Try demo@clarity.ai / clarity123");
      }
      setBusy(false);
    }, 700);
  }

  if (authed) return <App />;

  return (
    <div className="public-site">
      <nav className="public-nav">
        <button className="public-brand">clarity<span className="brand-dot">.</span></button>
        <div className="public-nav-links">
          <a href="#">Features</a><a href="#">Pricing</a><a href="#">About</a>
        </div>
        <button className="public-nav-cta">Get started</button>
      </nav>

      <div className="index-shell">
        <aside className="index-login-side">
          <div className="login-card">
            <div className="login-card-icon"><Lock size={19}/></div>
            <h2>Welcome back</h2>
            <p className="login-intro">Sign in to your workspace to organise notes, extract text from images, and turn thoughts into action.</p>
            <form onSubmit={handleLogin} className="login-form">
              <label>Email address</label>
              <input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@clarity.ai" />
              <div className="pw-group">
                <input type={showPw?"text":"password"} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" />
                <button type="button" className="index-toggle-pw" onClick={()=>setShowPw(!showPw)} aria-label={showPw?"Hide password":"Show password"}>{showPw?<EyeOff size={14}/>:<Eye size={14}/>}</button>
              </div>
              {error&&<div className="index-error">{error}</div>}
              <button className="login-submit" type="submit" disabled={busy}>{busy?<><span className="spinner" style={{width:14,height:14}}/> Signing in…</>:<><Mail size={15}/> Sign in</>}</button>
            </form>
            <div className="login-divider"><span>Or continue with</span><span/></div>
            <button className="login-demo-button" onClick={()=>{setEmail(DEMO.email);setPassword(DEMO.password);}}>Try demo account</button>
            <div className="login-privacy"><Check size={12}/><span>Private by default — your notes stay on this device.</span></div>
          </div>
          <div className="index-login-footer">New to Clarity? <button className="index-signup-link" onClick={()=>setEmail("")}>Create account</button></div>
        </aside>

        <section className="index-hero-side">
          <div className="index-eyebrow"><span/> The organiser for a clearer mind.</div>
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

      <footer className="public-footer"><span>CLARITY</span><span>© 2026 Clarity AI. All rights reserved.</span><span><a href="#" style={{color:"#a7aec2"}}>Privacy</a> · <a href="#" style={{color:"#a7aec2"}}>Terms</a></span></footer>
    </div>
  );
}
