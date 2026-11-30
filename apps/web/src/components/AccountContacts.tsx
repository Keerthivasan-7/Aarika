import { useEffect, useRef, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Copy } from "../../../../packages/localization";
import {
  accountContacts,
  normalizePhone,
  type ContactDetails,
} from "../repositories/accountContacts";

export function AccountContacts({
  client,
  userId,
  t,
}: {
  client: SupabaseClient;
  userId: string;
  t: Copy["ui"];
}) {
  const [contacts, setContacts] = useState<ContactDetails | null>();
  const setupHeading = useRef<HTMLHeadingElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    void accountContacts(client, userId)
      .read()
      .then(
        (result) => {
          if (active) setContacts(result);
        },
        () => {
          if (active) setLoadError(true);
        },
      );
    return () => {
      active = false;
    };
  }, [client, userId, attempt]);
  useEffect(() => {
    if (contacts === null) setupHeading.current?.focus();
  }, [contacts]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const mobile = normalizePhone(String(data.get("mobile")));
    const primary = normalizePhone(String(data.get("primary")));
    const extra = String(data.get("secondary")).trim();
    const secondary = extra ? normalizePhone(extra) : undefined;
    if (!mobile || !primary || (extra && !secondary)) {
      setNotice(t.contactInvalid);
      return;
    }
    if (mobile === primary || mobile === secondary || primary === secondary) {
      setNotice(t.contactDistinct);
      return;
    }
    const updated = {
      mobile,
      emergency_primary: primary,
      emergency_secondary: secondary ?? null,
    };
    setNotice("");
    setBusy(true);
    try {
      await accountContacts(client, userId).save(updated, Boolean(contacts));
      setContacts(updated);
      setNotice(t.saved);
    } catch {
      setNotice(t.failed);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setNotice("");
    try {
      await accountContacts(client, userId).remove();
      setContacts(null);
      setNotice(t.contactRemoved);
    } catch {
      setNotice(t.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="stack" aria-labelledby="account-contacts-title">
      <h3
        id="account-contacts-title"
        ref={setupHeading}
        tabIndex={-1}
        className="subheading"
      >
        {contacts ? t.contactDetails : t.contactSetup}
      </h3>
      {loadError ? (
        <>
          <p role="alert">{t.contactLoadFailed}</p>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setLoadError(false);
              setAttempt((value) => value + 1);
            }}
          >
            {t.retry}
          </button>
        </>
      ) : contacts === undefined ? (
        <p role="status">{t.contactLoading}</p>
      ) : (
        <form
          className="stack"
          key={contacts ? "saved" : "new"}
          onSubmit={save}
        >
          <p className="muted" id="account-contacts-hint">
            {t.contactHint}
          </p>
          <label>
            {t.contactMobile}
            <input
              name="mobile"
              type="tel"
              autoComplete="tel"
              maxLength={32}
              defaultValue={contacts?.mobile}
              required
              aria-describedby="account-contacts-hint"
            />
          </label>
          <label>
            {t.contactPrimary}
            <input
              name="primary"
              type="tel"
              autoComplete="off"
              maxLength={32}
              defaultValue={contacts?.emergency_primary}
              required
            />
          </label>
          <label>
            {t.contactSecondary}
            <input
              name="secondary"
              type="tel"
              autoComplete="off"
              maxLength={32}
              defaultValue={contacts?.emergency_secondary ?? ""}
            />
          </label>
          <button type="submit" className="primary" disabled={busy}>
            {t.contactSave}
          </button>
          {contacts && (
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => {
                if (window.confirm(t.contactRemoveConfirm)) void remove();
              }}
            >
              {t.contactRemove}
            </button>
          )}
        </form>
      )}
      {notice && (
        <p className="feedback" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
