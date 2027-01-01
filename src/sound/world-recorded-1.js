// Calculated voices for strings that touch something while they swing, and for a bow that wakes other strings. Pure arithmetic, no browser code. The measures come from tools/sound/world-recorded-1.json.
import { finger } from './strings.js';
import { clamp, dice, level, lin, shut, tap } from './tone.js';
import { MADE, strokes } from './world-strings-1.js';
import { bodied, fiddle, twice } from './world-strings-2.js';

const TAU = 2 * Math.PI;

/** Half as many samples. The values around each one take away all that would come back as a false tone. */
const LOW = (() => { const v = Float64Array.from({ length: 24 }, (_, j) => { const x = (j + .5) / 2 * .9, w = Math.PI * (j + .5) / 24; return Math.sin(Math.PI * x) / x * (.42 + .5 * Math.cos(w) + .08 * Math.cos(2 * w)); }), sum = 2 * v.reduce((a, b) => a + b); return v.map(a => a / sum); })();
function halved(x, n) { const y = new Float32Array(n), p = new Float64Array(Math.max(2 * n, x.length) + 48).fill(x.at(-1)); p.fill(x[0], 0, 24); p.set(x, 24); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0, a = 2 * i + 24, b = a + 1; j < 24; j++, a--, b++) s += LOW[j] * (p[a] + p[b]); y[i] = s; } return y; }

/**
 * A plucked string that touches a flat bridge or a strip of leather in each swing: { data }. A wave runs up and down the string. Where it presses the string on the bridge, the free part gets shorter and the wave comes back a little sooner. So its flanks grow steeper with each turn, and high partials grow out of the low ones long after the pluck. When the swing gets small, they go away from the top down.
 * This is a wave in a loop of memory. All sizes in mm.
 * open and mm: which string gives the note and how long it is. made: gut, steel or brass. place: from the bridge to the finger. tip: how wide the finger is.
 * graze: how much sooner the wave comes back at the widest swing, as a share of one turn. lift: how far the string lies above the bridge, 0 for one that just touches it, as a share of the first swing.
 * stiff: how stiff the open string is, the B of the books: partial k is higher by the root of 1 + B k k. A stopped string is shorter, and so stiffer.
 * felt: how many times more the high partials lose in a soft leather than on a hard bridge.
 * out: dB over Hz of the body, and hills: how sharp they are, see form() in world-strings-2.js. click: dB of the finger. fade: how many times sooner all is over than for the string alone.
 */
export function grazed({ rate, note, hz, force = .8, take = 0, open = [36], mm = 900, made = 'gut', place = 200, tip = 10, graze = .004, lift = 0, stiff = 0, felt = 1, across = -10, out = { 100: 0, 9000: 0 }, hills = {}, click = -34, fade = 1, longest = 6, seed = 1, lufs = -22 }) {
  const { string, mm: len } = finger({ note, open, mm }), pick = v => [v].flat()[Math.min(string, [v].flat().length - 1)], [a, b] = MADE[pick(made)].loss, life = dice(seed * 1013 + take * 31 + Math.round(note * 10)), some = v => 1 + (life() - .5) * v;
  const turn = rate / hz, at = clamp(place / len * some(.2), .03, .5), wide = Math.max(1, turn * tip * some(.3) / len / 2 * (1.5 - .625 * force)), long = clamp(.9 / ((a + b * hz / 1000) * fade), 1, longest), n = Math.round(long * rate), bridge = new Float32Array(n);
  const reach = graze * turn * (.4 + .75 * force) * some(.1), g = 10 ** (-3 * a * fade / hz), high = Math.min(5000, rate / 6), need = 10 ** (-3 * b * felt * fade * high / 1000 / hz), w = TAU * high / rate; let lo = 0, up = .9; for (let i = 0; i < 40; i++) { const p = (lo + up) / 2; if ((1 - p) / Math.sqrt(1 - 2 * p * Math.cos(w) + p * p) > need) lo = p; else up = p; } const p = lo; // the filter that takes from each turn what the string loses in it
  const late = Math.max(1, turn * Math.cbrt(.152 * pick(stiff) * (hz / (440 * 2 ** ((open[string] - 69) / 12))) ** 2)), s1 = (late - 1) / (late + 1); // high partials run a little faster through a stiff string: they skip a part of this wait
  for (const flat of [false, true]) { // the string swings against the bridge, and a little along it
    if (flat && across < -50) break; const size = 1 << Math.ceil(Math.log2(turn + 8)), mask = size - 1, mem = new Float64Array(size), T = turn * (flat ? 1.0004 : 1), D = T - (flat ? 0 : .08 * reach) - p / (1 - p) - (late > 1 ? late : 0), gain = flat ? lin(across) : 1, wait = Math.ceil(D) + 3;
    const shape = i => { let s = 0; for (const o of [-1, -.5, 0, .5, 1]) { let x = (((i + o * wide) / T) % 1 + 1) % 1 * 2; x = x > 1 ? x - 2 : x; const v = Math.abs(x) < at ? x / at : Math.sign(x) * (1 - Math.abs(x)) / (1 - at); s += v; } return s / 5; }; // the string is pulled to a corner and lets go
    for (let i = 0; i < wait; i++) mem[i & mask] = shape(i - wait); let z = mem[(wait - 1) & mask], mean = 0, y1 = z, press = 0, u1 = z, r1 = z; const slow = 1 / (6 * T);
    for (let i = 0; i < n; i++) {
      const t = i + wait, push = flat ? 0 : Math.max(0, -y1 - lift); press += slow * (push - press); const d = D - reach * (push - press), q = t - d, k = Math.floor(q), f = q - k, e = f - 1, h = f - 2, m = f + 1;
      const v = -mem[(k - 1) & mask] * f * e * h / 6 + mem[k & mask] * m * e * h / 2 - mem[(k + 1) & mask] * m * f * h / 2 + mem[(k + 2) & mask] * m * f * e / 6; z = g * (1 - p) * v + p * z; let r = z; if (late > 1) { r = u1 + s1 * (r1 - z); u1 = z; r1 = r; } mean += slow * .02 * (r - mean); const y = r - mean; mem[t & mask] = y; bridge[i] += gain * (y - y1) * turn; y1 = y; // the bridge feels the slope
    }
  }
  const data = bodied(bridge, rate, out, hills), peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (click > -60) tap(data, rate, { db: 20 * Math.log10(peak) + click + (life() - .5) * 3, at: 1800, q: .6, time: .02, seed: note * 10 + take }); shut(data, rate, .002, Math.min(.4 * n / rate, .8));
  return { data: level(data, rate, { lufs: lufs + (life() - .5) * .8, gate: true }) };
}

