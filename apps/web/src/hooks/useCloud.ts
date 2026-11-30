import { useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import type { Capabilities } from "../../../../packages/contracts";
import { getCapabilities, remoteHistory } from "../repositories/history";
export function useCloud() {
  const [capabilities, setCapabilities] = useState<Capabilities>();
  const [client, setClient] = useState<SupabaseClient>();
  const [session, setSession] = useState<Session | null>(null);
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
        const instance = createClient(
          result.supabase.url,
          result.supabase.publishableKey,
          {
            auth: {
              persistSession: false,
              detectSessionInUrl: false,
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
      })
      .catch(() => undefined);
    return () => {
      active = false;
      cleanup?.();
    };
  }, []);
  return {
    capabilities,
    client,
    session,
    repository: session ? remoteHistory(session.access_token) : undefined,
  };
}
