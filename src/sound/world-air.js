// Calculated voices of flutes, reeds, mouth organs and long trumpets from the whole world. Pure arithmetic without browser code, so that node can test it.
// The measures of each instrument come from data/sounds.json. Some of the spectra were measured on free recordings of the same kind of instrument: tools/sound/world-air.json names them.
import { recipe } from './acoustic.js';
import { HALF, kernel, padded, PHASES, TAPS } from './sinc.js';
import { clamp, curve, dice, hills, keyOf, level, lin, mix, nearest, smooth, steady } from './tone.js';
import { lips } from './tubes.js';

/** The dB of harmonic k out of a list for harmonics 1, 2, 3 ... After the last one each is weaker by rest dB. */
const after = (list, k, rest) => (k <= list.length ? list[k - 1] : list.at(-1) - rest * (k - list.length));
/** The harmonics of a note: one list for all notes, or a list for some of them, { 60: [0, -20], 67: [0, -28] }. Between two of those the strengths go over from one to the other. */
function harmonics(shape, hz, rest = 6) {
  if (!shape) return () => 0; if (Array.isArray(shape)) return k => after(shape, k, rest);
  const notes = Object.keys(shape).map(Number).sort((a, b) => a - b), n = clamp(keyOf(hz), notes[0], notes.at(-1)), up = notes.find(v => v >= n), low = notes.findLast(v => v <= n), x = up === low ? 0 : (n - low) / (up - low);
  return k => mix(after(shape[low], k, rest), after(shape[up], k, rest), x);
}
/** The values of a note. Pipes with a drone have two kinds of notes: those below the note `below` belong to the long pipe, and `low` has its values. */
const which = ({ below = 0, low = null, ...o }) => (low && o.hz < 440 * 2 ** ((below - 69.5) / 12) ? { ...o, ...low } : o);
/** The strength of a sound in its loop. */
const strengthOf = ({ data, loop }, rate) => { const [a, b] = loop.map(t => Math.round(t * rate)); let s = 0; for (let i = a; i < b; i++) s += data[i] ** 2; return Math.sqrt(s / (b - a)); };
/** Brings a sound with a loop to its loudness, measured in the first second of the loop. */
const even = (sound, rate, lufs) => { const from = Math.round(sound.loop[0] * rate); level(sound.data, rate, { lufs, from, to: Math.min(Math.round(sound.loop[1] * rate), from + rate) }); return sound; };

/**
 * A tube that a reed or the lips drive, with a spectrum that was measured or worked out: { data, loop }.
 * out: { hz: dB }, what leaves the tube at each frequency. shape: the dB of single harmonics on top of it, see harmonics(). odd: dB for the even harmonics of a cylinder that is closed at the reed. It stops them only up to cut, in Hz. nasal: { hz: dB }, more or less at some frequencies.
 * lean: how many dB brighter a loud note is for each octave above from, in Hz. breath: dB of the noise around each harmonic, below that harmonic. alive: how much each harmonic comes and goes. parts: tubes that sound together, as in steady(). below and low: see which(). wobble: see sway(). around: see near().
 */
export function reeds({ rate, ...all }) {
  const { note = 60, hz, force = .8, out = null, shape = null, rest = 6, odd = 0, cut = 1500, nasal = null, under = 12, over = -18, lean = 9, from = 900, hill = 2, breath = -20, hiss = { db: -36 }, wobble = null, around = .75, attack = .045, late = .03, scoop = 12, burst = 1.5, drift = 2, alive = 4, parts, pulse = .6, top = 12000, seconds = 2, seed = 1, take = 0, lufs = -20 } = which(all);
  const tube = out ? curve(out, under, over) : () => 0, own = harmonics(shape, hz, rest), extra = nasal ? curve(nasal, 0, 0) : () => 0, h = hills(seed, hill, 7), more = (force - .8) * lean;
  const strength = (f, k) => tube(f) + own(k) + (k % 2 ? 0 : odd * clamp(1.4 - f / cut)) + extra(f) + more * clamp(Math.log2(f / from), -2, 3) + h(f);
  const now = seed * 131 + note + take * 977, sound = near(sway(steady({ rate, hz, seconds, seed: now, lufs, strength, breath: (f, k) => strength(f, k) + breath, hiss: hiss && { at: from, q: .5, ...hiss }, attack, late, scoop, burst, burstTime: .03, drift, alive, parts, pulse, top }), rate, wobble, now), rate, around, seed); if (around) even(sound, rate, lufs); return sound;
}
/**
 * Five weak copies of the tone that come 1 to 20 ms late, as from the ground, a wall and the player, and each one comes and goes slowly, because the player moves. Each harmonic meets them in its own way. So it is stronger or weaker than on the note before, and it changes in a held note too.
 * Without them all notes have one smooth spectrum that stands still, and that is what sounds electric. On ten recordings of reed pipes and long trumpets the harmonics of two notes lie 3 to 7 dB apart from the mean curve, and they move by 3 to 4 dB inside a note. Before, ours had .5 dB of both. size: the strength of the copies beside the tone. calm: see flat().
 */