/**
 * A bowed string above many thin ones that nobody touches: { data, loop }. The bowed tone shakes them all, and each partial of each string that lies near a harmonic of the tone begins to swing with it. So the tone grows a halo, and that halo needs a second to fill.
 * under: the notes of the thin strings. halo: dB of a string whose partial is met exactly, against the harmonic that drives it. ring: seconds that a partial of 500 Hz needs to fade by 60 dB. off: cents by which the strings are out of tune, some up and some down. All other values: see fiddle().
 * The loop of the bowed tone repeats, so what the thin strings do in it repeats too. This is calculated once for one turn, and before the loop it only grows.
 */
export function woken({ rate, note, hz, take = 0, under = [], halo = -13, ring = 2.4, off = 8, seed = 1, lufs = -20, ...o }) {
  const { data, loop } = fiddle({ rate, note, hz, take, seed, lufs, ...o }), [a, b] = loop.map(t => Math.round(t * rate)), size = b - a, N = size / 8, R = rate / 8, g = lin(halo), roll = dice(seed * 17 + 5), y = new Float32Array(N); // the thin strings do not need more than an eighth of the rate
  const round = (v, k) => { const n = v.length, x = new Float32Array(n + 2 * k); x.set(v.subarray(n - k)); x.set(v, k); x.set(v.subarray(0, k), n + k); return x; } /* the loop, with a piece of the turn before and of the next one */, slow = [2, 1].reduce((x, w) => halved(x, w * (N + 32)), round(data.subarray(a, b).filter((_, i) => i % 2 === 0) /* a bow has nothing so high that this could fold it back */, 64));
  for (const [no, one] of under.entries()) {
    const f0 = 440 * 2 ** ((one + (roll() + roll() - 1) * off / 100 - 69) / 12), own = .7 + .6 * roll();
    for (let k = 1; k * f0 < 2400 && k < 7; k++) {
      const f = k * f0, near = Math.max(1, Math.round(f / hz)) * hz; if (Math.abs(Math.log2(f / near)) > .03) continue; // no harmonic of the tone comes by here
      const r = 10 ** (-3 / (ring * Math.min(1.6, (500 / f) ** .5)) / R), w = TAU * f / R, p = r * Math.cos(w), q = r * Math.sin(w), c = 2 * p, d = r * r, m = g * own * (1 - r) * 2 * Math.sin(w) * (no % 2 ? -1 : 1) / Math.sqrt(k); let y1 = 0, y2 = 0;
      for (let i = 0; i < N; i++) { const v = slow[i + 16] + c * y1 - d * y2; y2 = y1; y1 = v; }
      const u = 1 - r ** N * Math.cos(w * N), v = r ** N * Math.sin(w * N), re = y1 - p * y2, im = q * y2, l = u * u + v * v; y2 = (im * u + re * v) / l / q; y1 = (re * u - im * v) / l + p * y2; // how it swings when the turn before was the same, and the one before that
      for (let i = 0; i < N; i++) { const v = slow[i + 16] + c * y1 - d * y2; y2 = y1; y1 = v; y[i] += m * v; }
    }
  }
  const rings = [1, 2, 4].reduce((x, w) => twice(round(x, 12), 12, w * N), y), grow = t => 1 - Math.exp(-6.9 * t / ring), full = grow(a / rate); for (let i = 0; i < data.length; i++) data[i] += rings[(i - a + 9 * size) % size] * (i < a ? grow(i / rate) / full : 1);
  return { data: level(data, rate, { lufs, from: a, to: Math.min(b, a + rate) }), loop };
}

export const recorded1Makes = { grazed, woken };
export const worldRecorded1 = Object.fromEntries(Object.entries(recorded1Makes).map(([name, make]) => [name, strokes(make)]));
