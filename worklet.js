'use strict';

// Mixes to one channel, brings the sample rate down to 16 kHz and posts half-second blocks
// of 16-bit sound. Its output is left silent.
class Pcm extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / 16000;
    this.block = new Int16Array(8000);
    this.filled = 0;
    this.sum = 0;
    this.count = 0;
    this.position = 0;
    this.energy = [];
  }

  process([input]) {
    if (!input.length) return true;
    // The louder channel over the last moments: a desk often feeds one side only.
    let loudest = 0;
    input.forEach((channel, c) => {
      let power = 0;
      for (const v of channel) power += v * v;
      this.energy[c] = 0.99 * (this.energy[c] ?? 0) + power;
      if (this.energy[c] > (this.energy[loudest] ?? 0)) loudest = c;
    });
    for (let i = 0; i < input[0].length; i += 1) {
      this.sum += input[loudest][i];
      this.count += 1;
      this.position += 1;
      if (this.position < this.step) continue;
      this.position -= this.step;
      const mean = Math.max(-1, Math.min(1, this.sum / this.count));
      this.sum = 0;
      this.count = 0;
      this.block[this.filled] = Math.round(mean * 32767);
      this.filled += 1;
      if (this.filled === this.block.length) {
        this.port.postMessage(this.block.slice());
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor('pcm', Pcm);
