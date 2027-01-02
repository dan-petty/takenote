// The calculated voices of the electric and electronic instruments. Each one is built like its circuit: what the player of the real thing can turn, plug or press has its own number here or in tools/sound/electric.json.
// The first half is plain arithmetic, so that node can test it. The second half joins the nodes of the browser. See docs/SOUND.md for the form of a recipe.
import { Gate, homes, opening } from './gate.js';
import { SIDE } from './sides.js';
const TAU = 2 * Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), db = v => 10 ** (v / 20);
/** Noise that is the same each time: a function that gives numbers from -1 to 1. */
export const dice = (seed = 1) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1; };

// ---------- Hammond: 91 steel wheels on shafts that all turn with one motor ----------
/** The two gears of each note from C to B: teeth of the driving and of the driven one. */
const GEARS = [[85, 104], [71, 82], [67, 73], [105, 108], [103, 100], [84, 77], [74, 64], [98, 80], [96, 74], [88, 64], [67, 46], [108, 70]];
/** The tone of wheel n (1 to 91) in Hz: 20 turns per second x gears x teeth. The last seven would need 256 teeth. They have 192 and the gears of the note a fifth lower. */
export function wheel(n) { const top = n > 84, k = (n - 1) % 12, [a, b] = GEARS[top ? k + 5 : k]; return 20 * (top ? 192 : 2 ** (Math.floor((n - 1) / 12) + 1)) * a / b; }
/** The wheels that a key can reach through its nine contacts, from the 16 foot drawbar to the 1 foot one. Where the wheels end, an octave is repeated. */
export const contacts = note => [-12, 7, 0, 12, 19, 24, 28, 31, 36].map(s => { let w = note - 23 + s; while (w < (note < 36 ? 1 : 13)) w += 12; while (w > 91) w -= 12; return w; });

// ---------- Filters ----------
/** The ladder filters as polynomials s^4 + a s^3 + b s^2 + c s + 1. moog: four equal steps, also when the steps are amplifiers as in ARP, Prophet and Jupiter. The other two are the diode ladders after Tim Stinchcombe. */
const LADDERS = { moog: [4, 6, 4], tb303: [6.727, 14.142, 9.514], vcs3: [8.335, 20.207, 13.677] };
/**
 * A ladder of 24 dB an octave with feedback, as two filters in a row that together have its poles: [{ w, q }], w as a share of the pitch at which it whistles.
 * peak: 0 (no feedback) to 1 (it whistles by itself).
 */
export function ladder(kind, peak = 0) { const id = `${kind}${peak.toFixed(3)}`; return (SOLVED[id] ??= solve(kind, peak)); }
const SOLVED = {};
function solve(kind, peak) {
  const [a, b, c] = LADDERS[kind], w2 = c / a, most = b * w2 - w2 * w2 - 1, e = 1 + clamp(peak, 0, .98) * most, mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], div = ([a, b], [c, d]) => { const m = c * c + d * d || 1e-30; return [(a * c + b * d) / m, (b * c - a * d) / m]; };
  const at = x => [a, b, c, e].reduce((s, k) => { const p = mul(s, x); return [p[0] + k, p[1]]; }, [1, 0]); let z = [0, 1, 2, 3].map(k => [-a / 4 + e ** .25 * Math.cos(.4 + k * Math.PI / 2), e ** .25 * Math.sin(.4 + k * Math.PI / 2)]);
  for (let i = 0; i < 60; i++) z = z.map((x, j) => { const d = div(at(x), z.reduce((p, y, k) => (k === j ? p : mul(p, [x[0] - y[0], x[1] - y[1]])), [1, 0])); return [x[0] - d[0], x[1] - d[1]]; }); // Durand and Kerner: all four roots at once
  const [one, ...rest] = z.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])), far = x => Math.hypot(x[0] - one[0], x[1] + one[1]); rest.sort((x, y) => far(x) - far(y));
  return [[one, rest[0]], [rest[1], rest[2]]].map(([x, y]) => { const w = Math.sqrt(mul(x, y)[0]); return { w: w / Math.sqrt(w2), q: w / -(x[0] + y[0]) }; }).sort((x, y) => x.q - y.q);
}
/** The tone knobs of the Fender Bassman of 1959 after Yeh and Smith (2006): { b, a } of a digital filter. treble, middle, bass: 0 to 1. */
export function toneStack({ treble: t = .7, middle: m = .5, bass: l = .3 } = {}, rate = 48000) {
  const C1 = .25e-9, C2 = 20e-9, C3 = 20e-9, R1 = 250e3, R2 = 1e6, R3 = 25e3, R4 = 56e3, c = 2 * rate;
  const b1 = t * C1 * R1 + m * C3 * R3 + l * (C1 * R2 + C2 * R2) + (C1 * R3 + C2 * R3);
  const b2 = t * (C1 * C2 * R1 * R4 + C1 * C3 * R1 * R4) - m * m * (C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3) + m * (C1 * C3 * R1 * R3 + C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3) + l * (C1 * C2 * R1 * R2 + C1 * C2 * R2 * R4 + C1 * C3 * R2 * R4) + l * m * (C1 * C3 * R2 * R3 + C2 * C3 * R2 * R3) + (C1 * C2 * R1 * R3 + C1 * C2 * R3 * R4 + C1 * C3 * R3 * R4);
  const b3 = l * m * (C1 * C2 * C3 * R1 * R2 * R3 + C1 * C2 * C3 * R2 * R3 * R4) + (m - m * m) * (C1 * C2 * C3 * R1 * R3 * R3 + C1 * C2 * C3 * R3 * R3 * R4) + (t - t * m) * C1 * C2 * C3 * R1 * R3 * R4 + t * l * C1 * C2 * C3 * R1 * R2 * R4;
  const a1 = C1 * R1 + C1 * R3 + C2 * R3 + C2 * R4 + C3 * R4 + m * C3 * R3 + l * (C1 * R2 + C2 * R2);
  const a2 = m * (C1 * C3 * R1 * R3 - C2 * C3 * R3 * R4 + C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3) + l * m * (C1 * C3 * R2 * R3 + C2 * C3 * R2 * R3) - m * m * (C1 * C3 * R3 * R3 + C2 * C3 * R3 * R3) + l * (C1 * C2 * R2 * R4 + C1 * C2 * R1 * R2 + C1 * C3 * R2 * R4 + C2 * C3 * R2 * R4) + (C1 * C2 * R1 * R4 + C1 * C3 * R1 * R4 + C1 * C2 * R3 * R4 + C1 * C2 * R1 * R3 + C1 * C3 * R3 * R4 + C2 * C3 * R3 * R4);
  const a3 = l * m * (C1 * C2 * C3 * R1 * R2 * R3 + C1 * C2 * C3 * R2 * R3 * R4) - m * m * (C1 * C2 * C3 * R1 * R3 * R3 + C1 * C2 * C3 * R3 * R3 * R4) + m * (C1 * C2 * C3 * R3 * R3 * R4 + C1 * C2 * C3 * R1 * R3 * R3 - C1 * C2 * C3 * R1 * R3 * R4) + l * C1 * C2 * C3 * R1 * R2 * R4 + C1 * C2 * C3 * R1 * R3 * R4;
  const turn = (k0, k1, k2, k3) => [k0 + k1 * c + k2 * c * c + k3 * c ** 3, 3 * k0 + k1 * c - k2 * c * c - 3 * k3 * c ** 3, 3 * k0 - k1 * c - k2 * c * c + 3 * k3 * c ** 3, k0 - k1 * c + k2 * c * c - k3 * c ** 3], b = turn(0, b1, b2, b3), a = turn(1, a1, a2, a3); return { b: b.map(v => v / a[0]), a: a.map(v => v / a[0]) };
}
/** One filter over a list of samples. */
function sieve(x, type, hz, q, rate) {
  const w = TAU * Math.min(hz, rate * .45) / rate, c = Math.cos(w), k = Math.sin(w) / 2 / q, a0 = 1 + k, b = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [k, 0, -k], [b0, b1, b2] = b.map(v => v / a0), a1 = -2 * c / a0, a2 = (1 - k) / a0; let p = 0, r = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + p; p = b1 * v - a1 * y + r; r = b2 * v - a2 * y; x[i] = y; } return x;
}

// ---------- Strings and tines before a magnet ----------
/**
 * A plucked string above the magnets of a pickup. All places are shares of the string from the bridge: pluck, and pickups as a list. width: how much of the string one magnet hears, pick: how wide the pick is.
 * ring: seconds until the lowest partial is 60 dB softer, dull: the same at 4 kHz. stiff: 0 to .5, a stiff string has partials that are too high.
 */
export function string({ hz, rate, seconds = 5, pluck = .2, pickups = [.25], width = .02, pick = .008, ring = 6, dull = 1, stiff = 0 }) {
  const n = rate / hz, w = TAU / n, g = 10 ** (-3 / (hz * ring)), r = 10 ** (-3 / hz * Math.max(0, 1 / dull - 1 / ring)), q = Math.min(.5, (1 - r * r) / (1 - Math.cos(TAU * Math.min(4000, rate * .4) / rate))), s = (1 - Math.sqrt(1 - 2 * q)) / 2, slow = -stiff;
  const lag = Math.atan2(s * Math.sin(w), 1 - s + s * Math.cos(w)) / w, late = 1 - 2 * Math.atan2(slow * Math.sin(w), 1 + slow * Math.cos(w)) / w, rest = n - lag - 2 * late, L = Math.max(2, Math.floor(rest - .3)), d = rest - L, fit = Math.sin(w * (1 - d) / 2) / Math.sin(w * (1 + d) / 2);
  const line = new Float64Array(L), sinc = x => (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1); let top = 0;
  for (let k = 1; k * hz < Math.min(9000, rate * .42); k++) for (const p of pickups) { // the string moves at the pickup only in the partials that have no still point there
    const v = Math.sin(k * Math.PI * pluck) / k * sinc(k * pick) * Math.sin(k * Math.PI * p) * sinc(k * width / 2), a = w * k; let x = Math.sin(-Math.PI * k * (pluck + p)), y = Math.cos(-Math.PI * k * (pluck + p)); const cs = Math.cos(a), sn = Math.sin(a); if (Math.abs(v) < 1e-5) continue;
    for (let i = 0; i < L; i++) { line[i] += v * x; const t = x * cs + y * sn; y = y * cs - x * sn; x = t; }
  }
  for (const v of line) top = Math.max(top, Math.abs(v)); for (let i = 0; i < L; i++) line[i] /= top || 1;
  const len = Math.round(rate * seconds), data = new Float32Array(len), keep = 1 - s; let k = 0, y1 = 0, p1 = 0, q1 = 0, p2 = 0, q2 = 0, p3 = 0, q3 = 0;
  for (let i = 0; i < len; i++) { const y = line[k]; data[i] = y; const v = g * (keep * y + s * y1); y1 = y; q1 = slow * (v - q1) + p1; p1 = v; q2 = slow * (q1 - q2) + p2; p2 = q1; q3 = fit * (q2 - q3) + p3; p3 = q2; line[k] = q3; k = k + 1 === L ? 0 : k + 1; }
  const f = Math.min(len >> 1, Math.round(rate * .08)); for (let i = 0; i < f; i++) data[len - 1 - i] *= i / f; return { data };
}
/** The string on which a player finds a note at the lowest fret, and how long it still is. open: the notes of the empty strings, scale: their length. */
export const fretted = (note, open, scale) => { const under = open.filter(o => o <= note), from = under.length ? Math.max(...under) : Math.min(...open), fret = Math.max(0, note - from); return { from, fret, length: scale * 2 ** (-fret / 12) }; };
/** The steel tine of a Rhodes piano. It swings past a magnet, a little above its middle (offset), and the coil hears how fast the field changes. A harder blow swings wider: the field bends and the tone gets a bark. */
export function tine({ hz, rate, seconds = 4, force = .8, offset = .45, bell = .1 }) {
  const len = Math.round(rate * seconds), data = new Float32Array(len), wide = .25 + 1.15 * force ** 1.3, a = TAU * hz / rate, b = a * 6.267, die = Math.exp(-1 / (rate * clamp(2.6 * (110 / hz) ** .5, .35, 4))), soft = Math.exp(-1 / (rate * .12)), rise = rate * .0015, [c1, s1, c2, s2] = [die * Math.cos(a), die * Math.sin(a), soft * Math.cos(b), soft * Math.sin(b)]; let u = 0, v = wide, p = 0, q = b < 2.5 ? wide * bell * force : 0, last = 1 / (1 + offset * offset);
  for (let i = 0; i < len; i++) { const x = (u + p) * (i < rise ? i / rise : 1) - offset, now = 1 / (1 + x * x); data[i] = (now - last) / a; last = now; const m = u * c1 + v * s1; v = v * c1 - u * s1; u = m; const n = p * c2 + q * s2; q = q * c2 - p * s2; p = n; } // two swings that die away
  const f = Math.round(rate * .08); for (let i = 0; i < f; i++) data[len - 1 - i] *= i / f; return { data };
}

