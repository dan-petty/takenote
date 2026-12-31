// Held notes that keep changing. A recording of a long note is a loop of .3 to 6 seconds, and the ear soon knows it. Here the bow turns, the breath swells, pitch, strength and brightness wander a little, and the loop goes back by another length each time.
// The sizes are our own choice, a little smaller than what we measured in twelve long notes of free recordings: 1.8 cents and .8 dB in the middle. We measured no voice. The same roll gives the same note. No browser code, so that node can test it.
import { hz } from '../core/music.js';
import { familyOf } from './shape.js';
import { HALF, kernel, PHASES, TAPS } from './sinc.js';
import { clamp, dice, lin, mix } from './tone.js';

/**
 * One instrument stands for each family of shape.js. cents, db: the usual size of the slow changes (standard deviation). bright: dB of brightness for each dB of strength. settle: cents that a start is off at most.
 * bow: seconds that a soft and a loud bow last, about: a note has equal bows, as many as come nearest to that. In whole notes of 4 s violinists draw the bow at about 15 cm/s, in half notes at 30 cm/s, and it is 65 cm long: E. Schoonderwaldt, Mechanics and acoustics of violin bowing, 2009, https://www.speech.kth.se/publications/pdfs/schoonderwaldt_e.pdf
 */
const KINDS = new Map(Object.entries({
  violin: { cents: 1.4, db: .4, bright: .5, settle: 2, bow: [5.5, 2.6] }, tenor: { cents: 2.2, db: .5, bright: .8, settle: 5 }, flute: { cents: 1.3, db: .55, bright: 1.2, settle: 4 },
  clarinet: { cents: 1, db: .45, bright: 1.2, settle: 3 }, trumpet: { cents: 1.4, db: .4, bright: 1.4, settle: 5 }, trombone: { cents: 1.4, db: .4, bright: 1.4, settle: 5 },
}).map(([id, k]) => [familyOf(id), k]));
/** How an instrument lives, or undefined: organs, wheels and machines are steady, and so is a bag that gives the wind. */
export const kindOf = id => (/bagpipe|regal|clavioline|^tape/.test(id) ? undefined : KINDS.get(familyOf(id)));

const LEAST = 1 /* seconds: in a shorter note nothing has the time to change */, EACH = .9 /* seconds between two turning points of a slow change */, ARCH = .7 /* dB from the ends of a bow or a breath to its middle */, DEEP = .3, DOWN = .06, UP = .09 /* what the turn of a bow takes from the strength, and its seconds */, HIGH = 1800 /* Hz: above it is what makes a sound bright, but for a high note it is above three times its pitch */;
const FADE = .05, LOOK = .1 /* seconds of a cross-fade, and of the sound that must fit */, FIT = .92 /* how well: 1 is the same wave, and the loops of the recordings have .9 to 1 */, WAYS = 3 /* at each of two places */, EARLY = .37 /* of a loop: how long before its end the other place is */;
const known = new WeakMap(), ease = u => u * u * (3 - 2 * u);
/** How well n samples from a on fit to those from b on, -1 to 1. A place that is much louder or softer does not fit. */
const fit = (d, a, b, n) => { let x = 0, y = 0, z = 0; for (let i = 0; i < n; i += 5) { const p = d[a + i], q = d[b + i]; x += p * q; y += p * p; z += q * q; } return 2 * x / (y + z + 1e-20); };

/** The ways back in a loop: at its end and at one more place the sound can go back by several lengths where the wave fits, and not only by the whole loop. data: from padded(). loop: in samples. Returns [{ at, out, lag, x }]: the cross-fade x from `at` to `out`, and then the sound goes on `lag` samples earlier. */
export function doors(data, [from, to], rate) {
  const old = known.get(data); if (old) return old; const a = Math.round(from), b = Math.round(to), L = b - a, F = Math.min(Math.round(FADE * rate), L >> 3, a), W = Math.min(Math.round(LOOK * rate), a), S = 6, list = [];
  const add = (out, lag, r) => { const at = out - F, x = new Float32Array(F + TAPS); for (let i = 0; i < x.length; i++) { const w = ease(clamp((i - HALF) / F)), g = 1 / Math.sqrt(1 - 2 * w * (1 - w) * (1 - r)); /* the strength of two waves that are not quite the same */ x[i] = g * ((1 - w) * data[at + i] + w * data[at + i - lag]); } list.push({ at, out, lag, x }); };
  add(b, L, clamp(fit(data, b + HALF - F, a + HALF - F, F))); for (const out of [b, b - Math.round(EARLY * L)]) {
    const o = out + HALF - W, tops = [], tried = [L]; let p = 0, q = 0, ways = WAYS; for (let lag = Math.max(2 * F, Math.round(.15 * L)); lag <= Math.min(out - a, 1.5 * rate); lag += S) { let v = 0; for (let i = o; i < o + W; i += 90) v += data[i] * data[i - lag]; if (q > p && q >= v) tops.push([q, lag - S]); p = q; q = v; }
    for (const [, l] of tops.sort((x, y) => y[0] - x[0])) { if (!ways) break; if (tried.some(t => Math.abs(t - l) < .07 * L)) continue; tried.push(l); let r = 0, lag = l; for (let k = l - S; k <= l + S; k++) { const v = fit(data, o, o - k, W); if (v > r) { r = v; lag = k; } } if (r > FIT) { ways--; add(out, lag, r); } }
  }
  known.set(data, list); return list;
}

/** A curve that starts at 0 and wanders around it, never in a regular beat. */
function wander(roll, size) { let a = 0, b = 0, from = 0, to = 0; return t => { while (t >= to) { from = to; to += EACH * (.6 + .8 * roll()); a = b; b = (roll() + roll() - 1) * 2.9 * size; } return a + (b - a) * ease((t - from) / (to - from)); }; }

