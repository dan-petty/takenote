// Calculated voices of strings of the whole world, second part: fiddles with a skin, a horn or strings of horsehair, bows at the mouth, and lutes and zithers whose strings come in bundles, hum along, or bend. Pure arithmetic, so that node can test it.
// A bowed note is a saw that a body filters, see rubbed(). A plucked one is a sum of partials that fade, see course(). The numbers of the bodies come with each instrument from tools/sound/world-strings-2.json. Many of them were measured on free recordings.
import { recipe } from './acoustic.js';
import { bent } from './sinc.js';
import { box, finger, MADE, plucked } from './strings.js';
import { clamp, curve, dice, hills, keyOf, level, lin, mix, ringing, shut, smooth, tap, wave } from './tone.js';
import { strung } from './world-strings-1.js';

// ---- Bows ----
// A bowed string sticks to the hair and slips: that is a saw. The body behind it is a filter with many sharp hills and holes. Both are calculated here at half of the rate, for there is hardly anything above 10 kHz, and doubled at the end.
const SPAN = 4096, TAIL = 1024 /* samples at half of the rate: the window of a filter, and how long a body rings on in it */, forms = new Map();
/** Fourier analysis in place: the way back of wave(). */
const spectrum = (re, im) => wave(im, re);
/**
 * What a body does to its string, as the spectrum of a filter: { re, im, db }. out(f): dB in broad bands, as one measures them. Between the bands a body has many sharp hills and holes, each: how many in an octave, q: how sharp, deep: how much of them. When the pitch moves, each harmonic climbs up and down there: so a bowed tone lives.
 * The filter has the shortest answer that these dB allow, so the tone speaks as fast as the body can. The last ones stay in memory.
 */
