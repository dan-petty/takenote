// The worker that mixes a piece. ahead.js talks to it: { turn, rate, notes, samples, keys } begins a piece, { next } asks for that many samples more of it, and the answer is { turn, out, over }.
// With flow: the number of the groups, nobody knows yet when the notes come: { next, start, stop, loud } says it for each piece, see flow.js. First the answers { turn, made } tell how much is ready, from 0 to 1.
import { makes, parts } from './acoustic.js';
import { Flow } from './flow.js';
import { padded, Tape } from './tape.js';

/** reply(answer, what goes over to the page with it). Returns the function that takes the messages. */
export function mixer(reply) {
  const samples = new Map(), own = new WeakMap(); let tape = null, flow = null, notes = [], turn = 0;
  /** The parts of a calculated note, ready for the tape. The same samples come again and again. */
  const made = (make, o) => parts(makes[make], tape.rate, o).map(p => { const loop = p.loop?.map(s => s * tape.rate); if (!own.has(p.data)) own.set(p.data, padded(p.data, loop)); return { ...p, data: own.get(p.data), loop }; });
  /** What the tape needs for a note, without its times. rings: it has no end. */
  const shape = ({ at, end, times, key, make, more, ...n }) => (key ? [{ ...n, ...samples.get(key) }] : made(make, more)).map(({ fade, gain, ...p }) => ({ ...p, gain: gain * times, ...(fade == null ? { loop: null, rings: true } : { fade }) }));
  const put = n => { for (const { rings, ...p } of shape(n)) tape.add({ ...p, at: n.at, ...(!rings && { end: n.end }) }); };
  return m => {
    if (m.notes) { for (const key of samples.keys()) if (!m.keys.includes(key)) samples.delete(key); for (const { key, data, loop } of m.samples) samples.set(key, { data: padded(data, loop), loop }); turn = m.turn; tape = new Tape(m.rate); flow = null; notes = m.notes.sort((a, b) => a.at - b.at); }
    if (m.flow) { flow = new Flow(m.rate, m.flow, m.top); for (let i = 0, told = 0; i < notes.length; i++) { flow.know(notes[i], shape(notes[i])); if (i + 1 === notes.length || performance.now() - told > 100) { told = performance.now(); reply({ turn, made: (i + 1) / notes.length }); } } notes = []; flow.level(); }
    if (m.next && flow) { const out = flow.next(m); return reply({ turn, out, quiet: flow.quiet }, [out.buffer]); }
    if (m.next) { while (notes.length && notes[0].at < tape.at + m.next) put(notes.shift()); const out = tape.next(m.next); reply({ turn, out, over: !notes.length && !tape.voices.length && !tape.waiting.length }, [out.buffer]); }
  };
}
if (globalThis.WorkerGlobalScope && globalThis instanceof WorkerGlobalScope) { const take = mixer((m, over) => postMessage(m, over)); onmessage = e => take(e.data); postMessage('here'); }
