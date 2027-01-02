// Plays a piece from a tape that a worker mixes some seconds ahead. Forty voices that each change their pitch are too much for a phone, above all in Firefox: the sound crackles. The tape is one voice at its own pitch.
import { hz } from '../core/music.js';
import { makes, ofNodes } from './acoustic.js';
import { stringsOf } from './answer.js';
import { Gate } from './gate.js';
import { blows } from './harmonica.js';
import { gainFor, profile, SLICE, USUAL } from './level.js';
import { AGAIN, marked, reach, sing, sum, throats, TOUCH } from './lines.js';
import { way } from './live.js';
import { offline, RATE } from './nodes.js';
import { heard } from './player.js';
import { there } from './recipes.js';
import { familyOf, joint, shape } from './shape.js';
import { balance, seated } from './sides.js';
import { padded } from './sinc.js';
import { atOnce, gently, pause } from './steps.js';
import { dice, seedOf } from './tone.js';

const PIECE = .5, FAR = 12, FIRST = 3, LATE = 9000, REST = 60000; // seconds in one piece of the tape, how many of them are ready ahead, how many before the music begins, and the milliseconds without an answer after which the notes are played one by one, and after which a mixer without work goes, with its 100 MB
const REACH = .45 /* seconds: so much later than the beginning of a piece of the tape the first new note can come, because the mixer looks ahead */, SAFE = .3 /* until the new pieces are there */, MANY = 800; // notes in one message: to pack the 4400 of Bayreuth takes a phone more than 50 ms
const HELD = /^(bowed|reed|lips|jet|sung|overtones)$/ /* recipes with a tone that lasts */, MOST = 90 /* voices at the same time, about, before the sections get fewer players */, LIVE = 40 /* and when somebody conducts: each part is mixed while the one before it sounds, and a phone has to keep up */, ALONE = { pan: 0, far: .2, players: 1, spread: 0 };
let line = null, turn = 0, now = null, idle = 0; /* the tape that plays or still rings out */
/** The way to the mixer: { send(message, what goes over with it), end(), take(answer), fail(error), has: the recordings that it knows }. A browser that has no worker with modules mixes in the page. After a fault the next piece opens a new one. */
const open = () => (line ??= new Promise((done, not) => {
  const to = { has: new Set(), take: null, fail: null, end() {} }, here = () => import('./mixer.js').then(({ mixer }) => { const mix = mixer(m => to.take?.(m)); to.send = m => setTimeout(() => { try { mix(m); } catch (e) { to.fail?.(e); } }); done(to); }, e => { line = null; not(e); });
  let w; try { w = new Worker(new URL('./mixer.js', import.meta.url), { type: 'module' }); } catch { return void here(); }
  const no = () => { clearTimeout(late); w.terminate(); here(); }, late = setTimeout(no, 6000); w.onerror = no;
  w.onmessage = ({ data }) => { if (data !== 'here') return void to.take?.(data); clearTimeout(late); w.onerror = e => to.fail?.(new Error(e.message)); to.send = (m, over) => w.postMessage(m, over); to.end = () => w.terminate(); done(to); };
}));

/** A mixer that gets no work for a minute goes, with all that it holds. */
const leave = to => { clearTimeout(idle); idle = setTimeout(() => { line = null; to.end(); }, REST); };
/** The way to the mixer, and what the list says about each instrument. */
const known = async (player, list) => { const ids = [...new Set(list.map(e => e.id))], [to, ...all] = await Promise.all([open(), ...ids.map(id => player.about(id)), pause()]), about = new Map(ids.map((id, i) => [id, all[i]])); await Promise.all(all.map(s => there(s?.recipe).catch(() => {}))) /* a note without its recipe stays silent, and the player says it */; await weigh(player.reel ? list.filter(e => e.mute || e.past) /* the others are notes of the tape there */ : list, about); return [to, about]; };
/** Seconds of a synthesizer that are measured, with this force, and how long the page waits for that. weighed: what it has measured, by the name of the note. */
const SOME = 2, FIRM = .8, WAIT = 2000, weighed = new Map(), nameOf = ({ id, note, dur }) => `${id} ${note} ${Math.round(2 * Math.log2(Math.max(.05, dur ?? 1)))}` /* notes that are nearly as long as each other count as one */;
/**
 * How loud each note is that only parts of the browser can make. Nobody can guess it: the bass drum of a drum machine has thirty times the power of its closed hi-hat, and a guitar rings on after a short stroke. So each one sounds once in the background, and profile() measures it.
 * What goes on for longer is like its last second. What is not measured in time, or has a fault, counts as usual.
 */