function form(rate, key, out, { each = 9, q = [12, 32], deep = .8, seed = 1 } = {}) {
  const old = forms.get(key); if (old) return old; const n = SPAN / 2, step = rate / SPAN, roll = dice(seed * 51 + 3), a = new Float64Array(n + 1), b = new Float64Array(n + 1), sum = new Float64Array(n + 2), re = new Float64Array(SPAN), im = new Float64Array(SPAN), db = new Float64Array(n + 1);
  for (let m = 0; m < 7.6 * each; m++) { const f0 = 55 * 2 ** ((m + .9 * roll()) / each), sharp = mix(...q, roll()), s = (roll() < .5 ? -1 : 1) * (.5 + roll()); for (let i = Math.max(1, Math.floor(f0 / 3 / step)), to = Math.min(n, f0 * 3 / step); i <= to; i++) { const x = sharp * (i * step / f0 - f0 / i / step), d = s / (1 + x * x); a[i] += d; b[i] -= d * x; } }
  for (let i = 1; i <= n; i++) { db[i] = 10 * Math.log10(a[i] ** 2 + b[i] ** 2 + 1e-3); sum[i + 1] = sum[i] + db[i]; }
  for (let i = 1; i <= n; i++) { const from = Math.max(1, Math.floor(i / 1.19)), to = Math.min(n, Math.ceil(i * 1.19)); a[i] = out(i * step) + deep * clamp(db[i] - (sum[to + 1] - sum[from]) / (to + 1 - from), -13, 8); } a[0] = a[1]; db.set(a);
  for (let i = 0; i <= n; i++) re[i] = re[(SPAN - i) % SPAN] = db[i] * Math.LN10 / 20 / SPAN; wave(re, im); im.fill(0); for (let i = 1; i < n; i++) { re[i] *= 2; re[SPAN - i] = 0; } spectrum(re, im); // the filter with these dB and nothing before its start
  for (let i = 0; i < SPAN; i++) { const g = Math.exp(re[i]) / SPAN, w = im[i]; re[i] = g * Math.cos(w); im[i] = g * Math.sin(w); } wave(re, im); im.fill(0); for (let i = 0; i < SPAN; i++) re[i] = i >= TAIL ? 0 : re[i] * (i < TAIL / 2 ? 1 : Math.cos((i - TAIL / 2) / TAIL * Math.PI) ** 2); spectrum(re, im);
  for (let i = 0; i < SPAN; i++) { re[i] /= SPAN; im[i] /= SPAN; } if (forms.size > 23) forms.delete(forms.keys().next().value); const f = { re, im, db }; forms.set(key, f); return f;
}
/** Sends a sound through a filter from form(), in place. x has TAIL samples of silence before its start and a multiple of SPAN - TAIL behind them. Two blocks share one Fourier analysis. */
function through(x, { re: a, im: b }) {
  const hop = SPAN - TAIL, re = new Float64Array(SPAN), im = new Float64Array(SPAN), old = x.slice(), last = x.length - SPAN; for (let s = 0; s <= last; s += 2 * hop) {
    const two = s + hop <= last; for (let i = 0; i < SPAN; i++) re[i] = old[s + i]; if (two) for (let i = 0; i < SPAN; i++) im[i] = old[s + hop + i]; else im.fill(0); spectrum(re, im); for (let i = 0; i < SPAN; i++) { const u = re[i], v = im[i], c = a[i], d = b[i]; re[i] = u * c - v * d; im[i] = u * d + v * c; } wave(re, im);
    for (let i = TAIL; i < SPAN; i++) x[s + i] = re[i]; if (two) for (let i = TAIL; i < SPAN; i++) x[s + hop + i] = im[i];
  } return x;
}
/** A sound behind a body, see form(): more holds its hills. Here it is calculated at the rate of the sound itself. */
export function bodied(x, rate, out, more = {}) { const hop = SPAN - TAIL, y = new Float32Array(TAIL + Math.ceil(x.length / hop) * hop); y.set(x, TAIL); return through(y, form(rate, JSON.stringify([rate, out, more]), curve(out, 14, -14), more)).slice(TAIL, TAIL + x.length); }
const BETWEEN = (() => { const v = Array.from({ length: 11 }, (_, j) => { const u = j + .5, w = Math.PI * u / 11.5; return Math.sin(Math.PI * u) / u * (.42 + .5 * Math.cos(w) + .08 * Math.cos(2 * w)); }), sum = 2 * v.reduce((a, b) => a + b); return v.map(a => a / sum); })();
/** Twice as many samples: each second one lies between two old ones and comes from the 22 around it. Up to 10 kHz nothing is lost, and what folds back is 70 dB below. */
export function twice(x, from, n) { const y = new Float32Array(2 * n), [a, b, c, d, e, f, g, h, k, l, m] = BETWEEN; for (let i = 0, j = from; i < 2 * n; i += 2, j++) { y[i] = x[j]; y[i + 1] = a * (x[j] + x[j + 1]) + b * (x[j - 1] + x[j + 2]) + c * (x[j - 2] + x[j + 3]) + d * (x[j - 3] + x[j + 4]) + e * (x[j - 4] + x[j + 5]) + f * (x[j - 5] + x[j + 6]) + g * (x[j - 6] + x[j + 7]) + h * (x[j - 7] + x[j + 8]) + k * (x[j - 8] + x[j + 9]) + l * (x[j - 9] + x[j + 10]) + m * (x[j - 10] + x[j + 11]); } return y; }
/** A loop repeats its slow swell again and again, and one hears a pump. This takes away what is more than about half a dB, and leaves what is quicker than a third of a second. from, size: the loop in samples. In place. */
function calm(x, rate, from, size) {
  const N = Math.max(8, Math.round(size / rate / .05)), db = new Float64Array(N), W = 3, edge = k => from + Math.round(k * size / N), a1 = 1 - Math.exp(-2 * Math.PI * 1500 / rate); let low = 0; const e = Float64Array.from({ length: N }, (_, k) => { let s = 0; const a = edge(k), b = edge(k + 1); for (let i = a; i < b; i++) { low += a1 * (x[i] - low); const v = 1.58 * x[i] - .58 * low; s += v * v; } return s / (b - a); }); // the ear hears what is above 1500 Hz 4 dB louder
  for (let k = 0; k < N; k++) { let s = 0; for (let j = -W; j <= W; j++) s += e[(k + j + N) % N] * Math.cos(Math.PI * j / (2 * W + 2)) ** 2; db[k] = 10 * Math.log10(s + 1e-12); } const mean = db.reduce((a, b) => a + b) / N, g = db.map(v => lin(.6 * Math.tanh((v - mean) / .6) - (v - mean)));
  const half = Math.round(size / N / 2); for (let k = -Math.ceil(from / size * N) - 1, end = 0; end < x.length; k++) { const a = edge(k) + half, b = edge(k + 1) + half, u = g[((k % N) + N) % N], d = (g[(((k + 1) % N) + N) % N] - u) / (b - a); end = Math.min(x.length, b); for (let i = Math.max(0, a); i < end; i++) x[i] *= u + (i - a) * d; } return x;
}

/** Where to join a loop: the place in so many samples behind from that has no sharp corner beside it. Such a corner belongs to the string, but a join is better far from it. */
function calmest(x, from, many) { let best = 0, least = Infinity; for (let o = 0; o < many; o += 24) { let t = 0; for (let i = from + o - 64; i < from + o + 64; i++) t = Math.max(t, Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3])); if (t < least) { least = t; best = o; } } return best; }

