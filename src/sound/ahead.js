// Plays a piece from a tape that a worker mixes some seconds ahead. Forty voices that each change their pitch are too much for a phone, above all in Firefox: the sound crackles. The tape is one voice at its own pitch.
import { hz } from '../core/music.js';
import { makes } from './acoustic.js';
import { stringsOf } from './answer.js';
import { Gate } from './gate.js';
import { tuning } from './intone.js';
import { gainFor, USUAL } from './level.js';
import { heard } from './player.js';
import { familyOf, joint, shape } from './shape.js';
import { padded } from './sinc.js';
import { atOnce, gently, pause } from './steps.js';

const PIECE = .5, FAR = 12, FIRST = 3, LATE = 9000, REST = 60000; // seconds in one piece of the tape, how many of them are ready ahead, how many before the music begins, and the milliseconds without an answer after which the notes are played one by one, and after which a mixer without work goes, with its 100 MB
const MANY = 800; // notes in one message: to pack the 4400 of Bayreuth takes a phone more than 50 ms
const HELD = /^(bowed|reed|lips|jet|sung|overtones)$/ /* recipes with a tone that lasts */, MOST = 90 /* voices at the same time, about, before the sections get fewer players */, ALONE = { pan: 0, far: .2, players: 1, spread: 0 };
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

/**
 * What the mixer gets. list: [{ id, note, force, at, dur, voice, slur, swell, place, mute }], at and dur in seconds from the start of the music; dur is null for a stroke. All after dur can be left out. voice: whose note it is, for the notes that bind. slur: it binds to the next one. swell: dB. place: { pan, far, players, spread }, see places.js. mute: it only counts for the loudness.
 * about: what data/sounds.json says about each id, with its recordings. Returns { rest, notes, used, others }. rest: what the player must play live, such as the notes of a synthesizer, which is made of parts of the browser, or a drone, which goes on from note to note. used: the recordings by the name of their file. others: what sounds beside the tape or not at all, as the mixer needs it for the loudness.
 */
