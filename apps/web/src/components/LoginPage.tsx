import { ArrowLeft, HeartPulse, ShieldCheck, Sparkles } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import type { Copy } from "../../../../packages/localization";
import { Brand } from "./Shell";

function GoogleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function LoginPage({
  copy,
  client,
  signInFailed,
  onBack,
  onContinueGuest,
}: {
  copy: Copy;
  client: SupabaseClient | undefined;
  signInFailed?: boolean;
  onBack: () => void;
  onContinueGuest: () => void;
}) {
  const t = copy.ui;
  const s = copy.site;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signInWithGoogle() {
    if (!client) return;
    setBusy(true);
    setFailed(false);
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: new URL("/settings", window.location.origin).href,
        },
      });
      if (error) throw error;
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  const showError = failed || signInFailed;

  return (
    <div className="login-page fade-in-panel">
      {/* Back button */}
      <button
        type="button"
        className="login-back-btn"
        onClick={onBack}
        aria-label={t.back}
      >
        <ArrowLeft size={20} />
        <span>{t.back}</span>
      </button>

      <div className="login-layout">
        {/* Left panel — branding */}
        <div className="login-brand-panel" aria-hidden="true">
          <div className="login-brand-inner">
            <div className="login-brand-logo">
              <Brand />
            </div>
            <p className="login-brand-tagline">{t.tagline}</p>
            <div className="login-brand-features">
              <div className="login-feat">
                <span className="login-feat-icon">
                  <HeartPulse size={18} />
                </span>
                <span>{s.feat1Title}</span>
              </div>
              <div className="login-feat">
                <span className="login-feat-icon">
                  <ShieldCheck size={18} />
                </span>
                <span>{s.feat2Title}</span>
              </div>
              <div className="login-feat">
                <span className="login-feat-icon">
                  <Sparkles size={18} />
                </span>
                <span>{s.feat3Title}</span>
              </div>
            </div>
          </div>
          <div className="login-brand-bg" aria-hidden="true">
            <div className="login-bg-circle login-bg-c1" />
            <div className="login-bg-circle login-bg-c2" />
            <div className="login-bg-circle login-bg-c3" />
          </div>
        </div>

        {/* Right panel — sign in card */}
        <div className="login-card-panel">
          <div className="login-card">
            {/* Mobile logo */}
            <div className="login-mobile-brand">
              <Brand />
            </div>

            <div className="login-card-header">
              <h1 className="login-title">{t.signIn}</h1>
              <p className="login-subtitle muted">
                {s.heroDesc}
              </p>
            </div>

            {/* Google sign-in */}
            {client ? (
              <div className="login-actions">
                <button
                  type="button"
                  className="google-signin-btn"
                  disabled={busy}
                  onClick={() => void signInWithGoogle()}
                >
                  <GoogleIcon />
                  <span>
                    {busy ? "Redirecting to Google…" : t.googleSignIn}
                  </span>
                </button>

                {showError && (
                  <p role="alert" className="login-error">
                    {t.googleSignInFailed}
                  </p>
                )}

                <div className="login-divider" aria-hidden="true">
                  <span />
                  <small className="muted">or</small>
                  <span />
                </div>

                <button
                  type="button"
                  className="login-guest-btn"
                  onClick={onContinueGuest}
                >
                  {t.continueGuest}
                </button>
              </div>
            ) : (
              <div className="login-actions">
                <p className="muted login-cloud-off">{t.cloudOff}</p>
                <button
                  type="button"
                  className="primary"
                  onClick={onContinueGuest}
                >
                  {t.continueGuest}
                </button>
              </div>
            )}

            <p className="login-disclaimer muted">
              By continuing, you agree to Aarika's private-by-default data
              handling. Health information is never shared without your
              explicit consent.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