let white = null;
/** 65536 random numbers with a spread of 1, made once. */
const noises = () => { if (!white) { const r = dice(77); white = Float32Array.from({ length: 65536 }, () => (r() + r() + r() - 1.5) * 2); } return white; };
/** A slow curve around 0 that goes a whole number of times into the loop, with a spread of about 1. x: 0 to 1, the place in the loop. */
const ways = (roll, list) => { const all = list.map(n => [2 * Math.PI * n, Math.sqrt(2 / list.length) * (.6 + .8 * roll()), roll() * 6.28]); return x => { let s = 0; for (const [w, a, p] of all) s += a * Math.sin(w * x + p); return s; }; };
/** Quick, small trembling around 0 with a spread of 1: so many new values in the loop, and a straight line between two of them. */
const tremble = (roll, many) => { const v = Float64Array.from({ length: many }, () => (roll() + roll() + roll() - 1.5) * 2.4); return x => { const u = x * many, i = Math.floor(u) % many; return mix(v[i], v[(i + 1) % many], u - Math.floor(u)); }; };

/** How a harmonic moves against the whole tone, in dB with a spread of 1, for so many steps of a loop: as much in each octave from 2 to 16 Hz. */
function stirred(out, roll) { const n = out.length; out.fill(0); for (const [w, g] of [[6, 1.6], [2, 1.8], [1, 2.2]]) { const m = Math.round(n / w), v = Float64Array.from({ length: m + 1 }, () => (roll() + roll() + roll() - 1.5) * g); v[m] = v[0]; for (let i = 0; i < n; i++) { const u = i * m / n, k = u | 0; out[i] += mix(v[k], v[k + 1], u - k); } } return out; }
/**
 * A string under a bow or a stick: { data, loop }. No turn of its saw is like the one before: the pitch trembles, the vibrato is never twice the same, and the bow wanders and presses more or less.
 * strings: [{ hz, db }], one or two that sound together. strength(f, k): dB of harmonic k before the body. body: from form() for half of the rate. rasp: dB of the breath of the hair, all of it against all of the tone. bare: without this breath.
 * attack: seconds until the string swings with all its strength. scoop: cents that it is too low at first. rough: how much the first turns differ from the later ones, 0 to 1. wobble: { rate, cents, db, after }: vibrato. drift, shake: cents of the slow and of the quick changes of the pitch. alive: how much each harmonic comes and goes, see stirred(). sway: dB of the slow changes, turns: how often in a second the bow goes back, with a dip in dB.
 */
