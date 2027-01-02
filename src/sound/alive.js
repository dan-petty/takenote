// Held notes that keep changing. A recording of a long note is a loop of .3 to 6 seconds, and the ear soon knows it. Here the bow turns, the breath swells, pitch, strength and brightness wander a little, and the loop goes back by another length each time.
// The sizes are our own choice, a little smaller than what we measured in twelve long notes of free recordings: 1.8 cents and .8 dB in the middle. We measured no voice. The same roll gives the same note. No browser code, so that node can test it.
import { hz } from '../core/music.js';
import { curved, familyOf, strength } from './shape.js';
import { HALF, kernel, read, TAPS } from './sinc.js';
import { clamp, dice, lin, mix, seedOf } from './tone.js';
import { EVERY, fitting, lay, lift, turned, waves } from './waves.js';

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

const SWAYS = 10 /* cents: what moves less than that is steady */, MOST = 150;
/**
 * How the pitch and the strength move in a recording: { size, cents, db }, or null for a steady one. size: cents from its mean to a turn, in the loop. cents, db: beside its mean, at each EVERYth sample. See turned() in waves.js. Measured with calculated voices from 87 to 880 Hz: the error is 5 cents at most.
 */
export function contour(data, [from, to], hz, rate) {
  const { x: X, y: Y, e: E } = turned(data, to, hz, rate), P = X.length, cents = new Float32Array(P), db = new Float32Array(P); let top = 0, sum = 0, square = 0; for (let k = 0; k < P; k++) top = Math.max(top, X[k] ** 2 + Y[k] ** 2);
  for (let k = 1; k < P - 1; k++) if (X[k] ** 2 + Y[k] ** 2 > .01 * top) cents[k] = clamp(1200 * Math.log2(Math.max(.5, 1 + Math.atan2(X[k - 1] * Y[k + 1] - Y[k - 1] * X[k + 1], X[k - 1] * X[k + 1] + Y[k - 1] * Y[k + 1]) * rate / (4 * Math.PI * EVERY * hz))), -MOST, MOST);
  const a = Math.ceil(from / EVERY), b = Math.max(a + 1, Math.floor(to / EVERY)); for (let k = a; k < b; k++) { sum += cents[k]; square += cents[k] ** 2; } const middle = sum / (b - a), size = Math.sqrt(2 * Math.max(0, square / (b - a) - middle ** 2)); if (size < SWAYS) return null;
  for (let k = 0; k < P; k++) { let around = 0, count = 0; for (let j = Math.max(0, k - 18); j <= Math.min(P - 1, k + 18); j++) { around += E[j]; count++; } if (E[k] > 0) db[k] = clamp(10 * Math.log10(E[k] * count / around), -6, 6); if (cents[k]) cents[k] -= middle; }
  return { size, cents, db };
}
const contours = new WeakMap();
/** The same, found once for each recording. */
export const swaying = ({ data, loop }, hz, rate) => { if (!contours.has(data)) contours.set(data, contour(data, loop, hz, rate)); return contours.get(data); };

/**
 * The slow curves of one held note: at(seconds) gives { cents, bright } and gain, which has the turns of the bow in it. Ask for the times in their order.
 * blow: null, or how the player blows or bows: a function, seconds -> dB. That is also brighter or darker, as far as it goes.
 * kind: from kindOf(). dur: seconds. force: 0 to 1. bound: it goes on from the note before, so nothing has to settle. swell, grow: how the tape changes the strength, see strength() in shape.js, with grow in seconds: that is also brighter or darker. In a note that the score or the player makes louder or softer no bow and no breath has its own middle: it would work against it.
 */
