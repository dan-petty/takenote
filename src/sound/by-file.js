// The player for a browser whose Web Audio crackles, see way.js. It does what Player does, but it opens no AudioContext: each sound goes to an <audio> element.
// A piece of music is one element. The notes that begin in the same moment are mixed into one, so a chord begins together. An OfflineAudioContext may be used, because it opens no sound card.
import { hz } from '../core/music.js';
import { makes } from './acoustic.js';
import { sorted } from './ahead.js';
import { after, bound, offline, RATE } from './nodes.js';
import { Partials } from './partials.js';
import { fits, heard, LATE, Player } from './player.js';
import { ofWorld } from './recipes.js';
import { Reel } from './reel.js';
import { padded } from './sinc.js';
import { lin } from './tone.js';

const TENTH = RATE / 10, READY = [1.5, .5] /* seconds of a note that waits for its key. The second is for a note that dies away slowly after the key */, FIRST = .3 /* of a note that nobody waited for: it should sound at once */, AHEAD = [1.2, .2] /* that are ready later, the second beside those in the element */;
const MOST = 12 /* elements that sound at the same time */, KEPT = 26 /* notes that wait for a key: two octaves and one, from the middle of the keyboard */, MANY = 32 /* beginnings of notes that stay, .4 to 1.6 MB each: a note that comes again needs no mixer */, SILENCE = .2 * RATE /* before a piece: the clock of the element needs some steps until it is exact */, AFTER = .4 /* seconds of silence behind a piece, see finish() in reel.js */;
const PART = RATE / 50 /* samples that are made at once for an element that is filled while it plays */, MIX = .08 /* seconds that the mixer has for a part of a conducted piece */, EASE = .001 /* and so much less after each part that came in time */, PIECE = .7 /* more seconds in the element of a piece than in that of a note: nobody plays with it, and a slow phone that draws can stand still for half a second. A hole there is worse than an end that comes later */, OUT = .15 /* of the fade of a piece that is stopped, and of a sound of the tale */;
const SLOW = .55; // with the shape of the tape a slow end is then as long as in player.js
const PLAIN = .8, SOFT = .5; // the two forces that color a note of the hands. How loud it is follows the force exactly.
const color = force => (force < .6 ? SOFT : PLAIN), loud = force => force ** 1.4, sleep = ms => new Promise(r => setTimeout(r, ms)), keyOf = ({ id, note, bend = 0, dur }) => `${id} ${note} ${bend} ${dur ?? ''}`;

/** Is a calculated note of a key ready at once? One of the world needs a worker, see early.js. */
const quick = s => Object.hasOwn(makes, s.recipe) && !ofWorld(s.recipe);

/** The way to takes.js: a worker, or the page itself where a worker with modules is not possible. */
const open = take => new Promise(done => {
  const here = () => import('./takes.js').then(({ takes }) => { const mix = takes(take); done(m => setTimeout(() => mix(m))); }); let w; try { w = new Worker(new URL('./takes.js', import.meta.url), { type: 'module' }); } catch { return void here(); }
  const no = () => { clearTimeout(late); w.terminate(); here(); }, late = setTimeout(no, 15000); w.onerror = no; w.onmessage = ({ data }) => { if (data !== 'here') return void take(data); clearTimeout(late); w.onerror = e => console.warn(e.message); done((m, over) => w.postMessage(m, over)); };
});

/**
 * Some notes in one element. When the key goes up they fade behind what the element has already, see reel.js. But a musical saw, or a synthesizer with an echo, dies away for a second or more.
 * For such a note only half a second is mixed ahead, and its real end is mixed into what comes after that.
 */
