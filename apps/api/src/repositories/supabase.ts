import { createClient } from "@supabase/supabase-js";
import {
  cardSchema,
  type Card,
  type Capabilities,
} from "../../../../packages/contracts";
export interface ConsultationRepository {
  history(offset: number): Promise<Card[]>;
  get(id: string): Promise<Card | null>;
  save(card: Card): Promise<void>;
  remove(id: string): Promise<boolean>;
  consent(): Promise<boolean>;
  setConsent(granted: boolean): Promise<boolean>;
}
export class RepositoryError extends Error {
  constructor(readonly reason: "auth" | "consent" | "upstream") {
    super(reason);
  }
}
export async function authenticate(
  config: NonNullable<Capabilities["supabase"]>,
  token: string,
): Promise<ConsultationRepository> {
  const client = createClient(config.url, config.publishableKey, {
    global: {
      headers: { Authorization: "Bearer " + token },
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: AbortSignal.any([
            AbortSignal.timeout(8000),
            ...(init?.signal ? [init.signal] : []),
          ]),
        }),
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user)
    throw new RepositoryError(
      error?.status && error.status < 500 ? "auth" : "upstream",
    );
  if (data.user.is_anonymous) throw new RepositoryError("auth");
  const uid = data.user.id;
  const read = (records: { structured_summary: unknown }[]) =>
    records.map((row) => cardSchema.parse(row.structured_summary));
  return {
    async history(offset) {
      const { data, error } = await client
        .from("handoff_cards")
        .select("structured_summary")
        .order("created_at", { ascending: false })
        .order("consultation_id")
        .range(offset, offset + 20);
      if (error) throw new RepositoryError("upstream");
      return read(data);
    },
    async get(id) {
      const { data, error } = await client
        .from("handoff_cards")
        .select("structured_summary")
        .eq("consultation_id", id)
        .maybeSingle();
      if (error) throw new RepositoryError("upstream");
      return data ? cardSchema.parse(data.structured_summary) : null;
    },
    async save(card) {
      const { error } = await client.rpc("aarika_save_card", { card });
      if (error)
        throw new RepositoryError(
          error.code === "42501" ? "consent" : "upstream",
        );
    },
    async remove(id) {
      const { data, error } = await client
        .from("consultations")
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw new RepositoryError("upstream");
      return data.length > 0;
    },
    async consent() {
      const { data, error } = await client
        .from("consent_records")
        .select("id")
        .eq("user_id", uid)
        .is("revoked_at", null)
        .maybeSingle();
      if (error) throw new RepositoryError("upstream");
      return Boolean(data);
    },
    async setConsent(granted) {
      const { error } = await client.rpc("aarika_set_cloud_consent", {
        enabled: granted,
      });
      if (error) throw new RepositoryError("upstream");
      return granted;
    },
  };
}
