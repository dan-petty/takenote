// Why things make tones: the partials of strings, pipes, bars, skins, reeds, the voice and circuits, and the recipe of a recording.
// No three.js and no browser code, so that node can test it. Lengths are in meters, frequencies in Hz, forces in newtons.
import { C_AIR, HEAD, head, hz, mode } from './music.js';

/** The weight of one kilogram on earth, in newtons. */
export const KILO = 9.80665;
/** Loudness grows more slowly than the swing: ten decibels more, which is 3.16 times the swing, sound twice as loud. So a bar of the drawing that is twice as high sounds about twice as loud. */
export const LOUD = Math.log(2) / Math.log(10 ** .5);
export const high = a => Math.max(0, a) ** LOUD;
export const swing = h => Math.max(0, h) ** (1 / LOUD);
export const db = a => 20 * Math.log10(Math.max(1e-9, a));
/** The largest one becomes 1. The signs stay: they say on which side a swing begins. */
export const level = list => { const top = Math.max(...list.map(Math.abs)) || 1; return list.map(v => v / top); };
const range = n => Array.from({ length: n }, (_, i) => i + 1);

// ---- Strings ----
const STEEL = { density: 7850, young: 2e11 };
/** A round steel string: { length, pull, gauge } to its tone and its stiffness. */
export function string({ length, pull, gauge }) {
  const mass = STEEL.density * Math.PI * gauge ** 2 / 4, hz = Math.sqrt(pull / mass) / (2 * length), stiff = Math.PI ** 3 * STEEL.young * gauge ** 4 / (64 * pull * length ** 2);
  return { hz, mass, stiff, ratio: n => n * Math.sqrt((1 + stiff * n * n) / (1 + stiff)) }; // a stiff string is a little sharp in its high partials
}
export const stringLength = (hz, { pull, gauge }) => Math.sqrt(pull / (STEEL.density * Math.PI * gauge ** 2 / 4)) / (2 * hz);
/** How strongly each partial pulls at the bridge when a string is plucked at a place, 0 to 1 along it. The swing of the string itself is this divided by n. */
export const pluck = (place, n = 8) => level(range(n).map(k => Math.sin(k * Math.PI * place) / k));

// ---- Pipes ----
/** The part of the wave that reaches out of one open end, as a share of the radius. */
export const END = .61;
/** ends: 'open' at both, or 'closed' at one. */
export const pipeHz = (length, radius, ends) => C_AIR / (ends === 'closed' ? 4 * (length + END * radius) : 2 * (length + 2 * END * radius));
export const pipeFor = (hz, radius, ends) => (ends === 'closed' ? C_AIR / (4 * hz) - END * radius : C_AIR / (2 * hz) - 2 * END * radius);
/** A cone that is closed at its tip, up to x (0 to 1 along it): how far the air moves in tone number k. Its tones are those of an open pipe of the same length. */
export function coneMode(k, x) { const q = k * Math.PI * Math.max(x, 1e-4), f = v => (v * Math.cos(v) - Math.sin(v)) / (v * v); return f(q) / f(k * Math.PI) * CONE[k - 1]; }
const CONE = range(16).map(k => { const f = v => Math.abs((v * Math.cos(v) - Math.sin(v)) / (v * v)); let top = 0; for (let i = 1; i <= 400; i++) top = Math.max(top, f(k * Math.PI * i / 400)); return f(k * Math.PI) / top; });
/** The harder one blows, the more of the high partials come: each one is this share of the one below. breath: 0 to 1. */
export const blown = (breath, n = 8) => range(n).map(k => (.12 + .7 * breath) ** (k - 1));
/** A reed that is blown softly swings freely. Blown hard, it hits the mouthpiece and stands wide open in turn, so the tops of its swing are cut off. The partials of that, with only odd ones. */
export function clipped(drive, n = 8) { const N = 512, out = range(n).map(() => 0); for (let i = 0; i < N; i++) { const t = 2 * Math.PI * (i + .5) / N, y = Math.max(-1, Math.min(1, drive * Math.sin(t))); for (let k = 1; k <= n; k++) out[k - 1] += y * Math.sin(k * t); } return level(out.map(v => (Math.abs(v) < 1e-6 * N ? 0 : v))); }

