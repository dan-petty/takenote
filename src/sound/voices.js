// Calculated voices of singers. Pure arithmetic, no browser code.
// The folds in the larynx give a harmonic series that falls by some 12 dB for each octave. The throat and the mouth let a few bands through: the formants. They make the vowel, and they stay where they are when the note changes.
import { clamp, hills, lin, steady } from './tone.js';

/** Formants of sung vowels: five bands with [Hz], [dB], [width in Hz]. The table of the Csound manual, appendix D. */
const VOWELS = {
  soprano: { o: [[450, 800, 2830, 3800, 4950], [0, -11, -22, -22, -50], [40, 80, 100, 120, 120]] },
  tenor: { a: [[650, 1080, 2650, 2900, 3250], [0, -6, -7, -8, -22], [80, 90, 120, 130, 140]] },
  bass: { o: [[400, 750, 2400, 2600, 2900], [0, -11, -21, -20, -40], [40, 80, 100, 120, 120]] },
};
/** The dB that a throat lets through at each frequency, for a voice on a note. Above its first formant a singer opens the mouth and moves it up with the note. size: a smaller throat moves all formants up. ring: dB more for the bands near 3 kHz of a trained voice. */
function throat({ voice, vowel, hz, size = 1, ring = 0, fall = 4 }) {
  const [F, A, W] = VOWELS[voice][vowel], f = F.map(v => v * size), up = Math.max(f[0], hz * 1.04); if (up > f[0]) { f[0] = up; f[1] = Math.max(f[1], up * 1.45); }
  const bands = f.map((v, i) => [v, lin(A[i] + (i > 1 ? ring : 0)), W[i] * (i > 1 ? 1.5 : 1.2) * size]); // the skirts of real formants are wider than those of the table
  return q => { let s = 0; for (const [v, a, w] of bands) { const d = (q - v) / w * 1.4, e = q < v ? 1 + d * d * .55 : 1 + d * d * .8; s += a * a / e; } return 10 * Math.log10(s + 1e-9) - fall * Math.max(0, Math.log2(q / 5200)) - 10 * clamp(2 * Math.log2(q / f[3] / 1.12)); }; // above the fourth formant recorded singers are 10 to 20 dB weaker than the skirts alone
}
/** A singer who holds a vowel: { data, loop }. */
export function sung({ rate, note, hz, force = .8, voice, vowel, size = 1, ring = 0, breath = -42, wobble, scoop = 45, fall = 3, seconds = 2.8, seed = 1, lufs = -20 }) {
  const t = throat({ voice, vowel, hz, size, ring }), h = hills(seed, 2, 6), lean = (force - .8) * 10;
  const strength = (f, k) => t(f) - fall * Math.log2(k) * .5 + lean * Math.max(0, Math.log2(f / 900)) + h(f) + (k === 1 ? 2 : 0);
  return steady({ rate, hz, seconds, seed: seed * 131 + note, lufs, strength, breath: f => t(f) + breath + 14, attack: .07, late: .02, scoop, burst: .8, burstTime: .06, wobble, drift: 5, alive: 1, pulse: .8, top: 9000 });
}
/**
 * One singer with two notes: { data, loop }. The note is the whistle, harmonic number 6 to 14 of a drone near C3, and the mouth makes this one harmonic loud. A low note is the drone itself, with its harmonic 8 above it.
 */
export function overtones({ rate, hz, force = .8, drone = 138, wide = 38, lift = 20, seconds = 2.8, seed = 1, lufs = -20 }) {
  const h = Math.max(1, Math.round(hz / drone)), f0 = hz / h, pick = h < 3 ? 8 : h, peak = f0 * pick, t = throat({ voice: 'bass', vowel: 'o', hz: f0 }), strength = (f, k) => Math.max(t(f) - 9 * clamp(Math.log2(f / 900)), -46) * .8 - 2.4 * Math.log2(k) - (k > 1 && k < 4 ? 4 : 0) + (h > 1 ? lift + 6 : lift - 8) / (1 + ((f - peak) / wide) ** 2) - 6 * Math.max(0, Math.log2(f / 3200));
  return { ...steady({ rate, hz: f0, seconds, seed, lufs, strength, breath: f => strength(f, f / f0) - 34, attack: .09, late: .05, scoop: 30, burst: 1, wobble: { rate: 5.2, cents: 9, db: 1.2, after: .3 }, drift: 4, alive: 1.4, pulse: .9, top: 7000 }), drone: f0, harmonic: h };
}
