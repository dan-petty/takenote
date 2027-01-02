// Steel strings above a magnet, and the guitar on which a steel bar slides. Plain arithmetic, so that node can test it, and the tape and the keys get the same samples.
import { timesOf } from '../core/bends.js';
import { sum } from './lines.js';
import { curved } from './shape.js';
import { bent } from './sinc.js';
import { clamp, dice, level, shut } from './tone.js';

const TAU = 2 * Math.PI;
/** One filter over a list of samples. */
export function sieve(x, type, hz, q, rate) {
  const w = TAU * Math.min(hz, rate * .45) / rate, c = Math.cos(w), k = Math.sin(w) / 2 / q, a0 = 1 + k, b = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [k, 0, -k], [b0, b1, b2] = b.map(v => v / a0), a1 = -2 * c / a0, a2 = (1 - k) / a0; let p = 0, r = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + p; p = b1 * v - a1 * y + r; r = b2 * v - a2 * y; x[i] = y; } return x;
}

/**
 * A plucked string above the magnets of a pickup. All places are shares of the string from the bridge: pluck, and pickups as a list. width: how much of the string one magnet hears, pick: how wide the pick is.
 * ring: seconds until the lowest partial is 60 dB softer, dull: the same at 4 kHz. stiff: 0 to .5, a stiff string has partials that are too high. pickups: [null] gives the wave that runs along the string, before a magnet hears it.
 */
export function string({ hz, rate, seconds = 5, pluck = .2, pickups = [.25], width = .02, pick = .008, ring = 6, dull = 1, stiff = 0 }) {
  const n = rate / hz, w = TAU / n, g = 10 ** (-3 / (hz * ring)), r = 10 ** (-3 / hz * Math.max(0, 1 / dull - 1 / ring)), q = Math.min(.5, (1 - r * r) / (1 - Math.cos(TAU * Math.min(4000, rate * .4) / rate))), s = (1 - Math.sqrt(1 - 2 * q)) / 2, slow = -stiff;
  const lag = Math.atan2(s * Math.sin(w), 1 - s + s * Math.cos(w)) / w, late = 1 - 2 * Math.atan2(slow * Math.sin(w), 1 + slow * Math.cos(w)) / w, rest = n - lag - 2 * late, L = Math.max(2, Math.floor(rest - .3)), d = rest - L, fit = Math.sin(w * (1 - d) / 2) / Math.sin(w * (1 + d) / 2);
  const line = new Float64Array(L), sinc = x => (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1); let top = 0;
  for (let k = 1; k * hz < Math.min(9000, rate * .42); k++) for (const p of pickups) { // the string moves at the pickup only in the partials that have no still point there
    const v = Math.sin(k * Math.PI * pluck) / k * sinc(k * pick) * (p === null ? 1 : Math.sin(k * Math.PI * p)) * sinc(k * width / 2), a = w * k, from = p === null ? .5 - k * pluck : -k * (pluck + p); let x = Math.sin(Math.PI * from), y = Math.cos(Math.PI * from); const cs = Math.cos(a), sn = Math.sin(a); if (Math.abs(v) < 1e-5) continue;
    for (let i = 0; i < L; i++) { line[i] += v * x; const t = x * cs + y * sn; y = y * cs - x * sn; x = t; }
  }
  for (const v of line) top = Math.max(top, Math.abs(v)); for (let i = 0; i < L; i++) line[i] /= top || 1;
  const len = Math.round(rate * seconds), data = new Float32Array(len), keep = 1 - s; let k = 0, y1 = 0, p1 = 0, q1 = 0, p2 = 0, q2 = 0, p3 = 0, q3 = 0;
  for (let i = 0; i < len; i++) { const y = line[k]; data[i] = y; const v = g * (keep * y + s * y1); y1 = y; q1 = slow * (v - q1) + p1; p1 = v; q2 = slow * (q1 - q2) + p2; p2 = q1; q3 = fit * (q2 - q3) + p3; p3 = q2; line[k] = q3; k = k + 1 === L ? 0 : k + 1; }
  const f = Math.min(len >> 1, Math.round(rate * .08)); for (let i = 0; i < f; i++) data[len - 1 - i] *= i / f; return { data };
}
/** The string on which a player finds a note at the lowest fret, and how long it still is. open: the notes of the empty strings, scale: their length. */
export const fretted = (note, open, scale) => { const under = open.filter(o => o <= note), from = under.length ? Math.max(...under) : Math.min(...open), fret = Math.max(0, note - from); return { from, fret, length: scale * 2 ** (-fret / 12) }; };

/** So many frets the bar stays away from the end of the neck: there is no room to tremble. */
const ROOM = 3;
/** How the bar moves. LONG: seconds from one note to the next one, for no distance and for each half step, and at most. LATE, FULL: seconds after the start or the end of a slide until it begins to tremble, and until the whole width is there. */
const LONG = [.2, .05, .45], LATE = .2, FULL = .4, QUICK = .12 /* the same where the score has no mark for it */;
/**
 * The way of the bar in notes that one stroke of the pick plays, as the line of the pitch: [[second, cents beside the first note], ...]. notes: [{ note, at, dur, marks }]: behind the first one the bar goes to the next note, and the string is not plucked again. scoop: half steps from which a slide comes up. vibrato: [times in a second, cents to each side].
 * Measured in six free recordings of Hawaiian guitars, four of them from 1915 to 1920 and of Aloha Oe: a slide over about a half step takes .11 seconds from 10 to 90 percent of its way, and a longer one .2 to .3. The bar trembles 5.7 to 6.6 times in a second, 30 to 36 cents to each side. Ours is a little smaller: that is our choice.
 */
