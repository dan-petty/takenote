// The players follow a hand. They know the score and hear how long the last beats were, so they play the next beat at the moment when they expect it, as a real orchestra does: whoever waits for the hand is late.
// A place in the music is a number of beats: 3.5 is the middle of the fourth beat. Times are seconds on the clock of what the players play, see sound/led.js. Plain arithmetic, tested in Node.
import { follow, lastOf } from './beat.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), E = 1e-6;
/**
 * How the players follow. Each beat of a hand is a little early or late, so they keep their own idea of where it beats, the seat: a small difference is only a hand, a large one or one that comes again is a wish. The numbers come from a search with hands that tremble by 10 to 40 ms, that jump to a new tempo, and that hurry and slow down. More haste would swing past the new tempo and copy the trembling.
 * All in seconds. by: how much later than they expected the hand has beaten, was: what was left of that at the beat before. learn: how much of it is a new tempo. shift: how much of it moves the seat. meet: how much of their distance from the hand they make good in the next MEET seconds, and at least two beats. GIVE: how much faster or slower than their tempo they play for that.
 */
const learn = (by, was) => Math.min(.6, .055 + 4.3 * Math.abs(by) + (by * was > 0 ? 2.7 * Math.min(Math.abs(by), Math.abs(was)) : 0)), shift = by => Math.min(1, .42 + 1.6 * Math.abs(by)), meet = sec => Math.min(1, .55 + 5 * Math.abs(sec)), MEET = 1.6, GIVE = 1.3;
/** When no beat comes: they play the next one and MOMENT of it, and then they hold what sounds. When the beats are fast, or the headphones late, it is one beat more: they can know that the hand is missing only WAIT of a beat after its time. LATE: a hand that comes after so much of a beat gives the beat after it. */
const MOMENT = .92, WAIT = .35, LATE = .65;
/** A second beat after less than SOON of the usual time is no beat. One that comes before DOUBT of it can be a slip, or the first of a much faster tempo. Only the next beat tells: the players go on until then, and what fits better counts. FIRM: the old tempo has the better claim. Who does it again at once means it. */
const SOON = .45, DOUBT = .75, FIRM = .1, beside = (a, b) => Math.abs(b / a - 1);
/** The slowest and the fastest that they go, as a part of the tempo of the score. */
export const SLOW = .4, FAST = 2.2;
/** How much of a held beat passes before the music stands still. */
const HELD = .6;

/**
 * The beats of a score from parse() for a hand: those of follow(). A hold that ends within a beat cuts it in two, because the hand must move on there: with a whole beat in the tempo of what comes, as conductors do. Each has usual: its seconds in the tempo of the score, without the hold; hold: the music stands still in it until the next beat; lift: this beat ends a hold; loud: the force of its notes, 0 to 1; mine: the beat of follow() that it belongs to.
 */
export function written(score) {
  const beats = follow(score), { at, clock, events } = score, S = 1 / 64, out = [];
  beats.forEach((b, i) => {
    if (!b.held) return out.push({ ...b, usual: Math.max(.05, b.end - b.t), hold: false, mine: i }); let a = b.w; const stands = w => at(w + S * .6) - at(w + S * .4) > 1.5 * (clock(w + S * .6) - clock(w + S * .4)); while (!stands(a)) a += S; let z = a; while (stands(z) && at(z) < b.end - 1e-3) z += S;
    const next = beats[i + 1], goes = b.end - at(z) > .02, lift = Math.max(b.end - at(z), next ? next.end - next.t : 0), end = goes ? Math.min(at(z), Math.max(b.end - lift, at(a) + .1)) : b.end; out.push({ ...b, end, usual: Math.max(.05, clock(z) - clock(b.w)), hold: true, mine: i }); if (goes) out.push({ ...b, t: end, w: z, usual: b.end - end, hold: false, lift: true, mine: i });
  });
  let j = 0, loud = null; for (const b of out) { let n = 0, f = 0; for (; j < events.length && events[j].start < b.end - 1e-3; j++) { n++; f += events[j].force; } if (n) loud = f / n; b.loud = loud; } for (let i = out.length - 1, l = .6; i >= 0; i--) out[i].loud = l = out[i].loud ?? l; return out;
}
/** From a second of the score to its place in beats, and back. */
export const placeOf = (beats, t) => { const i = clamp(lastOf(beats, t + E), 0, beats.length - 1), b = beats[i]; return i + Math.min(1, (t - b.t) / (b.end - b.t)); };
export const secondOf = (beats, p) => { const i = clamp(Math.floor(p + E), 0, beats.length - 1), b = beats[i]; return b.t + (p - i) * (b.end - b.t); };
/** How many beats the hand gives before the first one: at least three, and they begin with the first beat of a bar. */
export const leadOf = beats => { const { k, of } = beats[0]; let n = k; while (n < 3) n += of; return n; };

