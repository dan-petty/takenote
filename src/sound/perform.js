// Plays a list of notes by the clock of the sound card, for the scores and for the stage.
import { Ear, Pace, picture } from './clock.js';
import { playing as shaped } from './express.js';
import { placesOf } from './places.js';
import { gently, pause } from './steps.js';

const SHOWN = .09; // seconds: a stroke without a length is seen at least so long

/**
 * Plays events: { id, note, start, dur, force, voice }, times in seconds. The clock of the sound card says what time it is, so that the notes stay exact when the page is slow.
 * The player mixes the notes ahead of time into one sound, see ahead.js: then forty voices cost a phone no more than one. What it cannot mix, and all notes of a sound without ahead(), it gets one by one shortly before their time, never more than a second ahead.
 * from: where to begin. speed: 2 is twice as fast. on(event), off(event): the visitor hears the note begin and end now. change(): once in a picture, after all of them. end(): the last note is over, and only the room still sounds. cut(): the phone has stopped the music, for a call or by the button in its notifications; without it end() is called. hears(event): false for a note that is silent and still seen.
 * free: the players shape the music, see express.js; bars from parse() say where the phrases are. false: as it is written, for dances and machines, and for a game that counts the beat. place: { room, of(voice) } from placesOf(); without it the instruments sit side by side.
 * Returns { stop(), time(), look(), going, waiting }. First the recordings load and the first seconds are mixed; until then time() stands at the start.
 * time() and on() are about the picture that the page draws now: it comes to the screen a little later, and then the ear is there too. A drawing with its own loop calls look() at its beginning, and gets them before it draws; else they can come after it, and then the light is one picture late.
 */
