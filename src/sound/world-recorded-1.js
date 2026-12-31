// Calculated voices for strings that touch something while they swing, and for a bow that wakes other strings. Pure arithmetic, no browser code. The measures come from tools/sound/world-recorded-1.json.
import { finger } from './strings.js';
import { clamp, dice, level, lin, shut, tap } from './tone.js';
import { MADE, strokes } from './world-strings-1.js';
import { fiddle, twice } from './world-strings-2.js';

const TAU = 2 * Math.PI;

/** Half as many samples. The values around each one take away all that would come back as a false tone. */
const LOW = (() => { const v = Float64Array.from({ length: 24 }, (_, j) => { const x = (j + .5) / 2 * .9, w = Math.PI * (j + .5) / 24; return Math.sin(Math.PI * x) / x * (.42 + .5 * Math.cos(w) + .08 * Math.cos(2 * w)); }), sum = 2 * v.reduce((a, b) => a + b); return v.map(a => a / sum); })();
function halved(x, n) { const y = new Float32Array(n), p = new Float64Array(Math.max(2 * n, x.length) + 48).fill(x.at(-1)); p.fill(x[0], 0, 24); p.set(x, 24); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0, a = 2 * i + 24, b = a + 1; j < 24; j++, a--, b++) s += LOW[j] * (p[a] + p[b]); y[i] = s; } return y; }

/** The body: some swings side by side, [[Hz, q, dB], ...], and rest: dB of all that goes past them. dull: Hz above which the bridge is too heavy to follow. In place. */
function bodied(x, rate, { modes, rest = -8, dull = 5000 }) {
  const n = x.length, y = new Float64Array(n), g0 = lin(rest); for (let i = 0; i < n; i++) y[i] = x[i] * g0;
  modes.forEach(([hz, q, db], no) => { const w = TAU * hz / rate, al = Math.sin(w) / 2 / q, d = 1 + al, b = al / d * lin(db) * (no % 2 ? -1 : 1), a1 = -2 * Math.cos(w) / d, a2 = (1 - al) / d; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = x[i], o = b * (v - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] += o; } });
  const p = Math.exp(-TAU * dull / rate); let z = 0; for (let i = 0; i < n; i++) { z = (1 - p) * y[i] + p * z; x[i] = z; } return x;
}

/**
 * A plucked string that touches a flat bridge or a strip of leather in each swing: { data }. A wave runs up and down the string. Where it presses the string on the bridge, the free part gets shorter and the wave comes back a little sooner. So its flanks grow steeper with each turn, and high partials grow out of the low ones long after the pluck. When the swing gets small, they go away from the top down.
 * This is a wave in a loop of memory, at twice the rate. All sizes in mm.
 * open and mm: which string gives the note and how long it is. made: gut, steel or brass. place: from the bridge to the finger. tip: how wide the finger is.
 * graze: how much sooner the wave comes back at the widest swing, as a share of one turn. lift: how far the string lies above the bridge, 0 for one that just touches it, as a share of the first swing.
 * stiff: how stiff the open string is, the B of the books: partial k is higher by the root of 1 + B k k. A stopped string is shorter, and so stiffer.
 * felt: how many times more the high partials lose in a soft leather than on a hard bridge.
 * body: see bodied(). click: dB of the finger. fade: how many times sooner all is over than for the string alone.
 */