/**
 * The slow curves of one held note: at(seconds) gives { cents, bright } and gain, which has the turns of the bow in it. Ask for the times in their order.
 * kind: from kindOf(). dur: seconds. force: 0 to 1. bound: it goes on from the note before, so nothing has to settle. swell: how much louder the tape makes the middle, .1 is 10 %: that is also brighter.
 */
export function curves({ kind: k, dur, force, roll, bound = false, swell = 0 }) {
  const bows = k.bow ? Math.max(1, Math.round(dur / mix(...k.bow, clamp(force)))) : 1, turns = Array.from({ length: bows + 1 }, (_, i) => dur * (i + (i % bows && (roll() - .5) * .3)) / bows);
  const off = bound ? 0 : (2 * roll() - 1) * k.settle, pitch = wander(roll, k.cents), loud = wander(roll, k.db), color = wander(roll, .5); let now = 0;
  return t => {
    while (now < bows - 1 && t > turns[now + 1]) now++; const u = clamp((t - turns[now]) / (turns[now + 1] - turns[now])), level = loud(t) + ARCH * (4 * u * (1 - u) - 2 / 3), w = clamp(t / dur);
    let hole = 0; for (let i = 1; i < bows; i++) { const x = t - turns[i]; hole = Math.max(hole, ease(clamp(1 - (x < 0 ? -x / DOWN : x / UP)))); }
    return { cents: pitch(t) + off * Math.exp(-t / .15), bright: color(t) + k.bright * (level + 20 * Math.log10(1 + swell * 4 * w * (1 - w))) - 1.5 * hole, gain: lin(level) * (1 - DEEP * hole) };
  };
}

/** A held note that lives: it reads the recording itself, at a pitch that moves. */
export class Alive {
  /** sound: { data: from padded(), loop: in samples }. step: samples of the data for each one of the tape. curve: from curves(). high: Hz of the brightness. slide: as in Tape.add(). */
  constructor({ data, loop }, step, rate, { roll, curve, high = HIGH, slide = null }) { Object.assign(this, { data, loop, step, rate, roll, curve, slide, c: 1 - Math.exp(-2 * Math.PI * Math.min(.2, high / rate)), p: -1, n: 0, z: 0, door: null }); this.now = this.look(); }
  look() { const { n, slide: s } = this, { cents, bright, gain } = this.curve(n / this.rate); return [this.step * (s && n < s.n ? 1 + s.by / 2 * (1 + Math.cos(Math.PI * n / s.n)) : 1) * 2 ** (cents / 1200), gain, gain * (lin(bright) - 1)]; }
  /** The next way back: any one that lies ahead, but not the same one again. Only a note that comes near the end of its recording looks for them. */
  next() { const all = doors(this.data, this.loop, this.rate); while (this.p >= all[0].at) this.p -= all[0].lag; const l = all.filter(d => d.at > this.p), other = l.filter(d => d.lag !== this.door.lag), of = other.length ? other : l; this.door = of[Math.floor(this.roll() * of.length)]; }
  /** Writes out[from] to out[to - 1]. place: where in the data the note begins, in samples; only the first call needs it. Between two calls all curves go straight, so nothing jumps. */
  read(out, from, to, place) {
    const { data, rate, c } = this, m = to - from, t = kernel(this.step);
    if (this.p < 0) { const [a, b] = this.loop, near = b - EARLY * (b - a) - FADE * rate; this.p = place; this.door = { at: near, out: near, lag: 0 }; }
    let { p, z, now: [s, g, h] } = this; this.n += m; this.now = this.look(); const ds = (this.now[0] - s) / m, dg = (this.now[1] - g) / m, dh = (this.now[2] - h) / m;
    for (let i = from; i < to;) {
      const { door } = this, over = p >= door.at, x = over ? door.x : data, whole = Math.floor(p), base = whole + 1 - (over ? door.at : 0), stop = (over ? door.out : door.at) - whole; let f = p - whole;
      for (; i < to && f < stop; i++) { // each sample from 14 old ones, as stretch() does
        const q = (f * PHASES) | 0 /* not rounded up: behind the last sample there is nothing */, k = base + (q >> 11), a = (q & 2047) * TAPS, y = x[k] * t[a] + x[k + 1] * t[a + 1] + x[k + 2] * t[a + 2] + x[k + 3] * t[a + 3] + x[k + 4] * t[a + 4] + x[k + 5] * t[a + 5] + x[k + 6] * t[a + 6] + x[k + 7] * t[a + 7] + x[k + 8] * t[a + 8] + x[k + 9] * t[a + 9] + x[k + 10] * t[a + 10] + x[k + 11] * t[a + 11] + x[k + 12] * t[a + 12] + x[k + 13] * t[a + 13];
        z += c * (y - z); out[i] = g * y + h * (y - z); f += s; s += ds; g += dg; h += dh;
      }
      p = whole + f; if (over && f >= stop) { this.p = p - door.lag; this.next(); p = this.p; }
    } this.p = p; this.z = z;
  }
}

/** The life of a note for the tape, or null for one that stays as it is. n: a note from sorted() in ahead.js. sound: { data, loop }, and free or answers for the parts of a calculated note that ring by themselves. roll: from dice(). */
export function alive(n, sound, step, rate, roll) {
  const kind = kindOf(n.id); if (!kind || !n.held || !sound.loop || sound.free || sound.answers || n.dur < LEAST) return null; const own = dice(Math.floor(roll() * 1e6));
  return new Alive(sound, step, rate, { roll: own, curve: curves({ kind, dur: n.dur, force: n.force, roll: own, bound: !!n.enter, swell: n.swell }), high: Math.max(HIGH, 3 * hz(n.note)), slide: n.slide });
}