// ---------- Frequency modulation: sines that shake the phase of other sines ----------
const SINE = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / 4096 * TAU));
const POOL = [], room = (i, len) => (POOL[i]?.length >= len ? POOL[i] : (POOL[i] = new Float32Array(len))); // fresh memory costs more time here than the arithmetic
/**
 * Six operators as in the DX7. ops: { ratio, size, fall, end, late, cents, by, heard }. size: how loud it is if it is heard, or by how many radians it shakes the phase of others. by: the operators that shake this one. fall: seconds, end: the share that falls slowly, late: how slowly.
 * echo: the last operator shakes itself. Its size is the mean of its last two samples, as in the chip.
 */
export function fm({ hz, rate, seconds = 4, ops, echo = 0, tail = .08 }) {
  const len = Math.round(rate * seconds), data = new Float32Array(len), mod = room(6, len), RAD = 4096 / TAU;
  for (let k = ops.length - 1; k >= 0; k--) { // one operator after the other over the whole note, the shaking ones first
    const { ratio, size, fall, end = .3, late = fall * 4, cents = 0, by = [], heard = 0 } = ops[k], x = room(k, len), step = 4096 * hz * ratio * 2 ** (cents / 1200) / rate, dq = Math.exp(-1 / (rate * fall)), ds = Math.exp(-1 / (rate * late)), self = k === ops.length - 1 ? echo / 2 * RAD : 0; let ph = 0, quick = size * (1 - end), slow = size * end;
    const live = step > 1700 ? 0 : clamp(Math.ceil(rate * Math.max(fall * Math.log(quick * 5000), late * Math.log(slow * 5000))), 0, len); x.fill(0, live, len); // too high for this rate, or too soft to hear
    if (self) for (let i = 0, e1 = 0, e2 = 0; i < live; i++) { const v = SINE[(ph + self * (e1 + e2)) & 4095]; e2 = e1; e1 = v; x[i] = v * (quick + slow); ph += step; if (ph >= 4096) ph -= 4096; quick *= dq; slow *= ds; }
    else { mod.fill(0, 0, live); for (const m of by) { const y = room(m, len); for (let i = 0; i < live; i++) mod[i] += y[i]; } for (let i = 0; i < live; i++) { x[i] = SINE[(ph + mod[i] * RAD) & 4095] * (quick + slow); ph += step; if (ph >= 4096) ph -= 4096; quick *= dq; slow *= ds; } }
    if (heard) for (let i = 0; i < live; i++) data[i] += heard * x[i];
  }
  const rise = Math.round(rate * .001), f = Math.round(rate * tail); for (let i = 0; i < rise; i++) data[i] *= i / rise; for (let i = 0; i < f; i++) data[len - 1 - i] *= i / f; return { data };
}
/** Patches with the wiring of three classic DX7 algorithms. The numbers are our own. hit: 0 to 1, a harder blow shakes more. */
export const PATCHES = {
  piano: (hit, low) => ({ echo: .5, ops: [{ ratio: 1, size: 1, fall: 1.1 * low, by: [1], heard: .36 }, { ratio: 14, size: 1.1 * hit ** 1.5, fall: .09, end: .06 }, { ratio: 1, size: 1, fall: 1.4 * low, by: [3], heard: .36, cents: 1 }, { ratio: 1, size: 1.7 * hit, fall: .9 * low }, { ratio: 1, size: 1, fall: 1.4 * low, by: [5], heard: .28, cents: -1.5 }, { ratio: 1, size: .8 * hit, fall: 1.1 * low }] }), // algorithm 5: three pairs
  bass: (hit, low) => ({ echo: 1.1, ops: [{ ratio: 1, size: 1, fall: .7 * low, end: .35, by: [1, 2, 4], heard: 1 }, { ratio: 1, size: 1.5 * hit, fall: .28, end: .25 }, { ratio: 1, size: 1.3 * hit, fall: .16, end: .2, by: [3] }, { ratio: 5, size: 1.1 * hit, fall: .05, end: .05 }, { ratio: 2, size: .9 * hit, fall: .12, end: .12, by: [5] }, { ratio: 9, size: .9 * hit, fall: .03, end: .02 }] }), // algorithm 16: one operator is heard and all others shake it
  bell: (hit, low) => ({ echo: 0, ops: [{ ratio: 1, size: 1, fall: 1.3 * low, end: .5, by: [1], heard: .5 }, { ratio: 3.5, size: 1.7 * hit, fall: 1.6 * low, end: .3 }, { ratio: 1, size: 1, fall: 1.6 * low, end: .5, by: [3], heard: .4, cents: 2.5 }, { ratio: 3.5, size: 1.2 * hit, fall: .8 * low, end: .3 }, { ratio: 2, size: 1, fall: .25, end: .1, by: [5], heard: .12 }, { ratio: 7.1, size: 1.5 * hit, fall: .1, end: .05 }] }),
  plain: (hit, low) => ({ echo: 0, ops: [{ ratio: 1, size: 1, fall: .55 * low, end: .3, by: [1], heard: .7 }, { ratio: 1, size: 1.6 * hit, fall: .5 * low, end: .35 }, { ratio: 1, size: 1, fall: .3 * low, end: .2, by: [3], heard: .3, cents: 1.5 }, { ratio: 3, size: .9 * hit, fall: .12, end: .1 }] }),
};

// ---------- Drums as short recordings in the memory of a machine ----------
/** The sounds of General MIDI, as the machines name them: [sound, height from 0 to 1]. */
export const GM = { 35: ['kick'], 36: ['kick'], 37: ['rim'], 38: ['snare'], 39: ['clap'], 40: ['snare'], 41: ['tom', 0], 42: ['closed'], 43: ['tom', .2], 44: ['closed'], 45: ['tom', .4], 46: ['open'], 47: ['tom', .6], 48: ['tom', .8], 49: ['crash'], 50: ['tom', 1], 51: ['ride'], 52: ['crash'], 53: ['ride'], 54: ['tambourine'], 55: ['crash'], 56: ['cowbell'], 57: ['crash'], 59: ['ride'], 60: ['conga', 1], 61: ['conga', .8], 62: ['conga', .9], 63: ['conga', .5], 64: ['conga', 0], 65: ['tom', 1], 66: ['tom', .7], 67: ['cowbell'], 68: ['cowbell'], 69: ['shaker'], 70: ['shaker'], 73: ['shaker'], 74: ['shaker'], 75: ['clave'], 76: ['clave'], 77: ['rim'], 80: ['closed'], 81: ['open'], 82: ['shaker'] };
const pad = note => GM[note] || GM[35 + (((note - 35) % 47) + 47) % 47] || ['tom', .5];
/** One stroke, calculated: ways to swing (Hz, share, seconds) and noise. tune: speed, long: how long it lasts. */
export function stroke([name, high = .5], { rate = 40000, tune = 1, long = 1, seed = 7 } = {}) {
  const rnd = dice(seed), len = s => new Float32Array(Math.round(rate * s * Math.min(1.5, long))), add = (x, ways, drop = 0, dt = .02) => { const out = Math.exp(-1 / (rate * dt)); for (const [hz, a, tau] of ways) { const w = TAU * hz * tune / rate, r = Math.exp(-1 / (rate * tau * long)), c = r * Math.cos(w), s = r * Math.sin(w); let p = 0, e = a, d = drop, u = 0, v = a; if (w > 2.8) continue; if (drop) for (let i = 0; i < x.length; i++) { p += w * (1 + d); d *= out; x[i] += e * Math.sin(p); e *= r; } else for (let i = 0; i < x.length; i++) { x[i] += u; const n = u * c + v * s; v = v * c - u * s; u = n; } } return x; }, hiss = (x, a, tau, type, f, q = .7, from = 0) => { const y = new Float32Array(x.length); for (let i = 0; i < y.length; i++) y[i] = rnd(); sieve(y, type, f * tune, q, rate); const r = Math.exp(-1 / (rate * tau * long)); let e = a; for (let i = Math.round(from * rate); i < y.length; i++) { x[i] += y[i] * e; e *= r; } return x; };
  const metal = (x, a, tau, from, to, n = 22) => add(x, Array.from({ length: n }, (_, i) => [from * (to / from) ** ((i + .5 * rnd()) / n), a / Math.sqrt(n) * (.7 + .5 * rnd()), tau * (1.2 - .5 * i / n)]));
  const make = {
    kick: () => hiss(add(len(.55), [[54, 1, .16], [98, .25, .05]], .9, .018), .5, .004, 'band', 3200, .8), snare: () => hiss(hiss(add(len(.4), [[186, .55, .07], [331, .3, .045], [470, .15, .03]], .15), .75, .1, 'high', 1500), .6, .012, 'band', 900), rim: () => hiss(add(len(.12), [[420, .4, .012], [1720, .7, .011], [2480, .3, .007]]), .4, .003, 'high', 2000),
    clap: () => { const x = len(.4); for (const t of [0, .011, .021]) hiss(x, .9, .005, 'band', 1150, 1.3, t); return hiss(x, 1, .06, 'band', 1150, 1.1, .031); }, tom: () => { const f = 82 * 2.5 ** high; return hiss(add(len(.75), [[f, .9, .2], [f * 1.59, .25, .09], [f * 2.14, .15, .06], [f * 2.65, .08, .04]], .22, .05), .35, .008, 'band', 1800); },
    closed: () => hiss(metal(len(.14), .5, .025, 4200, 12500), .5, .028, 'high', 7000), open: () => hiss(metal(len(.8), .5, .2, 4200, 12500), .4, .2, 'high', 7000), crash: () => hiss(metal(len(1.5), .6, .55, 900, 12500, 20), .6, .42, 'high', 4200), ride: () => hiss(metal(add(len(1.5), [[3150, .25, .25], [4710, .2, .2]]), .35, .5, 1400, 11000, 17), .1, .3, 'high', 6000),
    tambourine: () => { const x = hiss(metal(len(.35), .4, .07, 5200, 13000, 14), .4, .03, 'high', 8000); return hiss(x, .4, .05, 'high', 8000, .7, .028); }, cowbell: () => { const x = add(len(.45), [[562, .5, .09], [845, .5, .08], [1690, .2, .05], [2540, .15, .03]]); return hiss(x, .2, .003, 'high', 2500); }, conga: () => { const f = 176 * 2.2 ** high; return hiss(add(len(.5), [[f, .9, .11], [f * 1.6, .2, .05], [f * 2.3, .12, .03]], .05), .4, .005, 'band', 2200); },
    shaker: () => { const x = len(.16); for (let i = 0; i < x.length; i++) x[i] = rnd() * Math.min(1, i / (rate * .02)) * Math.exp(-i / (rate * .03)); return sieve(x, 'high', 6000 * tune, .8, rate); }, clave: () => add(len(.18), [[2480, .9, .022], [5100, .1, .008]]),
  };
  const x = make[name](); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); const f = Math.round(x.length * .15); for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, (x.length - 1 - i) / f) * .95 / top; return x;
}
/** Numbers with few bits. law: the steps are fine for soft sounds and coarse for loud ones. */
export function coarse(x, bits, law = 0) { const n = 2 ** (bits - 1) - 1; return Float32Array.from(x, v => { const a = Math.abs(v), s = Math.sign(v); return law ? s * ((1 + law) ** (Math.round(Math.log(1 + law * a) / Math.log(1 + law) * n) / n) - 1) / law : Math.round(v * n) / n; }); }
/** The same for a sound that an amplifier lets fall behind the converter: the steps get smaller with it, and the sound does not end where it is softer than one step. dies: samples until it is at 37 percent. */
export const falling = (x, dies, bits, law) => { const e = i => Math.exp(-i / dies); return coarse(x.map((v, i) => v / e(i)), bits, law).map((v, i) => v * e(i)); };
/** Holds each number for a while, as a converter without a filter does. */
const held = (x, times) => { const y = new Float32Array(x.length * times); for (let i = 0; i < y.length; i++) y[i] = x[(i / times) | 0]; return y; };

