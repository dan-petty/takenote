// Take part: a sentence that one completes, and the ways to make music that fit it, each with a first step. The address of a way is its id, and "stay" opens the first page at the moments of life at which people stop.
// What somebody says about oneself stays in this file until the page closes: it is in no address, in no storage, in no shared link and in no report.
import { button, cite, credits, el } from '../core/notes.js';
import { TOPICS } from '../core/play.js';
import { reading, WIDE } from '../core/reading.js';
import { answer, clean, five, HEALTH, MENUS, more, small, terms, whom } from '../core/join.js';
import { groups } from '../instruments/build/groups.js';
let said = {};
const h = (n, t) => el(`h${n}`, {}, t), part = (title, ...kids) => { const k = kids.flat(2).filter(Boolean); return k.length > 0 && el('section', {}, h(3, title), k); }, soft = t => el('p', { className: 'when' }, t), cap = s => s[0].toUpperCase() + s.slice(1), srcs = (refs, r) => [r].flat().filter(x => x != null).map(x => refs[x]).filter((x, i, l) => l.findIndex(y => y.publisher === x.publisher) === i).flatMap((x, i) => [i ? ', ' : ' ', cite(x)]);
const go = (app, id) => app.open({ scene: 'join', arg: id });

/** The sentence. Each part is a real menu with whole words, so that it can be read aloud and works with each keyboard. */
function sentence(app) {
  const kid = small(said.age), now = clean(said), set = (k, v) => { said = { ...said, [k]: v }; app.open({ scene: 'join', arg: '', swap: true }); }, NAMES = { age: 'Age', level: 'Level', hours: 'Time', company: 'Company', quiet: 'Sound at home', need: 'What stands in the way' };
  const menu = (k, end = '') => el('span', { className: 'say' }, el('select', { id: `say-${k}`, 'aria-label': NAMES[k], onchange: e => set(k, e.target.value) }, MENUS[k].filter(m => !kid || k !== 'need' || m[2]).map(([v, me, us]) => el('option', { value: v, selected: v === (now[k] || '') }, (kid && us) || me))), end);
  return el('p', { className: 'sentence' }, kid ? [menu('age', '.'), ' We have ', menu('hours', '.')] : [menu('age'), ' and ', menu('level', '.'), ' I have ', menu('hours', ','), ' ', menu('company', '.')], ' At home ', menu('quiet', '.'), ' ', menu('need', '.'));
}
/** One of the rows that open one at a time. */
const fold = (name, title, open, ...kids) => el('details', { name, open }, el('summary', {}, title), el('p', {}, kids.flat()));

/** The first page. */
async function first(app, d, at) {
  const { ways, refs } = d, now = clean(said), any = Object.keys(now).length > 0, row = five(ways, said), { fit, near } = answer(ways, said), next = more(ways, said), shown = new Set(row.map(x => x.way)), used = new Set(), src = r => { [r].flat().forEach(x => x != null && used.add(x)); return srcs(refs, r); };
  const wide = (title, l, sub) => l.length > 0 && part(title, el('div', { className: 'all' }, l.map(x => el('button', { type: 'button', className: 'ask', onclick: () => go(app, x.way.id) }, x.way.name, el('small', {}, sub(x)))))), rest = l => l.filter(x => !shown.has(x.way)), top = (l, is) => (l.some(is) ? [l.find(is), ...l.filter(x => !is(x))] : l), age = a => a.id === now.age, need = s => !!s.for && s.for === (now.need || (+now.hours <= 1 && 'time'));
  const status = el('p', { id: 'say-count', role: 'status' }, ...(any ? [el('b', {}, `${fit.length} of ${ways.length} ways fit.`), next ? ` With ${next.words}, ${next.count} would fit. ` : ' '] : [el('b', {}, 'Five ways to begin.'), ' Complete the sentence, and they change. ']));
  const page = reading(app, {
    title: 'Take part', label: 'Ways', groups: await groups(app.kit, row.map(x => x.way.group)), heads: row.map(x => ({ name: x.way.name, sub: x.no })), chosen: i => document.querySelector('.reads.beside') && go(app, row[i].way.id),
    lead: [h(2, 'Ways to take part in music'), sentence(app), el('div', { className: 'count' }, status, el('p', {}, el('span', {}, 'What you choose stays on this page. Nobody else sees it, and the address does not hold it.')), any && button('Start again', () => { said = {}; app.open({ scene: 'join', arg: '', swap: true }); }, 'line'))],
    texts: row.map(({ way: w, why, no }, i) => el('article', {}, el('header', {}, h(3, `${i + 1} ${w.name}`), no && el('p', { className: 'no' }, `It ${no}.`), soft(terms(w))), el('p', {}, w.what), el('div', { className: 'first' }, h(4, 'The first step'), el('p', {}, w.first)), el('div', {}, h(4, no ? 'What is in the way' : 'For you'), ...(no ? [el('p', {}, `It ${no}. All the rest fits.`)] : why.map(y => el('p', {}, y.who && el('b', {}, `${cap(y.who)}. `), y.text, src(y.ref))))), el('div', {}, h(4, 'Sources'), el('p', {}, src(w.ref).slice(1)), w.care && soft(HEALTH)), el('p', {}, button('More about it', () => go(app, w.id), 'line')))),
    after: el('div', { className: 'after three' },
      any && wide('These fit too', rest(fit), x => terms(x.way)), any && wide('One step away', rest(near), x => `It ${x.no}.`),
      part('At each age', soft('What is known about music in seven parts of a life.'), top(d.ages, age).map(a => fold('age', a.name, age(a), a.says, src(a.ref)))),
      el('section', { id: 'stay' }, h(3, 'When life gets in the way'), soft('Twelve moments at which people stop, and how to stay.'), top(d.stay, need).map(s => fold('stay', s.when, need(s), s.do, src(s.ref), s.door && [' ', button(`How to play: ${TOPICS.find(([id]) => s.door === `play:${id}`)[1]}`, () => app.open({ scene: 'play', arg: s.door.slice(5) }))]))),
      part('What people tell you', soft('Eight sentences that keep people away, and what is known.'), d.myths.map(m => fold('myth', `\u201c${m.says}\u201d`, false, m.truth, src(m.ref)))),
      wide(`All ${ways.length} ways`, ways.map(way => ({ way })), x => terms(x.way)),
      soft(`${any ? 'First stand the ways with advice for what you said, then those where you can come as you are. ' : ''}The order does not say which way is better. The figures show what people do. They are no portraits. What stands here about health is general information. ${HEALTH}`)),
    credits: credits([...used].map(r => refs[r])),
  });
  const { shown: open, print } = page; /* a saved picture goes to others, so it does not hold what somebody said */ page.print = () => { const { texts = [], ...rest } = print(); return { ...rest, texts: texts.map(t => t.querySelector('h2') || t) }; };
  page.shown = () => {
    open(); if (at === 'stay') { // the letters of the style come a frame later or much later, and then all that stands above has another height
      const stay = document.getElementById('stay'), box = document.getElementById(matchMedia(WIDE).matches ? 'part-panel' : 'side'); let put = 0; const down = () => { if (Math.abs(box.scrollTop - put) > 1) return; stay.scrollIntoView(); put = box.scrollTop; }; down(); requestAnimationFrame(() => requestAnimationFrame(down)); document.fonts.addEventListener('loadingdone', down, { once: true });
    }
    if (any) { const t = [...status.childNodes]; status.replaceChildren(); setTimeout(() => status.replaceChildren(...t), 150); } // a screen reader tells only what changes in a line that is there already
  }; return page;
}

