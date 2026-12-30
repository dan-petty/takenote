// Calculated voices of tubes: reeds, lips, air jets and free reeds. Pure arithmetic, no browser code. The measures come with each instrument from data/sounds.json.
// Each voice is a source, the pulse of the reed or the lips, and a filter, the tube that lets some frequencies out better than others. A tube of another length moves the filter.
import { clamp, curve, hills, mix, steady } from './tone.js';

/** What leaves the instrument, in dB over frequency, measured on several notes of free recordings, and the length of the tube in meters that it belongs to. even: how much weaker the even harmonics are, for a tube that is closed at the reed. */
export const MEASURED = {
  oboe: { tube: .64, out: { 180: -30, 225: -16, 283: -8, 357: -3, 500: 0, 800: -2, 1270: -1, 1600: -6, 2016: -16, 2540: -25, 3200: -29, 4032: -31, 5080: -37, 6400: -48, 9000: -58 }, under: 26 },
  bassoon: { tube: 2.55, out: { 63: -42, 79: -28, 100: -17, 140: -10, 252: -10, 317: -6, 400: -1, 504: 0, 635: -3, 800: -10, 1008: -20, 1270: -29, 1600: -38, 2016: -45, 2540: -52, 4032: -62, 8000: -76 }, under: 40 },
  clarinet: { tube: .66, out: { 100: -10, 200: -2, 400: 0, 635: -2, 800: -9, 1008: -17, 1270: -20, 1600: -27, 2016: -32, 2540: -34, 3200: -38, 4032: -43, 5080: -50, 6400: -58, 9000: -67 }, under: 6, even: { 100: -12, 200: -22, 317: -29, 504: -26, 800: -21, 1008: -18, 1270: -11, 1600: -6, 2540: -1, 3200: 0 } },
  saxophone: { tube: 1.4, out: { 63: -26, 100: -16, 159: -8, 252: -4, 400: 0, 504: -3, 635: -8, 800: -14, 1270: -19, 1600: -24, 2540: -31, 4032: -37, 6400: -44, 9000: -54 }, under: 16 },
  flute: { tube: .6, out: { 260: 0, 400: -3, 520: -12, 800: -18, 1270: -26, 1600: -29, 2016: -33, 2540: -42, 3200: -52, 5080: -64, 8000: -74 }, under: 3 },
  freereed: { tube: 1, out: { 100: -4, 252: 0, 400: 0, 635: -6, 1008: -13, 1600: -11, 2016: -11, 2540: -14, 3200: -16, 4032: -20, 5080: -23, 6400: -30, 8063: -38, 10159: -44 }, under: 3 },
};
const seen = new Map(), of = key => { let c = seen.get(key); if (!c) { const m = MEASURED[key]; c = { out: curve(m.out, m.under, -14), even: m.even ? curve(m.even, 0, 0) : null, tube: m.tube }; seen.set(key, c); } return c; };

/**
 * A reed that beats at the end of a tube: { data, loop }. like: the instrument whose spectrum was measured. tube: the length in meters. The filter moves by (length / measured length) to the power of follow, because the bore grows less than the length.
 * even: dB for even harmonics of a cylinder, which stops them only up to its cutoff frequency (cut, in Hz). nasal: { hz: dB }, more or less at some frequencies. bright: dB for each octave above 1200 Hz. buzz: dB of a harmonic series that falls slowly, as from a hard reed under a cap.
 */
export function reed({ rate, note = 60, hz, force = .8, like = 'oboe', tube = null, follow = .75, even = null, cut = 1500, bright = 0, buzz = null, nasal = null, hill = 3, breath = -44, hiss = { db: -47 }, wobble = null, attack = .045, late = .03, scoop = 12, burst = 1.5, drift = 2, alive = .8, parts, pulse = .6, seconds = 2.4, seed = 1, lufs = -20 }) {
  const m = of(like), move = tube ? (m.tube / tube) ** follow : 1, h = hills(seed, hill, 7), extra = nasal ? curve(nasal, 0, 0) : null, lean = (force - .8) * 9;
  const strength = (f, k) => { let d = m.out(f / move); if (k % 2 === 0) d += even != null ? even * clamp(1.4 - f / cut) : m.even ? m.even(f / move) : 0; if (buzz != null) d = 10 * Math.log10(10 ** (d / 10) + 10 ** ((buzz - 5 * Math.max(0, Math.log2(f / 2200)) - 6 * Math.max(0, Math.log2(300 / f)) + (k % 2 === 0 && even != null ? even * .5 * clamp(1.6 - f / cut) : 0)) / 10)); return d + (extra ? extra(f) : 0) + bright * Math.max(0, Math.log2(f / 1200)) + lean * clamp(Math.log2(f / (900 * move)), -2, 3) + h(f); };
  return steady({ rate, hz, seconds, seed: seed * 131 + note, lufs, strength, breath: (f, k) => Math.max(strength(f, k) - 34, breath - 9 * Math.abs(Math.log2(f / (1100 * move)))), hiss: hiss && { at: 1100 * move, q: .5, ...hiss }, attack, late, scoop, burst, burstTime: .03, wobble, drift, alive, parts, pulse });
}

