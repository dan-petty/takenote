// Calculated percussion: a tuned cowbell, the box under Mahler's hammer, and a pipe with its drum. Pure arithmetic and one small player, so that node can test the sound.
import { clamp, dice, level, ringing, tap } from './tone.js';
import { jet } from './tubes.js';

/** The tones of a cowbell as [times the lowest one, dB]. Measured on a stroke of a real cow bell, in the sound file of a paper in PLOS ONE. The lowest tone gives the note, so it is stronger here than in the herd bell. */
const BELL = [[1, 0], [1.303, -9], [1.457, -16], [1.988, -4], [2.008, -8], [2.183, -18], [2.423, -12], [3.076, -17], [3.573, -14], [4.108, -20], [4.387, -14], [4.586, -14], [5.258, -21], [5.397, -14], [6.522, -20], [7.919, -23]];
const fall = (data, share) => { const n = Math.round(data.length * share); for (let i = 0; i < n; i++) data[data.length - 1 - i] *= Math.sin(i / n * Math.PI / 2) ** 2; return data; };
/** A bell of sheet metal without a clapper, struck with a mallet: { data }. soft: Hz above which the mallet does not reach. t60: seconds until a tone of 840 Hz is 60 dB weaker. Every bell is hammered by hand, so its upper tones lie a little elsewhere. */
export function cowbell({ rate, note = 60, hz, force = .8, soft = 2600, t60 = 1.9, seed = 1, lufs = -20 }) {
  const roll = dice(seed * 101 + note), top = soft * clamp((hz / 500) ** .5, .8, 2.4) * (.55 + .56 * force);
  const list = BELL.map(([times, db], i) => { const f = hz * times * (i < 5 ? 1 : 1 + (roll() - .5) * .05); return { hz: f, db: db - 10 * Math.log10(1 + (f / top) ** 3), t60: clamp(t60 * (840 / f) ** .6, .35, 3.4), phase: roll() * 6.28 }; }).filter(p => p.hz < rate * .42);
  const data = ringing(list, rate, clamp(list[0].t60 * .75, .8, 2.2), -58), rise = Math.round(.0008 * rate); for (let i = 0; i < rise; i++) data[i] *= i / rise;
  tap(data, rate, { db: -21 + 8 * (force - .8), at: clamp(hz * 2.4, 700, 4000), q: .8, time: .012, seed: note }); return { data: level(fall(data, .4), rate, { lufs, gate: true }) };
}

/**
 * A heavy wooden hammer on a closed wooden box: { data }. side: the length of an edge in meters. thick: of the plywood in meters. hole: its radius in meters. pad: Hz above which the pad on the lid swallows the sound.
 * The lid is a plate that is held at its edges, and its tones go with (m2 + n2) thick / side2. The other walls are a little higher because the frame holds them. The air swings in the hole below all of that. Wood and pad stop everything within half a second.
 */
export function hammerBox({ rate, force = .8, side = .8, thick = .018, hole = .13, pad = 420, seed = 3, lufs = -20 }) {
  const roll = dice(seed), plate = Math.PI / 2 * Math.sqrt(7e9 * thick ** 2 / 12 / .91 / 600) / side ** 2, air = 343 / 2 / Math.PI * Math.sqrt(Math.PI * hole ** 2 / side ** 3 / (thick + 1.7 * hole)), list = [{ hz: air, db: -7, t60: .4 }];
  for (const [wall, dB] of [[1, 0], [1.09, -7], [1.17, -9]]) for (let m = 1; m < 6; m++) for (let n = m; n < 6; n++) { const f = plate * wall * (m * m + n * n) * (m === n ? 1 : 1 + .012 * wall), even = m % 2 && n % 2 ? 0 : -9; list.push({ hz: f, db: dB + even - 10 * Math.log10(1 + (f / (pad * (.4 + .75 * force))) ** 2.4), t60: clamp(.42 * (90 / f) ** .5, .09, .5), phase: roll() * 6.28 }); }
  const data = ringing(list, rate, .85, -60), rise = Math.round(.002 * rate); for (let i = 0; i < rise; i++) data[i] *= i / rise;
  tap(data, rate, { db: -3, at: 150, q: .6, time: .05, seed }); tap(data, rate, { db: -15 + 14 * (force - .8), at: 900, q: .5, time: .012, seed: seed + 1 }); return { data: level(fall(data, .35), rate, { lufs, gate: true }) };
}

