// Plays a list of notes by the clock of the sound card, for the scores and for the stage.

/**
 * Plays events: { id, note, start, dur, force }, times in seconds. The clock of the sound card says what time it is, so that the notes stay exact when the page is slow.
 * The player mixes the notes ahead of time into one sound, see ahead.js: then forty voices cost a phone no more than one. What it cannot mix, and all notes of a sound without ahead(), it gets one by one shortly before their time, never more than a second ahead.
 * from: where to begin. speed: 2 is twice as fast. on(event), off(event): the visitor hears the note begin and end now. end(): the last note is over. hears(event): false for a note that is silent and still seen.
 * Returns { stop(), time(), going, waiting }. First the recordings load and the first seconds are mixed; until then time() stands at the start.
 */
export function perform(events, sound, { from = 0, speed = 1, on, off, end, hears = () => true, ahead = .5, step = 40, patience = 6000 } = {}) {
  const ctx = sound.wake(), list = events.filter(e => e.start + (e.dur || 0) > from + .02).sort((a, b) => a.start - b.start), last = Math.max(from, ...list.map(e => e.start + (e.dur || 0))), playing = new Set(), voices = new Set();
  let t0 = null, live = list.filter(hears), tape = null, sent = 0, begun = 0, timer = null, over = false; const heard = () => ctx.currentTime - (ctx.outputLatency || 0), raw = clock => (t0 === null ? from : from + (clock - t0) * speed), at = clock => Math.max(from, raw(clock)); // wireless headphones are late: the drawing waits for them
  const beat = () => {
    if (over) return; const now = raw(ctx.currentTime), seen = at(heard());
    for (; sent < live.length && live[sent].start < now + Math.min(.95, ahead) * speed; sent++) { const e = live[sent], begins = Math.max(from, e.start), late = Math.max(0, Math.max(now, begins) - e.start), left = (e.dur ?? 0) - late; if (late > .05 && left < .08) continue; const v = sound.play(e.id, e.note, { at: Math.max(0, begins - now) / speed, dur: e.dur == null ? null : left / speed, force: e.force }); voices.add(v); if (v && 'ended' in v) for (const o of voices) if (o.ended) voices.delete(o); }
    for (const e of playing) if (e.start + (e.dur || 0) <= seen) { playing.delete(e); off?.(e); }
    for (; begun < list.length && list[begun].start <= seen; begun++) { const e = list[begun]; if (e.start + (e.dur || 0) > seen || !e.dur) { playing.add(e); on?.(e); } }
    if (seen >= last) { halt(); end?.(); }
  };
  const halt = () => { over = true; clearInterval(timer); for (const e of playing) off?.(e); playing.clear(); };
  /** Gives the player what it can mix, and keeps the rest for beat(). A note that has sounded already before `from` is only as long as what is left of it. */
  const mix = async () => {
    const notes = live.map(e => { const begins = Math.max(from, e.start); return { e, id: e.id, note: e.note, force: e.force, at: (begins - from) / speed, dur: e.dur == null ? null : (e.start + e.dur - begins) / speed }; }).filter(n => n.at > 0 || n.dur == null || n.dur * speed >= .08 || n.e.start >= from - .05);
    const t = await sound.ahead(notes); if (over) return t.stop(); tape = t; live = t.rest.map(n => n.e);
  };
  const all = Promise.allSettled([...new Set(list.map(e => e.id))].map(id => sound.ready?.(id))), wait = new Promise(r => { all.wait = setTimeout(r, patience); }); // a recording that does not come must not hold up the others
  Promise.race([all, wait]).then(() => { clearTimeout(all.wait); if (!over && sound.ahead) return mix().catch(e => console.warn(e.message)); }).then(() => { if (over) return; t0 = ctx.currentTime + .08; tape?.start(t0); timer = setInterval(beat, step); beat(); });
  return { stop() { if (over) return; halt(); tape?.stop(); for (const v of voices) v?.stop?.(); sound.silence?.(); /* a note that was handed over with its length has no end before its time: only this ends a long one at once */ }, time: () => at(heard()), get going() { return !over; }, get waiting() { return !over && t0 === null; } };
}
