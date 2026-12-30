// The numbers of music: notes, frequencies, and the lengths of strings and pipes. No imports, so that node can test it.
// Notes are MIDI numbers. 60 is C4, the middle C, and 69 is A4 with 440 Hz.
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** The number of a note name such as "F#3" or "Bb1", or NaN. */
export function midi(text) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(text ?? '');
  return m ? STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1) : NaN;
}
/** The usual name of a note. */
export const name = n => `${NAMES[((n % 12) + 12) % 12]}${Math.floor(n / 12) - 1}`;
/** The same with the signs of printed music. */
export const pretty = n => (typeof n === 'number' ? name(n) : n).replace('#', '\u266f').replace(/^([A-G])b/, '$1\u266d');
export const isBlack = n => [1, 3, 6, 8, 10].includes(((n % 12) + 12) % 12);
/** The first key of a keyboard with so many keys: a C near the usual notes of an instrument, but one from which the letters A to K play as many of its notes as they can. One white key without a note does no harm. range: [low, high, middle]. */
export function firstKey([low, high, middle = (low + high) / 2], keys) {
  const near = Math.floor((middle - (keys - 3) / 2) / 12) * 12, plays = c => Math.min(10, Math.min(high, c + 12) - Math.max(low, c));
  return Array.from({ length: 10 }, (_, i) => i * 12).sort((c, d) => plays(d) - plays(c) || Math.abs(c - near) - Math.abs(d - near))[0];
}
/** The frequency of a note in Hz. a4: the pitch of the A, which was lower in many places before 1859. */
export const hz = (n, a4 = 440) => a4 * 2 ** ((n - 69) / 12);
/** The note that is nearest to a frequency, and how far off it is in cents, the hundredths of a semitone. */
export const near = f => { const x = 69 + 12 * Math.log2(f / 440), note = Math.round(x); return { note, cents: (x - note) * 100 }; };

/** The speed of sound in dry air of 20 degrees Celsius, in meters per second. */
export const C_AIR = 331.3 * Math.sqrt(1 + 20 / 273.15);
/** The length of a wave in air, in meters. */
export const wave = f => C_AIR / f;

/** How far from its end a finger stops a string of this length, for so many semitones above the open string. */
export const stop = (length, semitones) => length * (1 - 2 ** (-semitones / 12));
/** How much tube a brass instrument must add to a tube of this length to go down so many semitones. */
export const stretch = (length, semitones) => length * (2 ** (semitones / 12) - 1);
/** The frequency of tone number k of a plain pipe. ends: 'open' at both, or 'closed' at one. length: the acoustic length in meters. */
export const pipe = ({ length, ends }, k = 1) => (ends === 'closed' ? (2 * k - 1) * C_AIR / (4 * length) : k * C_AIR / (2 * length));
/** The length of a plain pipe for a frequency, in meters. */
export const pipeLength = (f, ends = 'open') => C_AIR / ((ends === 'closed' ? 4 : 2) * f);
/** The harmonic of a tube that is nearest to a note. base: the note of harmonic 1. */
export const partial = (note, base) => Math.max(1, Math.round(2 ** ((note - base) / 12)));

/** How far the string or the air moves at x (0 to 1 along it) in tone number k, from -1 to 1. kind: 'string' (rests at both ends), 'open' (the air moves most at both ends) or 'closed' (it rests at 0 and moves most at 1). */
export const mode = (kind, k, x) => (kind === 'string' ? Math.sin(k * Math.PI * x) : kind === 'open' ? Math.cos(k * Math.PI * x) : kind === 'bar' ? bar(k, x) : Math.sin((2 * k - 1) * Math.PI * x / 2));

const BETA = [4.730041, 7.853205, 10.995608];
/** A bar that lies free, as on a marimba: the pitches of its first three ways to swing, as shares of an arbitrary unit. The second one is 2.76 times the first: makers cut an arch below the bar to move it to 4 times, two octaves. */
export const BAR = BETA.map(b => b * b);
/** The shape of a free bar, 1 at its ends. */
function bar(k, x) { const b = BETA[k - 1], s = (Math.cosh(b) - Math.cos(b)) / (Math.sinh(b) - Math.sin(b)); return (Math.cosh(b * x) + Math.cos(b * x) - s * (Math.sinh(b * x) + Math.sin(b * x))) / 2; }
/** Zeros of the Bessel functions: the ways in which a drum head can swing. 'm,n': m still lines across the middle and n still circles, the rim included. */
export const HEAD = { '0,1': 2.404826, '1,1': 3.831706, '2,1': 5.135622, '0,2': 5.520078, '3,1': 6.380162, '1,2': 7.015587, '4,1': 7.588342, '5,1': 8.771484 };
const bessel = (m, x) => { let t = 1, s = 0; for (let i = 1; i <= m; i++) t *= x / 2 / i; for (let k = 0; k < 30; k++) { s += t; t *= -(x * x / 4) / ((k + 1) * (k + 1 + m)); } return s; };
const TOP = {};
/** The shape of a round drum head: r from 0 to 1, a: the angle. Its largest value is 1. */
export function head(m, n, r, a) { const id = `${m},${n}`, z = HEAD[id]; TOP[id] ??= Math.max(...Array.from({ length: 101 }, (_, i) => Math.abs(bessel(m, z * i / 100)))); return bessel(m, z * r) / TOP[id] * Math.cos(m * a); }
