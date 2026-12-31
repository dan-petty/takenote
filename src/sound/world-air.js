// Calculated voices of flutes, reeds, mouth organs and long trumpets from the whole world. Pure arithmetic without browser code, so that node can test it.
// The measures of each instrument come from data/sounds.json. Some of the spectra were measured on free recordings of the same kind of instrument: tools/sound/world-air.json names them.
import { recipe } from './acoustic.js';
import { clamp, curve, dice, hills, level, lin, mix, steady } from './tone.js';
import { lips } from './tubes.js';

const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
/** The dB of harmonic k out of a list for harmonics 1, 2, 3 ... After the last one each is weaker by rest dB. */
const after = (list, k, rest) => (k <= list.length ? list[k - 1] : list.at(-1) - rest * (k - list.length));
/** The harmonics of a note: one list for all notes, or a list for some of them, { 60: [0, -20], 67: [0, -28] }. Between two of those the strengths go over from one to the other. */
function harmonics(shape, hz, rest = 6) {
  if (!shape) return () => 0; if (Array.isArray(shape)) return k => after(shape, k, rest);
  const notes = Object.keys(shape).map(Number).sort((a, b) => a - b), n = clamp(69 + 12 * Math.log2(hz / 440), notes[0], notes.at(-1)), up = notes.find(v => v >= n), low = notes.findLast(v => v <= n), x = up === low ? 0 : (n - low) / (up - low);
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
 * lean: how many dB brighter a loud note is for each octave above from, in Hz. breath: dB of the noise around each harmonic, below that harmonic. parts: tubes that sound together, as in steady(). below and low: see which(). first: see caught().
 */
export function reeds({ rate, ...all }) {
  const { note = 60, hz, force = .8, out = null, shape = null, rest = 6, odd = 0, cut = 1500, nasal = null, under = 12, over = -18, lean = 9, from = 900, hill = 2, breath = -34, hiss = { db: -48 }, wobble = null, attack = .045, late = .03, scoop = 12, burst = 1.5, drift = 2, alive = .9, parts, pulse = .6, top = 12000, seconds = 2.3, seed = 1, take = 0, first = null, lufs = -20 } = which(all);
  const tube = out ? curve(out, under, over) : () => 0, own = harmonics(shape, hz, rest), extra = nasal ? curve(nasal, 0, 0) : () => 0, h = hills(seed, hill, 7), more = (force - .8) * lean;
  const strength = (f, k) => tube(f) + own(k) + (k % 2 ? 0 : odd * clamp(1.4 - f / cut)) + extra(f) + more * clamp(Math.log2(f / from), -2, 3) + h(f);
  const sound = steady({ rate, hz, seconds, seed: seed * 131 + note + take * 977, lufs, strength, breath: (f, k) => strength(f, k) + breath, hiss: hiss && { at: from, q: .5, ...hiss }, attack, late, scoop, burst, burstTime: .03, wobble, drift, alive, parts, pulse, top }); return first ? caught(sound, rate, first) : sound;
}
/** A free reed of metal swings at its own pitch for a moment, before the pipe catches it: a short, soft tone, and then the note. hz: the pitch of the reed alone. db: below the note. time: how long it lasts, in seconds. */
function caught({ data, loop, ...more }, rate, { hz, db, time }) {
  const n = Math.round(time * rate), wait = Math.round(.7 * n), out = new Float32Array(data.length + wait), g = lin(db) * Math.SQRT2 * strengthOf({ data, loop }, rate), w = 2 * Math.PI * hz / rate; out.set(data, wait);
  for (let i = 0; i < n; i++) out[i] += g * Math.sin(Math.PI * i / n) ** 2 * (Math.sin(w * i) + .2 * Math.sin(2 * w * i) + .1 * Math.sin(3 * w * i)); return { data: out, loop: loop.map(t => t + wait / rate), ...more };
}

/** The puff of air at the start of a note. It wakes the tube before the tone stands, so one hears the higher tones of the tube first. Adds noise to data. tones: [times the note, dB]. It rises from zero in rise seconds and is 60 dB weaker after time seconds, and it ends before the loop. */
function puff({ data, loop }, rate, hz, { db, tones, rise = .012, time = .2, q = 6, seed = 1 }) {
  const n = Math.min(Math.round(loop[0] * rate), Math.round(time * rate)), r = dice(seed), white = Float32Array.from({ length: n }, () => r() + r() - 1), up = rise * rate, fall = -6.9 / (time * rate);
  for (const [times, more] of tones) {
    const f = hz * times; if (f > rate * .4) continue; const w = 2 * Math.PI * f / rate, al = Math.sin(w) / 2 / q, d = 1 + al, b = al / d, a1 = -2 * Math.cos(w) / d, a2 = (1 - al) / d, g = lin(db + more) / .41 / Math.sqrt(Math.PI * f / q / rate); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) { const x = white[i], y = b * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; data[i] += y * g * smooth(i / up) * Math.exp(fall * i) * smooth((n - i) / (.2 * n)); }
  }
}

