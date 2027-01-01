// How late a visitor taps when he taps exactly with a sound of this page: the delay of his device that no browser tells, less the moment by which people tap before a click. One value for the whole page, and it stays on this device.
// scenes/practice/measure.js finds it, before the first exercise that compares the moment of a finger with the moment of a sound.
import { kept } from './kept.js';
/** Seconds that a value can have. Nobody taps so far ahead of a click, and more no headphones have. OWN: so far the judge of a rhythm moves away from it, see timing.js. */
export const LEAST = -.2, MOST = .5; const OWN = .2, within = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
/**
 * store: where the values stay. before: what the reading game has kept in an older version of this page. Returns a function that gives the delay for a player of sounds: an <audio> element and a sound card have other delays, so each way has its own value.
 * asks: the measurement comes before the exercise. known: there is a value. by: it, or 0. own: what the judge has learned since then, beside `by`, or undefined. late: so much later than the browser says one hears a sound, for all that one sees with it and for the players who follow a hand; never less than nothing, because who taps early hears no sooner.
 * set(by): the visitor has measured it. learn(own): from the judge. skip(): he goes on without it, and in this visit nobody asks again.
 */
export function delays(store = kept('takenote-delay'), before = kept('takenote-read')) {
  let all = null, skipped = false;
  const read = off => { const out = {}, now = store.get(); for (const way of ['file', 'live']) { const v = now[way], o = way === 'file' ? off : 0; if (within(v?.by, LEAST + o, MOST + o)) out[way] = { by: v.by, own: within(v.own, -OWN, OWN) ? v.own : 0 }; } return out; };
  return sound => {
    const way = sound.tone ? 'file' : 'live', off = (sound.tone && sound.delay) || 0 /* what is kept for an element counts from its clock as the browser tells it, and `by` from the clock that the page has put right, see lateness() in sound/way.js: so a value from before that stays right */, save = v => { all = { ...all, [way]: v }; store.set(all); };
    if (!all) { all = read(off); const { delay, own } = before.get(); if (!all.file && !all.live && within(delay, LEAST + off, MOST + off)) save({ by: delay, own: within(own, -OWN, OWN) ? own : 0 }); }
    return {
      get known() { return all[way]?.by !== undefined; }, get asks() { return !this.known && !skipped; }, get by() { return this.known ? all[way].by - off : 0; }, get own() { return all[way]?.own; }, get late() { return Math.max(0, this.by + (this.own ?? 0)); },
      set(by) { save({ by: +(Math.min(MOST, Math.max(LEAST, by)) + off).toFixed(3), own: 0 }); }, learn(own) { save({ ...all[way], own: +own.toFixed(3) }); }, skip() { skipped = true; },
    };
  };
}
/** The delay for this page. */
export const delayOn = delays();
