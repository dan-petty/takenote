// The recipes for the calculated acoustic instruments: they play what strings.js, tubes.js and voices.js calculate. See docs/SOUND.md.
// This file does not import recipes.js, which imports this one: a circle of modules fails when a page loads them in another order.
import { lin } from './tone.js';
import { answer, bowed, dog, plucked } from './strings.js';
import { jet, lips, reed } from './tubes.js';
import { beatbox, overtones, sung } from './voices.js';

const kept = new Map();
/** The last notes stay in memory, so that a repeated note costs nothing. */
function note(make, o) { const key = make.name + JSON.stringify(o); let r = kept.get(key); kept.delete(key); kept.set(key, r ??= make(o)); if (kept.size > 24) kept.delete(kept.keys().next().value); return r; }
/** Six steps of force are enough for the color of the tone. The loudness follows the force exactly, as with the recordings. */
const step = f => Math.round(f * 6) / 6, loud = f => f ** 1.4;

/** Starts samples at a time and returns the source and its loudness. */
function start(c, out, { data, loop }, at, gain) { const b = c.createBuffer(1, data.length, c.sampleRate), s = c.createBufferSource(), g = c.createGain(); b.copyToChannel(data, 0); s.buffer = b; if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = loop; } g.gain.value = gain; s.connect(g).connect(out); s.start(at); return { s, g }; }
/** The same, and returns the function that ends it. release: seconds until it is quiet. */
function played(c, out, sound, at, gain, release) { const { s, g } = start(c, out, sound, at, gain); return when => { g.gain.setTargetAtTime(0, when, release / 3); s.stop(when + release * 2.5); return release * 2.5; }; }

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
export const recipe = make => (c, out, { at, force, free = false, release = .14, answers = 0, hum = null, buzz = 0, ...o }) => {
  const rate = c.sampleRate, r = note(make, { ...o, force: step(force), rate }), ends = [played(c, out, r, at, loud(force), release)];
  if (free) { const over = at + r.data.length / rate; return when => Math.max(0, over - when); }
  if (answers) ends.push(played(c, out, note(answer, { rate, hz: o.hz, seed: o.note }), at, loud(force), answers));
  if (hum) { const { notes, ...rest } = hum; ends.push(drones(c, out, make, notes, { ...o, ...rest, note: 0, hz: 0, force: .8 }, at, loud(.7))); }
  if (buzz && force > .6) start(c, out, note(dog, { rate, hz: 440 * 2 ** ((buzz - 69) / 12), force: step(force) }), at, loud(force));
  return when => Math.max(...ends.map(end => end(when)));
};
export const acoustic = { plucked: recipe(plucked), bowed: recipe(bowed), reed: recipe(reed), lips: recipe(lips), jet: recipe(jet), sung: recipe(sung), overtones: recipe(overtones), beatbox: recipe(beatbox) };