export function bar(notes, { scoop = 1, vibrato: [speed, wide] = [5.9, 34], seed = 1 } = {}) {
  const roll = dice(seed), [first] = notes, all = notes.map(n => ({ ...n, t: n.at - first.at, to: 100 * (n.note - first.note), has: mark => !!n.marks?.some(m => m.mark === mark) })), way = [], waves = []; let more = null;
  const slides = all.map((n, i) => { const last = all[i - 1]; if (!last) return n.has('slide') ? timesOf(n.marks, n.dur, 'lap-steel').slide : 0; return Math.min(n.has('slide') ? Math.min(LONG[2], LONG[0] + LONG[1] * Math.abs(n.note - last.note)) : QUICK, .5 * Math.min(n.dur, last.dur)); });
  all.forEach((n, i) => {
    const { t, to } = n, long = slides[i], last = all[i - 1], there = last ? t + .4 * long : long, over = all[i + 1] ? all[i + 1].t - .6 * slides[i + 1] : t + n.dur + .3, { bends, fall } = timesOf(n.marks, n.dur);
    if (last) way.push([t - .6 * long, last.to], [there, to]); else if (long) way.push([0, to - 100 * scoop], [.15 * long, to - 95 * scoop], [there, to]); else way.push([0, to]);
    for (const [a, b, c, d] of bends) more = sum(more, [[t + a, 0], [t + b, -100], [t + c, -100], [t + d, 0]]); if (n.has('fall')) more = sum(more, [[t + fall, 0], [t + n.dur, -300]]);
    let u = there + LATE, up = roll() < .5 ? -1 : 1; if (over - u < .5) return; waves.push([u, 0]); const from = u, half = () => .5 / speed * (.95 + .1 * roll()); while ((u += half()) < over - .5 / speed) { waves.push([u, up * wide * clamp(.3 + .7 * (u - from) / FULL) * (.9 + .2 * roll())]); up = -up; } waves.push([Math.min(u, over), 0]);
  });
  return sum(way, waves[0] && waves, more).map(([t, c]) => [+t.toFixed(3), +c.toFixed(1)]);
}
/**
 * A steel guitar: one stroke, and what the bar does while the string rings: { data }. scale, pickup, pluck: meters, the last two from the bridge. open: the notes of the empty strings. ring, dull: see string(), for a string of 220 Hz. swell: seconds in which the foot on a pedal opens the sound, or 0.
 * path: from bar(), and seconds: how long all of it is. Without them the bar slides into one note, as on the keys, from `scoop` half steps below.
 * The magnet stays where it is, and the string gets shorter and longer above it. So each partial gets louder and softer when the bar moves. And a real string swings in two directions, which differ a little in pitch: here they are two strings that begin against each other. So a partial grows while it dies away, the lowest one in the first second, and a long note carries.
 */
export function steel({ rate, note, hz, force = .8, open, scale, pickup, pluck, ring = 16, dull = 2.6, stiff = .1, swell = 0, scoop = 1, vibrato, path = null, seconds = null }) {
  const high = Math.max(1, hz / 220) ** .6, long = seconds ?? Math.min(5, 1 + ring / high), way = path ?? bar([{ note, at: 0, dur: long, marks: [{ mark: 'slide', at: 0, long }] }], { scoop, vibrato, seed: note }), line = curved(way), up = 2 ** (Math.max(0, ...way.map(p => p[1])) / 1200), low = note + Math.min(0, ...way.map(p => p[1])) / 100 - ROOM, { length } = fretted(note, open.filter((o, i) => !i || o <= low), scale) /* the string on which the bar has room for all of it */, at = m => clamp(m / length, .02, .5);
  const swing = cents => string({ hz: hz * 2 ** (cents / 1200), rate, seconds: long * up + .1, pluck: at(pluck), pickups: [null], width: .018 / length, pick: .003 / length, ring: ring / high, dull: dull / high ** .5, stiff }).data, one = swing(0), two = swing(1.7);
  for (let i = 0; i < one.length; i++) one[i] -= .45 * two[i]; const wave = bent(one, rate, line), n = Math.round(long * rate), data = new Float32Array(n), late = pickup / length / hz * rate, k = Math.floor(late), f = late - k;
  for (let i = 0; i < n; i++) data[i] = wave[i] - (i > k ? wave[i - k] * (1 - f) + wave[i - k - 1] * f : 0);
  sieve(sieve(sieve(data, 'low', 1500 + 9000 * force ** 2, .6, rate), 'low', 4200, 1.6, rate), 'high', 90, .7, rate);
  if (swell) for (let i = 0; i < n; i++) data[i] *= 1 - .88 * Math.exp(-i / rate / swell);
  return { data: level(shut(data, rate, .001, Math.min(.3, .2 * long)), rate, { lufs: -20, to: Math.min(n, Math.round(.8 * rate)) }) };
}
