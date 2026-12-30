// The worker that mixes a piece. ahead.js talks to it: { turn, rate, notes, samples, keys } begins a piece, { next } asks for that many samples more of it, and the answer is { turn, out, over }.
import { makes, parts } from './acoustic.js';
import { padded, Tape } from './tape.js';

/** reply(answer, what goes over to the page with it). Returns the function that takes the messages. */
export function mixer(reply) {
  const samples = new Map(), own = new WeakMap(); let tape = null, notes = [], turn = 0;
  /** The parts of a calculated note, ready for the tape. The same samples come again and again. */
  const made = (make, o) => parts(makes[make], tape.rate, o).map(p => { const loop = p.loop?.map(s => s * tape.rate); if (!own.has(p.data)) own.set(p.data, padded(p.data, loop)); return { ...p, data: own.get(p.data), loop }; });
  const put = ({ at, end, times, key, make, more, ...n }) => { for (const { fade, gain, ...p } of key ? [{ ...n, ...samples.get(key) }] : made(make, more)) tape.add({ ...p, at, gain: gain * times, ...(fade == null ? { loop: null } : { end, fade }) }); };
  return m => {
    if (m.notes) { for (const key of samples.keys()) if (!m.keys.includes(key)) samples.delete(key); for (const { key, data, loop } of m.samples) samples.set(key, { data: padded(data, loop), loop }); turn = m.turn; tape = new Tape(m.rate); notes = m.notes.sort((a, b) => a.at - b.at); }
    if (m.next) { while (notes.length && notes[0].at < tape.at + m.next) put(notes.shift()); const out = tape.next(m.next); reply({ turn, out, over: !notes.length && !tape.voices.length && !tape.waiting.length }, [out.buffer]); }
  };
}
if (globalThis.WorkerGlobalScope && globalThis instanceof WorkerGlobalScope) { const take = mixer((m, over) => postMessage(m, over)); onmessage = e => take(e.data); postMessage('here'); }
