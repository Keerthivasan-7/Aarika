import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Copy } from "../../../../packages/localization";

export function SignInForm({
  client,
  t,
  signInFailed,
  onSignedIn,
}: {
  client: SupabaseClient;
  t: Copy["ui"];
  signInFailed?: boolean;
  onSignedIn?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function run(signIn: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    try {
      await signIn();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    event.currentTarget.reset();
    void run(async () => {
      const { error } = await client.auth.signInWithPassword({
        email: String(data.get("email")),
        password: String(data.get("password")),
      });
      if (error) throw error;
      onSignedIn?.();
    });
  }
  return (
    <form className="stack" onSubmit={signIn}>
      <button
        type="button"
        className="primary"
        disabled={busy}
        onClick={() =>
          void run(async () => {
            const { error } = await client.auth.signInWithOAuth({
              provider: "google",
              options: {
                redirectTo: new URL("/settings", window.location.origin).href,
              },
            });
            if (error) throw error;
          })
        }
      >
        {t.googleSignIn}
      </button>
      {signInFailed && <p role="alert">{t.googleSignInFailed}</p>}
      <label>
        {t.email}
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        {t.password}
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className="secondary" disabled={busy}>
        {t.signIn}
      </button>
      {failed && (
        <p role="alert" className="feedback">
          {t.failed}
        </p>
      )}
    </form>
  );
}