async function weigh(list, about) {
  const jobs = [...new Map(list.filter(e => { const s = about.get(e.id); return s?.recipe && !Object.hasOwn(makes, s.recipe) && !weighed.has(nameOf(e)); }).map(e => [nameOf(e), e]))], till = performance.now() + WAIT;
  await Promise.all([0, 1, 2, 3].map(async () => { for (let job; performance.now() < till && (job = jobs.pop());) { const [name, { id, note, dur }] = job, on = dur > SOME; try {
    const all = (await offline(about.get(id), { note, force: FIRM, dur: on ? null : dur ?? 1 }, SOME)).map(x => profile(x, RATE).p), p = all[0].map((v, k) => all.reduce((sum, l) => sum + l[k], 0) / all.length); weighed.set(name, on ? { p, loop: [p.length >> 1, p.length] } : { p, long: p.length * SLICE });
  } catch (e) { console.warn(`${id}: ${e.message}`); } } }));
}
/** The recordings that the mixer does not know yet, up to 100 MB for a piece: a copy of each one, because the page plays from its own. */
function* recordings(used, has, rate) { const l = []; for (const [key, { buffer, loop }] of used) if (!has.has(key)) { yield; l.push({ key, data: padded(buffer.getChannelData(0)), loop: loop && loop.map(t => t * rate) }); } return l; }
/** Begins a piece in the mixer, in small steps, or changes one. m: its message without the recordings. over(): the piece has been stopped meanwhile, and the next one may talk to the mixer. last(): for a change, what only the last moment knows, or null when it is too late. */
const begin = async (to, used, rate, m, over, last = null) => {
  while (m.notes.length > MANY && !over()) { await pause(); to.send({ turn: m.turn, lot: m.lot, some: m.notes.splice(0, MANY) }); }
  const samples = await gently(recordings(used, to.has, rate)); await pause(); const more = !over() && (last ? last() : {}); if (!more) return false; to.has = new Set([...(last ? to.has : []), ...used.keys()]); to.send({ ...m, ...more, rate, samples, keys: [...to.has] }, samples.map(s => s.data.buffer)); return true;
};
/** The same notes at their place on the tape, for the strings that answer. What is left out only says which tones the piece has. */
const onTape = list => list.filter(n => !n.peak).map(n => (n.out ? { ...n, at: -1e6 } : n.lies ? { ...n, at: n.at + n.lies } : n));

/**
 * What the mixer gets. list: [{ id, note, bend, force, at, dur, voice, slur, swell, grow, path, vibrato, breath, glide, cross, place, mute, past, out, off, lies, cut, w, peak, i }], at and dur in seconds from the start of the music; dur is null for a stroke. bend: half steps that the note lies beside its key, on an instrument with a scale of its own. It can be left out, and so can all after dur. voice: whose note it is, for the notes that bind. slur: it binds to the next one. swell: dB. grow: [[seconds after its start, gain]] for a held note that gets louder or softer. path: [[seconds after its start, cents]], where the pitch goes beside the note. vibrato: the same for its turns; the recording is held still then. breath: [[seconds after its start, dB]], not above 0: how the player blows or bows. All three are smooth, see curved() in shape.js. glide: [from, to], seconds around its start in which the pitch comes from the last note in one breath, and cross: the seconds in which both sound. place: { pan, far, players, spread }, see places.js. mute: it only counts for the loudness. past: it was over before the start, so its time is below 0; nobody hears it, but with it a piece is as loud from its middle as from its start, and the players take the same turns. Notes that the visitor left out are `past` too, at their place in the piece, with `out`. off: it lies in a place of the piece that the visitor left out, so it has no part in the balance of left and right. lies: so many seconds later than in the piece a note stands on the tape, because something before it was left out. cut: { at, fall }, the second of the tape at which the music stops, and the seconds until all strings are quiet. w: the second of the tape for which it is written, without the freedom of the player. peak: a click of the MetroGnome: its wave is as high as this whatever the gain of the piece is, and each one is the same. i: the number of the note, for a piece that somebody conducts.
 * about: what data/sounds.json says about each id, with its recordings. voices: how many may sound at the same time, about. Returns { rest, notes, used, others }. rest: what the player must play live, each from its `place`, such as the notes of a synthesizer, which is made of parts of the browser, or a drone, which goes on from note to note. used: the recordings by the name of their file. others: what sounds beside the tape or not at all, as the mixer needs it for the loudness. The mixer leaves out the past notes itself, when it knows the loudness.
 */
