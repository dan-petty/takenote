// Sorts the finished research on instruments of the world into data/instruments/<group>.json. It can run again when a file changes: an entry that it wrote before gets the new text.
// usage: node tools/world.mjs [FOLDER]   FOLDER: .local/world, with files { items, refs } in the form of docs/DATA.md
// FOLDER/sort/words.json holds what an editor adds: { "id": { "respect": "the words for a visitor", "home": { "region": "..." }, "links": { "earlier": ["..."], "not": ["..."] }, ... } }. A field there comes before the one of the research, and lists of links are added to it. "not": it did not grow out of these, or nobody knows, so they are only relatives: the map draws each "earlier" as a fact. For an instrument that was in the data before, only the links count.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { ROOT, faults } from './check.mjs';

/** What stays in the research: the pose, the sound and the band are work for others, and "respect" is a note there to the authors of this page. */
const OURS = ['posture', 'voice', 'stage', 'respect'];
/** Places that tell the region of a home: the region of the nearest one counts, unless the research names it. [longitude, latitude, ...]. */
const NEAR = {
  'west-africa': [-16, 14, -9, 11, -6, 14, -2, 17, -1.6, 7, 4, 8, 5, 13, 8, 11, 12, 13, 7.5, 6], 'central-africa': [11.5, 4, 11, 0, 15, -4, 14, 12, 18, 5, 19, 0, 24, 5, 25, 0, 22, -6, 13, -9, 18, -12, 25, -10], 'east-africa': [30, -2.5, 32, 1, 37, -1, 39, 9, 38, 14, 45, 5, 35, -6, 39, -7, 47, -19, 31, 8, 33, 14, 42, 12],
  'southern-africa': [28, -13, 31, -18, 34, -14, 35, -19, 26, -24, 17, -22, 19, -33, 31, -29, 28, -26], 'north-africa': [-7, 32, -13, 27, 3, 35, 5, 28, 10, 35, 15, 30, 31, 30, 33, 25, 31, 20, -5, 25], 'west-asia': [35, 32, 36, 35, 44, 33, 39, 22, 45, 15, 55, 22, 51, 25, 29, 40, 35, 39, 41, 39, 45, 40, 44, 42, 51, 35, 58, 36, 53, 29, 59, 30],
  'central-asia': [59, 40, 66, 39, 71, 41, 69, 37, 65, 34, 75, 41, 77, 43, 66, 48, 58, 50, 85, 42, 95, 51, 90, 48, 105, 47, 113, 47, 87, 51, 108, 53], 'south-asia': [67, 25, 70, 31, 72, 34, 77, 29, 73, 19, 77, 11, 80, 7, 80, 16, 85, 20, 88, 23, 91, 25, 85, 28, 91, 30, 78, 34, 90, 27, 94, 26],
  'southeast-asia': [96, 21, 97, 17, 101, 15, 103, 18, 105, 12, 106, 21, 107, 11, 102, 3, 100, 0, 107, -7, 111, -7.5, 115, -8.5, 123, -9, 114, 1, 120, -4, 121, 16, 125, 8, 128, -3, 109, 14], 'east-asia': [116, 40, 104, 30, 109, 34, 114, 23, 121, 31, 121, 24, 102, 25, 127, 37, 127, 40, 136, 35, 140, 36, 141, 43, 128, 26, 126, 45, 109, 25, 112, 40],
  oceania: [133, -13, 137, -12, 145, -37, 151, -33, 122, -26, 143, -6, 147, -3, 160, -9, 167, -16, 166, -21, 178, -18, -175, -21, -172, -14, -149, -17, -157, 21, -109, -27, 175, -39, 172, -43, 158, 7, 145, 14, 171, 7], 'north-america': [-74, 41, -77, 43, -83, 37, -90, 30, -90, 42, -98, 35, -118, 34, -122, 38, -110, 33, -110, 40, -123, 49, -100, 50, -75, 46, -65, 45, -94, 64, -150, 62, -165, 62, -52, 65, -38, 66],
  'central-america-and-caribbean': [-99, 19, -104, 20, -110, 27, -89, 21, -90.5, 15, -86, 13, -84, 10, -80, 9, -82, 23, -75, 20, -77, 18, -72, 18.5, -70, 19, -66, 18, -61, 15, -61, 10.5], 'south-america': [-75, 10, -74, 4, -77, 2, -67, 10, -78, 0, -77, -12, -70, -16, -68, -18, -72, -3, -72, -38, -70, -33, -58, -34, -65, -26, -57, -25, -43, -23, -38, -13, -35, -8, -60, -3, -55, 4, -68, -52],
  'western-europe': [-8, 53, -6, 57, -4, 56, -3, 52, 0, 51.5, 2, 49, -2, 47.5, 1, 44.5, 5, 45, 5, 43.5, 4, 51, 5, 52.5], 'central-europe': [7, 51, 7.5, 47, 8.5, 47, 10, 53.5, 11, 49.5, 12, 48, 12, 51, 13, 52.5, 14, 50, 16, 48, 11.5, 47, 14.5, 46.8, 17, 49, 19, 48.5, 19, 47.5, 21, 47, 17, 52, 19, 50, 21, 52], 'southern-europe': [-9, 39, -8, 43, -4, 40, -2, 43.2, -5, 37, 2, 41, 3, 39.5, 9, 42, 9, 40, 9, 45, 11, 44, 12.5, 42, 14.5, 41, 14, 37.5, 15, 45, 16, 44, 19, 43, 20, 41, 21, 44, 22, 38, 24, 38, 25, 35, 22, 41.5, 25, 42.5, 33, 35],
  'eastern-europe': [24, 46, 26, 44.5, 28, 47, 24, 50, 31, 50, 34, 49.5, 36, 46, 28, 54, 38, 56, 30, 60, 45, 48, 45, 58, 50, 54, 56, 56, 40, 64, 60, 60], 'northern-europe': [10, 56, 10, 60, 7, 61, 12.5, 56, 15, 59, 18, 60, 20, 65, 25, 69, 25, 60.5, 25, 64, 30, 61.5, 25, 59, 25, 57, 24, 55.5, -20, 64, -7, 62],
};
const rad = Math.PI / 180, cosine = ([a, b], [c, d]) => Math.sin(b * rad) * Math.sin(d * rad) + Math.cos(b * rad) * Math.cos(d * rad) * Math.cos((a - c) * rad);
/** The region of a point of the earth. */
export const regionAt = at => { let best = -2, id; for (const [r, l] of Object.entries(NEAR)) for (let i = 0; i < l.length; i += 2) { const c = cosine(at, [l[i], l[i + 1]]); if (c > best) [best, id] = [c, r]; } return id; };
/** The same page with another ending is the same source. */
const plain = url => url.replace(/^http:/, 'https:').replace(/#.*$/, '').replace(/\/$/, '');
/** Every place of an entry that names a source: [the object, its key]. */
function* cites(x) { for (const o of [x.range, x.home, x.tones, ...(x.sizes || []), ...(x.quirks || []), ...(x.hear || [])]) if (o && Number.isInteger(o.ref)) yield [o, 'ref']; for (const i of (x.refs || []).keys()) yield [x.refs, i]; }

/** Links that an editor adds. not: these are no ancestors, only relatives. What an instrument grew out of is not also a relative. */
export const link = (x, { not = [], ...more } = {}) => { for (const [k, l] of Object.entries({ ...more, relatives: [...(more.relatives || []), ...not] })) x.links[k] = [...new Set([...(x.links[k] || []), ...l])]; x.links.earlier = x.links.earlier.filter(i => !not.includes(i)); x.links.relatives = x.links.relatives.filter(i => !x.links.earlier.includes(i)); return x; };
/** One entry as the page needs it. words: what the editor adds. Returns { x, notes }: the entry and what somebody should look at. */
export function entry(raw, words = {}) {
  const x = structuredClone(raw), notes = [], mine = structuredClone(words); if (raw.respect && !('respect' in mine)) notes.push(`"respect" is a note to the authors: write the words for a visitor in sort/words.json. It says: ${raw.respect}`); for (const k of OURS) delete x[k];
  const { home, links, ...rest } = mine; Object.assign(x, rest); if (home) x.home = { ...x.home, ...home }; link(x, links);
  if (x.home && !x.home.region) { x.home = { region: regionAt(x.home.at), ...x.home }; notes.push(`region by its place: ${x.home.region} (${x.home.place})`); } if (x.home) x.home.at = x.home.at.map(v => Math.round(v * 100) / 100); x.respect ??= null;
  if (x.tones) { const l = x.tones.notes.map(([n, c]) => { const p = Math.round((n + c / 100) * 100) / 100, key = Math.round(p); return [key, Math.round((p - key) * 100)]; }), one = new Map(l.map(n => [String(n), n])); x.tones.notes = [...one.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]); } /* the key that is nearest, with the rest in cents */ if (x.own && !x.own.length) delete x.own; if (typeof x.also?.other === 'string') x.also.other = x.also.other.split(/,\s*/); return { x, notes };
}
/** Puts entries into the file of their group. from: the sources that their numbers mean. Sources that are there already are used again, and all sources get new numbers in the order of the file without those that nobody uses. */
export function put(file, list) {
  const items = [...file.items], pool = [...file.refs], where = new Map(pool.map((r, i) => [plain(r.url), i])), add = r => { const k = plain(r.url); if (!where.has(k)) where.set(k, pool.push(r) - 1); return where.get(k); };
  for (const { x, from } of list) { const y = structuredClone(x); for (const [o, k] of cites(y)) { const r = from[o[k]]; if (!r) throw new Error(`${x.id}: there is no source ${o[k]}`); o[k] = add(r); } y.refs = [...new Set([...y.refs, ...[...cites(y)].filter(([o]) => o !== y.refs).map(([o, k]) => o[k])])]; const i = items.findIndex(z => z.id === y.id); if (i < 0) items.push(y); else items[i] = y; }
  const fresh = structuredClone(items), used = [...new Set(fresh.flatMap(x => [...cites(x)].map(([o, k]) => o[k])))].sort((a, b) => a - b), no = new Map(used.map((r, i) => [r, i])); for (const x of fresh) for (const [o, k] of cites(x)) o[k] = no.get(o[k]); return { ...file, items: fresh, refs: used.map(r => pool[r]) };
}
/** Links to an instrument that is not there are left out, and named. */
export function unknown(files) { const ids = new Set(files.flatMap(f => f.items.map(x => x.id))), out = []; for (const f of files) for (const x of f.items) for (const k in x.links) x.links[k] = x.links[k].filter(i => (ids.has(i) && i !== x.id) || void out.push(`${x.id}: links.${k} names ${i}`)); return out; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const from = path.resolve(process.argv[2] || path.join(ROOT, '.local/world')), json = (f, or) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : or), DATA = path.join(ROOT, 'data/instruments'), LIST = path.join(from, 'sort/written.json'), words = json(path.join(from, 'sort/words.json'), {}), written = json(LIST, {}), log = [];
  const parts = fs.readdirSync(from).filter(f => f.endsWith('.json')).sort().map(f => ({ name: f, ...json(path.join(from, f)) })).filter(p => p.items) /* not a report about them */, files = new Map(fs.readdirSync(DATA).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), json(path.join(DATA, f))])), there = new Map([...files.values()].flatMap(f => f.items.map(x => [x.id, f.group]))), jobs = new Map(), now = {};
  for (const p of parts) for (const raw of p.items) {
    if (now[raw.id]) { log.push(`${p.name}: ${raw.id} is also in ${now[raw.id].file}, and the first one stays`); continue; } if (there.has(raw.id) && !written[raw.id]) { log.push(`${p.name}: ${raw.id} was in the data before this research, and it stays as it is`); continue; } if (!files.has(raw.group)) { log.push(`${p.name}: ${raw.id} has the unknown group ${raw.group}`); continue; }
    const { x, notes } = entry(raw, words[raw.id]); for (const n of notes) log.push(`${raw.id}: ${n}`); now[raw.id] = { file: p.name, group: raw.group }; if (!jobs.has(raw.group)) jobs.set(raw.group, []); jobs.get(raw.group).push({ x, from: p.refs });
  }
  for (const [id, w] of Object.entries(written)) if (now[id]?.group !== w.group) files.get(w.group).items = files.get(w.group).items.filter(x => x.id !== id); // it has gone, or it stands in another group now
  for (const [g, f] of files) { const next = put(f, jobs.get(g) || []); for (const x of next.items) if (!now[x.id] && words[x.id]) link(x, words[x.id].links); files.set(g, next); } log.push(...unknown([...files.values()]).map(l => `${l}, and there is no such instrument`));
  const ids = new Set([...files.values()].flatMap(f => f.items.map(x => x.id))), bad = [...files.values()].flatMap(f => faults(f, ids)).filter(l => now[l.split(':')[0]]); for (const [g, f] of files) fs.writeFileSync(path.join(DATA, `${g}.json`), `${JSON.stringify(f, null, 2)}\n`);
  fs.mkdirSync(path.dirname(LIST), { recursive: true }); fs.writeFileSync(LIST, JSON.stringify(now, null, 1)); for (const l of log) console.log(l); for (const l of bad) console.log(`FAULT ${l}`); console.log(`${parts.length} files, ${Object.keys(now).length} instruments, ${bad.length} faults`);
}
