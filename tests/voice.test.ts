import { afterEach, expect, it, vi } from "vitest";
import {
  VoiceManager,
  type SpeechEngine,
  type SpeechOptions,
} from "../packages/voice/manager";
import { encodePacket } from "../packages/voice/wispr";
import { speak } from "../packages/voice/browser";
function adapter(name: SpeechEngine["name"], available = true) {
  let handlers: SpeechOptions | undefined;
  return {
    name,
    isAvailable: vi.fn(async () => available),
    start: vi.fn(async (options: SpeechOptions) => {
      handlers = options;
      options.onStart?.();
    }),
    stop: vi.fn(async () => {}),
    cancel: vi.fn(async () => {}),
    dispose: vi.fn(),
    handlers: () => handlers!,
  };
}
const options = () => ({
  locale: "en-IN",
  onFinal: vi.fn(),
  onPartial: vi.fn(),
  onError: vi.fn(),
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("starts preferred provider only after explicit consent and dispatches transcripts", async () => {
  const preferred = adapter("Wispr Flow"),
    secondary = adapter("Browser"),
    update = vi.fn(),
    listeners = options();
  const manager = new VoiceManager([preferred, secondary], update);
  await manager.start(false, listeners);
  expect(preferred.isAvailable).not.toHaveBeenCalled();
  await manager.start(true, listeners);
  expect(secondary.start).not.toHaveBeenCalled();
  preferred.handlers().onPartial({ text: "heard" });
  preferred.handlers().onFinal({ text: "heard fully" });
  expect(listeners.onPartial).toHaveBeenCalledWith({ text: "heard" });
  expect(listeners.onFinal).toHaveBeenCalledWith({ text: "heard fully" });
  expect(update).toHaveBeenLastCalledWith({ status: "confirming" });
  manager.dispose();
  expect(preferred.dispose).toHaveBeenCalled();
});
it("falls through disabled or failed providers and cancels stale callbacks", async () => {
  const wispr = adapter("Wispr Flow", false),
    browser = adapter("Browser"),
    update = vi.fn(),
    listeners = options();
  const manager = new VoiceManager([wispr, browser], update);
  await manager.start(true, listeners);
  await vi.waitFor(() => expect(browser.start).toHaveBeenCalled());
  await manager.stop();
  expect(browser.stop).toHaveBeenCalled();
  await manager.cancel();
  browser.handlers().onFinal({ text: "late" });
  expect(listeners.onFinal).not.toHaveBeenCalled();
  manager.dispose();
});
it("recovers from provider connection failure but never retries permission denial", async () => {
  const a = adapter("Wispr Flow"),
    b = adapter("Browser"),
    update = vi.fn();
  const manager = new VoiceManager([a, b], update);
  await manager.start(true, options());
  a.handlers().onError("unavailable");
  await vi.waitFor(() => expect(b.start).toHaveBeenCalled());
  b.handlers().onError("denied");
  expect(update).toHaveBeenLastCalledWith({
    status: "fallback",
    error: "denied",
  });
  manager.dispose();
});
it("offers tap fallback after three six-second silence windows", async () => {
  vi.useFakeTimers();
  const b = adapter("Browser"),
    update = vi.fn();
  const manager = new VoiceManager([b], update);
  for (let attempt = 0; attempt < 3; attempt++) {
    await manager.start(true, options());
    await vi.advanceTimersByTimeAsync(6000);
  }
  expect(update).toHaveBeenLastCalledWith({
    status: "fallback",
    error: "silence",
  });
  expect(b.cancel).toHaveBeenCalledTimes(3);
  manager.dispose();
});
it("packs genuine mono 16-bit WAV at 16 kHz with measured signal", () => {
  const { wav, level } = encodePacket(new Float32Array(4800).fill(0.5), 48000);
  const bytes = Uint8Array.from(atob(wav), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("RIFF");
  expect(view.getUint16(22, true)).toBe(1);
  expect(view.getUint32(24, true)).toBe(16000);
  expect(view.getUint16(34, true)).toBe(16);
  expect(level).toBe(0.5);
});
it("uses text when there is no matching local speech voice", () => {
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "ta-IN", localService: false }],
  });
  expect(speak("தமிழ்", "ta-IN", 0.85, vi.fn())).toBe(false);
});
it("uses matching online voices for standard readouts when allowed", () => {
  const speakFn = vi.fn();
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [
      { lang: "ta-IN", localService: false, name: "Microsoft Valluvar" },
      { lang: "ta-IN", localService: false, name: "Microsoft Pallavi" },
    ],
    cancel: vi.fn(),
    speak: speakFn,
  });
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      voice?: { name?: string };
      lang?: string;
    },
  );
  expect(speak("தமிழ்", "ta-IN", 0.85, vi.fn(), true)).toBe(true);
  expect(speakFn).toHaveBeenCalledTimes(1);
  const utterance = speakFn.mock.calls[0][0] as {
    voice?: { name?: string };
    lang?: string;
  };
  expect(utterance.voice?.name).toBe("Microsoft Pallavi");
  expect(utterance.lang).toBe("ta-IN");
});
it("continues when an advertised local voice never begins playback", () => {
  vi.useFakeTimers();
  const cancel = vi.fn(),
    done = vi.fn();
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "en-IN", localService: true }],
    cancel,
    speak: vi.fn(),
  });
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  expect(speak("Tell me how you feel.", "en-IN", 0.85, done)).toBe(true);
  expect(done).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1800);
  expect(cancel).toHaveBeenCalledTimes(2);
  expect(done).toHaveBeenCalledTimes(1);
});