export const sorted = (list, about, rate, voices) => atOnce(sorting(list, about, rate, voices));
/** The same in small steps, for gently(). */
export function* sorting(list, about, rate, voices = MOST) {
  const rest = [], notes = [], used = new Map(), others = [], groups = new Map(), parts = new Map(), moment = e => Math.round(e.at * 2000), low = Math.min; let slurs = false;
  // A part is a voice of the score on one instrument, with what it has to remember from note to note. All parts of an instrument are its group.
  const part = e => { const k = `${e.voice} ${e.id}`; let p = parts.get(k); if (!p) { const g = groups.get(e.id) ?? { all: [], next: new Map(), family: familyOf(e.id), drum: /timpani|drum/.test(e.id) }; groups.set(e.id, g); parts.set(k, (p = { g, who: parts.size, first: g.all.length, players: 1, chords: new Map(), old: new Map(), last: null, k: 0, own: [], from: null, lines: null, done: new Map() })); g.all.push(p); } return p; };
  for (const e of list) { yield; const p = part(e), t = moment(e); p.chords.set(t, (p.chords.get(t) || 0) + 1); p.players = Math.max(p.players, e.place?.players ?? 1); if (e.slur) slurs = true; }
  const order = [...list].sort((a, b) => a.at - b.at); for (const e of order) { const p = part(e); if ((p.g.family.sings || about.get(e.id)?.amp) && e.voice !== undefined /* a part of a score */ && e.dur != null && !e.mute) p.own.push(e); } for (const p of parts.values()) if (p.own.length) { yield; if (!p.g.family.sings) { const { lines, slaps } = blows(p.own); p.lines = lines; if (p.own[0].i === undefined /* a conductor gives each note by its number */) order.push(...slaps); order.sort((a, b) => a.at - b.at); continue; } p.from = throats(p.own, (p.left = new Map())); if (p.players < 2) p.lines = sing(p.own, p.from, p.own[0].id, Number(p.own[0].voice) || 0); }
  for (const e of order) {
    yield; const s = about.get(e.id), pitch = e.note + (e.bend ?? 0); if (!s) continue; const h = s.files?.list && heard(s, e.note, e.force), rings = !!(h && s.rings), live = h ? e.dur == null && h.near.loop && !rings : ofNodes(s) || e.dur == null;
    if (live || e.mute) { others.push({ pan: e.place?.pan ?? 0, at: e.at, long: rings || e.dur == null ? .4 : e.dur, power: (s.gain ?? 1) ** 2 * (s.amp ? 1 : h || Object.hasOwn(makes, s.recipe) ? e.force : e.force / FIRM /* measured: with this force most synthesizers have the usual loudness */) ** 2.8, mute: !!e.mute, past: !!e.past, off: !!e.off, ...(!h && weighed.get(nameOf(e))) }); if (!e.mute && !e.past) rest.push(e); continue; }
    const p = part(e), { g } = p, place = e.place ?? ALONE, held = h ? !!h.near.loop && !rings : HELD.test(s.recipe) && !s.with?.free, several = g.all.length > 1 || p.players > 1, dur = e.dur == null ? null : Math.max(.03, e.dur), release = s.release ?? s.with?.release, sh = held ? shape(e.id, e.force, dur, release) : null, lines = (held && p.lines?.get(e)) || {}, own = held && dur != null && e.marks && !s.amp ? joined(lines, marked(e, p.last)) : lines, { path = own.path, vibrato = own.vibrato, breath = own.breath, glide = own.glide } = e, was = p.old.get(e.note), turn = was && !e.peak ? was.turn + 1 : 0; // the same note once more: the mixer varies it
    const n = { id: e.id, note: e.note, force: e.force, at: e.at * rate, end: dur == null || rings ? Infinity : (e.at + dur) * rate, dur: dur ?? 0, held, pan: place.pan, far: place.far, spread: place.spread, players: held ? place.players : 1, rise: held ? sh.rise * rate : 0, fall: (held && !s.soft ? sh.fall : 1.3 * (release ?? .18)) * rate, enter: 0, bound: false, swell: held ? 10 ** ((e.swell ?? 0) / 20) - 1 : 0, grow: held && e.grow ? e.grow.map(([t, g]) => [t * rate, g]) : null, ...(held && { path, vibrato, breath }), lead: 0, first: p.first, who: p.who, turn, peak: e.peak, i: e.i, past: !!e.past, rings, lies: Math.round((e.lies ?? 0) * rate), cut: e.cut ? { at: e.cut.at * rate, fall: e.cut.fall * rate } : null, w: (e.w ?? e.at + (e.lies ?? 0)) * rate, off: !!e.off, sounds: null, gain: 0, tone: 0, make: null, more: null };
    if (rings && was) { ends(was, e, n.at, (s.unpitched || g.drum ? .3 : .08) * rate); n.cuts = was.i; } p.old.set(e.note, n); // a string or a skin that is struck again leaves its old sound
    // Two sounds for each note of a group: the nearest recording and the next one, 6 cents apart. The players of a section and the notes that come again take turns.
    if (h) {
      const two = held && (several || turn > 0), sound = (f, cents) => { const key = s.files[f.note]; used.set(key, f); return { key, hz: hz(f.note + f.cents / 100), step: (s.unpitched ? 1 : 2 ** ((pitch - f.note - f.cents / 100) / 12)) * 2 ** (cents / 1200) }; }; n.gain = h.loud; n.tone = h.hz; if (h.amp) n.amp = { level: h.amp, extra: !!own.extra, hands: own.hands?.map(([t, v]) => [t * rate, v]) }; n.sounds = [sound(h.near, several ? 2.5 : 0)];
      if (two) { let next = g.next.get(e.note); if (!next) { next = h.near; let far = 4.001; for (const f of s.files.list) { const d = Math.abs(f.note - e.note); if (f !== h.near && d < far) { far = d; next = f; } } g.next.set(e.note, next); } n.sounds.push(sound(next, several ? -3.5 : -2)); }
    } else { const force = e.tone ?? e.force; n.make = s.recipe; n.more = { ...s.with, note: e.note, hz: hz(pitch), force }; n.sounds = held && (several || turn) ? [{ step: several ? 1.0014 : 1 }, { step: .998 }] : [{ step: 1 }]; n.gain = (e.force / force) ** 1.4; }
    if (own.loud) { n.gain *= own.loud; if (own.early && !e.breath) { n.at -= own.early * rate; n.lead = own.early; } }
    // Does the last note of this part bind to this one? The slurs of the score say so. A score without them says nothing, and then the notes that touch each other bind a little. A singer has one throat: his notes always bind, also in a chord.
    const f = g.family, sings = f.sings, alone = e.voice !== undefined && p.chords.get(moment(e)) === 1, last = sings ? p.done.get(p.from?.get(e)) : alone && p.last?.alone ? p.last : null, luck = dice(seedOf(p.k++, Number(e.voice) || 0))();
    if (held && f.binds && last && follows(last.n, n) && (glide || Math.abs(last.note - e.note) > .01) && Math.abs(e.at - last.over) <= (sings ? TOUCH : .04) && dur > .06 && (glide || sings || last.slur || !(slurs || s.amp))) {
      const slur = last.slur || sings || !!glide, most = low(dur, last.dur), x = low(e.cross ?? joint(slur, most), .4 * most) * rate, by = pitch - last.pitch, half = low(reach(sings, by, luck), .45 * most); n.enter = slur ? 2 : 1; n.rise = x; n.at -= x / 2; n.lead = x / 2 / rate; ends(last.n, e, n.at, x, true); if (glide || (slur && Math.abs(by) < (sings ? 13 : 8))) glides(last, n, e, 100 * by, glide ?? [-half, half]);
    } for (const o of p.left?.get(e) ?? []) { const old = p.done.get(o)?.n; if (old && follows(old, n)) ends(old, e, old.end, low(old.fall, AGAIN * rate)); } /* a throat does not hold a note under the next one, also when it is the same one once more */ if (!own.extra) p.last = { n, note: e.note, pitch, at: e.at, dur: dur ?? 0, over: e.at + (dur ?? 0), slur: !!e.slur, alone }; if (sings) p.done.set(e, p.last); notes.push(n);
  }
  const long = notes.reduce((t, n) => Math.max(t, n.at / rate + n.dur), 1) - notes.reduce((t, n) => Math.min(t, n.at / rate), 0), load = most => notes.reduce((t, n) => t + low(most, copies(n.players)) * (low(n.dur, 5) + .3), 0) / long; let most = 4; while (most > 1 && load(most) > voices) most--; for (const n of notes) { n.players = low(most, copies(n.players)); const { at } = n; n.at = n.past || n.lies ? Math.round(at) : Math.max(0, Math.round(at)); n.lead += (at - n.at) / rate; } return { rest, notes, used, others };
}
/** What a player does by himself, and what the marks of the score ask for, in one line each. */
const joined = (own, more) => ({ ...own, ...more, path: sum(own.path, more.path), breath: sum(own.breath, more.breath) });
/** Does note n come right after the old one on the tape? The first one after a jump has its own beginning. */
const follows = (old, n) => n.past || (!old.past && n.lies === old.lies);
/** Note n ends where the next one, e, begins. When nobody hears that one, because the visitor left it out, this counts only for the loudness. */
const ends = (n, e, end, fall, bound = n.bound) => (e.past && !n.past ? (n.whole = { end, fall }) : Object.assign(n, { end, fall, bound }));
/** Both notes follow one line from the old pitch to the new one, `by` cents away, and they cross in its middle. So nobody hears two pitches, and no second attack. */
function glides({ n: old, at }, n, e, by, [from, to]) {
  const t = e.at - at, line = old.path ?? [[0, 0]], z = line.at(-1)[1], first = n.path?.[0][1] ?? 0; n.path = [[from, z - by], [to, first], ...(n.path ?? []).filter(p => p[0] > to)];
  if (!e.past) { old.path = [...line.filter(p => p[0] < t + from), [t + from, z], [t + to, by + first]]; old.heir = n.w; }
}
/** How many players the ear needs for a section of n. */
const copies = n => (n < 2 ? 1 : n < 4 ? 2 : n < 12 ? 3 : 4);

