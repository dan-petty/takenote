// The recipes for the calculated acoustic instruments: they play what strings.js, steel.js, tubes.js and voices.js calculate. See docs/SOUND.md.
// This file does not import recipes.js, which imports this one: a circle of modules fails when a page loads them in another order.
import { Gate, samples } from './gate.js';
import { HALF, padded } from './sinc.js';
import { lin } from './tone.js';
import { steel } from './steel.js';
import { answer, bowed, dog, plucked } from './strings.js';
import { jet, lips, reed } from './tubes.js';
import { overtones, sung } from './voices.js';

const kept = new Map(), MOST = 8e6, TAKES = 4; let held = 0;
/** The voices by their names, so that a worker knows which one to calculate. */
const voices = new Map([answer, dog].map(make => [make.name, make])), nameOf = (make, o) => make.name + JSON.stringify(o);
/** A new note. p: its samples in padded(), so the mixer reads them without a copy. */
const made = (make, o) => { const { data, ...r } = make(o); return { ...r, p: padded(data, r.loop?.map(t => t * o.rate)) }; };
export const calculate = (name, o) => made(voices.get(name), o);
/** Calculated notes stay in memory, up to 8 million samples: a piece needs the same notes again and again, and a phone needs up to a second for one of them. */
export function keep(key, { p, ...r }) {
  const n = { ...r, data: p.subarray(HALF, p.length - HALF) }; held += n.data.length - (kept.get(key)?.data.length ?? 0); kept.delete(key); kept.set(key, n);
  for (const [k, { data }] of kept) { if (held <= MOST || k === key) break; kept.delete(k); held -= data.length; } return n;
}
/** The key of the same note in another version: another stroke, or else the nearest step of force. Its loudness is right all the same. Only for voices with several takes. */
const alike = (make, o) => o.take != null && Array.from({ length: 7 }, (_, i) => i / 6).sort((a, b) => Math.abs(a - o.force) - Math.abs(b - o.force)).flatMap(force => Array.from({ length: TAKES }, (_, take) => nameOf(make, { ...o, force, take }))).find(k => kept.has(k));
let asked = null, order = null;
/** With a worker nobody waits for the very version of a note that is its turn: one that is there plays, and order({ key, name, o }) gets the other one for the next time. */
export const instead = f => { order = f; };
/** What a recipe would have to calculate before it sounds: [{ key, name, o }, ...]. play(c): calls it. Nothing sounds. */
export function missing(rate, play) { const all = (asked = []); try { play({ sampleRate: rate }); } finally { asked = null; } return all; }
function note(make, o) {
  let key = nameOf(make, o); const has = kept.has(key) ? key : (asked || order) && alike(make, o), job = { key, name: make.name, o }; if (asked) { if (!has) asked.push(job); return null; }
  if (!has) return keep(key, made(make, o)); if (has !== key) { order(job); key = has; } const r = kept.get(key); kept.delete(key); kept.set(key, r); return r;
}
/** Six steps of force are enough for the color of the tone. The loudness follows the force exactly, as with the recordings. */
const step = f => Math.round(f * 6) / 6, loud = f => f ** 1.4;

/** What a note consists of: [{ data, loop, gain, fade }]. All begin together. fade: seconds until it is quiet after the end, or null for a part that rings until its samples are over. The options are those of recipe(). */
export function parts(make, rate, { force, free = false, release = .14, answers = 0, hum, buzz = 0, ...o }) {
  const gain = loud(force), list = [{ ...note(make, { ...o, force: step(force), rate }), gain, fade: free ? null : release }]; if (free) return list;
  if (answers) list.push({ ...note(answer, { rate, hz: o.hz, seed: o.note }), gain, fade: answers });
  if (buzz && force > .6) list.push({ ...note(dog, { rate, hz: 440 * 2 ** ((buzz - 69) / 12), force: step(force) }), gain, fade: null });
  return list;
}

const sounding = new WeakMap(), low = (make, o, { note: n, db, ...more }, rate) => note(make, { ...o, ...more, note: n, hz: 440 * 2 ** ((n - 69) / 12), rate });
/** Drones hum on under a melody: they start with the first note and end with the last one, and no note starts them again. When the player falls silent it opens a new way out, and they start again. list: [{ note, db }], make: the voice, o: its values. */
function drones(c, out, make, list, o, at, gain) {
  const all = sounding.get(out) ?? new Map(), key = JSON.stringify([list, o]); sounding.set(out, all); let d = all.get(key);
  if (d && c.currentTime < d.stop && at < d.until + .3) { d.gate.open(at); for (const s of d.sources) s.stop(at + 3600); d.stop = Infinity; }
  else {
    d = { gate: new Gate(c, out), ends: new Map() /* of the notes above */, until: Infinity, stop: Infinity }; all.set(key, d);
    d.sources = list.map(({ db = 0, ...more }) => samples(c, d.gate.in, low(make, o, more, c.sampleRate), at, gain * lin(db)).s);
  }
  const me = {}; d.ends.set(me, Infinity); d.until = Infinity;
  return when => { d.ends.set(me, when); /* a note with a length can still end sooner */ for (const [k, t] of d.ends) if (t < c.currentTime - 1) d.ends.delete(k); d.until = Math.max(when, ...d.ends.values()); if (d.until === Infinity) return 0; d.stop = d.until + d.gate.close(d.until, .4, ...d.sources); return Math.max(0, d.stop - when); };
}

/** Makes a recipe of a voice. free: the note rings on after the key. release: seconds until it is quiet after the end. answers: strings below that answer. hum: { notes, ... }: drones. buzz: the note of the string on the dog. */
export const recipe = make => { voices.set(make.name, make); return (c, out, { at, ...o }) => {
  const all = parts(make, c.sampleRate, o), { notes, ...rest } = o.hum ?? {}, { force, free, release, answers, hum, buzz, ...more } = o, under = { ...more, ...rest, note: 0, hz: 0, force: .8 }; if (asked) { for (const n of notes ?? []) low(make, under, n, c.sampleRate); return () => 0; }
  const ends = all.map(p => { const { s, gate } = samples(c, out, p, at, p.gain), over = at + p.data.length / c.sampleRate; return p.fade == null ? when => Math.max(0, over - when) : when => gate.close(when, p.fade * 2.5, s); });
  if (notes) ends.push(drones(c, out, make, notes, under, at, loud(.7)));
  return when => Math.max(...ends.map(end => end(when)));
}; };
/** The voices behind the recipes: each one calculates samples. world.js adds its own ones. */
export const makes = { plucked, steel, bowed, reed, lips, jet, sung, overtones };
/** Does the player play an instrument without recordings note by note? The mixer has no parts of the browser, no drones that go on, and no scales of an instrument's own. s: what data/sounds.json says about it. */
export const ofNodes = s => !Object.hasOwn(makes, s.recipe) || !!s.with?.hum || !!s.with?.tones;
export const acoustic = Object.fromEntries(Object.entries(makes).map(([k, make]) => [k, recipe(make)]));