export const sorted = (list, about, rate) => atOnce(sorting(list, about, rate));
/** The same in small steps, for gently(). */
export function* sorting(list, about, rate) {
  const rest = [], notes = [], used = new Map(), others = [], groups = new Map(), parts = new Map(), moment = e => Math.round(e.at * 2000), low = Math.min, tuned = yield* tuning(list.filter(e => !about.get(e.id)?.unpitched)) /* the players hear each other, also those that are silent now */; let slurs = false;
  // A part is a voice of the score on one instrument, with what it has to remember from note to note. All parts of an instrument are its group.
  const part = e => { const k = `${e.voice} ${e.id}`; let p = parts.get(k); if (!p) { const g = groups.get(e.id) ?? { all: [], next: new Map(), family: familyOf(e.id), drum: /timpani|drum/.test(e.id) }; groups.set(e.id, g); parts.set(k, (p = { g, who: parts.size, first: g.all.length, players: 1, chords: new Map(), old: new Map(), last: null, slurs: false })); g.all.push(p); } return p; };
  for (const e of list) { yield; const p = part(e), t = moment(e); p.chords.set(t, (p.chords.get(t) || 0) + 1); p.players = Math.max(p.players, e.place?.players ?? 1); if (e.slur) slurs = p.slurs = true; }
  for (const e of [...list].sort((a, b) => a.at - b.at)) {
    yield; const s = about.get(e.id); if (!s) continue; const h = s.files?.list && heard(s, e.note, e.force), rings = !!(h && s.rings), live = h ? e.dur == null && h.near.loop && !rings : !Object.hasOwn(makes, s.recipe) || s.with?.hum || e.dur == null;
    if (live || e.mute) { others.push({ at: e.at, long: rings || e.dur == null ? .4 : e.dur, power: (s.gain ?? 1) ** 2 * (h || Object.hasOwn(makes, s.recipe) ? e.force ** 2.8 : 1) /* measured: a synthesizer is as loud with a soft key */, mute: !!e.mute }); if (!e.mute) rest.push(e); continue; }
    const p = part(e), { g, last } = p, place = e.place ?? ALONE, held = h ? !!h.near.loop && !rings : HELD.test(s.recipe) && !s.with?.free, several = g.all.length > 1 || p.players > 1, dur = e.dur == null ? null : Math.max(.03, e.dur), release = s.release ?? s.with?.release, sh = held ? shape(e.id, e.force, dur, release) : null, was = p.old.get(e.note), turn = was ? was.turn + 1 : 0; // the same note once more: the mixer varies it
    const n = { id: e.id, note: e.note, force: e.force, at: e.at * rate, end: dur == null || rings ? Infinity : (e.at + dur) * rate, dur: dur ?? 0, held, pan: place.pan, far: place.far, spread: place.spread, players: held ? place.players : 1, rise: held ? sh.rise * rate : 0, fall: (held && !s.soft ? sh.fall : 1.3 * (release ?? .18)) * rate, enter: 0, bound: false, slide: null, swell: held ? 10 ** ((e.swell ?? 0) / 20) - 1 : 0, first: p.first, who: p.who, turn, sounds: null, gain: 0, tone: 0, make: null, more: null };
    if (rings && was) { was.end = n.at; was.fall = (s.unpitched || g.drum ? .3 : .08) * rate; } p.old.set(e.note, n); // a string or a skin that is struck again leaves its old sound
    // Two sounds for each note: the nearest recording and the next one. They are 6 cents apart in a section, 1.8 for single players on the same instrument, because their chord must stay in tune, and 2 for one player alone. The players of a section and the notes that come again take turns.
    const grain = dur < 1 ? 4 : 1 /* cents: a short note does not show the difference, and so it finds a sound that is converted already */, bend = Math.round((tuned.get(e) ?? 0) / grain) * grain, steps = (p.players > 1 ? [2.5, -3.5] : several ? [.75, -1.05] : [0, -2]).map(c => 2 ** ((c + bend) / 1200));
    if (h) {
      const two = held && (several || turn > 0), sound = (f, k) => { const key = s.files[f.note]; used.set(key, f); return { key, step: (s.unpitched ? 1 : 2 ** ((e.note - f.note - f.cents / 100) / 12)) * steps[k] }; }; n.gain = h.loud; n.tone = h.hz; n.sounds = [sound(h.near, 0)];
      if (two) { let next = g.next.get(e.note); if (!next) { next = h.near; let far = 4.001; for (const f of s.files.list) { const d = Math.abs(f.note - e.note); if (f !== h.near && d < far) { far = d; next = f; } } g.next.set(e.note, next); } n.sounds.push(sound(next, 1)); }
    } else { const force = e.tone ?? e.force; n.make = s.recipe; n.more = { ...s.with, note: e.note, hz: hz(e.note), force }; n.sounds = steps.slice(0, held && (several || turn) ? 2 : 1).map(step => ({ step })); n.gain = (e.force / force) ** 1.4; }
    // Does the last note of this part bind to this one? The slurs of the score say so. A score without them says nothing, and then the notes that touch each other bind a little; singers always do.
    const f = g.family, alone = e.voice !== undefined && p.chords.get(moment(e)) === 1; if (held && f.binds && alone && last?.alone && Math.abs(last.note - e.note) > .01 && Math.abs(e.at - last.over) <= .04 && dur > .06 && (last.slur || !slurs || (f.sings && !p.slurs))) {
      const { slur } = last, x = low(joint(slur, low(dur, last.dur)), .4 * dur, .4 * last.dur) * rate, by = e.note - last.note; n.enter = slur ? 2 : 1; n.rise = x; n.at -= x / 2; last.n.end = n.at; last.n.fall = x; last.n.bound = true; if (slur && f.slides && Math.abs(by) < 8 && dur > .14) n.slide = { by: -Math.sign(by) * (2 ** (low(38, 16 * Math.abs(by)) / 1200) - 1), n: .055 * rate };
    } p.last = { n, note: e.note, dur: dur ?? 0, over: e.at + (dur ?? 0), slur: !!e.slur, alone }; notes.push(n);
  }
  const long = notes.reduce((t, n) => Math.max(t, n.at / rate + n.dur), 1), load = most => notes.reduce((t, n) => t + low(most, copies(n.players)) * (low(n.dur, 5) + .3), 0) / long; let most = 4; while (most > 1 && load(most) > MOST) most--; for (const n of notes) { n.players = low(most, copies(n.players)); n.at = Math.max(0, Math.round(n.at)); } return { rest, notes, used, others };
}
/** How many players the ear needs for a section of n. */
const copies = n => (n < 2 ? 1 : n < 4 ? 2 : n < 12 ? 3 : 4);

/** The recordings that the mixer does not know yet, up to 90 MB for a piece: a copy of each one, because the page plays from its own. */
function* recordings(used, has, rate) { const l = []; for (const [key, { buffer, loop }] of used) if (!has.has(key)) { yield; l.push({ key, data: padded(buffer.getChannelData(0)), loop: loop && loop.map(t => t * rate) }); } return l; }

/**
 * Mixes the list for a player whose recordings are here. room: a name in room.js, or null. silent: notes that nobody hears now, such as those of the other players when one plays alone: they only count for the loudness.
 * Returns the tape { rest, gain, lost, start(t0), stop() } when its first seconds are ready. gain: what the player must do with the notes of rest, so that they fit to the tape. lost: after a fault the second from which the tape is silent, else null. t0: when the music begins on the clock of the sound card.
 */