export function curves({ kind: k, dur, force, roll, bound = false, swell = 0, grow = null, blow = null }) {
  const bows = k.bow ? Math.max(1, Math.round(dur / mix(...k.bow, clamp(force)))) : 1, turns = Array.from({ length: bows + 1 }, (_, i) => dur * (i + (i % bows && (roll() - .5) * .3)) / bows);
  const arch = grow || blow ? 0 : ARCH, off = bound ? 0 : (2 * roll() - 1) * k.settle, go = (pitch, loud, color, now) => { const all = t => {
    while (now < bows - 1 && t > turns[now + 1]) now++; const u = clamp((t - turns[now]) / (turns[now + 1] - turns[now])), level = loud(t) + arch * (4 * u * (1 - u) - 2 / 3) + (blow ? blow(t) : 0);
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
  /**
   * sound: { data: from padded(), loop: in samples }. step: samples of the data for each one of the tape. curve: from curves(). high: Hz of the brightness.
   * path, vibrato: [[second, cents], ...], where the pitch goes beside its note, and the turns of its vibrato. Both are smooth, see curved() in shape.js. from: the second of the note at which its sound begins. own: from swaying(), the movement of the recording itself, which is held still. one: its waves fit those of the next note, so both cross as one voice, see play() in tape.js. A choir has no such waves.
   */
  constructor({ data, loop }, step, rate, { roll, curve, high = HIGH, path = null, vibrato = null, from = 0, own = null, one = false }) {
    const most = l => (l?.length ? Math.max(0, ...l.map(p => p[1])) : 0); Object.assign(this, { data, loop, step, rate, roll, curve, path, way: path && curved(path), shake: vibrato?.length ? curved(vibrato) : null, from, own, one, place: 0, t: kernel(step * 2 ** ((most(path) + most(vibrato) + (own ? MOST : 0)) / 1200)) /* nothing folds back at its highest place */, c: 1 - Math.exp(-2 * Math.PI * Math.min(.2, high / rate)), p: -1, n: 0, z: 0, door: null }); this.now = this.look();
  }
  /** The same note goes on from here, in another tape. */
  copy() { const roll = this.roll.copy(); return Object.assign(Object.create(Object.getPrototypeOf(this)), this, { roll, curve: this.curve.copy(roll) }); }
  /** It has sounded for n samples, and nobody has heard them: so all goes on from there. place: as in read(). Only the way through the recording is needed, and the last samples for the brightness: that is ten times faster. */
  skip(n, place) { const x = new Float32Array(256); for (let i = 0; i < n; i += 256) this.read(i + 512 < n ? null : x, 0, Math.min(256, n - i), place); }
  /** The next note does not come, so the pitch does not go there. */
  stay() { if (this.path) this.way = curved(this.path = this.path.slice(0, -1)); }
  look() {
    const { own } = this, t = this.n / this.rate, at = t + this.from, { cents, bright, gain } = this.curve(t); this.drift = cents; const x = this.place / EVERY, is = l => { const k = clamp(Math.floor(x), 0, l.length - 2); return mix(l[k], l[k + 1], clamp(x - k)); }, move = cents + (this.way ? this.way(at) : 0) + (this.shake ? this.shake(at) : 0) - (own ? is(own.cents) : 0), g = own ? gain * lin(-is(own.db)) : gain;
    return [this.step * 2 ** (move / 1200), g, g * (lin(bright) - 1)];
  }
  /** The next way back: any one that lies ahead, but not the same one again. Only a note that comes near the end of its recording looks for them. */
  next() { const all = doors(this.data, this.loop, this.rate); while (this.p >= all[0].at) this.p -= all[0].lag; const l = all.filter(d => d.at > this.p), other = l.filter(d => d.lag !== this.door.lag), of = other.length ? other : l; this.door = of[Math.floor(this.roll() * of.length)]; }
  /** Writes out[from] to out[to - 1], or nothing when out is null. place: where in the data the note begins, in samples; only the first call needs it. Between two calls all curves go straight, so nothing jumps. */
  read(out, from, to, place) {
    const { data, rate, c, t } = this, m = to - from;
    if (this.p < 0) { const [a, b] = this.loop, near = b - EARLY * (b - a) - FADE * rate; this.p = this.place = place; if (this.own) this.now = this.look(); this.door = { at: near, out: near, lag: 0 }; }
    let { p, z, now: [s, g, h] } = this; this.n += m; this.place = p + m * s; this.now = this.look(); const ds = (this.now[0] - s) / m, dg = (this.now[1] - g) / m, dh = (this.now[2] - h) / m;
    for (let i = from; i < to;) {
      const { door } = this, over = p >= door.at - NEAR, end = over ? door.out : door.at, whole = Math.floor(p), n = steps(end - p, s, ds, to - i); if (out) read(over ? door.x : data, whole + 1 - (over ? door.at : 0), p - whole, s, ds, out, i, n, t);
      p += far(n, s, ds); s += n * ds; i += n; if (over && p >= end - NEAR) { this.p = p - door.lag; this.next(); p = this.p; }
    }
    if (out) for (let i = from; i < to; i++) { const y = out[i]; z += c * (y - z); out[i] = g * y + h * (y - z); g += dg; h += dh; } this.p = p; this.z = z;
  }
}

/**
 * A held note of a singer: its vowel stays where it is, whatever its pitch does. The recording goes on at its own speed, wave by wave, and only the distance of the waves follows the pitch, see waves.js. What the strength and the color do in the recording stays as it was sung, and only its pitch is another one.
 * hz: the pitch of the note without its lines. all: from waves(). who: whose throat it is. The rest is as in Alive.
 */
export class Throat extends Alive {
  constructor(sound, step, rate, { hz, all, who, ...more }) { super(sound, step, rate, { ...more, own: null }); let size = 1024; while (size < 4 * all.most + 512) size *= 2; Object.assign(this, { hz, all, who, loud: lift(sound.data, all, sound.loop, rate / hz), ring: new Float32Array(size), due: 0 /* the sample of the next wave */, last: [], deaf: 0 }); }
  copy() { return Object.assign(super.copy(), { ring: this.ring.slice(), last: [...this.last] }); }
  /** What nobody hears needs no waves: only the places where they would be. */
  skip(n, place) { this.deaf = this.n + n - 512; super.skip(n, place); }
  /** The samples from one wave to the next, n samples after the beginning. */
  apart(n) { const { rate, hz, drift, from, way, shake } = this, at = n => { const t = n / rate + from; return rate / hz / 2 ** ((drift + (way ? way(t) : 0) + (shake ? shake(t) : 0)) / 1200); }; return at(n + at(n) / 2); }
  /** One throat sings both notes, so the waves of this one go on with those of the last one, `late` samples after it began. Then no harmonic gets lost while both sound. place: as in read(). */
  meet(old, late, place) { const n = (old.last.find(n => n >= late) ?? old.due) - late, T = this.apart(0); if (n < 2 * this.all.most) this.due = n + fitting(old, { ...this, p: place + n }, T); }
  read(out, from, to, place) {
    const { data, ring, all, c, loud } = this, m = to - from, begin = this.n; if (this.p < 0) { const [a, b] = this.loop, near = b - EARLY * (b - a) - FADE * this.rate; while (this.due > 0) this.due -= this.apart(0); this.p = Math.max(0, place + this.due); this.door = { at: near, out: near, lag: 0 }; }
    while (this.due - all.most < begin + m) {
      const n = this.due, T = this.apart(n); if (this.p >= this.door.out) { this.p -= this.door.lag; this.next(); } const { p, door } = this, w = p > door.at ? ease((p - door.at) / (door.out - door.at)) : 0;
      if (n + all.most > this.deaf) { lay(data, all, p, n, T, loud * (1 - w), ring); if (w) lay(data, all, p - door.lag, n, T, loud * w, ring); } this.last.push(n); if (this.last.length > 24) this.last.shift(); this.due += T; this.p += T;
    }
    let { z, now: [, g, h] } = this; this.n += m; this.now = this.look(); const dg = (this.now[1] - g) / m, dh = (this.now[2] - h) / m, mask = ring.length - 1;
    for (let i = from, k = begin; i < to; i++, k++) { const y = ring[k & mask]; ring[k & mask] = 0; if (out) { z += c * (y - z); out[i] = g * y + h * (y - z); g += dg; h += dh; } } this.z = z;
  }
}

/** The seed for the life of a note: another one for each player of the piece and each note of a chord, so nobody breathes with the others. */
export const seedFor = n => seedOf(n.who, n.note, n.turn, Math.round(n.at));
/** What a player does with a note by himself or because the score says it: then all players of a section live, and short notes too. */
export const moves = n => !!(n.path || n.vibrato || n.breath);
/** Is it one voice with one mouth? In overtone singing the mouth itself goes from note to note. */
const single = n => n.players === 1 && familyOf(n.id).sings && !/choir|overtone/.test(n.id);
/** What a note with a vibrato has to know about a recording. This is found before the music begins, and not at the first note. */
export const study = (n, sound, hz, rate) => (single(n) && waves(sound, hz, rate)) || swaying(sound, hz, rate);
/**
 * The life of a note for the tape, or null for one that stays as it is. n: a note from sorted() in ahead.js. sound: { data, loop }, and free or answers for the parts of a calculated note that ring by themselves. roll: from dice(). from: the second of the note at which this sound begins, and pitch: the Hz of its recording.
 * In a note with a vibrato, also an empty one, the recording is held still: it has its own vibrato at once, and in the same way in each note.
 */
export function alive(n, sound, step, rate, roll, from = 0, pitch = 0) {
  const kind = kindOf(n.id), { path, vibrato, breath } = n; if (!kind || !n.held || !sound.loop || sound.free || sound.answers || (n.dur < LEAST && !moves(n))) return null; const own = dice(roll() * 2 ** 32), air = breath && curved(breath);
  const all = pitch && single(n) ? waves(sound, pitch, rate) : null, how = { roll: own, curve: curves({ kind, dur: n.dur, force: n.force, roll: own, bound: !!n.enter, swell: n.swell, grow: n.grow && n.grow.map(([t, g]) => [t / rate, g]), blow: air && (t => air(t + from)) }), high: Math.max(HIGH, 3 * hz(n.note)), path, vibrato, from, one: !!all }; return all ? new Throat(sound, step, rate, { ...how, hz: pitch * step, all, who: n.who }) : new Alive(sound, step, rate, { ...how, own: vibrato && pitch ? swaying(sound, pitch, rate) : null });
}