// ---- Bars ----
/** Solves A x = w B x for small symmetric matrices, B positive. Returns the values from small to large, each with its vector. */
export function eigen(A, B) {
  const n = A.length, L = B.map(r => r.map(() => 0)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = B[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; }
  const down = b => { const y = []; for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y.push(s / L[i][i]); } return y; }, up = b => { const y = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * y[k]; y[i] = s / L[i][i]; } return y; };
  const half = A.map(down), S = range(n).map((_, i) => down(half.map(r => r[i]))), V = range(n).map((_, i) => range(n).map((_, j) => +(i === j)));
  for (let turn = 0; turn < 60; turn++) { let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { off += S[p][q] ** 2; if (Math.abs(S[p][q]) < 1e-14) continue; const t0 = (S[q][q] - S[p][p]) / (2 * S[p][q]), t = Math.sign(t0 || 1) / (Math.abs(t0) + Math.sqrt(t0 * t0 + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (const M of [S]) for (let k = 0; k < n; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = S[p][k], b = S[q][k]; S[p][k] = c * a - s * b; S[q][k] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; } } if (off < 1e-20) break; }
  return range(n).map((_, i) => ({ w: S[i][i], v: up(V.map(r => r[i])) })).sort((a, b) => a.w - b.w);
}
/** Legendre polynomials and their second derivatives at x from -1 to 1. */
function legendre(n, x) { const p = [1, x], d = [0, 1], e = [0, 0]; for (let k = 1; k < n - 1; k++) { p.push(((2 * k + 1) * x * p[k] - k * p[k - 1]) / (k + 1)); d.push(d[k - 1] + (2 * k + 1) * p[k]); e.push(e[k - 1] + (2 * k + 1) * d[k]); } return { p, e }; }
/** The thickness of a bar with an arch below, as a share of the full one. depth: 0 for a plain bar, .8 for a deep arch. */
export const arch = (x, depth) => 1 - depth * Math.max(0, 1 - (Math.abs(2 * x - 1) / .62) ** 2.6);
/**
 * A free wooden bar with an arch below: the first tones as Euler's beam gives them, and the shape of each.
 * Returns { hz: [..], ratio: [..], shape: (k, x) => -1 to 1, still: k => [places that rest] }.
 */
export function plank({ length, thick, depth = 0, speed }, n = 3) {
  const N = 16, S = 160 /* with fewer waves the third tone of a deep arch comes out a tenth too high */, A = range(N).map(() => Array(N).fill(0)), B = range(N).map(() => Array(N).fill(0));
  for (let s = 0; s < S; s++) { const x = (s + .5) / S, h = arch(x, depth), { p, e } = legendre(N, 2 * x - 1); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { A[i][j] += h ** 3 * e[i] * e[j] / S; B[i][j] += h * p[i] * p[j] / S; } }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) A[i][j] += B[i][j] * 1e-3; // the two ways to move without a bend have the value 0; a small lift keeps the numbers clean
  const all = eigen(A, B).slice(2, 2 + n), hz = all.map(({ w }) => Math.sqrt(Math.max(0, w - 1e-3)) * 4 * thick * speed / (Math.sqrt(12) * length ** 2 * 2 * Math.PI));
  const raw = (k, x) => { const { p } = legendre(N, 2 * x - 1); return all[k - 1].v.reduce((s, v, i) => s + v * p[i], 0); }, top = range(n).map(k => { let m = 0; for (let i = 0; i <= 200; i++) { const v = raw(k, i / 200); if (Math.abs(v) > Math.abs(m)) m = v; } return m; }), shape = (k, x) => raw(k, x) / top[k - 1] * Math.sign(top[k - 1] * raw(k, 0) || 1);
  return { hz, ratio: hz.map(f => f / hz[0]), shape, still: k => zeros(x => raw(k, x)) };
}
/** The places between 0 and 1 where a function changes its sign. */
export function zeros(f, steps = 400) { const out = []; let a = f(0); for (let i = 1; i <= steps; i++) { const b = f(i / steps); if (a * b < 0) out.push((i - 1 + a / (a - b)) / steps); if (b) a = b; } return out; }
/** How much a stroke at a place gives to each way of a bar to swing. */
export const struck = (bar, place, n = 3) => level(range(n).map(k => bar.shape(k, place)));

