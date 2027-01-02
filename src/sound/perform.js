// Plays a list of notes by the clock of the sound card, for the scores and for the stage.
import { endOf, placeOf } from '../core/rehearsal.js';
import { struck } from './click.js';
import { Ear, picture } from './clock.js';
import { playing as shaped } from './express.js';
import { placesOf, soundOf } from './places.js';
import { gently, pause } from './steps.js';

const BACK = .5 /* seconds: when the clock of the ear goes back by less, what one sees waits for it, so that no note and no word comes two times */, SHOWN = .09 /* seconds: a stroke without a length is seen at least so long */, CALM = 600 /* milliseconds without another press, and then a new choice counts */, LIVE = 1.1 /* seconds: a note that is played one by one is on its way by then */;

/**
 * Plays events: { id, note, bend, start, dur, force, voice }, times in seconds. sound: the name in data/sounds.json, when that is not the id. bend: as in play(), for an instrument with a scale of its own. The clock of the sound card says what time it is, so that the notes stay exact when the page is slow.
 * The player mixes the notes ahead of time into one sound, see ahead.js: then forty voices cost a phone no more than one. What it cannot mix, and all notes of a sound without ahead(), it gets one by one shortly before their time, never more than a second ahead.
 * from: where to begin. speed: 2 is twice as fast. on(event), off(event): the visitor hears the note begin and end now. change(): once in a picture, after all of them. end(): the last note is over, and only the room still sounds. cut(): the phone has stopped the music, for a call or by the button in its notifications; without it end() is called. hears(event): false for a note that is silent and still seen.
 * free: the players shape the music, see express.js; bars from parse() say where the phrases are. false: as it is written, for dances and machines, and for a game that counts the beat. place: { room, of(voice) } from placesOf(); without it the instruments sit side by side.
 * late: so many seconds later than the browser says this visitor hears it, see core/delay.js. Then what he sees and heard() go by his ear. lead: seconds before the first note, for the upbeat of somebody who conducts. until: it does not end before this second. loud: a gain for all notes, less than 1 where they play behind the visitor.
 * strokes: clicks of the MetroGnome, { role, start, gain }, see click.js. They go onto the same tape as the notes, so they are exact to the sample, but nobody sees them as notes. Those of a count before the music, see countTo() in core/timing.js, have a start before `from`, and `lead` has room for them.
 * blocks, spans, turn, take: from begin() of core/leader.js, for some of the players and some segments of the piece, see core/rehearsal.js. All that it says is on one line of time, and here it all goes onto one tape: a block ends softly, the room rings on, and the next one is counted in. How loud, soft and fast it is comes from the whole piece before anything is cut out of it. turn(wish, soon): the line after another choice. take(line): the music follows it now.
 * echo: see ahead(). Its seconds begin with the sound, so a note stands there `lead` seconds after (its start - from) / speed.
 * patience: so many milliseconds it waits for the next recording. While they still arrive, it waits for all of them: what is not there at the start is played note by note, and that is worse than a later start.
 * Returns { stop(), time(), heard(stamp), look(), going, waiting, line(), place(), who, edge, blocks, rests, change(wish), coming }. First the recordings load and the first seconds are mixed; until then time() stands at the start. time(true) also counts the seconds of the upbeat: then it is before `from`. heard(stamp): what the ear heard at this moment of performance.now(), such as that of a finger, also in the upbeat.
 * Between two blocks time() stands at the end of the one and then at the beginning of the next, and time(true) counts the seconds of its count, before it. line(): the second of the line of blocks. place(): see placeOf() in core/rehearsal.js. rests: true in a count and between two blocks. who: the voices of the block that one hears or that comes next, or null for everybody. edge: the second of the score at which this block has its first note: a count ends on a beat, and that can be a little before.
 * change({ who, where }): the visitor changes his choice, as often as he likes. When he rests for a moment, the last choice counts: the bar or the segment goes on to its end, and then comes the new one. coming: { bar, at } from the moment at which this is sure until the new music begins, else null.
 * time() and on() are about the picture that the page draws now: it comes to the screen a little later, and then the ear is there too. A drawing with its own loop calls look() at its beginning, and gets them before it draws; else they can come after it, and then the light is one picture late.
 */