export async function ahead(player, heard, { room = null, silent = [] } = {}) {
  now?.stop(); now = null; clearTimeout(idle); /* the room of the last piece */ const list = [...heard, ...silent.map(n => ({ ...n, mute: true }))], c = player.ctx, rate = c.sampleRate, mine = ++turn, ids = [...new Set(list.map(e => e.id))], [to, ...all] = await Promise.all([open(), ...ids.map(id => player.about(id)), pause()]), about = new Map(ids.map((id, i) => [id, all[i]])), music = await gently(sorting(list, about, rate)), { rest, notes, used, others } = music, strings = rest.length ? null /* the way with an element would let them hear what is live here */ : stringsOf(heard, about, rate), reel = await player.reel?.(music, about); /* an <audio> element instead of Web Audio, see by-file.js */
  leave(to); if (!notes.length || mine !== turn) return reel?.halt(), { rest, gain: gainFor(others.filter(o => !o.mute).map(o => ({ ...o, p: USUAL }))), lost: null, start() {}, stop() {} };
  const far = reel ? 90 /* 13 MB; Firefox takes 20, and Chromium the last of it a little later */ : FAR, size = Math.round(PIECE * rate), ready = [], playing = new Set(), out = reel ? null : new Gate(c); let t0 = null, asked = 0, came = 0, gone = 0, since = 0 /* when the first piece came */, over = false, wait = 0, go, no; const first = new Promise((yes, not) => { go = yes; no = not; });
  /** Ends the sound at t. One time for all of it: between two looks at the clock a busy page can lose more than the fade is long. */
  const fade = t => { for (const s of playing) s.onended = null; out.close(t, .15, ...playing); playing.clear(); }, watch = () => { clearTimeout(wait); if (!over && asked > came) wait = setTimeout(() => to.fail?.(new Error('The mixer gives no answer.')), reel ? 4 * LATE : LATE); };
  const ask = () => { while (!over && asked - came < 2 && (asked - gone < far || reel?.whole)) { to.send({ next: size, ...(reel && { at: reel.end + (asked - came) * size, frame: reel.frame }) }); asked++; } watch(); leave(to); };
  /** Is there enough to begin? An element must not run dry in the middle. A slow phone mixes an orchestra slower than it plays: then the music begins later, so that the rest comes in time. */
  const long = notes.reduce((t, n) => Math.max(t, n.at / rate + n.dur), 0), enough = () => { if (!reel || came < FIRST) return came >= FIRST; const pace = .8 * (came - 1) * PIECE / (performance.now() - since) * 1000; return !reel.whole && came >= Math.min(far - 2, long * (1 - pace) / PIECE); };
  const play = (data, k) => {
    const when = t0 + k * size / rate, late = c.currentTime - when; if (late >= PIECE || globalThis.document?.hidden) return void (gone++, ask()); /* a page that nobody sees is silent */ const b = c.createBuffer(2, size, rate), s = c.createBufferSource();
    data.forEach((d, i) => b.copyToChannel(d, i)); s.buffer = b; /* in this order: Firefox takes the samples here, and what comes later stays silent */ s.connect(out.in); s.onended = () => { gone++; playing.delete(s); s.disconnect(); ask(); }; playing.add(s); if (late > 0) s.start(0, late); else s.start(when);
  };
  const tape = (now = { rest, gain: 1, lost: null, reel, start(at) { t0 = Math.ceil(at * rate) / rate; if (reel) return reel.start(at); out.out.connect(player.way); for (const [d, k] of ready.splice(0)) play(d, k); ask(); }, stop() { over = true; clearTimeout(wait); go(); if (reel) return reel.halt(); fade(c.currentTime + .01); setTimeout(() => out.out.disconnect(), 1000); } });
  to.take = m => { if (m.turn !== mine || over) return; const k = came++; since ||= performance.now(); over = m.over; tape.gain = m.gain; if (reel) { reel.add(m.out, size); if (over) reel.finish(); } else if (t0 === null) ready.push([m.out, k]); else play(m.out, k); if (over || enough()) go(); ask(); };
  to.fail = e => { line = to.take = to.fail = null; to.end(); console.warn(e.message); if (over) return; over = true; clearTimeout(wait); tape.lost = came * PIECE; no(e); if (reel) { if (t0 === null) reel.halt(); else reel.finish(); } else if (t0 !== null) fade(Math.max(c.currentTime + .01, t0 + tape.lost - .2)); };
  if (reel) reel.heard = t => { gone = Math.floor(t * rate / size); ask(); };
  while (notes.length > MANY && !over) { await pause(); to.send({ turn: mine, some: notes.splice(0, MANY) }); }
  const samples = await gently(recordings(used, to.has, rate)); await pause(); if (over) return first.then(() => tape); to.has = new Set(used.keys());
  to.send({ turn: mine, rate, room, notes, others, samples, strings, keys: [...used.keys()] }, samples.map(s => s.data.buffer)); ask(); await first; return tape;
}