// ---- Skins ----
export const WAYS = Object.keys(HEAD).map(id => { const [m, n] = id.split(',').map(Number); return { id, m, n, ratio: HEAD[id] / HEAD['0,1'] }; });
/** The first tone of a drum head: radius, pull in newtons for each meter of the rim, and the mass of a square meter. */
export const skinHz = (radius, pull, mass) => HEAD['0,1'] * Math.sqrt(pull / mass) / (2 * Math.PI * radius);
const share = {}; const weight = ({ id, m, n }) => (share[id] ??= (() => { let s = 0; for (let i = 0; i < 200; i++) { const r = (i + .5) / 200; s += head(m, n, r, 0) ** 2 * r / 200; } return s * (m ? 1 : 2); })());
/** How much a stroke at r (0 middle, 1 rim) gives to each way of the head to swing. The angle of the stroke turns the still lines with it. */
export const hit = (r, ways = WAYS) => level(ways.map(w => head(w.m, w.n, r, 0) / weight(w)));

// ---- The voice ----
/** The shape of the mouth and throat as a row of short tubes, from the vocal folds to the lips: the area of each in square meters. place: 0 to 1, where the tongue is closest to the roof; gap: the radius that it leaves there, lips: the radius of their opening, both in meters. */
export function throat({ place, gap, lips }, n = 44) {
  const L = .17, wide = .0125; return Array.from({ length: n }, (_, i) => { const x = (i + .5) / n * L, d = (x - place * L) / .034, hump = Math.exp(-d * d), larynx = x < .018 ? .55 : 1, lip = x > L - .014 ? Math.min(1, lips / wide) : 1, front = x > place * L ? 1.05 : .92; const r = Math.min((wide * front * (1 - hump) + gap * hump) * larynx, lip < 1 ? lips : 1); return Math.PI * r * r; });
}
/** What a tube of changing width does to a tone: the flow out of the lips for a flow of 1 at the folds. A chain of short tubes with small losses at the walls. */
export function passes(areas, f, length = .17, c = 350, rho = 1.14) {
  const l = length / areas.length, w = 2 * Math.PI * f, x = w * l / c, cx = Math.cos(x), sx = Math.sin(x), q = .0055 * Math.sqrt(f / 500); let cr = 0, ci = 0, dr = 1, di = 0; // the lower row of the chain, C and D, in real and imaginary parts: the page asks for hundreds of values while the visitor drags
  for (const S of areas) { const Z = rho * c / S, k = (q / Math.sqrt(S / 5e-4) + .012) * l * 40, ch = Math.cosh(k), sh = Math.sinh(k), hr = ch * cx, hi = sh * sx, nr = sh * cx, ni = ch * sx, a = cr * hr - ci * hi + (dr * nr - di * ni) / Z, b = cr * hi + ci * hr + (dr * ni + di * nr) / Z, d = (cr * nr - ci * ni) * Z + dr * hr - di * hi, e = (cr * ni + ci * nr) * Z + dr * hi + di * hr; cr = a; ci = b; dr = d; di = e; }
  const S = areas.at(-1), a = Math.sqrt(S / Math.PI), ka = w * a / c, zr = rho * c / S * ka * ka / 4, zi = rho * c / S * .61 * ka; return 1 / Math.hypot(cr * zr - ci * zi + dr, cr * zi + ci * zr + di);
}
/** The tops of a curve: [{ hz, value }], the first n. For the voice these are the formants. */
export function tops(curve, n = 3, from = 150, to = 4200, step = 10) { const out = []; let a = curve(from), b = curve(from + step); for (let f = from + step; f < to && out.length < n; f += step) { const c = curve(f + step); if (b > a && b >= c) { const shift = (a - c) / (2 * (a - 2 * b + c)) || 0; out.push({ hz: f + shift * step, value: b }); } a = b; b = c; } return out; }
/** The folds give a tone whose partials get weaker with their number, and the lips let the high ones out better. Together: about 1 / n. */
export const sung = (f0, curve, n = 16) => level(range(n).map(k => curve(k * f0) / k));