export function grazed({ rate, note, hz, force = .8, take = 0, open = [36], mm = 900, made = 'gut', place = 200, tip = 10, graze = .004, lift = 0, stiff = 0, felt = 1, across = -10, body = { modes: [] }, click = -34, fade = 1, longest = 6, seed = 1, lufs = -22 }) {
  const { string, mm: len } = finger({ note, open, mm }), pick = v => [v].flat()[Math.min(string, [v].flat().length - 1)], [a, b] = MADE[pick(made)].loss, life = dice(seed * 1013 + take * 31 + Math.round(note * 10)), some = v => 1 + (life() - .5) * v;
  const R = 2 * rate, turn = R / hz, at = clamp(place / len * some(.2), .03, .5), wide = Math.max(1, turn * tip * some(.3) / len / 2 * (1.5 - .625 * force)), long = clamp(.9 / ((a + b * hz / 1000) * fade), 1, longest), n = Math.round(long * rate), N = 2 * n + 64, out = new Float64Array(N);
  const reach = graze * turn * (.4 + .75 * force) * some(.1), g = 10 ** (-3 * a * fade / hz), high = Math.min(5000, rate / 6), need = 10 ** (-3 * b * felt * fade * high / 1000 / hz), w = TAU * high / R; let lo = 0, up = .9; for (let i = 0; i < 40; i++) { const p = (lo + up) / 2; if ((1 - p) / Math.sqrt(1 - 2 * p * Math.cos(w) + p * p) > need) lo = p; else up = p; } const p = lo; // the filter that takes from each turn what the string loses in it
  const late = Math.max(1, turn * Math.cbrt(.152 * pick(stiff) * (hz / (440 * 2 ** ((open[string] - 69) / 12))) ** 2)), s1 = (late - 1) / (late + 1); // high partials run a little faster through a stiff string: they skip a part of this wait
  for (const flat of [false, true]) { // the string swings against the bridge, and a little along it
    if (flat && across < -50) break; const size = 1 << Math.ceil(Math.log2(turn + 8)), mask = size - 1, mem = new Float64Array(size), T = turn * (flat ? 1.0004 : 1), D = T - (flat ? 0 : .08 * reach) - p / (1 - p) - (late > 1 ? late : 0), gain = flat ? lin(across) : 1, wait = Math.ceil(D) + 3;
    const shape = i => { let s = 0; for (const o of [-1, -.5, 0, .5, 1]) { let x = (((i + o * wide) / T) % 1 + 1) % 1 * 2; x = x > 1 ? x - 2 : x; const v = Math.abs(x) < at ? x / at : Math.sign(x) * (1 - Math.abs(x)) / (1 - at); s += v; } return s / 5; }; // the string is pulled to a corner and lets go
    for (let i = 0; i < wait; i++) mem[i & mask] = shape(i - wait); let z = mem[(wait - 1) & mask], mean = 0, y1 = z, press = 0, u1 = z, r1 = z; const slow = 1 / (6 * T);
    for (let i = 0; i < N; i++) {
      const t = i + wait, push = flat ? 0 : Math.max(0, -y1 - lift); press += slow * (push - press); const d = D - reach * (push - press), q = t - d, k = Math.floor(q), f = q - k, e = f - 1, h = f - 2, m = f + 1;
      const v = -mem[(k - 1) & mask] * f * e * h / 6 + mem[k & mask] * m * e * h / 2 - mem[(k + 1) & mask] * m * f * h / 2 + mem[(k + 2) & mask] * m * f * e / 6; z = g * (1 - p) * v + p * z; let r = z; if (late > 1) { r = u1 + s1 * (r1 - z); u1 = z; r1 = r; } mean += slow * .02 * (r - mean); const y = r - mean; mem[t & mask] = y; out[i] += gain * (y - y1) * turn; y1 = y; // the bridge feels the slope
    }
  }
  const data = bodied(halved(out, n), rate, body), peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (click > -60) tap(data, rate, { db: 20 * Math.log10(peak) + click + (life() - .5) * 3, at: 1800, q: .6, time: .02, seed: note * 10 + take }); shut(data, rate, .002, Math.min(.4 * n / rate, .8));
  return { data: level(data, rate, { lufs: lufs + (life() - .5) * .8, gate: true }) };
}

/**
 * A bowed string above many thin ones that nobody touches: { data, loop }. The bowed tone shakes them all, and each partial of each string that lies near a harmonic of the tone begins to swing with it. So the tone grows a halo, and that halo needs a second to fill.
 * under: the notes of the thin strings. halo: dB of a string whose partial is met exactly, against the harmonic that drives it. ring: seconds that a partial of 500 Hz needs to fade by 60 dB. off: cents by which the strings are out of tune, some up and some down. All other values: see fiddle().
 * The loop starts one turn later than that of the bowed tone, because the thin strings fill up in the first turn.
 */
export function woken({ rate, note, hz, take = 0, under = [], halo = -13, ring = 2.4, off = 8, seed = 1, lufs = -20, ...o }) {
  const { data: x, loop } = fiddle({ rate, note, hz, take, seed, lufs, ...o }), [a, b] = loop.map(t => Math.round(t * rate)), size = b - a, n = b + size, all = Float32Array.from({ length: n + 64 }, (_, i) => x[i < b ? i : a + (i - a) % size]);
  const slow = halved(halved(all, (n >> 1) + 80), (n >> 2) + 36), N = slow.length, y = new Float64Array(N), R = rate / 4, g = lin(halo), roll = dice(seed * 17 + 5); // the thin strings do not need more than a quarter of the rate
  const up = (v, n) => { const p = new Float64Array(n + 24); p.set(v.subarray(0, n + 12), 11); return twice(p, 11, n); };
  for (const [no, one] of under.entries()) {
    const f0 = 440 * 2 ** ((one + (roll() + roll() - 1) * off / 100 - 69) / 12), own = .7 + .6 * roll();
    for (let k = 1; k * f0 < 2800 && k < 7; k++) {
      const f = k * f0, near = Math.max(1, Math.round(f / hz)) * hz; if (Math.abs(Math.log2(f / near)) > .03) continue; // no harmonic of the tone comes by here
      const t60 = ring * Math.min(1.6, (500 / f) ** .5), r = 10 ** (-3 / t60 / R), w = TAU * f / R, c = 2 * r * Math.cos(w), d = r * r, m = g * own * (1 - r) * 2 * Math.sin(w) * (no % 2 ? -1 : 1) / Math.sqrt(k); let y1 = 0, y2 = 0;
      for (let i = 0; i < N; i++) { const v = m * slow[i] + c * y1 - d * y2; y2 = y1; y1 = v; y[i] += v; }
    }
  }
  const rings = up(up(y, (n >> 2) + 20), (n >> 1) + 8); for (let i = 0; i < n; i++) all[i] += rings[i]; for (let i = 0; i < 64; i++) all[n + i] = all[b + i]; return { data: level(all, rate, { lufs, from: b, to: Math.min(n, b + rate) }), loop: [b / rate, n / rate] };
}

export const recorded1Makes = { grazed, woken };
export const worldRecorded1 = Object.fromEntries(Object.entries(recorded1Makes).map(([name, make]) => [name, strokes(make)]));
