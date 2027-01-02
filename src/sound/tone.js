// The arithmetic behind the calculated voices of strings, tubes and singers. No browser code and no imports, so that node can test it.
// A tone that lasts is a sum of harmonics whose strength changes all the time. All its slow changes fit a whole number of times into the loop, so the loop has no seam.
// Spectra are given as numbers in dB over frequency. Most of them were measured on free recordings of real instruments, see tools/sound/acoustic.json.

export const lin = d => 10 ** (d / 20);
export const mix = (a, b, x) => a + (b - a) * x;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** From 0 to 1 without a corner at the ends. */
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
/** The key of a pitch: 69 is the A of 440 Hz, and 69.5 lies between two keys. */
export const keyOf = hz => 69 + 12 * Math.log2(hz / 440);
/** The own note that lies nearest, for an instrument with a few notes only: { note, hz }. tones: [[key, cents], ...]. */
export const nearest = (tones, hz) => { const n = keyOf(hz), far = ([k, c]) => Math.abs(k + c / 100 - n), [note, cents] = tones.reduce((a, b) => (far(b) < far(a) ? b : a)); return { note, hz: 440 * 2 ** ((note + cents / 100 - 69) / 12) }; };
/** Starts a sound from zero and ends it in silence, in place, without a corner. rise, fall: seconds. */
export function shut(data, rate, rise, fall = 0) { const a = Math.round(rise * rate), b = Math.round(fall * rate), n = data.length; for (let i = 0; i < a; i++) data[i] *= .5 - .5 * Math.cos(Math.PI * i / a); for (let i = 0; i < b; i++) data[n - 1 - i] *= Math.sin(i / b * Math.PI / 2) ** 2; return data; }
/** Random numbers from 0 to 1 that are the same each time for the same seed: a note sounds the same when it comes again. copy(): the same numbers go on from here. */
export function dice(seed, a = Math.imul(seed, 2654435761) || 1) { const roll = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; roll.copy = () => dice(0, a); return roll; }
/** One seed for dice() from some whole numbers: when only one of them is another one, the seed is another one too. */
export const seedOf = (...numbers) => numbers.reduce((s, n) => { s = Math.imul(s ^ n, 2654435761); return s ^ (s >>> 15); }, 1);
/** Random numbers around 0 with a spread of 1, nearly normal. */
const fill = (a, f) => { for (let i = 0; i < a.length; i++) a[i] = f(i); return a; };
const bell = r => () => 2 * (r() + r() + r()) - 3;
/** A curve through points: { 200: -3, 1000: 0 } gives the dB at any frequency, straight on a scale of octaves. Beyond the ends it goes on with the slope given in dB for each octave. */
export function curve(points, under = 0, over = -18) {
  const x = Object.keys(points).map(f => Math.log2(+f)), y = Object.values(points), n = x.length - 1;
  return f => { const u = Math.log2(f); if (u <= x[0]) return y[0] - (x[0] - u) * under; if (u >= x[n]) return y[n] + (u - x[n]) * over; let i = 0; while (u > x[i + 1]) i++; return mix(y[i], y[i + 1], (u - x[i]) / (x[i + 1] - x[i])); };
}
/** Small hills and valleys over frequency, as a wooden box or a room makes them: from -size to size dB, so many for each octave. */
export function hills(seed, size, each = 9) { const r = dice(seed), h = Float64Array.from({ length: 12 * each + 2 }, () => (r() + r() - 1) * size * 1.6); return f => { const u = clamp(Math.log2(f / 16), 0, 11.99) * each, i = Math.floor(u); return mix(h[i], h[i + 1], u - i); }; }

