// Calculated voices of strings of the whole world, second part: fiddles with a skin, a horn or strings of horsehair, bows at the mouth, and lutes and zithers whose strings come in bundles, hum along, or bend. Pure arithmetic, so that node can test it.
// The numbers of the bodies come with each instrument from tools/sound/world-strings-2.json. Many of them were measured on free recordings.
import { recipe } from './acoustic.js';
import { box, finger, plucked } from './strings.js';
import { clamp, curve, dice, hills, level, lin, mix, ringing, steady, tap, wave } from './tone.js';

/** The first moments of a note rise from zero without a corner. */
const ease = (data, rate, time) => { const n = Math.round(time * rate); for (let i = 0; i < n; i++) data[i] *= Math.sin(i / n * Math.PI / 2) ** 2; return data; };
/** The last part of a note goes to silence. */
const hush = (data, n) => { n = Math.min(n, data.length); for (let i = 0; i < n; i++) data[data.length - 1 - i] *= Math.sin(i / n * Math.PI / 2) ** 2; return data; };

/** An arm is not a machine: the whole tone swells and sinks by some dB, in a pattern that fits the loop. turns: how often in a second the bow goes back, with a dip in the loudness each time. */
function swell(sound, rate, { db, seed, turns = 0, dip = 0 }) {
  const { data, loop: [a, b] } = sound, from = Math.round(a * rate), size = Math.round(b * rate) - from, roll = dice(seed), N = 512, g = new Float64Array(N + 1), slow = [1, 2, 3, 5].map(k => [k, db * (.6 + .5 * roll()) / Math.sqrt(k), roll() * 6.28]), strokes = Math.max(1, Math.round(turns * (b - a))), at = Array.from({ length: turns ? strokes : 0 }, (_, i) => (i + .5 + (roll() - .5) * .34) / strokes);
  for (let i = 0; i < N; i++) { const x = i / N; let v = 0; for (const [k, d, p] of slow) v += d * Math.sin(2 * Math.PI * k * x + p); for (const t of at) { const d = Math.abs(((x - t + 1.5) % 1) - .5) * (b - a); v -= dip * Math.exp(-((d / .045) ** 2)); } g[i] = lin(v); } g[N] = g[0];
  for (let i = 0, x = ((-from % size) + size) % size * N / size; i < data.length; i++) { const j = Math.floor(x); data[i] *= g[j] + (x - j) * (g[j + 1] - g[j]); x += N / size; if (x >= N) x -= N; } return sound;
}

const LONG = 65536, rough = new Map();
/** One turn of noise with a given color: 65536 samples that fit onto themselves. shade: dB over Hz, as strong as a harmonic of the same dB is to the eye of a window of 50 ms. The last ones stay in memory. */
function grain(shade, rate, seed, key) {
  let g = rough.get(key); if (g) return g; const re = new Float64Array(LONG), im = new Float64Array(LONG), roll = dice(seed), step = rate / LONG, end = Math.min(LONG / 2, Math.floor(13000 / step)), size = Math.sqrt(step / 30); let a = 0, da = 0;
  for (let j = Math.ceil(60 / step), n = 0; j < end; j++, n--) { if (n <= 0) { n = 32; const here = lin(shade(j * step)), next = lin(shade((j + n) * step)); a = here; da = (next - here) / n; } const q = roll() * 2 * Math.PI, v = a * size; a += da; re[j] = v * Math.cos(q); im[j] = v * Math.sin(q); }
  wave(re, im); g = Float32Array.from(re); if (rough.size > 11) rough.delete(rough.keys().next().value); rough.set(key, g); return g;
}
/** Adds the breath of the hair to a bowed tone. It comes a little before the tone, is strongest while the string begins to move, and swings with the string. gain: the strength of the tone in data. The end of the loop fades into the sound before its start. */
function rustle({ data, loop: [a, b], hz }, rate, noise, gain, skip) {
  const from = Math.round(a * rate), to = Math.round(b * rate), n = Math.min(from, 4096), w = 2 * Math.PI * hz / rate, c = 2 * Math.cos(w), up = .018 * rate, fade = Math.exp(-1 / (.07 * rate)); let s1 = -Math.sin(w), s2 = -Math.sin(2 * w), more = 1.3;
  for (let i = 0; i < data.length; i++) {
    const s = c * s1 - s2; s2 = s1; s1 = s; more *= fade; let v = noise[(i + skip) % LONG]; const left = to - i; if (left <= n && left > 0) { const x = 1 - left / n; v = v * Math.sqrt(1 - x) + noise[(i - to + from + skip) % LONG] * Math.sqrt(x); } else if (left <= 0) v = noise[(i - to + from + skip) % LONG]; data[i] += gain * v * (i < up ? i / up : 1) * (1 + more) * (.85 + .4 * s);
  } return data;
}