class Take {
  constructor(player, id, notes, alone) {
    const [n] = notes, free = notes.filter(n => n.free).length, fall = Math.max(...notes.map(n => n.fall ?? 0)) / RATE; Object.assign(this, { player, id, notes, rings: free === notes.length /* it goes on after the key, as a drum does */, soft: notes.some(n => n.soft), slow: alone ? !!n.slow : notes.some(n => n.soft && n.slow) || (free > 0 && notes.some(n => !n.free && n.end == null)), fall: Math.min(.1, Math.max(.04, fall)) /* the end of the instrument, but not longer: it comes late already */, other: (alone && n.other) || null, has: n.data?.length, reel: new Reel(RATE, { early: true }), tops: [], loud: 1, voices: [], asked: false, ends: false }); this.ear = this.reel.ear;
  }
  play() { const { reel } = this, from = performance.now(); reel.play(); this.timer = setInterval(() => { if (reel.time >= 0) this.player.lag = (performance.now() - from) / 1000 - this.ear.at(); this.ask(); }, 100); this.ask(); }
  /** The mixer hears of a note only when more of it is needed than its beginning, and it goes through that beginning again. */
  send(m) { const { id, reel, notes, begun } = this; if (reel.quiet) return; this.begun = true; this.player.send({ id, ...(!begun && { rate: RATE, notes: notes.map(({ other, slow, free, ...n }) => (n.data ? { ...n, data: padded(n.data, n.loop) } : n)), skip: reel.end }), ...m }); }
  /** Asks the mixer for more, when less is ready than should be. */
  async ask(n = (this.slow ? 2 : this.reel.left < .5 ? 5 : 10) * TENTH) {
    const { reel } = this; if (this.asked || this.ends || reel.over || reel.quiet || (!reel.whole && reel.left > (this.slow ? Reel.ready : 0) + AHEAD[+this.slow])) return; this.asked = true;
    if (this.other && !this.gone && reel.end + n > this.has / 2) { this.more ??= this.swap(2 * Math.max(this.has, reel.end + n) / RATE).then(() => { this.more = null; }); if (reel.end + n > this.has) await this.more; } this.send({ next: n });
  }
  /** The mixer has answered. */
  take(m) { const { reel } = this, { out, tops, over, gain } = m; if (reel.quiet) return; if (!this.start) { this.start = m; this.loud /= gain; } this.tops.push(...tops); reel.room = .95 / Math.max(.1, ...this.tops); reel.add(out); this.asked = false; if (over || (reel.whole && reel.end > 10 * RATE)) reel.finish(); this.ready?.(); if (this.timer) this.ask(); }
  /** A note of a synthesizer was made only for some seconds. It is made once more, longer: up to there each sample is the same. */
  async swap(secs) { const m = await this.other(secs); if (this.over || this.reel.quiet) return; this.has = m[0].length; if (secs <= 3) this.notes.forEach((n, i) => { n.data = m[i] ?? m[0]; }); /* the next time it has them at once */ this.send({ longer: m.map(x => padded(x)) }); }
  /** The highest peak that is still to come. */
  get top() { let top = 0; for (let i = Math.max(0, Math.floor(this.reel.time * 10)); i < this.tops.length; i++) top = Math.max(top, this.tops[i]); return this.loud * top; }
  /** Ends when all its notes are let go. A phrase that was planned ends then too. */
  async let() {
    if (this.gone || !this.voices.every(v => v.until != null)) return; this.gone = true; const { reel } = this, until = this.voices.some(v => v.at > 0) ? 0 : Math.max(...this.voices.map(v => v.until)); if (!this.slow || reel.whole) return reel.close(this.fall, until);
    this.ends = true; /* from now on nothing more is asked for: a slow device would ask again and again, and the note would never end */ while (this.asked && !reel.quiet) await sleep(5); this.asked = this.over = true; const stop = Math.max(reel.end, Math.round(until * RATE));
    const end = this.other && !this.soft && await Promise.race([this.other(null, stop / RATE), sleep(1000 * Math.max(0, reel.left - .25))]); /* its real end, or a plain fade when this device needs too long for that */ this.send(end ? { longer: end.map(x => padded(x)) } : { stop }); this.asked = this.ends = false; this.ask();
  }
}