// ---------- Voice, records and chips ----------
/** The first three resonances of the mouth in Hz: usual averages for the vowels of men. */
const VOWELS = { ee: [270, 2290, 3010], eh: [530, 1840, 2480], ah: [730, 1090, 2440], aw: [570, 840, 2410], oo: [300, 870, 2240] };
/** Two seconds of a calculated voice that says "see, oh, ah, oo", for the vocoder. Its end fits its start. */
export function speech(rate, hz = 110) {
  const len = 2 * rate, x = new Float32Array(len), rnd = dice(3), said = [[0, 'ee', 0], [.12, 'ee', 1], [.42, 'ee', .9], [.52, 'aw', 1], [.9, 'aw', .8], [1, 'ah', 1], [1.4, 'ah', .8], [1.5, 'oo', 1], [1.82, 'oo', .7], [1.95, 'ee', 0], [2.01, 'ee', 0]], amps = [1, .6, .35], z = [[0, 0], [0, 0], [0, 0]], co = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let loud = 0, dc = 0, hp = 0, top = 0;
  for (let i = 0; i < len; i++) {
    const t = i / rate; if (i % 64 === 0) { let k = 0; while (t >= said[k + 1][0]) k++; const [a, b] = [said[k], said[k + 1]], f = (t - a[0]) / (b[0] - a[0]); loud = a[2] + (b[2] - a[2]) * f; for (let j = 0; j < 3; j++) { const F = VOWELS[a[1]][j] * (1 - f) + VOWELS[b[1]][j] * f, r = Math.exp(-Math.PI * (60 + F * .035) / rate); co[j][0] = 2 * r * Math.cos(TAU * F / rate); co[j][1] = -r * r; co[j][2] = 1 - r; } }
    const p = (t * hz) % 1, glot = p < .4 ? Math.sin(p / .4 * Math.PI) ** 2 : 0, e = (glot - dc) * loud; dc = glot; for (let j = 0; j < 3; j++) { const y = e * co[j][2] * 40 + co[j][0] * z[j][0] + co[j][1] * z[j][1]; z[j][1] = z[j][0]; z[j][0] = y; x[i] += y * amps[j]; }
    const n = rnd(), s = t < .13 ? Math.sin(t / .13 * Math.PI) : 0; x[i] += (n - hp) * .7 * s; hp = n; top = Math.max(top, Math.abs(x[i]));
  } for (let i = 0; i < len; i++) x[i] /= top; return x;
}
/** The speed of a hand on a record, seconds by seconds: 1 is the speed of the motor, below 0 it runs backwards. */
const HANDS = { push: t => (t < .16 ? 3.2 * Math.sin(t / .16 * Math.PI) ** 1.3 : 0), pull: t => (t < .2 ? -2.6 * Math.sin(t / .2 * Math.PI) ** 1.3 : 0), baby: t => (t < .6 ? 2.7 * Math.sin(t / .3 * TAU) : 0), transform: t => (t < .64 ? 1.7 * Math.sin(t / 1.28 * TAU) * ((t / .08) % 1 < .55 ? 1 : 0) : 0), stop: t => (t < .9 ? 1 - t / .9 : 0) };
/** What the record holds: hiss as in the word "fresh", and a tone below it. */
function groove(tune, n = 1 << 15) { const x = new Float32Array(n), rnd = dice(11); for (let i = 0; i < n; i++) x[i] = rnd(); sieve(sieve(x, 'band', 1500, .7, 44100), 'low', 6500, .7, 44100); for (let k = 1; k < 9; k++) { const turns = Math.round(tune * k * n / 44100); for (let i = 0; i < n; i++) x[i] += .16 / k * SINE[(turns * i * 4096 / n + k * k * 652) & 4095]; } return x; }
/** A needle in a groove that a hand moves. It hears speed, so a slow groove is soft, dull and low at once. tune: the pitch of what the record holds. */
export function scratch({ rate, move = 'baby', seconds = 1, tune = 220 }) {
  const g = groove(tune), n = g.length, hand = HANDS[move], x = new Float32Array(Math.round(rate * seconds)); let at = 9000, v = 0, to = 0;
  for (let i = 0; i < x.length; i++) { if (i % 32 === 0) to = hand(i / rate); v += (to - v) * .004; at = (at + v * 44100 / rate + n) % n; const j = at | 0, f = at - j; x[i] = (g[j] * (1 - f) + g[(j + 1) % n] * f) * Math.min(1.6, Math.abs(v)); } return x;
}
/** What a record says between the pieces: the rumble of the motor, dust, and the needle that lands. */
export function dust(rate, seconds = 2, drop = true) {
  const x = new Float32Array(Math.round(rate * seconds)), rnd = dice(23); for (let i = 0; i < x.length; i++) x[i] = rnd(); sieve(sieve(x, 'low', 45, 1.2, rate), 'low', 90, .7, rate); for (let i = 0; i < x.length; i++) x[i] = x[i] * 2.2 + .012 * rnd();
  for (let i = 0; i < 26 * seconds; i++) { const at = Math.floor((rnd() + 1) / 2 * (x.length - 200)), a = .12 * Math.abs(rnd()) ** 2 + .02; for (let k = 0; k < 60; k++) x[at + k] += a * Math.exp(-k / 9) * Math.sin(k * 1.1); }
  if (drop) for (let i = 0; i < rate * .25; i++) { const t = i / rate; x[i] += .55 * Math.exp(-t / .035) * Math.sin(TAU * 70 * t) + .3 * Math.exp(-t / .006) * rnd(); } return x;
}
/** How the sound chip Paula of the Amiga plays a note from a loop of so many steps: its clock runs at 3.546895 MHz and can only be divided by whole numbers, so most notes are a little off. */
export function paula(hz) { let steps = 128; while (steps > 8 && 3546895 / (steps * hz) < 200) steps /= 2; const period = clamp(Math.round(3546895 / (steps * hz)), 113, 1712); return { steps, period, rate: 3546895 / period, hz: 3546895 / period / steps }; }
/** What Auto-Tune makes of a voice: the singer comes from below, turns and trembles, and each moment jumps to the nearest semitone. Returns [[seconds, semitones], ...]. */
export function tuned(sung = t => -2.6 * Math.exp(-t / .07) + (t > .34 && t < .52 ? 2.1 * Math.sin((t - .34) / .18 * Math.PI) : 0) + .3 * Math.min(1, t) * Math.sin(TAU * 5.5 * t), seconds = 2) { const out = []; for (let t = 0; t < seconds; t += .005) { const s = Math.round(sung(t)) + 0; if (!out.length || out.at(-1)[1] !== s) out.push([t, s]); } return out; }

// ---------- The bench: one note made of browser nodes ----------
const KEPT = new WeakMap(), STATE = new WeakMap();
/** Something that one audio context calculates only once. The oldest ones go. */
function keep(c, key, make) { let m = KEPT.get(c); if (!m) KEPT.set(c, (m = new Map())); let v = m.get(key); if (v) m.delete(key); else v = make(); m.set(key, v); if (m.size > 40) m.delete(m.keys().next().value); return v; }
const state = c => { let s = STATE.get(c); if (!s) STATE.set(c, (s = {})); return s; };
const tape = (c, data, rate = c.sampleRate) => { const b = c.createBuffer(1, data.length, rate); b.copyToChannel(data, 0); return b; };
const curve = f => Float32Array.from({ length: 2049 }, (_, i) => f(i / 1024 - 1));
/** A wave from the strength of its partials. turn: 0 to 1, where in its turn it begins. */
const wave = (c, partials, turn = 0) => c.createPeriodicWave(Float32Array.from([0, ...partials.map((p, i) => p * Math.sin(TAU * turn * (i + 1)))]), Float32Array.from([0, ...partials.map((p, i) => p * Math.cos(TAU * turn * (i + 1)))]), { disableNormalization: true });
/** A sine that begins at one of eight places of its turn. */
const phased = (c, turn) => { const k = Math.round(turn * 8) & 7; return keep(c, `sine${k}`, () => wave(c, [1], k / 8)); };
/** How loud a note must be. level: one number, or [[note, number], ...] and even steps between them. */
const strength = (level, note) => { if (!Array.isArray(level)) return level; const i = level.findIndex(l => l[0] > note); if (i === 0) return level[0][1]; if (i < 0) return level.at(-1)[1]; const [a, b] = [level[i - 1], level[i]]; return a[1] * (b[1] / a[1]) ** ((note - a[0]) / (b[0] - a[0])); };