export class Players {
  /** beats: from written(). starts: the places where notes begin, in their order. */
  constructor(beats, starts = beats.map((_, i) => i)) {
    const lead = leadOf(beats); Object.assign(this, { beats, starts, lead, n: beats.length, q: 1 /* the tempo, as a part of that of the score */, p: -lead, far: 0 /* seconds from what one hears to what is final already */, last: null, doubt: null /* when the beat came that can be a slip */, quick: false /* the last beat was early, or it came after a slip */, seat: 0, by: 0, goal: null, jump: null, lost: false /* the caller sets it when they stood still for another reason: at the next beat they go to the place of the hand */, path: [] });
    this.stops = beats.map((b, i) => (b.hold ? Math.max(i + HELD, Math.min(i + .95, (starts.findLast(p => p < i + 1 - E) ?? 0) + .02)) : null));
  }
  usual(i) { return this.beats[clamp(i, 0, this.n - 1)].usual; }
  /** The seconds between two places in the tempo of the score. */
  span(a, b) { let s = 0; for (let p = a; p < b - E;) { const k = Math.floor(p + E), to = Math.min(k + 1, b); s += (to - p) * this.usual(k); p = to; } return s; }
  /** The seconds until the hand should beat again, or 0 before there is a tempo. */
  get period() { return this.last && !this.last.new ? this.usual(this.last.i) / this.q : 0; }
  /** The place that the music cannot leave before the hand gives its next beat. */
  get limit() {
    if (!this.last) return -this.lead; const { i } = this.last, end = i + Math.max(1, Math.ceil(this.far * this.q / this.usual(i) + WAIT + 1 - MOMENT)) + MOMENT; for (let k = Math.max(0, i, Math.floor(this.p + E)); k < Math.min(this.n, end); k++) if (this.stops[k] !== null) return Math.min(this.stops[k], end); return end >= this.n ? this.n : end;
  }
  /** Do the players wait for the hand? 'hold' in a hold of the score, 'wait' because it does not come, or null. p: a place that one hears. */
  waits(p = this.p) { if (!this.last || p < this.limit - 1e-3 || p >= this.n) return null; return this.stops[Math.floor(p)] != null ? 'hold' : 'wait'; }
  /** The hand beats while the visitor hears the second t. first: which beat of the count-in it is, for the first one. Returns { i, early, before }: which beat it was, by how many beats the players were before it, and { i, t } of the beat before it if that one was in doubt until now; or null when it was none, or when nobody knows yet. */
  beat(t, first = -this.lead) {
    if (!this.last) { this.last = { i: first, t, new: true }; this.jump = { i: first, t }; return { i: first, early: 0 }; }
    const { last, doubt } = this, usual = this.span(last.i, last.i + 1) / this.q, d = t - last.t, held = this.waits(this.at(t)); if (last.i >= this.n || (d < SOON * usual && !held)) return null;
    const soon = d < DOUBT * usual && !held && !last.new && !this.lost && this.stops[last.i] == null; if (soon && !this.quick) { this.doubt ??= t; return null; } this.doubt = null; this.quick = soon || doubt !== null;
    const before = doubt !== null && beside(doubt - last.t, t - doubt) + FIRM < beside(usual, d) ? { i: this.count(doubt).i, t: doubt } : undefined; return this.last.i < this.n ? { ...this.count(t), before } : before;
  }
  /** One more beat of the hand, at t. */
  count(t) {
    const { last } = this, p = this.at(t), held = this.waits(p), d = t - last.t;
    let i = last.i + 1, t0 = t; if (i >= 0 && p > i + LATE && this.stops[i] == null && i + 1 <= this.n) i++; const stood = held || this.stops[last.i] != null, paused = stood || this.lost;
    if (last.new && d < 4) this.q = this.span(last.i, i) / d; /* the first two beats give the tempo */ else if (!stood) { const beat = this.span(last.i, i) / this.q, by = clamp(t - this.seat - beat, -.6 * beat, 1.5 * beat), part = learn(by, this.by); this.q /= (1 + by / beat) ** part; this.by = by * (1 - part); t0 = t - by * (1 - shift(by)); } this.seat = t0; this.q = clamp(this.q, SLOW, FAST); this.last = { i, t }; this.lost = false;
    this.jump = this.p < 0 || paused || this.jump /* they have not gone there yet */ ? { i, t } : null; this.goal = this.p < 0 ? null : { i, t, off: paused ? 0 : (p - i) * (1 - meet((p - i) * this.usual(i) / this.q)) }; return { i, early: paused || i < 0 ? 0 : p - i };
  }
  /** The music goes on from one second to the next. What this gives is final: [{ t, p, rate }], with rate in beats a second. */
  advance(from, to) {
    if (this.jump) { const { i, t } = this.jump, p = Math.max(i, i + (from - t) * this.q / this.usual(i)), next = this.starts.find(s => s > Math.max(-E, i - E)) ?? i; this.jump = null; const to = Math.min(p, next, this.limit); if (to > this.p || this.p < 0) this.p = to; } // while no note begins the place can move freely
    let speed = 1, end = -Infinity; if (this.goal) { const { i, t, off } = this.goal, beat = this.usual(i) / this.q, m0 = Math.max(2, Math.round(MEET / beat)); for (let m = m0; m < m0 + 4; m++) { const left = t + this.span(i, i + m) / this.q - from; end = i + m + off; if (left < .3 * beat) continue; speed = clamp(this.span(this.p, end) / this.q / left, 1 / GIVE, GIVE); break; } }
    const out = [], { limit } = this; for (let t = from; t < to - E;) {
      if (this.p >= limit - E) { out.push({ t, p: this.p, rate: 0 }); break; } const k = Math.floor(this.p + E), meets = this.p < end - E, rate = (meets ? speed : 1) * this.q / this.usual(k), stop = Math.min(k + 1, limit, meets ? end : Infinity), d = (stop - this.p) / rate; out.push({ t, p: this.p, rate });
      if (t + d >= to) { this.p += rate * (to - t); t = to; } else { this.p = stop; t += d; }
    }
    this.path.push(...out); return out;
  }
  /** Where the music was, or will be, at a second. */
  at(t) { const i = lastOf(this.path, t), s = this.path[Math.max(0, i)]; if (!s) return this.p; const next = this.path[i + 1]; return Math.min(s.p + s.rate * Math.max(0, t - s.t), next && next.p >= s.p ? next.p : i === this.path.length - 1 ? Math.max(s.p, this.p) : Infinity); }
}