function rubbed({ rate: full, strings, strength, body, rasp = -24, bare = false, attack = .09, scoop = 12, rough = .7, wobble = null, drift = 4, shake = 3, alive = 1.2, sway = .5, turns = 0, dip = 0, seconds = 3, top = 10400, seed = 1, lufs = -20 }) {
  const rate = full / 2, waves = Math.round(strings[0].hz * seconds), size = 4 * Math.round(waves * rate / strings[0].hz / 4) /* woken() needs an eighth of the loop */, long = size / rate, after = wobble?.after ?? .3, from = Math.round(Math.max(.3, attack * 3.2, wobble ? after + .36 : 0) * rate), spare = Math.round(.012 * rate), total = from + size + TAIL + spare + 48, states = 2 * Math.max(8, Math.round(long * 12)) /* 24 pictures of the wave in a second */, hops = states * Math.round(size / 56 / states), lead = Math.ceil(from / size * hops) + 1, all = hops + Math.ceil((TAIL + spare + 48) / size * hops) + 1, hop = SPAN - TAIL, x = new Float32Array(TAIL + Math.ceil(total / hop) * hop), half = rate / SPAN;
  const roll = dice(seed + 7), loud = ways(roll, [1, 2, 3]), quick = tremble(roll, Math.round(36 * long)), marks = Array.from({ length: Math.round(turns * long) }, (_, i, a) => (i + .5 + (roll() - .5) * .36) / Math.round(turns * long)), edge = i => Math.min(total, Math.max(0, from + Math.round(i * size / hops))), at = i => (((i % hops) + hops) % hops) / hops, time = i => edge(i) / rate; let power = 0;
  strings.forEach(({ hz, db: less = 0 }, no) => {
    const own = no ? Math.round(waves * hz / strings[0].hz) : waves, r = dice(seed + 101 * no + 1), K = Math.max(1, Math.floor(Math.min(top, rate * .44) / hz)), N = K < 60 ? 1024 : K < 130 ? 2048 : 4096, T = new Float32Array((states + 1) * (N + 1)), re = new Float64Array(N), im = new Float64Array(N), lean = Float64Array.from({ length: K + 1 }, () => (r() - .5) * 1.4 - Math.PI / 2), base = Float64Array.from({ length: K + 1 }, (_, k) => (k ? strength(k * hz, k) + less : 0)), high = base.map((_, k) => clamp(Math.log2(k * hz / 900), 0, 2)), moves = Array.from({ length: K + 1 }, (_, k) => { const w = alive * (.3 + .65 * clamp(Math.log2(k * hz / 500), 0, Math.min(2.4, Math.log2(2 * k)))); const way = stirred(new Float64Array(states), r).map(v => v * w), more = 10 * Math.log10(way.reduce((s, v) => s + 10 ** (v / 10), 0) / states); return way.map(v => v - more); /* it keeps its power: without this all bows get sharper */ }), leans = stirred(new Float64Array(states), r);
    for (let k = 1; k <= K; k++) power += lin(2 * (base[k] + body.db[Math.min(SPAN / 2, Math.round(k * hz / half))])) / 2;
    for (let j = 0; j <= states; j += 2) { // the wave at some places of the loop, and at last the one of the start: two of them share a Fourier synthesis
      re.fill(0); im.fill(0); for (const s of [0, 1]) { if (j + s > states) break; const first = j + s === states, tilt = first ? -3 : .8 * leans[j + s]; for (let k = 1; k <= K; k++) { const a = .5 * lin(base[k] + (first ? (r() + r() + r() - 1.5) * 10 * rough : moves[k][j + s]) + tilt * high[k]), p = lean[k] + (first ? (r() - .5) * 5 * rough : .115 * moves[k][(j + s + 5) % states]), R = a * Math.cos(p), I = a * Math.sin(p); if (s) { re[k] -= I; im[k] += R; re[N - k] += I; im[N - k] += R; } else { re[k] += R; im[k] += I; re[N - k] += R; im[N - k] -= I; } } }
      wave(re, im); const a = j * (N + 1), b = a + N + 1; for (let i = 0; i < N; i++) { T[a + i] = re[i]; if (j < states) T[b + i] = im[i]; } T[a + N] = re[0]; if (j < states) T[b + N] = im[0];
    }
    // The pitch and the strength at each edge of a short piece, with straight lines between them. All pieces of the loop together hold a whole number of waves.
    const slow = ways(r, [1, 2, 3, 5, 8]), fast = tremble(r, Math.round(45 * long)), rush = ways(r, [1, 2, 3]), deep = ways(r, [1, 2, 4]), cycles = wobble ? Math.max(1, Math.round((wobble.rate + (no ? .3 : 0)) * long)) : 0, beat = u => 2 * Math.PI * (cycles * u + .16 * rush(u)), still = u => drift * .7 * slow(u) + shake * fast(u), vib = u => (cycles ? wobble.cents * (1 + .28 * deep(u)) * Math.sin(beat(u)) : 0), step = cents => 2 ** (cents / 1200);
    const V = Float64Array.from({ length: hops + 1 }, (_, i) => step(still(at(i)) + vib(at(i)))); let sum = 0; for (let i = 0; i < hops; i++) { const n = edge(i + 1) - edge(i); sum += n * V[i] + (V[i + 1] - V[i]) * (n - 1) / 2; } for (let i = 0; i <= hops; i++) V[i] *= own / sum;
    const pitch = i => { if (i >= 0) return V[i % hops]; const t = time(i), u = at(i); return own / sum * step(still(u) * (1 + 2.5 * rough * Math.exp(-t / .04)) + vib(u) * smooth(clamp((t - after) / .35)) - scoop * Math.exp(-t / (.7 * attack)) * (1 - edge(i) / from)); };
    const force = i => { const u = at(i), t = time(i); let d = sway * loud(u) + .6 * quick(u) + (cycles && wobble.db ? wobble.db * (i < 0 ? clamp((t - after) / .35) : 1) * Math.sin(beat(u) + .6) : 0); for (const m of marks) { const w = Math.abs(((u - m + 1.5) % 1) - .5) * long; d -= dip * Math.exp(-((w / .04) ** 2)); } return lin(d) * (i < 0 ? smooth(clamp(t / attack)) : 1); };
    const early = i => (i < 0 ? Math.exp(-time(i) / (.45 * attack)) * (1 - edge(i) / from) : 0), start = states * (N + 1); let phase = 0, v = pitch(-lead), g = force(-lead), c = early(-lead);
    for (let i = -lead; i < all; i++) {
      const a = edge(i), n = edge(i + 1) - a, w = pitch(i + 1), h = force(i + 1), e = early(i + 1); if (n > 0) {
        const dv = (w - v) / n, dg = (h - g) / n, de = (e - c) / n, j = ((i % hops) + hops) % hops, u = Math.floor(j * states / hops), A = u * (N + 1), B = (u + 1) % states * (N + 1), dm = states / hops / n; let m = j * states / hops - u;
        for (let s = TAIL + a, end = s + n; s < end; s++) { const p = phase * N, k = p | 0, f = p - k, q = T[A + k] + f * (T[A + k + 1] - T[A + k]); let y = q + m * (T[B + k] + f * (T[B + k + 1] - T[B + k]) - q); if (i < 0) y += c * (T[start + k] + f * (T[start + k + 1] - T[start + k]) - y); x[s] += g * y; phase += v; if (phase >= 1) phase -= 1; v += dv; g += dg; m += dm; c += de; }
      } v = w; g = h; c = e;
    }
  });
  if (!bare) { // the hair hisses while it slips, and most of all while the string begins to move. A string passes on hardly anything below its own tone
    const hiss = noises(), skip = Math.floor(roll() * 65536), step = waves / size, rise = .02 * rate, fall = Math.exp(-1 / (.6 * attack * rate)); const low = Math.min(...strings.map(s => s.hz)) * 1.4, w0 = 2 * Math.PI * low / rate, al = Math.sin(w0) * Math.SQRT1_2, co = Math.cos(w0), b0 = (1 + co) / 2 / (1 + al), a1 = -2 * co / (1 + al), a2 = (1 - al) / (1 + al); let z1 = 0, z2 = 0, was = 0, mean = 0, more = 3 * rough, j = ((-from % size) + size) % size, phase = j * step % 1; for (let i = 1; i <= SPAN / 2; i++) mean += lin(2 * body.db[i]) / (1 + (low / i / half) ** 4) / (SPAN / 2); const most = lin(rasp) * Math.sqrt(power / mean);
    for (let i = 0; i < total; i++) { const h = hiss[(j + skip + (j >> 16) * 9973) & 65535], v = most * (h - .4 * was) /* it is brighter than the tone */ * (.3 + .7 * Math.abs(4 * phase - 2)) * (i < rise ? i / rise : 1) * (1 + more), y = b0 * v + z1; z1 = z2 - 2 * b0 * v - a1 * y; z2 = b0 * v - a2 * y; was = h; x[TAIL + i] += y; more *= fall; phase += step; if (phase >= 1) phase -= 1; if (++j === size) j = 0; }
  }
  const a = from + TAIL; calm(through(x, body), rate, TAIL + a, size); const data = twice(x, TAIL, total - 16), b = a + calmest(data, 2 * a, 2 * spare) / 2; return { data: level(data, full, { lufs, from: 2 * a, to: 2 * a + Math.min(2 * size, full) }), loop: [b / rate, (b + size) / rate], hz: waves / long };
}

