// The questions about music and the ways to take part. It tests the six files of data/ideas/, and it writes data/ideas/index.json: node tools/ideas.mjs   (a test fails when the file is old)
// The index has the names of all questions, and those of the ways to take part that teach an instrument. So the list of the questions, the page of an instrument, its guide to play and the page of a way do not load the 140 KB of their texts.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { faults as grouped } from '../src/core/groups.js'; import { FIELDS, ordered } from '../src/core/ideas.js'; import { MENUS } from '../src/core/join.js'; import { go } from '../src/core/doors.js'; import { json, lib, root } from './data.mjs';
export const fields = FIELDS.map(f => ({ ...f, ...json(`ideas/${f.id}`, { refs: [], topics: [] }) })), part = json('ideas/take-part', { refs: [], ages: [], ways: [], stay: [], myths: [] }), { tries } = json('ideas/tries', { tries: [] });
/** All questions, each with its field and the sources of its file. */
export const questions = fields.flatMap(f => f.topics.map(q => ({ ...q, field: f.id, refs: f.refs })));
/** The single people of a view: "K. Anders Ericsson, Ralf Krampe" are two. A school, a story or a whole people has no name of this form. */
export const people = view => view.who.split(/, | and |; /).filter(n => /^[\p{Lu}][\p{L}.'-]*( [\p{L}.'-]+)+$/u.test(n));

/** plays: the instruments of its doors, for a way that asks a question about learning or about school. Its page and the guides to play them lead to each other. */
export function index() {
  const by = new Map(); for (const q of questions) for (const n of new Set(q.views.flatMap(people))) by.set(n, [...(by.get(n) || []), q.id]);
  return { fields: fields.map(({ id, name, group = [] }) => ({ id, name, group })), items: questions.map(q => {
    const also = [...new Set(ordered(q.views).flatMap(people).flatMap(n => by.get(n)))].filter(id => id !== q.id), ways = part.ways.filter(w => w.asks?.includes(q.id)).map(w => w.id);
    return { id: q.id, field: q.field, question: q.question, short: q.short, views: q.views.length, instruments: q.links.instruments, ...(ways.length && { ways }), ...(also.length && { also }) };
  }), ways: part.ways.filter(w => w.asks?.some(a => /^(learning|education)$/.test(questions.find(q => q.id === a)?.field))).map(({ id, name, doors }) => ({ id, name, plays: [...new Set(doors.map(d => go(d).arg).filter(a => lib.has(a)))] })).filter(w => w.plays.length) };
}
export const text = ({ fields, items, ways }) => `{"fields":[\n${fields.map(f => JSON.stringify(f)).join(',\n')}\n],"items":[\n${items.map(i => JSON.stringify(i)).join(',\n')}\n],"ways":[\n${ways.map(w => JSON.stringify(w)).join(',\n')}\n]}\n`;