let pool = null;
/** 65536 random numbers with a normal spread, made once. */
const spread = () => pool ??= fill(new Float32Array(65536), bell(dice(99)));
const tables = new Map();
/** Fourier synthesis in place: re and im hold the spectrum and then the wave. The length is a power of two. */
export function wave(re, im) {
  const n = re.length; let t = tables.get(n); if (!t) { t = { c: fill(new Float64Array(n / 2), i => Math.cos(2 * Math.PI * i / n)), s: fill(new Float64Array(n / 2), i => Math.sin(2 * Math.PI * i / n)), at: fill(new Uint16Array(n), i => { let r = 0; for (let b = n >> 1, q = i; b; b >>= 1, q >>= 1) if (q & 1) r |= b; return r; }) }; tables.set(n, t); }
  const { c, s, at } = t; for (let i = 0; i < n; i++) { const j = at[i]; if (i < j) { const a = re[i], b = im[i]; re[i] = re[j]; im[i] = im[j]; re[j] = a; im[j] = b; } }
  for (let i = 0; i < n; i += 2) { const x = re[i + 1], y = im[i + 1]; re[i + 1] = re[i] - x; im[i + 1] = im[i] - y; re[i] += x; im[i] += y; }
  for (let h = 2; h < n; h <<= 1) stage(re, im, c, s, n, h);
}
function stage(re, im, c, s, n, h) { const step = n / h >> 1; for (let k = 0, w = 0; k < h; k++, w += step) { const u = c[w], v = s[w]; for (let a = k; a < n; a += 2 * h) { const b = a + h, p = re[b], q = im[b], x = p * u - q * v, y = p * v + q * u, r = re[a], i = im[a]; re[b] = r - x; im[b] = i - y; re[a] = r + x; im[a] = i + y; } } }

/** The loudness in LUFS of a stretch of sound, with the two filters of ITU-R BS.1770. gate: for a note that dies away. The quiet parts do not count, and a strong start counts more: the loudest 400 ms less 5.5 dB is the least result. */
export function loudness(x, rate, from = 0, to = x.length, gate = false) {
  let K = Math.tan(Math.PI * 1681.974450955533 / rate), Q = .7071752369554196; const h = 10 ** (3.999843853973347 / 20), m = h ** .4996667741545416, d = 1 + K / Q + K * K;
  const a0 = (h + m * K / Q + K * K) / d, a1 = 2 * (K * K - h) / d, a2 = (h - m * K / Q + K * K) / d, a3 = 2 * (K * K - 1) / d, a4 = (1 - K / Q + K * K) / d; K = Math.tan(Math.PI * 38.13547087602444 / rate); Q = .5003270373238773; const e = 1 + K / Q + K * K, b3 = 2 * (K * K - 1) / e, b4 = (1 - K / Q + K * K) / e;
  const step = Math.round(.1 * rate), p = []; let y1 = 0, y2 = 0, z1 = 0, z2 = 0, s = 0, n = 0;
  for (let i = from; i < to; i++) { const v = x[i], o = a0 * v + y1; y1 = a1 * v - a3 * o + y2; y2 = a2 * v - a4 * o; const u = o + z1; z1 = -2 * o - b3 * u + z2; z2 = o - b4 * u; s += u * u; if (++n === step) { p.push(s / n); s = n = 0; } }
  if (!p.length) p.push(s / Math.max(1, n)); const L = v => -.691 + 10 * Math.log10(v + 1e-12), mean = a => a.reduce((q, v) => q + v, 0) / (a.length || 1); if (!gate) return L(mean(p));
  const w = p.length < 4 ? [mean(p)] : p.slice(3).map((v, i) => (p[i] + p[i + 1] + p[i + 2] + v) / 4), top = w.filter(v => L(v) > -70), line = L(mean(top)) - 10; return Math.max(L(mean(top.filter(v => L(v) > line))), L(Math.max(...w)) - 5.5);
}
/** Brings a sound to a loudness, in place, but never its peak above .8. */
export function level(data, rate, { lufs = -20, from = 0, to = data.length, gate = false } = {}) { let top = 0; for (let i = 0; i < data.length; i++) { const a = Math.abs(data[i]); if (a > top) top = a; } const g = Math.min(10 ** ((lufs - loudness(data, rate, from, to, gate)) / 20), .8 / (top + 1e-9)); for (let i = 0; i < data.length; i++) data[i] *= g; return data; }

