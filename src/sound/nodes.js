// What only parts of the browser can make, such as a synthesizer, as samples. An OfflineAudioContext makes them in the background: it opens no sound card.
import { hz } from '../core/music.js';
import { recipes } from './recipes.js';

export const RATE = 48000 /* what Android itself has, so nobody has to convert it */;
const LEAD = 480 /* samples: a recipe wants to know of its note some milliseconds before */, ends = new WeakMap();

/** What a recipe does after the key: { rings: it goes on until it is over, like a drum, left: seconds until it is quiet }. s: what data/sounds.json says about it. */
export function after(s, { note, force }) {
  if (ends.has(s)) return ends.get(s); const [a, b] = [.06, 1].map(when => { const c = new OfflineAudioContext(2, 1, RATE), at = LEAD / RATE; return recipes[s.recipe](c, c.destination, { note, hz: hz(note), at, force, ...s.with })(at + when) || 0; }), r = { rings: a - b > .1, left: Math.max(.05, a - b > .1 ? a : b) }; ends.set(s, r); return r;
}
/**
 * The notes of synthesizers, in the order of time. Under a slur a note begins before the last one ends, and an instrument with one voice slides there. So these notes are made together: the first one has the others in `then`, with `at` in seconds after it.
 */
export function bound(notes) {
  const out = [], lines = new Map(); for (const e of notes) { const line = lines.get(e.voice), last = line?.at(-1); if (last?.slur && last.id === e.id && !last.cut && !e.cut && !last.off === !e.off && e.at > last.at && e.at < last.at + last.dur) line.push(e); else { lines.set(e.voice, [e]); out.push(lines.get(e.voice)); } }
  return out.map(([e, ...more]) => (more[0] ? { ...e, then: more.map(({ note, bend, force, dur, at }) => ({ note, bend, force, dur: dur ?? 1, at: at - e.at })) } : e));
}
/** A note of a recipe: [left, right], or one side when both are the same. dur: null for a key that is still down, and then secs: how much of the note. then: see bound(). */
export async function offline(s, { note, force, bend = 0, dur = null, then = [] }, secs = 1) {
  const guess = after(s, { note, force }).left + .05, long = Math.max(dur ?? 0, ...then.map(n => n.at + n.dur)), key = (c, { note, bend = 0, force, at = 0 }) => { const end = recipes[s.recipe](c, c.destination, { note, hz: hz(note + bend), at: at + LEAD / RATE, force, ...s.with }); return when => end(when + LEAD / RATE); };
  const make = secs => { const c = new OfflineAudioContext(2, Math.ceil(secs * RATE) + LEAD, RATE), end = key(c, { note, bend, force }); return [c, when => then.reduce((_, n) => key(c, n)(n.at + n.dur), end(when))]; }; let [c, end] = make(dur == null ? secs : long + guess);
  if (dur == null) { if (secs > 40) end(secs - 1); /* nobody holds a key so long */ } else { const left = end(dur) || .5; if (left > guess) { [c, end] = make(long + left + .05); end(dur); } }
  const b = await c.startRendering(), [l, r] = [0, 1].map(i => b.getChannelData(i).subarray(LEAD)); let last = l.length; if (dur != null) while (last > 1 && !l[last - 1] && !r[last - 1]) last--; const same = l.every((v, i) => v === r[i]); return (same ? [l] : [l, r]).map(x => x.slice(0, last));
}
