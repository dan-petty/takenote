// What the tools read: the files of the page as lists. A file that is not there gives an empty list, so that the site can be made while a part of it is still to come.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { GROUPS, WORLD, join } from '../src/core/library.js'; import { catalogue } from '../src/instruments/index.js'; import { find, plain, prepare } from '../src/core/search.js'; import { guide } from '../src/core/play.js';
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const there = f => fs.existsSync(path.join(root, f)), read = f => fs.readFileSync(path.join(root, f), 'utf8'), names = dir => (there(dir) ? fs.readdirSync(path.join(root, dir)).sort() : []);
/** data/<name>.json, or `none` when there is no such file. */
export const json = (name, none) => (there(`data/${name}.json`) ? JSON.parse(read(`data/${name}.json`)) : none);

/** All instruments, as the page has them: Map id -> item. */
export const lib = join([...GROUPS, ...WORLD].map(g => json(`instruments/${g}`, { items: [], refs: [] })));
/** The text between the quotes of a string in a script. A model needs three.js, so a tool cannot import it: it reads the few words that it needs from the text. */
const quoted = (code, key) => { const m = new RegExp(`\\b${key}:\\s*(['"\`])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`, 's').exec(code); return m && m[2].replace(/\\u([0-9a-f]{4})|\\(.)/gi, (_, u, c) => (u ? String.fromCharCode(parseInt(u, 16)) : c)); };
/** The models that come apart and have their file: { id, name, tier, caption, code, parts, refs }. parts: { name: { why, ref, fact } }. */
export const models = catalogue.filter(c => there(`src/instruments/${c.id}.js`)).map(c => { const code = read(`src/instruments/${c.id}.js`), { parts = {}, refs = [] } = json(`parts/${c.id}`, {}); return { ...c, code, caption: quoted(code.slice(Math.max(0, code.indexOf('const meta'))), 'caption') || '', parts, refs }; });
/** How one plays each instrument: Map id -> guide, with the sources themselves in place of their numbers. */
export const guides = new Map(names('data/play').filter(f => f !== 'body.json').flatMap(f => { const file = json(`play/${f.slice(0, -5)}`); return Object.keys(file.items).filter(id => lib.has(id)).map(id => [id, guide(id, file)]); }));
export const ensembles = json('ensembles', { items: [], refs: [] }), sounds = ['sounds', 'sounds-world'].map(f => json(f, { sources: {}, items: {} })).reduce((a, b) => ({ sources: { ...a.sources, ...b.sources }, items: { ...a.items, ...b.items } })), { tours } = json('tours', { tours: [] });

/** The first line of a kind in a score: T is the title, C the composer. */
const line = (abc, k) => new RegExp(`^${k}:\\s*(.*?)\\s*$`, 'm').exec(abc)?.[1] || '';
/** All files of notes as text: { id, name, by, tempo, abc, voices: [{ name, inst }] }. by: the composer, or nothing for a piece that was written for this project. inst: the id of the instrument, if the voice has its name. */
export const scores = names('data/scores').filter(f => f.endsWith('.abc')).map(f => {
  const abc = read(`data/scores/${f}`), voices = [...abc.matchAll(/^V:\S+[^\n]*?\bname="([^"]*)"/gm)].map(m => ({ name: m[1], inst: instrument(m[1])?.id }));
  return { id: f.slice(0, -4), name: line(abc, 'T'), by: line(abc, 'C').replace(/^Written for this .*/, ''), tempo: line(abc, 'Q').replaceAll('"', ''), abc, voices };
});
/** The pieces of the page. Who stands in data/scores/waiting.json is not in this list, and no page, search or link knows it. */
export const pieces = scores.filter(s => json('scores/index').pieces.some(p => p.id === s.id));
/** The instrument of a voice by its name without number, key, hand and role: "Violin II", "Natural horn in E flat" and "Flute (nightingale)", and for two players on one staff "Bassoons" and "Horn 1 and 2 in E". Only a full name counts, so an unknown one stays without a link. */
function instrument(voice) {
  instrument.list ??= prepare([{ name: '', scene: '', items: [...lib.values()].map(x => [x.id, x.name, '', others(x)]) }]);
  const name = voice.replace(/\(.*?\)|,.*$|\bin [A-H]\b.*$|\b(I{1,3}|IV|V|\d+( and \d+)?)\b|\b[Ss]olo\b/g, ' ').trim();
  for (const n of name ? [name, name.replace(/s$/, ''), name.replace(/es$/, '')] : []) { const x = find(instrument.list, n)[0]; if (x?.a.includes(` ${plain(n)}`)) return lib.get(x.arg); }
}
/** All other names of an instrument, in all languages. */
export function others(x) { return [...new Set([...Object.values(x.also || {}).flat(), ...(x.own || []).map(o => o.text)].filter(Boolean))]; }
/** The page of a license that begins with its short name, such as "CC BY 4.0", or null. A credit must lead to it. */
export function licensePage(text) { const m = /^CC(0|( BY(?:-SA)?)) (\d\.\d)/.exec(text || ''); return m && `https://creativecommons.org/${m[2] ? `licenses/${m[2].trim().toLowerCase()}` : 'publicdomain/zero'}/${m[3]}/`; }