/** One way in full. The drawing keeps the ways of the answer, and the names above the text lead to them. */
async function one(app, d, w) {
  const { ways, refs } = d, row = five(ways, said).map(x => x.way), l = row.includes(w) ? row : [w, ...row.slice(0, 4)], mine = Object.keys(clean(said)).length > 0 && answer(ways, said).fit.find(x => x.way === w), used = new Set(w.ref), src = r => { [r].flat().forEach(x => x != null && used.add(x)); return srcs(refs, r); };
  const [{ items, ways: guides }, search] = await Promise.all([app.data('ideas/index'), app.data('search').catch(() => ({ kinds: [] }))]), [learn] = guides.find(x => x.id === w.id)?.plays || [], names = new Map(search.kinds.flatMap(k => k.items.map(([arg, name]) => [`${k.scene}:${arg}`, name]))), DO = { workshop: 'Take apart: ', score: 'Score: ', range: 'Range: ' };
  const door = t => { const i = t.indexOf(':'), scene = t.slice(0, i), arg = t.slice(i + 1); return button(t === 'score:own' ? 'Write your own score' : `${DO[scene] || ''}${names.get(scene === 'range' ? `field:${arg}` : t) || cap(arg.replaceAll('-', ' '))}`, () => app.open({ scene, arg }), 'line'); };
  return reading(app, {
    title: w.name, label: 'Ways', groups: await groups(app.kit, l.map(x => x.group)), heads: l.map(x => ({ name: x.name })), now: l.indexOf(w), chosen: i => l[i] !== w && app.open({ scene: 'join', arg: l[i].id, swap: true }),
    lead: [h(2, w.name), el('p', {}, `${w.what} `, srcs(refs, w.ref)), el('p', {}, el('span', {}, whom(w, d.ages)), w.care && ` ${HEALTH}`)], texts: [],
    after: el('div', { className: 'after way' },
      el('section', {}, h(3, 'The first step'), el('p', { className: 'first' }, w.first), mine && el('div', {}, h(4, 'For you'), mine.why.map(y => el('p', {}, y.who && el('b', {}, `${cap(y.who)}. `), y.text, src(y.ref)))), w.soft && !(mine && said.quiet) && soft(w.soft), el('p', { className: 'on' }, button('All ways to take part', () => app.open({ scene: 'join', arg: '' }), 'line'))),
      part('Made to fit', w.adapt.map(a => el('div', {}, h(4, cap(a.who)), el('p', {}, a.how, src(a.ref))))),
      part('Places and groups', w.examples.map(e => el('div', {}, h(4, el('a', { href: e.url, target: '_blank', rel: 'noopener' }, e.name)), soft(e.place), el('p', {}, e.what, src(e.ref)))), soft('Examples from many countries, and no advertisement. Groups change, so ask before you go.')),
      part('Try it here', el('p', {}, w.tries), el('p', { className: 'on' }, [...w.doors, learn && `play:${learn}`].filter(Boolean).map(door)), h(4, 'Questions about it'), el('div', {}, items.filter(q => w.asks.includes(q.id)).map(q => el('button', { type: 'button', className: 'ask', onclick: () => app.open({ scene: 'ideas', arg: q.id }) }, q.question))))),
    credits: credits([...used].map(r => refs[r])),
  });
}
export default {
  async build(app) { const d = await app.data('ideas/take-part'), way = d.ways.find(w => w.id === app.arg); if (app.arg && !way && app.arg !== 'stay') app.setArg(''); return way ? one(app, d, way) : first(app, d, app.arg); },
  /** The pointer rests on a door to a way. */ ahead: (arg, app) => app.data('ideas/take-part').catch(() => {}),
};
