// Plays a list of notes by the clock of the sound card, for the scores and for the stage.
import { struck } from './click.js';
import { Ear, picture } from './clock.js';
import { playing as shaped } from './express.js';
import { placesOf } from './places.js';
import { gently, pause } from './steps.js';

const SHOWN = .09; // seconds: a stroke without a length is seen at least so long

/**
 * Plays events: { id, note, bend, start, dur, force, voice }, times in seconds. bend: as in play(), for an instrument with a scale of its own. The clock of the sound card says what time it is, so that the notes stay exact when the page is slow.
 * The player mixes the notes ahead of time into one sound, see ahead.js: then forty voices cost a phone no more than one. What it cannot mix, and all notes of a sound without ahead(), it gets one by one shortly before their time, never more than a second ahead.
 * from: where to begin. speed: 2 is twice as fast. on(event), off(event): the visitor hears the note begin and end now. change(): once in a picture, after all of them. end(): the last note is over, and only the room still sounds. cut(): the phone has stopped the music, for a call or by the button in its notifications; without it end() is called. hears(event): false for a note that is silent and still seen.
 * free: the players shape the music, see express.js; bars from parse() say where the phrases are. false: as it is written, for dances and machines, and for a game that counts the beat. place: { room, of(voice) } from placesOf(); without it the instruments sit side by side.
 * late: so many seconds later than the browser says this visitor hears it, see core/delay.js. Then what he sees and heard() go by his ear. lead: seconds before the first note, for the upbeat of somebody who conducts. until: it does not end before this second. loud: a gain for all notes, less than 1 where they play behind the visitor.
 * strokes: clicks of the MetroGnome, { role, start, gain }, see click.js. They go onto the same tape as the notes, so they are exact to the sample, but nobody sees them as notes. Those of a count before the music, see countTo() in core/timing.js, have a start before `from`, and `lead` has room for them.
 * echo: see ahead(). Its seconds begin with the sound, so a note stands there `lead` seconds after (its start - from) / speed.
 * patience: so many milliseconds it waits for the next recording. While they still arrive, it waits for all of them: what is not there at the start is played note by note, and that is worse than a later start.
 * Returns { stop(), time(), heard(stamp), look(), going, waiting }. First the recordings load and the first seconds are mixed; until then time() stands at the start. time(true) also counts the seconds of the upbeat: then it is before `from`. heard(stamp): what the ear heard at this moment of performance.now(), such as that of a finger, also in the upbeat.
 * time() and on() are about the picture that the page draws now: it comes to the screen a little later, and then the ear is there too. A drawing with its own loop calls look() at its beginning, and gets them before it draws; else they can come after it, and then the light is one picture late.
 */
