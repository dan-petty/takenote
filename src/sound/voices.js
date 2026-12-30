// Calculated voices of singers and of a beatboxer. Pure arithmetic, no browser code.
// The folds in the larynx give a harmonic series that falls by some 12 dB for each octave. The throat and the mouth let a few bands through: the formants. They make the vowel, and they stay where they are when the note changes.
import { clamp, dice, hills, level, lin, mix, steady } from './tone.js';

/** Formants of sung vowels: five bands with [Hz], [dB], [width in Hz]. The table of the Csound manual, appendix D. */
export const VOWELS = {
  soprano: { a: [[800, 1150, 2900, 3900, 4950], [0, -6, -32, -20, -50], [80, 90, 120, 130, 140]], o: [[450, 800, 2830, 3800, 4950], [0, -11, -22, -22, -50], [40, 80, 100, 120, 120]], u: [[325, 700, 2700, 3800, 4950], [0, -16, -35, -40, -60], [50, 60, 170, 180, 200]] },
  alto: { a: [[800, 1150, 2800, 3500, 4950], [0, -4, -20, -36, -60], [80, 90, 120, 130, 140]], o: [[450, 800, 2830, 3500, 4950], [0, -9, -16, -28, -55], [70, 80, 100, 130, 135]] },
  countertenor: { a: [[660, 1120, 2750, 3000, 3350], [0, -6, -23, -24, -38], [80, 90, 120, 130, 140]], o: [[430, 820, 2700, 3000, 3300], [0, -10, -26, -22, -34], [40, 80, 100, 120, 120]] },
  tenor: { a: [[650, 1080, 2650, 2900, 3250], [0, -6, -7, -8, -22], [80, 90, 120, 130, 140]], o: [[400, 800, 2600, 2800, 3000], [0, -10, -12, -12, -26], [70, 80, 100, 130, 135]] },
  bass: { a: [[600, 1040, 2250, 2450, 2750], [0, -7, -9, -9, -20], [60, 70, 110, 120, 130]], o: [[400, 750, 2400, 2600, 2900], [0, -11, -21, -20, -40], [40, 80, 100, 120, 120]] },
};
/** The dB that a throat lets through at each frequency, for a voice on a note. Above its first formant a singer opens the mouth and moves it up with the note. size: a smaller throat moves all formants up. ring: dB more for the bands near 3 kHz of a trained voice. */
export function throat({ voice = 'soprano', vowel = 'a', hz, size = 1, ring = 0, fall = 4 }) {
  const [F, A, W] = VOWELS[voice][vowel] ?? VOWELS[voice].a, f = F.map(v => v * size), up = Math.max(f[0], hz * 1.04); if (up > f[0]) { f[0] = up; f[1] = Math.max(f[1], up * 1.45); }
  const bands = f.map((v, i) => [v, lin(A[i] + (i > 1 ? ring : 0)), W[i] * (i > 1 ? 1.5 : 1.2) * size]); // the skirts of real formants are wider than those of the table
  return q => { let s = 0; for (const [v, a, w] of bands) { const d = (q - v) / w * 1.4, e = q < v ? 1 + d * d * .55 : 1 + d * d * .8; s += a * a / e; } return 10 * Math.log10(s + 1e-9) - fall * Math.max(0, Math.log2(q / 5200)) - 10 * clamp(2 * Math.log2(q / f[3] / 1.12)); }; // above the fourth formant recorded singers are 10 to 20 dB weaker than the skirts alone
}
/**
 * A singer who holds a vowel: { data, loop }. singers: several voices, each with its own pitch, vibrato and start.
 */
export function sung({ rate, note, hz, force = .8, voice = 'soprano', vowel = 'a', size = 1, ring = 0, breath = -42, wobble = { rate: 5.6, cents: 55, db: 1.2, after: .22 }, attack = .07, scoop = 45, singers = 1, spread = 9, fall = 3, seconds = 2.8, seed = 1, lufs = -20 }) {
  if (voice === 'choir') { voice = note < 53 ? 'bass' : note < 60 ? 'tenor' : note < 67 ? 'alto' : 'soprano'; }
  const t = throat({ voice, vowel, hz, size, ring }), h = hills(seed, 2, 6), lean = (force - .8) * 10, roll = dice(seed + 5), parts = Array.from({ length: singers }, (_, i) => ({ cents: i ? (roll() - .5) * 2 * spread : 0, db: i ? -1 - roll() * 2 : 0, wait: i ? roll() * .06 : 0, wobble: i ? .6 + roll() * .7 : 1 }));
  const strength = (f, k) => t(f) - fall * Math.log2(k) * .5 + lean * Math.max(0, Math.log2(f / 900)) + h(f) + (k === 1 ? 2 : 0);
  return steady({ rate, hz, seconds, seed: seed * 131 + note, lufs, strength, breath: f => t(f) + breath + 14, attack, late: .02, scoop, burst: .8, burstTime: .06, wobble, drift: 5, alive: 1, parts, pulse: singers > 1 ? 0 : .8, top: 9000 });
}
/**
 * One singer with two notes: { data, loop }. The note is the whistle, harmonic number 6 to 14 of a drone near C3, and the mouth makes this one harmonic loud. A low note is the drone itself, with its harmonic 8 above it.
 */