export function perform(events, sound, { from = 0, speed = 1, on, off, change, end, cut, hears = () => true, late = 0, lead = 0, until = from, loud = 1, echo, strokes = [], ahead = .5, step = 40, patience = sound.patience ?? 6000, bars = [], free = false, place = placesOf(side(events)), blocks = null, spans = null, turn = null, take = null } = {}) {
  const ctx = sound.wake(), ear = new Ear(ctx, sound.delay + late), frames = globalThis.requestAnimationFrame, overAt = n => n.start + (n.dur || 0), onset = n => Math.max(n.start, n.opens), playing = new Set(), voices = new Map(), whole = !blocks; blocks ??= [{ from, edge: from, to: Infinity, at: from, soft: 0, who: null }];
  let notes, at, score, p0, early /* the upbeat begins here */, last, past, list, clicks, mine, live; /* these come with the notes of the players, before t0: see ready() */ let t0 = null, base = 0, tape = null, sent = 0, begun = 0, timer = null, ask = 0, over = false, looked = 0, stands = from - lead * speed /* of the line, until the tape runs */, wish = null, due = 0, busy = false, coming = null, high = -Infinity; const players = clock => base + (clock - t0) * speed; // the time of the players: score time with their small freedom. After a block was left out it goes on without a step
  /** Where a block begins and ends in the time of the players, and how much later than in the piece. */
  const lay = blocks => { let T = from, P = p0; return blocks.map(b => { const starts = P + b.at - T, by = starts - at(b.from), ends = b.to === Infinity ? Infinity : at(b.to) + by; T = endOf(b); P = ends; return { b, by: Math.abs(by) < 1e-9 ? 0 : by, starts, opens: at(b.edge) + (Math.abs(by) < 1e-9 ? 0 : by), ends, soft: b.soft }; }); };
  let laid = null; /** From the time of the players to the line of the blocks, and back. */
  const line = p => { const q = laid.findLast(q => q.starts <= p + 1e-9); return !q ? from + p - p0 : p < q.ends ? score(p - q.by) + (q.b.at - q.b.from) : endOf(q.b) + p - q.ends; }, back = t => { const q = laid.findLast(q => q.b.at <= t + 1e-9); return !q ? p0 + t - from : t < endOf(q.b) ? at(q.b.from + t - q.b.at) + q.by : q.ends + t - endOf(q.b); };
  const spot = (t, count) => { if (whole) return count ? t : Math.max(from, t); const s = placeOf(blocks, t), next = blocks[s.block]; return count && s.rests && next?.at > t && (t >= next.counts || !s.block) ? s.at - (next.at - t) : s.at; }, here = () => { if (t0 === null) return stands; const t = line(players(ear.seen(picture()))); return (high = t < high && t > high - BACK * speed ? high : t); };
  const look = (now = picture()) => {
    if (over || t0 === null) return; looked = now; let fresh = false; const t = players(ear.seen(now)), near = players(ear.near(now)); if (near < laid[0].starts) return; // in the upbeat nothing is lit
    for (const n of playing) if (Math.max(overAt(n), n.start + (n.dur ? 0 : SHOWN)) <= near) { playing.delete(n); off?.(n.e); fresh = true; }
    for (; begun < list.length && onset(list[begun]) <= near; begun++) { const n = list[begun]; if (!n.dur || overAt(n) > near) { playing.add(n); on?.(n.e); fresh = true; } }
    if (fresh) change?.(); if (t >= last && !busy) { halt(); end?.(); }
  };
  const frame = now => { if (over) return; ask = frames(frame); look(now); };
  /** Hands over the notes that are not on the tape. */
  const beat = () => {
    if (over || t0 === null) return; const now = players(ctx.currentTime);
    if (tape?.lost != null) { const rest = new Set(live), out = new Set(live.slice(0, sent)), from = early + tape.lost * speed; live = mine.filter(n => !out.has(n) && (rest.has(n) || n.start >= from)); sent = 0; tape = { ...tape, lost: null, can: null }; } // the mixer broke: the player takes the notes that are not on the tape
    for (; sent < live.length && live[sent].start < now + Math.min(.95, ahead) * speed; sent++) { const n = live[sent], { e } = n, begins = n.peak ? n.start : Math.max(n.opens, n.start), late = Math.max(0, Math.max(now, begins) - n.start), left = (n.dur ?? 0) - late; if (late > .05 && left < .08) continue; const wait = Math.max(0, begins - now) / speed, v = sound.play(soundOf(e, place), e.note, { bend: e.bend, at: wait, when: ctx.currentTime + wait, dur: n.dur == null ? null : left / speed, force: n.force, gain: n.gain ?? tape?.gain ?? 1, pan: n.m?.place.pan }); voices.set(v, n); if (v && 'ended' in v) for (const o of voices.keys()) if (o.ended) voices.delete(o); }
    if (!frames || performance.now() - looked > 250) look(performance.now()); // nobody draws
  };
  const halt = () => { over = true; clearInterval(timer); clearTimeout(due); if (ask) cancelAnimationFrame(ask); for (const n of playing) off?.(n.e); playing.clear(); };
  /** The notes that one hears, block by block, in the time of the line. ends: what sounds then is cut off, and what rings by itself gets quiet in `soft`. */
  const heard = laid => laid.flatMap(q => notes.filter(({ e }) => (!q.b.who || q.b.who.has(e.voice)) && e.start < q.b.to - .01 && overAt(e) > q.b.edge + .02 /* else it is over before the block begins */).map(n => ending({ ...n, n, by: q.by, start: n.start + q.by, opens: q.opens, held: n.e.start < q.b.edge - .01 && n.start + q.by < q.opens /* it began before the block */, w: back(Math.max(n.e.start, q.b.edge) + q.b.at - q.b.from) }, q)).sort((a, b) => a.start - b.start));
  const ending = (n, q) => Object.assign(n, { dur: n.n.dur && q.soft && n.n.start + q.by + n.n.dur > q.ends ? Math.max(.03, q.ends - n.start) : n.n.dur, cut: q.soft ? { at: q.ends, fall: q.soft } : null });
  const ticks = l => l.map(s => ({ ...struck(s.role, s.gain), start: whole && s.start >= from ? at(s.start) : back(s.start) })), inTime = l => l.sort((a, b) => a.start - b.start), second = p => (p - early) / speed;
  /** What the mixer gets: what one hears, and all else of the piece, so that it is as loud as in the piece, and the players take the same turns. A note that began before its block goes along whole, and `opens` says from when on one hears it: so its pitch, its breath and its vibrato go on from there and do not begin again. What was over by then is `past`, and what lies in a place that the visitor left out is `off`, see sorted() in ahead.js. who: the players of this choice. since: what begins before that is on the tape already. */
  const packed = (who, since = -Infinity) => gently(function* () {
    const all = [], off = ({ e }) => !!spans && !spans.some(s => e.start < s.to - .01 && overAt(e) > s.at + .02), tell = (n, more) => ({ n, id: soundOf(n.e, place), note: n.e.note, bend: n.e.bend, force: n.force, tone: n.peak ? undefined : n.e.force, peak: n.peak, at: second(n.start), dur: n.dur == null ? null : n.dur / speed, voice: n.e.voice, slur: n.e.slur, apart: n.e.apart, swell: n.swell, grow: n.grow?.map(([t, g]) => [t / speed, g]), marks: n.e.marks?.map(({ mark, at, long }) => ({ mark, at: at / speed, long: long / speed })), accent: n.e.accent, harp: n.e.harp, place: place.of(n.e.voice), off: off(n), ...more }), there = new Map(), own = n => n.peak || (hears(n.e) && (!who || who.has(n.e.voice)));
    for (const n of list) { yield; if (n.w < since) continue; if (!there.has(n.n)) there.set(n.n, []); there.get(n.n).push(n); }
    for (const n of inTime([...notes])) {
      yield; const its = (there.get(n) ?? []).filter(h => !h.held || overAt(n) - h.opens + h.by >= .08 /* shorter is no note any more */); let first; if (!its[0]) { all.push([n.start, tell(n, { past: true, own: own(n), ...((there.has(n) || overAt(n.e) > from + .02) && { out: true }) })]); continue; }
      for (const h of its) { const m = tell(n, { w: second(h.w), own: own(n), ...(h.held && { opens: second(h.opens - h.by) }), ...(h.by && { lies: h.by / speed }), ...(h.cut && { cut: { at: second(h.cut.at), fall: h.cut.fall / speed } }), ...(first && { again: first }) }); m.n = h; first ??= m; all.push([n.start, m]); }
    }
    for (const n of clicks) all.push([whole || n.start < laid[0].starts ? n.start : 1e9 /* it has no place in the piece */, tell(n, { w: second(n.start), own: true, ...(n.start < since && { past: true, out: true }) })]); return all.sort((a, b) => a[0] - b[0]).map(([, m]) => m);
  }());
  /** What sounds beside the tape: m gets its seat in the balance from the mixer. */
  const seat = m => Object.assign(m.n, { m });
  const mix = async () => {
    const all = await packed(blocks.at(-1)?.who); if (over) return;
    const t = await sound.ahead(all.filter(m => m.own), { room: place.room, loud, echo, silent: all.filter(m => !m.own) }); if (over) return t.stop(); tape = t; live = t.rest.map(seat); if (t.reel) t.reel.cut = () => { if (!over) { halt(); (cut ?? end)?.(); } };
  };
  /** The notes and the knocks of the blocks, before the first one sounds. */
  const lines = strokes => { laid = lay(blocks); list = heard(laid); clicks = ticks(strokes.filter(s => s.start >= from - lead * speed - 1e-6)); last = list.reduce((t, n) => Math.max(t, overAt(n)), Math.max(p0, at(until))); live = mine = inTime([...list.filter(n => hears(n.e)), ...clicks]); };
  /** What must be there before the first note: how the players shape the piece, and their recordings. A press on Play must not stop the page, so all of it comes in small steps. */
  const ready = async () => {
    await pause(); ({ notes, at, back: score } = await gently(shaped(events, { bars, free, speed }))); await pause(); if (over) return; p0 = at(from); base = early = p0 - lead * speed; lines(strokes); await pause();
    let wait = 0, give; const tired = new Promise(r => { give = r; }), next = () => { clearTimeout(wait); wait = setTimeout(give, patience); }, all = []; next(); // a recording that does not come must not hold up the others
    const load = function* () { for (const id of new Set([...notes, ...clicks].map(n => soundOf(n.e, place)))) { all.push(Promise.resolve(sound.ready?.(id)).then(next, next)); yield Promise.allSettled([sound.about?.(id)]); /* only then ready() has asked for its files */ } }; await Promise.race([tired, gently(load()).then(() => Promise.all(all))]); clearTimeout(wait);
  };
  /** The tape runs from `early` on. */
  const go = () => { if (over) return; const begins = ctx.currentTime + .08; t0 = begins; base = early; high = -Infinity; tape?.start(begins); timer ??= setInterval(beat, step); beat(); if (frames && !over && !ask) ask = frames(frame); };
  const mixed = () => { if (!over && sound.ahead) return mix().catch(e => console.warn(e.message)); };
  /** As long as nothing sounds, another choice takes the place of the first one, and he counts only this one. */
  const first = async () => { do { const next = wish && turn(wish, stands - 1e-3); wish = null; if (next && next.differs !== Infinity) { ({ blocks, spans } = next); lines(next.strokes); take?.(next); } await mixed(); } while (wish && !over); go(); };
  /** The visitor has rested for a moment: his last choice counts from the next bar or segment on. What a slow page does not say in time comes a bar later. */
  const turned = async () => {
    if (over || busy || !wish || t0 === null /* see first() */) return; const asked = wish; wish = null; busy = true;
    for (let wait = 0; !over; wait += .5) {
      const from = performance.now(), can = tape?.can, soon = can ? early + tape.soon(wait) * speed : players(ctx.currentTime) + (LIVE + wait) * speed, next = turn(asked, line(soon)); if (next.differs === Infinity) break;
      const was = { blocks, spans, laid, list, clicks }, x = back(next.differs), old = list.filter(n => n.w < x - 1e-3), knocks = clicks.filter(n => n.start < x - 1e-3); ({ blocks, spans } = next); laid = lay(blocks); const q = laid.findLast(q => q.starts < x - 1e-3), lasts = old.filter(n => n.opens === q?.opens && n.by === q.by), had = lasts.map(n => ({ n, dur: n.dur, cut: n.cut })); list = [...old, ...heard(laid).filter(n => n.w >= x - 1e-3)]; clicks = [...knocks, ...ticks(next.strokes.filter(s => s.start >= next.differs - 1e-6))]; for (const n of lasts) ending(n, q);
      let rest = null; if (can) { const all = await packed(blocks.at(-1).who, x - 1e-3); if (over) return; rest = await tape.change(all.filter(m => m.own), { x: second(x), cut: q?.soft ? { at: second(q.ends), fall: q.soft / speed } : null, goes: !!q && q.ends > x + 1e-3, silent: all.filter(m => !m.own) }).catch(e => { console.warn(e.message); return null; }); if (over) return; }
      if (can && !rest && tape.can) { ({ blocks, spans, laid, list, clicks } = was); for (const { n, dur, cut } of had) Object.assign(n, { dur, cut }); wait += (performance.now() - from) / 1000; continue; }
      mine = inTime([...list.filter(n => hears(n.e)), ...clicks]); const gone = new Set(live.slice(0, sent)), stays = live.filter(n => !gone.has(n) && (n.w ?? n.start) < x - 1e-3); for (const n of stays) n.gain = tape?.gain; live = [...stays, ...(rest ? rest.map(seat) : mine.filter(n => (n.w ?? n.start) >= x - 1e-3))]; sent = 0; last = list.reduce((t, n) => Math.max(t, overAt(n)), p0);
      if (q?.soft) for (const [v, n] of voices) if (n.dur && n.opens === q.opens && v && !v.ended && n.start + n.n.dur > q.ends) v.stop?.(Math.max(0, q.ends - players(ctx.currentTime)) / speed); take?.(next); coming = next.coming; if (tape && !rest) await rewound(x); break;
    }
    busy = false; if (wish) turned();
  };
  /** A tape that cannot change any more, or that a slow phone makes slower than it plays: it ends where the new choice begins, and that gets a tape of its own. */
  const rewound = async x => {
    while (!over && players(ctx.currentTime) < x) await new Promise(r => { setTimeout(r, Math.max(10, Math.min(200, (x - players(ctx.currentTime)) / speed * 1000))); }); if (over) return;
    tape.stop(); stands = line(x); t0 = null; early = x; tape = null; const all = list, knocks = clicks; list = list.filter(n => n.w >= x - 1e-3); clicks = clicks.filter(n => n.start >= x - 1e-3); live = mine = inTime([...list.filter(n => hears(n.e)), ...clicks]); sent = begun = 0; if (!list.length) { halt(); return void end?.(); } await mixed(); go();
  };
  ready().then(first);
  return { stop() { if (over) return; halt(); tape?.stop(); for (const v of voices.keys()) v?.stop?.(); sound.silence?.(); /* a note that was handed over with its length has no end before its time: only this ends a long one at once */ }, look, time: count => spot(here(), count), heard: stamp => (t0 === null ? stands : line(players(ear.at(stamp)))), line: here, place: () => placeOf(blocks, here()), get who() { return blocks[placeOf(blocks, here()).block]?.who ?? null; }, get edge() { return blocks[placeOf(blocks, here()).block]?.edge ?? from; }, get blocks() { return blocks.slice(Math.max(0, placeOf(blocks, here()).block)); }, get rests() { return !whole && placeOf(blocks, here()).rests; },
    change(next) { if (over || !turn) return; wish = { ...wish, ...next }; clearTimeout(due); due = setTimeout(turned, CALM); }, get coming() { if (coming && here() >= coming.at - 1e-3) coming = null; return coming; }, get going() { return !over; }, get waiting() { return !over && t0 === null; } };
}
/** The instruments of a list of events; two parts of one instrument are one player. */
function side(events) { const l = []; for (const e of events) if (e.voice !== undefined) l[e.voice] ??= { id: e.id, hand: 'both' }; return l.length ? Array.from(l, v => v ?? { id: '', hand: 'both' }) : [...new Set(events.map(e => e.id))].map(id => ({ id, hand: 'both' })); }