/**
 * A bowed string that no wood lies under: { data, loop }. out: dB over Hz that the body lets through, for a string that sticks and slips. rasp: dB of all the breath of the hair against the tone.
 * light: dB for each octave above 1500 Hz that a soft finger takes away. The open string has it all. pair: a second string that sounds along: { low, cents, db }. A note below pair.low has it above, all others below. whistle: the open strings whose harmonics 2 to 6 are only touched: the tone is then thinner.
 * lift: dB more for the harmonics 1, 2, 3 ..., where the thing that swings is no string and has its own favorites: a rod of steel, as in the Cristal Baschet.
 */
export function fiddle({ rate, note, hz, force = .8, open = [60], mm = 330, bow = 40, out, hills: many = 9, sharp = [12, 32], deep = .8, light = 0, pair = null, whistle = 0, lift = [], rasp = -24, seed = 1, take = 0, ...o }) {
  const key = keyOf(hz), { string, mm: len } = finger({ note: key, open, mm }), full = [mm].flat()[Math.min(string, [mm].flat().length - 1)], at = clamp(bow / len, .03, .3) * (1 + .05 * (take % 3 - 1)), soft = len < full * .985 ? light : 0, press = 7 * (force - .8) /* the bodies were measured on notes of a usual force */, thin = whistle && open.some(o => [2, 3, 4, 5, 6].some(n => Math.abs(key - o - 12 * Math.log2(n)) < .3)) ? whistle : 0;
  const body = form(rate / 2, `${seed} ${rate}`, curve(out, 14, -14), { each: many, q: sharp, deep, seed }), strength = (f, k) => (lift[k - 1] ?? 0) - (20 + thin) * Math.log10(k) + 20 * Math.log10(.25 + .75 * Math.abs(Math.sin(Math.PI * k * at)) ** .5) - soft * Math.max(0, Math.log2(f / 1500)) + press * Math.max(0, Math.log2(f / 900));
  return rubbed({ rate, ...o, strings: pair ? [{ hz }, { hz: hz * 2 ** ((note < pair.low ? pair.cents : -pair.cents) / 1200), db: pair.db }] : [{ hz }], strength, body, rasp: rasp - (1 - force) * 2, seed: seed * 131 + note + 977 * take });
}

/**
 * A bow of wood at the mouth, whose one wire is rubbed with a stick: { data, loop }. The wire has two deep tones, one open and one stopped by the thumb. The note is harmonic 3, 4, 5 or 6 of one of them, and the mouth makes this one loud.
 * roots: the notes of the two deep tones. lift: dB of the mouth. wide: Hz of its band. ground: dB of the deep tone. The octave of the deep tone is always strong.
 */