/**
 * A string under a bow: { data, loop }. out: dB over Hz that string and body let through, for a string that sticks and slips. noise: dB of the breath of the hair over Hz, against a harmonic at the same place.
 * light: dB for each octave above 1500 Hz that a soft finger takes away, because no wood lies under it. The open string has it all. pair: a second string that sounds along, in semitones, with its dB. A note below pair.low has it above, all others below.
 * whistle: the open strings whose harmonics 2 to 6 are only touched: the tone is then thinner. turns, dip: strokes of a short bow.
 */
export function fiddle({ rate, note, hz, force = .8, open = [60], mm = 330, bow = 40, out, noise, hill = 2.5, light = 2, pair = null, whistle = 0, rasp = 0, attack = .09, scoop = 12, wobble = { rate: 5, cents: 6, db: .5 }, drift = 4, alive = 1.6, sway = .8, turns = 0, dip = 0, seconds = 3, seed = 1, take = 0, lufs = -20 }) {
  const { string, mm: len } = finger({ note, open, mm }), full = [mm].flat()[Math.min(string, [mm].flat().length - 1)], at = clamp(bow / len, .03, .3), body = curve(out, 12, -14), air = curve(noise, 0, 0), h = hills(seed, hill, 12), soft = len < full * .985 ? light : 0, dull = (1 - force) * 7;
  const thin = whistle && open.some(o => [2, 3, 4, 5, 6].some(n => Math.abs(note - o - 12 * Math.log2(n)) < .3)) ? whistle : 0;
  const strength = (f, k) => -20 * Math.log10(k) + body(f) + h(f) + 20 * Math.log10(.25 + .75 * Math.abs(Math.sin(Math.PI * k * at)) ** .3) - (soft + dull) * Math.max(0, Math.log2(f / 1500)) - thin * Math.log2(k);
  const tone = steady({ rate, hz, seconds, seed: seed * 131 + note + 977 * take, lufs, strength, breath: (f, k) => strength(f, k) + Math.min(-14, air(f) - 4), attack, late: .05, scoop, burst: 4, burstTime: .05, wobble, drift, alive, pulse: 0, parts: pair ? [{}, { cents: note < pair.low ? pair.cents : -pair.cents, db: pair.db }] : [{}] });
  const [a, b] = tone.loop.map(t => Math.round(t * rate)); let want = 0, have = 0; for (let k = 1; k * hz < 12000; k++) want += lin(strength(k * hz, k)) ** 2 / 2; if (pair) want *= 1 + lin(pair.db) ** 2; for (let i = a; i < b; i += 3) have += tone.data[i] ** 2;
  rustle(tone, rate, grain(f => -20 * Math.log10(Math.max(f, 420) / 440) - 5 * Math.max(0, Math.log2(300 / f)) + body(f) + air(f), rate, seed, `${seed} ${rate}`), Math.sqrt(have / ((b - a) / 3) / want) * hz / 440 * (thin ? 1.3 : 1) * lin(rasp), (note * 7919 + take * 21001) % LONG);
  return swell({ ...tone, data: level(tone.data, rate, { lufs, from: a, to: Math.min(b, a + rate) }) }, rate, { db: sway, seed: seed + 31 * take, turns, dip });
}