/** Reads one wave from a table again and again, and goes over to the next picture of the wave on the way. */
function turn(data, a, b, t, A, B, mask, phase, v, dv, gain) {
  const dm = 1 / (b - a); let m = 0;
  for (let s = a; s < b; s++) { const q = phase | 0, r = phase - q, i = q & mask, u = t[A + i] + r * (t[A + i + 1] - t[A + i]), w = t[B + i] + r * (t[B + i + 1] - t[B + i]); data[s] += gain * (u + m * (w - u)); phase += v; m += dm; v += dv; } return phase;
}
/** Adds noise around a frequency, the same in each turn of the loop. */
function air(data, rate, { db, at, q = 1 }, from, total, seed, attack, burst, burstTime) {
  const size = total - from, white = spread(), skip = seed * 7919 & 65535, w = 2 * Math.PI * Math.min(at, rate * .4) / rate, al = Math.sin(w) / 2 / q, d = 1 + al, b0 = al / d, a1 = -2 * Math.cos(w) / d, a2 = (1 - al) / d, g = lin(db) * 5.5 * Math.sqrt(q * rate / 48 / at), lean = (burst ? 6 : 1) / (attack * rate), over = Math.min(size, 6000), fall = Math.exp(-1 / rate / burstTime); // as strong as a harmonic with the same dB
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, env = 0, more = burst, j = ((-over - from) % size + size) % size;
  for (let i = -over; i < total; i++) { const x = white[(j + skip) & 65535], y = b0 * (x - x2) - a1 * y1 - a2 * y2; if (++j === size) j = 0; x2 = x1; x1 = x; y2 = y1; y1 = y; if (i >= 0) { env += lean; if (env > 1) env = 1; if (i >= from) more = 0; data[i] += y * g * env * (1 + more); more *= fall; } }
}

/**
 * A tone that lasts, with a loop.
 * strength(f, k): dB of harmonic k at the frequency f. breath(f, k): dB of the noise that comes with each harmonic, in the same scale. hiss: { db, at, q }: noise between the harmonics, around a frequency.
 * attack: seconds until the first harmonic is there. late: how much longer each higher harmonic takes, as a share. scoop: cents below the pitch at the start. burst: how many times stronger the noise is at the start, and burstTime, how long.
 * wobble: { rate, cents, db, after }: vibrato in Hz and cents, with a swell in dB, that starts after some seconds. drift: how far the pitch wanders, in cents. alive: how much each harmonic comes and goes, in dB.
 * parts: several sources that sound together: [{ cents, db, times }]. times: the pitch as a multiple. pulse: 0 to 1, how much the harmonics start together: 1 is one sharp puff of air in each period, 0 is a mix.
 * Returns { data, loop: [from, to] in seconds, hz: the pitch it has }.
 */