/** The tones of a round skin, as multiples of the lowest one. The air in the drum pulls the lowest one down. */
const SKIN = [[1, 0, .34], [1.72, -6, .26], [2.3, -10, .2], [2.46, -9, .18], [2.85, -14, .15], [3.15, -13, .14], [3.77, -18, .11], [4.3, -20, .1]];
/** One stroke with a light stick on a drum with a string across its skin: { data }. low: Hz of the lowest tone. buzz: dB of the string. */
export function tabor({ rate, force = .8, low = 128, buzz = -13, seed = 5, lufs = -25 }) {
  const roll = dice(seed), list = SKIN.map(([times, db, t60]) => ({ hz: low * times, db: db - 4 * Math.max(0, Math.log2(times)) * (1 - force), t60, phase: roll() * 6.28 })), data = ringing(list, rate, .5, -55), rise = Math.round(.001 * rate); for (let i = 0; i < rise; i++) data[i] *= i / rise;
  tap(data, rate, { db: -12, at: 1600, q: .6, time: .008, seed }); for (let i = 0; i < 7; i++) tap(data, rate, { db: buzz - 3.2 * i, at: 2300 + 500 * roll(), q: .9, time: .008, from: .006 + i / (2 * low), seed: seed + 2 + i }); return { data: level(fall(data, .3), rate, { lufs, gate: true }) }; // the string hits the skin at each second swing
}

const kept = new Map(), last = new WeakMap(), step = f => Math.round(f * 6) / 6;
/** The last sounds stay in memory. */
const made = (make, o) => { const key = make.name + JSON.stringify(o); let r = kept.get(key); kept.delete(key); kept.set(key, r ??= make(o)); if (kept.size > 24) kept.delete(kept.keys().next().value); return r; };
function start(c, out, { data, loop }, at, gain) { const b = c.createBuffer(1, data.length, c.sampleRate), s = c.createBufferSource(), g = c.createGain(); b.copyToChannel(data, 0); s.buffer = b; if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = loop; } g.gain.value = gain; s.connect(g).connect(out); s.start(at); return { s, g }; }
/** A stroke dies away by itself. A new key does not stop it, and the end is where the samples end. */
const stroke = make => (c, out, { at, force, ...o }) => { const r = made(make, { ...o, force: step(force), rate: c.sampleRate }), over = at + r.data.length / c.sampleRate; start(c, out, r, at, force ** 1.4); return when => Math.max(0, over - when); };
/** The pipe sounds as long as the key is down. The drum beats along with the notes, but it leaves out those that come sooner than beat seconds after its last stroke. */
function pipeAndTabor(c, out, { at, force, beat = .42, drum = {}, release = .09, ...o }) {
  const pipe = start(c, out, made(jet, { ...o, force: step(force), rate: c.sampleRate }), at, force ** 1.4), before = last.get(c) ?? -1; let over = 0;
  if (at < before || at - before >= beat) { last.set(c, at); const r = made(tabor, { ...drum, force: step(force), rate: c.sampleRate }); start(c, out, r, at, force ** 1.4); over = at + r.data.length / c.sampleRate; }
  return when => { pipe.g.gain.setTargetAtTime(0, when, release / 3); pipe.s.stop(when + release * 2.5); return Math.max(release * 2.5, over - when); };
}
export const morePercussion = { cowbell: stroke(cowbell), hammerBox: stroke(hammerBox), pipeAndTabor };