function near({ data, loop, ...more }, rate, size, seed, calm = .6) {
  if (!size) return { data, loop, ...more }; const r = dice(seed * 57 + 3), [from, to] = loop.map(t => Math.round(t * rate)), P = Math.ceil(.02 * rate), x = new Float32Array(P + to); x.set(data.subarray(0, to), P);
  const all = [1.2, 2.7, 5.1, 9.3, 17].map((ms, i) => ({ late: Math.round(ms * (.85 + .3 * r()) * rate / 1000), g: size * [.6, .5, .42, .36, .28][i] * (r() < .3 ? -1 : 1), w: 2 * Math.PI * (1 + Math.floor(r() * 5)) / (to - from), at: r() * 6.28 })), gain = i => all.map(({ g, w, at }) => g * (1 + .7 * Math.sin(at + w * (i - from))));
  const add = (a, end) => { for (let g = gain(a); a < end;) { const b = Math.min(end, a + 512), next = gain(b); five(x, data, P, a, b, all, g, next); a = b; g = next; } };
  add(0, from); x.copyWithin(from, to, to + P); add(from, to); if (calm) flat(data, from, to, rate, calm); for (let i = to; i < data.length; i++) data[i] = data[i - to + from]; return { data, loop, ...more }; // in the loop, what comes late at its start is from its end
}
/** When one harmonic is much stronger than the rest, the whole tone swells with it, by up to 5 dB, and a loop repeats that. In held notes of real pipes it is 1 to 3 dB. This takes a share of the swell out, in pieces of .1 s. */
function flat(x, from, to, rate, share) {
  const many = Math.round((to - from) / rate * 10), n = (to - from) / many, edge = k => from + Math.round(k * n), least = Math.min(0, 2 - Math.floor(from / n)) /* the note grows for .1 to .2 s: that stays */, all = new Map(); let mean = 0;
  for (let k = least; k < many; k++) { let s = 1e-9; for (let i = edge(k); i < edge(k + 1); i++) s += x[i] * x[i]; const v = Math.log(s / n); all.set(k, v); if (k >= 0) mean += v / many; }
  const at = k => Math.exp(-share / 2 * (((all.get(k % many ? k - 1 : many - 1) ?? mean) + (all.get(k % many) ?? mean)) / 2 - mean));
  for (let k = least - 1; k < many; k++) { let g = at(k); const a = edge(k), b = edge(k + 1), d = (at(k + 1) - g) / (b - a); for (let i = Math.max(0, a); i < b; i++) { x[i] *= g; g += d; } }
}
/** A short piece of near(): the strength of each copy goes from g to h. */
function five(x, y, P, a, b, [A, B, C, D, E], g, h) {
  const n = b - a, da = (h[0] - g[0]) / n, db = (h[1] - g[1]) / n, dc = (h[2] - g[2]) / n, dd = (h[3] - g[3]) / n, de = (h[4] - g[4]) / n; let [ga, gb, gc, gd, ge] = g; const p = P - A.late, q = P - B.late, r = P - C.late, s = P - D.late, t = P - E.late;
  for (let i = a; i < b; i++) { y[i] += ga * x[p + i] + gb * x[q + i] + gc * x[r + i] + gd * x[s + i] + ge * x[t + i]; ga += da; gb += db; gc += dc; gd += dd; ge += de; }
}
/**
 * The slow waves of the breath or the lips. No two of them are alike: each one is up to a tenth shorter or longer and a third weaker or stronger than the next. A sound that is the same in each wave seems made by a machine.
 * wobble: { rate, cents, db, after }: waves in a second, how far the pitch goes, how much louder it gets, and the seconds until they begin. Whole waves fit into the loop, so the pitch stays where it is.
 */
