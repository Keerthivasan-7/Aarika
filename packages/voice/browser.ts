import type { SpeechEngine, SpeechOptions } from "./manager";
interface Recognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionHost = typeof globalThis & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
export class BrowserVoice implements SpeechEngine {
  name = "Browser" as const;
  private current?: Recognition;
  private quietTimer?: ReturnType<typeof setTimeout>;
  private get constructorForRecognition() {
    const host = globalThis as RecognitionHost;
    return host.SpeechRecognition ?? host.webkitSpeechRecognition;
  }
  async isAvailable() {
    return Boolean(this.constructorForRecognition);
  }
  async start(options: SpeechOptions) {
    const Ctor = this.constructorForRecognition;
    if (!Ctor) throw new Error("Unavailable");
    const rec = new Ctor();
    this.current = rec;
    rec.lang = options.locale;
    rec.interimResults = true;
    rec.continuous = Boolean(options.waitForPause);
    let finalText: { text: string; confidence?: number } | undefined;
    rec.addEventListener("start", () => {
      if (this.current === rec) options.onStart?.();
    });
    rec.addEventListener("result", (event) => {
      if (this.current !== rec) return;
      const { results } = event as Event & {
        results: ArrayLike<{
          isFinal: boolean;
          0: { transcript: string; confidence: number };
        }>;
      };
      const values = Array.from(results);
      const text = values
        .map((v) => v[0].transcript)
        .join(" ")
        .trim();
      const confidence = values.at(-1)?.[0].confidence;
      if (!text) return;
      if (!rec.continuous) {
        if (values.every((v) => v.isFinal))
          options.onFinal({ text, confidence });
        else options.onPartial({ text, confidence });
        return;
      }
      const finalized = values.filter((v) => v.isFinal);
      if (finalized.length)
        finalText = {
          text: finalized
            .map((v) => v[0].transcript)
            .join(" ")
            .trim(),
          confidence: finalized.at(-1)?.[0].confidence,
        };
      options.onPartial({ text, confidence });
      if (this.current !== rec) return;
      clearTimeout(this.quietTimer);
      if (finalText && values.every((v) => v.isFinal)) {
        if (options.shouldFinish?.(finalText.text)) {
          rec.stop();
          return;
        }
        this.quietTimer = setTimeout(() => {
          if (this.current === rec) rec.stop();
        }, 1100);
      }
    });
    rec.addEventListener("error", (event) => {
      if (this.current !== rec) return;
      clearTimeout(this.quietTimer);
      const { error } = event as Event & { error: string };
      if (error === "aborted") return;
      options.onError(
        ["not-allowed", "service-not-allowed"].includes(error)
          ? "denied"
          : error === "no-speech"
            ? "silence"
            : "unavailable",
      );
    });
    rec.addEventListener("end", () => {
      if (this.current !== rec) return;
      clearTimeout(this.quietTimer);
      if (finalText) options.onFinal(finalText);
      else options.onError("silence");
    });
    rec.start();
  }
  async stop() {
    clearTimeout(this.quietTimer);
    this.current?.stop();
  }
  async cancel() {
    clearTimeout(this.quietTimer);
    const rec = this.current;
    this.current = undefined;
    rec?.abort();
  }
  dispose() {
    void this.cancel();
  }
}
let playback = 0;
let speechDeadline: ReturnType<typeof setTimeout> | undefined;

if (typeof globalThis.speechSynthesis?.getVoices === "function") {
  globalThis.speechSynthesis.getVoices();
}

export function stopLocalSpeech() {
  playback++;
  clearTimeout(speechDeadline);
  globalThis.speechSynthesis?.cancel();
}

export function speak(
  text: string,
  locale: string,
  rate: number,
  done: () => void,
  allowOnline = false,
) {
  const synthesizer = globalThis.speechSynthesis;
  const prefix = locale.split("-")[0];
  const voices = synthesizer?.getVoices() ?? [];
  const localMatching = voices.filter(
    (v) => v.localService && v.lang.split("-")[0] === prefix,
  );
  const matching = localMatching.length
    ? localMatching
    : allowOnline
      ? voices.filter((v) => v.lang.split("-")[0] === prefix)
      : [];
  const gentleVoiceNames =
    /\b(female|heera|veena|lekha|ananya|shruti|kalpana|swara|pallavi|vani|neerja|priya|samantha|tessa|ava|aria|zira|jenny)\b/i;
  const voice =
    matching.find((v) => v.lang === locale && gentleVoiceNames.test(v.name)) ??
    matching.find((v) => gentleVoiceNames.test(v.name)) ??
    matching.find((v) => v.lang === locale) ??
    matching[0];
  if (!voice) return false;
  stopLocalSpeech();
  const session = playback;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.voice = voice;
  utterance.rate = rate;
  const finish = (cancel: boolean) => {
    if (session !== playback) return;
    if (cancel) stopLocalSpeech();
    else {
      playback++;
      clearTimeout(speechDeadline);
    }
    done();
  };
  speechDeadline = setTimeout(() => finish(true), 1800);
  utterance.onstart = () => {
    if (session !== playback) return;
    clearTimeout(speechDeadline);
    speechDeadline = setTimeout(() => finish(true), 30000);
  };
  utterance.onend = () => finish(false);
  utterance.onerror = () => finish(false);
  try {
    synthesizer.speak(utterance);
  } catch {
    stopLocalSpeech();
    return false;
  }
  return true;
}