// ---- Circuits ----
/** The partials of the four waves of a synthesizer. */
export const WAVES = { saw: k => 1 / k, square: k => (k % 2 ? 1 / k : 0), triangle: k => (k % 2 ? (k % 4 === 1 ? 1 : -1) / k ** 2 : 0), sine: k => +(k === 1) };
/** Four equal low-pass stages with feedback, as in the ladder of Robert Moog. x: frequency as a share of the cutoff; back: 0 to just below 4, where it begins to sing by itself. */
export function ladder(x, back = 0) { let re = 1, im = 0; for (let i = 0; i < 4; i++) [re, im] = [re - im * x, re * x + im]; return (1 + back * .6) / Math.hypot(re + back, im); }

// ---- The things of the page: start: the settings at first; limits: how far the visitor can change them; range: the lowest, the highest and the middle key; tone(v): the pitch and the partials; tune(v, f): other settings that give the tone f ----
const within = (v, [a, b]) => Math.min(b, Math.max(a, v)), harmonic = (a, more) => a.map((v, i) => ({ k: i + 1, ratio: i + 1, a: v, ...more?.(i + 1) }));
/** Changes the settings one after the other until the thing has the tone f. ways: [[setting, power]]: the pitch goes with this power of the setting. The next one helps only when the first is at its end, as with a real string or skin. */
function tuned(thing, v, f, ways) { let left = f / thing.tone(v).hz; for (const [key, power] of ways) { const to = within(v[key] * left ** (1 / power), thing.limits[key]); left /= (to / v[key]) ** power; v[key] = to; } }
const PIPE = .02, TIP = .012, BORE = .0073; // the radius of the plain pipe, of the cone with its cylinder, and of the clarinet
const flue = ends => ({
  start: { length: pipeFor(ends === 'open' ? hz(60) : hz(48), PIPE, ends), breath: .45 }, limits: { length: [.15, 1.3], breath: [0, 1] }, range: ends === 'open' ? [48, 81, 60] : [36, 72, 60], radius: PIPE,
  tone(v) { const a = blown(v.breath, ends === 'open' ? 8 : 5); return { hz: pipeHz(v.length, PIPE, ends), parts: a.map((q, i) => { const k = ends === 'open' ? i + 1 : 2 * i + 1; return { k, ratio: k, a: q, move: 1 / k, shape: ends === 'open' ? x => mode('open', k, x) : x => mode('closed', i + 1, 1 - x) }; }) }; },
  tune(v, f) { v.length = within(pipeFor(f, PIPE, ends), this.limits.length); },
});
/** The settings of the mouth for five vowels. Their formants come near the averages that Peterson and Barney measured with 33 men in 1952. */
export const VOWELS = { ee: { place: .72, gap: .0035, lips: .008 }, eh: { place: .66, gap: .0075, lips: .010 }, ah: { place: .28, gap: .0045, lips: .0125 }, oh: { place: .34, gap: .005, lips: .006 }, oo: { place: .6, gap: .005, lips: .0035 } };
/** The ways of a kettledrum that carry its note, as shares of the first of them: one drum of Cloyd Duff, measured by Arthur Benade in 1973. Nearly 2, 3, 4, 5 and 6 times one deep tone. */
export const KETTLE = { '1,1': 1, '2,1': 1.504, '3,1': 2, '4,1': 2.494, '5,1': 2.979 };
export const THINGS = {
  string: {
    start: { length: .65, pull: 6.5 * KILO, place: .2 }, limits: { length: [.22, .76], pull: [19.6, 118], place: [.04, .5] }, range: [48, 79, 60], gauge: 4e-4,
    tone(v) { const s = string({ ...v, gauge: this.gauge }); return { hz: s.hz, stiff: s, parts: harmonic(pluck(v.place), k => ({ ratio: s.ratio(k), move: 1 / k, shape: shapeOf('string', k), fade: 1.5 / (1 + .32 * (k - 1)) })) }; },
    tune(v, f) { tuned(this, v, f, [['length', -1], ['pull', .5]]); },
  },
  'open-pipe': flue('open'), 'closed-pipe': flue('closed'),
  cone: {
    start: { length: pipeFor(hz(48), TIP, 'closed'), breath: .55, tube: 'cone' }, limits: { length: [.15, 1.17], breath: [0, 1] }, range: [50, 72, 60],
    tone(v) { const cone = v.tube === 'cone', a = blown(v.breath, cone ? 8 : 4); return { hz: this.of(v.length, v.tube), parts: a.map((q, i) => { const k = cone ? i + 1 : 2 * i + 1; return { k, ratio: k, a: q, move: 1 / k, shape: cone ? shapeOf('cone', k) : x => mode('closed', i + 1, x) }; }) }; },
    of: (length, tube) => pipeHz(length, TIP, 'closed') * (tube === 'cone' ? 2 : 1),
    tune(v, f) { v.length = within(pipeFor(v.tube === 'cone' ? f / 2 : f, TIP, 'closed'), this.limits.length); },
  },
  bar: {
    start: { length: .405, depth: 0, place: .5, tube: true }, limits: { length: [.135, .47], depth: [0, .68], place: [0, 1] }, range: [72, 93, 84], thick: .024, speed: Math.sqrt(22e9 / 1025) /* Honduran rosewood: its stiffness and its density */,
    /** The length changes only the pitch, so a drag of it costs little. */
    tone(v) { if (this.key !== v.depth) { this.key = v.depth; this.one = plank({ length: 1, thick: this.thick, depth: v.depth, speed: this.speed }); } const b = { ...this.one, hz: this.one.hz.map(f => f / v.length ** 2) }, a = struck(b, v.place).map((q, i) => q * (v.tube && i ? .4 : 1)); return { hz: b.hz[0], bar: b, parts: level(a).map((q, i) => ({ k: i + 1, ratio: b.ratio[i], a: q, move: 1 / (i + 1), shape: x => b.shape(i + 1, x), fade: [.8, .3, .12][i] })) }; },
    tune(v, f) { tuned(this, v, f, [['length', -2]]); },
  },
  skin: {
    start: { r: .55, a: .5, size: .2, pull: 2600, kettle: false }, limits: { r: [0, .95], size: [.13, .33], pull: [300, 9000] }, range: [36, 64, 48], mass: .26,
    tone(v) {
      const ways = WAYS.filter(w => !v.kettle || KETTLE[w.id]), a = hit(v.r, ways), fade = { '0,1': .22, '1,1': .55, '2,1': .75, '3,1': .7 }, say = (n, one) => (n ? `${n} still ${one}${n > 1 ? 's' : ''}` : '');
      return { hz: skinHz(v.size, v.pull, this.mass) * (v.kettle ? WAYS[1].ratio : 1), parts: ways.map((w, i) => ({ k: i + 1, ratio: v.kettle ? KETTLE[w.id] : w.ratio, a: a[i], way: w, fade: (fade[w.id] || .4) * (v.kettle ? 2 : 1), says: [say(w.m, 'line'), say(w.n - 1, 'circle')].filter(Boolean).join(' and ') || 'no still line inside: all of it goes up and down together' })) };
    },
    tune(v, f) { tuned(this, v, f, [['pull', .5], ['size', -1]]); },
  },
  reed: {
    start: { length: pipeFor(hz(50), BORE, 'closed'), breath: .35 }, limits: { breath: [0, 1], length: [.14, .62] }, range: [50, 74, 60],
    tone(v) { const a = clipped(.6 + 9 * v.breath ** 2.2, 9); return { hz: pipeHz(v.length, BORE, 'closed'), parts: [1, 3, 5, 7, 9].map((k, i) => ({ k, ratio: k, a: (a[k - 1] || .0005) * (i % 2 ? -1 : 1), move: 1 / k, shape: x => mode('closed', i + 1, x) })) }; },
    tune(v, f) { v.length = within(pipeFor(f, BORE, 'closed'), this.limits.length); },
  },
  /** step: the natural tone that the lips play. Its own partials are every second, third, fourth ... tone of the tube. */
  lips: {
    start: { length: 1.473, breath: .6, step: 3 }, limits: { step: [2, 16], length: [1.3, 2.3], breath: [0, 1] },
    tone(v) { const a = blown(v.breath, 16); return { hz: pipeHz(v.length, 0, 'open'), step: v.step, parts: Array.from({ length: 16 }, (_, i) => { const k = i + 1, m = k / v.step; return { k, ratio: k, a: Number.isInteger(m) ? a[m - 1] : 0, off: !Number.isInteger(m), move: 1 / k, shape: x => mode('closed', k, x) }; }) }; },
    tune() {}, // it has no keys, only its steps
  },
  voice: {
    start: { f0: hz(55), ...VOWELS.ah }, limits: { place: [.15, .85], gap: [.0025, .0125], lips: [.003, .0125], f0: [97.9, 440] }, range: [43, 69, 55],
    /** curve: how well each frequency gets out, best: its tops, the formants. */
    tone(v) { const areas = throat(v), top = 16.4, steps = 150, raw = Array.from({ length: steps }, (_, i) => { const r = .5 + (top - .5) * i / (steps - 1); return [r, passes(areas, r * v.f0)]; }), max = Math.max(...raw.map(q => q[1])), best = tops(f => passes(areas, f), 3, 150, 4200, 20).map(q => q.hz); return { hz: v.f0, areas, best, curve: raw.map(([r, q]) => [r, high(q / max)]), parts: harmonic(sung(v.f0, f => passes(areas, f), 16)) }; },
    tune(v, f) { v.f0 = within(f, this.limits.f0); },
  },
  circuit: {
    start: { wave: 'saw', f0: hz(48), cut: 3, back: 1.6, level: .8 }, limits: { cut: [0, 6.3], back: [0, 3.7], f0: [65.4, 524] }, range: [36, 72, 48],
    /** cut: the edge of the filter, in octaves above 100 Hz. */
    tone(v) { const cut = 100 * 2 ** v.cut, w = WAVES[v.wave], gain = r => ladder(r * v.f0 / cut, v.back), raw = Array.from({ length: 140 }, (_, i) => { const r = .3 + 9.2 * i / 139; return [r, gain(r)]; }), max = Math.max(1, ...raw.map(q => q[1])); return { hz: v.f0, cut, gain, max, curve: raw.map(([r, q]) => [r, high(q / max)]), parts: harmonic(level(Array.from({ length: 9 }, (_, i) => w(i + 1) * gain(i + 1)))) }; },
    tune(v, f) { v.f0 = within(f, this.limits.f0); },
  },
};

