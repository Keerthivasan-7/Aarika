import type { SpeechEngine, SpeechOptions } from "./manager";
export function encodePacket(input: Float32Array, sampleRate: number) {
  const samples = 1600;
  const bytes = new Uint8Array(44 + samples * 2);
  const view = new DataView(bytes.buffer);
  const ascii = (position: number, text: string) =>
    bytes.set(new TextEncoder().encode(text), position);
  ascii(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, samples * 2, true);
  let energy = 0;
  for (let index = 0; index < samples; index++) {
    const from = Math.floor((index * sampleRate) / 16000);
    const to = Math.max(
      from + 1,
      Math.floor(((index + 1) * sampleRate) / 16000),
    );
    let sum = 0;
    for (let at = from; at < to; at++) sum += input[at] ?? 0;
    const sample = Math.max(-1, Math.min(1, sum / (to - from)));
    energy += sample * sample;
    view.setInt16(
      44 + index * 2,
      Math.round(sample * (sample < 0 ? 32768 : 32767)),
      true,
    );
  }
  return {
    wav: btoa(String.fromCharCode(...bytes)),
    level: Math.sqrt(energy / samples),
  };
}
export class WisprVoice implements SpeechEngine {
  name = "Wispr Flow" as const;
  private controller?: AbortController;
  private socket?: WebSocket;
  private stream?: MediaStream;
  private context?: AudioContext;
  private position = 0;
  private committed = false;
  constructor(private configured: () => boolean) {}
  async isAvailable() {
    return (
      this.configured() &&
      typeof navigator.mediaDevices?.getUserMedia === "function" &&
      typeof globalThis.AudioWorkletNode === "function"
    );
  }
  async start(options: SpeechOptions) {
    const controller = (this.controller = new AbortController());
    const isCurrent = () => this.controller === controller;
    this.committed = false;
    this.position = 0;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true },
    });
    if (!isCurrent()) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    this.stream = stream;
    const context = (this.context = new AudioContext());
    await context.resume();
    await context.audioWorklet.addModule("/input-worklet.js");
    const response = await fetch("/api/v1/wispr/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: true }),
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
    });
    if (!response.ok) throw new Error("Voice unavailable");
    const { access_token: token } = (await response.json()) as {
      access_token?: string;
    };
    if (!isCurrent()) return;
    if (!token) throw new Error("Voice unavailable");
    const url = new URL(
      "wss://platform-api.wisprflow.ai/api/v1/dash/client_ws",
    );
    url.searchParams.set("client_key", "Bearer " + token);
    const socket = (this.socket = new WebSocket(url));
    let authenticated = false;
    const send = (message: object) => socket.send(JSON.stringify(message));
    socket.onopen = () =>
      send({
        type: "auth",
        access_token: token,
        language: [...new Set([options.locale.split("-")[0], "en"])],
      });
    socket.onmessage = ({ data }) => {
      if (!isCurrent()) return;
      try {
        const message = JSON.parse(data);
        if (message.status === "auth" && !authenticated) {
          authenticated = true;
          const processor = new AudioWorkletNode(
            context,
            "aarika-audio-capture",
          );
          const source = context.createMediaStreamSource(stream);
          const mute = context.createGain();
          mute.gain.value = 0;
          source.connect(processor).connect(mute).connect(context.destination);
          processor.port.onmessage = ({
            data: input,
          }: MessageEvent<Float32Array>) => {
            if (
              !isCurrent() ||
              this.committed ||
              socket.readyState !== WebSocket.OPEN
            )
              return;
            if (socket.bufferedAmount > 256000) {
              options.onError("unavailable");
              return;
            }
            const { wav, level } = encodePacket(input, context.sampleRate);
            send({
              type: "append",
              position: this.position++,
              audio_packets: {
                packets: [wav],
                volumes: [level],
                packet_duration: 0.1,
                audio_encoding: "wav",
                byte_encoding: "base64",
              },
            });
            const width = Math.floor(input.length / 16);
            const waveform = Array.from({ length: 16 }, (_, index) =>
              input
                .subarray(index * width, (index + 1) * width)
                .reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0),
            );
            options.onSignal?.(level, waveform);
          };
          options.onStart?.();
        }
        if (
          message.status === "text" &&
          typeof message.body?.text === "string"
        ) {
          const value = { text: message.body.text };
          if (message.final) options.onFinal(value);
          else options.onPartial(value);
        }
        if (message.status === "error" || message.error)
          options.onError("unavailable");
      } catch {
        options.onError("unavailable");
      }
    };
    socket.onerror = () => {
      if (isCurrent()) options.onError("unavailable");
    };
    socket.onclose = () => {
      if (isCurrent()) options.onError("unavailable");
    };
  }
  async stop() {
    if (this.committed || this.socket?.readyState !== WebSocket.OPEN) return;
    this.committed = true;
    this.socket.send(
      JSON.stringify({ type: "commit", total_packets: this.position }),
    );
    await this.releaseAudio();
  }
  private async releaseAudio() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
    const context = this.context;
    this.context = undefined;
    if (context?.state !== "closed")
      await context?.close().catch(() => undefined);
  }
  async cancel() {
    this.controller?.abort();
    this.controller = undefined;
    const socket = this.socket;
    this.socket = undefined;
    if (socket) {
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
      socket.close();
    }
    await this.releaseAudio();
  }
  dispose() {
    void this.cancel();
  }
}
