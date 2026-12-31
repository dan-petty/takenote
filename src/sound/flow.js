// A piece whose tempo nobody knows before, because someone conducts it: it is mixed in short pieces, each a moment before it sounds. led.js says for each one which notes begin and end in it, and how loud each group of players is.
// Plain arithmetic without browser code, as in tape.js: it runs in the worker of mixer.js, and Node can test it.
import { BLOCK } from './tape.js';

/** Web Audio gets the pieces one by one. Each begins with the last SEAM samples of the one before, and the page plays them over each other. While one falls the other rises, and both have the same samples there, so nobody hears it. When a piece comes too late, the music fades out and in again: a gap, and never a click. */
export const SEAM = 240;
/** How high the waves of many notes are together, beside the root of the sum of their squares. Measured: with it the nine pieces of the stage reach .59 to .92 of full scale at their loudest moment, also when the hand asks for all. */
const TOGETHER = 1.35;
/** The highest wave of these notes together, near enough: { at, end, top } in samples, where top is that of the note alone. No limiter can look ahead here, so the whole piece must stay below full scale from the start. */
export function highest(notes, rate) { const step = rate / 20, sum = []; for (const { at, end, top } of notes) for (let k = Math.floor(at / step), z = Math.min(k + 200, Math.max(k + 1, end / step)); k < z; k++) sum[k] = (sum[k] || 0) + top ** 2; return TOGETHER * Math.sqrt(sum.reduce((a, b) => Math.max(a, b), 0)); }

export class Flow {
  /** tape: one with OPEN in place of the limiter. groups: how many of them have a loudness of their own. notes: what put() needs for each note; rings: it goes on until it is over, cuts: the number of the note whose sound ends here. put(note, at, by): puts it on the tape and returns its voices. seam: the pieces get their SEAM. */
  constructor(tape, groups, notes, put, seam) { Object.assign(this, { tape, notes, put, by: Array.from({ length: groups }, () => ({ from: 1, to: 1 })), loud: Array(groups).fill(1), sounding: new Map(), tail: seam && [0, 1].map(() => new Float32Array(SEAM)) }); }
  /** Nobody plays, and nothing rings, also not in the room. */
  get quiet() { return this.tape.quiet && this.tape.still > 0; }
  lift(i, end) { for (const v of this.sounding.get(i) ?? []) this.tape.lift(v, end); this.sounding.delete(i); }
  /** The next piece: [left, right], n new samples, a multiple of BLOCK. start, stop: [[number of the note, sample], ...], counted from the start of the flow. loud: the gain that each group has at the end of the piece. */
  next({ next: n, start = [], stop = [], loud = this.loud }) {
    for (const [i, at] of start) { const note = this.notes[i]; if (!note) continue; this.lift(note.cuts, at); this.sounding.set(i, this.put(note, at, this.by[note.group])); }
    for (const [i, end] of stop) if (!this.notes[i]?.rings) this.lift(i, end);
    const was = this.loud, out = [0, 1].map(() => new Float32Array(n)), at = (g, k) => was[g] + (loud[g] - was[g]) * k / n; this.loud = [...loud];
    for (let k = 0; k < n; k += BLOCK) { this.by.forEach((b, g) => { b.from = at(g, k); b.to = at(g, k + BLOCK); }); this.tape.next(BLOCK).forEach((x, side) => out[side].set(x, k)); } return this.tail ? out.map((x, side) => this.seam(x, side)) : out;
  }
  seam(x, side) { const n = x.length, out = new Float32Array(SEAM + n); out.set(this.tail[side]); out.set(x, SEAM); this.tail[side] = out.slice(n); for (let i = 0; i < SEAM; i++) { const w = .5 - .5 * Math.cos(Math.PI * (i + .5) / SEAM); out[i] *= w; out[n + i] *= 1 - w; } return out; }
}
