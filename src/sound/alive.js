// Held notes that keep changing. A recording of a long note is a loop of .3 to 6 seconds, and the ear soon knows it. Here the bow turns, the breath swells, pitch, strength and brightness wander a little, and the loop goes back by another length each time.
// The sizes are our own choice, a little smaller than what we measured in twelve long notes of free recordings: 1.8 cents and .8 dB in the middle. We measured no voice. The same roll gives the same note. No browser code, so that node can test it.
import { hz } from '../core/music.js';
import { familyOf, strength } from './shape.js';
import { HALF, kernel, read, TAPS } from './sinc.js';
import { clamp, dice, lin, mix, seedOf } from './tone.js';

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

const LEAST = 1 /* seconds: in a shorter note nothing has the time to change */, EACH = .9 /* seconds between two turning points of a slow change */, ARCH = .7 /* dB from the ends of a bow or a breath to its middle */, SHINE = 3 /* dB of strength that a note can follow with its brightness. Our recordings are as bright with each force, so a note that grows a lot must not become brighter than the notes after it */, DEEP = .3, DOWN = .06, UP = .09 /* what the turn of a bow takes from the strength, and its seconds */, HIGH = 1800 /* Hz: above it is what makes a sound bright, but for a high note it is above three times its pitch */;
const FADE = .05, LOOK = .1 /* seconds of a cross-fade, and of the sound that must fit */, FIT = .92 /* how well: 1 is the same wave, and the loops of the recordings have .9 to 1 */, WAYS = 3 /* at each of two places */, EARLY = .37 /* of a loop: how long before its end the other place is */;
const known = new WeakMap(), ease = u => u * u * (3 - 2 * u);
/** How well n samples from a on fit to those from b on, -1 to 1. A place that is much louder or softer does not fit. each: one of so many samples is enough. */
const fit = (d, a, b, n, each = 5) => { let x = 0, y = 0, z = 0; for (let i = 0; i < n; i += each) { const p = d[a + i], q = d[b + i]; x += p * q; y += p * p; z += q * q; } return 2 * x / (y + z + 1e-20); };

const S = 6, GRID = 15; // samples between two lags of the first look, and how many of them lie between two of the places that it compares
/** The first look: how much n samples from o on are like those some lags before, for each sixth lag. All its numbers stand on one grid, so they go into a short list first: a phone reads that much faster than the whole recording. Returns { lags: the first one, sums }. */
function alike(d, o, n, lags, most) {
  const count = Math.max(0, Math.floor((most - lags) / S) + 1), here = new Float32Array(Math.ceil(n / S / GRID)), there = new Float32Array(count + 3 + here.length * GRID), sums = new Float64Array(count + 3), last = o - lags - (count + 2) * S;
  for (let i = 0; i < here.length; i++) here[i] = d[o + i * S * GRID]; for (let i = Math.max(0, Math.ceil(-last / S)); i < there.length; i++) there[i] = d[last + i * S];
  for (let k = 0; k < count; k += 4) { let p = 0, q = 0, r = 0, s = 0; for (let i = 0, j = count + 2 - k; i < here.length; i++, j += GRID) { const v = here[i]; p += v * there[j]; q += v * there[j - 1]; r += v * there[j - 2]; s += v * there[j - 3]; } sums[k] = p; sums[k + 1] = q; sums[k + 2] = r; sums[k + 3] = s; } return { lags, sums: sums.subarray(0, count) }; // four at once, because each sum has to wait for the one before it
}
/** The ways back in a loop: at its end and at one more place the sound can go back by several lengths where the wave fits, and not only by the whole loop. data: from padded(). loop: in samples. Returns [{ at, out, lag, x }]: the cross-fade x from `at` to `out`, and then the sound goes on `lag` samples earlier. */
export function doors(data, [from, to], rate) {
  const old = known.get(data); if (old) return old; const a = Math.round(from), b = Math.round(to), L = b - a, F = Math.min(Math.round(FADE * rate), L >> 3, a), W = Math.min(Math.round(LOOK * rate), a), list = [];
  const add = (out, lag, r) => { const at = out - F, x = new Float32Array(F + TAPS); for (let i = 0; i < x.length; i++) { const w = ease(clamp((i - HALF) / F)), g = 1 / Math.sqrt(1 - 2 * w * (1 - w) * (1 - r)); /* the strength of two waves that are not quite the same */ x[i] = g * ((1 - w) * data[at + i] + w * data[at + i - lag]); } list.push({ at, out, lag, x }); };
  add(b, L, clamp(fit(data, b + HALF - F, a + HALF - F, F))); for (const out of [b, b - Math.round(EARLY * L)]) {
    const o = out + HALF - W, tops = [], tried = [L]; let p = 0, q = 0, ways = WAYS; const { lags, sums } = alike(data, o, W, Math.max(2 * F, Math.round(.15 * L)), Math.min(out - a, 1.5 * rate)); sums.forEach((v, i) => { if (q > p && q >= v) tops.push([q, lags + (i - 1) * S]); p = q; q = v; });
    for (const [, l] of tops.sort((x, y) => y[0] - x[0])) { if (!ways) break; if (tried.some(t => Math.abs(t - l) < .07 * L)) continue; tried.push(l); let r = 0, lag = l; const near = Array.from({ length: 2 * S + 1 }, (_, i) => fit(data, o, o - (l - S + i), W, 20)), best = Math.max(...near) /* a quarter of the work says where it cannot be */; if (best > FIT - .1) near.forEach((u, i) => { const k = l - S + i, v = u > best - .05 ? fit(data, o, o - k, W) : 0; if (v > r) { r = v; lag = k; } }); if (r > FIT) { ways--; add(out, lag, r); } }
  }
  known.set(data, list); return list;
}

