// Mixes a piece whose tempo nobody knows before, because someone conducts it: in short pieces, each a moment before it sounds. led.js says for each one which notes begin and end in it, and how loud each group of players is.
// Plain arithmetic without browser code, as in tape.js: it runs in the worker of mixer.js, and Node can test it.
import { Tape } from './tape.js';

/** Each piece begins with the last SEAM samples of the one before, and the page plays them over each other. While one falls the other rises, and both have the same samples there, so nobody hears it. When a piece comes too late, the music fades out and in again: a gap, and never a click. */
export const SEAM = 240;
/** How high the waves of many notes are together, beside the root of the sum of their squares: measured in the browser with the nine pieces of the stage, .8 to 1.3 at the loudest moment of each. */
const TOGETHER = 1.35;

export class Flow {
  /** groups: how many. Each has a tape of its own, so that its loudness can change while its notes sound. top: the highest wave that may leave the mixer while each `loud` is 1. */
  constructor(rate, groups, top) { Object.assign(this, { rate, top, gain: 1, at: 0, notes: [], sounding: new Map(), loud: new Float32Array(groups).fill(1), tail: new Float32Array(SEAM), tapes: Array.from({ length: groups }, () => new Tape(rate)) }); }
  /** A note that can come. i: its number, and a note can have several sounds. at, end: when it would come in the tempo of the score, in samples. shape: what Tape.add() needs without the times; rings: nobody ends it. */
  know({ i, group, at, end }, shape) { const n = (this.notes[i] ??= { group, at, end, parts: [] }); n.parts.push(...shape); }
  /** How loud all of them may be together: the loudest moment of the score stays below `top`. So no limiter has to turn the music down. */
  level() {
    const tops = new Map(), top = d => { if (!tops.has(d)) { let t = 0; for (const v of d) t = Math.max(t, Math.abs(v)); tops.set(d, t); } return tops.get(d); }, step = this.rate / 20, sum = [];
    for (const n of this.notes) if (n) { let p = 0; for (const { gain, data } of n.parts) p += (gain * top(data)) ** 2; for (let k = Math.floor(n.at / step), z = Math.min(k + 200, Math.max(k + 1, n.end / step)); k < z; k++) sum[k] = (sum[k] || 0) + p; }
    this.gain = this.top / Math.max(this.top, TOGETHER * Math.sqrt(sum.reduce((a, b) => Math.max(a, b), 0)));
  }
  /** Nobody plays, and nothing rings. */
  get quiet() { return this.tapes.every(t => !t.voices.length && !t.waiting.length); }
  /** The next piece: `next` new samples after the SEAM of the last one. start, stop: [[number of the note, sample], ...], counted from the start of the flow. loud: the gain that each group has at the end of the piece. */
  next({ next: n, start = [], stop = [], loud = this.loud }) {
    for (const [i, at] of start) { const { group, parts } = this.notes[i], tape = this.tapes[group]; this.sounding.set(i, parts.map(({ rings, ...p }) => [tape, tape.add({ ...p, at: Math.max(at, this.at) }), rings])); }
    for (const [i, end] of stop) { for (const [tape, v, rings] of this.sounding.get(i) || []) if (!rings) tape.lift(v, end); this.sounding.delete(i); }
    const out = new Float32Array(SEAM + n); out.set(this.tail); this.at += n;
    this.tapes.forEach((tape, g) => { const a = this.loud[g] * this.gain, d = (loud[g] * this.gain - a) / n; if (!tape.voices.length && !tape.waiting.length) tape.at += n; else tape.next(n).forEach((v, i) => { out[SEAM + i] += v * (a + d * i); }); });
    this.loud = Float32Array.from(loud); this.tail = out.slice(n); for (let i = 0; i < SEAM; i++) { const w = .5 - .5 * Math.cos(Math.PI * (i + .5) / SEAM); out[i] *= w; out[n + i] *= 1 - w; } return out;
  }
}
