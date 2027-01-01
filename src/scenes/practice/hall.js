// The ensemble of a piece in its seats, for the room Conduct: the musicians of scenes/stage.js without the text of that page.
// A phone needs more than two seconds to build all of them. So they come one after the other, and the page answers in between.
import { smalls } from '../../instruments/small/index.js';
import { company, drawn } from '../stage.js';
/** The page can draw and answer now. */
export const breath = () => new Promise(r => setTimeout(r));
/** Gets the musicians ready, one kind after the other. models: those that are ready already; what comes is put there. goes(): false stops it, because the music has begun. The first one is always there, so that a choir finds a row to stand behind. */
export async function invite(kit, e, models, goes = () => true) {
  const list = await smalls(e.players.map(p => p.inst)), [first] = e.players; for (const p of e.players) { if (!goes()) return; company(kit, list, { ...e, players: p === first ? [p] : [first, p], podium: p === first && e.podium }, models); await breath(); }
}
/** All in their seats, as drawn() of scenes/stage.js gives them. */
export async function hall(kit, lib, e, models) { await invite(kit, e, models); return drawn(kit, lib, await smalls(e.players.map(p => p.inst)), e, models); }