/**
 * Mixes the list for a player whose recordings are here. room: a name in room.js, or null. loud: a gain for the piece, less than 1 where it plays behind the visitor. silent: notes that nobody hears now, such as those of the other players when one plays alone: they only count for the loudness.
 * echo(samples, second, rate): gets each piece of the tape as soon as it is mixed, both sides as one, and the second of the tape at which it begins. A page that listens to the visitor takes the sound of the band out of its microphone with it, see hearing.js.
 * Returns the tape { rest, gain, lost, start(t0), stop(), can, soon(wait), change(heard, { x, cut, goes, silent }) } when its first seconds are ready. gain: what the player must do with the notes of rest, so that they fit to the tape. lost: after a fault the second from which the tape is silent, else null. t0: when the music begins on the clock of the sound card.
 * The visitor changes his choice while it plays: `can` says whether the tape can change, soon() from which second on, when the page needs `wait` seconds to say what comes, and change() says it. heard and silent: all notes, those before second x with `out`. cut: as in a note, for what sounds at x, or null when it goes on. goes: the music goes on over x, and nobody may move. It returns the notes that the player must play live: each has the `place` of its new seat when the mixer has answered. When it is too late for x, it returns null.
 */
export async function ahead(player, heard, { room = null, silent = [], loud = 1, echo = null } = {}) {
  now?.stop(); now = null; clearTimeout(idle); /* the room of the last piece */ const list = [...heard, ...silent.map(n => ({ ...n, mute: true }))], c = player.ctx, rate = c.sampleRate, mine = ++turn, [to, about] = await known(player, list), music = await gently(sorting(list, about, rate)), { rest, notes, used, others } = music, answers = (rest, heard) => (rest.length ? null /* the way with an element would let them hear what is live here */ : stringsOf(onTape(heard), about, rate)), strings = answers(rest, heard), reel = await player.reel?.(music, about); /* an <audio> element instead of Web Audio, see by-file.js */
  leave(to); const sit = (rest, seats) => { for (const e of rest) e.place = { ...(e.place ?? ALONE), ...seated(e.place ?? ALONE, seats) }; } /* what the tape does not have sits in the same balance */;
  if (!notes.length || mine !== turn) { const all = others.filter(o => !o.mute).map(o => ({ p: USUAL, ...o })), gain = loud * gainFor(all); reel?.halt(); sit(rest, balance(all.filter(o => !o.off))); return { rest, gain, lost: null, start() {}, stop() {} }; }
  const far = reel ? 90 /* 17 MB, and they wait in the page */ : FAR, size = Math.round(PIECE * rate), each = reel ? 3 : 1, ready = [], playing = new Set(), out = reel ? null : new Gate(c); let t0 = null, asked = 0, came = 0, gone = 0, since = 0 /* when the first piece came */, over = false, ended = false, lot = 0, tries = 0, back = 0, sung = heard, later = rest /* what comes to its seat with the next answer */, pace = Infinity, wait = 0, go, no; const first = new Promise((yes, not) => { go = yes; no = not; });
  /** Ends the sound at t. One time for all of it: between two looks at the clock a busy page can lose more than the fade is long. */
  const fade = t => { for (const s of playing) s.onended = null; out.close(t, .15, ...playing); playing.clear(); }, watch = () => { clearTimeout(wait); if (!over && asked > came) wait = setTimeout(() => to.fail?.(new Error('The mixer gives no answer.')), reel ? 4 * LATE : LATE); };
  const ask = () => { while (!over && asked - came < 2 && (asked - gone < far || reel?.whole)) { to.send({ next: size, keep: gone }); asked++; } watch(); leave(to); };
  /** Is there enough to begin? An element must not run dry in the middle. A slow phone mixes an orchestra slower than it plays: then the music begins later, so that the rest comes in time. */
  const long = notes.reduce((t, n) => Math.max(t, n.at / rate + n.dur), 0), enough = () => { if (!reel || came < FIRST || t0 !== null /* then it only mixes what is missing, and that says nothing about its pace */) return came >= FIRST; pace = .8 * (came - 1) * PIECE / (performance.now() - since) * 1000; return !reel.whole && came >= Math.min(far - 2, long * (1 - pace) / PIECE); };
  const drop = (s, at = 0) => { s.onended = null; playing.delete(s); s.stop(at); }, play = (data, k) => {
    const when = t0 + k * size / rate, late = c.currentTime - when, old = [...playing].find(s => s.k === k) /* after a change: up to there both are the same */; if (old && late >= PIECE) return ask(); if (old) drop(old, Math.max(when, c.currentTime)); if (late >= PIECE || globalThis.document?.hidden) return void (gone++, ask()); /* a page that nobody sees is silent */ const b = c.createBuffer(2, size, rate), s = c.createBufferSource();
    data.forEach((d, i) => b.copyToChannel(d, i)); s.buffer = b; /* in this order: Firefox takes the samples here, and what comes later stays silent */ s.connect(out.in); s.onended = () => { gone++; playing.delete(s); s.disconnect(); ask(); }; s.k = k; playing.add(s); if (late > 0) s.start(0, late); else s.start(when);
  };
  const tape = (now = { rest, gain: 1, lost: null, reel, start(at) { t0 = Math.ceil(at * rate) / rate; if (reel) return reel.start(at); out.out.connect(player.way); for (const [d, k] of ready.splice(0)) play(d, k); ask(); }, stop() { over = ended = true; clearTimeout(wait); go(); if (reel) return reel.close(.15); fade(c.currentTime + .01); setTimeout(() => out.out.disconnect(), 1000); },
    get can() { return !ended && tape.lost === null && t0 !== null && pace > 1.25 /* a slow phone needs a rest before it goes on */ && (!reel || reel.can); },
    soon: (wait = 0) => Math.ceil((Math.max(0, reel ? reel.ahead : c.currentTime - t0) + SAFE + wait) / PIECE / each) * each * PIECE + REACH,
    async change(heard, { x, cut, goes, silent = [] }) {
      const own = ++tries, list = [...heard, ...silent.map(n => ({ ...n, mute: true }))], [to, about] = await known(player, list), music = await gently(sorting(list, about, rate)); await player.written?.(music, about); const all = [...sung.filter(n => !n.out && (n.w ?? 0) < x).map(n => (n.dur != null && cut && n.at + (n.lies ?? 0) + n.dur > cut.at ? { ...n, dur: Math.max(.03, cut.at - n.at - (n.lies ?? 0)) } : n)), ...heard];
      const done = await begin(to, music.used, rate, { turn: mine, lot: own, x: x * rate, cut: cut && { at: cut.at * rate, fall: cut.fall * rate }, goes, loud, notes: music.notes, others: music.others, strings: answers(music.rest, all) }, () => ended || own !== tries || tape.lost !== null, () => { if (x < tape.soon() || !tape.can) return null; back = Math.floor((x - REACH) / PIECE / each) * each; lot = own; if (back < asked) { asked = back; came = Math.min(came, back); } over = false; return { back }; });
      if (!done) return null; sung = all; later = music.rest; ask(); return later;
    } });
  to.take = m => { if (m.turn !== mine || over || (m.lot !== lot && m.k >= back)) return; const { k } = m; came++; since ||= performance.now(); over = m.over; tape.gain = m.gain; if (later && m.lot === lot /* an answer from before the change has the old seats */) { sit(later, m.seats); later = null; } echo?.(m.out[0].map((v, i) => (v + m.out[1][i]) / 2), k * size / rate, rate); /* a copy: the tape itself goes away now */ if (reel) { reel.put(m.out, k * size); if (over) reel.finish(); } else if (t0 === null) ready.push([m.out, k]); else { play(m.out, k); if (over) for (const s of playing) if (s.k > k) drop(s); /* after a change the new tape can be over sooner than the old one */ } if (over || enough()) go(); ask(); };
  to.fail = e => { line = to.take = to.fail = null; to.end(); console.warn(e.message); if (over) return; over = true; clearTimeout(wait); tape.lost = came * PIECE; no(e); if (reel) reel.close(.2, Math.max(0, reel.end / rate - .2)); else if (t0 !== null) fade(Math.max(c.currentTime + .01, t0 + tape.lost - .2)); };
  if (reel) reel.heard = t => { gone = Math.floor(t * rate / size); ask(); };
  await Promise.all([first, begin(to, used, rate, { turn: mine, each, room, loud, notes, others, strings }, () => over).then(() => { if (!over) ask(); })]); return tape;
}

