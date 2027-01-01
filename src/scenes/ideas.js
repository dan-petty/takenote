// Questions: 42 questions about music on which people do not agree. The list shows all of them, and the page of a question shows its views beside each other, the oldest first, each with its critics and its sources. The page does not say who is right.
// An address is the id of a question, and after a point the number of a view on the page: start.3.
import { button, cite, credits, el } from '../core/notes.js';
import { yearText } from '../core/ages.js';
import { guided } from '../core/doors.js';
import { reading } from '../core/reading.js';
import { groups } from '../instruments/build/groups.js';
import { tries } from '../core/tries.js';
import { careful, named, NOTE, ordered, readIdea, TESTED } from '../core/ideas.js';
const h = (n, t) => el(`h${n}`, {}, t), plain = id => id.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()), list = (rows, className = '') => el('ul', { className }, rows.map(r => el('li', {}, r)));

/** All questions, in one column for each field. */
async function all(app) {
  const { fields, items } = await app.data('ideas/index'), go = id => app.open({ scene: 'ideas', arg: id }), any = () => go(items[Math.floor(Math.random() * items.length)].id);
  return reading(app, {
    title: `${items.length} questions about music`, caption: app.eng.w <= 620 ? 'Pick a question.' : '', groups: await groups(app.kit, fields.map(f => f.group)),
    lead: [h(2, `${items.length} questions about music`), el('p', {}, 'People have thought about each of them for a long time, and they do not agree. Here their answers stand side by side, each with its critics and its sources. ', el('span', {}, 'This page does not say who is right. It shows the voices that we found, and there are many more.')), button('Surprise me', any)],
    texts: fields.map(f => el('section', {}, h(3, f.name), items.filter(q => q.field === f.id).map(q => button(q.question, () => go(q.id), 'ask')))),
  });
}
/** Doors to other pages. names: a Map from a door to the name of its page. */
const doors = (app, names, scene, ids) => ids.map(id => button(names.get(`${scene}:${id}`) || plain(id), () => app.open({ scene, arg: id }), ''));
/** One question. at: the number of the chosen view on the page, or -1. */
async function one(app, q, at) {
  const [{ topics, refs }, { items }, search, listen] = await Promise.all([app.data(`ideas/${q.field}`), app.data('ideas/index'), app.data('search').catch(() => ({ kinds: [] })), tries(app, q.id).catch(e => console.error(e))]), t = topics.find(x => x.id === q.id), views = ordered(t.views), names = new Map(search.kinds.flatMap(k => k.items.map(([arg, name]) => [`${k.scene}:${arg}`, name]))), here = items.indexOf(q), next = items[(here + 1) % items.length], { links } = t, care = careful(t, refs);
  const block = (title, ...kids) => { const k = kids.flat().filter(Boolean); return k.length > 0 && el('section', {}, h(3, title), k); }, row = (what, list) => list?.length > 0 && el('p', { className: 'ways-on' }, el('b', {}, `${what} `), list), to = (scene, ids = []) => doors(app, names, scene, ids);
  const used = new Set([...views.flatMap(v => v.ref), ...t.found.map(f => f.ref), ...(t.more || []).map(m => m.ref)]), name = id => items.find(x => x.id === id)?.question;
  return reading(app, {
    title: t.question, groups: await groups(app.kit, views.map(v => v.group)), heads: views.map(v => ({ name: v.name })), now: at, credits: credits([...used].map(r => refs[r]).filter(Boolean)), chosen: i => app.setArg(`${q.id}.${i + 1}`), end: () => listen?.halt(),
    lead: [h(2, t.question), el('p', {}, `${t.why} `, el('span', {}, `${NOTE} The sources stand under each view.`), care && ` ${care.text} `, care?.url && el('a', { href: care.url, target: '_blank', rel: 'noopener' }, new URL(care.url).host))],
    texts: views.map((v, i) => el('article', {}, el('header', {}, h(3, `${i + 1} ${v.name}`), el('p', { className: 'who' }, v.who), el('p', { className: 'when' }, `${v.place}, ${v.from == null ? 'no year known' : yearText(v.from, v.about)}`)), el('p', {}, v.says), el('div', {}, h(4, 'Picture this'), el('p', {}, v.does)), el('div', {}, h(4, 'What critics say'), el('p', {}, v.critics)), el('div', {}, h(4, 'Sources'), list(named(v.ref.map(r => refs[r])).map(cite))))),
    after: el('div', { className: 'after' }, listen?.part || '',
      block('What has been tested', t.found.map(f => { const [n, words] = TESTED[f.strength]; return el('p', { className: 'found' }, el('b', {}, words, el('span', { className: 'boxes', 'aria-hidden': 'true' }, [1, 2, 3].map(i => el('i', { className: i <= n ? 'on' : '' })))), ` ${f.text} `, cite(refs[f.ref])); }), t.found.length > 0 && el('p', { className: 'when' }, 'A test can answer a part of the question. It does not say what music is for.')),
      block('Go on', row('The same people also in:', (q.also || []).slice(0, 4).map(id => button(name(id), () => app.open({ scene: 'ideas', arg: id }), ''))), row('Join in:', to('join', q.ways)), row('Learn:', to('play', guided(q))), row('Practice:', to('practice', t.practice)), row('Instruments:', to('field', links.instruments)), row('On the stage:', to('stage', links.stage)), row('Pieces:', to('score', links.scores)), el('p', { className: 'on' }, button(`Next: ${next.question}`, () => app.open({ scene: 'ideas', arg: next.id, swap: true })), button(`All ${items.length} questions`, () => app.open({ scene: 'ideas', arg: '' })))),
      block('Read more', t.more?.length > 0 && list(t.more.map(m => [el('b', {}, m.title), `, ${m.by}${m.year == null ? '' : `, ${yearText(m.year)}`}. ${m.what} `, cite(refs[m.ref])]))),
      el('p', { className: 'when' }, 'The figures show what people do. They are no portraits.')),
  });
}
export default {
  async build(app) {
    const { id, view } = readIdea(app.arg), q = id && (await app.data('ideas/index')).items.find(x => x.id === id); if (!q) { if (app.arg) app.setArg(''); return all(app); }
    const count = q.views, at = view >= 1 && view <= count ? view - 1 : -1; if (view != null && at < 0) app.setArg(id); return one(app, q, at);
  },
  /** The pointer rests on a door to a question. */ ahead: (arg, app) => app.data('ideas/index').then(({ items }) => { const q = items.find(x => x.id === readIdea(arg).id); return q && app.data(`ideas/${q.field}`); }).catch(() => {}),
};
