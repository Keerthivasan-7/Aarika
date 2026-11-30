/* global AudioWorkletProcessor, sampleRate, registerProcessor */
class AarikaAudioCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.packet = new Float32Array(Math.floor(sampleRate / 10));
    this.position = 0;
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;
    for (const sample of input) {
      this.packet[this.position++] = sample;
      if (this.position === this.packet.length) {
        this.port.postMessage(this.packet, [this.packet.buffer]);
        this.packet = new Float32Array(Math.floor(sampleRate / 10));
        this.position = 0;
      }
    }
    return true;
  }
}
registerProcessor("aarika-audio-capture", AarikaAudioCapture);
