import type { Language } from "../localization";
import type { GuidePrompt } from "./prompts";

export function playGuidePrompt(
  language: Language,
  prompt: GuidePrompt,
  rate: number,
  signal: AbortSignal,
): Promise<boolean> {
  return playPrompt(
    fetch("/api/v1/voice/prompt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, prompt }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(7000)]),
    }),
    rate,
    signal,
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
    } finally {
      audio.pause();
      audio.removeAttribute("src");
      URL.revokeObjectURL(src);
    }
  } catch {
    return false;
  }
}