function sway({ data, loop, ...more }, rate, wobble, seed) {
  if (!wobble) return { data, loop, ...more }; const { rate: often, cents = 0, db = 0, after = .25 } = wobble, [a, b] = loop.map(t => Math.round(t * rate)), size = b - a, r = dice(seed * 31 + 7), count = Math.max(1, Math.round(often * size / rate)), from = Math.max(a, Math.ceil((after + .35) * rate)), to = from + size, n = to + 64, x = padded(new Float32Array(n + 64)), out = new Float32Array(n), t = kernel(1), wide = cents * Math.LN2 / 1200, loud = lin(db) - 1;
  for (let i = 0; i < n + 64; i++) x[HALF + i] = i < b ? data[i] : x[HALF + i - size]; // some more of the tone before the loop, so that the waves can grow
  const parts = Array.from({ length: count }, () => 1 + .1 * (2 * r() - 1)), all = parts.reduce((p, q) => p + q); let at = from; const waves = parts.map((p, i) => { const long = i === count - 1 ? to - at : Math.round(p / all * size), w = { at, long, deep: 1 + .33 * (2 * r() - 1) }; at += long; return w; }); // now those before the loop
  for (let at = from; at > after * rate;) { const long = Math.round(rate / often * (1 + .1 * (2 * r() - 1))); at -= long; waves.unshift({ at, long, deep: (1 + .33 * (2 * r() - 1)) * smooth((at / rate - after) / .3 + .4) }); } out.set(x.subarray(HALF, HALF + Math.max(0, waves[0].at)));
  for (const { at, long, deep } of waves) turned(x, out, at, at + long, wide * deep * long / 2 / Math.PI, loud * deep, 2 * Math.PI / long, t);
  for (let i = to; i < n; i++) out[i] = out[i - size]; return { data: out, loop: [from / rate, to / rate], ...more };
}
/** One wave of sway(): writes y[a] to y[b - 1], each one from 14 samples of x that lie up to 2 `by` samples further on, and by `loud` stronger or weaker. */
function turned(x, y, a, b, by, loud, w, t) {
  const C = Math.cos(w), S = Math.sin(w); let c = 1, s = 0; for (let i = a; i < b; i++) {
    const p = i + by * (1 - c), j = Math.floor(p) + 1, q = ((p + 1 - j) * PHASES | 0) * TAPS, z = c * C - s * S;
    if (i >= 0) y[i] = (1 + loud * s) * (x[j] * t[q] + x[j + 1] * t[q + 1] + x[j + 2] * t[q + 2] + x[j + 3] * t[q + 3] + x[j + 4] * t[q + 4] + x[j + 5] * t[q + 5] + x[j + 6] * t[q + 6] + x[j + 7] * t[q + 7] + x[j + 8] * t[q + 8] + x[j + 9] * t[q + 9] + x[j + 10] * t[q + 10] + x[j + 11] * t[q + 11] + x[j + 12] * t[q + 12] + x[j + 13] * t[q + 13]); s = s * C + c * S; c = z;
  }
}
let hail = null;
/**
 * The noise of the breath, as the tube lets it out. The noise runs through the tube again and again, so it is loud near the own tones of the tube, 1, 3, 5 ... times the note in a tube that is closed below, and weaker between them. Adds it to a sound, the same in each turn of the loop.
 * db: its strength beside the tone. top: Hz, above it the breath gets weaker. ring: how much comes back from the end of the tube, 0 to 1. rise: seconds from silence on. push: dB that the breath is stronger at the start, before the tone stands, and fade: seconds until a third of that is left.
 */