export function perform(events, sound, { from = 0, speed = 1, on, off, change, end, cut, hears = () => true, late = 0, lead = 0, until = from, loud = 1, echo, strokes = [], ahead = .5, step = 40, patience = sound.patience ?? 6000, bars = [], free = false, place = placesOf(side(events)) } = {}) {
  const ctx = sound.wake(), ear = new Ear(ctx, sound.delay + late), frames = globalThis.requestAnimationFrame, overAt = n => n.start + (n.dur || 0), gone = ({ e }) => overAt(e) <= from + .02 /* over before the piece begins here */, playing = new Set(), voices = new Set();
  let back, p0, early /* the upbeat begins here */, last, past, list, clicks, mine, live; /* these come with the notes of the players, before t0: see ready() */ let t0 = null, tape = null, sent = 0, begun = 0, timer = null, ask = 0, over = false, looked = 0; const players = clock => p0 + (clock - t0) * speed; // the time of the players: score time with their small freedom
  const look = (now = picture()) => {
    if (over || t0 === null) return; looked = now; let fresh = false; const t = players(ear.seen(now)), near = players(ear.near(now)); if (near < p0) return; // in the upbeat nothing is lit
    for (const n of playing) if (Math.max(overAt(n), n.start + (n.dur ? 0 : SHOWN)) <= near) { playing.delete(n); off?.(n.e); fresh = true; }
    for (; begun < list.length && list[begun].start <= near; begun++) { const n = list[begun]; if (!n.dur || overAt(n) > near) { playing.add(n); on?.(n.e); fresh = true; } }
    if (fresh) change?.(); if (t >= last) { halt(); end?.(); }
  };
  const frame = now => { if (over) return; ask = frames(frame); look(now); };
  /** Hands over the notes that are not on the tape. */
  const beat = () => {
    if (over) return; const now = players(ctx.currentTime);
    if (tape?.lost != null) { const rest = new Set(live), out = new Set(live.slice(0, sent)), from = early + tape.lost * speed; live = mine.filter(n => !out.has(n) && (rest.has(n) || n.start >= from)); sent = 0; tape = { ...tape, lost: null }; } // the mixer broke: the player takes the notes that are not on the tape
    for (; sent < live.length && live[sent].start < now + Math.min(.95, ahead) * speed; sent++) { const n = live[sent], { e } = n, begins = n.peak ? n.start : Math.max(p0, n.start), late = Math.max(0, Math.max(now, begins) - n.start), left = (n.dur ?? 0) - late; if (late > .05 && left < .08) continue; const wait = Math.max(0, begins - now) / speed, v = sound.play(e.id, e.note, { bend: e.bend, at: wait, when: ctx.currentTime + wait, dur: n.dur == null ? null : left / speed, force: n.force, gain: tape?.gain ?? 1, pan: n.pan }); voices.add(v); if (v && 'ended' in v) for (const o of voices) if (o.ended) voices.delete(o); }
    if (!frames || performance.now() - looked > 250) look(performance.now()); // nobody draws
  };
  const halt = () => { over = true; clearInterval(timer); if (ask) cancelAnimationFrame(ask); for (const n of playing) off?.(n.e); playing.clear(); };
  /** Gives the player what it can mix, and keeps the rest for beat(). A note that has sounded already before `from` is only as long as what is left of it. What has sounded by then goes along as `past`, see sorted() in ahead.js. */
  const mix = async () => {
    const own = new Set([...mine, ...past.filter(n => hears(n.e))]), all = await gently(function* () {
      const l = [], tell = (n, begins, ends, { e } = n) => ({ n, id: e.id, note: e.note, bend: e.bend, force: n.force, tone: n.peak ? undefined : e.force, peak: n.peak, at: (begins - early) / speed, dur: n.dur == null ? null : (ends - begins) / speed, voice: e.voice, slur: e.slur, swell: n.swell, grow: n.grow?.map(([t, g]) => [(t + n.start - begins) / speed, g]), place: place.of(e.voice) }); for (const n of [...past, ...list]) { yield; if (n.start < p0) l.push({ ...tell(n, n.start, Math.min(p0, overAt(n))), past: true }); }
      for (const n of [...list, ...clicks].sort((a, b) => a.start - b.start)) { yield; const m = tell(n, n.peak ? n.start : Math.max(p0, n.start), overAt(n)); if (n.start >= p0 - .05 || m.dur == null || m.dur * speed >= .08) l.push(m); } return l;
    }()); if (over) return;
    const t = await sound.ahead(all.filter(m => own.has(m.n)), { room: place.room, loud, echo, silent: all.filter(m => !own.has(m.n)) }); if (over) return t.stop(); tape = t; live = t.rest.map(m => Object.assign(m.n, { pan: m.place.pan })); if (t.reel) t.reel.cut = () => { if (!over) { halt(); (cut ?? end)?.(); } };
  };
  /** What must be there before the first note: how the players shape the piece, and their recordings. A press on Play must not stop the page, so all of it comes in small steps. */
  const ready = async () => {
    await pause(); const { notes, at, back: score } = await gently(shaped(events, { bars, free })); await pause(); if (over) return; p0 = at(from); back = t => (t < p0 ? from + t - p0 : score(t)) /* he counts evenly */; early = p0 - lead * speed; past = notes.filter(gone); list = notes.filter(n => !gone(n)).sort((a, b) => a.start - b.start); clicks = strokes.filter(s => s.start >= from - lead * speed - 1e-6).map(s => ({ ...struck(s.role, s.gain), start: s.start < from ? p0 + s.start - from : at(s.start) })); last = list.reduce((t, n) => Math.max(t, overAt(n)), Math.max(p0, at(until))); live = mine = [...list.filter(n => hears(n.e)), ...clicks].sort((a, b) => a.start - b.start); await pause();
    let wait = 0, give; const tired = new Promise(r => { give = r; }), next = () => { clearTimeout(wait); wait = setTimeout(give, patience); }, all = []; next(); // a recording that does not come must not hold up the others
    const load = function* () { for (const id of new Set([...past, ...list, ...clicks].map(n => n.e.id))) { all.push(Promise.resolve(sound.ready?.(id)).then(next, next)); yield Promise.allSettled([sound.about?.(id)]); /* only then ready() has asked for its files */ } }; await Promise.race([tired, gently(load()).then(() => Promise.all(all))]); clearTimeout(wait);
  };
  ready().then(() => { if (!over && sound.ahead) return mix().catch(e => console.warn(e.message)); }).then(() => { if (over) return; t0 = ctx.currentTime + .08 + lead; tape?.start(t0 - lead); timer = setInterval(beat, step); beat(); if (frames && !over) ask = frames(frame); });
  return { stop() { if (over) return; halt(); tape?.stop(); for (const v of voices) v?.stop?.(); sound.silence?.(); /* a note that was handed over with its length has no end before its time: only this ends a long one at once */ }, look, time: whole => { const t = t0 === null ? from - lead * speed : back(players(ear.seen(picture()))); return whole ? t : Math.max(from, t); }, heard: stamp => (t0 === null ? from - lead * speed : back(players(ear.at(stamp)))), get going() { return !over; }, get waiting() { return !over && t0 === null; } };
}
/** The instruments of a list of events; two parts of one instrument are one player. */
function side(events) { const l = []; for (const e of events) if (e.voice !== undefined) l[e.voice] ??= { id: e.id, hand: 'both' }; return l.length ? Array.from(l, v => v ?? { id: '', hand: 'both' }) : [...new Set(events.map(e => e.id))].map(id => ({ id, hand: 'both' })); }
