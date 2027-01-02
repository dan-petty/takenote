// A singer keeps his vowel while his pitch moves: the folds open more often, and the mouth stays as it is. A recording that plays faster moves both, like a tape. Here each wave of the recording is taken out by itself, at its own speed, and the pitch is only how close the waves stand.
// The way is TD-PSOLA: E. Moulines and F. Charpentier, Pitch-synchronous waveform processing techniques, Speech Communication 9, 1990, https://doi.org/10.1016/0167-6393(90)90021-Z. It is for one voice: a choir has no wave of its own. No browser code, so that node can test it.
import { HALF, kernel, read, TAPS } from './sinc.js';

export const EVERY = 240 /* samples between two looks at a recording */; const D = 16, BOX = .016 /* seconds, about */, MANY = 8 /* waves at most: a soprano moves by 100 cents to both sides, and with more waves she gets lost */, ONE = .8 /* so much alike are two waves that stand together, or it is not one voice */, SOME = 48 /* waves that are looked at for that */, NEAR = 4 /* samples around the place of a wave */, TREMBLE = 1 /* of the small irregular steps that a throat has from wave to wave: a voice without them sounds like a machine */, CALM = .04 /* seconds around a wave: what is slower than that is vibrato */, HOLD = .98 /* of what a wave lies beside its place counts for the next one: so nothing adds up */;
/**
 * A recording turned back by hz, the pitch that it should have: what still turns is how its pitch moves. Returns { x, y, e }: the fundamental, as the two sides of an angle, and the strength, at each EVERYth sample.
 * It looks through two boxes of whole waves, one behind the other, so that the other harmonics go away. most: so many waves in a box.
 */
export function turned(data, to, hz, rate, most = Infinity) {
  const end = Math.min(data.length - TAPS, Math.ceil(to) + EVERY), P = Math.ceil(end / EVERY) + 1, M = Math.floor(end / D), w = 2 * Math.PI * hz / rate, c = Math.cos(2 * w), s = Math.sin(2 * w), sums = [0, 1, 2].map(() => new Float64Array(M + 2)), [x, y, e] = sums, n = Math.round(Math.min(most, Math.ceil(BOX * hz)) / hz * rate / D);
  // Each second sample is enough. The list has the sums of the sums, so that two boxes, one behind the other, cost the same for each width.
  for (let m = 0, p = 0, q = 0, r = 0; m <= M; m++) { x[m + 1] = x[m] + p; y[m + 1] = y[m] + q; e[m + 1] = e[m] + r; let u = Math.cos(w * m * D), v = Math.sin(w * m * D); for (let i = m * D + HALF, to = Math.min(i + D, data.length); i < to; i += 2) { const d = data[i]; p += d * u; q -= d * v; r += d * d; const t = u * c - v * s; v = u * s + v * c; u = t; } }
  const boxes = l => { const at = i => (i <= 0 ? 0 : i <= M + 1 ? l[i] : l[M + 1] + (i - M - 1) * (l[M + 1] - l[M])), out = new Float64Array(P); for (let k = 0; k < P; k++) { const m = k * EVERY / D + 1; out[k] = at(m + n) - 2 * at(m) + at(m - n); } return out; }; return { x: boxes(x), y: boxes(y), e: boxes(e) };
}

