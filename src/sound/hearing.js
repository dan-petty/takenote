// What the thread of the ear can do: it gets the samples of the microphone and of the band, finds the delay from the clicks of the count, and says what somebody played, on the clock of the piece.
// No sound goes back to the page, and here it is forgotten after KEPT seconds.
import { delayFrom, moved } from './echo.js';
import { ear } from './ear.js';
import { familyOf, listen } from './problems.js';

const KEPT = 8 /* seconds: a bar of the count, and what comes while the ear gets ready */, EARLY = .15 /* seconds by which the clock of an element can be wrong: so much before its time a click is looked for */, FAR = .65 /* the longest way, with EARLY */, WAVE = [.01, .05] /* seconds of a click, before its stroke and behind it */, LEAD = .3 /* seconds that the ear hears before the first note */;
const AGAIN = 1 /* seconds from one look at the delay to the next */, SPAN = 1.4 /* seconds of sound for it */, SURE = 2 /* times better than each other place */, STEP = .002 /* seconds: a smaller change does no harm */;
const VOICE = { low: 42, high: 100 } /* who sings may also whistle, and that is two octaves higher */, LOW = 3, HIGH = 12 /* half steps around the part: so a wrong octave is heard as one */, SQUEAK = 96 /* a clarinet can squeak so high */, TOP = .985 /* of the scale: there a wave is cut off */, CUT = 2 /* so many samples of a block can be there by chance */;

/** How the ear must be made for an instrument of the library, or for a voice. midis: the notes that it plays. */
export function earFor(x, midis) {
  if (x.section === 'voice') return { ...VOICE, sways: true, pure: x.id === 'whistling', family: 'voice' }; const { family, open } = familyOf(x);
  return { low: Math.min(...midis) - LOW, high: Math.max(Math.max(...midis) + HIGH, /clarinet|saxophone/.test(family) ? SQUEAK : 0), family, open };
}
/** A note of the piece for the ear: a voice may sing it in each octave, and all of them are right. */
const octaves = ({ low, high, sways }, { t, midi }) => { if (!sways) return [{ t, midi }]; const l = []; for (let m = midi - 48; m <= high; m += 12) if (m >= low) l.push({ t, midi: m }); return l; };

/**
 * Returns a function that takes one message and gives the answer. All seconds are those of the piece, but for `at` of a block and `zero`, which are seconds of the microphone.
 * { make }: a new ear, with { rate } and what earFor() says. All of before is forgotten.
 * { tape, at, rate }: what the loudspeaker plays from second `at` on, in one channel. The parts come in order, and all but the last one are equally long.
 * { block, at }: the next samples of the microphone. Before the ear knows where the piece begins it only keeps them.
 * { begin: { zero, clicks, notes } }: zero is the second of the microphone at which the piece stood at 0, as the page knows it. clicks: when the clicks of the count come, or none of them, then the delay is 0. notes: [{ t, d, midi }], without rests. A later one counts when the first one still waits for the last click.
 * { end }: nothing comes any more, and all sound is forgotten.
 * The answer: { delay, events: [{ t, midi, sure, same, instead }], problems: [{ at, kind, sure, note, by }], looks: [{ t, midi, sure, level, band, noise, full }], cost }. level, band, noise: see `now` in ear.js, all in dB. full: the microphone was too loud. delay comes once, with the first answer after the last click: see echo.js. midi has its cents, and is null without a tone. cost: milliseconds.
 */