// ---- The picture ----
/** A swing in slow motion, as the sum of its partials. parts: [{ ratio, a, shape: x => -1 to 1 }], turns: how often the first partial went back and forth. */
export const sum = (parts, x, turns) => { let s = 0; for (const p of parts) if (p.a) s += p.a * p.shape(x) * Math.cos(2 * Math.PI * p.ratio * turns); return s; };
/** The limits of the swing at x. */
export function limits(parts, x, steps = 48) { let lo = 0, hi = 0; for (let i = 0; i < steps; i++) { const v = sum(parts, x, i / steps); lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; }
/** The shape of a pipe, a string or a cone in its partial k, as a function of the place. */
export const shapeOf = (kind, k) => (kind === 'cone' ? x => coneMode(k, x) : x => mode(kind, k, x));

// ---- Recordings ----
/** The strength of each frequency in a piece of a recording: { at: hz => 0.., bin, size }. n: a power of two. */
export function spectrum(data, rate, from = 0, n = 16384) {
  const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = (data[from + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / n));
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, half = len >> 1; for (let k = 0; k < half; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const j = i + half, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } }
  return { bin: rate / n, size: Float64Array.from({ length: n / 2 }, (_, i) => Math.hypot(re[i], im[i]) * 4 / n) };
}
/**
 * The partials of a recorded note: [{ ratio, hz, a }] from low to high, the strongest with a = 1. hz: the tone that one hears.
 * apart: how close two of them may stand, as a share of that tone. floor: weaker ones are left out.
 */