class Bench {
  constructor(c, out, { at, note, hz, force = .8, level = .2 }) {
    at = Math.max(at, c.currentTime + .008); // the parts need a moment. A start in the past would lose the blow of a drum
    Object.assign(this, { c, at, hz, note, force, to: out, open: 0, sources: [], ends: [], quiet: false, late: 0 }); this.out = c.createGain(); this.out.gain.value = strength(level, note) * force ** 1.4; this.last = new Gate(c, out); /* for what still rings after the note */ this.out.connect(this.last.in); this.door = new Gate(c, this.out); this.gate = this.door.in;
    this.pitch = c.createGain(); // all that moves the pitch comes here, in cents, as on the one wire for the pitch in a synthesizer
  }
  gain(v = 1) { const g = this.c.createGain(); g.gain.value = v; return g; }
  filter(type, hz, q = .7, gain = 0) { const f = this.c.createBiquadFilter(); f.type = type; f.frequency.value = Math.min(hz, this.c.sampleRate * .46); f.Q.value = type === 'lowpass' || type === 'highpass' ? 20 * Math.log10(q) : q; f.gain.value = gain; return f; }
  /** A part that bends the wave. most: the loudest input that its curve knows; what is louder is cut off. In Chromium the finer steps (over) hold the sound back by so many samples. An envelope that did not wait for it was open already when the sound came, and the note began with a click. */
  shape(f, most = 1, over = '4x') { const s = this.c.createWaveShaper(), g = this.gain(1 / most); this.late = Math.max(this.late, { '2x': 128, '4x': 192 }[over] / this.c.sampleRate || 0); s.curve = typeof f === 'function' ? curve(x => f(x * most)) : f; s.oversample = over; g.connect(s); return { in: g, out: s }; }
  delay(s, most = 1) { const d = this.c.createDelay(most); d.delayTime.value = s; return d; }
  /** A place between the left (-1) and the right (1). */
  side(at) { const p = this.c.createStereoPanner(); p.pan.value = at; return p; }
  /** Joins parts in a row and returns the last one. */
  chain(...parts) { parts.reduce((a, b) => { (a.out || a).connect(b.in || b); return b; }); return parts.at(-1); }
  /** Starts a source. It runs until the end of the note, or until a time that is known now. */
  run(s, from = this.at, to = Infinity) { this.open++; s.start(from); if (to < Infinity) s.stop(to); s.onended = () => { if (!--this.open) this.out.disconnect(); }; this.sources.push([s, to]); return s; }
  osc(type, hz = this.hz, cents = 0, { free = false, from, to } = {}) { const o = this.c.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = hz; o.detune.value = cents; if (!free) this.pitch.connect(o.detune); return this.run(o, from, to); }
  steady(v = 1, from, to) { const s = this.c.createConstantSource(); s.offset.value = v; return this.run(s, from, to); }
  noise(from, to) { const s = this.c.createBufferSource(); s.buffer = keep(this.c, 'noise', () => { const r = dice(5); return tape(this.c, Float32Array.from({ length: this.c.sampleRate * 2 }, r)); }); s.loop = true; return this.run(s, from, to); }
  /** Plays calculated samples: once, or round a loop [from, to] in seconds. */
  play(buffer, { speed = 1, loop = null, from = this.at } = {}) { const s = this.c.createBufferSource(); s.buffer = buffer; s.playbackRate.value = speed; if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = loop; } return this.run(s, from); }
  /** Opens in so many seconds, for a sound that begins with a bow, a breath or a slow hand. */
  rise(seconds, at = this.at) { const { node, s } = opening(this.c, at, seconds); this.sources.push([s, Infinity]); return node; }
  /** An envelope as a control voltage from 0 to size: attack and decay in seconds, the level while the key is down, and the release. An attack of 0 is open with its first sample, also when a busy page starts it late. late: seconds until it begins. */
  contour({ a = .005, d = .3, s = .5, r = .1 }, size = 1, late = 0) { const v = this.steady(size), door = new Gate(this.c), at = this.at + late; v.offset.setTargetAtTime(s * size, at + a, d / 3); this.ends.push(when => door.close(when, r * 1.9)); this.chain(v, ...(a ? [this.rise(a, at)] : []), door.in); return door.out; }
  /** An amplifier that an envelope opens. Make it after the shapers that the sound comes through. */
  vca(env) { const g = this.gain(0); this.contour(env, 1, this.late).connect(g.gain); return g; }
  /** An envelope for a filter behind a shaper. A slow one begins with the sound. A fast one is open before the sound comes, because Firefox moves a filter only every 3 ms, and such a step is a click. */
  sweep(env, size) { return env.a < .005 ? this.contour({ ...env, a: 0 }, size) : this.contour(env, size, this.late); }
  /** The low-pass filter of a synthesizer. It listens to the envelopes that are joined with open(). hz: where it stands at rest. */
  ladder(kind, hz, peak) { const two = ladder(kind, peak).map(({ w, q }) => { const f = this.filter('lowpass', 1000, q); f.frequency.value = Math.min(hz * w, 12000); return f; }); two[0].connect(two[1]); const self = { in: two[0], out: two[1], open: n => { two.forEach(f => n.connect(f.detune)); return self; } }; return self; }
  /** A slow wave that moves something: its depth grows after a moment. */
  sway(hz, depth, to, { after = 0, grow = .3, type = 'sine' } = {}) { const g = this.gain(0); g.gain.setValueAtTime(0, this.at + after); g.gain.linearRampToValueAtTime(depth, this.at + after + grow); this.osc(type, hz, 0, { free: true }).connect(g); for (const p of [to].flat()) g.connect(p); return g; }
  /** Moves the pitch from another one to this one. */
  glide(from, tau) { if (!from) return; const s = this.steady(0); s.offset.setValueAtTime(1200 * Math.log2(from / this.hz), this.at); s.offset.setTargetAtTime(0, this.at, tau); s.connect(this.pitch); }
  /** A pulse of any width from one sawtooth: the wave minus itself a little later. The slow wave moves the width. */
  pulse(hz, cents, width = .5, depth = 0, speed = .5) { const o = this.osc('sawtooth', hz, cents), d = this.delay(width / hz, .1), g = this.gain(1); if (depth) this.sway(speed, depth / hz, d.delayTime, { grow: .01 }); o.connect(g); this.chain(o, d, this.gain(-1), g); return g; }
  /** An instrument with one voice. A new note ends the last one, and gets to know from which pitch it comes, whether that key was still down, and for how many seconds keys have been down without a gap. */
  single(name, reach = 1) {
    const all = state(this.c), old = all[name], now = { hz: this.hz, at: this.at, since: this.at, until: Infinity, hush: t => this.hush(t) }; if (!old || old.at <= this.at) all[name] = now; this.ends.push(when => { now.until = when; });
    if (!old || old.at > this.at || this.at - old.until > reach) return { from: null, tied: false, held: 0 }; const tied = old.until > this.at; if (tied) { old.hush(this.at); now.since = old.since; } return { from: old.hz, tied, held: this.at - now.since };
  }
  hush(t) { if (this.quiet) return; this.quiet = true; this.shut(t, .04, this.tail); }
  /** Closes the note, and after it what still rings: springs, rooms, echoes. */
  shut(t, release, tail = 0) { this.door.close(t, release); for (const [s, to] of this.sources) s.stop(Math.min(to, this.door.over)); if (tail) { this.last.close(t + release, tail * 1.25); this.steady(0, this.at, this.last.over).connect(this.out); } return release + tail; }
  /** What a recipe returns. release: how fast the note goes when the key comes up. tail: how long springs, rooms and echoes go on. */
  end(release = .05, tail = 0) {
    this.tail = tail; return when => {
      if (this.quiet) return 0; for (const f of this.ends) f(when); return this.shut(when, release * 1.25, tail);
    };
  }
  /** The end of a stroke that nobody can stop: it lasts so many seconds. */
  hit(seconds) { const stop = this.at + seconds; this.door.close(stop - seconds * .2, seconds * .2); this.steady(0, this.at, stop).connect(this.out); return when => Math.max(0, stop - when); }
  /** A short pulse. It is a recording, because that sounds in full also when it starts late. */
  tick(v, seconds, from = this.at) { const n = Math.max(1, Math.round(seconds * this.c.sampleRate)), g = this.gain(v); this.play(keep(this.c, `tick${n}`, () => tape(this.c, new Float32Array(n).fill(1))), { from }).connect(g); return g; }
  /** A constant value too small to hear, for a filter that rings on after its input. A browser may stop a filter whose input is silent: the bass drum of the TR-808 was then cut off or was not heard at all. */
  awake(from, to) { return this.steady(1e-5, from, to); }
  /** A bridged-T circuit, the heart of an analog drum: a short pulse makes it ring, and it dies away. dies: seconds until it is at 37 percent. */
  ring(hz, dies, loud = 1, from = this.at) { const w = Math.min(.001, .16 / hz), f = this.filter('bandpass', hz, Math.PI * hz * dies); this.tick(loud * dies / (2 * w), w, from).connect(f); this.awake(from, from + dies * 7).connect(f); return f; }
  /** Noise that dies away. */
  hiss(loud, dies, from = this.at, more = {}) { const g = this.gain(0); g.gain.setValueAtTime(loud, from); g.gain.setTargetAtTime(0, from + (more.stay || 0), dies); this.noise(from, from + (more.stay || 0) + dies * 8).connect(g); return g; }
  /** Sends the note also into a tank of steel springs or a room. All notes share it, because a new one needs much time to start. The room hears the note as it comes out: a note that fades away also fades there. */
  space(kind, wet) {
    const all = state(this.c), id = `space ${kind}`, { from, to } = homes.get(this.to) ?? { from: this.last.out, to: this.to };
    if (all[id]?.to !== to) { const v = this.c.createConvolver(); v.buffer = keep(this.c, kind, () => tape(this.c, SPACES[kind](this.c.sampleRate))); v.connect(to); all[id] = { to, v }; } this.chain(from, this.gain(wet), all[id].v);
  }
}
const SPACES = {
  /** Two springs. High tones need longer for the way than low ones, so each echo becomes a chirp. */
  springs(rate) { const x = new Float32Array(rate * 1.2 | 0); for (const [T, a] of [[.033, 1], [.0411, .8]]) for (let n = 1; n < 34; n++) { const from = T * (2 * n - 1) * rate | 0, long = Math.min(.004 * n + .003, .05) * rate | 0; let p = 0; for (let i = 0; i < long && from + i < x.length; i++) { p += TAU * (180 + 3600 * (i / long) ** 1.5) / rate; x[from + i] += a * .8 ** n * Math.sin(p) * Math.sin(i / long * Math.PI) / Math.sqrt(long / rate * 300); } } return x; },
  room(rate) { const r = dice(17), x = Float32Array.from({ length: rate * .9 | 0 }, (_, i) => r() * Math.exp(-i / rate / .17) * Math.min(1, i / rate / .004)); return sieve(x, 'low', 4500, .6, rate); },
};
const tanh = Math.tanh;
/** A tube that is driven hard: round on one side and flatter on the other. */
const tube = (drive, bias = .15) => { const z = tanh(bias); return x => tanh(drive * x + bias) - z; };
/** Three resonances of the mouth in a row of vowels: [[seconds, vowel], ...]. */
function mouth(b, from, said, size = 1) { const out = b.gain(1); VOWELS.ah.forEach((_, j) => { const f = b.filter('bandpass', 1000, [5, 9, 11][j]); said.forEach(([t, v], i) => (i ? f.frequency.setTargetAtTime(VOWELS[v][j] * size, b.at + t, .08) : f.frequency.setValueAtTime(VOWELS[v][j] * size, b.at))); b.chain(from, f, b.gain([1, .8, .4][j]), out); }); return out; }

// ---------- Strings with pickups ----------
/** An electric guitar or a steel guitar as a string and a pickup. scale, pickups and pluck are meters. open: the notes of the empty strings. */
function strung(c, { hz, note, open = [40, 45, 50, 55, 59, 64], scale = .648, pickups = [.162], pluck = .12, ring = 7, dull = 1, stiff = .1, seconds = 5 }) {
  const { length } = fretted(Math.round(note), open, scale), high = Math.max(1, hz / 220) ** .6, at = m => clamp(m / length, .02, .5);
  return keep(c, ['string', hz.toFixed(2), scale, pickups, pluck, ring, dull, seconds].join(), () => tape(c, string({ hz, rate: 32000, seconds: Math.min(seconds, 1 + ring / high), pluck: at(pluck), pickups: pickups.map(at), width: .025 / length, pick: .005 / length, ring: ring / high, dull: dull / high ** .5, stiff }).data, 32000));
}
/** What comes out of its socket. The coil and the cable make a small hill, and nothing passes above it. slide: { from, tau, wait }, the speed of the string before it gets to its note. */
function pickup(b, o, slide = null) {
  const s = b.play(strung(b.c, o)); if (slide) { s.playbackRate.setValueAtTime(slide.from, b.at); s.playbackRate.setTargetAtTime(1, b.at + slide.wait, slide.tau); }
  const end = b.chain(s, b.filter('lowpass', 900 + 9000 * b.force ** 2, .6), b.filter('lowpass', 4200, 1.6)); b.string = s; return end;
}
/** A speaker of 12 inches: nothing below 75 Hz, a hill near 2.5 kHz, and nothing above 5 kHz. */
const speaker = (b, from, top = 4800) => b.chain(from, b.filter('highpass', 75, .8), b.filter('peaking', 2400, 1, 5), b.filter('lowpass', top, .9), b.filter('lowpass', top * 1.15, .6));
/** Tubes, the tone knobs of a Bassman, more tubes, and the speaker. */
function amplifier(b, from, { gain = 6, treble = .7, middle = .5, bass = .3 }) {
  const { c } = b, knobs = c.createConvolver(); knobs.normalize = false; // the answer of the knobs to one click. A filter node of the third order would need a third of a second to start
  knobs.buffer = keep(c, `knobs${[treble, middle, bass]}`, () => { const { b: B, a: A } = toneStack({ treble, middle, bass }, c.sampleRate), x = new Float32Array(4096), y = [0, 0, 0]; for (let i = 0; i < x.length; i++) { const v = (B[i] || 0) - A[1] * y[0] - A[2] * y[1] - A[3] * y[2]; x[i] = v; y.pop(); y.unshift(v); } return tape(c, x); });
  return speaker(b, b.chain(from, b.filter('highpass', 90, .7), b.gain(gain * (.5 + .6 * b.force)), b.shape(tube(1, .2), 10), knobs, b.gain(3.2), b.shape(tube(1, .05), 5)));
}

