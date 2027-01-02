// How loud a piece becomes, before it sounds, and a limiter for what still sticks out. No browser code, so that node can test it.
import { between, HALF, kernel, PHASES, TAPS } from './sinc.js';

/** The loudness of each piece in LUFS, left and right together. The same measure as in tools/sound/build.py: ITU-R BS.1770. */
export const LOUD = -16.5;
/** The highest peak, also between the samples: -1.2 dB below full scale. */
export const TOP = 10 ** (-1.2 / 20);
/** Seconds: the loudness is measured in slices of this length. */
export const SLICE = .025;

/** The two filters of BS.1770 for this sample rate, as [b0, b1, b2, a1, a2]: the head makes high tones louder, and the ear hears very low ones less. */
function filters(rate) {
  const tan = f => Math.tan(Math.PI * f / rate); let K = tan(1681.974450955533), Q = .7071752369554196; const h = 10 ** (3.999843853973347 / 20), m = h ** .4996667741545416, d = 1 + K / Q + K * K, high = [(h + m * K / Q + K * K) / d, 2 * (K * K - h) / d, (h - m * K / Q + K * K) / d, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d];
  K = tan(38.13547087602444); Q = .5003270373238773; const e = 1 + K / Q + K * K; return [high, [1, -2, 1, 2 * (K * K - 1) / e, (1 - K / Q + K * K) / e]];
}
/**
 * What the loudness of a recording needs: its power in slices of 25 ms as the ear weighs it, `speaks`: the seconds until it has half of its later power, and `top`: its highest peak. Each third sample is enough: the power of what lies too high for them stays in the sum.
 * loop: [from, to] in samples. With a loop the recording is evened out: a loop repeats its swell again and again, and one hears a pump. g: the dB for each slice that even() gives to the samples. A slow change of up to .5 dB stays.
 */
export function profile(data, rate, loop = null) {
  const N = 3, r = rate / N, n = Math.min(data.length, Math.round(loop ? loop[1] : 2.5 * rate)), [[a0, a1, a2, a3, a4], [b0, b1, b2, b3, b4]] = filters(r), size = Math.round(SLICE * r), p = [], fast = [], quick = Math.round(.01 * r); let s1 = 0, s2 = 0, t1 = 0, t2 = 0, sum = 0, e = 0, k = 0, top = 0;
  for (let i = 0, a = size, b = quick; i < n; i += N) { const x = data[i], y = a0 * x + s1; if (x > top) top = x; else if (-x > top) top = -x; s1 = a1 * x - a3 * y + s2; s2 = a2 * x - a4 * y; const z = b0 * y + t1; t1 = b1 * y - b3 * z + t2; t2 = b2 * y - b4 * z; sum += z * z; e += x * x; k++; if (!--a) { p.push(sum / size); sum = 0; a = size; } if (!--b) { fast.push(e / quick); e = 0; b = quick; } }
  if (!loop && k % size) p.push(sum / size); const late = fast.slice(Math.min(40, fast.length >> 1)).sort((a, b) => a - b), usual = late[late.length >> 1] ?? 0, speaks = Math.max(0, fast.findIndex(v => v > usual / 2)) * .01, first = loop ? Math.round(loop[0] / rate / SLICE) : 0, m = p.length, turn = m - first; if (!loop || turn < 4) return { p, speaks, top, turn: loop && [first, m] };
  const W = 6, start = Math.min(first, Math.round(speaks / SLICE) + 6), at = k => p[k < m ? k : first + (k - m) % turn], slow = p.map((_, k) => { let s = 0, w = 0; for (let j = Math.max(-W, -k); j <= W; j++) { const g = Math.cos(Math.PI * j / (2 * W + 2)) ** 2; s += g * at(k + j); w += g; } return 10 * Math.log10(s / w + 1e-12); }), mean = slow.slice(first).reduce((a, b) => a + b, 0) / turn;
  const g = slow.map(v => { const d = v - mean, keep = Math.min(.5, Math.max(-.5, d)); return Math.min(4, keep - d); }); for (let k = 0; k < start; k++) g[k] = g[start]; const seam = Math.min(8, turn >> 1, first); for (let j = 0; j < seam; j++) g[m - 1 - j] += (1 - j / seam) * (g[first - 1 - j] - g[m - 1 - j]); // the end of the loop is the same sound as what comes before its start
  return { p: p.map((v, k) => v * 10 ** (g[k] / 10)), speaks, top, turn: [first, m], g };
}
/** Seconds from the start of a recording to its stroke. A finger or a hammer can be heard some milliseconds before it: the music counts from the stroke. */
export function hit(data, rate) { const n = Math.min(data.length, Math.round(.15 * rate)); let top = 0, i = 0; for (let k = 0; k < n; k++) top = Math.max(top, data[k], -data[k]); while (i < n && Math.abs(data[i]) < .25 * top) i++; return i < .05 * rate ? i / rate : 0; }
/** Gives the samples the gain of profile(), slowly and without a step. It goes round with the loop. Changes data. */
export function even(data, rate, { g, turn: [first, m] }) {
  const H = Math.round(SLICE * rate), at = k => 10 ** (g[k < m ? Math.max(0, k) : first + (k - m) % (m - first)] / 20); for (let i = 0, k = -1; i < data.length; k++) { const c = at(k), d = (at(k + 1) - c) / H, from = Math.round((k + .5) * H); for (const to = Math.min(data.length, from + H); i < to; i++) data[i] *= c + d * (i - from); } return data;
}
/**
 * The gain that brings a piece to LOUD. notes: [{ at, long, power, p, loop, into }], times in seconds, below 0 for what sounded before the start of the tape. power: the square of the gain of the note. p: from profile(), or a number for a note that nobody has measured. loop: the slices that come again and again, [from, to]. into: the seconds of the sound that the note leaves out.
 * Each note gets its `sum`, the power over all of its time. Voices with different waves add their power. What is far below the rest does not count, as in the standard.
 */
