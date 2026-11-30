import {
  ArrowRight,
  ClipboardCheck,
  History,
  LogOut,
  Settings,
  User,
} from "lucide-react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import type { Copy } from "../../../../packages/localization";

function Avatar({ name, src }: { name: string; src?: string }) {
  if (src) {
    return (
      <img
        className="profile-avatar-img"
        src={src}
        alt={name}
        width={80}
        height={80}
        referrerPolicy="no-referrer"
      />
    );
  }
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return <span className="profile-avatar-initials">{initials}</span>;
}

export function ProfilePage({
  copy,
  session,
  client,
  onStartCheck,
  onHistory,
  onSettings,
  onSignOut,
}: {
  copy: Copy;
  session: Session;
  client: SupabaseClient;
  onStartCheck: () => void;
  onHistory: () => void;
  onSettings: () => void;
  onSignOut: () => void;
}) {
  const t = copy.ui;
  const user = session.user;
  const name =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "User";
  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined);
  const email = user.email ?? "";

  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await client.auth.signOut();
      onSignOut();
    } catch {
      /* ignore */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="profile-page fade-in-panel">
      {/* Hero card */}
      <div className="profile-hero">
        <div className="profile-avatar">
          <Avatar name={name} src={avatarUrl} />
        </div>
        <div className="profile-identity">
          <h1 className="profile-name" tabIndex={-1}>
            {name}
          </h1>
          <p className="profile-email muted">{email}</p>
          <span className="profile-badge">
            <User size={13} />
            Google account
          </span>
        </div>
      </div>

      {/* Quick actions */}
      <div className="profile-actions">
        <button
          type="button"
          className="profile-action primary profile-action-cta"
          onClick={onStartCheck}
        >
          <ClipboardCheck size={22} />
          <div className="profile-action-copy">
            <strong>{t.start}</strong>
            <small>Describe symptoms and get guidance</small>
          </div>
          <ArrowRight size={18} className="profile-action-arrow" />
        </button>

        <button
          type="button"
          className="profile-action profile-action-secondary"
          onClick={onHistory}
        >
          <History size={20} />
          <div className="profile-action-copy">
            <strong>{t.history}</strong>
            <small>View saved summaries</small>
          </div>
          <ArrowRight size={16} className="profile-action-arrow" />
        </button>

        <button
          type="button"
          className="profile-action profile-action-secondary"
          onClick={onSettings}
        >
          <Settings size={20} />
          <div className="profile-action-copy">
            <strong>{t.settings}</strong>
            <small>Language, voice, and account</small>
          </div>
          <ArrowRight size={16} className="profile-action-arrow" />
        </button>
      </div>

      {/* Sign-out */}
      <div className="profile-footer">
        <button
          type="button"
          className="profile-signout"
          disabled={busy}
          onClick={() => void signOut()}
        >
          <LogOut size={16} />
          {busy ? "Signing out…" : t.signOut}
        </button>
      </div>
    </div>
  );
}