// ---------- One synthesizer in many forms ----------
/** Oscillators, a mixer that is driven a little, the ladder, and an amplifier: the plan of most synthesizers after 1964. waves: [[wave, cents, share, pitch], ...]. */
function subtract(b, { waves, drive = 1, kind = 'moog', cut = 600, follow = .4, peak = .3, sweep = 3000, filter = {}, loud = {} }) {
  const mix = b.gain(drive); for (const [type, cents, share = 1, times = 1] of waves) b.chain(typeof type === 'string' ? b.osc(type, b.hz * times, cents) : type.width ? b.pulse(b.hz * times, cents, type.width, type.depth, type.speed) : b.osc(type, b.hz * times, cents), b.gain(share), mix);
  const f = b.ladder(kind, cut * (b.hz / 261.6) ** follow, peak), tone = b.chain(mix, b.shape(tanh, 4, '2x'), f); f.open(b.sweep(filter, sweep * (.4 + .75 * b.force))); return { mix, filter: f, vca: b.chain(tone, b.vca(loud)) };
}
/** A pulse wave as partials. */
const pulse = (c, width, turn = 0) => keep(c, `pulse${width}`, () => wave(c, Array.from({ length: 80 }, (_, i) => 1.4 * Math.sin((i + 1) * Math.PI * width) / (i + 1)), turn));

/** The rotating speaker. It is one box for all notes: while somebody plays, its rotors run up from slow to fast, the light horn soon and the heavy drum late. */
function cabinet(c, out, at, { horn = [50, 400], drum = [40, 340], radius = .18, split = 800 }) {
  const all = state(c), old = all.cabinet; if (old && old.out === out && at < old.until + 4) return old; const g = v => { const n = c.createGain(); n.gain.value = v; return n; }, box = { out, in: g(1), until: Infinity, turns: [] }; all.cabinet = box;
  const rotor = ([slow, fast], tau) => [.25, .125].map(turn => { const o = c.createOscillator(); o.setPeriodicWave(phased(c, turn)); o.frequency.setValueAtTime(slow / 60, at); o.frequency.setTargetAtTime(fast / 60, at + .35, tau); o.start(at); box.turns.push(o); return o; });
  const pass = (type, from) => [.541, 1.307].reduce((n, q) => { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = split; f.Q.value = 20 * Math.log10(q); n.connect(f); return f; }, from), amp = c.createWaveShaper(), ears = c.createChannelMerger(2), final = g(.8); amp.curve = curve(tube(1.6, .12)); amp.oversample = '4x'; box.in.connect(amp); const high = pass('highpass', amp), low = pass('lowpass', amp);
  for (const [from, turn, depth, sway, share] of [[high, rotor(horn, .35), radius / 343, .42, 1.25], [low, rotor(drum, 1.6), .03 / 343, .2, 1]]) turn.forEach((o, ear) => { const d = c.createDelay(.02), a = g(share * (1 - sway)), far = g(depth), near = g(-sway * share); d.delayTime.value = .0015; from.connect(d); d.connect(a); o.connect(far); far.connect(d.delayTime); o.connect(near); near.connect(a.gain); a.connect(ears, 0, ear); }); // near: earlier and louder. Two ears stand an eighth of a turn apart: with a quarter a slow horn is nearly all in one of them
  ears.connect(final); final.connect(out); box.turns[0].onended = () => final.disconnect(); return box;
}
/** The nine contacts of one Hammond key. They close one after the other within a few thousandths of a second: this is the key click. bars: the drawbars from 0 to 8, about 3 dB for each step. */
function tonewheels(b, { bars = [8, 8, 8, 0, 0, 0, 0, 0, 0] }) {
  const mix = b.gain(.12), late = [0, 1.7, .6, 3.1, 2.2, 4, 1.1, 2.9, 4.6].map(t => t * (1.5 - b.force) / 1000);
  const sound = (w, loud, from) => { const hz = wheel(w), g = b.gain(loud), door = new Gate(b.c, mix, { at: from, rise: .0004 }); b.osc(phased(b.c, (hz * b.at) % 1), hz, 0, { free: true }).connect(g); g.connect(door.in); b.sources.push([door.first, Infinity]); return door; };
  contacts(b.note).forEach((w, i) => { if (!bars[i]) return; const door = sound(w, db(-3 * (8 - bars[i])), b.at + late[i]); b.ends.push(when => door.close(when + late[i], .003)); });
  return mix;
}
/** An FM sound that dies away. */
const patch = (b, name, seconds = 3.6) => { const hit = clamp(Math.round(b.force * 5) / 5, .2, 1), low = clamp((261.6 / b.hz) ** .45, .3, 1.8); return b.play(keep(b.c, `${name}${b.hz.toFixed(2)},${hit}`, () => tape(b.c, fm({ hz: b.hz, rate: 32000, seconds: clamp(seconds * low, .8, seconds), ...PATCHES[name](hit, low) }).data, 32000))); };

// ---------- Drums from circuits ----------
const SQUARES = [263, 400, 421, 474, 587, 845];
/** Six square waves that do not fit together: the metal of the TR-808. */
const metal = (b, seconds) => { const g = b.gain(.3); for (const hz of SQUARES) b.osc('square', hz, 0, { to: b.at + seconds }).connect(g); return g; };
/** Lets a sound fall. stay: seconds at full strength. */
const fall = (b, from, loud, dies, stay = 0) => { const g = b.gain(0); g.gain.setValueAtTime(loud, b.at); g.gain.setTargetAtTime(0, b.at + stay, dies); from.connect(g); return g; };
/** A tone whose pitch falls: high at the blow, then deep. */
const drop = (b, type, hz, up, tau, dies, loud = 1) => { const o = b.osc(type, hz, 0, { to: b.at + dies * 8 }); o.frequency.setValueAtTime(hz * up, b.at); o.frequency.setTargetAtTime(hz, b.at, tau); return fall(b, o, loud, dies); };
const claps = (b, hz, loud, times, dies) => { const f = b.filter('bandpass', hz, 1.6); for (const t of times) b.hiss(loud, .004, b.at + t).connect(f); b.hiss(loud * .8, dies, b.at + times.at(-1) + .01).connect(f); return f; };
/** Each machine: its sounds, each with its length in seconds and its circuit. A machine with bits plays calculated recordings. */
const KITS = {
  808: {
    kick: [1.7, b => { const f = b.ring(48, .33, 1), o = b.gain(1); f.frequency.setValueAtTime(130, b.at); f.frequency.setTargetAtTime(48, b.at + .004, .0035); f.connect(o); b.chain(b.tick(.5, .0012), b.filter('lowpass', 1800, .7), o); return b.chain(o, b.shape(x => tanh(1.3 * x), 2)); }],
    snare: [.45, b => { const o = b.gain(1); b.ring(238, .045, .7).connect(o); b.ring(476, .03, .45).connect(o); b.chain(b.hiss(.55, .05), b.filter('highpass', 1800, .7), o); return o; }],
    rim: [.12, b => { const o = b.gain(1); b.ring(480, .006, .6).connect(o); b.ring(1750, .008, 1).connect(o); return b.chain(o, b.gain(2.5), b.shape(tube(1, .3), 4), b.filter('highpass', 480, .7)); }],
    clap: [.6, b => claps(b, 1000, 1, [0, .01, .02], .08)],
    closed: [.22, b => b.chain(fall(b, metal(b, .3), 1, .022), b.filter('bandpass', 10000, 1), b.filter('highpass', 7500, .8))], open: [.8, b => b.chain(fall(b, metal(b, 1), 1, .16), b.filter('bandpass', 10000, 1), b.filter('highpass', 7500, .8))],
    crash: [2.2, b => { const m = metal(b, 2.4), o = b.gain(1); for (const [hz, dies, a] of [[5000, .5, .5], [10000, .22, .5], [8000, .07, .6]]) b.chain(fall(b, m, a, dies), b.filter('bandpass', hz, 1), b.filter('highpass', hz * .8, .7), o); return o; }],
    tom: [.9, (b, high) => { const hz = 88 * 2.3 ** high, o = b.gain(1), f = b.ring(hz, .15 - .04 * high, 1); f.frequency.setValueAtTime(hz * 1.25, b.at); f.frequency.setTargetAtTime(hz, b.at, .03); f.connect(o); b.chain(b.hiss(.12, .08), b.filter('lowpass', 900, .7), o); return o; }],
    conga: [.5, (b, high) => b.ring(190 * 2.2 ** high, .07 - .025 * high, 1)], cowbell: [.8, b => { const o = b.gain(1), p = b.gain(.5); for (const hz of [540, 800]) b.osc('square', hz, 0, { to: b.at + 1 }).connect(p); fall(b, p, .75, .012).connect(o); fall(b, p, .35, .11).connect(o); return b.chain(o, b.filter('bandpass', 2640, 1)); }],
    shaker: [.16, b => b.chain(b.hiss(1, .012, b.at, { stay: .012 }), b.filter('highpass', 5000, .8))], clave: [.16, b => b.ring(2500, .014, 1)],
  },
  909: {
    kick: [.9, b => { const o = b.gain(1); drop(b, 'sine', 48, 5.2, .021, .16).connect(o); b.chain(b.hiss(.35, .004), b.filter('lowpass', 3500, .7), o); b.chain(b.tick(.35, .001), b.filter('lowpass', 5000, .7), o); return b.chain(o, b.shape(x => tanh(1.6 * x), 2)); }],
    snare: [.5, b => { const o = b.gain(1); drop(b, 'triangle', 184, 1.9, .012, .05, .7).connect(o); drop(b, 'triangle', 332, 1.5, .01, .035, .5).connect(o); b.chain(b.hiss(.45, .065), b.filter('highpass', 900, .7), b.filter('lowpass', 8500, .7), o); return o; }],
    rim: [.12, b => { const o = b.gain(1); for (const [hz, a] of [[221, .5], [500, .7], [1010, 1]]) b.ring(hz, .009, a).connect(o); return b.chain(o, b.gain(3), b.shape(tanh, 4), b.filter('highpass', 300, .7)); }],
    clap: [.6, b => claps(b, 1050, 1, [0, .011, .022, .033], .1)],
    tom: [.9, (b, high) => { const hz = 84 * 2.35 ** high, o = b.gain(1); for (const [t, a] of [[1, .8], [1.5, .25], [1.93, .12]]) drop(b, 'triangle', hz * t, 1.7, .028, .15, a).connect(o); b.chain(b.hiss(.12, .03), b.filter('lowpass', 2500, .7), o); return o; }],
    bits: 6, rate: 32000, taped: ['closed', 'open', 'crash', 'ride'], falls: { closed: .03, open: .24, crash: .66, ride: .6 }, // its hats and cymbals were recordings of 6 bits, always at full strength. An amplifier behind them made the fall: its seconds until 37 percent
  },
  simmons: {
    kick: [.8, b => { const o = b.gain(1); drop(b, 'triangle', 52, 3, .035, .13).connect(o); b.chain(b.hiss(.5, .006), b.filter('lowpass', 2500, .8), o); return o; }],
    snare: [.7, b => { const o = b.gain(1); drop(b, 'triangle', 165, 2, .03, .08, .6).connect(o); b.chain(b.hiss(.7, .085), b.filter('lowpass', 5200, 1.5), b.filter('highpass', 500, .7), o); return o; }],
    tom: [1.3, (b, high) => { const hz = 74 * 2.6 ** high, o = b.gain(1); drop(b, 'triangle', hz, 2.6, .11, .24, .9).connect(o); b.chain(b.hiss(.3, .07), b.filter('lowpass', 1800, 1.2), o); b.chain(b.hiss(.5, .003), b.filter('bandpass', 2600, 1), o); return o; }], // the famous fall
    closed: [.2, b => b.chain(b.hiss(1, .025), b.filter('bandpass', 8200, 1.2), b.filter('highpass', 6000, .8))], open: [.9, b => b.chain(b.hiss(1, .17), b.filter('bandpass', 8200, 1.2), b.filter('highpass', 6000, .8))], crash: [1.8, b => b.chain(b.hiss(1, .42), b.filter('bandpass', 6500, .7), b.filter('highpass', 3000, .8))],
  },
  linndrum: { bits: 8, law: 255, rate: 28000 }, 'sp-1200': { bits: 12, rate: 26040, tune: .8, long: 1.25, seed: 19 }, 'mpc60': { bits: 12, law: 15, rate: 40000, tune: .93, long: 1.15, seed: 31 },
};
/** What a machine plays when it has no such sound. */
const OTHER = { ride: 'crash', tambourine: 'closed', shaker: 'closed', cowbell: 'rim', clave: 'rim', conga: 'tom', clap: 'snare', rim: 'snare' };

