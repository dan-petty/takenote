// Plays a piece from a tape that a worker mixes some seconds ahead. Forty voices that each change their pitch are too much for a phone, above all in Firefox: the sound crackles. The tape is one voice at its own pitch.
import { hz } from '../core/music.js';
import { makes } from './acoustic.js';
import { SEAM } from './flow.js';
import { heard } from './player.js';

const PIECE = .5, FAR = 12, FIRST = 3, LATE = 9000; // seconds in one piece of the tape, how many of them are ready ahead, how many before the music begins, and the milliseconds after which the notes are played one by one
let line = null, turn = 0;
/** The way to the mixer: { send(message, what goes over with it), take(answer), fail(error), has: the recordings that it knows }. A browser that has no worker with modules mixes in the page. */
const open = () => (line ??= new Promise(done => {
  const to = { has: new Set(), take: null, fail: null }, here = () => import('./mixer.js').then(({ mixer }) => { const mix = mixer(m => to.take?.(m)); to.send = m => setTimeout(() => { try { mix(m); } catch (e) { to.fail?.(e); } }); done(to); });
  let w; try { w = new Worker(new URL('./mixer.js', import.meta.url), { type: 'module' }); } catch { return void here(); }
  const no = () => { clearTimeout(late); w.terminate(); here(); }, late = setTimeout(no, 4000); w.onerror = no;
  w.onmessage = ({ data }) => { if (data !== 'here') return void to.take?.(data); clearTimeout(late); w.onerror = e => to.fail?.(new Error(e.message)); to.send = (m, over) => w.postMessage(m, over); done(to); };
}));

/**
 * What the mixer gets. list: [{ id, note, force, at, dur }], at and dur in seconds from the start of the music; dur is null for a stroke. about: what data/sounds.json says about each id, with its recordings.
 * Returns { rest, notes, used }. rest: what the player must play live, such as the notes of a synthesizer, which is made of parts of the browser, or a drone, which goes on from note to note. used: the recordings by the name of their file.
 */
export function sorted(list, about, rate) {
  const rest = [], notes = new Map(), used = new Map();
  for (const e of list) {
    const s = about.get(e.id); if (!s) continue; const h = s.files?.list && heard(s, e.note, e.force), rings = !!(h && s.rings); if (h ? e.dur == null && h.near.loop && !rings : !Object.hasOwn(makes, s.recipe) || s.with?.hum || e.dur == null) { rest.push(e); continue; }
    const key = [e.id, e.note, e.force, e.at, e.dur].join(), twin = notes.get(key); if (twin) { twin.times++; continue; } // four horns in unison are one note, four times as strong
    const n = { at: Math.round(e.at * rate), end: e.dur == null ? Infinity : (e.at + Math.max(.03, e.dur)) * rate, times: 1 }; notes.set(key, n);
    if (h) { const file = s.files[h.near.note]; used.set(file, h.near); Object.assign(n, { key: file, step: h.step, gain: h.loud, fade: rings ? null : h.fade, tone: h.hz, rise: .001 }); } else Object.assign(n, { make: s.recipe, more: { ...s.with, note: e.note, hz: hz(e.note), force: e.force } });
  }
  return { rest, notes: [...notes.values()], used };
}

/** The recordings that the mixer does not have yet. */
const bring = (to, used, rate) => { const samples = [...used].filter(([key]) => !to.has.has(key)).map(([key, { buffer, loop }]) => ({ key, data: buffer.getChannelData(0).slice(), loop: loop && loop.map(t => t * rate) })); to.has = new Set(used.keys()); return samples; };