export function mouthbow({ rate, note, hz, force = .8, roots = [41, 43], lift = 23, wide = 45, ground = -6, bow = .09, rasp = -20, seed = 1, take = 0, ...o }) {
  const f = roots.map(r => 440 * 2 ** ((r - 69) / 12)), [h, root] = [3, 4, 5, 6].flatMap(n => f.map(q => [n, q])).reduce((a, b) => (Math.abs(Math.log(hz / b[0] / b[1])) < Math.abs(Math.log(hz / a[0] / a[1])) ? b : a)), low = hz / h, hill = hills(seed, 2.5, 8), slope = 6 + (1 - force) * 6;
  const lips = q => lift / (1 + ((q - hz) / wide) ** 2) + lift * .32 / (1 + ((q - hz * 2.6) / (wide * 6)) ** 2) - slope * Math.max(0, Math.log2(q / 1300)) + hill(q) - 9 * Math.max(0, Math.log2(75 / q)), body = form(rate / 2, `${seed} ${rate} ${Math.round(hz)} ${force}`, lips, { deep: .25, seed });
  const strength = (q, k) => -14 * Math.log10(k) + 20 * Math.log10(.3 + .7 * Math.abs(Math.sin(Math.PI * k * bow))) + (k === 1 ? ground : 0) + (k === 2 ? 5 : 0) - (k > 2 && k !== h ? 4 : 0);
  return { ...rubbed({ rate, top: 7500, ...o, strings: [{ hz: low }], strength, body, rasp, seed: seed * 131 + note + 977 * take }), root, harmonic: h };
}

/** The mouth as a filter for a string: two bands that wander, one for the throat and one for the lips. Each stroke of the grass meets another shape. No row of these shapes is a word. */
const mouth = (f, one, two) => { const band = (at, wide) => 1 / Math.sqrt(1 + ((f - at) / wide) ** 2 * (f < at ? .7 : 1)); return 20 * Math.log10(band(one, one * .11 + 25) + .75 * band(two, two * .075 + 30) + .02); };
/**
 * A thin bow at the lips, whose strings a blade of grass strikes again and again: { data, loop }. each: strokes in a second. The mouth is the only box. Each stroke ends the one before, because the grass touches the string.
 */
export function lipbow({ rate, note, hz, force = .8, mm = 420, place = .22, each = 7.5, one = [330, 820], two = [950, 2300], ring = .5, grass = -24, seconds = 3.2, seed = 1, take = 0, lufs = -20 }) {
  const roll = dice(seed * 131 + note + 977 * take), N = Math.round(seconds * each), size = Math.round(N / each * rate), lead = Math.round(.004 * rate), data = new Float32Array(size * 2 + lead), step = size / N, times = Array.from({ length: N + 1 }, (_, i) => Math.round(i * step + (i % N ? (roll() - .5) * .13 * step : 0))), K = Math.floor(Math.min(5200, rate * .42) / hz), way = [roll(), roll(), roll(), roll()].map(v => v * 6.28);
  for (let i = 0; i < N; i++) {
    const x = i / N * 2 * Math.PI, u = .5 + .32 * Math.sin(2 * x + way[0]) + .18 * Math.sin(5 * x + way[1]), v = .5 + .3 * Math.sin(3 * x + way[2]) + .2 * Math.sin(4 * x + way[3]), F = one[0] * (one[1] / one[0]) ** u, G = two[0] * (two[1] / two[0]) ** v, hit = (i % 2 ? -1.4 : 0) + (roll() - .5) * 1.6, at = place * (.9 + .2 * roll()), long = times[i + 1] - times[i], list = [];
    for (let k = 1; k <= K; k++) { const f = hz * k * Math.sqrt(1 + 4e-5 * k * k); list.push({ hz: f, db: 20 * Math.log10((Math.abs(Math.sin(Math.PI * k * at)) + .04) / k) + 5 * Math.log2(k) + mouth(f, F, G) + hit - (1 - force) * 5 * Math.max(0, Math.log2(f / 900)), t60: ring / (.5 + f / 1600), phase: roll() * 6.28 }); }
    const over = Math.round(.007 * rate), piece = ringing(list, rate, (long + over) / rate, -50); tap(piece, rate, { db: Math.max(...list.map(p => p.db)) + grass, at: G, q: 1.6, time: .02, seed: seed + i }); shut(piece, rate, .004); for (let j = 0; j < over; j++) piece[long + j] *= Math.cos((j + 1) / over * Math.PI / 2) ** 2; // the grass stops the string
    for (let j = 0; j < piece.length; j++) { const o = times[i] + j; data[lead + o] += piece[j]; if (o + size < data.length - lead) data[lead + size + o] += piece[j]; }
  }
  const at = (size >> 1) + calmest(data, size >> 1, 4800); return { data: level(data.slice(0, size * 2), rate, { lufs, from: 0, to: size }), loop: [at / rate, (at + size) / rate] };
}