/**
 * A bow of wood at the mouth, whose one wire is rubbed with a stick: { data, loop }. The wire has two deep tones, one open and one stopped by the thumb. The note is harmonic 3, 4, 5 or 6 of one of them, and the mouth makes this one loud.
 * roots: the notes of the two deep tones. lift: dB of the mouth. wide: Hz of its band. ground: dB of the deep tone.
 */
export function mouthbow({ rate, note, hz, force = .8, roots = [41, 43], lift = 23, wide = 60, ground = -4, rasp = -25, turns = 2.4, dip = 5, seconds = 3.2, seed = 1, take = 0, lufs = -20 }) {
  const f = roots.map(r => 440 * 2 ** ((r - 69) / 12)), [h, root] = [3, 4, 5, 6].flatMap(n => f.map(q => [n, q])).reduce((a, b) => (Math.abs(Math.log(hz / b[0] / b[1])) < Math.abs(Math.log(hz / a[0] / a[1])) ? b : a)), low = hz / h, hill = hills(seed, 2.5, 8);
  const lips = q => lift / (1 + ((q - hz) / wide) ** 2) + (lift * .32) / (1 + ((q - hz * 2.6) / (wide * 5)) ** 2) - (6 + (1 - force) * 6) * Math.max(0, Math.log2(q / 1300)), strength = (q, k) => -12 * Math.log10(k) + hill(q) + (k === 1 ? ground : 0) + (k === 2 ? 5 : 0) - (k > 2 && k !== h ? 5 : 0) + lips(q);
  const tone = steady({ rate, hz: low, seconds, seed: seed * 131 + note + 977 * take, lufs, strength, breath: (q, k) => strength(q, k) - 22, attack: .1, late: .12, scoop: 10, burst: 3, burstTime: .06, drift: 5, alive: 2, pulse: .1, top: 7500 }), [a, b] = tone.loop.map(t => Math.round(t * rate)); let want = 0, have = 0; for (let k = 1; k * low < 7500; k++) want += lin(strength(k * low, k)) ** 2 / 2; for (let i = a; i < b; i += 3) have += tone.data[i] ** 2;
  rustle(tone, rate, grain(q => lips(q) * .6 - 5 * Math.max(0, Math.log2(300 / q)), rate, seed, `${seed} ${rate} ${note}`), Math.sqrt(have / ((b - a) / 3) / want) * lin(rasp), (note * 7919 + take * 21001) % LONG); // the breath of the dry stick goes through the mouth too
  return { ...swell({ ...tone, data: level(tone.data, rate, { lufs, from: a, to: Math.min(b, a + rate) }) }, rate, { db: .7, seed: seed + 31 * take, turns, dip }), root, harmonic: h };
}

/** The mouth as a filter for a string: two bands that wander, one for the throat and one for the lips. Each stroke of the grass meets another shape. No row of these shapes is a word. */
const mouth = (f, one, two) => { const band = (at, wide) => 1 / Math.sqrt(1 + ((f - at) / wide) ** 2 * (f < at ? .7 : 1)); return 20 * Math.log10(band(one, one * .11 + 25) + .75 * band(two, two * .075 + 30) + .02); };
/**
 * A thin bow at the lips, whose strings a blade of grass strikes again and again: { data, loop }. each: strokes in a second. The mouth is the only box. Each stroke ends the one before, because the grass touches the string.
 */