const AT = ['home', 'room', 'out'], COST = ['free', 'low', 'some'], NOISE = ['silent', 'quiet', 'loud'], NEEDS = new Set([...MENUS.need.map(([n]) => n), 'walls', 'back']);
/** What is wrong with the files, as sentences. exists(door): is there a page? */
export function faults(exists = () => true) {
  const out = [], long = (at, t, least, most) => { if (typeof t !== 'string' || t.length < least || t.length > most) out.push(`${at}: needs ${least} to ${most} letters, it has ${t?.length ?? 0}`); else if (/[\u2013\u2014]|\s-\s/.test(t)) out.push(`${at}: a dash. Write two sentences`); }, inst = id => lib.has(id), ids = new Set(questions.map(q => q.id));
  const file = (name, refs, walk) => { const used = new Set(), cite = (at, r) => { for (const n of [r].flat()) if (!refs[n]) out.push(`${name}, ${at}: no source`); else used.add(n); }; walk(cite); refs.forEach((r, i) => { if (!r.title || !r.publisher || !/^https?:\/\/\S+$/.test(r.url || '')) out.push(`${name}, refs[${i}]: needs title, publisher and url`); if (!used.has(i)) out.push(`${name}, refs[${i}]: nobody uses ${r.url}`); }); };
  const same = (at, l) => { const twice = l.filter((x, i) => l.indexOf(x) !== i); if (twice.length) out.push(`${at}: twice: ${twice}`); };
  same('questions', questions.map(q => q.id)); same('ways', part.ways.map(w => w.id));
  for (const f of fields) out.push(...grouped(f.group, inst).map(x => `${f.id}: ${x}`));
  for (const f of fields) file(f.id, f.refs, cite => f.topics.forEach(q => {
    if (!/^[a-z]+(-[a-z]+)*$/.test(q.id)) out.push(`${q.id}: the id may have only small letters and hyphens`); long(q.id, q.question, 15, 70); long(`${q.id}, short`, q.short, 4, 26); long(`${q.id}, why`, q.why, 60, 330); if (q.views.length < 3 || q.views.length > 5) out.push(`${q.id}: ${q.views.length} views, and 3 to 5 have room`); if (!q.found?.length) out.push(`${q.id}: nothing about what has been tested`);
    for (const v of q.views) { const at = `${q.id}, ${v.name}`; long(at, v.name, 3, 40); for (const [k, most] of [['says', 640], ['does', 460], ['critics', 420]]) long(`${at}, ${k}`, v[k], 40, most); if (!v.who || !v.place) out.push(`${at}: who, and where?`); cite(at, v.ref); out.push(...grouped(v.group, inst).map(f => `${at}: ${f}`)); }
    for (const x of q.found || []) { long(`${q.id}, found`, x.text, 40, 460); if (!['none', 'weak', 'mixed', 'strong'].includes(x.strength)) out.push(`${q.id}: ${x.strength}`); cite(`${q.id}, found`, x.ref); } for (const m of q.more || []) cite(`${q.id}, more`, m.ref); if (q.care && q.care !== true) { long(`${q.id}, care`, q.care.text, 40, 120); cite(`${q.id}, care`, q.care.ref); }
    const l = q.links; for (const d of [...l.instruments.map(i => `field:${i}`), ...(l.stage || []).map(i => `stage:${i}`), ...(l.scores || []).map(i => `score:${i}`)]) if (!exists(d)) out.push(`${q.id}: no page ${d}`);
  }));
  const need = (at, l) => { for (const n of [l ?? []].flat()) if (!n || !NEEDS.has(n)) out.push(`${at}: the sentence has no choice "${n}"`); };
  file('take-part', part.refs, cite => {
    for (const a of part.ages) { long(a.id, a.says, 80, 700); cite(a.id, a.ref); } for (const s of part.stay) { long(s.when, s.do, 60, 420); cite(s.when, s.ref); if (s.for !== 'time') need(s.when, s.for); if (s.door && !exists(s.door)) out.push(`${s.when}: no page ${s.door}`); } for (const m of part.myths) { long(m.says, m.truth, 60, 460); cite(m.says, m.ref); }
    for (const w of part.ways) {
      long(w.id, w.name, 5, 40); long(`${w.id}, what`, w.what, 80, 480); long(`${w.id}, first`, w.first, 40, 300); long(`${w.id}, easy`, w.easy, 12, 90); long(`${w.id}, tries`, w.tries, 40, 300); if (!AT.includes(w.at) || !COST.includes(w.for.cost) || !NOISE.includes(w.for.noise) || !/^[\d.]+ to \d+$/.test(w.for.hours)) out.push(`${w.id}: at ${w.at}, cost ${w.for.cost}, noise ${w.for.noise}, hours ${w.for.hours}`);
      cite(w.id, w.ref); for (const a of w.adapt) { long(`${w.id}, ${a.who}`, a.how, 40, 480); cite(`${w.id}, ${a.who}`, a.ref); } for (const e of w.examples) { long(`${w.id}, ${e.name}`, e.what, 20, 300); if (!/^https?:/.test(e.url)) out.push(`${w.id}, ${e.name}: ${e.url}`); cite(`${w.id}, ${e.name}`, e.ref); }
      need(w.id, [w.only, w.suits, w.not, ...w.adapt.map(a => a.for)].flat().filter(n => n != null)); for (const d of w.doors) if (!exists(d)) out.push(`${w.id}: no page ${d}`); for (const q of w.asks || []) if (!ids.has(q)) out.push(`${w.id}: no question ${q}`); if (!w.asks?.length) out.push(`${w.id}: it asks no question`); out.push(...grouped(w.group, inst).map(f => `${w.id}: ${f}`));
    }
  });
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const t = text(index()); fs.writeFileSync(path.join(root, 'data/ideas/index.json'), t); const bad = faults(); console.log(`${questions.length} questions, ${part.ways.length} ways. ${Math.round(t.length / 1000)} KB`, bad.length ? `\n${bad.join('\n')}` : ''); }
