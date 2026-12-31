// The worker that mixes a piece. ahead.js talks to it: { turn, rate, room, notes, others, samples, strings, keys } begins a piece, { turn, some } brings its first notes before that when there are many, { next } asks for that many samples more of it, and the answer is { turn, out: [left, right], gain, over }. With { at, frame } too, out is [a piece from flac.js] that begins at that sample of its stream.
import { makes, parts } from './acoustic.js';
import { alive } from './alive.js';
import { Answer } from './answer.js';
import { piece } from './flac.js';
import { even, gainFor, hit, profile, TOP, USUAL } from './level.js';
import { ROOMS } from './room.js';
import { HALF, tail } from './sinc.js';
import { Pitched, Tape } from './tape.js';
import { dice } from './tone.js';

const HOLD = 6e6; // samples of converted sounds that stay in memory: 24 MB. With all of them a large piece needs 5 % less work
/** The players of a section: how late they are in seconds, how much further into the sound they begin, how bright they are, and their place in the row, -1 to 1. Always the same, as players are. */
const ROW = [{ late: 0, on: 0, tone: 1, side: -.4 }, { late: .012, on: .03, tone: .8, side: .7 }, { late: .019, on: .31, tone: 1.2, side: -1 }, { late: .007, on: .37, tone: .9, side: .2 }];

const inside = data => data.subarray(HALF, data.length - HALF);