export class FilePlayer extends Player {
  /** list: as for Player. lateness: see way.js. */
  constructor(list, lateness = 0) { super(list); Object.assign(this, { lateness, takes: new Map(), sounding: new Set(), first: new Map(), starts: new Map(), count: 0, hand: null, film: null, last: null }); }
  /** Only to read the recordings. */
  get ctx() { return (this.reads ??= new OfflineAudioContext(1, 1, RATE)); }
  /** For perform(): a note that comes alone needs an element of its own here, so it waits longer for the recordings. */
  get patience() { return 20000; }
  get way() { return null; }
  /** Less than nothing where the clock of an element is behind the ear. */
  get delay() { return 0 - this.lateness; }
  /** As in player.js. An element does not tell how late it is, so each note measures it, and until then it counts as late. */
  get lag() { return this.late ?? .1; }
  set lag(v) { this.late = v; }
  /** The clock for perform(): seconds as the ear hears the piece, and before a piece begins those of the page. */
  wake() { const me = this; const no = () => { this.tell?.(); throw new Error('Without Web Audio this sound is not possible.'); }; return (this.clock ??= { createGain: no, createOscillator: no, createBufferSource: no, get currentTime() { const f = me.film; return f?.from != null && !f.quiet ? f.clock.currentTime + f.from : performance.now() / 1000; } }); }
  /** What sounds together makes room for itself. A piece is ready before, so only the hands go down. */
  share() {
    const l = [...this.sounding].map(t => t.top).filter(h => h > .02), to = fits(this.film?.from != null && !this.film.quiet ? [...l, .5] : l, this.loudness), v = this.muted ? 0 : this.loudness; for (const t of this.sounding) t.reel.volume = v * to * t.loud; if (this.film) this.film.volume = v; for (const t of this.tones ?? []) t.volume = v;
  }
  set volume(v) { this.loudness = v; this.share?.(); }
  get send() { return m => { (this.mixer ??= open(m => this.takes.get(m.id)?.take(m))).then(send => send(m, [...(m.notes ?? []).filter(n => n.data).map(n => n.data.buffer), ...(m.longer ?? []).map(x => x.buffer)])); }; }