/** A curve that starts at 0 and wanders around it, never in a regular beat. */
function wander(roll, size, a = 0, b = 0, from = 0, to = 0) { const at = t => { while (t >= to) { from = to; to += EACH * (.6 + .8 * roll()); a = b; b = (roll() + roll() - 1) * 2.9 * size; } return a + (b - a) * ease((t - from) / (to - from)); }; at.copy = roll => wander(roll, size, a, b, from, to); return at; }

/**
 * The slow curves of one held note: at(seconds) gives { cents, bright } and gain, which has the turns of the bow in it. Ask for the times in their order.
 * kind: from kindOf(). dur: seconds. force: 0 to 1. bound: it goes on from the note before, so nothing has to settle. swell, grow: how the tape changes the strength, see strength() in shape.js, with grow in seconds: that is also brighter or darker. In a note that the score makes louder or softer no bow and no breath has its own middle: it would work against the score.
 */
export function curves({ kind: k, dur, force, roll, bound = false, swell = 0, grow = null }) {
  const bows = k.bow ? Math.max(1, Math.round(dur / mix(...k.bow, clamp(force)))) : 1, turns = Array.from({ length: bows + 1 }, (_, i) => dur * (i + (i % bows && (roll() - .5) * .3)) / bows);
  const arch = grow ? 0 : ARCH, off = bound ? 0 : (2 * roll() - 1) * k.settle, go = (pitch, loud, color, now) => { const all = t => {
    while (now < bows - 1 && t > turns[now + 1]) now++; const u = clamp((t - turns[now]) / (turns[now + 1] - turns[now])), level = loud(t) + arch * (4 * u * (1 - u) - 2 / 3);
    let hole = 0; for (let i = 1; i < bows; i++) { const x = t - turns[i]; hole = Math.max(hole, ease(clamp(1 - (x < 0 ? -x / DOWN : x / UP)))); }
    return { cents: pitch(t) + off * Math.exp(-t / .15), bright: color(t) + k.bright * (level + clamp(20 * Math.log10(strength(t, dur, swell, grow)), -SHINE, SHINE)) - 1.5 * hole, gain: lin(level) * (1 - DEEP * hole) };
  }; all.copy = roll => go(...[pitch, loud, color].map(w => w.copy(roll)), now); return all; };
  return go(wander(roll, k.cents), wander(roll, k.db), wander(roll, .5), 0);
}

