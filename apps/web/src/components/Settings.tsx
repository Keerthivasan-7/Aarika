import { useState, type FormEvent } from "react";
import type { Copy, Language } from "../../../../packages/localization";
import { usePreferences } from "../hooks/usePreferences";
import { useCloud } from "../hooks/useCloud";
import { localHistory } from "../repositories/history";
import { LanguageChoices } from "./Shell";
import { AccountContacts } from "./AccountContacts";
type SettingsProps = {
  copy: Copy;
  preferences: ReturnType<typeof usePreferences>[0];
  set: ReturnType<typeof usePreferences>[1];
  cloud: ReturnType<typeof useCloud>;
  onLanguage: (language: Language) => void;
  onDemo: () => void;
  voice: string;
};
export function Settings({
  copy,
  preferences,
  set,
  cloud,
  onLanguage,
  onDemo,
  voice,
}: SettingsProps) {
  const t = copy.ui;
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(callback: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    try {
      await callback();
    } catch {
      setNotice(t.failed);
    } finally {
      setBusy(false);
    }
  }
  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    event.currentTarget.reset();
    void run(async () => {
      const { error } = await cloud.client!.auth.signInWithPassword({
        email: String(data.get("email")),
        password: String(data.get("password")),
      });
      if (error) throw error;
    });
  }
  const repository = cloud.repository;
  return (
    <div className="stack wide-gap">
      <h1>{t.settings}</h1>
      <section className="settings-card stack">
        <h2 className="subheading">{t.language}</h2>
        <LanguageChoices selected={preferences.language} select={onLanguage} />
      </section>
      <section className="settings-card stack">
        <label className="setting-control">
          <span>
            {t.speed} · {preferences.rate.toFixed(2)}×
          </span>
          <input
            type="range"
            min=".65"
            max="1.50"
            step=".05"
            value={preferences.rate}
            onChange={(event) =>
              set((v) => ({ ...v, rate: Number(event.target.value) }))
            }
          />
        </label>
        {(
          [
            ["large", "size"],
            ["contrast", "contrast"],
            ["reduced", "motion"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="setting-control">
            <span>{t[label]}</span>
            <input
              type="checkbox"
              checked={preferences[key]}
              onChange={(event) =>
                set({ ...preferences, [key]: event.target.checked })
              }
            />
          </label>
        ))}
        <p className="muted">{voice}</p>
      </section>
      <section className="settings-card stack">
        <h2 className="subheading">{t.private}</h2>
        <p className="muted">{t.voicePrivacy}</p>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => {
            if (window.confirm(t.clearAsk))
              void run(async () => {
                await localHistory.clear();
                setNotice(t.saved);
              });
          }}
        >
          {t.clear}
        </button>
      </section>
      <section className="settings-card stack">
        <h2 className="subheading">{t.cloud}</h2>
        {!cloud.client ? (
          <p className="muted">{t.cloudOff}</p>
        ) : cloud.session && repository ? (
          <>
            <p className="muted">{cloud.session.user.email}</p>
            <AccountContacts
              key={cloud.session.user.id}
              client={cloud.client}
              userId={cloud.session.user.id}
              t={t}
            />
            <button
              className="secondary"
              disabled={busy}
              onClick={() => {
                if (window.confirm(t.transferAsk))
                  void run(async () => {
                    const cards = await localHistory.list();
                    if (!cards.length) {
                      setNotice(t.empty);
                      return;
                    }
                    await repository.consent(true);
                    for (const card of cards) await repository.save(card);
                    setNotice(t.saved);
                  });
              }}
            >
              {t.transfer}
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await repository.consent(false);
                  setNotice(t.revoked);
                })
              }
            >
              {t.revoke}
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const { error } = await cloud.client!.auth.signOut({
                    scope: "local",
                  });
                  if (error) throw error;
                })
              }
            >
              {t.signOut}
            </button>
          </>
        ) : (
          <form className="stack" onSubmit={signIn}>
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const { error } = await cloud.client!.auth.signInWithOAuth({
                    provider: "google",
                    options: {
                      redirectTo: new URL("/settings", window.location.origin)
                        .href,
                    },
                  });
                  if (error) throw error;
                })
              }
            >
              {t.googleSignIn}
            </button>
            {cloud.signInFailed && <p role="alert">{t.googleSignInFailed}</p>}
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
          </form>
        )}
        <p role="status" className="feedback">
          {notice}
        </p>
      </section>
      <button className="secondary" onClick={onDemo}>
        {t.demo}
      </button>
    </div>
  );
}
