// Calculated voices of glass and steel that are rubbed, and of the lion's roar. Pure arithmetic without browser code, so that node can test it.
import { recipe } from './acoustic.js';
import { clamp, dice, level, steady } from './tone.js';

const fall = (data, n) => { n = Math.min(n, data.length); for (let i = 0; i < n; i++) data[data.length - 1 - i] *= Math.sin(i / n * Math.PI / 2) ** 2; return data; };

/** Glass or steel that a wet finger or a bow rubs: { data, loop }. shape: dB of harmonics 1, 2, 3 ... The tone needs time to wake up. hiss: { db }: the finger or the hair on the rim. */
export function rubbed({ rate, note = 69, hz, force = .8, shape = [0, -40], attack = .25, scoop = 0, hiss = { db: -48 }, wobble = null, drift = 2, alive = 1.5, seconds = 2.6, seed = 1, lufs = -20 }) {
  const n = shape.length, lean = (force - .8) * 14; return steady({ rate, hz, seconds, seed: seed * 131 + note, lufs, attack, late: .1, scoop, wobble, drift, alive, pulse: .2, hiss: hiss && { at: clamp(hz * 1.6, 700, 5000), q: .5, ...hiss }, strength: (f, k) => (k <= n ? shape[k - 1] : shape[n - 1] - 8 * (k - n)) + (k > 1 ? lean : 0) });
}

/** A cord with rosin that is pulled through the skin of a drum: { data }. It sticks and slips, and each slip tugs at the skin. pulls: slips in a second at the start, the middle and the end. skin: the tones of the drum as [Hz, dB, seconds]. rough: how uneven the slips come, 0 to 1. */
export function roar({ rate, force = .8, pulls = [58, 92, 50], skin = [[88, 0, .09], [141, -3, .07], [190, -5, .06], [262, -8, .05], [430, -11, .035], [760, -17, .02], [1500, -26, .012]], rough = .16, seconds = 1.9, seed = 1, lufs = -20 }) {
  const n = Math.round(seconds * rate), roll = dice(seed), kicks = new Float32Array(n), data = new Float32Array(n), arc = t => { const x = t / seconds; return x < .4 ? pulls[0] + (pulls[1] - pulls[0]) * Math.sin(x / .4 * Math.PI / 2) : pulls[1] + (pulls[2] - pulls[1]) * ((x - .4) / .6) ** 1.4; };
  for (let t = .004; t < seconds; t += (1 + (roll() + roll() - 1) * 2 * rough) / arc(t)) { const x = t / seconds, a = Math.sin(Math.min(1, x / .18) * Math.PI / 2) * Math.cos(Math.max(0, (x - .55) / .45) * Math.PI / 2) ** 1.5 * (.6 + .8 * roll()), i = Math.floor(t * rate), w = Math.round(.0011 * rate / (.6 + .5 * force)); for (let j = 0; j < w && i + j < n; j++) kicks[i + j] += a * Math.sin(j / w * Math.PI) ** 2 / w * 20; }
  for (const [f, db, t60] of skin) { const r = 10 ** (-3 / (t60 * 3 * rate)), w = 2 * Math.PI * f / rate, a1 = 2 * r * Math.cos(w), a2 = r * r, g = 10 ** (db / 20) * Math.sin(w); let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = kicks[i] * g + a1 * y1 - a2 * y2; y2 = y1; y1 = y; data[i] += y; } }
  return { data: level(fall(data, Math.round(.15 * rate)), rate, { lufs, gate: true }) };
}
export const moreStruck = { rubbed: recipe(rubbed), roar: recipe(roar) };