/** How far n steps go, when each one is longer than the last one by `more`, and how many of them reach a place that is so far away: `most`, when they do not. */
const NEAR = 1e-6, far = (n, step, more) => n * step + more * n * (n - 1) / 2;
function steps(way, step, more, most) { const there = n => far(n, step, more) >= way - NEAR; if (way <= NEAR) return 0; if (!there(most)) return most; let n = clamp(Math.ceil(way / step), 1, most); while (!there(n)) n++; while (n > 1 && there(n - 1)) n--; return n; }

/** A held note that lives: it reads the recording itself, at a pitch that moves. */
export class Alive {
  /** sound: { data: from padded(), loop: in samples }. step: samples of the data for each one of the tape. curve: from curves(). high: Hz of the brightness. slide: as in Tape.add(). */
  constructor({ data, loop }, step, rate, { roll, curve, high = HIGH, slide = null }) { Object.assign(this, { data, loop, step, rate, roll, curve, slide, c: 1 - Math.exp(-2 * Math.PI * Math.min(.2, high / rate)), p: -1, n: 0, z: 0, door: null }); this.now = this.look(); }
  /** The same note goes on from here, in another tape. */
  copy() { const roll = this.roll.copy(); return Object.assign(Object.create(Alive.prototype), this, { roll, curve: this.curve.copy(roll) }); }
  look() { const { n, slide: s } = this, { cents, bright, gain } = this.curve(n / this.rate); return [this.step * (s && n < s.n ? 1 + s.by / 2 * (1 + Math.cos(Math.PI * n / s.n)) : 1) * 2 ** (cents / 1200), gain, gain * (lin(bright) - 1)]; }
  /** The next way back: any one that lies ahead, but not the same one again. Only a note that comes near the end of its recording looks for them. */
  next() { const all = doors(this.data, this.loop, this.rate); while (this.p >= all[0].at) this.p -= all[0].lag; const l = all.filter(d => d.at > this.p), other = l.filter(d => d.lag !== this.door.lag), of = other.length ? other : l; this.door = of[Math.floor(this.roll() * of.length)]; }
  /** Writes out[from] to out[to - 1]. place: where in the data the note begins, in samples; only the first call needs it. Between two calls all curves go straight, so nothing jumps. */
  read(out, from, to, place) {
    const { data, rate, c } = this, m = to - from, t = kernel(this.step);
    if (this.p < 0) { const [a, b] = this.loop, near = b - EARLY * (b - a) - FADE * rate; this.p = place; this.door = { at: near, out: near, lag: 0 }; }
    let { p, z, now: [s, g, h] } = this; this.n += m; this.now = this.look(); const ds = (this.now[0] - s) / m, dg = (this.now[1] - g) / m, dh = (this.now[2] - h) / m;
    for (let i = from; i < to;) {
      const { door } = this, over = p >= door.at - NEAR, end = over ? door.out : door.at, whole = Math.floor(p), n = steps(end - p, s, ds, to - i); read(over ? door.x : data, whole + 1 - (over ? door.at : 0), p - whole, s, ds, out, i, n, t);
      p += far(n, s, ds); s += n * ds; i += n; if (over && p >= end - NEAR) { this.p = p - door.lag; this.next(); p = this.p; }
    }
    for (let i = from; i < to; i++) { const y = out[i]; z += c * (y - z); out[i] = g * y + h * (y - z); g += dg; h += dh; } this.p = p; this.z = z;
  }
}

/** The seed for the life of a note: another one for each player of the piece and each note of a chord, so nobody breathes with the others. */
export const seedFor = n => seedOf(n.who, n.note, n.turn, Math.round(n.at));
/** The life of a note for the tape, or null for one that stays as it is. n: a note from sorted() in ahead.js. sound: { data, loop }, and free or answers for the parts of a calculated note that ring by themselves. roll: from dice(). */
export function alive(n, sound, step, rate, roll) {
  const kind = kindOf(n.id); if (!kind || !n.held || !sound.loop || sound.free || sound.answers || n.dur < LEAST) return null; const own = dice(roll() * 2 ** 32);
  return new Alive(sound, step, rate, { roll: own, curve: curves({ kind, dur: n.dur, force: n.force, roll: own, bound: !!n.enter, swell: n.swell, grow: n.grow && n.grow.map(([t, g]) => [t / rate, g]) }), high: Math.max(HIGH, 3 * hz(n.note)), slide: n.slide });
}