/**
 * A jet of air on an edge, for one flute, two tubes at once or a group: { data, loop }.
 * shape: see harmonics(). parts: the tubes that sound together, [{ cents, db, times }]. breath: dB of the noise around each harmonic. hiss: noise between them. tongue: the puff at the start, see puff(), with db below the tone.
 * voice: { times, cents, db, mouth }: the player hums into the flute, so many times the note, and the closed mouth lets little through above so many Hz.
 * roll: { rate, depth, keep }: a tube that is blown so hard that it swings in two ways at once. All harmonics but those in keep come and go so many times in a second. Each tube of a group does it in its own time.
 */
export function flutes({ rate, note = 60, hz, force = .8, shape = [0, -14, -20, -28, -34], rest = 6, breath = -36, hiss = { db: -44 }, wobble = { rate: 5, cents: 6, db: 1 }, attack = .07, late = .12, scoop = 25, burst = 3, drift = 3, alive = 1.2, hill = 1.5, lean = 14, parts = [{}], voice = null, roll = null, tongue = null, seconds = 2.3, seed = 1, take = 0, lufs = -20 }) {
  const own = harmonics(shape, hz, rest), h = hills(seed, hill, 6), more = (force - .8) * lean, now = seed * 131 + note + take * 977, line = voice ? hz * voice.times * 1.03 : 0, all = voice ? [...parts, voice] : parts;
  const strength = (f, k) => (f / k < line ? -4 * Math.log2(k) - 12 * Math.max(0, Math.log2(f / voice.mouth)) : own(k) + (k > 1 ? more * Math.min(1.8, Math.log2(k)) + h(f) - 5 * Math.max(0, Math.log2(f / 4500)) : 0));
  const o = { rate, hz, seconds, seed: now, lufs, attack: attack * clamp((hz / 440) ** -.5, .6, 1.7), late, scoop, burst, burstTime: .03, wobble, drift, alive, pulse: .3, breath: (f, k) => breath - (k > 1 ? 3 + 2.5 * Math.log2(k) : 0) - 3 * Math.max(0, Math.log2(f / 3500)), hiss: hiss && { at: clamp(hz * 2.2, 900, 6000), q: .7, ...hiss } };
  const sound = roll ? rolling(o, strength, all, roll) : steady({ ...o, strength, parts: all });
  if (tongue) puff(sound, rate, hz, { ...tongue, db: tongue.db + 20 * Math.log10(strengthOf(sound, rate)), time: (tongue.time ?? .2) * clamp((hz / 300) ** -.4, .6, 1.5), seed: now }); return sound;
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
 * A free reed of metal in its pipe. It sounds when the player blows and when he draws: { data, loop }. The loop holds one breath out and one breath in, so the note has no end.
 * blow, draw: the harmonics for each way of the breath, see harmonics(). Without draw both ways are the same, and the tone gets brighter in the middle of a breath: dim says by how many dB for each octave it is darker when it is soft. louder: dB that the breath in is stronger.
 * pipe: the lowest own tone of a pipe that is closed at the reed, as a part of the note. The pipe helps the harmonics near its own tones, which are 1, 3, 5 ... times that.
 * turn: { seconds, least, ease }: how long one way of the breath lasts, how strong the note is when the breath turns, 0 to 1, and how many seconds it needs to grow again.
 */
export function tongues({ rate, note = 60, hz, force = .8, blow, draw = null, rest = 3, dim = 4, louder = 0, pipe = 0, air = 12000, turn: { seconds: way, least, ease }, breath = -46, hiss = { db: -52 }, attack = .06, scoop = -8, burst = .6, drift = 1, alive = .8, hill = 2, pulse = .8, seconds = 1.6, seed = 1, take = 0, lufs = -20 }) {
  const h = hills(seed, hill, 7), more = (force - .8) * 9, own = pipe ? k => -20 * Math.log10(Math.hypot(Math.cos(Math.PI / 2 * k / pipe), .36)) : () => 0;
  const voice = (shape, tilt) => { const s = harmonics(shape, hz, rest), strength = (f, k) => s(k) + own(k) + h(f) + (more - tilt) * Math.log2(k) - 12 * Math.max(0, Math.log2(f / air)); return steady({ rate, hz, seconds, seed: seed * 131 + note + take * 977, lufs, strength, breath: (f, k) => strength(f, k) + breath, hiss: hiss && { at: 2500, q: .5, ...hiss }, attack, late: .03, scoop, burst, burstTime: .03, drift, alive, pulse }); };
  const one = voice(blow, draw ? 0 : dim), two = voice(draw ?? blow, 0), [a, b] = one.loop.map(t => Math.round(t * rate)), size = b - a, times = Math.max(1, Math.round(2 * way * rate / size)), half = times * size / 2, data = new Float32Array(a + 2 * half + 64), gain = lin(louder);
  for (let i = 0; i < data.length; i++) { // the same short stretch of the tone again and again, under a breath that takes much longer
    const j = i < a ? i : a + (i - a) % size, t = i % (2 * half), into = t % half, up = smooth(Math.min(into, half - into) / rate / ease), g = least + (1 - least) * up, change = smooth(.5 + Math.min(into, half - into) / rate / .05), out = t < half ? 1 - change : change, w = draw ? out : up; data[i] = g * ((1 - w) * one.data[j] + w * (draw ? gain : 1) * two.data[j]);
  }
  const from = Math.max(0, Math.round((draw ? 1.5 : .5) * half - rate / 2)); level(data, rate, { lufs, from, to: from + rate }); return { data, loop: [a / rate, (a + 2 * half) / rate], hz: one.hz }; // measured in the middle of a breath
}

/**
 * One long string that a piece of quill drives with the breath: { data, loop }. The string has all the harmonics of string Hz, and the mouth makes one of them loud: the one that is nearest to the note.
 * wide: Hz of the band that the mouth lets through. lift: how many dB louder it makes it. low: dB of all other harmonics of the string, beside a loud one near 0.
 */
export function quill({ rate, note = 69, hz, force = .8, string, wide = 45, lift = 28, low = -26, breath = -20, hiss = { db: -30 }, attack = .035, scoop = 30, burst = 5, wobble = { rate: 5.5, cents: 5, db: 1.5 }, drift = 4, alive = 2, seconds = 2.4, seed = 1, take = 0, lufs = -20 }) {
  const k = Math.max(1, Math.round(hz / string)), f0 = hz / k, more = (force - .8) * 12, h = hills(seed, 3, 7), mouth = f => lift / (1 + ((f - hz) / wide) ** 2) + (lift * .4 - 9) / (1 + ((f - 2 * hz) / wide / 3) ** 2);
  const strength = (f, n) => low - (n < 5 ? 10 : 0) - 4 * Math.max(0, Math.log2(f / 600)) + mouth(f) + more * Math.max(0, Math.log2(f / 900)) + h(f);
  return { ...steady({ rate, hz: f0, seconds, seed: seed * 131 + note + take * 977, lufs, strength, breath: f => strength(f, f / f0) + breath, hiss: hiss && { at: hz, q: 3, ...hiss }, attack, late: .02, scoop, burst, burstTime: .05, wobble, drift, alive, pulse: .9, top: 7000 }), string: f0, harmonic: k };
}

/** One body with two voices: buzzing lips below the note `below`, and a jet of air on the edge above it. trumpet and flute have the values for lips() and flutes(). */
export const both = ({ below, trumpet, flute, take = 0, ...o }) => (o.hz < 440 * 2 ** ((below - 69.5) / 12) ? lips({ ...o, ...trumpet, note: o.note + take / 64 }) : flutes({ ...o, ...flute, take }));
/** The lips of tubes.js, and each blast differs a little from the one before. */
export const horn = ({ take = 0, ...o }) => lips({ ...o, note: o.note + take / 64 });

/**
 * A recipe that plays. Three takes of each note, one after the other: no two blasts in a row are the same. A drone does not change with them.
 * A pipe with a drone (hum): a key below the melody pipe gives the long pipe alone.
 */
const played = make => { const play = recipe(make); let turn = 0; return (c, out, { hum, ...o }) => play(c, out, { ...o, take: turn++ % 3, hum: hum && !(o.note < o.below - .5) ? { ...hum, take: 0 } : null }); };
/** The voices, for a mixer that wants the samples, and the recipes, for the page. */
export const airMakes = { airReeds: reeds, airFlutes: flutes, airTongues: tongues, airQuill: quill, airBoth: both, airHorn: horn };
export const worldAir = Object.fromEntries(Object.entries(airMakes).map(([name, make]) => [name, played(make)]));
