// The recipes for the calculated acoustic instruments: they play what strings.js, tubes.js and voices.js calculate. See docs/SOUND.md.
// This file does not import recipes.js, which imports this one: a circle of modules fails when a page loads them in another order.
import { HALF, padded } from './sinc.js';
import { lin } from './tone.js';
import { answer, bowed, dog, plucked } from './strings.js';
import { jet, lips, reed } from './tubes.js';
import { beatbox, overtones, sung } from './voices.js';

const kept = new Map(), MOST = 8e6; let held = 0;
/** Calculated notes stay in memory, up to 8 million samples: a piece needs the same notes again and again, and a phone needs up to a second for one of them. They stand in padded(): so the mixer reads them without a copy. */
function note(make, o) {
  const key = make.name + JSON.stringify(o); let r = kept.get(key); if (r) kept.delete(key); else { r = make(o); const p = padded(r.data, r.loop?.map(t => t * o.rate)); r = { ...r, data: p.subarray(HALF, p.length - HALF) }; held += p.length; } kept.set(key, r);
  for (const [k, { data }] of kept) { if (held <= MOST || k === key) break; kept.delete(k); held -= data.length; } return r;
}
/** Six steps of force are enough for the color of the tone. The loudness follows the force exactly, as with the recordings. */
const step = f => Math.round(f * 6) / 6, loud = f => f ** 1.4;

/** Starts samples at a time and returns the source and its loudness. */
function start(c, out, { data, loop }, at, gain) { const b = c.createBuffer(1, data.length, c.sampleRate), s = c.createBufferSource(), g = c.createGain(); b.copyToChannel(data, 0); s.buffer = b; if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = loop; } g.gain.value = gain; s.connect(g).connect(out); s.start(at); return { s, g }; }
/** What a note consists of: [{ data, loop, gain, fade }]. All begin together. fade: seconds until it is quiet after the end, or null for a part that rings until its samples are over. The options are those of recipe(). */
export function parts(make, rate, { force, free = false, release = .14, answers = 0, hum, buzz = 0, ...o }) {
  const gain = loud(force), list = [{ ...note(make, { ...o, force: step(force), rate }), gain, fade: free ? null : release }]; if (free) return list;
  if (answers) list.push({ ...note(answer, { rate, hz: o.hz, seed: o.note }), gain, fade: answers });
  if (buzz && force > .6) list.push({ ...note(dog, { rate, hz: 440 * 2 ** ((buzz - 69) / 12), force: step(force) }), gain, fade: null });
  return list;
}

const sounding = new WeakMap();
/** Drones hum on under a melody: they start with the first note and end with the last one, and no note starts them again. When the player falls silent it opens a new way out, and they start again. list: [{ note, db }], make: the voice, o: its values. */
function drones(c, out, make, list, o, at, gain) {
  const all = sounding.get(out) ?? new Map(), key = JSON.stringify([list, o]); sounding.set(out, all); let d = all.get(key);
  if (d && c.currentTime < d.stop && at < d.until + .3) { d.g.gain.cancelScheduledValues(Math.min(at, d.until)); d.g.gain.setTargetAtTime(gain, at, .02); for (const s of d.sources) s.stop(at + 3600); d.stop = Infinity; }
  else {
    const g = c.createGain(); g.gain.value = gain; g.connect(out); d = { g, held: 0, until: Infinity, stop: Infinity, last: 0 }; all.set(key, d);
    d.sources = list.map(({ note: n, db = 0, ...more }) => start(c, g, note(make, { ...o, ...more, note: n, hz: 440 * 2 ** ((n - 69) / 12), rate: c.sampleRate }), at, lin(db)).s);
  }
  d.held++; d.until = Infinity;
  return when => { d.last = Math.max(d.last, when); if (--d.held > 0) return 0; d.until = d.last; d.g.gain.setTargetAtTime(0, d.until, .05); d.stop = d.until + .4; for (const s of d.sources) s.stop(d.stop); return Math.max(0, d.stop - when); };
}

/** Makes a recipe of a voice. free: the note rings on after the key. release: seconds until it is quiet after the end. answers: strings below that answer. hum: { notes, ... }: drones. buzz: the note of the string on the dog. */
export const recipe = make => (c, out, { at, ...o }) => {
  const ends = parts(make, c.sampleRate, o).map(p => { const { s, g } = start(c, out, p, at, p.gain), over = at + p.data.length / c.sampleRate; return p.fade == null ? when => Math.max(0, over - when) : when => { g.gain.setTargetAtTime(0, when, p.fade / 3); s.stop(when + p.fade * 2.5); return p.fade * 2.5; }; });
  if (o.hum) { const { notes, ...rest } = o.hum, { force, free, release, answers, hum, buzz, ...more } = o; ends.push(drones(c, out, make, notes, { ...more, ...rest, note: 0, hz: 0, force: .8 }, at, loud(.7))); }
  return when => Math.max(...ends.map(end => end(when)));
};
/** The voices behind the recipes: each one calculates samples. */
export const makes = { plucked, bowed, reed, lips, jet, sung, overtones, beatbox };
export const acoustic = Object.fromEntries(Object.entries(makes).map(([k, make]) => [k, recipe(make)]));
