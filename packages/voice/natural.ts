import type { Language } from "../localization";
import type { GuidePrompt } from "./prompts";

const promptBlobCache = new Map<string, Blob>();
const inflightPrompts = new Map<string, Promise<Blob | null>>();

export function playGuidePrompt(
  language: Language,
  prompt: GuidePrompt,
  rate: number,
  signal: AbortSignal,
): Promise<boolean> {
  const key = `${language}:${prompt}`;
  const cached = promptBlobCache.get(key);
  if (cached) return playAudioBlob(cached, rate, signal);

  let pending = inflightPrompts.get(key);
  if (!pending) {
    pending = fetch("/api/v1/voice/prompt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, prompt }),
      signal: AbortSignal.timeout(7000),
    })
      .then(async (response) => {
        if (
          !response.ok ||
          !response.headers.get("content-type")?.startsWith("audio/")
        )
          return null;
        const blob = await response.blob();
        if (promptBlobCache.size >= 80) {
          const oldest = promptBlobCache.keys().next().value;
          if (oldest) promptBlobCache.delete(oldest);
        }
        promptBlobCache.set(key, blob);
        return blob;
      })
      .catch(() => null)
      .finally(() => {
        inflightPrompts.delete(key);
      });
    inflightPrompts.set(key, pending);
  }
  return pending.then((blob) =>
    blob && !signal.aborted ? playAudioBlob(blob, rate, signal) : false,
  );
}

export function playRecordedIntro(
  language: Language,
  rate: number,
  signal: AbortSignal,
) {
  return playPrompt(
    fetch("/aarika-intro-" + language + ".wav", {
      signal: AbortSignal.any([signal, AbortSignal.timeout(1800)]),
    }),
    rate,
    signal,
  );
}

async function playPrompt(
  responsePromise: Promise<Response>,
  rate: number,
  signal: AbortSignal,
) {
  try {
    const response = await responsePromise;
    if (
      !response.ok ||
      !response.headers.get("content-type")?.startsWith("audio/")
    )
      return false;
    const blob = await response.blob();
    return playAudioBlob(blob, rate, signal);
  } catch {
    return false;
  }
}

async function playAudioBlob(blob: Blob, rate: number, signal: AbortSignal) {
  if (signal.aborted) return false;
  const src = URL.createObjectURL(blob);
  const audio = new Audio(src);
  audio.playbackRate = rate;
  try {
    return await new Promise<boolean>((resolve) => {
      let timer = setTimeout(() => finish(false), 2200);
      function finish(played: boolean) {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        audio.onended = audio.onerror = audio.onplaying = null;
        resolve(played);
      }
      const abort = () => finish(false);
      signal.addEventListener("abort", abort, { once: true });
      audio.onplaying = () => {
        clearTimeout(timer);
        timer = setTimeout(() => finish(false), 45000);
      };
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      void audio.play().catch(() => finish(false));
    });
  } catch {
    return false;
  } finally {
    audio.pause();
    audio.removeAttribute("src");
    URL.revokeObjectURL(src);
  }
}