export function partialsOf(data, rate, hz, { from = 0, n = 16384, top = 9.4, low = .4, apart = .45, floor = .004, most = 12 } = {}) {
  const { bin, size } = spectrum(data, rate, from, n), out = []; for (let i = Math.max(2, Math.floor(low * hz / bin)); i < Math.min(size.length - 2, top * hz / bin); i++) {
    if (size[i] < size[i - 1] || size[i] <= size[i + 1]) continue; const a = Math.log(size[i - 1] + 1e-12), b = Math.log(size[i] + 1e-12), c = Math.log(size[i + 1] + 1e-12), d = Math.max(-.5, Math.min(.5, (a - c) / (2 * (a - 2 * b + c)) || 0)); out.push({ hz: (i + d) * bin, a: Math.exp(b - (a - c) * d / 4) });
  }
  const best = Math.max(0, ...out.map(p => p.a)), kept = []; for (const p of out.sort((a, b) => b.a - a.a)) if (p.a >= best * floor && kept.length < most && kept.every(q => Math.abs(q.hz - p.hz) > apart * hz)) kept.push(p);
  return kept.map(p => ({ hz: p.hz, ratio: p.hz / hz, a: p.a / (best || 1) })).sort((a, b) => a.hz - b.hz);
}
/** How strong one frequency is around each of these moments, in seconds: a short piece of the recording against a sine. */
export function trace(data, rate, hz, times, n = 2048) { return times.map(t => { const from = Math.max(0, Math.round(t * rate) - n / 2); let c = 0, s = 0; const w = 2 * Math.PI * hz / rate; for (let i = 0; i < n; i++) { const v = (data[from + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / n)); c += v * Math.cos(w * i); s += v * Math.sin(w * i); } return Math.hypot(c, s) * 4 / n; }); }
/** A steady tone, bowed, blown or sung, repeats exactly, so its partials are whole multiples. The player is a little high or low and has a vibrato, which moves the measured places: find his real first tone, and put each partial on its number. */
export function steady(parts) {
  const row = parts.filter(p => p.ratio > .75), loud = row.filter(p => p.a > .05), g = loud.reduce((s, p) => s + p.a * p.ratio / Math.round(p.ratio), 0) / loud.reduce((s, p) => s + p.a, 0) || 1, out = new Map();
  for (const p of row) { const k = Math.round(p.ratio / g); if (k && Math.abs(p.ratio / g - k) < .25 && !(out.get(k)?.a > p.a)) out.set(k, { ...p, ratio: k }); } return [...out.values()].sort((a, b) => a.ratio - b.ratio);
}
/** What a row of partials teaches: a kind, and the numbers for its sentence. parts: from partialsOf() or steady(). */
export function lesson(parts) {
  const heard = parts.filter(p => p.ratio > .75 || p.a > .05), near = p => Math.max(1, Math.round(p.ratio)), off = heard.filter(p => p.a > .05 && Math.abs(p.ratio - near(p)) > .07), at = k => heard.find(p => !off.includes(p) && p.ratio > .75 && near(p) === k)?.a || 0, mean = l => Math.sqrt(l.reduce((s, a) => s + a * a, 0) / l.length), top = heard.reduce((a, b) => (b.a > a.a ? b : a)), strong = heard.filter(p => p.a > .1).length;
  if (off.length && off.every(p => near(p) > 4 && p.ratio > near(p) && p.ratio / near(p) < 1.05)) { const p = off.at(-1); return { kind: 'stiff', k: near(p), ratio: p.ratio }; } // a stiff string: the higher, the more too sharp
  if (off.length > 1 || (off.length && off[0].a > .2)) return { kind: 'free', off: off.map(p => p.ratio) };
  const o = mean([3, 5, 7].map(at)), e = mean([2, 4, 6].map(at)); if (o > .1 && o > 4 * e && at(2) < .2 * Math.max(at(1), at(3))) return { kind: 'odd', times: o / Math.max(e, .001), later: heard.some(p => near(p) > 7 && near(p) % 2 === 0 && p.a > .3 * o) /* higher up the even ones come back, as in a real clarinet */ };
  if (strong <= 1) return { kind: 'pure' }; if (at(1) < .5) return { kind: 'high', lead: near(top) }; return { kind: strong >= 5 ? 'rich' : 'soft', strong };
}
