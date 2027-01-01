// Hands over the samples of the microphone in blocks of 1024, each with the number of its first sample and the time when it was full: a page that is busy reads it later.
registerProcessor('blocks', class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(1024); this.k = 0; this.from = 0; }
  process([input]) {
    const x = input[0]; if (!this.k) this.from = currentFrame; if (x) this.block.set(x, this.k); else this.block.fill(0, this.k, this.k + 128); this.k += 128;
    if (this.k === 1024) { this.port.postMessage({ from: this.from, full: Date.now(), block: this.block }, [this.block.buffer]); this.block = new Float32Array(1024); this.k = 0; } return true;
  }
});