  // ---- Notes of the hands ----
  play(id, note, { at = 0, dur = null, force = PLAIN, bend = 0, gain = 1, rise = 0, fall = 0 } = {}) {
    const from = performance.now(), { delay } = this, v = { id, note, at, dur, force, bend, gain, rise, fall, turn: this.turn, ended: false, until: null, high: () => 0, get since() { return v.of ? v.of.ear.seen() - delay - at : -1; }, stop: (later = 0) => { if (v.until != null || v.rings) return; v.until = Math.max(at + .06, (performance.now() - from) / 1000 + later); v.of?.let(); } }; if (globalThis.document?.hidden) return v; // a page that nobody sees is silent, also when it plays by itself
    if (!this.hand) { const hand = (this.hand = []); queueMicrotask(() => { this.hand = null; this.sing(hand).catch(e => this.fail(e, v.turn)); }); } this.hand.push(v); return v;
  }
  async sing(hand) {
    if (hand[1]) for (const v of [...hand]) { const s = v.dur == null && await this.about(v.id); if (s?.recipe && !quick(s)) { hand.splice(hand.indexOf(v), 1); this.sing([v]).catch(e => this.fail(e, v.turn)); } } if (!hand[0]) return; // a held note that is made only for some seconds needs its own element
    const [v] = hand, { turn } = v, from = performance.now(), key = keyOf(v), alone = hand.length === 1 && !v.at && v.gain === 1 && !v.rise && !v.fall, one = alone && v.dur == null; let take = alone && (one ? color(v.force) === PLAIN : v.force === this.near?.force) ? this.first.get(key) : null;
    if (take) this.first.delete(key); else take = await this.mix(hand, one);
    if (!take) return; if (one) take.loud = loud(v.force); /* several notes together are softer in the file: the volume gives that back, as far as there is room */ if (turn !== this.turn || (hand.every(v => v.until != null) && performance.now() - from > LATE)) return this.drop(take); take.voices = hand; for (const v of hand) { v.of = take; if (take.rings) v.until = null; v.rings = take.rings; }
    take.reel.done = () => { clearInterval(take.timer); this.sounding.delete(take); this.takes.delete(take.id); this.send({ id: take.id, end: true }); for (const v of hand) v.ended = true; this.share(); }; const old = [...this.sounding].filter(t => !t.reel.fall); if (old.length >= MOST) old[0].reel.close(old[0].fall);
    this.sounding.add(take); this.share(); take.play(); take.let(); if (alone) { await sleep(300); const { near } = this; if (near?.id === v.id && near.dur === v.dur && (one || near.notes.some(n => keyOf({ ...near, ...n }) === key))) this.keep(near, v).catch(() => {}); }
  }
  /** Mixes some notes into an element. one: a note of the hands, that can be louder or softer later. wait: until its key is pressed. Returns the take when its beginning is there. */
  async mix(list, one, wait) {
    const [{ id, note, bend = 0, force }] = list, key = one && `${id} ${note} ${bend} ${color(force)}`, old = this.starts.get(key); if (old) { const take = new Take(this, ++this.count, old.notes, true); this.takes.set(take.id, take); take.take(old); return take; }
    const notes = (await Promise.all(list.map(async n => { const s = await this.ready(n.id); return s ? this.note(s, one ? { ...n, force: color(n.force), gain: 1 / loud(color(n.force)) } : n) : []; }))).flat(); if (!notes.length) return null; // an instrument without a sound stays silent
    const take = new Take(this, ++this.count, notes, !list[1]), from = performance.now(), more = () => new Promise(r => { take.ready = r; }); this.takes.set(take.id, take); take.ask((wait ? READY[+take.slow] : FIRST) * RATE); await more();
    if (wait) { if (key && !take.reel.whole) { this.starts.set(key, { ...take.start, notes }); if (this.starts.size > MANY) this.starts.delete(this.starts.keys().next().value); } } else { take.ask(); if (performance.now() - from > 250 && !take.reel.over) await more(); /* this device is busy: a sound a little later is better than one with a hole */ } take.ready = null; return take;
  }
  /** A note as takes.js needs it, in one or more parts. free: it goes on after the key. soft: the page has asked for a slow end, `fall` in play(): then nothing goes on, and all of it fades. */
  async note(s, n) {
    const { dur = null, rise = 0, fall = 0 } = n, list = await this.parts(s, n), end = dur == null ? null : ((n.at ?? 0) + Math.max(.03, dur)) * RATE;
    for (const p of list) { if (rise) p.rise = Math.max(p.rise ?? 0, rise * RATE); if (fall) Object.assign(p, { soft: true, free: false, slow: dur == null, end, fall: Math.max(p.fall ?? 0, SLOW * fall * RATE) }); } return list;
  }
  async parts(s, { note, at = 0, dur, force, bend = 0, gain = 1, fall: more = 0 }) {
    const from = at * RATE, end = dur == null ? null : from + Math.max(.03, dur) * RATE;
    if (s.files?.list) {
      const { near, step, loud, amp, fade, hz } = heard(s, note, force, bend), fall = s.rings ? 0 : .7 * fade * RATE /* with the shape of the tape it is then as short as in the live way */; let data = near.buffer.getChannelData(0), loop = near.loop?.map(t => t * RATE); const need = end == null || s.rings ? Infinity : Math.ceil((end - from + Math.max(fall, SLOW * more * RATE)) * step) + 2048; if (need < (loop ? loop[1] : data.length)) { data = data.subarray(0, need); loop = null; } // a short note needs only the beginning of a recording
      return [{ free: !!s.rings, slow: dur == null && fade > .35, at: from, end: s.rings ? null : end, data, loop, step, gain: amp ? loud : loud * gain, amp: amp * gain, tone: hz, rise: (near.loop && !s.rings ? .006 : .001) * RATE, fall }];
    }
    if (quick(s)) { const { hum, ...o } = s.with ?? {}, { notes: low = [], ...more } = hum ?? {}; return [{ free: !!o.free, slow: dur == null && !!o.answers, at: from, end, gain, make: s.recipe, more: { ...o, note, hz: hz(note + bend), force } }, ...low.map(({ note, db = 0, ...own }) => ({ free: !!o.free, at: from, end, gain: gain * lin(db) * loud(.7) / loud(.8), make: s.recipe, more: { ...o, ...more, ...own, note, hz: hz(note), force: .8 } }))]; }
    const n = { note, force, bend, dur }; if (ofWorld(s.recipe)) await this.early(s, n, RATE); const { rings, left } = after(s, n), held = dur == null && !rings, sides = await offline(s, rings ? { ...n, dur: dur ?? .06 } : n);
    return sides.map((data, i) => ({ free: rings, slow: dur == null && left > .3, at: from, end: null, data, step: 1, gain, side: sides[1] ? i * 2 - 1 : 0, rise: 0, fall: rings ? 0 : left * RATE, other: held && ((secs, dur) => offline(s, { ...n, dur }, secs)) }));
  }
  /** An instrument has opened: the notes that the visitor can reach get their elements now, and then a key has its sound at once. notes: from the most likely one on, each a key or { note, bend }. dur, force: as in play(), for notes that the page itself will play as an answer. */
  async expect(id, notes = [], { dur = null, force = PLAIN } = {}) {
    const near = (this.near = { id, dur, force, notes: notes.slice(0, KEPT).map(n => (n.note == null ? { note: n, bend: 0 } : n)) }), all = new Set(near.notes.map(n => keyOf({ ...near, ...n }))); for (const [k, t] of this.first) if (!all.has(k)) { this.first.delete(k); this.drop(t); }
    for (const n of near.notes) { if (this.near !== near) return; await this.keep(near, n).catch(() => {}); await sleep(20); /* the drawing comes first */ }
  }
  async keep({ id, dur, force }, { note, bend }) { const v = { id, note, bend, dur, force }, k = keyOf(v); if (this.first.has(k)) return; const take = await this.mix([v], dur == null, true); if (!take) return; if (this.near?.id === id && this.near.dur === dur && !this.first.has(k)) this.first.set(k, take); else this.drop(take); }
  drop(take) { take.reel.halt(); this.takes.delete(take.id); this.send({ id: take.id, end: true }); }

