import React from "react";
import { ArrowRight, AudioLines, CalendarDays, Check, CheckCheck, ListTodo, Plus, Sparkles, Target } from "lucide-react";
import { LoginCard } from "./Login.jsx";

export default function Landing({ onLogin, onEnterWorkspace, onDemo, onAuthenticated }) {
  return (
    <main className="public-site">
      <header className="public-nav">
        <button className="public-brand" aria-label="Clarity home">clarity<span className="brand-dot">.</span></button>
        <nav className="public-nav-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <a href="#about">About</a>
          <button className="public-login-link" onClick={onLogin}>Log in</button>
          <button
            className="public-nav-cta"
            onClick={() => document.getElementById("landing-login")?.scrollIntoView({ behavior: "smooth", block: "center" })}
          >
            Get started
          </button>
        </nav>
      </header>

      <section className="landing-hero landing-with-login">
        <div className="landing-main-column">
        <div className="landing-copy">
          <div className="public-eyebrow"><span/> YOUR PERSONAL AI ORGANIZER</div>
          <h1>A little more<br/>clarity. <em>A lot more</em><br/><strong>you.</strong></h1>
          <p>Turn scattered thoughts into a plan you can actually follow. Capture your notes, find the important bits, and move forward with confidence.</p>
          <div className="landing-actions">
            <button className="landing-primary" onClick={onEnterWorkspace}>Enter your workspace <ArrowRight size={17}/></button>
            <button className="landing-secondary" onClick={onDemo}>Try demo mode</button>
            <button className="landing-secondary" onClick={onLogin}>Log in to sync</button>
          </div>
          <div className="landing-proof"><span><Check size={14}/> Private to your account</span><span><Check size={14}/> Sync across devices</span></div>
        </div>
        <div className="landing-visual" aria-label="Clarity workspace preview">
          <div className="visual-glow"/>
          <div className="preview-window">
            <div className="preview-top"><div className="preview-brand"><span className="public-brand-mark"><Sparkles size={12}/></span> clarity<span className="brand-dot">.</span></div><span className="preview-avatar">B</span></div>
            <div className="preview-welcome"><div><span className="preview-kicker">TUESDAY, YOUR SPACE IS READY</span><h2>Good morning.</h2><p>A clearer mind starts with a clearer plan.</p></div><span className="preview-new"><Plus size={13}/> New note</span></div>
            <div className="preview-stats"><div><ListTodo size={15}/><small>Open tasks</small><strong>3</strong></div><div><CalendarDays size={15}/><small>Due today</small><strong>2</strong></div><div><Target size={15}/><small>Completion</small><strong>75%</strong></div></div>
            <div className="preview-task-card"><div className="preview-card-heading"><span>Today’s focus</span><small>VIEW ALL</small></div><div className="preview-task"><span className="preview-check"><Check size={11}/></span><span><strong>Review the launch plan</strong><small>Website refresh · Today</small></span><span className="preview-priority">HIGH</span></div><div className="preview-task"><span className="preview-empty-check"/><span><strong>Send the final copy</strong><small>Homepage · Tomorrow</small></span><span className="preview-priority medium">MED</span></div></div>
            <div className="preview-ai"><span className="preview-ai-icon"><Sparkles size={14}/></span><span><strong>A thought, made actionable.</strong><small>Notes become clear next steps.</small></span><ArrowRight size={14}/></div>
          </div>
          <div className="floating-note"><span className="floating-note-icon"><AudioLines size={16}/></span><span><strong>Capture the thought</strong><small>We’ll help with the rest.</small></span><span className="floating-live"/></div>
        </div>
        </div>
        <aside id="landing-login" className="landing-login-side" aria-label="Sign in or create an account">
          <LoginCard onAuthenticated={onAuthenticated}/>
        </aside>
      </section>

      <section className="landing-features" id="features">
        <div className="feature-heading"><div className="public-eyebrow"><span/> MADE FOR YOUR EVERYDAY</div><h2>From brain dump to <span>bright idea.</span></h2><p>A calmer way to collect what matters and keep moving.</p></div>
        <div className="feature-grid">
          <article className="feature-card"><div className="feature-icon purple"><AudioLines size={19}/></div><h3>Capture it your way</h3><p>Paste a note, dictate a thought, or pull text from an image. Start wherever you are.</p></article>
          <article className="feature-card"><div className="feature-icon blue"><Sparkles size={19}/></div><h3>Find the signal</h3><p>Turn unstructured notes into a clear summary, key points, and next steps.</p></article>
          <article className="feature-card"><div className="feature-icon green"><CheckCheck size={19}/></div><h3>Make progress visible</h3><p>Keep tasks, due dates, and projects together in one focused workspace.</p></article>
        </div>
      </section>

      <section className="landing-bottom-cta"><div><Sparkles size={19}/><span>Ready for a little more clarity?</span></div><button onClick={onEnterWorkspace}>Open your workspace <ArrowRight size={16}/></button><button className="landing-secondary" onClick={onDemo}>Try demo mode</button></section>
      <footer className="public-footer"><span>CLARITY WORKSPACE</span><span>Less noise. More meaningful progress.</span></footer>
    </main>
  );
}