export function steady({ rate, hz, strength, breath = null, hiss = null, attack = .05, late = .04, scoop = 0, burst = 0, burstTime = .05, wobble = null, drift = 1.5, alive = .7, parts = [{}], pulse = .5, top = 12000, seconds = 2.4, seed = 1, lufs = -20 }) {
  const waves = Math.max(1, Math.round(hz * seconds)), size = Math.round(waves * rate / hz), long = size / rate, hop = size / Math.max(8, Math.round(long / (hz < 60 ? .032 : hz < 120 ? .024 : .017))), turns = Math.round(size / hop); // turns: pictures of the spectrum in one loop
  const lead = Math.ceil(Math.max(.25, attack * 2.6, burst ? burstTime * 6 : 0, wobble ? (wobble.after ?? .25) + .35 : 0) * rate / hop), from = Math.round(lead * hop), total = from + size, data = new Float32Array(total + 64), all = lead + turns;
  parts.forEach((p, no) => {
    const roll = dice(seed + 101 * no), f0 = Math.max(1, Math.round(waves * (p.times ?? 1) * 2 ** ((p.cents ?? 0) / 1200))) / long, K = Math.max(1, Math.floor(Math.min(top, rate * .45, 330 * f0) / f0)), N = K < 24 ? 256 : K < 56 ? 512 : K < 130 ? 1024 : 2048, gain = lin(p.db ?? 0);
    const swing = wobble?.cents ?? 0, cycles = swing || wobble?.db ? Math.max(1, Math.round((wobble.rate + (no ? (roll() - .5) * .7 : 0)) * long)) : 0, shift = no ? roll() * 6.28 : -1.57, bend = 2 ** (Math.max(20, swing) / 1200);
    const low = new Float64Array(K + 1), mid = new Float64Array(K + 1), high = new Float64Array(K + 1), puff = new Float64Array(K + 1), cos = new Float64Array(K + 1), sin = new Float64Array(K + 1), slow = [];
    for (let k = 1; k <= K; k++) {
      const f = k * f0; mid[k] = lin(strength(f, k)); low[k] = swing ? lin(strength(f / bend, k)) : mid[k]; high[k] = swing ? lin(strength(f * bend, k)) : mid[k]; puff[k] = breath ? lin(breath(f, k)) : 0;
      const a = pulse * -.045 * k * k / Math.sqrt(1 + (k / 12) ** 2) + (1 - pulse) * (roll() - .5) * 2 * Math.PI; cos[k] = Math.cos(a); sin[k] = Math.sin(a);
    }
    for (let k = 0; k < Math.min(K, 24); k++) slow.push([1 + Math.floor(roll() * 5), roll() * 6.28, 2 + Math.floor(roll() * 9), roll() * 6.28]); // each harmonic breathes in its own rhythm
    const wander = [[1, 1], [2, .8], [3, .6], [5, .4]].map(([n, a]) => [n, a * drift / 1.5, roll() * 6.28]), noise = breath ? spread() : null, skip = Math.floor(roll() * 65536);
    // The pitch and the wave at each picture.
    const cents = new Float64Array(all + 1), tables = new Float32Array((all + 1) * (N + 1)), re = new Float64Array(N), im = new Float64Array(N);
    const picture = (i, sign) => { // sign: two real waves share one Fourier synthesis, the second one turned by 90 degrees
      const j = ((i - lead) % turns + turns) % turns, t = i * hop / rate, x = 2 * Math.PI * j / turns, vib = cycles ? Math.sin(cycles * x + shift) : 0, grow = i >= lead ? 1 : clamp((t - (wobble?.after ?? .25)) / .3); let c = swing * vib * grow; for (const [n, a, q] of wander) c += a * Math.sin(n * x + q); if (i < lead && t < attack * 3) c -= scoop * Math.exp(-t / (attack * .7)); cents[i] = c;
      const up = swing ? swing * vib * grow / Math.max(20, swing) : 0, swell = wobble?.db ? lin(wobble.db * vib * grow) : 1, start = burst && i < lead ? 1 + burst * Math.exp(-Math.max(0, t) / burstTime) * clamp(t / .012) : 1;
      for (let k = 1; k <= K; k++) {
        let a = up > 0 ? mid[k] + up * (high[k] - mid[k]) : up < 0 ? mid[k] - up * (low[k] - mid[k]) : mid[k], n = puff[k] * start; if (k <= slow.length) { const s = slow[k - 1]; a *= 1 + alive * .115 * (.6 * Math.sin(s[0] * x + s[1]) + .5 * Math.sin(s[2] * x + s[3])); } a *= swell;
        if (i < lead) { const q = clamp(t / Math.min(attack * (1 + late * (k - 1)), lead * hop / rate * .9)); a *= q * q * (3 - 2 * q); n *= clamp(t / (burst ? .012 : attack)); }
        let R = a * cos[k], I = a * sin[k]; if (noise) { const o = skip + 2 * (j * K + k); R += n * noise[o & 65535]; I += n * noise[(o + 1) & 65535]; }
        if (sign) { re[k] -= I; im[k] += R; re[N - k] += I; im[N - k] += R; } else { re[k] += R; im[k] += I; re[N - k] += R; im[N - k] -= I; }
      }
    };
    for (let i = 0; i < all; i += 2) { re.fill(0); im.fill(0); picture(i, 0); if (i + 1 < all) picture(i + 1, 1); wave(re, im); const a = i * (N + 1), b = a + N + 1; for (let n = 0; n < N; n++) { tables[a + n] = re[n]; tables[b + n] = im[n]; } tables[a + N] = re[0]; tables[b + N] = im[0]; }
    tables.copyWithin(all * (N + 1), lead * (N + 1), (lead + 1) * (N + 1)); cents[all] = cents[lead]; const inc = Float64Array.from(cents, c => 2 ** (c / 1200)); let sum = 0; // of all steps in the loop: it must be a whole number of waves
    const edge = i => Math.min(total, Math.round(i * hop)); for (let i = lead; i < all; i++) { const n = edge(i + 1) - edge(i); sum += n * inc[i] + (inc[i + 1] - inc[i]) * (n - 1) / 2; } for (let i = 0; i <= all; i++) inc[i] *= Math.round(f0 * long) * N / sum;
    let phase = 0; const mask = N - 1;
    for (let i = 0; i < all; i++) {
      const a = edge(i), b = edge(i + 1), n = b - a, A = i * (N + 1), B = A + N + 1; phase = turn(data, a, b, tables, A, B, mask, phase, inc[i], (inc[i + 1] - inc[i]) / n, gain) % N;
    }
  });
  if (hiss) air(data, rate, hiss, from, total, seed + 7, attack, burst, burstTime);
  for (let i = 0; i < 64; i++) data[total + i] = data[from + i]; level(data, rate, { lufs, from, to: Math.min(total, from + rate) }); return { data, loop: [from / rate, total / rate], hz: waves / long };
}

