// Who plays now, for the color of sound on the players, on the Stage and in Conduct. A light that goes out between two quick notes flashes, and when all play together the whole picture flashes with them: at the end of the Ninth Symphony that was five times in a second. So each group keeps its light for a moment after its last note.
import { calm } from './calm.js';
/** Seconds that a light stays. REST: so long that no light comes back twice in a second, and longer than one beat of a quick march: with less, 79 strings went dark for one picture before each second beat of the Mountain King. CALM: with "No flashing" it goes with the phrases of the music and no longer with the beat. */
export const REST = .45, CALM = 1.5;
/** turn(thing, by): a note of it begins (1) or ends (-1). see(draw): call it in each picture; it calls draw(list) only when the list of those with light is another one. clear(): silence at once. clock: seconds. */
export function glow(clock = () => performance.now() / 1000) {
  const on = new Map(), rests = new Map(); let shown = new Set(); // how many of its notes sound, and when the last one ended
  return {
    turn(thing, by) { if (!thing) return; const n = (on.get(thing) || 0) + by; if (n > 0) { on.set(thing, n); rests.delete(thing); } else if (on.delete(thing)) rests.set(thing, clock()); },
    see(draw) { const now = clock(), stays = calm.on ? CALM : REST; for (const [thing, at] of rests) if (now - at >= stays) rests.delete(thing); const list = [...on.keys(), ...rests.keys()]; if (list.length === shown.size && list.every(g => shown.has(g))) return; shown = new Set(list); draw(list); },
    clear() { on.clear(); rests.clear(); },
  };
}