const known = new WeakMap();
/** Where the waves of a recording stand, or null when it is not one voice: { at: [sample, ...], shy: samples that each one trembles, most: the longest one, same: 0 to 1, how much two neighbors are alike }. data: from padded(). loop: in samples. hz: its pitch. Found once for each recording. */
export function waves({ data, loop }, hz, rate) { if (!known.has(data)) known.set(data, find(data, loop[1], hz, rate)); return known.get(data); }
function find(data, to, hz, rate) {
  const { x, y } = turned(data, to, hz, rate, MANY), P = x.length, T = rate / hz, w = 2 * Math.PI / T, turn = new Float64Array(P); let top = 0, a = -1, b = -1; for (let k = 0; k < P; k++) top = Math.max(top, x[k] ** 2 + y[k] ** 2);
  for (let k = 0; k < P; k++) { if (x[k] ** 2 + y[k] ** 2 < .003 * top) { if (a < 0) continue; break; } const v = Math.atan2(y[k], x[k]); if (a < 0) a = k; turn[k] = k > a ? v + 2 * Math.PI * Math.round((turn[k - 1] - v) / 2 / Math.PI) : v; b = k; } if (b - a < 4) return null; // where the voice sounds
  // A smooth line through the angles: each corner in it would be a step in the pitch. Outside it goes on straight.
  const lean = k => (k <= a ? turn[a + 1] - turn[a] : k >= b ? turn[b] - turn[b - 1] : (turn[k + 1] - turn[k - 1]) / 2), angle = i => { const q = i / EVERY; if (q <= a) return w * i + turn[a] + (q - a) * Math.max(-.2 * w * EVERY, Math.min(.2 * w * EVERY, lean(a))); if (q >= b) return w * i + turn[b] + (q - b) * lean(b); const k = Math.floor(q), u = q - k, v = 1 - u; return w * i + v * v * ((1 + 2 * u) * turn[k] + u * lean(k)) + u * u * ((1 + 2 * v) * turn[k + 1] - v * lean(k + 1)); };
  // The middle of a wave is where its strength is, so that the window takes nothing from it.
  const mid = Math.round(Math.max(a * EVERY + T, Math.min(to, b * EVERY) - SOME * T)), last = Math.min(Math.round(to), mid + Math.round(SOME * T)); let p = 0, q = 0; for (let i = mid; i < last; i += 5) { const e = data[HALF + i] ** 2, v = angle(i); p += e * Math.cos(v); q += e * Math.sin(v); } const own = Math.atan2(q, p);
  const at = [], end = data.length - TAPS - 1; for (let j = Math.ceil((angle(0) - own) / 2 / Math.PI), i = 0; ; j++) { for (let n = 0; n < 2; n++) i += (own + 2 * Math.PI * j - angle(i)) / w; if (i > end) break; if (i >= 0 && i > (at.at(-1) ?? -1)) at.push(i); i += T; }
  // The angle is that of some waves together. Each wave has its own place beside it, where it fits best to the last one: without this the folds would tremble a little each time a wave comes twice or is left out.
  const h = T >> 1; for (let k = 1, off = 0; k < at.length; k++) {
    const u = Math.round(at[k - 1]), v = Math.round(at[k] + off), fits = [], fit = d => { if (fits[d + NEAR] === undefined) { let s = 0, e = 1e-20, f = 1e-20; for (let i = HALF - h; i < HALF + h; i += 3) { const g = data[u + i], q = data[v + d + i]; s += g * q; e += g * g; f += q * q; } fits[d + NEAR] = s / Math.sqrt(e * f); } return fits[d + NEAR]; };
    if (u >= h && v + h + NEAR <= end) { let d = 0; for (const way of [1, -1]) while (Math.abs(d + way) < NEAR && fit(d + way) > fit(d)) d += way; const l = fit(d - 1), m = fit(d), r = fit(d + 1); if (m > ONE) off = v + d + (l > m || r > m ? 0 : (l - r) / (2 * (l - 2 * m + r) || 1)) - (u - at[k - 1]) - at[k]; } at[k] += off *= HOLD;
  }
  // What is quicker than a vibrato: how far each wave stands from a smooth line through the waves around it, a parabola of Savitzky and Golay.
  const wide = Math.max(3, Math.round(CALM * hz)), shy = Float32Array.from(at, (v, k) => { const m = Math.min(wide, k, at.length - 1 - k); if (m < 3) return 0; let s = 0; for (let j = -m; j <= m; j++) s += (3 * m * m + 3 * m - 1 - 5 * j * j) * (at[k + j] - v); return -TREMBLE * 3 * s / ((2 * m - 1) * (2 * m + 1) * (2 * m + 3)); });
  let most = 0, same = 0, all = 0; for (let k = 1; k < at.length; k++) most = Math.max(most, at[k] - at[k - 1]); for (let k = at.findIndex(v => v >= mid) + 1, n = 0; k < at.length && at[k] + T / 2 < last; k++, n++) { const u = Math.round(at[k - 1]), v = Math.round(at[k]), h = T >> 1; let s = 0, e = 1e-20, f = 1e-20; for (let i = -h; i < h; i += 3) { const g = data[HALF + u + i], d = data[HALF + v + i]; s += g * d; e += g * g; f += d * d; } same += s / Math.sqrt(e * f); all++; }
  return at.length > 8 && same > ONE * all ? { at: Float64Array.from(at), shy, most, same: same / all } : null;
}

