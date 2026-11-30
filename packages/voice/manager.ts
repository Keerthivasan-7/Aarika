export type SpeechStatus =
  | "idle"
  | "requesting"
  | "listening"
  | "processing"
  | "confirming"
  | "fallback"
  | "speaking";
export type VoiceError = "silence" | "denied" | "unavailable";
export type Transcript = {
  text: string;
  confidence?: number;
  provisional?: boolean;
};
export type SpeechOptions = {
  locale: string;
  waitForPause?: boolean;
  shouldFinish?(text: string): boolean;
  onPartial(value: Transcript): void;
  onFinal(value: Transcript): void;
  onError(error: VoiceError): void;
  onSignal?(signal: number, waveform?: number[]): void;
  onStart?(): void;
};
export interface SpeechEngine {
  readonly name: "Wispr Flow" | "Browser";
  isAvailable(): Promise<boolean>;
  start(options: SpeechOptions): Promise<void>;
  stop(): Promise<void>;
  cancel(): Promise<void>;
  dispose(): void;
}
export type VoiceSnapshot = {
  status: SpeechStatus;
  provider?: SpeechEngine["name"];
  error?: VoiceError;
  waveform?: number[];
};
export class VoiceManager {
  private engine?: SpeechEngine;
  private generation = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private timerKind: "silence" | "unavailable" | "stop" = "silence";
  private attempts = 0;
  private idle = true;
  constructor(
    private engines: SpeechEngine[],
    private update: (value: VoiceSnapshot) => void,
  ) {}
  async start(consented: boolean, options: SpeechOptions) {
    if (!this.idle) return;
    this.idle = false;
    const generation = ++this.generation;
    const current = () => generation === this.generation;
    let index = 0;
    let heard = false;
    let partial: Transcript | undefined;
    const fail = (error: VoiceError) => {
      if (!current()) return;
      this.clearTimer();
      const engine = this.engine;
      this.engine = undefined;
      void engine?.cancel();
      if (error === "unavailable" && index < this.engines.length) {
        void connect();
        return;
      }
      if (error === "silence") this.attempts++;
      this.generation++;
      this.idle = true;
      this.update({
        status: error === "silence" && this.attempts < 3 ? "idle" : "fallback",
        error,
      });
      options.onError(error);
    };
    const arm = (ms: number, kind: typeof this.timerKind) => {
      this.clearTimer();
      this.timerKind = kind;
      this.timer = setTimeout(() => {
        if (kind === "stop") void this.stop();
        else if (kind === "unavailable" && partial)
          finish({ ...partial, provisional: true });
        else fail(kind);
      }, ms);
    };
    const finish = (value: Transcript) => {
      if (!current()) return;
      if (!value.text.trim()) return fail("silence");
      this.clearTimer();
      this.generation++;
      this.idle = true;
      this.attempts = 0;
      void this.engine?.cancel();
      this.engine = undefined;
      this.update({ status: "confirming" });
      options.onFinal(value);
    };
    const connect = async () => {
      const engine = this.engines[index++];
      if (!consented || !engine) {
        fail("unavailable");
        return;
      }
      this.update({ status: "requesting" });
      try {
        if (!(await engine.isAvailable())) {
          if (current()) fail("unavailable");
          return;
        }
        if (!current()) return;
        heard = false;
        partial = undefined;
        this.engine = engine;
        arm(15000, "unavailable");
        const selected = () => current() && this.engine === engine;
        await engine.start({
          ...options,
          onStart: () => {
            if (selected()) {
              this.update({ status: "listening", provider: engine.name });
              arm(6000, "silence");
            }
          },
          onSignal: (level, waveform) => {
            if (!selected()) return;
            this.update({
              status: "listening",
              provider: engine.name,
              waveform,
            });
            if (!heard && level > 0.018) {
              heard = true;
              arm(45000, "stop");
            }
          },
          onPartial: (value) => {
            if (!selected()) return;
            if (!heard) {
              heard = true;
              arm(45000, "stop");
            }
            partial = value;
            options.onPartial(value);
          },
          onFinal: (value) => {
            if (selected()) finish(value);
          },
          onError: (error) => {
            if (selected()) {
              if (partial && error !== "denied")
                finish({ ...partial, provisional: true });
              else fail(error);
            }
          },
        });
      } catch (error) {
        if (current() && this.engine === engine)
          fail(
            error instanceof DOMException &&
              ["NotAllowedError", "SecurityError"].includes(error.name)
              ? "denied"
              : "unavailable",
          );
      }
    };
    this.stopHandler = () => arm(12000, "unavailable");
    await connect();
  }
  private stopHandler?: () => void;
  private clearTimer() {
    clearTimeout(this.timer);
  }
  async stop() {
    const engine = this.engine;
    if (!engine) return;
    this.update({ status: "processing", provider: engine.name });
    this.stopHandler?.();
    try {
      await engine.stop();
    } catch {
      await this.cancel();
      this.update({ status: "fallback", error: "unavailable" });
    }
  }
  async cancel() {
    const generation = ++this.generation;
    this.clearTimer();
    this.stopHandler = undefined;
    this.idle = true;
    const engine = this.engine;
    this.engine = undefined;
    await engine?.cancel();
    if (generation === this.generation) this.update({ status: "idle" });
  }
  dispose() {
    ++this.generation;
    this.clearTimer();
    this.engines.forEach((engine) => engine.dispose());
    this.engine = undefined;
    this.idle = true;
  }
}
