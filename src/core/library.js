// The library of instruments: data/instruments/*.json as one graph. A relation that one side states is known to both sides.
import { AGES, eraOf, yearText } from './ages.js';
export const GROUPS = ['bowed', 'plucked', 'keyboards', 'flutes-and-oboes', 'clarinets-and-saxophones', 'brass', 'tuned-percussion', 'drums-and-effects', 'electric', 'electronic', 'voice'];
/** The regional instruments of the world, a third of all, stand in files of their own. The first page does not wait for them, and only a page that shows them asks for them. */
export const WORLD = GROUPS.filter(g => g !== 'keyboards' && g !== 'voice').map(g => `world-${g}`);
export const SECTIONS = [['strings', 'Strings'], ['keyboards', 'Keyboards'], ['winds', 'Woodwinds'], ['brass', 'Brass'], ['percussion', 'Percussion'], ['electronic', 'Electric'], ['voice', 'Voices']];
const OTHER = { earlier: 'later', later: 'earlier', relatives: 'relatives' };
/** The names in the language of the players, without what an English reader knows already: "mvet (say mvet)" beside the name Mvet. */
const same = (a, b) => a?.toLowerCase() === b.toLowerCase(), own = x => (x.own || []).map(o => (same(o.say, o.text) ? { ...o, say: null } : o)).filter(o => o.say || !same(o.text, x.name));
/** "about 1530 to now" or "1817 to about 1900, again since 1965". */
export const span = x => `${x.about ? 'about ' : ''}${yearText(x.from)} to ${x.to ? yearText(x.to) : 'now'}${x.back ? `, again since ${x.back}` : ''}`;
/** The name of its period, or nothing: the first three are times of the music of Europe, and neither a gong of Java nor a water drum of the Haudenosaunee was ever Baroque. */
export const period = x => (x.era > 3 || /europe/.test(x.home?.region) ? `${AGES[x.era - 1].name}. ` : '');
/** The instruments that have no sound, as a Set. sound: the player. */
export const mutes = async (all, sound) => new Set((await Promise.all(all.map(async x => !await sound.about(x.id) && x))).filter(Boolean));
/** What a page says about an instrument that has no sound: { text, ref }. ref: where one can hear or see its players. */
export const unheard = x => x.silent || { text: 'We have no sound of it yet.' };

/** Joins the files. files: [{ group, items, refs, world: true for those of WORLD }]. Returns a Map id -> item with era, refs as objects, and rel: { earlier, later, relatives }. */
export function join(files) {
  const all = new Map(), source = (d, o) => ({ ...o, ref: d.refs[o.ref], ...(o.more != null && { more: d.refs[o.more] }) });
  for (const d of files) for (const x of d.items) all.set(x.id, { ...x, world: !!d.world, era: eraOf(x.from), range: x.range && source(d, x.range), own: own(x), home: x.home && source(d, x.home), tones: x.tones && source(d, x.tones), silent: x.silent && source(d, x.silent), respect: x.respect && source(d, x.respect), sizes: (x.sizes || []).map(s => source(d, s)), quirks: x.quirks.map(q => source(d, q)), hear: (x.hear || []).map(h => source(d, h)), refs: x.refs.map(i => d.refs[i]).filter(Boolean), rel: { earlier: new Set(), later: new Set(), relatives: new Set() } });
  const links = [...all.values()].flatMap(x => Object.entries(x.links).flatMap(([k, list]) => list.map(i => [x, k, all.get(i)]))).filter(([x, k, y]) => y && y !== x && OTHER[k]);
  for (const [x, k, y] of links) x.rel[k].add(y); for (const [x, k, y] of links) y.rel[OTHER[k]].add(x); // what the item says itself comes first
  for (const { rel } of all.values()) for (const y of [...rel.earlier, ...rel.later]) rel.relatives.delete(y); // each instrument stands in one row only
  for (const x of all.values()) for (const k in x.rel) { x.rel[k] = [...x.rel[k]]; if (k !== 'relatives') x.rel[k].sort((a, b) => a.from - b.from); }
  return all;
}
/** All instruments that are there so far, for the names behind doors. */
export let known = new Map();
const libs = new Map(), read = (data, files) => { const n = files.length; if (!libs.has(n)) libs.set(n, Promise.all(files.map(f => data(`instruments/${f}`).catch(e => (console.warn(e.message), libs.delete(n), { items: [], refs: [] })))).then(join).then(l => { if (l.size > known.size) known = l; return l; })); return libs.get(n); };
/** data: reads a file of data/. ids: only these must be there, so that a page of an orchestra does not wait for the files of the world. A group that does not load is left out with a warning, and the next call asks for it again. */
export async function library(data, ids) { const near = ids && await read(data, GROUPS); return near && ids.every(i => near.has(i)) ? near : read(data, [...GROUPS, ...WORLD]); }
