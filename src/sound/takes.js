// The worker that mixes the notes of the hands for an <audio> element, see by-file.js: { id, rate, notes, skip, next, frame, at } begins a take, which is one note or a few that begin together (skip: so many samples of it are there already), { id, next, at } asks for more of it, { id, longer } brings other samples for the same note, which go on further, { id, stop } lets the notes go at that sample, and { id, end: true } forgets all of it.
// The answer is { id, out, tops, over, gain }. out: a piece from flac.js, or with frame: 0 the two sides as samples. tops: the highest peak of each tenth of a second. gain: how much softer than the notes it is, so that several of them have room.
import { makes, parts } from './acoustic.js';
import { piece } from './flac.js';
import { padded, TAPS } from './sinc.js';
import { Pitched, Tape } from './tape.js';

/** The tape of a piece knows the next third of a second and keeps it below full scale. A take may not wait for that, because a key can go up at any time. */
const OPEN = { ahead: 0, see() {}, gains: () => [1, 1] };
/** The highest sample of the first two seconds, near enough. */
const peak = (x, rate) => { let top = 0; for (let i = 0, n = Math.min(x.length, 2 * rate); i < n; i += 3) { const v = x[i]; if (v > top) top = v; else if (-v > top) top = -v; } return top; };
/** What a note consists of, for the tape. A note is { at, end, gain, tone, rise, fall } in samples, and either { data, loop, step, side }, with data from padded(), or { make, more }: a voice of acoustic.js. The live way does the same with parts of the browser. */
const voices = (n, rate) => (n.make ? parts(makes[n.make], rate, n.more).map(p => ({ data: padded(p.data, p.loop?.map(t => t * rate)), loop: p.loop?.map(t => t * rate), step: 1, gain: p.gain, fall: Math.max(n.fall ?? 0, p.fade == null ? 0 : .7 * p.fade * rate), rise: n.rise ?? 0, free: p.fade == null && !n.fall })) : [{ ...n, gain: 1 }])
  .map(p => ({ at: n.at, sound: new Pitched(p.data, p.step, p.loop), gain: n.gain * p.gain * (p.side ? Math.SQRT1_2 : 1), pan: p.side ?? 0, tone: n.tone ?? 0, rise: p.rise, end: p.free || n.end == null ? Infinity : n.end, fall: p.fall }));
/** The tape of a take. Several notes together can be higher than full scale: then all of them are softer, by the same measure as fits() in player.js. */
function begin({ rate, notes }) {
  const all = notes.map(n => voices(n, rate)), high = notes[1] ? 1.35 * Math.hypot(...all.flat().map(v => v.gain * peak(v.sound.data, rate))) : 0, tape = Object.assign(new Tape(rate, { gain: Math.min(1, .95 / Math.max(high, .1)) }), { limiter: OPEN }); for (const v of all.flat()) tape.add(v); return tape;
}

/** reply(answer, what goes over to the page with it). Returns the function that takes the messages. */
export function takes(reply) {
  const all = new Map(); return m => {
    if (m.end) return void all.delete(m.id); if (m.notes) all.set(m.id, { tape: begin(m), frame: m.frame, tops: Math.round(m.rate / 10) });
    const t = all.get(m.id); if (!t) return; const { tape, frame } = t; if (m.longer) [...tape.voices, ...tape.waiting].forEach((v, i) => Object.assign(v, { sound: new Pitched(m.longer[i] ?? m.longer[0]), stop: v.at + m.longer[0].length - TAPS })); if (m.skip) tape.next(m.skip); if (m.stop) for (const v of [...tape.voices, ...tape.waiting]) if (v.fall > 1) { v.fall = Math.min(v.fall, Math.max(1, v.stop - m.stop)); /* not longer than its samples */ v.end = m.stop; v.stop = m.stop + v.fall; }
    if (!m.next) return; const [l, r] = tape.next(m.next), tops = Array.from({ length: Math.ceil(l.length / t.tops) }, (_, k) => { let top = 0; for (let i = k * t.tops; i < Math.min(l.length, (k + 1) * t.tops); i++) top = Math.max(top, l[i], -l[i], r[i], -r[i]); return top; }), out = frame ? [piece(l, r, m.at, frame)] : [l, r], over = tape.quiet, { gain } = tape; if (over) all.delete(m.id); reply({ id: m.id, out, tops, over, gain }, out.map(o => o.buffer));
  };
}
if (globalThis.WorkerGlobalScope && globalThis instanceof WorkerGlobalScope) { const take = takes((m, over) => postMessage(m, over)); onmessage = e => take(e.data); postMessage('here'); }