export function hearing() {
  let make = null, own = null, other = null, kept = [], tape = [], beat = 0, begin = null, by = 0, way = 0 /* the delay as far as one can guess it, for the tape alone: when the guess is wrong, the band stays in as it would without one */, known = false /* is that more than a guess? */, from = 0 /* the ear hears from this second of the microphone on */, next = Infinity /* the second of the next look at the delay */, last = 0 /* the second of the piece that it told of */, full = 0, out;
  /** What the loudspeaker gave at second t of the piece, for a block of n samples. */
  const played = (t, n, rate) => { const b = new Float32Array(n), [first] = tape; if (!first) return b; const size = first.data.length, step = first.rate / rate, o = (t - first.at) * first.rate; for (let i = 0; i < n; i++) { const x = o + i * step, k = Math.floor(x), q = Math.floor(k / size), d = tape[q]?.data, a = d?.[k - q * size] ?? 0, z = (k + 1 < (q + 1) * size ? d?.[k + 1 - q * size] : tape[q + 1]?.data[0]) ?? 0; b[i] = a + (x - k) * (z - a); } return b; };
  /** What the microphone heard from second t on, for the search of the clicks. */
  const record = (t, secs) => { const x = new Float32Array(Math.round(secs * make.rate)); for (const { at, block } of kept) { const o = Math.round((at - t) * make.rate); if (o > -block.length && o < x.length) x.set(block.subarray(Math.max(0, -o), Math.min(block.length, x.length - o)), Math.max(0, o)); } return x; };
  const toPiece = s => s + from - begin.zero - by;
  const told = l => { for (const p of l) out.problems.push({ ...p, at: toPiece(p.at) }); };
  const heard = l => { for (const { at, note, cents, ...e } of l) out.events.push({ ...e, t: toPiece(at), midi: note + cents / 100 }); };
  function push({ at, block }) {
    let cut = 0; for (const v of block) if (v > TOP || v < -TOP) cut++; full += cut; heard(own.push(block, tape[0] && played(at - begin.zero - way, block.length, make.rate))); const { note, cents, sure, level, band, noise } = own.now; const t = toPiece(own.time - own.window / 2); if (t > last) out.looks.push({ t: last = t, midi: note === null ? null : note + cents / 100, sure, level, band, noise, full: cut > CUT });
  }
  /** A busy device loses a piece of sound or plays it late, and from then on the delay is another one. Then the ear would take the wrong sound away, and the page would hear the band as a player. */
  function follow(end) { const t = end - SPAN, { by: more, clear } = moved(record(t, SPAN), played(t - begin.zero - way, Math.round(SPAN * make.rate), make.rate), make.rate); next = end + AGAIN; if (clear > SURE && Math.abs(more) > STEP) { way += more; if (known) by += more; own.learn(); } }
  /** The count is over: now the delay is known, and the ear begins a moment before the first note. */
  function start() {
    const { zero, clicks, notes } = begin, most = Math.min(FAR, beat - WAVE[1] - .02); if (clicks[1]) { const wave = played(clicks[0] - WAVE[0], Math.round((WAVE[0] + WAVE[1]) * make.rate), make.rate), t0 = clicks[0] - EARLY - WAVE[0]; out.delay = delayFrom(record(zero + t0, clicks.at(-1) - clicks[0] + most + WAVE[0] + WAVE[1]), make.rate, { wave, times: clicks.map(t => t - clicks[0]), most }); way = out.delay.by -= EARLY; next = 0; if ((known = out.delay.ok)) by = way; }
    const after = zero + by + Math.min((notes[0]?.t ?? 0) - LEAD, clicks.at(-1) ?? -Infinity) /* without a count it hears from now on */, begun = kept.filter(b => b.at + b.block.length / make.rate > after); from = begun[0]?.at ?? after;
    const all = notes.map(({ t, d, midi }) => ({ t: t - toPiece(0), d, midi })); other = listen({ family: make.family, open: make.open, notes: all.map(({ t, d, midi }) => ({ at: t, until: t + d, midi })) });
    own = ear({ ...make, expected: all.flatMap(n => octaves(make, n)), frame: f => { told(other.hear({ ...f, full })); full = 0; } }); for (const b of begun) push(b);
  }
  return m => {
    const was = performance.now(); out = { events: [], problems: [], looks: [] };
    if (m.make) { ({ make } = m); own = begin = null; kept = []; tape = []; by = way = full = 0; known = false; next = Infinity; last = -Infinity; }
    if (m.tape) tape.push({ data: m.tape, at: m.at, rate: m.rate });
    if (m.begin && !own) { ({ begin } = m); const { clicks } = begin; beat = clicks[1] ? clicks[1] - clicks[0] : 0; }
    if (m.block) { kept.push(m); while (m.at - kept[0].at > (own ? SPAN : KEPT)) kept.shift(); const end = m.at + m.block.length / make.rate; if (own && end > next) follow(end); if (own) push(m); }
    if (begin && !own && kept[0]) { const last = kept.at(-1), to = last.at + last.block.length / make.rate - begin.zero; if (!beat || to > begin.clicks.at(-1) + Math.min(FAR, beat - WAVE[1] - .02) - EARLY + WAVE[1]) start(); }
    if (m.end) { if (own) { heard(own.end()); told(other.end()); } own = other = begin = null; kept = []; tape = []; }
    return { ...out, cost: performance.now() - was };
  };
}

/** Opens the thread. Returns { send, end }: send(message, what goes over with it) promises the answer, and end() forgets all. A browser without such a thread gets no ear: in the page it would stop the pictures for half a second when the count is over. */
export async function openEar() {
  const none = e => Object.assign(new Error(`The ear did not start. ${e?.message ?? ''}`), { name: 'NoEarError' }), worker = await new Promise((done, no) => {
    let w; try { w = new Worker(new URL('./ear.worker.js', import.meta.url), { type: 'module' }); } catch (e) { return no(none(e)); }
    const fail = e => { clearTimeout(late); w.terminate(); no(none(e)); }, late = setTimeout(fail, 12000); w.onerror = fail; w.onmessage = () => { clearTimeout(late); done(w); };
  });
  let n = 0; const open = new Map(), fail = e => { for (const { no } of open.values()) no(new Error(`The ear stopped: ${e.message}`)); open.clear(); };
  worker.onerror = fail; worker.onmessage = ({ data }) => { open.get(data.n)?.yes(data); open.delete(data.n); };
  return { send: (m, over = []) => new Promise((yes, no) => { open.set(++n, { yes, no }); worker.postMessage({ ...m, n }, over); }), end: () => worker.terminate() };
}