  // ---- A piece ----
  /** For ahead.js: the element of a piece. What it cannot mix, such as a synthesizer, comes to it as samples, and a drone as one long note. music: from sorted(); its notes and recordings get more, and rest keeps only the notes whose recordings are still on their way: they are played one by one. */
  async reel(music, about) {
    await this.written(music, about); const reel = new Reel(RATE, { spare: PIECE, after: AFTER, before: SILENCE }), { el } = reel; reel.volume = this.muted ? 0 : this.loudness; el.addEventListener('timeupdate', () => reel.heard?.(el.currentTime - SILENCE / RATE));
    /** at: when the music should begin on the clock of wake(). */
    reel.start = at => { this.film?.close(OUT); this.film = this.last = reel; reel.from = at - SILENCE / RATE; this.share(); reel.play(); }; return reel;
  }
  /** The notes that come as samples go into the music. */
  async written(music, about) {
    const { notes, used, others } = music, rest = music.rest.map(e => (e.lies ? { ...e, at: e.at + e.lies, lies: 0 } : e)), plain = new Map([...about].map(([id, s]) => [id, s?.with?.hum ? { ...s, with: { ...s.with, hum: undefined } } : s])), hums = rest.filter(e => about.get(e.id).with?.hum), extra = [];
    for (const id of new Set(hums.map(e => e.id))) {
      const { hum, ...o } = about.get(id).with, { notes: low, ...more } = hum, spans = []; for (const e of hums.filter(e => e.id === id)) { const last = spans.at(-1), end = e.at + (e.dur ?? 1); if (last && e.at < last.end + .3) Object.assign(last, { end: Math.max(last.end, end), cut: e.cut }); else spans.push({ at: e.at, end, place: e.place, cut: e.cut }); }
      low.forEach(({ note, db = 0, ...own }, i) => { const name = `${id} drone ${i}`; plain.set(name, { ...about.get(id), with: { ...o, ...more, ...own, hum: undefined } }); for (const { at, end, place, cut } of spans) extra.push({ id: name, note, at, cut, dur: end - at, force: .7 * 10 ** (db / 28), tone: .8, place }); });
    }
    notes.push(...sorted([...hums, ...extra], plain, RATE).notes);
    // The notes of the synthesizers, four at a time. What the last piece had is still here: the visitor may only have moved in it.
    const name = e => [e.id, e.note, e.bend ?? 0, e.force.toFixed(3), (e.dur ?? 1).toFixed(3), e.then ? JSON.stringify(e.then) : ''].join(' '), old = this.made ?? new Map(), made = (this.made = new Map()), own = bound(rest.filter(e => { const s = about.get(e.id); return s.recipe && !s.with?.hum; })), jobs = [...new Map(own.map(e => [name(e), e]))];
    await Promise.all([0, 1, 2, 3].map(async () => { for (let job; (job = jobs.pop());) { const [key, e] = job; made.set(key, old.get(key) ?? await offline(about.get(e.id), { ...e, dur: e.dur ?? 1 })); } }));
    for (const e of own) made.get(name(e)).forEach((x, i, all) => { const two = !!all[1], key = `${name(e)} ${i}`; used.set(key, { buffer: { getChannelData: () => x }, loop: null }); notes.push({ at: Math.max(0, Math.round(e.at * RATE)), w: (e.w ?? e.at) * RATE, cut: e.cut ? { at: e.cut.at * RATE, fall: e.cut.fall * RATE } : null, end: Infinity, dur: e.dur ?? 1, held: false, exact: true /* both sides begin together, with the silence before them */, pan: e.place?.pan ?? 0, ...(two && { side: 2 * i - 1 }), ...(e.off && { off: true }), far: e.place?.far ?? .2, spread: 0, players: 1, rise: 0, fall: 1, enter: 0, swell: 0, first: 0, turn: 0, gain: two ? Math.SQRT1_2 : 1, tone: 0, sounds: [{ key, step: 1 }] }); });
    music.rest.splice(0, rest.length, ...music.rest.filter(e => { const s = about.get(e.id); return s.files && !s.files.list; })); others.splice(0, others.length, ...others.filter(o => o.mute || o.past));
  }
  /** What the element of the last piece has, it still plays, and two pieces at once are noise. So this one is ready, and waits until that has faded: the silence at its beginning may lie over it. */
  async ahead(list, more) { const tape = await (await import('./ahead.js')).ahead(this, list, more), { last } = this; while (last?.rest > SILENCE / RATE && !last.quiet) await sleep(20); return tape; }

