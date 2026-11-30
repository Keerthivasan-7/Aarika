import type { SupabaseClient } from "@supabase/supabase-js";

export function normalizePhone(value: string): string | undefined {
  const trimmed = value.trim();
  if (!/^\+?[0-9() .-]+$/.test(trimmed)) return;
  const digits = trimmed.replace(/[() .-]/g, "");
  const international = /^\d{10}$/.test(digits) ? `+91${digits}` : digits;
  if (/^\+[1-9][0-9]{7,14}$/.test(international)) return international;
}

export type ContactDetails = {
  mobile: string;
  emergency_primary: string;
  emergency_secondary: string | null;
};

export function accountContacts(client: SupabaseClient, userId: string) {
  const table = client.from("account_contacts");
  return {
    async read(): Promise<ContactDetails | null> {
      const { data, error } = await table
        .select("mobile, emergency_primary, emergency_secondary")
        .eq("user_id", userId)
        .maybeSingle<ContactDetails>();
      if (error) throw error;
      return data;
    },
    async save(contacts: ContactDetails, exists: boolean) {
      if (!exists) {
        const { error } = await table.insert({ ...contacts, user_id: userId });
        if (!error) return;
        if (error.code !== "23505") throw error;
      }
      const { error } = await table
        .update(contacts)
        .eq("user_id", userId)
        .select("user_id")
        .single();
      if (error) throw error;
    },
    async remove() {
      const { error } = await table.delete().eq("user_id", userId);
      if (error) throw error;
    },
  };
}
