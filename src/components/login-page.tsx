import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Code2, LoaderCircle, LockKeyhole, Sparkles } from "lucide-react";
import { GROK_PROVIDERS, signIn } from "@/lib/auth/client";

export function LoginPage() {
  const [activeProvider, setActiveProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function continueWith(providerId: string) {
    setActiveProvider(providerId);
    setError(null);
    try {
      await signIn(providerId, { callbackURL: "/" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in couldn’t be started. Please try again.");
      setActiveProvider(null);
    }
  }

  return <main className="kiln-login">
    <a className="login-back" href="/"><ArrowLeft size={15}/> Back to Kiln</a>
    <div className="login-layout">
      <section className="login-showcase" aria-label="Welcome to Kiln">
        <div className="login-visual-glow"/>
        <a className="kiln-wordmark login-wordmark" href="/" aria-label="Kiln home"><span className="kiln-symbol"><Code2 size={17}/></span><span>kiln<span>.</span></span></a>
        <div className="login-showcase-content">
          <div className="login-kicker"><Sparkles size={14}/> YOUR NEXT IDEA STARTS HERE</div>
          <h1>A good place<br/>to <em>begin again.</em></h1>
          <p>One quiet workspace for curious minds, fresh starts, and the ideas you’re not done with yet.</p>
          <div className="login-code-card"><div className="login-code-head"><span><i/><i/><i/></span><small>something-new.js</small><span>JS</span></div><pre><span className="login-code-purple">const</span> idea = <span className="login-code-green">"what if?"</span>;{"\n\n"}<span className="login-code-purple">while</span> (curious) {'{'}{"\n"}  <span className="login-code-blue">trySomething</span>(idea);{"\n"}{'}'}</pre><div className="login-code-result"><span><Check size={13}/> READY TO RUN</span><span>your next line starts here <ArrowRight size={13}/></span></div></div>
        </div>
        <div className="login-visual-footer"><span><LockKeyhole size={13}/> Your workspace, your pace</span><span>33 languages <i/> one place</span></div>
      </section>
      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-panel-inner"><div className="login-mobile-brand"><span className="kiln-symbol"><Code2 size={16}/></span> kiln<span>.</span></div><div className="login-panel-eyebrow">WELCOME TO KILN</div><h2 id="login-title">Let’s get you<br/>back to <em>building.</em></h2><p className="login-panel-copy">Sign in to continue to your workspace.</p>
          <div className="login-provider-list">{GROK_PROVIDERS.map((provider) => <button className={`login-provider login-provider-${provider.idp}`} key={provider.providerId} type="button" disabled={activeProvider !== null} onClick={() => void continueWith(provider.providerId)}>{activeProvider === provider.providerId ? <LoaderCircle size={18} className="login-spinner"/> : provider.idp === "google" ? <GoogleMark/> : <XMark/>}<span>{activeProvider === provider.providerId ? "Connecting…" : `Continue with ${provider.label}`}</span><ArrowRight size={15} className="login-provider-arrow"/></button>)}</div>
          {error && <p className="login-error" role="alert">{error}</p>}
          <p className="login-new-here">New to Kiln? No problem — your account is created when you continue.</p>
          <div className="login-divider"><span/>A LITTLE ROOM TO THINK<span/></div>
          <p className="login-fineprint">By continuing, you’ll be redirected to your selected provider to finish signing in.</p>
          <a className="login-browse" href="/#languages">Explore without signing in <ArrowRight size={14}/></a>
        </div>
      </section>
    </div>
  </main>;
}

function GoogleMark() {
  return <svg aria-hidden="true" className="google-mark" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.27 5.47-4.78 7.18l7.73 6c4.51-4.16 7.09-10.29 7.09-17.65Z"/><path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.45-4.89 2.3-8.17 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}

function XMark() {
  return <svg aria-hidden="true" className="x-mark" viewBox="0 0 24 24"><path fill="currentColor" d="M18.9 1.15h3.68L14.54 10.1 24 22.85h-7.4l-5.8-7.58-6.65 7.58H.47l8.6-9.83L0 1.15h7.59l5.25 6.93zm-1.29 19.45h2.04L6.48 3.28H4.29z"/></svg>;
}