  // ---- What live.js does through Web Audio ----
  /** Plays an element that is no note. The volume of the page and silence() count for it too. */
  run(reel) { const voice = { stop: () => reel.close() }; (this.tones ??= new Set()).add(reel); this.voices.add(voice); reel.done = () => { this.tones.delete(reel); this.voices.delete(voice); }; this.share(); reel.play(); return voice; }
  /** A tone that the visitor changes while it sounds. list: [{ hz, a }], the partials with their strengths, 0 to 1 together. rise: seconds. Returns { change(list, { after, tau }), stop() }. A change is heard after Reel.ready, and it is soft. */
  tone(list, { rise = .07 } = {}) { const reel = new Reel(RATE, { whole: false }), all = new Partials(RATE, list, rise); reel.more = () => { if (all.quiet) return null; const x = all.next(PART); return [x, x]; }; return Object.assign(this.run(reel), { change: (l, how) => all.change(l, how) }); }
  /** Plays a sound that is ready, such as a recording. buffer: an AudioBuffer. lasts: seconds, with a soft end. Returns { stop() }. */
  clip(buffer, { gain = 1, lasts = buffer.duration } = {}) {
    const reel = new Reel(RATE), step = buffer.sampleRate / RATE, n = Math.ceil(lasts * 100) * RATE / 100, x = new Float32Array(n), y = buffer.getChannelData(0), soft = .3 * RATE;
    for (let i = 0; i < n; i++) { const p = i * step, k = Math.floor(p), f = p - k; x[i] = gain * Math.min(1, i / 96) * Math.min(1, (n - i) / soft) ** 2 * ((y[k] ?? 0) * (1 - f) + (y[k + 1] ?? 0) * f); } const voice = this.run(reel); reel.add([x, x]); reel.finish(); return voice;
  }
  /** The clicks of a metronome, see live.js. They are written into the element a moment before their time, each to its sample, and a change counts for what is not written yet. gone(): the phone has ended the sound. */
  ticker(fill, gone) {
    const reel = new Reel(RATE, { whole: false }), line = new Set(); reel.cut = gone; reel.more = () => {
      const from = reel.end, out = [0, 1].map(() => new Float32Array(PART)); fill((from + PART) / RATE + .01 /* the sound of a click begins before its stroke */);
      for (const click of line) { const { data, at, gain } = click, n = data[0].length; out.forEach((x, side) => { const d = data[side] ?? data[0]; for (let i = Math.max(0, at - from), to = Math.min(PART, at - from + n); i < to; i++) x[i] += gain * d[i + from - at]; }); if (at + n <= from + PART) line.delete(click); } return out;
    }; this.run(reel);
    return { clock: reel.clock, go: () => reel.feed(), get soon() { return reel.end / RATE + .005; }, stop: () => reel.close(OUT), put({ data, at }, when, gain = 1) { const click = { data, gain, at: Math.round((when - at) * RATE) }; line.add(click); return () => { if (click.at >= reel.end) line.delete(click); /* else it has begun, and it rings out */ }; } };
  }
  /** The way of a piece that somebody conducts, see live.js. The element runs before the first beat, in silence: then its clock is exact when the hand begins. ready: it runs. rest: it still takes the parts that were ordered before stop(), because the end is made of them. */
  flow({ late, gone }) {
    const reel = new Reel(RATE, { whole: false }), quiet = [0, 1].map(() => new Float32Array(PART)); reel.cut = gone; reel.more = () => quiet; const voice = this.run(reel);
    return { clock: reel.clock, lead: [Reel.near + MIX, 1.2], rest: true, ready: (async () => { while (reel.clock.currentTime < 0 && !reel.quiet) await sleep(10); })(), begin(lead) { reel.more = null; while (reel.left < lead) reel.add(quiet); return reel.end / RATE; }, /** With less ready than the element needs, the sound gets holes: then the next parts are ordered earlier, and later again when they all come in time. A page that stood still counts only when a part comes late for it: while a piece gets ready it often does, and then the players would answer late for no reason. */ add(part) { const short = Reel.near - .05 - reel.left; reel.add(part); late(short > 0 ? short : -EASE); }, end: () => reel.finish(), stop: voice.stop };
  }
  silence() { this.turn++; for (const v of [...this.voices]) v.stop(); for (const t of [...this.sounding]) t.reel.close(t.fall); this.film?.close(OUT); this.film = null; }
}
