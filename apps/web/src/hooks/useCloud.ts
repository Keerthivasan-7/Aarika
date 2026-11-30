import { useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import type { Capabilities } from "../../../../packages/contracts";
import { getCapabilities, remoteHistory } from "../repositories/history";
export function useCloud() {
  const [loading, setLoading] = useState(true);
  const [capabilities, setCapabilities] = useState<Capabilities>();
  const [client, setClient] = useState<SupabaseClient>();
  const [session, setSession] = useState<Session | null>(null);
  const [signInFailed, setSignInFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let cleanup: (() => void) | undefined;
    void getCapabilities()
      .then(async (result) => {
        if (!active) return;
        setCapabilities(result);
        if (!result.supabase) return;
        const { createClient } = await import("@supabase/supabase-js");
        if (!active) return;
        const callback = new URL(window.location.href);
        const callbackParameters = [
          "code",
          "error",
          "error_code",
          "error_description",
        ];
        const isCallback =
          callback.pathname === "/settings" &&
          callbackParameters.some((key) => callback.searchParams.has(key));
        const instance = createClient(
          result.supabase.url,
          result.supabase.publishableKey,
          {
            auth: {
              persistSession: true,
              storage: window.sessionStorage,
              flowType: "pkce",
              detectSessionInUrl: isCallback,
              autoRefreshToken: true,
            },
          },
        );
        setClient(instance);
        const sub = instance.auth.onAuthStateChange((_event, current) =>
          setSession(current),
        );
        cleanup = () => {
          sub.data.subscription.unsubscribe();
          instance.removeAllChannels();
          void instance.auth.stopAutoRefresh();
        };
        if (isCallback) {
          const { error } = await instance.auth.initialize();
          const { data } = await instance.auth.getSession();
          if (!active) return;
          setSignInFailed(
            Boolean(
              error ||
              callback.searchParams.has("error") ||
              callback.searchParams.has("error_code") ||
              !data.session,
            ),
          );
          for (const key of callbackParameters)
            callback.searchParams.delete(key);
          window.history.replaceState(
            window.history.state,
            "",
            callback.pathname + callback.search + callback.hash,
          );
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      cleanup?.();
    };
  }, []);
  return {
    loading,
    capabilities,
    client,
    session,
    signInFailed,
    repository: session ? remoteHistory(session.access_token) : undefined,
  };
}