const LONG = 4096, wave = new Float32Array(LONG), nearest = (at, place) => { let a = 1, b = at.length - 2; while (a < b) { const m = (a + b) >> 1; if (at[m] < place) a = m + 1; else b = m; } return a > 1 && place - at[a - 1] < at[a] - place ? a - 1 : a; };
/**
 * Adds one wave of the recording to `to`, a ring whose length is a power of two: its middle comes to sample n there, also between two samples. There is nothing before sample 0. data: from padded(). place: where in the recording; the nearest wave counts. T: samples to the next one. loud: a gain.
 * The window goes from the wave before to the wave after, so where the pitch is that of the recording all of them together are the recording again.
 */
export function lay(data, { at, shy }, place, n, T, loud, to) {
  const a = nearest(at, place); n += shy[a];
  const mid = at[a], l = mid - at[a - 1], r = at[a + 1] - mid, from = Math.max(0, Math.ceil(n - l)), top = Math.max(from, Math.ceil(n)), end = Math.min(Math.floor(n + r) + 1, from + LONG), first = mid + from - n, i0 = Math.floor(first), g = loud * T / (l + r), mask = to.length - 1; read(data, i0 + 1, first - i0, 1, 0, wave, 0, end - from, kernel(1));
  for (const [i, j, w] of [[from, top, Math.PI / l], [top, end, Math.PI / r]]) { const c = 2 * Math.cos(w); let x = Math.cos(w * (i - n)), y = Math.cos(w * (i - 1 - n)); for (let k = i; k < j; k++) { to[k & mask] += g * (1 + x) * wave[k - from]; const z = c * x - y; y = x; x = z; } } // each cosine from the two before it
}
/** How many samples later the waves of b have to stand, so that they fit best to those of a: at most a quarter of a wave to both sides. a, b: { data, all: from waves(), p: where in the recording }. The same vowel at another place, and with another pitch, has its strongest point at another part of the wave: middle on middle they would take half of the sound from each other. */
export function fitting(a, b, T) {
  const M = Math.ceil(2 * Math.max(a.all.most, b.all.most)), size = 2 ** Math.ceil(Math.log2(2 * M)), [x, y] = [a, b].map(v => { const ring = new Float32Array(size); lay(v.data, v.all, v.p, M, T, 1, ring); return ring; }), H = T >> 1, Q = T >> 2, score = (d, each) => { let s = 0, e = 1e-20; for (let i = M - H; i < M + H; i += each) { s += x[i] * y[i - d]; e += y[i - d] ** 2; } return s / Math.sqrt(e); };
  let best = 0, top = -Infinity; const look = (from, to, step, each) => { for (let d = from; d <= to; d += step) { const s = score(d, each); if (s > top) { top = s; best = d; } } }; look(-Q, Q, 4, 3); top = -Infinity; look(best - 3, best + 3, 1, 1); return best;
}
const PLACES = 6, LIFT = 4; // dB
/** How much louder the waves have to be when they stand T samples from each other, so that the note is as strong as its recording: a gain, found once for each T. Closer waves have fewer harmonics in the vowel, and those lie at other places of it: without this a note is up to 4 dB softer than the same one from another recording. loop: in samples. */
export function lift(data, all, [from, to], T) {
  const known = (all.lifts ??= new Map()); if (known.has(T)) return known.get(T); const size = 2 ** Math.ceil(Math.log2(6 * all.most + 4 * T)), mid = size / 2;
  const power = (p, T) => { const ring = new Float32Array(size), n = Math.ceil(all.most / T + .5), a = Math.round(mid - T / 2), b = Math.round(mid + T / 2); for (let j = -n; j <= n; j++) lay(data, all, p, mid + j * T, T, 1, ring); let s = 0; for (let i = a; i < b; i++) s += ring[i] ** 2; return s / (b - a); };
  let own = 1e-20, now = 1e-20; for (let k = 0; k < PLACES; k++) { const p = from + (to - from) * (k + .5) / PLACES, a = nearest(all.at, p); own += power(p, (all.at[a + 1] - all.at[a - 1]) / 2); now += power(p, T); } const most = 10 ** (LIFT / 20), g = Math.min(most, Math.max(1 / most, Math.sqrt(own / now))); known.set(T, g); return g;
}
