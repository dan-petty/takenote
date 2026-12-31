// The players follow a hand. They know the score and hear how long the last beats were, so they play the next beat at the moment when they expect it, as a real orchestra does: whoever waits for the hand is late.
// A place in the music is a number of beats: 3.5 is the middle of the fourth beat. Times are seconds on the clock of what the players play, see sound/led.js. Plain arithmetic, tested in Node.
import { follow, lastOf } from './beat.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), E = 1e-6;
/**
 * How the players follow. Each beat of a hand is a little early or late, so they keep their own idea of where it beats, the seat, and of its tempo. What the hand does else than they expected is small or large beside `rough`, that is how much the beats of this hand change from one to the next: 3 percent for one visitor, and 10 for another one.
 * EVEN: from 0 to 1 between these two, as so many times `rough`. SEAT and TEMPO: how much of the difference goes into the seat and into the tempo, and how much more when it is large. AGAIN: how much more goes into the tempo when it comes again in the same direction, and how much beyond that, because a hand that slows down will go on with it. While the tempo is new each beat counts more, see fresh().
 * The numbers come from a search with hands that change by 3, 6 and 10 percent, that hurry and slow down, and that jump to a new tempo. On this side of them the players are late, and on the other side they copy the trembling.
 */
const EVEN = [.6, 2.2], SEAT = [.5, .25], TEMPO = [.05, .15], AGAIN = [.9, .15], LEARN = .2, ROUGH = .05;
/** A new tempo and no trembling: so many times `rough`, at least and at most, as a logarithm. They take it over with this one beat. SAME: two lengths are equal. */
const BOLD = [4.5, .18, .5], SAME = .17;
/** What comes sooner than SOON of a beat is a tremble of the hand, and with a finger what comes sooner than TWICE of it, or QUICK seconds: he has tapped twice. When the next one takes as long, it was a new tempo. */
const SOON = .72, TWICE = .34, QUICK = .22;
/** Nobody means a tempo with a beat of so many usual ones, but a pause. MISSED: after about two beats nobody has seen one movement. A tap is seen always, so there it is half the tempo. */
const PAUSE = 2.6, MISSED = [1.65, 2.35];
/** So many times faster or slower than their tempo they play to meet the hand: usually, and after a jump. MEET: so much of a beat must be left until the beat where they meet, when the difference can be a tremble, and when it is sure. KEEP: so many beats after a jump they try to keep the count of the hand. */
const GIVE = 1.4, HASTE = 1.8, MEET = [.75, .05], KEEP = 4;
/** When beats do not come: they play on over one of them, because each hand can miss one, and MOMENT of the beat after it. Then they hold what sounds. With fast beats or late headphones it is more: they can know that the hand is missing only WAIT beats after it should have come. LATE: a hand that comes after so much of a beat gives the beat after it. */
const MOMENT = .92, WAIT = 1.1, LATE = .65;
/** The slowest and the fastest that they go, as a part of the tempo of the score. */
export const SLOW = .4, FAST = 3;
/** Many people feel two beats where the page counts one. Who begins with so many taps for a beat gives half beats. FINE and PLAIN: when half beats become whole ones, and back, in taps for a beat: for him, and for who began with whole ones and is too fast for them. In the count-in FINE[1] counts for both: the first tap can also be a hurried one. */
const DOUBLE = 1.8, FINE = [1.15, 1.5], PLAIN = [.8 * FAST, FAST];
/** How much the nth beat since the tempo is new tells about the seat and the tempo: the straight line through all of them. */
const fresh = n => [2 * (2 * n - 1) / (n * (n + 1)), 6 / (n * (n + 1))], apart = (a, b) => Math.abs(Math.log(a / b));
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
    const lead = leadOf(beats); Object.assign(this, { beats, starts, lead, n: beats.length, tap: false /* the visitor taps: each touch is a beat for sure, but it does not say which one of the bar */, part: 1 /* how much of a beat the hand gives each time, 1 or a half */, fine: false /* he began with halves */, halves: starts.filter(p => Math.abs(p % 1 - .5) < .01).length > beats.length / 8,
      q: 1 /* the tempo, as a part of that of the score */, p: -lead, now: 0 /* all before this second is final */, far: 0 /* seconds from what one hears to that */, last: null, doubt: null /* when the beat came that can be a slip */, seat: 0, by: 0 /* what was left of the last difference */, sure: 0 /* 1 when the last two went in the same direction */, count: 0, rough: ROUGH, trend: 0 /* the last change of the tempo, as a logarithm */, was: 1 /* how often the hand beat in a usual beat, the last time */, old: null /* the tempo before a jump */, goal: null, jump: null, lost: false /* the caller sets it when they stood still for another reason: at the next beat they go to the place of the hand */, path: [] });
    this.stops = beats.map((b, i) => (b.hold ? Math.max(i + HELD, Math.min(i + .95, (starts.findLast(p => p < i + 1 - E) ?? 0) + .02)) : null));
  }
  usual(i) { return this.beats[clamp(Math.floor(i + E), 0, this.n - 1)].usual; }
  /** The seconds between two places in the tempo of the score. */
  span(a, b) { let s = 0; for (let p = a; p < b - E;) { const k = Math.floor(p + E), to = Math.min(k + 1, b); s += (to - p) * this.usual(k); p = to; } return s; }
  /** The seconds until the hand should beat again, or 0 before there is a tempo. */
  get period() { return this.last && !this.last.new ? this.usual(this.last.i) * this.part / this.q : 0; }
  /** Does the hand have to end a hold after its last beat? */
  get holds() { return this.stops[Math.floor(this.last.i + E)] != null; }
  /** The place that the music cannot leave before the hand gives its next beat. */
  get limit() {
    if (!this.last) return -this.lead; const i = Math.floor(this.last.i + E), end = i + Math.ceil(this.far * this.q / this.usual(i) + WAIT + 1 - MOMENT) + MOMENT; for (let k = Math.max(0, i, Math.floor(this.p + E)); k < Math.min(this.n, end); k++) if (this.stops[k] !== null) return Math.min(this.stops[k], end); return end >= this.n ? this.n : end;
  }
  /** Do the players wait for the hand? 'hold' in a hold of the score, 'wait' because it does not come, or null. p: a place that one hears. */
  waits(p = this.p) { if (!this.last || p < this.limit - 1e-3 || p >= this.n) return null; return this.stops[Math.floor(p)] != null ? 'hold' : 'wait'; }
  /** The hand beats while the visitor hears the second t. first: which beat of the count-in it is, for the first one. Returns { i, early, before }: which beat it was, by how many beats the players were before it, and { i, t } of the beat before it if that one was in doubt until now; or null when it was none, or when nobody knows yet. */
  beat(t, first = -this.lead) {
    const { last, doubt, tap } = this; if (!last) { this.last = { i: first, t, new: true }; this.jump = { i: first, t }; return { i: first, early: 0 }; } if (last.i >= this.n) return null;
    const beat = this.span(last.i, last.i + this.part) / this.q, d = t - last.t, soon = d < beat * SOON && (last.new ? d < (tap ? QUICK : SOON * SOON * beat) : tap ? d < Math.max(QUICK, TWICE * beat) : !this.lost && !this.holds && !this.waits(this.at(t)));
    if (doubt === null || last.new) { if (soon) { if (!last.new) this.doubt = t; return null; } return this.take(t); }
    this.doubt = null; const again = apart(t - doubt, doubt - last.t); if (again < Math.max(SAME, apart(d, beat))) { const { i } = this.take(doubt, true); return { ...this.take(t, true), before: { i, t: doubt } }; } if (!soon) return this.take(t); this.doubt = t; return null;
  }
  /** One more beat of the hand, at t. sure: it is no slip, how soon it may be. */
  take(t, sure = false) {
    const { last, was, trend, part } = this, one = this.span(last.i, last.i + part), d = t - last.t, r = d * this.q / one, f = one / part / d /* so often the hand beats in a usual beat */, p = this.at(t), paused = !!this.waits(p) || this.holds || this.lost; let bold = 0 /* the tempo before a jump */, beats = 1; this.was = f; this.trend = Math.log(f / was); if (this.old && this.old.left-- < 1) this.old = null;
    const jump = to => { bold = this.q; this.trend = 0; [this.seat, this.by, this.count] = [t, 0, 2]; this.go(to); }, stay = () => { [this.seat, this.by, this.count] = [t, 0, 2]; };
    if (last.new) { if (d < 4) { if (this.halves && f > DOUBLE && this.p < 0) { this.fine = true; last.i = -Math.max(2, Math.ceil(-last.i / 2)); } this.go(f); } stay(); }
    else if (this.holds || this.lost || (r > PAUSE && apart(f, was) > SAME)) stay();
    else if (!sure && apart(r, 1) < clamp(BOLD[0] * this.rough, BOLD[1], BOLD[2])) { this.rough += (Math.min(.25, Math.abs(this.trend - trend) / Math.sqrt(3)) - this.rough) * LEARN; this.follow(t, one); }
    else if (this.old && apart(f, this.old.f) < SAME) { const { f, i, t: from } = this.old; this.old = null; jump(f); beats = Math.max(0, Math.round(i + (t - from) * f / this.usual(i) - last.i)) / this.part; } // it was a slip, and they go on as before
    else if (!this.tap && !sure && r > MISSED[0] && r < MISSED[1] && apart(f, was) > SAME) { beats = 2; this.follow(t, this.span(last.i, last.i + 2 * part)); }
    else { this.old ??= { ...last, f: this.q / part, left: 3 }; jump(apart(f, was) < SAME ? Math.sqrt(f * was) : f); }
    let i = last.i + beats * this.part; if (this.part === 1) i = p > i ? Math.ceil(i) : Math.floor(i); /* after half beats a whole one counts, and never the place between two */ if (paused && this.p >= 0) while (p > i + LATE && i < last.i + r - LATE && this.stops[Math.floor(i + E)] == null && i + 1 <= this.n) i++;
    this.lost = false; if (this.p < 0 || paused || this.jump /* they have not gone there yet */) { this.jump = { i, t: this.seat }; this.goal = null; } else { this.jump = null; i = this.meet(i, bold ? (r > MISSED[0] && r < MISSED[1] ? bold : this.q) : this.p < this.goal?.end ? this.goal.like : 0 /* still on the way after a jump */, bold && !this.tap ? KEEP : undefined); } this.last = { i, t }; return { i, early: paused || i < 0 ? 0 : p - i };
  }
  /** The tempo of a hand that beats f times in a usual beat. Who is too fast for whole beats gives half ones: nobody loses the players because of his haste. */
  go(f) { if (this.last.i < 0 && f < FINE[1]) this.fine = false; const [down, up] = this.fine ? FINE : PLAIN; this.part = f > up ? .5 : f < down ? 1 : this.part; this.q = clamp(f * this.part, SLOW, FAST); }
  /** A beat that is about where they expected it. one: its seconds in the tempo of the score. */
  follow(t, one) {
    const beat = one / this.q, x = clamp((t - this.seat - beat) / beat, -.6, 1.5), size = x => clamp((Math.abs(x) / this.rough - EVEN[0]) / (EVEN[1] - EVEN[0]), 0, 1), [seat, tempo] = fresh(++this.count), sure = (this.sure = x * this.by > 0 ? Math.min(size(x), size(this.by)) : 0), part = Math.min(1, Math.max(tempo, TEMPO[0] + TEMPO[1] * size(x) + AGAIN[0] * sure));
    this.seat += beat * (1 + x * Math.min(1, Math.max(seat, SEAT[0] + SEAT[1] * size(x)))); this.go(this.q / this.part / (1 + x) ** (part + AGAIN[1] * sure)); this.by = x * (1 - part);
  }
  /** Where the players meet the hand, whose beat i was at the seat: at the first of its next beats that they reach without a strange tempo. like: after a jump, the tempo that they like best on the way. keep: they keep the count of the hand when they can meet it within so many beats. Else each beat of the music is as good: to be together soon is more important than which beat of the bar it is, and who only taps does not say that at all. Returns which beat it was. */
  meet(i, like, keep = this.tap ? 0 : 8) {
    const { part, p, q, now, seat } = this, own = like ? like / q : 1, most = Math.log(like ? HASTE : GIVE), soon = (MEET[0] + (MEET[1] - MEET[0]) * (like ? 1 : this.sure)) * this.usual(i) * part / q; let best = null;
    const look = (all, to) => { best = null; for (let m = 1; !best || (m <= to && best.far >= most); m++) for (const k of all) { const from = i + k * part, end = from + m * part, left = seat + this.span(from, end) / q - now; if (left < soon) continue; const speed = Math.max(1e-3, this.span(p, end)) / q / left, far = Math.abs(Math.log(speed / own)); if (far < (best?.far ?? Infinity)) best = { end, speed, far, i: from }; } };
    if (keep) look([0], keep); if (keep < 8 && !(best?.far < most)) look([0, -1, 1, -2, 2, -3, 3], 8); this.goal = { like, end: best.end, speed: own * clamp(best.speed / own, Math.exp(-most), Math.exp(most)) }; return best.i;
  }
  /** The music goes on from one second to the next. What this gives is final: [{ t, p, rate }], with rate in beats a second. */
  advance(from, to) {
    this.now = from; if (this.jump) { const { i, t } = this.jump, p = Math.max(i, i + (from - t) * this.q / this.usual(i)), next = this.starts.find(s => s > Math.max(-E, i - E)) ?? i; this.jump = null; const to = Math.min(p, next, this.limit); if (to > this.p || this.p < 0) this.p = to; if (this.p >= 0) this.meet(i, this.q, 8); } this.now = to; // while no note begins the place can move freely
    const out = [], { limit } = this, { speed, end } = this.goal ?? { speed: 1, end: -Infinity }; for (let t = from; t < to - E;) {
      if (this.p >= limit - E) { out.push({ t, p: this.p, rate: 0 }); break; } const k = Math.floor(this.p + E), meets = this.p < end - E, rate = (meets ? speed : 1) * this.q / this.usual(k), stop = Math.min(k + 1, limit, meets ? end : Infinity), d = (stop - this.p) / rate; out.push({ t, p: this.p, rate });
      if (t + d >= to) { this.p += rate * (to - t); t = to; } else { this.p = stop; t += d; }
    }
    this.path.push(...out); return out;
  }
  /** Where the music was, or will be, at a second. */
  at(t) { const i = lastOf(this.path, t), s = this.path[Math.max(0, i)]; if (!s) return this.p; const next = this.path[i + 1]; return Math.min(s.p + s.rate * Math.max(0, t - s.t), next && next.p >= s.p ? next.p : i === this.path.length - 1 ? Math.max(s.p, this.p) : Infinity); }
}
