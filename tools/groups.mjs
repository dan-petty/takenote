// Measures the small groups of figures of "Ideas" and "Take part" without a browser: who goes through whom, who is hidden, and which group is too wide for its text. For the person who changes the lines of a group.
// usage: node tools/groups.mjs [start practice ...]      all pages, or only these
import { pairs, seen } from './crowd.mjs'; /* first: it also tells Node where three.js is */ import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), json = f => JSON.parse(fs.readFileSync(path.join(root, `data/ideas/${f}.json`), 'utf8'));
const kit = await import('../src/core/kit.js'), { groups } = await import('../src/instruments/build/groups.js'), { FIELDS } = await import('../src/core/ideas.js'), { figure } = await import('../src/core/groups.js');
/** All groups with their page and their number on it: { page, i, name, lines }. */
export function sets() {
  const take = json('take-part'), own = (page, lines, i = 0, name = '') => ({ page, i, name, lines });
  return [...FIELDS.flatMap(({ id }) => { const f = json(id); return [own(id, f.group), ...f.topics.flatMap(t => t.views.map((v, i) => own(t.id, v.group, i, v.name)))]; }), ...take.ways.map(w => own(w.id, w.group)), ...(take.stay.group ? [own('stay', take.stay.group)] : [])];
}
const shapes = new Map(), shape = async (word, marks) => { const line = `${word} 0 0 0 ${marks}`; if (!shapes.has(line)) { const [g] = await groups(kit, [[line]], true), { array } = kit.paint(g).attributes.position; shapes.set(line, { p: array, own: array.length }); } return shapes.get(line); };
/** The figures of one group as tools/crowd.mjs reads them: the same shape is drawn only once. */
export const figures = lines => Promise.all(lines.map(async name => { const f = figure(name), words = name.trim().split(/\s+/); return { name, m: await shape(words[0], words.slice(1).filter(w => !/^-?[\d.]+$/.test(w)).join(' ')), at: [f.x, 0, f.z, f.turn * Math.PI / 180, 1] }; }));
/** A person sits on the mat, and a book lies on the table: such things touch, and that is right. */
const FLAT = ['mat', 'sheet', 'cushion', 'paper'], rests = l => { const f = figure(l); return f.y > 0 || FLAT.includes(f.word); };
/** The pairs of one group that go through each other: [line, line, cells of 2 cm]. A hand may touch what it plays. */
export const through = (all, most = 14) => pairs(all.filter(u => !rests(u.name))).filter(p => p[2] > most);
/** Of whom does one see less than 40 %? The camera of the page looks from the front, a little from above. */
export const hidden = all => seen(all, 0, .02, 1.3).filter(u => u.part < .4 && !rests(u.name));
/** How far the group goes to the left or to the right, in meters. Its column has 1.7 m to each side. */
export const wide = all => Math.max(...all.map(({ m: { p }, at: [x, , , turn] }) => { const c = Math.cos(turn), n = Math.sin(turn); let far = 0; for (let i = 0; i < p.length; i += 3) far = Math.max(far, Math.abs(x + p[i] * c + p[i + 2] * n)); return far; }));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = process.argv.slice(2), t0 = Date.now(); let bad = 0;
  for (const s of sets()) { if (want.length && !want.includes(s.page)) continue; const all = await figures(s.lines), p = through(all), hid = hidden(all), far = wide(all); if (!p.length && !hid.length && far <= 1.7) continue; bad++; console.log(`${s.page} ${s.i}  ${s.name}`); for (const [a, b, n] of p) console.log(`    through  ${a}  |  ${b}: ${n}`); for (const u of hid) console.log(`    hidden   ${u.name}: one sees ${Math.round(u.part * 100)} %`); if (far > 1.7) console.log(`    wide     ${far.toFixed(2)} m to one side`); }
  console.log(`${bad} groups to look at, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
