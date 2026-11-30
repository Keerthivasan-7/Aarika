import { z } from "zod";
import {
  conversationRepairResponse,
  type RepairInteraction,
} from "../../../../packages/contracts";
import type { Language } from "../../../../packages/localization";
import {
  guidePrompt,
  type GuidePrompt,
} from "../../../../packages/voice/prompts";

const situation: Record<RepairInteraction, string> = {
  open_reply: "A voice interface expected an open-ended reply.",
  confirmation:
    "A voice interface expected confirmation or a simple correction.",
  choice: "A voice interface expected selection from a small list of answers.",
};
export async function chooseRepairStyle(
  key: string,
  interaction: RepairInteraction,
  request: typeof fetch = fetch,
) {
  const response = await request(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  situation[interaction] +
                  " The reply could not be used. Choose the simplest accessibility recovery style for an older adult: repeat (ask them to try again), one_detail (ask for one short detail), or use_choices (point to speech and on-screen choices). Return only a style ID.",
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(conversationRepairResponse, {
            target: "draft-7",
          }),
          maxOutputTokens: 128,
          thinkingConfig: { thinkingLevel: "MINIMAL" },
        },
      }),
      signal: AbortSignal.timeout(1400),
      redirect: "error",
    },
  );
  if (!response.ok) throw new Error("Conversation help unavailable");
  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts as
    | { thought?: boolean; text?: string }[]
    | undefined;
  const result =
    parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("") ?? "";
  return conversationRepairResponse.parse(JSON.parse(result));
}

const promptAudioCache = new Map<string, { audio: Buffer; mimeType: string }>();
const inflightPromptAudio = new Map<
  string,
  Promise<{ audio: Buffer; mimeType: string }>
>();

export async function synthesizeGeminiPrompt(
  key: string,
  language: Language,
  prompt: GuidePrompt,
  request: typeof fetch = fetch,
) {
  const cacheKey = `${language}:${prompt}`;
  if (request === fetch) {
    const cached = promptAudioCache.get(cacheKey);
    if (cached) return cached;
    const inflight = inflightPromptAudio.get(cacheKey);
    if (inflight) return inflight;
  }
  const task = (async () => {
    const response = await request(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gemini-3.8-flash-tts",
          input: [
            {
              type: "user_input",
              content: [
                {
                  type: "text",
                  text: guidePrompt(language, prompt),
                  annotations: [
                    {
                      type: "speech_metadata",
                      style: "calm, warm, soothing, gentle",
                    },
                  ],
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [{ voice: "Sulafat" }],
          },
        }),
        signal: AbortSignal.timeout(6500),
        redirect: "error",
      },
    );
    if (!response.ok) throw new Error("Prompt speech unavailable");
    const data = (await response.json()) as {
      steps?: {
        content?: { type?: string; mime_type?: string; data?: string }[];
      }[];
    };
    const part = data.steps
      ?.flatMap((step) => step.content ?? [])
      .filter((item) => item.type === "audio" && typeof item.data === "string")
      .at(-1);
    if (!part?.data) throw new Error("Invalid prompt audio");
    const mimeType =
      part.mime_type && part.mime_type.startsWith("audio/")
        ? part.mime_type
        : "audio/wav";
    const audio = Buffer.from(part.data, "base64");
    if (!audio.length || audio.length > 1_000_000)
      throw new Error("Invalid prompt audio");
    const entry = { audio, mimeType };
    if (request === fetch) {
      if (promptAudioCache.size >= 140) {
        const oldest = promptAudioCache.keys().next().value;
        if (oldest) promptAudioCache.delete(oldest);
      }
      promptAudioCache.set(cacheKey, entry);
    }
    return entry;
  })().finally(() => {
    if (request === fetch) inflightPromptAudio.delete(cacheKey);
  });
  if (request === fetch) inflightPromptAudio.set(cacheKey, task);
  return task;
}