export function lipbow({ rate, note, hz, force = .8, mm = 420, place = .22, each = 7.5, one = [330, 820], two = [950, 2300], ring = .5, grass = -24, seconds = 3.2, seed = 1, take = 0, lufs = -20 }) {
  const roll = dice(seed * 131 + note + 977 * take), N = Math.round(seconds * each), size = Math.round(N / each * rate), lead = Math.round(.004 * rate), data = new Float32Array(size * 2 + lead), step = size / N, times = Array.from({ length: N + 1 }, (_, i) => Math.round(i * step + (i % N ? (roll() - .5) * .13 * step : 0))), K = Math.floor(Math.min(5200, rate * .42) / hz), way = [roll(), roll(), roll(), roll()].map(v => v * 6.28);
  for (let i = 0; i < N; i++) {
    const x = i / N * 2 * Math.PI, u = .5 + .32 * Math.sin(2 * x + way[0]) + .18 * Math.sin(5 * x + way[1]), v = .5 + .3 * Math.sin(3 * x + way[2]) + .2 * Math.sin(4 * x + way[3]), F = one[0] * (one[1] / one[0]) ** u, G = two[0] * (two[1] / two[0]) ** v, hit = (i % 2 ? -1.6 : 0) + (roll() - .5) * 2.4, at = place * (.9 + .2 * roll()), long = times[i + 1] - times[i], list = [];
    for (let k = 1; k <= K; k++) { const f = hz * k * Math.sqrt(1 + 4e-5 * k * k); list.push({ hz: f, db: 20 * Math.log10((Math.abs(Math.sin(Math.PI * k * at)) + .04) / k) + 5 * Math.log2(k) + mouth(f, F, G) + hit - (1 - force) * 5 * Math.max(0, Math.log2(f / 900)), t60: ring / (.5 + f / 1600), phase: roll() * 6.28 }); }
    const over = Math.round(.007 * rate), piece = ringing(list, rate, (long + over) / rate, -50); tap(piece, rate, { db: Math.max(...list.map(p => p.db)) + grass, at: G, q: 1.6, time: .02, seed: seed + i }); ease(piece, rate, .004); for (let j = 0; j < over; j++) piece[long + j] *= Math.cos((j + 1) / over * Math.PI / 2) ** 2; // the grass stops the string
    for (let j = 0; j < piece.length; j++) { const o = times[i] + j; data[lead + o] += piece[j]; if (o + size < data.length - lead) data[lead + size + o] += piece[j]; }
  }
  const sound = { data: level(data.slice(0, size * 2), rate, { lufs, from: 0, to: size }), loop: [(lead + size * .5 | 0) / rate, (lead + (size * .5 | 0) + size) / rate] }; return sound;
}

/** What strings are made of, as in strings.js: stiff for a length of 650 mm, and loss [a, b]: a partial of f kHz needs 1 / (a + b f) seconds to fade by 60 dB. */
const MADE = { steel: { stiff: 2.4e-5, loss: [.13, .2] }, brass: { stiff: 2e-5, loss: [.15, .22] }, nylon: { stiff: 5e-5, loss: [.13, .3] }, silk: { stiff: 4e-5, loss: [.3, .8] } };
/** Which group of strings plays a note: one that has only this note, or the highest one that is not above it. */
const pick = (bundles, note) => bundles.find(b => b.only && b.open === note) ?? bundles.filter(b => !b.only && b.open <= note).reduce((a, b) => (a && a.open >= b.open ? a : b), null) ?? bundles.find(b => !b.only);
/** The harmonic that a touching finger brings out: the nearest one, when a rod bends it to the note, or the highest one that is not above the note, when a finger shortens the string. */
const touched = ({ list, rod }, note, open) => { const up = h => note - open - 12 * Math.log2(h); return rod ? list.reduce((a, h) => (Math.abs(up(h)) < Math.abs(up(a)) ? h : a)) : list.filter(h => up(h) > -.3).at(-1) ?? 1; };