/** What strings are made of: the list of strings.js and two more. */
const STUFF = { ...MADE, brass: { stiff: 2e-5, loss: [.15, .22] }, silk: { stiff: 4e-5, loss: [.1, .62] /* measured on a gayageum */ } };
/** Which group of strings plays a note: one that has only this note, or the highest one that is not above it. */
const pick = (bundles, note) => bundles.find(b => b.only && b.open === note) ?? bundles.filter(b => !b.only && b.open <= note).reduce((a, b) => (a && a.open >= b.open ? a : b), null) ?? bundles.find(b => !b.only);
/** The harmonic that a touching finger brings out: the nearest one, when a rod bends it to the note, or the highest one that is not above the note, when a finger shortens the string. */
const touched = ({ list, rod }, note, open) => { const up = h => note - open - 12 * Math.log2(h); return rod ? list.reduce((a, h) => (Math.abs(up(h)) < Math.abs(up(a)) ? h : a)) : list.filter(h => up(h) > -.3).at(-1) ?? 1; };

/** Half a gourd that the player lifts from the chest: one resonance that moves. at: its Hz in the course of the time, share: how much stronger it makes its band. */
function gourd(data, rate, at, q, share) {
  const hop = 8; let s1 = 0, s2 = 0; for (let i = 0; i < data.length; i += hop) { const g = Math.tan(Math.PI * at(i / rate) / rate), k = 1 / q, a = 1 / (1 + g * (g + k)); for (let j = i; j < Math.min(data.length, i + hop); j++) { const x = data[j], v3 = x - s2, v1 = a * (s1 + g * v3), v2 = s2 + g * v1; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; data[j] = x + share * k * v1; } } return data;
}

/**
 * One stroke over a group of strings: { data }. bundles: [{ open, strings: [[semitones from the note, dB, what it is made of]], only, mm }]. The strings of a group sound together, in unison or in octaves. stagger: seconds between them, spread: cents from the lowest to the highest of a unison.
 * place: mm from the bridge, or a share of the string if it is below 1. touch: { list, rod }: a finger rests on a still point, so only the harmonic from the list sounds. With a rod the note slides from this harmonic to its place, at most by slide cents. shake: { cents, rate, after, only }: the hand behind the bridge or on the rod, only: it can only push up. gourd, air: { from, to, time, q, share }.
 * out: dB over Hz of a body that was measured, in place of the values of box() in body.
 */
