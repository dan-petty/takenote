// The worker that mixes a piece. ahead.js talks to it: { turn, rate, room, notes, others, samples, strings, keys } begins a piece, { turn, some } brings its first notes before that when there are many, { next } asks for that many samples more of it, and the answer is { turn, lot, k, out: [left, right], gain, seats, over }, where k is the number of the piece. seats: how the players moved for the balance of left and right, for what sounds beside the tape.
// With each: n, it keeps how the tape was before each n-th piece. Then { lot, back, x, cut, notes, others, strings, samples } changes what comes from sample x on: the tape goes back to the piece `back`, and up to x it is the same again, sample by sample. goes: the music goes on over x without a join, so nobody moves. keep: the first piece that can still change.
// With flow: { groups, most, seam }, somebody conducts, and nobody knows yet when the notes come: { next, start, stop, loud } says it for each piece, see flow.js. First the answers { turn, made } tell how much is ready, from 0 to 1.
import { makes, parts } from './acoustic.js';
import { alive, moves, seedFor, swaying } from './alive.js';
import { BREATH, held, PEAK } from './amp.js';
import { Answer } from './answer.js';
import { Flow, highest } from './flow.js';
import { even, gainFor, hit, profile, TOP, USUAL } from './level.js';
import { ROOMS } from './room.js';
import { along, curved } from './shape.js';
import { balance, ears, seated } from './sides.js';
import { HALF, tail } from './sinc.js';
import { BLOCK, OPEN, Pitched, Tape } from './tape.js';
import { dice, lin } from './tone.js';

const SOFT = .04; // seconds until somebody is there who begins in the middle of a note
const SOON = 8, FREE = 6; // seconds of a conducted piece that are ready before its first beat, and the milliseconds after each part in which the rest gets ready
const HOLD = 6e6; // samples of converted sounds that stay in memory: 24 MB. With all of them a large piece needs 5 % less work
/** The players of a section: how late they are in seconds, how much further into the sound they begin, how bright they are, and their place in the row, -1 to 1. Always the same, as players are. */
const ROW = [{ late: 0, on: 0, tone: 1, side: -.4 }, { late: .012, on: .03, tone: .8, side: .7 }, { late: .019, on: .31, tone: 1.2, side: -1 }, { late: .007, on: .37, tone: .9, side: .2 }];

const inside = data => data.subarray(HALF, data.length - HALF);

