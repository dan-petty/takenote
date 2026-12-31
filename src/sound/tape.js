// Mixes the notes of a piece ahead of time into one line of samples. A phone then plays one finished sound, and not forty voices of which each one changes its pitch while it plays.
// Plain arithmetic without browser code: it runs in a worker, see mixer.js, and Node can test it.

/** The lowpass of a BiquadFilterNode: [b0, b1, b2, a1, a2], or null when it lets everything through. */
function lowpass(hz, rate) { if (!hz || hz >= rate / 2) return null; const w = 2 * Math.PI * hz / rate, c = Math.cos(w), a = Math.sin(w) / (2 * 10 ** .05), n = 1 + a; return [(1 - c) / 2 / n, (1 - c) / n, (1 - c) / 2 / n, -2 * c / n, (1 - a) / n]; }
/** Samples with one more before them and three after them, so that the curve through four points needs no question at the ends. loop: [from, to] in samples. */
export function padded(data, loop) { const p = new Float32Array(data.length + 4); p.set(data, 1); for (let i = 0; loop && i < 3; i++) p[data.length + 1 + i] = data[Math.min(data.length - 1, Math.max(0, Math.round(loop[0] + data.length - loop[1]) + i))]; return p; }

export class Tape {
  constructor(rate) { this.rate = rate; this.at = 0; this.waiting = []; this.voices = []; }
  /**
   * A note. at: its first sample on the tape. data: from padded(). step: samples of the data for each one of the tape, so 2 is an octave higher. loop: [from, to] in samples of the data. gain.
   * end: the sample at which the key goes up, and fade: the seconds until it is quiet then; without end it rings until the data is over, or until lift(). rise: seconds from silence to full. tone: Hz of a lowpass, or 0. Returns the voice, for lift().
   */
  add({ at, data, step = 1, loop = null, gain = 1, end = Infinity, fade = .18, rise = 0, tone = 0 }) {
    const tail = fade * 2.5 * this.rate, v = { at: Math.round(at), data, step, loop, gain, end: Math.round(end), tail, over: end + tail, fall: Math.exp(-3 / (fade * this.rate)), rise: rise * this.rate, f: lowpass(tone, this.rate), pos: 0, level: 1, x1: 0, x2: 0, y1: 0, y2: 0 }; this.waiting.push(v); return v;
  }
  /** The key of a voice goes up at this sample: for a note whose end nobody knew when it began. */
  lift(v, end) { v.end = Math.round(Math.max(end, this.at)); v.over = v.end + v.tail; }
  /** The next n samples. */
  next(n) {
    const out = new Float32Array(n), from = this.at, to = (this.at += n); this.waiting = this.waiting.filter(v => { if (v.at >= to) return true; this.voices.push(v); return false; }); this.voices = this.voices.filter(v => this.play(v, out, from, to)); return out;
  }
  /** Adds a voice to out. Returns true when it goes on after that. */
  play(v, out, from, to) {
    const { data: d, step, loop, gain, at, end, rise, fall, f } = v, last = d.length - 4, stop = Math.min(to, v.over); let { pos, level, x1, x2, y1, y2 } = v;
    for (let i = Math.max(from, at); i < stop; i++) {
      if (loop) while (pos >= loop[1]) pos -= loop[1] - loop[0]; else if (pos >= last) return false;
      const k = Math.floor(pos), t = pos - k, a = d[k], b = d[k + 1], c = d[k + 2], e = d[k + 3]; let y = b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - e + t * (3 * (b - c) + e - a))); pos += step; // a smooth curve through four points
      if (f) { const x = y; y = f[0] * x + f[1] * x1 + f[2] * x2 - f[3] * y1 - f[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; }
      if (i >= end) level *= fall; out[i - from] += y * gain * level * (i - at < rise ? (i - at) / rise : 1);
    }
    Object.assign(v, { pos, level, x1, x2, y1, y2 }); return stop === to;
  }
}