/** Moves the pitch of a finished note, as a hand does that pulls the string. cents: the pitch at each time in seconds. */
function bend(data, rate, cents) {
  const n = data.length, y = new Float32Array(n), hop = 128; let p = 1, v = 2 ** (cents(0) / 1200);
  for (let i = 0; i < n; i += hop) { const w = 2 ** (cents((i + hop) / rate) / 1200), dv = (w - v) / hop; for (let j = i; j < Math.min(n, i + hop); j++) { const q = p | 0, f = p - q; if (q + 2 >= n) break; const a = data[q - 1], b = data[q], c = data[q + 1], d = data[q + 2], e = f - 1, g = f + 1, h = f - 2; y[j] = -a * f * e * h / 6 + b * g * e * h / 2 - c * g * f * h / 2 + d * g * f * e / 6; p += v; v += dv; } v = w; } return y;
}
/** Half a gourd that the player lifts from the chest: one resonance that moves. at: its Hz in the course of the time, share: how much stronger it makes its band. */
function gourd(data, rate, at, q, share) {
  const hop = 32; let s1 = 0, s2 = 0; for (let i = 0; i < data.length; i += hop) { const g = Math.tan(Math.PI * at(i / rate) / rate), k = 1 / q, a = 1 / (1 + g * (g + k)); for (let j = i; j < Math.min(data.length, i + hop); j++) { const x = data[j], v3 = x - s2, v1 = a * (s1 + g * v3), v2 = s2 + g * v1; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; data[j] = x + share * k * v1; } } return data;
}

/**
 * One stroke over a group of strings: { data }. bundles: [{ open, strings: [[semitones from the note, dB, what it is made of]], only, mm }]. The strings of a group sound together, in unison or in octaves. stagger: seconds between them.
 * touch: { list, rod }: a finger rests on a still point, so only the harmonic from the list sounds. shake: { cents, rate, after }: the hand behind the bridge or on the rod. from: cents of the start. gourd: { from, to, q, share }.
 */
export function course({ rate, note, hz, force = .8, bundles = [{ open: 40, strings: [[0, 0]] }], mm = 650, lengths = null, made = 'steel', place = 110, spread: apart = 2, stagger = .004, body = {}, knock = -18, click = -28, tick = 3200, touch = null, shake = null, from = 0, air = null, longest = 4, fade = 1, rise = .002, seed = 1, take = 0, lufs = -20 }) {
  const own = pick(bundles, note), h = touch ? touched(touch, note, own.open) : 1, len = lengths ? finger({ note, lengths }).mm : (own.mm ?? mm) * 2 ** (-Math.max(0, own.only || touch?.rod ? 0 : note - own.open - 12 * Math.log2(h)) / 12), roll = dice(note + 1000 * seed + 77 * take), bright = .55 + .56 * force, b = box({ seed, ...body, soft: (body.soft ?? 3000) * bright }), at = clamp((h > 1 ? len / h - place : touch ? .14 * len : place) / len * (.94 + .12 * roll()), .02, .5), list = [], order = take % 2 ? own.strings.map((_, i) => own.strings.length - 1 - i) : own.strings.map((_, i) => i); let low = 0, longer = 0;
  own.strings.forEach(([up, db, of = made], i) => {
    const m = MADE[of], f0 = hz * 2 ** ((100 * up + (own.strings.length > 1 ? (i - (own.strings.length - 1) / 2) * apart : 0)) / 1200) / h, stiff = m.stiff * (650 / len) ** 2, first = Math.sqrt(1 + stiff * h * h), loss = f => 1 / ((m.loss[0] + m.loss[1] * f / 1000) * fade), start = order[i] * stagger * (.8 + .4 * roll()), K = Math.min(90 * h, Math.floor(Math.min(14000, rate * .42) / f0)); low = low ? Math.min(low, f0 * h) : f0 * h; longer = Math.max(longer, loss(f0 * h));
    for (let k = 1; k <= K; k++) {
      const clear = k % h === 0; if (!clear && k > 10) continue; if (i > 1 && k > 14) break; const f = f0 * k * Math.sqrt(1 + stiff * k * k) / first, j = k / h, shape = (Math.abs(Math.sin(Math.PI * k * at)) + .03) / (h > 1 ? j : k), t = loss(f);
      const e = 20 * Math.log10(shape) + b(f) + db - (h > 1 ? .5 * j * j * h * h / 36 : 0) - (clear ? 0 : 17); list.push({ hz: f, db: e, t60: clear ? t : .055, at: start, phase: roll() * 6.28 });
      if (clear && j < 8 && !i) list.push({ hz: f * 1.0004, db: e - 13, t60: t * 2.1, at: start, phase: 1.4 }); // the string also swings along the wood, where it loses less
    }
  });
  const long = clamp(longer * .8, .7, longest), top = Math.max(...list.map(p => p.db)), tone = body.air ?? 100, wood = body.wood ?? 200; for (const [f, d, t] of [[tone, 0, .2], [wood, 1, .16], [wood * 1.72, -3, .11], [wood * 2.63, -6, .07]]) list.push({ hz: f, db: top + knock + d, t60: t, at: 0, phase: 0 });
  let data = ringing(list, rate, long, -58); tap(data, rate, { db: top + click + (roll() - .5) * 3, at: tick, q: .7, time: .012, seed: note + 7 * take });
  if (shake || from) { const { cents = 0, rate: speed = 5, after = .3, only = false } = shake ?? {}, s = speed * (.94 + .12 * roll()), wide = cents * (.8 + .4 * roll()); data = bend(data, rate, t => { const grow = clamp((t - after) / .35), w = Math.sin(2 * Math.PI * s * Math.max(0, t - after)); return from * Math.exp(-t / .045) + wide * grow * (only ? (1 - Math.cos(2 * Math.PI * s * Math.max(0, t - after))) / 2 : w); }); }
  if (air) { const up = take % 2 ? [air.to, air.from] : [air.from, air.to]; data = gourd(data, rate, t => mix(up[0], up[1], .5 - .5 * Math.cos(Math.PI * clamp(t / air.time))) , air.q, air.share); }
  hush(ease(data, rate, rise), Math.round(Math.min(.45 * long, .6) * rate)); return { data: level(data, rate, { lufs, gate: true }), string: own.open, harmonic: h };
}
/** The plucked string of strings.js, with a start that is a little softer. */
export function soft({ rise = .002, take = 0, place = 110, ...o }) { const move = v => (typeof v === 'number' ? v * [1, 1.09, .93][take % 3] : v), r = plucked({ ...o, place: move(place) }); ease(r.data, o.rate, rise); return r; }