export function gainFor(notes) {
  const first = Math.min(0, ...notes.map(n => n.at)), all = Math.ceil((Math.max(0, ...notes.map(n => n.at + n.long)) - first) / SLICE) + 1, sum = new Float64Array(all + 16); if (!notes.length || !(all < 1e6)) return 1;
  for (const note of notes) { const { at, long, power, p, loop, into = 0 } = note, from = Math.round((at - first) / SLICE), n = Math.max(1, Math.round(long / SLICE)), skip = Math.round(into / SLICE); note.sum = 0; for (let k = 0; k < n; k++) { let i = k + skip; if (loop && i >= loop[1]) i = loop[0] + (i - loop[0]) % Math.max(1, loop[1] - loop[0]); const v = typeof p === 'number' ? p : p[i]; if (v === undefined) break; sum[from + k] += power * v; note.sum += power * v; } }
  const loud = []; for (let i = 0; i < all; i += 4) { let v = 0; for (let k = 0; k < 16; k++) v += sum[i + k] / 16; loud.push(2 * v); } // both sides
  const mean = l => l.reduce((a, b) => a + b, 0) / l.length, db = v => 10 * Math.log10(v) - .691, heard = loud.filter(v => db(v) > -70); if (!heard.length) return 1; const gate = mean(heard) / 10; return 10 ** ((LOUD - db(mean(heard.filter(v => v > gate)))) / 20);
}
/** The power of a sound of -20 LUFS, on one side. */
export const USUAL = 10 ** ((-20 + .691) / 10);

/** Keeps the peaks below full scale. It knows the next third of a second, so it is already low when a loud place comes: its gain moves slowly and smoothly, and nobody hears it work. */
export class Limiter {
  constructor(size, rate) { const w = (this.half = Math.max(1, Math.round(.15 * rate / size))), h = Array.from({ length: 2 * w + 1 }, (_, i) => Math.cos(Math.PI * (i - w) / (2 * w + 2)) ** 2), sum = h.reduce((a, b) => a + b); this.window = h.map(v => v / sum); this.ahead = 2 * w + 1; /* blocks */ this.need = []; this.low = []; this.last = [null, null]; this.top = 0; this.seen = [0, 0].map(() => new Float32Array(size + TAPS)); }
  /** The same one from here on. Both keep one list of what was before, because that does not change: again() takes away what came after the copy, before the copy goes on. */
  copy() { return Object.assign(Object.create(Limiter.prototype), this, { seen: this.seen.map(x => x.slice()), had: [this.need.length, this.low.length] }); }
  again() { [this.need.length, this.low.length] = this.had; }
  /** Looks at the next block. top: its highest sample. The true curve goes above the samples: it is looked at only where they are near the limit, and from the last 8 samples of the block before, which could not be seen to their end. */
  see(l, r, top) {
    const n = l.length, t = kernel(1), near = TOP * .55; for (const [c, x] of [l, r].entries()) { const y = this.seen[c]; y.copyWithin(0, n); y.set(x, TAPS); if (top > near || this.top > near) for (let q = HALF - 1; q < n + HALF - 1; q++) if (Math.abs(y[q]) > near || Math.abs(y[q + 1]) > near) for (const p of [.25, .5, .75]) top = Math.max(top, Math.abs(between(y, (q + p) * PHASES, t))); }
    this.top = top; this.need.push(Math.min(1, TOP / Math.max(top, 1e-9)));
  }
  floor(k) { return (this.low[k] ??= Math.min(1, ...this.need.slice(Math.max(0, k - this.half), Math.max(0, k + this.half + 1)))); }
  gain(k) { let g = 0; const w = this.half; for (let j = -w; j <= w; j++) g += this.window[j + w] * this.floor(k + j); return g; }
  /** The gain at the beginning and at the end of block k. */
  gains(k) { if (this.last[0] !== k) { const [a, b, c] = [k - 1, k, k + 1].map(i => this.gain(i)); this.last = [k, [Math.min(a, b), Math.min(b, c)]]; } return this.last[1]; }
}
