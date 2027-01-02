// Where the players of a piece sit, for the ear: from left to right, near or far, how many there are, and in what room. No browser code, so that node can test it.
import { bandstand } from '../core/bandstand.js';
import { seating } from '../core/seating.js';
import { SIDE } from './sides.js';

/** The recordings of strings that a finger plucks: of one player, and of a section. */
const PLUCKED = { violin: ['violin-pizzicato', 'violins-pizzicato'], cello: ['cello-pizzicato', 'cellos-pizzicato'], 'double-bass': ['double-bass-pizzicato', 'double-bass-pizzicato'] };
/** The sound of a note of a score: the name of its instrument in data/sounds.json, or that of the plucked string, or the other sound that the score asks for, as of a harmonica that plays through an amplifier. place: from placesOf(). A viola has no recording of its plucked strings, so it bows. */
export const soundOf = (e, place) => e.sound ?? ((e.pluck && PLUCKED[e.id]?.[+((place?.of(e.voice).players ?? 1) > 2)]) || e.id);

/** The room of each kind of ensemble in data/ensembles.json. */
const ROOM = { chamber: 'chamber', opera: 'theater', orchestra: 'hall', church: 'church', band: 'air', jazz: 'club', rock: 'studio', electronic: 'studio', studio: 'studio' };
const ELECTRIC = /electric|^t[br]-\d|minimoog|synth|workstation|sampler|vocoder|dx7|drum-kit|fairlight|prophet|jupiter/, STRUCK = /drum|timpani|cymbal|tambourine|triangle|castanets|tam-tam|tabla|cowbell|roto-toms/, CROWD = /^(violin|viola|cello|double-bass)$/;

/** The room of one player, as in stood() of core/seating.js. The ear does not need the true size of each instrument. */
const CHAIR = { tool: [], body: [-.4, .4].flatMap(x => [0, 1.4].flatMap(y => [-.5, .5].map(z => [x, y, z]))) };

/** The room of a list of instruments without an ensemble. */
export function roomOf(ids) { const n = new Set(ids).size; return ids.some(i => ELECTRIC.test(i)) ? 'studio' : ids.some(i => /^(pipe-organ|choir|church-bell)$/.test(i)) ? 'church' : n > 5 ? 'hall' : 'chamber'; }
/**
 * voices: [{ id, hand }], the parts from the top of the score to its end. ensemble: an entry of data/ensembles.json that plays the piece, or nothing.
 * Returns { room, steady, of(voice) }. steady: drums alone and machines keep the beat exactly, see express.js. of: { pan: -1 left to 1 right, far: 0 in front to 1 at the back, players: how many play this part, spread: how far apart they sit }. These are the seats on the stage, and nobody sits farther out than SIDE. When they play, the mixer moves them into balance, see sides.js.
 */
export function placesOf(voices, ensemble = null) {
  const hands = new Map(), who = voices.map((v, i) => (!v.hand ? i : hands.has(v.id) ? hands.get(v.id) : (hands.set(v.id, i), i))) /* two hands are one player */, parts = [...new Set(who)], ids = parts.map(i => voices[i].id), groups = ensemble?.players ?? [], many = new Set(ids).size > 7, seen = new Map();
  const plays = ids.map(id => { const own = groups.flatMap((g, i) => (g.inst === id ? [i] : [])), k = seen.get(id) || 0; seen.set(id, k + 1); return own.length ? own[Math.min(k, own.length - 1)] : -1; }), room = ROOM[ensemble?.kind] ?? roomOf(ids), alone = { pan: 0, far: .2, players: 1, spread: 0 };
  let list; if (!groups.length && ids.length < 6 && !ids.some(i => ELECTRIC.test(i))) list = ids.map((_, k) => (ids.length < 2 ? alone : { ...alone, pan: SIDE * .65 * (2 * k / (ids.length - 1) - 1), far: .1 + .2 * (1 - Math.abs(2 * k / (ids.length - 1) - 1)) })); // side by side, in the order of the score
  else {
    // The groups of the stage, and after them the parts that no group plays: in a large orchestra eight players for each part of the strings, and one for all others.
    const all = groups.map(g => ({ inst: g.inst, n: Math.min(g.n, 24) })), at = plays.map((g, i) => (g < 0 ? all.push({ inst: ids[i], n: many && !groups.length && CROWD.test(ids[i]) ? 8 : 1 }) - 1 : g)), band = /^(jazz|rock|electronic|studio)$/.test(ensemble?.kind);
    const seats = (band ? bandstand : seating)(all, () => CHAIR).seats.map(l => l.sort((a, b) => Math.atan2(a.x, 1 - a.z) - Math.atan2(b.x, 1 - b.z))), flat = seats.flat(), wide = Math.max(1, ...flat.map(s => Math.abs(s.x))), front = Math.max(...flat.map(s => s.z)), deep = Math.max(3, front - Math.min(...flat.map(s => s.z)));
    list = at.map((g, i) => {
      const same = at.flatMap((q, j) => (q === g ? [j] : [])), k = same.indexOf(i), s = seats[g], a = Math.min(s.length - 1, Math.floor(k * s.length / same.length)), own = s.slice(a, Math.max(a + 1, Math.floor((k + 1) * s.length / same.length))), xs = own.map(q => q.x), mid = f => own.reduce((sum, q) => sum + f(q), 0) / own.length;
      const pan = SIDE * mid(q => q.x) / wide; return { pan, far: Math.min(1, Math.max(0, (front - mid(q => q.z)) / deep)), players: Math.max(1, Math.round((groups[g]?.n ?? all[g].n) / same.length)), spread: Math.min(SIDE - Math.abs(pan), SIDE * (Math.max(...xs) - Math.min(...xs)) / wide / 2) };
    });
  }
  return { room, steady: room === 'studio' || ids.every(i => STRUCK.test(i)), of: v => list[parts.indexOf(who[v])] ?? alone };
}