/**
 * The same for a piece that someone conducts: when its notes come is known only a moment before, see led.js. list: as for ahead(), with the times that they have in the score; group: whose loudness they follow, below `groups`; times: how many play it in unison.
 * most: the highest gain that a group can get in an order. made(part) hears how much is ready. late(seconds, when) hears that the piece of that moment came too late. When less than nothing is late, all is well. gone() hears that the phone has ended the sound, and fail(error) that the mixer broke.
 * Returns { rate, clock, lead, begin(lead), next(order, when), quiet, end(), stop() } when each note is ready. clock, lead and begin(): see flow() in live.js. next(): order is what Flow.next() needs, and when is the moment of its first sample. quiet: nothing sounds any more. end(): no order comes after this, and what is there still sounds.
 */
export async function flowing(player, list, groups, { room = null, most = 1, made = () => {}, late = () => {}, gone = () => {}, fail = () => {} } = {}) {
  now?.stop(); now = null; clearTimeout(idle); const { sampleRate: rate } = player.ctx, mine = ++turn, [to, about] = await known(player, list), { notes, used, others } = await gently(sorting(list.map((e, i) => ({ ...e, i })), about, rate, LIVE)); leave(to); if (mine !== turn) throw new Error('Another piece has begun.'); if (!notes.length) throw new Error('None of these notes can be mixed.');
  for (const n of notes) { const { group, times = 1 } = list[n.i]; n.group = group; n.gain *= Math.sqrt(times); } const out = way(player).flow({ late: s => late(s, at), gone }), waits = []; let over = false, at = 0, go, no; const ready = new Promise((yes, not) => { go = yes; no = not; });
  const flow = (now = { rate, clock: out.clock, lead: out.lead, quiet: true, begin: out.begin, next(order, when) { if (over) return; waits.push(when); flow.quiet = false; to.send(order); leave(to); }, end() { over = true; out.end(); }, stop() { over = true; go(); out.stop(); } });
  to.take = m => { if (m.turn !== mine || (over && !out.rest)) return; if (m.out) { flow.quiet = m.over && !waits[1]; return out.add(m.out, (at = waits.shift())); } made(m.made); if (m.made === 1) go(); };
  to.fail = e => { line = to.take = to.fail = null; to.end(); if (over) return; over = true; no(e); out.stop(); fail(e); };
  await Promise.all([ready, out.ready, begin(to, used, rate, { turn: mine, room, notes, others, flow: { groups, most, seam: out.seam } }, () => over)]); return flow;
}
