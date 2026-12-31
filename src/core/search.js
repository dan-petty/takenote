// Finds things by name in data/search.json: one list of [arg, name, more words, other names, inner names] for each kind. tools/search.mjs writes the file.
import { slug } from './doors.js';
/** Lower case, without accents and signs: "Flügel" is found with "flugel", and "Jew's harp" with "jews harp". */
export const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\p{L})['\u2019]s\b/gu, '$1s').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const entry = (kind, scene, arg, name, more, also, n) => ({ kind, scene, arg, name, more, n, a: [name, ...also, ...(/\p{L}-\p{L}/u.test(name) ? [name.replace(/(\p{L})-(?=\p{L})/gu, '$1')] : [])].map(s => ` ${plain(s)}`), b: ` ${plain(more)}` });
/**
 * Makes the list ready for find(). also: other names of the thing. "Hi-hat" is found as "hihat" too.
 * words: more words for each thing of a kind.
 * The inner names are the parts of a model and the music for an instrument. They stand in the file without an address, because it follows from the thing around them: part: true makes workshop:violin-sound-post.
 */
export const prepare = kinds => kinds.flatMap((k, n) => k.items.flatMap(([arg, name, more = '', also = [], inner = []]) => [entry(k.name, k.scene, arg, name, `${more} ${k.words || ''}`, also, n), ...inner.map(t => ({ ...entry(`${k.inner}: ${name}`, k.scene, k.part ? `${arg}-${slug(t)}` : arg, t, name, [], kinds.length + n), inner: true }))]));
/** How well a thing fits: 0 for the same name, then a name that begins with the words, one that has them inside, other names, each word somewhere in a name, then the other words with all of it in one place, and last each word anywhere, where a whole name counts most. -1: not at all. */
function rank(x, all, words) {
  const has = a => (a.startsWith(` ${all}`) ? 1 : a.includes(` ${all}`) ? 2 : 9), [name, ...also] = x.a; if (x.a.includes(` ${all}`)) return x.inner ? 2 : 0; // "bell" is a bell first, and then the part of an oboe
  const best = Math.min(has(name), ...also.map(a => 2 + has(a))); if (best < 9) return x.inner ? Math.max(best, 2) : best; // the word "piano" asks for an instrument first, and then for a piano concerto
  if (x.a.some(a => words.every(w => a.includes(` ${w}`)))) return 5; if (x.b.includes(` ${all}`)) return 6; const far = words.map(w => (x.a.includes(` ${w}`) ? 0 : x.a.some(a => a.includes(` ${w}`)) ? .5 : x.b.includes(` ${w}`) ? 1 : 99)).reduce((s, n) => s + n, 0) / words.length; return far > 1 ? -1 : 6 + far * .4; // "guitar lessons": the guitar comes before a fuzz pedal, whose other words name a guitar
}
/** Words that say nothing about a thing: "how to hold a violin", "I am too old". */
const bare = all => all.split(' ').filter(w => !/^(a|an|the|i|am|my)$/.test(w)).join(' ');
/** One of a thing: "violins" asks for the violin. */
const single = w => (w.length < 4 || /(ss|us|is)$/.test(w) ? w : w.replace(/ies$/, 'y').replace(/(?<=ch|sh|x)es$|s$/, ''));
/** The best things for some words. Each word must be the start of a word of the thing. Between equal ones the order of the kinds decides, then the name itself comes before another name of a thing (a sackbut is also called a trombone), and then the shorter one. */
export function find(list, text, most = 12) {
  const all = plain(text); if (!all) return []; const forms = [...new Set([all, all.split(' ').map(single).join(' '), bare(all)])].filter(Boolean), best = x => Math.min(...forms.map((f, i) => { const r = rank(x, f, f.split(' ')); return r < 0 ? 99 : r + i / 2; }));
  return list.map(x => [best(x), x]).filter(([r]) => r < 99).sort(([r, x], [s, y]) => r - s || x.n - y.n || (y.a[0] === ` ${all}`) - (x.a[0] === ` ${all}`) || x.name.length - y.name.length).slice(0, most).map(([, x]) => x);
}
/** How many letters are wrong, missing, too many or in the wrong order between two words. More than `most` is 9. */
export function slips(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return 9; let old, row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]), old && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? old[j - 2] + 1 : 9); old = row; row = next; }
  return row[b.length] > most ? 9 : row[b.length];
}
/** The things with almost this name, when find() has no answer: "saxaphone", or "kettle drum" for a kettledrum. In a word of seven letters or more two may be wrong, in a shorter one one, and the last word can still be on its way. */
export function close(list, text, most = 6) {
  const all = plain(text), words = all.split(' '), whole = words.join(''); if (whole.length < 4) return []; const may = w => (w.length < 4 ? 0 : w.length < 7 ? 1 : 2), near = (w, v) => Math.min(slips(w, v, may(w)), slips(w, v.slice(0, w.length), may(w)) + .5);
  const far = x => Math.min(...x.a.map((a, i) => { const names = a.trim().split(' '); return (i && .1) /* its own name comes before another name of a thing */ + Math.min(near(whole, names.join('')), words.reduce((s, w) => s + Math.min(...names.map(v => near(w, v))), 0)); }));
  return list.map(x => [far(x), x]).filter(([d]) => d < 9).sort(([d, x], [e, y]) => d - e || x.n - y.n || x.name.length - y.name.length).slice(0, most).map(([, x]) => x);
}