/** Mixes the list for a player whose recordings are here. Returns { rest, start(t0), stop() } when the first seconds are ready. t0: when the music begins on the clock of the sound card. */
export async function ahead(player, list) {
  const c = player.ctx, rate = c.sampleRate, mine = ++turn, ids = [...new Set(list.map(e => e.id))], [to, ...all] = await Promise.all([open(), ...ids.map(id => player.about(id))]), { rest, notes, used } = sorted(list, new Map(ids.map((id, i) => [id, all[i]])), rate);
  const size = Math.round(PIECE * rate), way = player.way, ready = [], playing = new Set(); let t0 = null, asked = 0, came = 0, gone = 0, over = !notes.length, go, no; const first = new Promise((yes, not) => { go = yes; no = not; });
  if (over || mine !== turn) return { rest, start() {}, stop() {} };
  const ask = () => { while (!over && asked - came < 2 && asked - gone < FAR) { asked++; to.send({ next: size }); } };
  const play = (data, k) => {
    const b = c.createBuffer(1, size, rate), s = c.createBufferSource(), when = t0 + k * size / rate, late = c.currentTime - when, done = () => { gone++; playing.delete(s); s.disconnect(); ask(); }; if (late >= PIECE || globalThis.document?.hidden) return void (gone++, ask()); /* a page that nobody sees is silent */
    b.copyToChannel(data, 0); s.buffer = b; /* in this order: Firefox takes the samples here, and what comes later stays silent */ s.connect(way); s.onended = done; playing.add(s); if (late > 0) s.start(0, late); else s.start(when);
  };
  to.take = m => { if (m.turn !== mine || over) return; const k = came++; over = m.over; if (t0 === null) ready.push([m.out, k]); else play(m.out, k); if (over || came >= FIRST) go(); ask(); };
  to.fail = e => { over = true; no(e); console.warn(e.message); }; const wait = setTimeout(() => { over = true; no(new Error('The mixer is too slow.')); }, LATE);
  const samples = bring(to, used, rate);
  to.send({ turn: mine, rate, notes, samples, keys: [...used.keys()] }, samples.map(s => s.data.buffer)); ask(); try { await first; } finally { clearTimeout(wait); }
  return { rest, start(at) { t0 = Math.ceil(at * rate) / rate; for (const [d, k] of ready.splice(0)) play(d, k); ask(); }, stop() { over = true; go(); for (const s of playing) { s.onended = null; s.stop(c.currentTime + .2); } playing.clear(); } };
}

/**
 * The same for a piece that someone conducts: when its notes come is known only a moment before, see led.js. list: as for ahead(), with the times that they have in the score; group: whose loudness they follow, below `groups`; times: how many play it in unison.
 * most: the highest gain that a group can get in an order. made(part) hears how much is ready. Returns { rate, next(order, when), quiet, stop() } when each note is ready. next(): order is what Flow.next() needs, and when is the moment of its first sample on the clock of the sound card. late(seconds) hears that a piece came too late. quiet: nothing sounds any more.
 */
export async function flowing(player, list, groups, { most = 1, made = () => {}, late = () => {}, fail = () => {} } = {}) {
  const c = player.ctx, rate = c.sampleRate, mine = ++turn, ids = [...new Set(list.map(e => e.id))], [to, ...all] = await Promise.all([open(), ...ids.map(id => player.about(id))]), about = new Map(ids.map((id, i) => [id, all[i]])), used = new Map(), notes = [];
  list.forEach((e, i) => { const s = sorted(Array(e.times || 1).fill(e), about, rate); for (const [k, v] of s.used) used.set(k, v); for (const n of s.notes) notes.push({ ...n, i, group: e.group }); });
  const way = player.way, whens = [], playing = new Set(); let over = mine !== turn, go, no; const flow = { rate, quiet: true, next(order, when) { if (over || mine !== turn) return; whens.push([when, order.next / rate]); flow.quiet = false; to.send(order); }, stop() { over = true; for (const s of playing) { s.onended = null; s.stop(c.currentTime + .2); } playing.clear(); } }, ready = new Promise((yes, not) => { go = yes; no = not; });
  const play = (data, [when, long]) => {
    const b = c.createBuffer(1, data.length, rate), s = c.createBufferSource(), wait = c.currentTime - (when -= SEAM / rate), from = wait > 0 ? wait + .003 : 0; if (from > 0) late(wait); if (from >= long || globalThis.document?.hidden) return; b.copyToChannel(data, 0); s.buffer = b; playing.add(s);
    if (!from) { s.connect(way); s.onended = () => { playing.delete(s); s.disconnect(); }; return s.start(when); } // too late: what is left of it comes in softly
    const g = c.createGain(), t = c.currentTime + .003; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .005); s.connect(g).connect(way); s.onended = () => { playing.delete(s); g.disconnect(); }; s.start(t, from);
  };
  to.take = m => { if (m.turn !== mine || over) return; if (m.out) { flow.quiet = m.quiet && !(whens.length > 1); return play(m.out, whens.shift()); } made(m.made); if (m.made === 1) go(); }; to.fail = e => { over = true; no(e); fail(e); };
  if (over) return flow; if (!notes.length) throw new Error('None of these notes can be mixed.'); const samples = bring(to, used, rate); to.send({ turn: mine, rate, notes: notes.sort((a, b) => a.at - b.at), samples, keys: [...used.keys()], flow: groups, top: player.top / most }, samples.map(s => s.data.buffer)); await ready; return flow;
}
