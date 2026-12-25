import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "./firebase";

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
      />
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.9-5 3.9-8.7z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 12.5s.6 3.1 1.6 5.1l3.7-2.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 24 12 24z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleSignIn() {
    setError("");
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(err?.message || "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lp-shell">
      <div className="lp-frame">
        <section className="lp-hero">
          <div className="lp-brand-row">
            <span className="lp-mark">VB</span>
            <span className="lp-brand-name">VibeBridge AI</span>
            <span className="lp-pill">glochat.live</span>
          </div>

          <h1 className="lp-headline">
            Translate the vibe. Reply like you mean it.
          </h1>
          <p className="lp-copy">
            Multilingual messaging assistant for Tanglish meanings, natural
            replies, relationship memory, and one-tap rewrites.
          </p>

          <div className="lp-preview">
            <div className="lp-preview-top">
              <span>Friend · Casual</span>
              <span>Auto → Tanglish → English</span>
            </div>
            <div className="lp-preview-line muted">
              &ldquo;Naikku office varuviya? Late aagum pola.&rdquo;
            </div>
            <div className="lp-preview-line">
              &ldquo;Coming to the office tomorrow? Looks like I&apos;ll be a
              bit late.&rdquo;
            </div>
          </div>

          <ul className="lp-features">
            <li>Per-account Firestore chat history &amp; usage stats</li>
            <li>3 reply options + voice playback &amp; exports</li>
            <li>Saved relationship context for every thread</li>
          </ul>
        </section>

        <section className="lp-card">
          <div className="lp-card-head">
            <h2>Sign in to continue</h2>
            <p>Access your saved chats and preferences securely with Google.</p>
          </div>

          {error && <div className="lp-error">{error}</div>}

          <button
            type="button"
            className="lp-google-btn"
            onClick={handleGoogleSignIn}
            disabled={loading}
          >
            <GoogleMark />
            <span>{loading ? "Signing in..." : "Continue with Google"}</span>
          </button>

          <div className="lp-meta">
            <span>Encrypted per-user storage</span>
            <span>·</span>
            <span>glochat.live</span>
          </div>
        </section>
      </div>
    </div>
  );
}