function wind(sound, rate, hz, { db, closed = false, top = 3000, ring = .8, rise = .02, push = 6, fade = .06, seed = 1 }) {
  hail ??= Float32Array.from({ length: 65536 }, (r => () => r() + r() - 1)(dice(77))); const { data } = sound, [from, to] = sound.loop.map(t => Math.round(t * rate)), size = to - from, y = new Float32Array(to), skip = seed * 7919 & 65535;
  const w = 2 * Math.PI * Math.min(top, rate * .3) / rate, al = Math.sin(w) / 1.2, d = 1 + al, b0 = (1 - Math.cos(w)) / 2 / d, a1 = -2 * Math.cos(w) / d, a2 = (1 - al) / d, low = 1 - Math.exp(-3.5 * hz / rate), soft = 1 - Math.exp(-2 * Math.PI * 4500 / rate), v = 2 * Math.PI * hz / rate, late = Math.atan2((1 - soft) * Math.sin(v), 1 - (1 - soft) * Math.cos(v)) / v, way = rate / hz / (closed ? 2 : 1) - late, D = Math.floor(way), part = way - D, g = closed ? -ring : ring;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, deep = 0, back = 0, sum = 0, j = size - from % size;
  for (let i = 0; i < to; i++) {
    if (j >= size) j = 0; const x = hail[(j++ + skip) & 65535], u = b0 * (x + 2 * x1 + x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = u; deep += low * (u - deep);
    if (i > D) back += soft * (y[i - D] + part * (y[i - D - 1] - y[i - D]) - back); const o = y[i] = u - deep + g * back; if (i >= from) sum += o * o;
  }
  const gain = lin(db) * strengthOf(sound, rate) / Math.sqrt(sum / size), up = rise * rate, down = Math.exp(-1 / rate / fade); let extra = lin(push) - 1;
  for (let i = 0; i < from; i++) { data[i] += gain * y[i] * smooth(i / up) * (1 + extra * smooth((from - i) / from * 3)); extra *= down; } for (let i = from; i < to; i++) data[i] += gain * y[i]; for (let i = to; i < data.length; i++) data[i] = data[i - size];
}

/**
 * A jet of air on an edge, for one flute, two tubes at once or a group: { data, loop }.
 * shape: see harmonics(). parts: the tubes that sound together, [{ cents, db, times }]. breath: dB by which the first harmonics tremble. wind: the noise of the breath, see wind(). hiss: a band of noise. wobble: see sway().
 * voice: { times, cents, db, mouth }: the player hums into the flute, so many times the note, and the closed mouth lets little through above so many Hz.
 * roll: { rate, depth, keep }: a tube that is blown so hard that it swings in two ways at once. All harmonics but those in keep come and go so many times in a second. Each tube of a group does it in its own time. around: see near().
 */
export function flutes({ rate, note = 60, hz, force = .8, shape = [0, -14, -20, -28, -34], rest = 6, breath = -36, hiss = null, wobble = { rate: 5, cents: 6, db: 1 }, attack = .07, late = .12, scoop = 25, burst = 3, drift = 3, alive = 1.2, hill = 1.5, lean = 14, parts = [{}], voice = null, roll = null, wind: air = null, around = 0, seconds = 2.3, seed = 1, take = 0, lufs = -20 }) {
  const own = harmonics(shape, hz, rest), h = hills(seed, hill, 6), more = (force - .8) * lean, now = seed * 131 + note + take * 977, line = voice ? hz * voice.times * 1.03 : 0, all = voice ? [...parts, voice] : parts;
  const strength = (f, k) => (f / k < line ? -4 * Math.log2(k) - 12 * Math.max(0, Math.log2(f / voice.mouth)) : own(k) + (k > 1 ? more * Math.min(1.8, Math.log2(k)) + h(f) - 5 * Math.max(0, Math.log2(f / 4500)) : 0));
  const o = { rate, hz, seconds, seed: now, lufs, attack: attack * clamp((hz / 440) ** -.5, .6, 1.7), late, scoop, burst, burstTime: .03, drift, alive, pulse: .3, breath: (f, k) => breath - 6 * Math.log2(k), hiss };
  const sound = roll ? rolling(o, strength, all, roll) : steady({ ...o, strength, parts: all });
  const sum = parts.reduce((t, { db = 0 }) => t + lin(2 * db), 0); if (air) parts.forEach(({ cents = 0, db = 0, times = 1 }, no) => wind(sound, rate, hz * times * 2 ** (cents / 1200), { ...air, db: air.db + db - 10 * Math.log10(sum), seed: now + 7 * no })); // each tube has a breath of its own
  return even(near(sway(sound, rate, wobble, now), rate, around, seed), rate, lufs);
}
/** The flutes of a group that swing in two ways at once: the harmonics in keep of all of them, and then the others of each one, which come and go. */
function rolling(o, strength, parts, { rate: often, depth = .8, keep = [] }) {
  const { rate, hz } = o, held = (f, k) => (keep.includes(k) ? strength(f, k) : -150), free = (f, k) => (keep.includes(k) ? -150 : strength(f, k));
  const want = (s, list) => Math.sqrt(list.reduce((sum, { cents = 0, db = 0 }) => { for (let k = 1, f = hz * 2 ** (cents / 1200); k * f < 12000; k++) sum += lin(2 * (s(k * f, k) + db)) / 2; return sum; }, 0));
  const all = steady({ ...o, strength: held, parts }), { data } = all, [a, b] = all.loop, g = want(held, parts) / strengthOf(all, rate); for (let i = 0; i < data.length; i++) data[i] *= g; // steady() gives each layer the same loudness: here they get their own again
  parts.forEach((p, no) => {
    const one = steady({ ...o, seed: o.seed + 13 * no + 5, strength: free, parts: [p], breath: null, hiss: null }), g = want(free, [p]) / strengthOf(one, rate), w = 2 * Math.PI * Math.round(often * (1 + .11 * no) * (b - a)) / (b - a) / rate, from = Math.round(a * rate);
    for (let i = 0; i < data.length; i++) data[i] += one.data[i] * g * (1 - depth * (.5 + .5 * Math.sin(w * (i - from) + 1.7 * no)));
  });
  return even(all, rate, o.lufs);
}

/**
 * A free reed of metal in its pipe. It sounds when the player blows and when he draws: { data, loop }. The loop holds one breath out and one breath in, or one breath when both sound the same, so the note has no end.
 * blow, draw: the harmonics for each way of the breath, see harmonics(). Without draw both ways are the same, and the tone gets brighter in the middle of a breath: dim says by how many dB for each octave it is darker when it is soft. louder: dB that the breath in is stronger.
 * pipe: the lowest own tone of a pipe that is closed at the reed, as a part of the note. The pipe helps the harmonics near its own tones, which are 1, 3, 5 ... times that.
 * turn: { seconds, least, ease }: how long one way of the breath lasts, how strong the note is when the breath turns, 0 to 1, and how many seconds it needs to grow again.
 * breath, hiss, around: see reeds(). In recordings of a harmonica and a melodica the harmonics stand 35 to 45 dB above the noise between them. They stand still there, as they do here, but no two notes have the same color.
 */
export function tongues({ rate, note = 60, hz, force = .8, blow, draw = null, rest = 3, dim = 4, louder = 0, pipe = 0, air = 12000, turn: { seconds: way, least, ease }, breath = -19, hiss = { db: -30 }, attack = .06, scoop = -8, burst = .6, drift = 1, alive = .8, hill = 2, pulse = .8, around = .4, seconds = 1.6, seed = 1, take = 0, lufs = -20 }) {
  const h = hills(seed, hill, 7), more = (force - .8) * 9, own = pipe ? k => -20 * Math.log10(Math.hypot(Math.cos(Math.PI / 2 * k / pipe), .36)) : () => 0;
  const voice = (shape, tilt) => { const s = harmonics(shape, hz, rest), strength = (f, k) => s(k) + own(k) + h(f) + (more - tilt) * Math.log2(k) - 12 * Math.max(0, Math.log2(f / air)); return steady({ rate, hz, seconds, seed: seed * 131 + note + take * 977, lufs, strength, breath: (f, k) => strength(f, k) + breath, hiss: hiss && { at: 2500, q: .5, ...hiss }, attack, late: .03, scoop, burst, burstTime: .03, drift, alive, pulse }); };
  const one = voice(blow, draw ? 0 : dim), two = voice(draw ?? blow, 0), [a, b] = one.loop.map(t => Math.round(t * rate)), size = b - a, ways = draw ? 2 : 1, whole = Math.max(1, Math.round(ways * way * rate / size)) * size, half = whole / ways, data = new Float32Array(a + whole + 64), gain = lin(louder);
  for (let i = 0; i < data.length; i++) { // the same short stretch of the tone again and again, under a breath that takes much longer
    const j = i < a ? i : a + (i - a) % size, t = i % (2 * half), into = t % half, up = smooth(Math.min(into, half - into) / rate / ease), g = least + (1 - least) * up, change = smooth(.5 + Math.min(into, half - into) / rate / .05), out = t < half ? 1 - change : change, w = draw ? out : up; data[i] = g * ((1 - w) * one.data[j] + w * (draw ? gain : 1) * two.data[j]);
  }
  const from = Math.max(0, Math.round((draw ? 1.5 : .5) * half - rate / 2)), sound = near({ data, loop: [a / rate, (a + whole) / rate], hz: one.hz }, rate, around, seed, .15 /* a breath may swell */); level(data, rate, { lufs, from, to: from + rate }); return sound; // measured in the middle of a breath
}

/**
 * One long string that a piece of quill drives with the breath: { data, loop }. The string has all the harmonics of string Hz, and the mouth makes one of them loud: the one that is nearest to the note.
 * wide: Hz of the band that the mouth lets through. lift: how many dB louder it makes it. low: dB of all other harmonics of the string, beside a loud one near 0. These follow a real jew's harp, whose tongue has nearly the pitch of this string: the harmonics next to the loud one are only 5 to 15 dB weaker. A narrow band gives a bare whistle that sounds electric.
 */
export function quill({ rate, note = 69, hz, force = .8, string, wide = 105, lift = 24, low = -22, breath = -7, hiss = { db: -26 }, attack = .035, scoop = 30, burst = 5, drift = 4, alive = 4.5, around = .6, seconds = 2, seed = 1, take = 0, lufs = -20 }) {
  const k = Math.max(1, Math.round(hz / string)), f0 = hz / k, more = (force - .8) * 12, h = hills(seed, 3, 7), mouth = f => lift / (1 + ((f - hz) / wide) ** 2) + (lift * .4 - 9) / (1 + ((f - 2 * hz) / wide / 3) ** 2);
  const strength = (f, n) => low - (n < 5 ? 3 : 0) - 6 * Math.max(0, Math.log2(f / 600)) + mouth(f) + more * Math.max(0, Math.log2(f / 900)) + h(f);
  return { ...even(near(steady({ rate, hz: f0, seconds, seed: seed * 131 + note + take * 977, lufs, strength, breath: f => strength(f, f / f0) + breath, hiss: hiss && { at: hz, q: 3, ...hiss }, attack, late: .02, scoop, burst, burstTime: .05, drift, alive, pulse: .9 }), rate, around, seed), rate, lufs), string: f0, harmonic: k };
}

/** One body with two voices: buzzing lips below the note `below`, and a jet of air on the edge above it. trumpet and flute have the values for lips() and flutes(). */
export const both = ({ below, trumpet, flute, take = 0, ...o }) => (o.hz < 440 * 2 ** ((below - 69.5) / 12) ? horn({ ...o, ...trumpet, take }) : flutes({ ...o, ...flute, take }));
/** The lips of tubes.js, and each blast differs a little from the one before. around: see near(). */
export const horn = ({ take = 0, wobble = null, around = .75, drift = 5, seconds = 2, ...o }) => even(near(sway(lips({ ...o, drift, seconds, note: o.note + take / 64 }), o.rate, wobble, o.note + 977 * take), o.rate, around, o.seed), o.rate, o.lufs ?? -20);

/**
 * A recipe that plays. Three takes of each note, one after the other: no two blasts in a row are the same. A drone does not change with them.
 * tones: an instrument with a few notes only plays the nearest one of them, whatever key goes down. A pipe with a drone (hum): a key below the melody pipe gives the long pipe alone.
 */
const played = make => { const play = recipe(make); let turn = 0; return (c, out, { hum, tones, ...o }) => play(c, out, { ...o, ...(tones && nearest(tones, o.hz)), take: turn++ % 3, hum: hum && !(o.note < o.below - .5) ? { ...hum, take: 0 } : null }); };
/** The voices, for a mixer that wants the samples, and the recipes, for the page. */
export const airMakes = { airReeds: reeds, airFlutes: flutes, airTongues: tongues, airQuill: quill, airBoth: both, airHorn: horn };
export const worldAir = Object.fromEntries(Object.entries(airMakes).map(([name, make]) => [name, played(make)]));