/** reply(answer, what goes over to the page with it). Returns the function that takes the messages. */
export function mixer(reply) {
  const samples = new Map(), own = new WeakMap(), sounds = new Map(); let tape = null, flow = null, notes = [], head = 0 /* the first note that is not on the tape yet */, pieces = 0 /* that are mixed */, lot = 0, told = 1 /* the gain of the notes that come now */, each = 0, kept = new Map() /* how all was before some pieces */, some = {} /* the first notes of a large piece */, turn = 0, wetness = 0, asked = 0, strung = null /* the instruments with free strings */, line = [], seats = null /* the balance of left and right, see sides.js */; // line: the sounds of a conducted piece that are not converted yet, in the order in which they come, and how much of each it needs
  /** What the tape needs to know about some samples: { data, loop, speaks, p }. The first note that needs a recording evens it out: a phone has other work before the music begins. */
  const known = (data, loop) => ({ ...profile(data, tape.rate), hit: hit(data, tape.rate), data: new Float32Array(data.buffer) /* with its padding */, loop }), sample = key => { const s = samples.get(key); if (!s.ready) { if (s.g) even(inside(s.data), tape.rate, s); tail(s.data, s.loop); s.ready = true; } return s; };
  /** The parts of a calculated note, ready for the tape. The same samples come again and again: acoustic.js keeps the last ones, and a note that somebody conducts has them with it. */
  const made = ({ make, more: o, ready }) => ready ?? parts(makes[make], tape.rate, o).map(p => { if (!own.has(p.data)) own.set(p.data, known(p.data, p.loop?.map(s => s * tape.rate))); return { ...own.get(p.data), gain: p.gain, free: p.fade == null, answers: p.loop && p.fade !== (o.release ?? .14) ? p.fade : 0 }; });
  /** A sound at one pitch: converted once, and then kept for the next notes. When there are too many, the ones that nobody has used for the longest time go. */
  const pitched = (src, step) => {
    let all = sounds.get(src.data); if (!all) sounds.set(src.data, (all = new Map())); const k = Math.round(step * 2048); let p = all.get(k); if (!p) all.set(k, (p = new Pitched(src.data, step, src.loop))); p.used = asked; return p;
  };
  const tidy = () => {
    const list = []; let held = 0; asked++; for (const [data, all] of sounds) for (const [k, p] of all) { held += p.own ? p.y.length : 0; list.push({ p, data, all, k }); }
    for (const { p, data, all, k } of list.sort((a, b) => a.p.used - b.p.used)) if (p.own ? held > HOLD : asked - p.used > 40) { held -= p.own ? p.y.length : 0; all.delete(k); if (!all.size) sounds.delete(data); } // what shares its samples only keeps them from going
  };
  /** Seconds of a held sound that a note leaves out, so that it speaks at once: a short one more, and one that binds all of its beginning. */
  const skip = (n, slow) => (n.enter ? slow + (n.enter - 1) * .07 : Math.max(0, slow - Math.min(.12, Math.max(.04, .12 * n.dur + .03))));
  /** Puts a note on the tape, once for each player that the ear needs. The same note again is never the same sound: it takes the next recording or another color, and begins at another place. first: the tape is made up to here already. by: see Tape.add(). Returns the voices that end when the key goes up. */
  const put = (n, first = 0, by = null) => {
    const voices = [], rate = tape.rate, times = n.players, roll = dice(n.first * 977 + n.turn * 13 + Math.round(n.was ?? n.at) % 9973), quiet = 1 / Math.sqrt(times), life = dice(seedFor(n.was === undefined ? n : { ...n, at: n.was })), mid = ROW.reduce((sum, r, k) => sum + ((k - n.first % 4 + 4) % 4 < times ? r.side : 0), 0) / times; // so the players of a section stand around its own seat
    for (let j = 0; j < times; j++) {
      const { late, on, tone, side: at } = ROW[(j + n.first) % 4], gone = n.over ?? 0 /* what nobody hears of it, because it began before its block */, side = at - mid, v = n.turn % 3, src = n.sounds[(j + n.first + n.turn) % n.sounds.length], color = (times > 1 || n.first > 1 /* a third violin: two recordings are not enough for three */ ? tone : 1) * (n.turn ? [1, .84, 1.12][v] : 1), wait = times > 1 ? Math.round((j ? late + .004 * roll() : 0) * rate) : 0, long = n.dur > .5;
      for (const p of n.make ? made(n) : [{ ...sample(src.key), gain: 1 }]) {
        const free = p.free || !n.held, step = free && n.turn && !n.held ? src.step * (1 + [0, .0009, -.0009][v]) : src.step, own = free ? 0 : skip(n, p.speaks / step), early = n.exact ? 0 : free ? p.hit / step : n.enter ? 0 : Math.min(.03, .4 * (p.speaks / step - own)) /* a bow needs time to speak: it starts before the beat, as players do */, at = n.at - gone + wait - Math.round(early * rate), into = free ? 0 : own + (times > 1 && (long || n.enter) ? on : 0) + (n.turn ? .02 * roll() : 0), over = gone ? n.at + wait - at : Math.max(0, first - at), alone = (j < 2 || moves(n)) && n.group === undefined ? alive(n, p, step, rate, life, (gone ? 0 : over / rate) - early - n.lead, src.hz ?? n.more?.hz) : null; /* two of a section change, and the others only add to it: less work for a phone. But all of them bend */ if (gone) alone?.skip(over, into * rate * step);
        const voice = tape.add({ at: at + over, sound: pitched(p, step), from: into * rate + over, gain: n.gain * p.gain * quiet, pan: Math.max(-.9, Math.min(.9, n.pan + (times > 1 ? side * n.spread : 0))), wet: .75 + .6 * n.far, tone: n.make ? (color < 1 ? 15000 * color : 0) : n.tone * color, rise: gone ? Math.max(n.rise, SOFT * rate) : over || into ? Math.max(n.rise, .002 * rate) : p.free ? 0 : n.rise || (n.make ? 0 : .001 * rate) /* no recording begins exactly in silence */, end: p.free ? Infinity : n.end + wait, fall: p.answers ? p.answers * 1.3 * rate : n.fall, bound: !!n.bound && !p.answers, cut: n.cut, held: !p.free && !!n.held, swell: n.swell, gone, grow: n.grow && n.grow.map(([t, g]) => [t - over, g]), by, own: strung.has(n.id) || !!n.peak /* no string answers a click */, click: !!n.peak, heir: n.heir, amp: n.amp && { ...n.amp, who: n.who }, life: alone }); if (!p.free) voices.push(voice);
      }
    } return voices;
  };
  /** The highest sample of a note. */
  const top = n => (n.amp ? n.amp.level * PEAK : n.gain * Math.max(...(n.make ? made(n).map(p => p.gain * p.top) : [samples.get(n.sounds[0].key).top])));
  /** The notes of the next stroke or chord. Strokes that are too high together get lower themselves: the limiter would take down all that sounds beside them. A click has its own height, see sorted() in ahead.js. */
  const chord = () => {
    const last = notes[head].at + .02 * tape.rate; let n = 1; while (head + n < notes.length && notes[head + n].at < last) n++; const all = notes.slice(head, head += n).map(n => ({ ...n })) /* when the tape goes back, they come again */; for (const n of all) if (n.peak) n.gain *= n.peak / tape.gain / top(n); const tops = all.map(n => (n.held ? 0 : top(n))), less = Math.min(1, TOP / tape.gain / (Math.min(1.6, 1 + .15 * n) * Math.hypot(...tops)));
    for (const n of all) if (!n.held) n.gain *= less; return all;
  };
  /** Makes all sounds of a piece ready that somebody conducts: later each of them has only a moment. */
  const conducted = ({ groups, most, seam }, room) => {
    let told = 0; const all = [], kept = new Map(), tell = made => { if (made < 1 && performance.now() - told < 100) return; told = performance.now(); reply({ turn, made }); }; notes.forEach((n, k) => { for (const { key } of n.sounds) if (key) sample(key); if (n.make) { const key = n.make + JSON.stringify(n.more); if (!kept.has(key)) kept.set(key, made(n)); n.ready = kept.get(key); } n.top = top(n); tell(.7 * k / notes.length); });
    tape.gain = Math.min(tape.gain, TOP / most / highest(notes, tape.rate)); while (head < notes.length) for (const n of chord()) all[n.i] = n;
    // A rehearsal on a tape that nobody hears. After it each sound knows how much of it the piece needs. What sounds in the first seconds is converted now, and the rest between the parts.
    const real = tape; tape = new Tape(real.rate, { room, limiter: OPEN }); for (const n of all) if (n) put(n); const { waiting } = tape, first = new Set(waiting.filter(v => v.at < SOON * real.rate).map(v => v.sound)).size; line = [...new Set(waiting.map(v => v.sound))].map(p => ({ p, to: Math.min(p.end, 1.2 * p.want) /* a slow hand needs a little more */ }));
    for (let k = 0; k < first; k++) { fill(line.shift()); tell(.7 + .3 * k / first); } tape.next(80 * BLOCK); /* a browser is slow with what it does for the first time */ tape = real;
    flow = new Flow(tape, groups, all, (n, at, by) => put({ ...n, at, end: Infinity }, tape.mixed * BLOCK, by), seam); tell(1);
  };
  /** Converts a sound of the line, at most so many samples at once. Returns true when it has all that the piece needs. */
  const fill = ({ p, to }, most = Infinity) => { p.fill(Math.min(to, p.have + most)); return p.have >= to; };
  /** The gain of a note that gets louder or softer, over all of its length. at(0 to 1): its gain there. */
  const mean = at => { let sum = 0; for (let k = 0; k < 32; k++) sum += at((k + .5) / 32) ** 2; return Math.sqrt(sum / 32); }, blown = n => { const air = curved(n.breath); return mean(u => lin(air(u * n.dur))); };
  /** How loud a note comes out of an amplifier, beside one of the usual breath. */
  const driven = n => { const own = 20 * Math.log10(n.gain / BREATH), air = n.breath ? curved(n.breath) : () => 0; return mean(u => lin(held(own + air(u * n.dur) + (n.grow ? 20 * Math.log10(along(n.grow, u * (n.end - n.at))) : 0)))); };
  /** The gain of the whole piece, from what each note adds to it. Who plays takes his seat in the balance, unless the music goes on. What lies in a place that the visitor left out counts only for the gain. */
  const level = (notes, others, goes) => {
    const add = ns => ns.filter(n => !n.peak && !n.again).map(n => { const part = n.opens == null ? 1 : (n.end - n.opens) / (n.end - n.at), s = !n.make && samples.get(n.sounds[0].key), r = tape.rate, { end, fall } = n.whole ?? n, long = end === Infinity ? 9 : (end - n.at + .3 * fall) / r; if (n.amp) return { part, off: n.off, pan: n.pan, spread: 0, at: n.at / r, long, power: (n.amp.extra ? 0 : n.amp.level * driven(n)) ** 2 * wetness, p: USUAL }; return { part, off: n.off, pan: n.pan, spread: n.players > 1 ? n.spread : 0, at: n.at / r, long, power: (n.gain * (1 + n.swell * 2 / 3) * (n.grow ? mean(u => along(n.grow, u * (n.end - n.at))) : 1) * (n.breath ? blown(n) : 1)) ** 2 * (n.make ? n.more.force ** 2.8 : 1) * wetness, p: s ? s.p : USUAL, loop: s?.turn, into: s && n.held ? skip(n, s.speaks) : 0 }; }), rest = l => l.map(o => ({ p: USUAL, part: 1, ...o }));
    const now = [...add(notes), ...rest(others.filter(o => !o.mute))], solo = gainFor(now); if (!goes) seats = balance(now.filter(n => !n.off).map(n => ({ ...n, sum: n.sum * n.part /* that one hears */ }))); return others.some(o => o.mute) ? Math.min(solo, 2 * gainFor([...now, ...rest(others)])) : solo; // one player alone is not blown up to an orchestra
  };
  /** All take their seats in the balance, before the first note. A sound that has two sides itself keeps them, and its far side gets softer. */
  const sit = ns => { for (const n of ns) if (!n.peak) { Object.assign(n, seated(n, seats)); if (n.side) { n.gain *= ears(n.pan)[+(n.side > 0)]; n.pan = n.side; } } }, strings = m => m.strings?.map(s => ({ ...s, ...seated(s, seats) }));
  /** A note of a block that stands later on the tape than in the piece. `was` is its place in the piece: there it sounds the same. And a note that began before its block stands where one begins to hear it: `over` is what lies before that. */
  const placed = l => l.filter(n => !n.past).map(n => (n.lies || n.opens != null ? { ...n, was: n.at, at: (n.opens ?? n.at) + (n.lies || 0), end: n.end + (n.lies || 0), over: n.opens == null ? 0 : n.opens - n.at } : n));
  /** A vibrato needs to know how a recording moves by itself. This is found before the music begins, and not at the first note. */
  const still = notes => { for (const n of notes) if (n.vibrato && !n.past) for (const { key, hz } of n.sounds) if (key && hz) swaying(samples.get(key), hz, tape.rate); };
  /** The visitor has changed his choice. Nothing before sample x is another one: what sounds there ends at m.cut, or goes on. */
  const change = m => {
    lot = m.lot; if (m.back < pieces) { ({ tape, notes, head } = kept.get(m.back)); tape.again(); pieces = m.back; } for (const k of kept.keys()) if (k >= pieces) kept.delete(k); for (const { key, data, loop } of m.samples) samples.set(key, { data, loop, ...profile(inside(data), m.rate, loop), hit: hit(inside(data), m.rate) });
    const { x, cut } = m, late = [...(some.turn === turn && some.lot === lot ? some.notes : []), ...m.notes], by = level(late, m.others, m.goes) * (m.loud ?? 1) / tape.gain, ends = v => !v.click && (v.cut?.at ?? v.cut ?? Infinity) >= x - 1; some = {}; sit(late); told = by * tape.gain; still(late); for (const s of m.strings ?? []) strung.add(s.id);
    const alone = v => v.heir >= x - 1 /* the note that takes over does not come, or begins by itself */; for (const v of [...tape.waiting, ...tape.voices]) { if (ends(v)) tape.cut(v, cut); if (alone(v)) v.life?.stay(); } if (tape.free || m.strings) { tape.free ??= Object.assign(new Answer(m.rate, []), { at: tape.mixed * BLOCK }); tape.free.turn(x, m.rate, strings(m) ?? []); }
    notes = [...notes.slice(head).filter(n => n.w < x).map(n => (!n.peak && ends(n) ? { ...n, cut } : n)).map(n => (alone(n) ? { ...n, path: n.path.slice(0, -1) } : n)), ...placed(late).map(n => (n.amp ? { ...n, amp: { ...n.amp, level: n.amp.level * by } } : { ...n, gain: n.gain * by }))].sort((a, b) => a.at - b.at); head = 0;
  };
  return m => {
    if (m.some) { if (some.turn !== m.turn || some.lot !== m.lot) some = { turn: m.turn, lot: m.lot, notes: [] }; some.notes.push(...m.some); return; }
    if (m.lot) change(m); else if (m.notes) {
      turn = m.turn; flow = null; line = []; kept.clear(); pieces = lot = 0; each = m.each ?? 0; strung = new Set(m.strings?.map(s => s.id)); tape = new Tape(m.rate, { room: m.room, ...(m.flow && { limiter: OPEN }) }); wetness = m.room ? 1 + 10 ** (ROOMS[m.room].wet / 10) : 1; for (const [key, s] of samples) if (!m.keys.includes(key)) { samples.delete(key); sounds.delete(s.data); } for (const { key, data, loop } of m.samples) samples.set(key, { data, loop, ...profile(inside(data), m.rate, loop), hit: hit(inside(data), m.rate) });
      notes = [...(some.turn === turn ? some.notes : []), ...m.notes].sort((a, b) => a.at - b.at); some = {}; told = tape.gain = level(notes, m.others ?? []) * (m.loud ?? 1); sit(notes); tape.free = m.strings && new Answer(m.rate, strings(m)); still(notes); notes = placed(notes).sort((a, b) => a.at - b.at); head = 0; if (m.flow) conducted(m.flow, m.room);
    }
    if (m.next) { if (each) { for (const k of kept.keys()) if (k < m.keep) kept.delete(k); if (pieces % each === 0) kept.set(pieces, { tape: tape.copy(), notes, head }); } const to = tape.reach(m.next) + .06 * tape.rate; while (head < notes.length && notes[head].at < to) for (const n of chord()) put(n); const out = flow ? flow.next(m) : tape.next(m.next); if (!flow) tidy(); /* a conductor can need each sound again, and then there is no time */ reply({ turn, lot, k: pieces++, out, gain: told, seats, over: head >= notes.length && (flow ?? tape).quiet }, out.map(o => o.buffer)); for (const end = performance.now() + FREE; line.length && performance.now() < end;) if (fill(line[0], 16384)) line.shift(); }
  };
}
if (globalThis.WorkerGlobalScope && globalThis instanceof WorkerGlobalScope) { // the voices of the world come with the first piece that has one, and what comes behind it waits for them
  const take = mixer((m, over) => postMessage(m, over)), far = m => [m.notes, m.some].some(l => l?.some(n => n.make && !Object.hasOwn(makes, n.make))); let world = null; onmessage = ({ data }) => { if (far(data)) world ??= import('./world.js'); if (world) world.then(() => take(data)); else take(data); }; postMessage('here');
}