/** A note that comes again soon is played in another way: the hand never meets the string at the same place twice. After a rest it is the first way again, so that most notes are calculated only once. */
const lively = (make, ways = 3) => { const play = recipe(make), last = new Map(); return (c, out, o) => { const key = `${o.seed} ${o.note}`, was = last.get(key), take = was && o.at - was.at < 2.5 && o.at >= was.at ? (was.take + 1) % ways : 0; last.set(key, { at: o.at, take }); if (last.size > 200) last.clear(); return play(c, out, { ...o, take }); }; };
const over = new WeakMap();
/** A tune on one string, and the others hum along: each stroke meets them too. They can swing only once, so a new stroke ends their old tone. hum: { low: the lowest note that they go along with, gap: seconds after the tune, all else as in course }. */
const strummed = (() => { const tune = lively(course), drone = recipe(course); return (c, out, { hum, ...o }) => {
  const end = tune(c, out, o); if (!hum || o.note < hum.low) return end; const { low, gap = .012, db = -8, ...more } = hum, at = o.at + gap, before = over.get(out); if (before && before.at < at) before.end(at - .002);
  const length = hum.longest ?? o.longest ?? 4, stop = drone(c, out, { ...o, touch: null, shake: null, lengths: null, ...more, hz: 440 * 2 ** ((more.note - 69) / 12), lufs: -20 + db, at, release: .03 }); over.set(out, { at, end: stop }); return when => Math.max(end(when), at + length - when);
}; })();

export const worldStrings2 = { fiddle: lively(fiddle), mouthbow: lively(mouthbow), lipbow: lively(lipbow), course: lively(course), strummed, soft: lively(soft) };