/** reply(answer, what goes over to the page with it). Returns the function that takes the messages. */
export function mixer(reply) {
  const samples = new Map(), own = new WeakMap(), sounds = new Map(); let tape = null, notes = [], some = {} /* the first notes of a large piece */, turn = 0, wetness = 0, asked = 0, strung = null /* the instruments with free strings */;
  /** What the tape needs to know about some samples: { data, loop, speaks, p }. The first note that needs a recording evens it out: a phone has other work before the music begins. */
  const known = (data, loop) => ({ ...profile(data, tape.rate), hit: hit(data, tape.rate), data: new Float32Array(data.buffer) /* with its padding */, loop }), sample = key => { const s = samples.get(key); if (!s.ready) { if (s.g) even(inside(s.data), tape.rate, s); tail(s.data, s.loop); s.ready = true; } return s; };
  /** The parts of a calculated note, ready for the tape. The same samples come again and again. */
  const made = (make, o) => parts(makes[make], tape.rate, o).map(p => { if (!own.has(p.data)) own.set(p.data, known(p.data, p.loop?.map(s => s * tape.rate))); return { ...own.get(p.data), gain: p.gain, free: p.fade == null, answers: p.loop && p.fade !== (o.release ?? .14) ? p.fade : 0 }; });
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
  /** Puts a note on the tape, once for each player that the ear needs. The same note again is never the same sound: it takes the next recording or another color, and begins at another place. */
  const put = n => {
    const rate = tape.rate, times = n.players, roll = dice(n.first * 977 + n.turn * 13 + Math.round(n.at) % 9973), quiet = 1 / Math.sqrt(times), life = dice(n.who * 613 + n.note * 89 + n.turn * 29 + Math.round(n.at) % 9941) /* other dice for each player of the piece and each note of a chord: nobody breathes with the others */;
    for (let j = 0; j < times; j++) {
      const { late, on, tone, side } = ROW[(j + n.first) % 4], v = n.turn % 3, src = n.sounds[(j + n.first + n.turn) % n.sounds.length], color = (times > 1 ? tone : 1) * (n.turn ? [1, .84, 1.12][v] : 1), wait = times > 1 ? Math.round((j ? late + .004 * roll() : 0) * rate) : 0, long = n.dur > .5;
      for (const p of n.make ? made(n.make, n.more) : [{ ...sample(src.key), gain: 1 }]) {
        const free = p.free || !n.held, step = free && n.turn && !n.held ? src.step * (1 + [0, .0009, -.0009][v]) : src.step, own = free ? 0 : skip(n, p.speaks / step), early = n.exact ? 0 : free ? p.hit / step : n.enter ? 0 : Math.min(.03, .4 * (p.speaks / step - own)) /* a bow needs time to speak: it starts before the beat, as players do */, at = n.at + wait - Math.round(early * rate), into = free ? 0 : own + (times > 1 && (long || n.enter) ? on : 0) + (n.turn ? .02 * roll() : 0);
        tape.add({ at: Math.max(0, at), sound: pitched(p, step), from: into * rate + Math.max(0, -at), gain: n.gain * p.gain * quiet, pan: Math.max(-.9, Math.min(.9, n.pan + (times > 1 ? side * n.spread : 0))), wet: .75 + .6 * n.far, tone: n.make ? (color < 1 ? 15000 * color : 0) : n.tone * color, rise: at < 0 || into ? Math.max(n.rise, .002 * rate) : p.free ? 0 : n.rise || (n.make ? 0 : .001 * rate) /* no recording begins exactly in silence */, end: p.free ? Infinity : n.end + wait, fall: p.answers ? p.answers * 1.3 * rate : n.fall, bound: !!n.bound && !p.answers, swell: n.swell, slide: n.slide ?? null, own: strung.has(n.id), life: j < 2 ? alive(n, p, step, rate, life) : null /* two of a section change, and the others only add to it: less work for a phone */ });
      }
    }
  };
  /** The next stroke or chord goes to the tape. Strokes that are too high together get lower themselves: the limiter would take down all that sounds beside them. */
  const chord = () => {
    const last = notes[0].at + .02 * tape.rate; let n = 1; while (n < notes.length && notes[n].at < last) n++; const all = notes.splice(0, n), tops = all.map(n => (n.held ? 0 : n.gain * Math.max(...(n.make ? made(n.make, n.more).map(p => p.gain * p.top) : [samples.get(n.sounds[0].key).top])))), less = Math.min(1, TOP / tape.gain / (Math.min(1.6, 1 + .15 * n) * Math.hypot(...tops)));
    for (const n of all) { if (!n.held) n.gain *= less; put(n); }
  };
  /** The gain of the whole piece, from what each note adds to it. */
  const level = others => {
    const add = ns => ns.map(n => { const s = !n.make && samples.get(n.sounds[0].key), r = tape.rate, long = n.end === Infinity ? 9 : (n.end - n.at + .3 * n.fall) / r; return { at: n.at / r, long, power: (n.gain * (1 + n.swell * 2 / 3)) ** 2 * (n.make ? n.more.force ** 2.8 : 1) * wetness, p: s ? s.p : USUAL, loop: s?.turn, into: s && n.held ? skip(n, s.speaks) : 0 }; }), rest = l => l.map(o => ({ ...o, p: USUAL }));
    const now = [...add(notes), ...rest(others.filter(o => !o.mute))], solo = gainFor(now); return others.some(o => o.mute) ? Math.min(solo, 2 * gainFor([...now, ...rest(others)])) : solo; // one player alone is not blown up to an orchestra
  };
  return m => {
    if (m.some) { if (some.turn !== m.turn) some = { turn: m.turn, notes: [] }; some.notes.push(...m.some); return; }
    if (m.notes) {
      turn = m.turn; strung = new Set(m.strings?.map(s => s.id)); tape = new Tape(m.rate, { room: m.room, free: m.strings && new Answer(m.rate, m.strings) }); wetness = m.room ? 1 + 10 ** (ROOMS[m.room].wet / 10) : 1; for (const [key, s] of samples) if (!m.keys.includes(key)) { samples.delete(key); sounds.delete(s.data); } for (const { key, data, loop } of m.samples) samples.set(key, { data, loop, ...profile(inside(data), m.rate, loop), hit: hit(inside(data), m.rate) });
      notes = [...(some.turn === turn ? some.notes : []), ...m.notes].sort((a, b) => a.at - b.at); some = {}; tape.gain = level(m.others ?? []);
    }
    if (m.next) { const to = tape.reach(m.next) + .06 * tape.rate; while (notes.length && notes[0].at < to) chord(); let out = tape.next(m.next); if (m.frame) out = [piece(...out, m.at, m.frame)]; tidy(); reply({ turn, out, gain: tape.gain, over: !notes.length && tape.quiet }, out.map(o => o.buffer)); }
  };
}
if (globalThis.WorkerGlobalScope && globalThis instanceof WorkerGlobalScope) { const take = mixer((m, over) => postMessage(m, over)); onmessage = e => take(e.data); postMessage('here'); }
