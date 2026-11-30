import { z } from "zod";
const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  APP_ENV: z.string().default("local"),
  SUPABASE_URL: z.url().optional(),
  SUPABASE_PUBLISHABLE_KEY: z.string().startsWith("sb_publishable_").optional(),
  WISPR_API_KEY: z.string().min(1).optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
  ELEVENLABS_API_KEY: z.string().min(1).optional(),
  ELEVENLABS_VOICE_ID: z
    .string()
    .regex(/^[a-zA-Z0-9]{1,80}$/)
    .optional(),
});
export function config(env: NodeJS.ProcessEnv) {
  const p = schema.parse(
    Object.fromEntries(
      Object.entries(env).filter(([, value]) => value?.trim()),
    ),
  );
  const url = p.SUPABASE_URL ? new URL(p.SUPABASE_URL) : undefined;
  if (
    url &&
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    )
  )
    throw new Error("Invalid Supabase URL scheme");
  return {
    port: p.PORT,
    mode: p.APP_ENV,
    wisprKey: p.WISPR_API_KEY,
    geminiKey: p.GEMINI_API_KEY,
    naturalVoice:
      p.ELEVENLABS_API_KEY && p.ELEVENLABS_VOICE_ID
        ? { key: p.ELEVENLABS_API_KEY, voiceId: p.ELEVENLABS_VOICE_ID }
        : undefined,
    supabase:
      url && p.SUPABASE_PUBLISHABLE_KEY
        ? { url: url.origin, publishableKey: p.SUPABASE_PUBLISHABLE_KEY }
        : null,
  };
}
export type Config = ReturnType<typeof config>;
