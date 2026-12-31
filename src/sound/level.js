// How loud notes are together. The limiter at the end of the player should have nothing to do: when it works, it turns the music down for a moment after each loud note, and one hears that.
import { heard } from './player.js';
/** The loudness follows this power of the force, see heard(). A sound that is calculated has no recording to look at: LIKE is about the height of a recorded one. */
const POWER = 1.4, LIKE = .3, STEP = .05, tops = new WeakMap();
const topOf = b => { let t = tops.get(b); if (t === undefined) { t = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) t = Math.max(t, Math.abs(v)); tops.set(b, t); } return t; };
/** The highest point of a note as it leaves the player, before the volume of the page. s: what Player.ready() gives. */
export const peak = (s, note, force) => { const h = s?.files?.list && heard(s, note, force); return h ? topOf(h.near.buffer) * h.loud : LIKE * force ** POWER; };
/** How high many notes are together, beside the root of the sum of their squares. Up to four notes can add up fully, and so they count here. */
const TOGETHER = 2;
/** The factor for the force of all the notes with which they stay below `most` together, and 1 when they do so already. So their balance stays. notes: [{ s, note, force, at, dur }], at and dur in seconds. */
export function softer(notes, most) {
  const sums = new Map(); let high = 0;
  for (const { s, note, force, at = 0, dur } of notes) { const p = peak(s, note, force); for (let k = Math.floor(at / STEP), end = Math.max(k + 1, (at + (dur ?? 1) + .1) / STEP); k < end; k++) { const m = sums.get(k) || [0, 0]; m[0] += p; m[1] += p * p; sums.set(k, m); high = Math.max(high, Math.min(m[0], TOGETHER * Math.sqrt(m[1]))); } }
  return high > most ? (most / high) ** (1 / POWER) : 1;
}