/** Four swings that die away, added to data. Each new value comes from the two before it. */
function four(data, from, m, c0, c1, c2, c3, d0, d1, d2, d3, y0, y1, y2, y3, z0, z1, z2, z3) {
  for (let s = from, end = from + m; s < end; s++) { const a = c0 * y0 - d0 * z0, b = c1 * y1 - d1 * z1, c = c2 * y2 - d2 * z2, d = c3 * y3 - d3 * z3; z0 = y0; y0 = a; z1 = y1; y1 = b; z2 = y2; y2 = c; z3 = y3; y3 = d; data[s] += a + b + c + d; }
}
/**
 * Tones that die away: a sum of partials { hz, db, t60, phase, at }, each one a decaying swing. t60: seconds until it is 60 dB weaker. at: seconds until it starts.
 * Partials below 5.5 kHz are calculated at half of the rate and doubled at the end. Quiet partials end early. work: the most steps for one note; when it is not enough, the quietest parts go.
 */
export function ringing(partials, rate, seconds, floor = -62, work = 2.6e6) {
  const n = Math.round(seconds * rate), data = new Float32Array(n), slow = new Float32Array((n >> 1) + 4), top = Math.max(...partials.map(p => p.db)); let list, sum;
  do {
    list = []; sum = 0; for (const p of partials) if (p.hz < rate * .45 && p.db > top + floor) { const half = p.hz < 5500 ? 1 : 0, r = rate / (1 + half), from = Math.round((p.at ?? 0) * r), m = Math.min(Math.floor(n / (1 + half)) - from, Math.ceil(r * p.t60 * (p.db - top - floor + 6) / 60)); if (m < 1) continue; sum += m; list.push({ hz: p.hz, db: p.db, t60: p.t60, phase: p.phase ?? 0, half, from, n: m }); } floor += 3;
  } while (sum > work && floor < -30);
  list.sort((a, b) => a.half - b.half || a.from - b.from || a.n - b.n); const C = new Float64Array(4), D = new Float64Array(4), Y = new Float64Array(4), Z = new Float64Array(4);
  for (let i = 0; i < list.length;) {
    let m = 0; const { from, half } = list[i], own = rate / (1 + half); C.fill(0); D.fill(0); Y.fill(0); Z.fill(0);
    for (let j = 0; j < 4 && i < list.length && list[i].from === from && list[i].half === half; j++, i++) { const p = list[i], w = 2 * Math.PI * p.hz / own, r = 10 ** (-3 / (p.t60 * own)), a = lin(p.db); C[j] = 2 * r * Math.cos(w); D[j] = r * r; Y[j] = a * Math.sin(p.phase - w) / r; Z[j] = a * Math.sin(p.phase - 2 * w) / (r * r); m = Math.max(m, p.n); }
    four(half ? slow : data, from, m, C[0], C[1], C[2], C[3], D[0], D[1], D[2], D[3], Y[0], Y[1], Y[2], Y[3], Z[0], Z[1], Z[2], Z[3]);
  }
  double(slow, data); return data;
}
/** Adds a sound of half of the rate: each value, and between two of them one from the four around it. */
function double(slow, data) { let a = 0, b = slow[0], c = slow[1]; for (let i = 0, k = 0; k < data.length - 1; i++, k += 2) { const d = slow[i + 2]; data[k] += b; data[k + 1] += .5625 * (b + c) - .0625 * (a + d); a = b; b = c; c = d; } }
/** A short noise, as a finger, a quill or a hammer makes it: adds it to data. db, at: the middle frequency, q, time: seconds until it is 60 dB weaker. */
export function tap(data, rate, { db, at, q = 1, time = .02, from = 0, seed = 1 }) {
  const r = dice(seed), w = 2 * Math.PI * Math.min(at, rate * .4) / rate, al = Math.sin(w) / 2 / q, d = 1 + al, b0 = al / d, a1 = -2 * Math.cos(w) / d, a2 = (1 - al) / d, g = lin(db) * 10 * Math.sqrt(q * rate / 48 / at), o = Math.round(from * rate), n = Math.min(data.length - o, Math.round(time * 1.2 * rate)), fall = 10 ** (-3 / (time * rate)); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, e = 1;
  for (let i = 0; i < n; i++) { const x = r() - .5, y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; data[o + i] += y * g * e * Math.min(1, i / 40); e *= fall; } return data;
}