export function course({ rate, note, hz, force = .8, bundles = [{ open: 40, strings: [[0, 0]] }], mm = 650, lengths = null, made = 'steel', place = 110, spread: apart = 2, stagger = .004, body = {}, out = null, knock = -18, click = -28, tick = 3200, touch = null, shake = null, slide = 0, air = null, longest = 4, fade = 1, rise = .002, seed = 1, take = 0, lufs = -20 }) {
  const own = pick(bundles, note), h = touch ? touched(touch, note, own.open) : 1, len = lengths ? finger({ note, lengths }).mm : (own.mm ?? mm) * 2 ** (-Math.max(0, own.only || touch?.rod ? 0 : note - own.open - 12 * Math.log2(h)) / 12), roll = dice(note + 1000 * seed + 77 * take), wood = body.wood ?? 200, count = own.strings.length, wide = Math.min(apart, 900 / hz) /* the ground tones of a pair beat once in two seconds at most */, turns = Array.from({ length: 91 }, () => roll() * 6.28);
  const press = 7 * (force - .8), bumps = out && hills(seed, body.hill ?? 3, 8), shape = out && curve(out, 14, -14), wooden = out ? f => shape(f) + bumps(f) : box({ seed, ...body }), b = f => wooden(f) + press * Math.max(0, Math.log2(f / 600)), // a strong finger makes a bright tone
     at = clamp((h > 1 ? len / h - place : touch ? .14 * len : place < 1 ? place * len : place) / len * (.94 + .12 * roll()), .02, .5);
  const each = own.strings.map(([up, db, of = made], i) => {
    const m = STUFF[of], f0 = hz * 2 ** ((100 * up + (count > 1 ? (i / (count - 1) - .5) * wide : 0)) / 1200) / h, stiff = m.stiff * (650 / len) ** 2, first = Math.sqrt(1 + stiff * h * h), loss = f => 1 / ((m.loss[0] + m.loss[1] * f / 1000) * fade), K = Math.min(90 * h, Math.floor(Math.min(14000, rate * .42) / f0)), start = (take % 2 ? count - 1 - i : i) * stagger * (.8 + .4 * roll()), list = [];
    for (let k = 1; k <= K; k++) {
      const clear = k % h === 0; if (!clear && k > 10) continue; if (k > (i > 1 ? 7 : i ? 30 : 90 * h)) break; // the other strings add most to the low partials
      const f = f0 * k * Math.sqrt(1 + stiff * k * k) / first, j = k / h, t = loss(f), e = 20 * Math.log10((Math.abs(Math.sin(Math.PI * k * at)) + .03) / (h > 1 ? j : k)) + b(f) + db - (h > 1 ? .5 * j * j * h * h / 36 : 0) - (clear ? 0 : 17);
      list.push({ hz: f, db: e, t60: clear ? t : .055, phase: turns[k % 91] + 2 * Math.PI * f * start + (i ? roll() - .5 : 0) }); // one finger moves them all, so they swing together at first
      if (clear && j < 8 && !i) list.push({ hz: f * 1.0004, db: e - 13, t60: t * 2.1, phase: 1.4 }); // the string also swings along the wood, where it loses less
    } return { list, at: start, long: loss(f0 * h) };
  });
  const long = clamp(Math.max(...each.map(e => e.long)) * .8, .7, longest), top = Math.max(...each.flatMap(e => e.list.map(p => p.db))), n = Math.round(long * rate); let data = new Float32Array(n);
  each.forEach(({ list, at: s }, i) => { if (!i) for (const [f, d, t] of [[body.air ?? 100, 0, .2], [wood, 1, .16], [wood * 1.72, -3, .11], [wood * 2.63, -6, .07]]) list.push({ hz: f, db: top + knock + d, t60: t, phase: 0 }); const from = Math.round(s * rate), x = shut(ringing(list, rate, (n - from) / rate, -53, 9e6), rate, rise); for (let j = 0; j < x.length; j++) data[from + j] += x[j]; }); // each string begins softly for itself
  tap(data, rate, { db: top + click + (roll() - .5) * 3, at: tick, q: .7, time: .012, seed: note + 7 * take });
  const from = slide && clamp(100 * (own.open + 12 * Math.log2(h) - note), -slide, slide); if (shake || from) { const { cents = 0, rate: speed = 5, after = .3, only = false } = shake ?? {}, v = speed * (.94 + .12 * roll()), far = cents * (.7 + .6 * roll()); data = bent(data, rate, t => { const u = Math.max(0, t - after), w = 2 * Math.PI * v * u; return from * Math.exp(-t / .045) + far * clamp(u / .35) * (only ? (1 - Math.cos(w)) / 2 : Math.sin(w)); }); }
  if (air) { const up = take % 2 ? [air.to, air.from] : [air.from, air.to]; data = gourd(data, rate, t => mix(up[0], up[1], .5 - .5 * Math.cos(Math.PI * clamp(t / air.time))), air.q, air.share); }
  shut(data, rate, rise, Math.min(.45 * long, .6)); return { data: level(data, rate, { lufs, gate: true }), string: own.open, harmonic: h };
}
/** The plucked string of strings.js, with a start that is a little softer. */
export function soft({ rise = .002, take = 0, place = 110, ...o }) { const move = v => (typeof v === 'number' ? v * [1, 1.09, .93][take % 3] : v), r = plucked({ ...o, place: move(place) }); shut(r.data, o.rate, rise); return r; }

/** A note that comes again soon is played in another way: the hand never meets the string at the same place twice. After a rest it is the first way again, so that most notes are calculated only once. */
const lively = (make, ways = 3) => { const play = recipe(make), known = new WeakMap(); return (c, out, o) => { let last = known.get(c); if (!last) known.set(c, (last = new Map())); const key = `${o.seed} ${o.note}`, was = last.get(key), take = was && o.at - was.at < 2.5 && o.at >= was.at ? (was.take + 1) % ways : 0; last.set(key, { at: o.at, take }); if (last.size > 200) last.clear(); return play(c, out, { ...o, take }); }; };
const over = new WeakMap();
/** A tune on one string, and the others hum along: each stroke meets them too. They can swing only once, so a new stroke ends their old tone. The strings are those of course() when they come in bundles, or else that of strung(). hum: { low: the lowest note that they go along with, gap: seconds after the tune, all else as in the recipe of the strings }. */
const strummed = (() => { const [bundled, single] = [[course, -20], [strung, -16.5]].map(([make, lufs]) => ({ tune: lively(make), drone: recipe(make), lufs })); return (c, out, { hum, ...o }) => {
  const { tune, drone, lufs } = o.bundles ? bundled : single, end = tune(c, out, o); if (!hum || o.note < hum.low) return end; const { low, gap = .012, db = -8, ...more } = hum, at = o.at + gap, before = over.get(out); if (before && before.at < at) before.end(at - .002);
  const length = hum.longest ?? o.longest ?? 4, stop = drone(c, out, { ...o, take: 0, touch: null, shake: null, lengths: null, ...more, hz: 440 * 2 ** ((more.note - 69) / 12), lufs: lufs + db, at, release: .03 }); over.set(out, { at, end: stop }); return when => Math.max(end(when), at + length - when);
}; })();

/** The voices behind the recipes: each one calculates samples. */
export const strings2Makes = { fiddle, mouthbow, lipbow, course, soft };
export const worldStrings2 = { ...Object.fromEntries(Object.entries(strings2Makes).map(([name, make]) => [name, lively(make)])), strummed };