/**
 * Lips on a tube with a bell or an open end: { data, loop }. Lips open and close softly. Loud notes grow steep in the tube, so the high harmonics grow much faster than the low ones: the spectrum falls by so many dB for each kHz, and by less when it is loud.
 * fall: [soft, loud] in dB for each kHz. flat: [soft, loud] in Hz, where the fall begins. bell: Hz below which the bell keeps the sound in the tube. bands: { hz: dB }, resonances of the cup and the bore. floor: dB of the highest harmonics that stay at all, 12 more when it is loud. holes: finger holes let the tone out, so that it varies from note to note.
 */
export function lips({ rate, hz, force = .8, fall = [23, 12], flat = [350, 900], bell = 200, steep = 7, bands = null, hill = 2.5, floor = -64, breath = -50, hiss = { db: -47 }, wobble = null, attack = .06, late = .09, scoop = 22, burst = 2, drift = 2, alive = .9, pulse = .75, seconds = 2.4, seed = 1, note = 60, holes = 0, lufs = -20 }) {
  const x = clamp((force - .35) / .6), a = fall[0] * (fall[1] / fall[0]) ** x, from = mix(flat[0], flat[1], x), h = hills(seed, hill, 6), extra = bands ? curve(bands, 0, 0) : null, own = holes ? Math.sin(note * 2.4) * holes : 0;
  const strength = f => { const d = -a * (Math.hypot(Math.max(0, f - from * .5), 60) - 60) / 1000 * clamp(.45 + f / from / 1.8) - steep / 2 * Math.log2(1 + (bell / f) ** 2) + (extra ? extra(f) : 0) + own * Math.log2(Math.max(1, f / hz)); return 10 * Math.log10(10 ** (d / 10) + 10 ** ((floor + 12 * x - 6 * Math.log2(Math.max(1, f / 1800))) / 10)) + h(f); };
  return steady({ rate, hz, seconds, seed: seed * 131 + note, lufs, strength, breath: f => Math.max(strength(f) - 33, breath - 8 * Math.abs(Math.log2(f / 700))), hiss: hiss && { at: 700, q: .5, ...hiss }, attack: attack * clamp((hz / 200) ** -.3, .6, 1.8), late, scoop, burst, burstTime: .035, wobble, drift, alive, pulse });
}

/**
 * A jet of air on an edge: { data, loop }. Nearly a pure tone, with the noise of the breath. shape: dB of harmonics 1, 2, 3 ... and of all after them 8 dB less each. chiff: how strong the breath is before the tone stands. closed: a pipe with a stopper, as in panpipes.
 */
export function jet({ rate, note = 60, hz, force = .8, shape = [0, -14, -20, -28, -34], breath = -36, hiss = { db: -44 }, tube = .6, wobble = { rate: 5, cents: 6, db: 1 }, attack = .07, scoop = 25, chiff = 4, drift = 3, alive = 1.2, hill = 2, seconds = 2.4, seed = 1, lufs = -20 }) {
  const n = shape.length, h = hills(seed, hill, 6), lean = (force - .8) * 16, strength = (f, k) => (k <= n ? shape[k - 1] : shape[n - 1] - 7 * (k - n)) + (k > 1 ? lean * Math.min(1.6, Math.log2(k)) + h(f) - 5 * Math.max(0, Math.log2(f / 4500)) : 0);
  return steady({ rate, hz, seconds, seed: seed * 131 + note, lufs, strength, breath: (f, k) => breath - (k > 1 ? 3 + 2.5 * Math.log2(k) : 0) - 3 * Math.max(0, Math.log2(f / 3500)), hiss: { at: clamp(hz * 2.2, 900, 6000), q: .7, ...hiss }, attack, late: .12, scoop, burst: chiff, burstTime: .035, wobble, drift, alive, pulse: .3 });
}

/** The ways to blow: the name in data/sounds.json and its function. */
export const TUBES = { reed, lips, jet };