export const electric = {
  /** Rotors with teeth: each partial is a dynamo of its own. There was no amplifier, only a telephone receiver with a paper horn. */
  telharmonium(c, out, o) { const b = new Bench(c, out, o), mix = b.rise(.024), { stops = [1, .5, .35, .22, .12, .1, .05] } = o; [0, 12, 19, 24, 28, 31, 36].forEach((s, i) => { const hz = o.hz * 2 ** (s / 12); if (i && hz > 4000) return; b.chain(b.osc('sine', hz), b.gain(stops[i]), mix); }); b.chain(mix, b.filter('highpass', 190, .7), b.filter('peaking', 1100, 1.2, 7), b.filter('lowpass', 3900, 1), b.gate); return b.end(.06); },
  /** Two radio circuits: the ear hears the difference. The hand glides from the last note and shakes a little. */
  theremin(c, out, o) { const b = new Bench(c, out, o), { partials = [1, .4, .2, .08, .03], reach = 2, vibrato = [5.6, 22] } = o, { from, tied } = b.single('theremin', reach), hand = b.rise(tied ? .018 : .18); b.glide(from, tied ? .055 : .04); b.sway(vibrato[0], vibrato[1], b.pitch, { after: .35, grow: .6 }); b.chain(b.osc(keep(c, 'theremin', () => wave(c, partials))), hand, b.filter('lowpass', 3200, .7), b.gate); return b.end(.22); },
  /** The ribbon glides, the left hand makes the loudness, and the strings of the Palme speaker ring on. */
  ondes(c, out, o) {
    const b = new Bench(c, out, o), { glide = .035, strings = .5 } = o, { from, tied } = b.single('ondes', 1.5), mix = b.gain(1), after = b.gain(strings); b.glide(from, glide); b.sway(5.8, 11, b.pitch, { after: .4, grow: .5 });
    b.chain(b.osc('triangle'), b.gain(.8), b.shape(x => clamp(x, -.62, .62)), mix); b.chain(b.osc(pulse(c, .5)), b.gain(.07), mix); b.chain(b.osc('sine', o.hz * 2), b.gain(.1), mix); b.chain(mix, b.rise(tied ? .018 : .14, b.at + b.late), b.filter('lowpass', 3400, .8), b.gate); for (const [k, a] of [[1, 1], [2, .7], [3, .5]]) b.chain(b.gate, b.filter('bandpass', o.hz * k, Math.PI * o.hz * k * .4), b.gain(a), after); after.connect(b.out); return b.end(.12, 1.1);
  },
  /** A neon tube makes a sawtooth, and two resonant circuits side by side color it. */
  trautonium(c, out, o) { const b = new Bench(c, out, o), { circuits = [[620, 5], [1750, 7]], direct = .16 } = o, { from, tied } = b.single('trautonium', 1.5), press = b.rise(tied ? .018 : .09), saw = b.osc('sawtooth'), mix = b.gain(1); b.glide(from, .04); b.sway(5.5, 13, b.pitch, { after: .3, grow: .5 }); for (const [hz, q] of circuits) b.chain(saw, b.filter('bandpass', hz, q), mix); b.chain(saw, b.gain(direct), mix); b.chain(mix, press, b.filter('lowpass', 5000, .7), b.gate); return b.end(.09); },
  /** Tonewheels, drawbars and key click, through the horn and the drum that turn. */
  leslie(c, out, o) { const box = cabinet(c, out, o.at, o), b = new Bench(c, box.in, o), stop = b.end(.03); box.until = Infinity; for (const t of box.turns) t.stop(o.at + 1e6); b.chain(tonewheels(b, o), b.filter('lowpass', 6000, .7), b.gate); let mine = 1; box.held = (box.held || 0) + 1; return when => { const s = stop(when); box.held -= mine; mine = 0; if (box.held < 1) { box.until = when; for (const t of box.turns) t.stop(when + 5); } return s + .06; }; },
  /** Tubes that make a buzz, almost a square wave, with a filter and a strong vibrato. */
  clavioline(c, out, o) { const b = new Bench(c, out, o), { width = .3, vibrato = [6.3, 24] } = o, { tied } = b.single('clavioline', 0); b.sway(vibrato[0], vibrato[1], b.pitch, { grow: .02 }); b.chain(b.osc(pulse(c, width)), b.filter('highpass', 520, .8), b.gain(1.6), b.shape(tube(1.6, .2), 4), b.filter('peaking', 1500, 1.2, 5), b.filter('lowpass', 4200, 1), b.rise(tied ? .009 : .021, b.at + b.late), b.gate); return b.end(.05); },
  /** A string and a pickup, clean. */
  guitar(c, out, o) { const b = new Bench(c, out, o); b.chain(pickup(b, o), b.gate); return b.end(o.damp ?? .14); },
  /** A steel bar on the string: it slides from the last note and shakes. swell: the foot opens the loudness after the pluck. */
  steel(c, out, o) {
    const b = new Bench(c, out, o), all = state(c), old = all.steel, { swell = 0, scoop = 1, vibrato = [5.2, .006] } = o, near = old && b.at - old.until < 1.5 && old.at <= b.at && Math.abs(Math.log2(old.hz / o.hz)) < .45, from = near ? old.hz / o.hz : 2 ** (-scoop / 12), now = (all.steel = { hz: o.hz, at: b.at, until: Infinity }); b.ends.push(when => { now.until = when; });
    const s = pickup(b, o, { from, tau: near ? .05 : .035, wait: .015 }), foot = b.gain(swell ? .12 : 1); if (swell) foot.gain.setTargetAtTime(1, b.at + .01, swell); const g = b.gain(0); g.gain.setValueAtTime(0, b.at + .35); g.gain.linearRampToValueAtTime(vibrato[1], b.at + .8); b.osc('sine', vibrato[0], 0, { free: true, to: b.at + 6 }).connect(g); g.connect(b.string.playbackRate); b.chain(s, foot, b.filter('lowpass', 5200, .7), b.gate); return b.end(.2);
  },
  /** The same string through tubes, tone knobs and a speaker. */
  amplifier(c, out, o) { const b = new Bench(c, out, o); b.chain(amplifier(b, pickup(b, o), o), b.gate); return b.end(.12); },
  /** Two transistors that are far too loud for themselves: the wave becomes almost square, but not the same above and below. */
  fuzz(c, out, o) { const b = new Bench(c, out, o); speaker(b, b.chain(pickup(b, o), b.gain(28), b.shape(x => (x > 0 ? tanh(3 * x) : .62 * tanh(5 * x)) * Math.min(1, Math.abs(x) * 90)), b.filter('highpass', 110, .7), b.filter('lowpass', 3600, .8)), 4200).connect(b.gate); return b.end(.1); },
  /** One resonance that the foot moves up and down. */
  wah(c, out, o) { const b = new Bench(c, out, o), { heel = 450, toe = 1650, rock = 1.9, q = 6 } = o, f = b.filter('bandpass', heel, q), up = 1200 * Math.log2(toe / heel), foot = b.osc(phased(c, .75), rock, 0, { free: true }), p = pickup(b, o), dry = b.gain(.1); f.detune.value = up / 2; b.chain(foot, b.gain(up / 2), f.detune); const clean = b.chain(p, b.gain(2.2), b.shape(tube(1.2, .1), 4)); b.chain(clean, f, b.gain(1.4), b.gate); b.chain(clean, dry, b.gate); return b.end(.1); },
  /** The guitar sings through a tube into the mouth of the player. */
  talkbox(c, out, o) { const b = new Bench(c, out, o), said = Array.from({ length: 24 }, (_, i) => [i * .28, ['oo', 'ah', 'ee', 'aw', 'ah', 'eh'][i % 6]]), drive = b.chain(pickup(b, o), b.gain(9), b.shape(tube(1.4, .3), 10), b.filter('lowpass', 3500, .8)); b.chain(mouth(b, drive, said, 1.05), b.gate); return b.end(.12); },
  /** A small hammer presses the string on a rail, two pickups listen, and yarn stops the string when the key comes up. */
  clavinet(c, out, o) {
    const b = new Bench(c, out, o), { pickups = [.27, .1], ring = 5, dull = .8 } = o, high = Math.max(1, o.hz / 130) ** .7, buffer = keep(c, `clav${o.hz.toFixed(2)}`, () => tape(c, string({ hz: o.hz, rate: 32000, seconds: Math.min(4, 1 + ring / high), pluck: .035, pickups, width: .02, pick: .012, ring: ring / high, dull: dull / high ** .4, stiff: .25 }).data, 32000));
    b.chain(b.play(buffer), b.filter('lowpass', 1500 + 8000 * o.force ** 1.6, .7), b.gain(1.8), b.shape(tanh, 3), b.filter('highpass', 130, .7), b.filter('peaking', 2300, 1, 5), b.gate); b.chain(b.hiss(.12, .003), b.filter('bandpass', 1800, 1), b.gate); return b.end(.045);
  },
  /** Three violins on a strip of tape. A tape does not run evenly, it hisses, and after eight seconds it is over. */
  mellotron(c, out, o) {
    const b = new Bench(c, out, o), { seconds = 8 } = o, mix = b.gain(1), stop = b.at + seconds, rnd = dice(Math.round(o.hz)); b.sway(.9 + .2 * rnd(), 5, b.pitch, { grow: .05 }); b.sway(7.3 + rnd(), 3.5, b.pitch, { grow: .05 }); mix.gain.setTargetAtTime(0, stop - .03, .004); mix.gain.setValueAtTime(0, stop);
    for (const cents of [-7, 1, 6]) { const v = b.osc('sawtooth', o.hz, cents); b.sway(5.4 + .5 * rnd(), 11, v.detune, { after: .15 + .1 * rnd(), grow: .4 }); b.chain(v, b.gain(.3), mix); } b.chain(b.noise(), b.gain(.006), mix); const body = b.chain(mix, b.filter('highpass', 210, .8), b.filter('peaking', 480, 2, 4), b.filter('peaking', 1100, 1.5, -5), b.filter('peaking', 2700, 1.2, 5), b.filter('lowpass', 5200, .8)); b.chain(body, b.rise(.05), b.gate); return b.end(.07);
  },
  /** A tine and a magnet. */
  tine(c, out, o) { const b = new Bench(c, out, o), hit = clamp(Math.round(o.force * 6) / 6, .15, 1), data = keep(c, `tine${o.hz.toFixed(2)},${hit}`, () => tape(c, tine({ hz: o.hz, rate: c.sampleRate, seconds: 4.5, force: hit }).data)); b.chain(b.play(data), b.filter('lowpass', 4500, .7), b.gate); b.chain(b.hiss(.05, .008), b.filter('lowpass', 500, .7), b.gate); return b.end(.14); },

  /** Tuning forks and tubes make a sawtooth, two resonators color it, and relays that read the paper switch each note on and off. */
  rca(c, out, o) { const b = new Bench(c, out, o), { resonators = [[500, 3], [2100, 5]] } = o, mix = b.gain(1), saw = b.osc('sawtooth'), low = b.osc('square', o.hz), key = b.gain(1); [.82, .67, .55, .45, .37, .3].forEach((v, i) => key.gain.setTargetAtTime(v, b.at + (i + 1) * .1, .004)); for (const [hz, q] of resonators) b.chain(saw, b.filter('bandpass', hz, q), mix); b.chain(low, b.filter('lowpass', 900, .8), b.gain(.25), mix); b.chain(mix, key, b.rise(.012), b.gate); return b.end(.1); },
  /** Three oscillators, the ladder and two envelopes, joined with cords. */
  modular(c, out, o) { const b = new Bench(c, out, o), { cents = [-4, 0, 5] } = o, { from, tied } = b.single('modular', 1); b.glide(from, .03); const s = subtract(b, { waves: [['sawtooth', cents[0], .4], ['sawtooth', cents[2], .4], [pulse(c, .35), cents[1], .3]], cut: 420, follow: .55, peak: .22, sweep: 3300, filter: { a: tied ? .02 : .07, d: .9, s: .45, r: .2 }, loud: { a: tied ? .004 : .025, d: .6, s: .8, r: .2 } }); b.chain(s.vca, b.gate); return b.end(.2); },
  /** The Minimoog: the same plan in one box, with a mixer that growls. */
  minimoog(c, out, o) { const b = new Bench(c, out, o), { cents = [-5, 0, 6], cut = 330, peak = .45, glide = .02 } = o, { from, tied } = b.single('minimoog', .5); b.glide(from, glide); const s = subtract(b, { waves: [['sawtooth', cents[0], .55], ['sawtooth', cents[1], .5], [pulse(c, .22), cents[2], .4]], drive: 1.5, cut, follow: .5, peak, sweep: 4200, filter: { a: .003, d: .45, s: .22, r: .1 }, loud: { a: tied ? .003 : .004, d: .7, s: .75, r: .1 } }); b.chain(s.vca, b.gate); return b.end(.1); },
  /** Buchla: no filter that cuts, but a sine that is folded and shaken, and a gate with a lamp inside that closes the loudness and the brightness together. */
  buchla(c, out, o) { const b = new Bench(c, out, o), { fold = 3.2, index = .9, ratio = 2 } = o, voice = b.osc('sine'), other = b.osc('sine', o.hz * ratio, 3), env = { a: .008, d: .55, s: .3, r: .4 }, shake = b.gain(0), size = b.gain(.12); b.chain(other, shake, voice.frequency); b.contour(env, index * o.hz).connect(shake.gain); b.contour(env, .75 * (.4 + .7 * o.force)).connect(size.gain); const lamp = b.filter('lowpass', 260, .7); b.chain(voice, size, b.shape(x => Math.sin(fold * Math.PI * .5 * x)), lamp, b.vca({ ...env, s: .4 }), b.gate); b.sweep(env, 4700).connect(lamp.detune); return b.end(.35); },
  /** ARP 2600: oscillators with a moving pulse, the filter, and a tank of springs. */
  arp(c, out, o) { const b = new Bench(c, out, o), s = subtract(b, { waves: [['sawtooth', -3, .45], [{ width: .3, depth: .16, speed: .7 }, 4, .4]], cut: 380, follow: .5, peak: .5, sweep: 3600, filter: { a: .01, d: .7, s: .3, r: .25 }, loud: { a: .006, d: .5, s: .75, r: .2 } }); b.chain(s.vca, b.gate); b.space('springs', o.springs ?? .35); return b.end(.18, 1.25); },
  /** VCS 3: two oscillators also multiply each other, the filter is a ladder of diodes, and an envelope that repeats by itself moves it. */
  vcs3(c, out, o) {
    const b = new Bench(c, out, o), { every = .52 } = o, mix = b.gain(1), one = b.osc('sine', o.hz, -2), two = b.osc(pulse(c, .5), o.hz * 2, 3), ring = b.gain(0), f = b.ladder('vcs3', 420 * (o.hz / 261.6) ** .5, .62), trap = b.steady(0), grit = b.shape(tanh, 4, '2x'); b.chain(one, b.gain(.5), mix); b.chain(one, ring); b.chain(two, b.gain(.7), ring.gain); b.chain(ring, mix); b.chain(b.osc('sawtooth', o.hz, -2), b.gain(.35), mix); // the ring modulator, and the other wave of oscillator 1
    trap.offset.setValueAtTime(0, b.at); for (let i = 0; i < 40; i++) { const t = b.at + i * every; trap.offset.linearRampToValueAtTime(1, t + .07); trap.offset.setValueAtTime(1, t + .15); trap.offset.linearRampToValueAtTime(0, t + every * .85); trap.offset.setValueAtTime(0, t + every); } const deep = b.gain(3300 * (.5 + .6 * o.force)), loud = b.vca({ a: .01, d: .3, s: .7, r: .1 }), pump = b.gain(.25); trap.connect(deep); trap.connect(pump); pump.connect(loud.gain); f.open(deep); b.chain(mix, grit, f, loud, b.gate); b.space('springs', o.springs ?? .3); return b.end(.12, 1.25);
  },
  /** Vocoder: filters measure how loud a voice is in each band, and the same bands of a synthesizer open as much. Hiss goes to the high bands, for the s. */
  vocoder(c, out, o) {
    const b = new Bench(c, out, o), { bands = 14, from = 130, to = 6200 } = o, voice = b.play(keep(c, 'speech', () => tape(c, speech(16000), 16000)), { loop: [0, 2] }), saw = b.gain(.5), step = (to / from) ** (1 / (bands - 1)), q = 1.25 / (step ** .5 - step ** -.5); for (const cents of [-5, 5]) b.osc('sawtooth', o.hz, cents).connect(saw); const hiss = b.chain(b.noise(), b.gain(.35));
    for (let i = 0; i < bands; i++) { const hz = from * step ** i, open = b.gain(0); b.chain(voice, b.filter('bandpass', hz, q), b.shape(Float32Array.of(1, 0, 1), 1, 'none'), b.filter('lowpass', 28, .7), b.gain(9 * (1 + i / 6)), open.gain); b.chain(i > bands - 4 ? hiss : saw, open); if (i > bands - 4) saw.connect(open); b.chain(open, b.filter('bandpass', hz, q), b.gate); } return b.end(.08);
  },
  /** Prophet-5: two oscillators for each key, a sawtooth and a pulse, as brass. */
  prophet(c, out, o) { const b = new Bench(c, out, o), s = subtract(b, { waves: [['sawtooth', -3, .5], [pulse(c, .4), 3, .4]], cut: 330, follow: .5, peak: .12, sweep: 3700, filter: { a: .06, d: .8, s: .5, r: .35 }, loud: { a: .02, d: .5, s: .8, r: .35 } }); b.chain(s.vca, b.gate); return b.end(.32); },
  /** Jupiter-8: a wide pad. The pulse changes its width all the time, and a high-pass filter takes away the bass. */
  jupiter(c, out, o) { const b = new Bench(c, out, o), s = subtract(b, { waves: [['sawtooth', -5, .4], [{ width: .5, depth: .3, speed: .55 }, 5, .4], ['sawtooth', 9, .22]], cut: 900, follow: .4, peak: .15, sweep: 1900, filter: { a: .5, d: 1.5, s: .6, r: .6 }, loud: { a: .13, d: .6, s: .85, r: .6 } }); b.chain(s.vca, b.filter('highpass', 170, .7), b.gate); return b.end(.6); },
  /** Fairlight: a breathy voice in 8 bits. A key only changes how fast the memory is read, so high notes have small mouths. */
  fairlight(c, out, o) {
    const b = new Bench(c, out, o); let steps = 128; while (steps > 16 && steps * o.hz > 32000) steps /= 2; const turns = 16384 / 128, rate = steps * o.hz;
    const buffer = keep(c, `fairlight${steps}`, () => { // each turn of the wave is a little different, as in a breath
      const rnd = dice(41), x = new Float32Array(turns * steps), base = 220; for (let k = 1; k <= steps / 2.2; k++) { const f = k * base, a = VOWELS.ah.reduce((s, F, j) => s + [1, .55, .3][j] / (1 + ((f - F * 1.15) / (90 + F * .06)) ** 2), .02) / k ** .3, p = rnd() * 2048; for (let t = 0; t < turns; t++) { const u = TAU * t / turns, q = p + 326 * Math.sin(3 * u + k), v = a * (1 - .3 * Math.sin(2 * u + k * 1.7)); for (let i = 0; i < steps; i++) x[t * steps + i] += v * SINE[(k * i * 4096 / steps + q) & 4095]; } }
      const air = sieve(Float32Array.from(x, rnd), 'band', .12, 1, 1); let top = 0; for (let i = 0; i < x.length; i++) { x[i] += air[i] * .3; top = Math.max(top, Math.abs(x[i])); } for (let i = 0; i < x.length; i++) x[i] /= top * 1.02; return tape(c, held(coarse(x, 8), 4));
    });
    const speed = rate * 4 / c.sampleRate, total = buffer.duration; b.chain(b.play(buffer, { speed, loop: [0, total] }), b.filter('lowpass', Math.min(rate * .42, 11000), .8), b.vca({ a: .05, d: .4, s: .85, r: .25 }), b.gate); return b.end(.28);
  },
  /** Synclavier: one wave drawn from partials, and one sine that shakes it: FM and addition in one machine. */
  synclavier(c, out, o) { const b = new Bench(c, out, o), { partials = [1, 0, .35, 0, .16, 0, .1, .06], index = 2.4 } = o, mix = b.gain(1); for (const [cents, ratio, share] of [[-2, 1, .55], [3, 3, .35]]) { const v = b.osc(keep(c, 'synclavier', () => wave(c, partials)), o.hz, cents), m = b.osc('sine', o.hz * ratio, cents), g = b.gain(0); b.contour({ a: .002, d: .5, s: .16, r: .3 }, index * o.hz * Math.min(1, (420 / o.hz) ** .7) * (.3 + .8 * o.force)).connect(g.gain); b.chain(m, g, v.frequency); b.chain(v, b.gain(share), mix); } b.chain(mix, b.filter('highpass', 25, .7) /* FM at one frequency also makes a constant part */, b.vca({ a: .002, d: .9, s: .4, r: .3 }), b.filter('lowpass', 11000, .7), b.gate); return b.end(.28); },
  /** Drum machines, by the numbers of General MIDI. kit: which one. */
  drums(c, out, o) {
    const [name, high = .5] = pad(o.note), kit = KITS[o.kit], { levels = {} } = o, has = n => n && (kit[n] || (kit.bits && (!kit.taped || kit.taped.includes(n)))), called = [name, OTHER[name], 'snare'].find(has), { bits, law, rate, tune, long, seed, falls } = kit;
    const buffer = kit[called] ? null : keep(c, `${o.kit}${called}${high}`, () => { const x = stroke([called, high], { rate, tune, long, seed }); return tape(c, held(falls ? falling(x, falls[called] * rate, bits, law) : coarse(x, bits, law), 3), Math.min(rate * 3, 96000)); }), b = new Bench(c, out, { ...o, level: levels[called] ?? .5 }); if (called === 'closed' || called === 'open') b.single(`hat ${o.kit}`, 0); // a closed hat stops an open one
    if (!buffer) { const [seconds, make] = kit[called]; b.chain(make(b, high), b.gate); return b.hit(seconds); } b.chain(b.play(buffer), b.filter('lowpass', o.top ?? 14000, .7), b.gate); return b.hit(buffer.duration);
  },
  /** TB-303: one oscillator, a ladder of diodes, a short envelope. A key that is played before the last one is up slides. A strong stroke is an accent: louder, sharper and shorter. */
  acid(c, out, o) { const b = new Bench(c, out, o), { cut = 330, peak = .8, slide = .055, wave: type = 'sawtooth' } = o, { from, tied, held } = b.single('acid', 0), accent = o.force > .88, d = accent ? .25 : 1.1; if (tied) b.glide(from, slide); const f = b.ladder('tb303', cut, peak * (accent ? 1.08 : 1)); f.open(b.contour({ a: .003, d, s: 0, r: .3 }, (accent ? 3900 : 2900) * Math.exp(-3 * held / d) /* a slide does not open the filter again */)); b.chain(b.osc(type), b.gain(.8), f, b.filter('highpass', 40, .7), b.shape(x => tanh(1.4 * x), 4, '2x'), b.vca({ a: .003, d: 7, s: 0, r: .05 }), b.gate); return b.end(.03); },
  /** DX7 and all that sounds like it. */
  fm(c, out, o) { const b = new Bench(c, out, o); b.chain(patch(b, o.patch || 'piano', o.seconds), b.gate); return b.end(o.damp ?? .16); },
  /** Korg M1: a short recording for the attack, a short loop for the rest, a filter that cannot whistle, and a room. */
  m1(c, out, o) { const b = new Bench(c, out, o), loop = keep(c, 'm1', () => wave(c, [1, .62, .5, .3, .34, .16, .2, .12, .1, .07, .08, .05])), tone = b.filter('lowpass', 1300, .7), low = clamp((261.6 / o.hz) ** .4, .4, 1.6); b.contour({ a: .002, d: .8 * low, s: .15, r: .2 }, 3400 * (.3 + .8 * o.force)).connect(tone.detune); for (const cents of [-3, 3]) b.osc(loop, o.hz, cents).connect(tone); b.chain(tone, b.gain(.3), b.vca({ a: .002, d: 1.9 * low, s: .1, r: .2 }), b.gate); const knock = keep(c, 'knock', () => { const x = stroke(['rim'], { rate: 32000, tune: .8, seed: 9 }); return tape(c, x, 32000); }); b.chain(b.play(knock, { speed: clamp((o.hz / 440) ** .3, .6, 1.6) }), b.gain(.07 * o.force), b.gate); b.space('room', o.room ?? .3); return b.end(.2, .95); },
  /** A record player: the hand on the record, the needle, dust and the motor. */
  turntable(c, out, o) {
    const known = { 29: 'push', 30: 'pull', 31: 'baby', 32: 'transform', 33: 'needle', 34: 'stop', 36: 'needle', 38: 'push', 40: 'pull', 42: 'transform', 45: 'baby', 46: 'stop' }, move = known[o.note] || ['push', 'pull', 'baby', 'transform'][o.note % 4], tune = known[o.note] ? 220 : clamp(o.hz, 110, 700), seconds = { push: .3, pull: .3, baby: .7, transform: .75, stop: 1, needle: 2 }[move];
    const buffer = keep(c, `${move}${tune.toFixed(0)}`, () => tape(c, move === 'needle' ? dust(c.sampleRate, seconds) : scratch({ rate: c.sampleRate, move, seconds, tune }))), b = new Bench(c, out, { ...o, level: (o.levels || {})[move] ?? .5 }); b.chain(b.play(buffer), b.gate); return b.hit(seconds);
  },
  /** A tracker: 8 bits, a loop of a few steps, and a loudness that changes 50 times a second. */
  tracker(c, out, o) { const b = new Bench(c, out, o), { steps, rate } = paula(o.hz), buffer = keep(c, `paula${steps}`, () => tape(c, held(coarse(Float32Array.from({ length: steps * 4 }, (_, i) => { const p = (i % steps + .5) / steps; return .55 * (p < .25 ? 1 : -.33) + .4 * (1 - 2 * p); }), 8), 8))), v = b.gain(1); for (let i = 0; i < 40; i++) v.gain.setValueAtTime(Math.round(64 - i * .9) / 64, b.at + i / 50); b.chain(b.play(buffer, { speed: rate * 8 / c.sampleRate, loop: [0, buffer.duration] }), v, b.filter('lowpass', 7000, .6), b.gate); return b.end(.03); },
  /** Eurorack: folded waves, a filter that random steps move, and echoes. */
  eurorack(c, out, o) {
    const b = new Bench(c, out, o), { every = .16 } = o, mix = b.gain(1), f = b.filter('lowpass', 520 * (o.hz / 261.6) ** .5, 3.2), steps = b.play(keep(c, 'steps', () => { const r = dice(77), x = new Float32Array(16 * 500); for (let i = 0; i < 16; i++) x.fill(r(), i * 500, i * 500 + 500); return tape(c, x, 8000); }), { speed: 500 / 8000 / every, loop: [0, 1] }), size = b.gain(.45); b.sway(.31, .22, size.gain, { grow: .05 }); b.chain(steps, b.filter('lowpass', 22, .6), b.gain(1100), f.detune);
    for (const cents of [-4, 4]) b.osc('triangle', o.hz, cents).connect(mix); b.chain(mix, b.gain(.5), size, b.shape(x => Math.sin(2.6 * Math.PI * x)), f, b.vca({ a: .004, d: .6, s: .6, r: .25 }), b.gate); b.sweep({ a: .004, d: .4, s: .45, r: .3 }, 2600).connect(f.detune); let last = b.gate; for (let i = 1; i < 5; i++) { const echo = b.chain(last, b.delay(.24), b.gain(.42)); b.chain(echo, b.side(.75 * (i % 2 ? -SIDE : SIDE) /* an echo and the tone before it add up */), b.out); last = echo; } return b.end(.25, 1.2);
  },
  /** A loop pedal: it plays the last bar again and again, and with each turn one more note lies on top. */
  looper(c, out, o) {
    const b = new Bench(c, out, o), { bar = 1.6, layers = [0, 7, 12, 16] } = o, mix = b.filter('lowpass', 1200 + 5000 * o.force, .7); b.chain(mix, b.filter('lowpass', 4200, 1.6), b.gate);
    layers.forEach((s, i) => { const hz = o.hz * 2 ** (s / 12), turn = keep(c, `bar${hz.toFixed(2)}`, () => { const a = strung(c, { ...o, hz, note: o.note + s, ring: 5 }), rate = a.sampleRate, x = Float32Array.from(a.getChannelData(0).subarray(0, Math.round(bar * rate))), n = Math.round(.03 * rate); for (let k = 0; k < n; k++) x[x.length - 1 - k] *= k / n; return tape(c, x, rate); }); b.chain(b.play(turn, { loop: [0, turn.duration], from: b.at + i * bar }), b.gain(i ? .55 : 1), mix); }); return b.end(.12);
  },
  /** A wind controller: breath opens the filter and the loudness together. */
  breath(c, out, o) { const b = new Bench(c, out, o), { from, tied } = b.single('breath', .25), air = b.rise(tied ? .012 : .15), f = b.ladder('moog', 300 * (o.hz / 261.6) ** .6, .15); b.glide(from, .018); b.sway(5.2, 12, b.pitch, { after: .45, grow: .5 }); const blow = b.steady(0), lift = b.gain(3000 * (.45 + .7 * o.force)); blow.offset.setValueAtTime(tied ? .8 : 0, b.at); blow.offset.setTargetAtTime(1, b.at, .07); blow.connect(lift); f.open(lift); b.sway(5.2, 160, [f.in.detune, f.out.detune], { after: .45, grow: .5 }); const mix = b.gain(.5); b.osc('sawtooth', o.hz, -3).connect(mix); b.chain(b.osc(pulse(c, .45), o.hz, 3), b.gain(.6), mix); b.chain(b.noise(), b.gain(.03), mix); b.chain(mix, f, air, b.gate); return b.end(.12); },
  /** A soft keyboard: the finger presses, rolls and swells after the key is down. */
  seaboard(c, out, o) { const b = new Bench(c, out, o), mix = b.gain(.4), f = b.ladder('moog', 380 * (o.hz / 261.6) ** .5, .2), press = b.steady(.25), deep = b.gain(2900); b.sway(4.6, 16, b.pitch, { after: .5, grow: .7 }); press.offset.setTargetAtTime(.55, b.at, .05); press.offset.setTargetAtTime(1, b.at + .35, .4); press.connect(deep); f.open(deep); b.osc('sawtooth', o.hz, -6).connect(mix); b.osc('sawtooth', o.hz, 6).connect(mix); b.chain(b.osc('sine', o.hz), b.gain(.8), mix); const v = b.gain(.6); v.gain.setTargetAtTime(1, b.at + .35, .4); b.chain(mix, f, v, b.rise(.09), b.gate); return b.end(.35); },
  /** A field of a grid starts a short sound of the program behind it. */
  grid(c, out, o) { const b = new Bench(c, out, o), s = subtract(b, { waves: [['sawtooth', -7, .4], ['sawtooth', 7, .4], [pulse(c, .5), 0, .25]], cut: 420, follow: .5, peak: .4, sweep: 3600, filter: { a: .002, d: .3, s: .12, r: .15 }, loud: { a: .002, d: .6, s: .25, r: .15 } }); b.chain(s.vca, b.gate); b.space('room', .25); return b.end(.15, .95); },
  /** A computer has no sound of its own. Seven sawtooth waves that are out of tune and spread from left to right are its most common one. */
  workstation(c, out, o) {
    const b = new Bench(c, out, o), { spread = [-19, -12, -6, 0, 6, 12, 19] } = o, loud = b.vca({ a: .008, d: .5, s: .8, r: .3 }), sides = [-.75, .75].map(at => { const f = b.ladder('moog', 1100 * (o.hz / 261.6) ** .4, .1); f.open(b.contour({ a: .01, d: .7, s: .55, r: .3 }, 2300 * (.4 + .7 * o.force))); b.chain(f, b.side(at), loud); return f; });
    spread.forEach((cents, i) => { const v = b.osc('sawtooth', o.hz, cents); sides.forEach((f, k) => { if (!cents || (i + (cents > 0)) % 2 === k /* three on each side, and one in the middle */) b.chain(v, b.gain(cents ? .24 : .17), f); }); }); loud.connect(b.gate); b.space('room', o.room ?? .3); return b.end(.28, .95);
  },
  /** Auto-Tune: a voice whose pitch can only stand on the steps of the scale. */
  autotune(c, out, o) { const b = new Bench(c, out, o), jump = b.steady(0), v = b.osc(keep(c, 'glottis', () => wave(c, Array.from({ length: 60 }, (_, i) => 1 / (i + 1) ** 1.25)))), said = [[0, 'aw'], [.08, 'ah'], [.7, 'eh'], [1.3, 'ah'], [2.4, 'aw'], [3.4, 'ah']], air = b.rise(.06); jump.connect(b.pitch); for (const [t, s] of tuned()) jump.offset.setValueAtTime(100 * s, b.at + t); const size = clamp((o.hz / 160) ** .25, .9, 1.3), m = mouth(b, v, said, size); b.chain(v, b.gain(.12), m); b.chain(m, air, b.filter('lowpass', 7000, .7), b.gate); return b.end(.09); },
};