export function overtones({ rate, hz, force = .8, drone = 138, wide = 38, lift = 20, seconds = 2.8, seed = 1, lufs = -20 }) {
  const h = Math.max(1, Math.round(hz / drone)), f0 = hz / h, pick = h < 3 ? 8 : h, peak = f0 * pick, t = throat({ voice: 'bass', vowel: 'o', hz: f0 }), strength = (f, k) => Math.max(t(f) - 9 * clamp(Math.log2(f / 900)), -46) * .8 - 2.4 * Math.log2(k) - (k > 1 && k < 4 ? 4 : 0) + (h > 1 ? lift + 6 : lift - 8) / (1 + ((f - peak) / wide) ** 2) - 6 * Math.max(0, Math.log2(f / 3200));
  return { ...steady({ rate, hz: f0, seconds, seed, lufs, strength, breath: f => strength(f, f / f0) - 34, attack: .09, late: .05, scoop: 30, burst: 1, wobble: { rate: 5.2, cents: 9, db: 1.2, after: .3 }, drift: 4, alive: 1.4, pulse: .9, top: 7000 }), drone: f0, harmonic: h };
}

/** The strokes of a mouth, with the numbers that General MIDI has for a drum kit. */
const STROKES = { 35: 'kick', 36: 'kick', 37: 'rim', 38: 'snare', 39: 'clap', 40: 'snare', 42: 'hat', 44: 'hat', 46: 'open', 49: 'crash', 57: 'crash', 51: 'open', 54: 'hat' };
export const stroke = note => STROKES[note] ?? (note > 40 && note < 51 ? 'tom' : ['kick', 'hat', 'snare', 'rim', 'open', 'tom'][((note % 6) + 6) % 6]);
/** One stroke of a beatboxer: { data }. Pops, clicks and hisses of the lips, the tongue and the breath, no voice except in the deep pop and the hummed drum. */
export function beatbox({ rate, note, force = .8, lufs = -20 }) {
  const what = stroke(note), sec = { kick: .3, rim: .09, snare: .24, clap: .2, hat: .09, open: .38, crash: .7, tom: .32 }[what], n = Math.round(sec * rate), data = new Float32Array(n), r = dice(note * 7 + 3);
  const noise = (db, at, q, time, start = 0, rise = .001) => { const w = 2 * Math.PI * Math.min(at, rate * .42) / rate, al = Math.sin(w) / 2 / q, d = 1 + al, b0 = al / d, a1 = -2 * Math.cos(w) / d, a2 = (1 - al) / d, g = lin(db) * 5 * Math.sqrt(q * rate / 48 / at), o = Math.round(start * rate); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = o; i < n; i++) { const t = (i - o) / rate, x = r() - .5, y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; data[i] += y * g * Math.min(1, t / rise) * 10 ** (-3 * t / time); } };
  const pop = (db, high, low, slide, time, start = 0) => { let p = 0; const g = lin(db); for (let i = Math.round(start * rate), t = 0; i < n; i++, t += 1 / rate) { p += 2 * Math.PI * (low + (high - low) * Math.exp(-t / slide)) / rate; data[i] += g * Math.sin(p) * Math.min(1, t / .002) * 10 ** (-3 * t / time); } };
  if (what === 'kick') { pop(0, 210, 62, .022, .3); pop(-9, 420, 124, .018, .12); noise(-10, 420, 1, .05); noise(-22, 2200, .8, .03); }
  if (what === 'tom') { const f = 70 * 2 ** ((note - 41) / 12); pop(0, f * 1.7, f, .04, .4); pop(-8, f * 3.4, f * 2, .04, .22); pop(-16, f * 5, f * 3, .04, .15); noise(-16, 600, 1, .05); }
  if (what === 'rim') { noise(0, 1900, 3.5, .035); pop(-3, 1500, 980, .006, .03); noise(-12, 4200, 1.5, .02); }
  if (what === 'snare') { pop(-9, 300, 175, .02, .1); noise(0, 1500, 1.1, .11); noise(-2, 3600, .9, .2, .004); noise(-9, 7500, 1, .16, .006); }
  if (what === 'clap') { noise(-3, 1300, 1.6, .03); noise(-3, 1400, 1.6, .03, .013); noise(0, 1500, 1.4, .16, .027); noise(-9, 4500, 1, .1, .027); }
  if (what === 'hat') { noise(0, 7800, 1.4, .07); noise(-7, 4600, 1.6, .04); noise(-12, 11000, 1, .05); }
  if (what === 'open') { noise(0, 7200, 1.2, .5, 0, .004); noise(-8, 4400, 1.5, .4, 0, .004); noise(-12, 10500, 1, .4); }
  if (what === 'crash') { noise(0, 5200, .8, .9, 0, .006); noise(-4, 8600, .9, .8); noise(-10, 2400, 1, .4); }
  const m = Math.round(Math.min(.03, sec / 4) * rate); for (let i = 0; i < m; i++) data[n - 1 - i] *= i / m; return { data: level(data, rate, { lufs: lufs + mix(-3, 0, force), gate: true }) };
}
