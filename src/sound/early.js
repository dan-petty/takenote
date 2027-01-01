// The notes of the regional instruments of the world come from a worker: one of them can need a tenth of a second, and on a phone half of one. So long the page would stand still.
// The worker also calculates the notes that the hands can reach before they are played. Then a key has its sound at once.
import { hz } from '../core/music.js';
import { instead, keep, missing } from './acoustic.js';
import { recipes } from './recipes.js';

const ROOM = 5e6 /* samples that wait for a key. The memory for all notes has 8 million */, LATE = 8000; // milliseconds without a worker, until the page calculates by itself as before
const waits = new Map(); let line = null;
const ask = (w, { key, name, o }) => { let one = waits.get(key); if (!one) { one = {}; one.here = new Promise(r => { one.come = r; }); waits.set(key, one); w.postMessage({ key, name, o }); } return one.here; };
/** The worker, or null for a browser that has none with modules. */
const open = () => (line ??= new Promise(done => {
  let w = null; const end = () => { clearTimeout(late); w?.terminate(); instead(null); for (const one of waits.values()) one.come(); waits.clear(); line = Promise.resolve(null); done(null); }, late = setTimeout(end, LATE);
  try { w = new Worker(new URL('./calculate.js', import.meta.url), { type: 'module' }); } catch { return end(); } w.onerror = end;
  w.onmessage = ({ data }) => { if (data === 'here') { clearTimeout(late); instead(job => ask(w, job)); return done(w); } const { key, note } = data; if (note) keep(key, note); /* a voice with a fault has none: then the page finds it too, and says it */ waits.get(key)?.come(note?.p.length ?? 0); waits.delete(key); };
}));
/** Calculates what a note needs, if it is not there yet. Returns how many samples that were. s: what the list says about the instrument. */
export async function early(s, { note, bend = 0, force = .8 }, rate) { const jobs = missing(rate, c => recipes[s.recipe](c, {}, { note, hz: hz(note + bend), at: 0, force, ...s.with })), w = jobs[0] && await open(); return w ? (await Promise.all(jobs.map(j => ask(w, j)))).reduce((a, n) => a + (n ?? 0), 0) : 0; }
/** Calculates the notes that the hands can reach, one after the other. notes: each a key or { note, bend }. go(): is this instrument still open? */
export async function reach(s, notes, rate, go) { let all = 0; for (const n of notes) { if (all > ROOM || !go()) return; all += await early(s, n.note == null ? { note: n } : n, rate); } }
