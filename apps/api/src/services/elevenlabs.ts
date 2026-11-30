import { guidePrompt } from "../../../../packages/voice/prompts";
import type { GuidePrompt } from "../../../../packages/voice/prompts";
import type { Language } from "../../../../packages/localization";

type VoiceConfig = { key: string; voiceId: string };
export async function synthesizePrompt(
  config: VoiceConfig,
  language: Language,
  prompt: GuidePrompt,
  request: typeof fetch = fetch,
) {
  const url = new URL(
    "https://api.elevenlabs.io/v1/text-to-speech/" +
      encodeURIComponent(config.voiceId),
  );
  url.searchParams.set("output_format", "mp3_44100_64");
  const upstream = await request(url, {
    method: "POST",
    headers: { "xi-api-key": config.key, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: guidePrompt(language, prompt),
      model_id: "eleven_v3",
      language_code: language,
    }),
    signal: AbortSignal.timeout(4200),
  });
  if (
    !upstream.ok ||
    !upstream.headers.get("content-type")?.startsWith("audio/mpeg")
  )
    throw new Error("Prompt speech unavailable");
  const audio = Buffer.from(await upstream.arrayBuffer());
  if (!audio.length || audio.length > 1_000_000)
    throw new Error("Invalid prompt audio");
  return audio;
}