export function perform(events, sound, { from = 0, speed = 1, on, off, change, end, cut, hears = () => true, ahead = .5, step = 40, patience = 6000, bars = [], free = false, place = placesOf(side(events)) } = {}) {
  const ctx = sound.wake(), ear = new Ear(ctx, sound.delay), pace = new Pace(), frames = globalThis.requestAnimationFrame, overAt = n => n.start + (n.dur || 0), playing = new Set(), voices = new Set();
  let back, p0, last, list, live; /* these come with the notes of the players, in shaped() */ let t0 = null, tape = null, sent = 0, begun = 0, timer = null, ask = 0, over = false, looked = 0; const players = clock => (t0 === null ? p0 : p0 + (clock - t0) * speed); // the time of the players: score time with their small freedom
  /** What the ear hears when the picture that is drawn now is on the screen: one picture and a half later. */
  const seen = now => players(ear.at(now) + (frames ? 1.5 * pace.of : 0));
  const look = (now = picture()) => {
    if (over || t0 === null) return; looked = now; let fresh = false; const t = seen(now), near = t + (frames ? pace.of / 2 : 0) * speed; // the picture that is nearest to the note
    for (const n of playing) if (Math.max(overAt(n), n.start + (n.dur ? 0 : SHOWN)) <= near) { playing.delete(n); off?.(n.e); fresh = true; }
    for (; begun < list.length && list[begun].start <= near; begun++) { const n = list[begun]; if (!n.dur || overAt(n) > near) { playing.add(n); on?.(n.e); fresh = true; } }
    if (fresh) change?.(); if (t >= last) { halt(); end?.(); }
  };
  const frame = now => { if (over) return; ask = frames(frame); pace.tick(now); look(now); };
  /** Hands over the notes that are not on the tape. */
  const beat = () => {
    if (over) return; const now = players(ctx.currentTime);
    if (tape?.lost != null) { const rest = new Set(live), out = new Set(live.slice(0, sent)), from = p0 + tape.lost * speed; live = list.filter(n => hears(n.e) && !out.has(n) && (rest.has(n) || n.start >= from)); sent = 0; tape = { ...tape, lost: null }; } // the mixer broke: the player takes the notes that are not on the tape
    for (; sent < live.length && live[sent].start < now + Math.min(.95, ahead) * speed; sent++) { const n = live[sent], { e } = n, begins = Math.max(p0, n.start), late = Math.max(0, Math.max(now, begins) - n.start), left = (n.dur ?? 0) - late; if (late > .05 && left < .08) continue; const wait = Math.max(0, begins - now) / speed, v = sound.play(e.id, e.note, { at: wait, when: ctx.currentTime + wait, dur: n.dur == null ? null : left / speed, force: n.force, gain: tape?.gain ?? 1 }); voices.add(v); if (v && 'ended' in v) for (const o of voices) if (o.ended) voices.delete(o); }
    if (!frames || performance.now() - looked > 250) look(performance.now()); // nobody draws
  };
  const halt = () => { over = true; clearInterval(timer); if (ask) cancelAnimationFrame(ask); for (const n of playing) off?.(n.e); playing.clear(); };
  /** Gives the player what it can mix, and keeps the rest for beat(). A note that has sounded already before `from` is only as long as what is left of it. */
  const mix = async () => {
    const mine = new Set(live), all = await gently(function* () {
      const l = []; for (const n of list) { yield; const begins = Math.max(p0, n.start), { e } = n, m = { n, id: e.id, note: e.note, force: n.force, tone: e.force, at: (begins - p0) / speed, dur: n.dur == null ? null : (overAt(n) - begins) / speed, voice: e.voice, slur: e.slur, swell: n.swell, place: place.of(e.voice) }; if (m.at > 0 || m.dur == null || m.dur * speed >= .08 || n.start >= p0 - .05) l.push(m); } return l;
    }()); if (over) return;
    const t = await sound.ahead(all.filter(m => mine.has(m.n)), { room: place.room, silent: all.filter(m => !mine.has(m.n)) }); if (over) return t.stop(); tape = t; live = t.rest.map(m => m.n); if (t.reel) t.reel.cut = () => { if (!over) { halt(); (cut ?? end)?.(); } };
  };
  /** What must be there before the first note: how the players shape the piece, and their recordings. A press on Play must not stop the page, so all of it comes in small steps. A recording that does not come must not hold up the others. */
  const ready = async () => {
    await pause(); const { notes, at, back: score } = await gently(shaped(events, { bars, free })); await pause(); if (over) return; back = score; p0 = at(from); list = notes.filter(n => n.e.start + (n.e.dur || 0) > from + .02).sort((a, b) => a.start - b.start); last = list.reduce((t, n) => Math.max(t, overAt(n)), p0); live = list.filter(n => hears(n.e)); await pause();
    const all = [], load = function* () { for (const id of new Set(list.map(n => n.e.id))) { all.push(sound.ready?.(id)); yield Promise.allSettled([sound.about?.(id)]); /* only then ready() has asked for its files */ } }; await gently(load()); let late; await Promise.race([Promise.allSettled(all), new Promise(r => { late = setTimeout(r, patience); })]); clearTimeout(late);
  };
  ready().then(() => { if (!over && sound.ahead) return mix().catch(e => console.warn(e.message)); }).then(() => { if (over) return; t0 = ctx.currentTime + .08; tape?.start(t0); timer = setInterval(beat, step); beat(); if (frames && !over) ask = frames(frame); });
  return { stop() { if (over) return; halt(); tape?.stop(); for (const v of voices) v?.stop?.(); sound.silence?.(); /* a note that was handed over with its length has no end before its time: only this ends a long one at once */ }, look, time: () => (t0 === null ? from : Math.max(from, back(seen(picture())))), get going() { return !over; }, get waiting() { return !over && t0 === null; } };
}
/** The instruments of a list of events; two parts of one instrument are one player. */
function side(events) { const l = []; for (const e of events) if (e.voice !== undefined) l[e.voice] ??= { id: e.id, hand: 'both' }; return l.length ? Array.from(l, v => v ?? { id: '', hand: 'both' }) : [...new Set(events.map(e => e.id))].map(id => ({ id, hand: 'both' })); }
