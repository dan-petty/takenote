// The text pages of the site, one for each instrument, model, ensemble, piece of music, tour, question and way to take part, and a list of all pages. tools/site.mjs calls it when it makes the site folder.
// A search engine, a shared link and a browser without 3D see one address for each thing. Each page has the words, the numbers, the sound and the sources of its drawing, and a link to the drawing.
import { FOLDER, REPO, pageOf } from '../src/core/pages.js'; import { MAIL, report } from '../src/core/report.js'; import { asking, go, slug } from '../src/core/doors.js'; import { SECTIONS, span } from '../src/core/library.js'; import { hz, midi, pretty } from '../src/core/music.js'; import { modelOf } from '../src/instruments/index.js'; import { scenes } from '../src/scenes/index.js';
import { yearText } from '../src/core/ages.js'; import { careful, FIELDS, NOTE, ordered, TESTED } from '../src/core/ideas.js'; import { HEALTH, terms } from '../src/core/join.js';
import { ensembles, lib, licensePage, models, others, pieces, read, sounds, there, tours } from './data.mjs'; import { index, part as join, questions, tries } from './ideas.mjs'; import { lists } from './search.mjs';
/** The address of the site. */
export const HOME = read('index.html').match(/rel="canonical" href="([^"]+)"/)?.[1] || 'https://takenote.danielpetty.com/';
const KIND = { field: ['Instrument', 'Instruments'], workshop: ['Model that comes apart', 'Models that come apart'], stage: ['Ensemble', 'Ensembles'], score: ['Piece of music', 'Pieces of music'], tour: ['Tour', 'Tours'], ideas: ['Question about music', 'Questions about music'], join: ['Way to take part', 'Ways to take part in music'] };
/** What the button to the drawing says. */
const OPEN = { field: 'See it in the 3D drawing', workshop: 'Take it apart and play it', stage: 'Go to the stage', score: 'Open the score and play it', tour: 'Start the tour', ideas: 'See the views side by side', join: 'See it in the drawing' }, up = '../../';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const url = u => { if (!/^https?:\/\//.test(u || '')) throw new Error(`not a web address: ${u}`); return esc(u); };
/** The address of a drawing, in the style in which its scene opens. */
export const drawing = (scene, arg = '') => { if (scene === 'tour') return `?tour=${arg}`; const s = scenes.find(s => s.id === scene); return `#${[scene, s.look?.(arg) || s.suits, arg].filter(Boolean).join('-')}`; };
/** A link to the text page of a door, or to its drawing when it has no page. */
const link = (door, name) => { const { scene, arg } = go(door); return `<a href="${up}${esc(pageOf(scene, arg) || drawing(scene, arg))}">${esc(name)}</a>`; };
const p = (s, more = '') => (s ? `<p>${esc(s)}${more}</p>` : ''), list = l => (l.length ? `<ul>\n${l.map(x => `<li>${x}</li>`).join('\n')}\n</ul>` : ''), part = (title, body) => (body ? `<h2>${title}</h2>\n${body}\n` : ''), table = rows => (rows.length ? `<table>\n${rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`).join('\n')}\n</table>\n` : '');
/** At most so many letters, cut after a sentence or a word. */
export const short = (s, n = 160) => { if (s.length <= n) return s; const cut = s.slice(0, n + 1), dot = cut.lastIndexOf('. '); return dot > n * .5 ? cut.slice(0, dot + 1) : `${cut.slice(0, cut.lastIndexOf(' ', n - 1)).replace(/[,;:]$/, '')}\u2026`; };
const stop = s => (!s || /[.!?]$/.test(s) ? s || '' : `${s}.`), number = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
/** The sources of one page in the order in which its text names them. cite(ref) gives the small number behind a fact, list() the list at the end. */
function sources() {
  const at = new Map(), n = r => { if (!at.has(r.url)) at.set(r.url, { ...r, n: at.size + 1 }); return at.get(r.url).n; };
  return { cite: r => (r?.url ? `<sup><a href="#source-${n(r)}" aria-label="Source ${n(r)}">${n(r)}</a></sup>` : ''), list(all = []) { for (const r of all) if (r?.url) n(r); return part('Sources', at.size ? `<ol>\n${[...at.values()].map(r => `<li id="source-${r.n}"><a href="${url(r.url)}" rel="noopener">${esc(r.title)}</a>${r.publisher ? `, ${esc(r.publisher)}` : ''}${r.license ? `. License: ${esc(r.license)}` : ''}</li>`).join('\n')}\n</ol>` : ''); } };
}

/** What one hears on the page: a recording with its player and its license, or a calculated sound with its model. One note from the lower half can be heard here too. */
function sound(id, { cite }) {
  const s = sounds.items[id], from = s && sounds.sources?.[s.source]; if (!s) return ''; if (!s.files) return part('The sound', `${p(`Calculated by the page, not a recording${s.what ? `: ${stop(s.what.replace(/^Calculated: /, ''))}` : '.'}`)}${p(s.basis, cite(from))}`);
  const notes = Object.keys(s.files).map(Number).sort((a, b) => a - b), x = lib.get(id), own = s.pads?.[0], mid = s.unpitched ? own?.[0] ?? notes[0] : !x?.range ? notes[notes.length >> 1] : midi(x.range.low) * .65 + midi(x.range.high) * .35, n = notes.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a)), file = `assets/sound/${s.files[n]}`;
  return part('The sound', `${p(`A recording. ${stop(s.what)}`.trim(), cite(from))}${there(file) ? `<audio controls preload="none" src="${up}${esc(file)}" aria-label="${esc(s.unpitched ? own?.[1] ?? 'One sound' : `The note ${pretty(n)}`)}"></audio>\n${own ? `<p class="soft">${esc(own[1])}, one of ${s.pads.length} sounds.</p>` : s.unpitched ? '' : `<p class="soft">The note ${pretty(n)}.</p>`}` : ''}${from?.license ? `<p>License of the recording: ${license(from.license)}. It was cut into notes for this page.${from.also ? ` A part of it comes from <a href="${esc(from.also)}" rel="noopener">a second file</a>.` : ''}</p>` : ''}`);
}
const license = t => { const page = licensePage(t); return page ? `<a href="${page}" rel="license noopener">${esc(t)}</a>` : esc(t); };
const LANGUAGE = { de: 'German', fr: 'French', it: 'Italian', es: 'Spanish', other: 'Also called' }, PLACE = { orchestra: 'orchestra', chamber: 'chamber music', early: 'early music', opera: 'opera', band: 'band', church: 'church', folk: 'folk music', jazz: 'jazz', rock: 'rock and pop', studio: 'studio', electronic: 'electronic music', solo: 'solo' }, REL = { earlier: 'Before it', later: 'After it', relatives: 'Its relatives' };
const steps = n => { const k = Math.abs(n), o = k / 12; return Number.isInteger(o) ? `${o === 1 ? 'one octave' : `${o} octaves`}` : k === 1 ? 'one half step' : `${k} half steps`; };
/** The rows of numbers of an instrument. */
function numbers(x, { cite }) {
  const { range: r, written: w } = x, f = n => number(Math.round(hz(midi(n)))), rows = Object.entries(x.also || {}).filter(([, v]) => [v].flat().length).map(([k, v]) => { const names = esc([v].flat().join(', ')); return [LANGUAGE[k] || k, k === 'other' ? names : `<span lang="${k}">${names}</span>`]; });
  rows.push(['Played', esc(span(x))]); if (x.scene?.length) rows.push(['Where', esc(x.scene.map(s => PLACE[s] || s).join(', '))]); if (r) rows.push(['Range', `${pretty(r.low)} to ${pretty(r.high)}, ${f(r.low)} to ${f(r.high)} Hz${cite(r.ref)}${r.note ? `<br>${esc(r.note)}` : ''}`]);
  if (x.tuning) rows.push(['Open strings', x.tuning.map(pretty).join(', ')]); if (w?.shift) rows.push(['In a score', `It sounds ${steps(w.shift)} ${w.shift < 0 ? 'lower' : 'higher'} than written.`]); if (w?.clefs?.length) rows.push([w.clefs.length > 1 ? 'Clefs' : 'Clef', esc(w.clefs.join(', '))]);
  for (const s of x.sizes) rows.push([s.name, `${number(s.value)} ${esc(s.unit)}${cite(s.ref)}`]); if (x.materials?.length) rows.push(['Made of', esc(x.materials.join(', '))]); if (x.hs) rows.push(['Hornbostel-Sachs number', esc(x.hs)]); return table(rows);
}

/** The picture for a chat, for each page that has none of its own. The page itself does not show it: a jazz band says music also when it is small. index.html names it too. */
const MAIN = 'assets/share/ensemble-fargo-1940.jpg';
/** All pages as { path, scene, arg, name, title, what, image, body, about }. title: for the tab, when the name is there twice. about: the thing for a search engine, in the words of schema.org. */
export function things() {
  const out = [], put = (scene, arg, name, what, body, about, title = name) => { const own = `assets/share/${FOLDER[scene]}-${arg}.jpg`, model = `assets/share/${FOLDER.workshop}-${arg}.jpg`; out.push({ path: pageOf(scene, arg), scene, arg, name, title, what, body, about, image: there(own) ? own : scene === 'field' && there(model) ? model : null }); };
  const model = new Map(models.map(m => [m.id, m])), { items } = index(), refs = ensembles.refs, year = x => (x ? `, ${x}` : ''), at = door => tours.filter(t => t.stops.some(([d]) => pageOf(...Object.values(go(d))) === pageOf(...Object.values(go(door))))).map(t => link(`tour:${t.id}`, `Tour: ${t.name}`));
  for (const x of lib.values()) {
    const s = sources(), bands = ensembles.items.filter(e => e.players.some(q => q.inst === x.id)), scores = pieces.filter(q => q.voices.some(v => v.inst === x.id));
    put('field', x.id, x.name, x.what, `${part('How it works', p(x.how))}${model.has(x.id) ? `<p>${link(`workshop:${x.id}`, 'See its parts, one by one')}.</p>\n` : ''}${part('Names and numbers', numbers(x, s))}${sound(x.id, s)}${part('Good to know', list(x.quirks.map(q => esc(q.text) + s.cite(q.ref) + s.cite(q.more))))}${part('Music to hear it in', list(x.hear.map(h => `<b>${esc(h.work)}</b>, ${esc(h.by)}${year(h.year)}. ${esc(h.what || '')}${s.cite(h.ref)}`)))}${part('Where to meet it', list([...bands.map(e => link(`stage:${e.id}`, `${e.name}${year(e.year)}`)), ...scores.map(q => link(`score:${q.id}`, `Score: ${q.name}`)), ...at(`field:${x.id}`), ...asking(items, x.id).map(q => link(`ideas:${q.id}`, `Question: ${q.question}`))]))}${part('Its family', Object.entries(REL).filter(([k]) => x.rel[k].length).map(([k, t]) => `<h3>${t}</h3>\n${list(x.rel[k].map(y => link(`field:${y.id}`, y.name)))}`).join('\n'))}${s.list(x.refs)}`, { '@type': 'Thing', name: x.name, alternateName: others(x) });
  }
  for (const m of models) {
    const s = sources(), x = lib.get(m.id);
    put('workshop', m.id, m.name, m.caption, `${x ? `<p>${link(`field:${x.id}`, `Read about it: ${x.name}`)}. Its history, its range and the music for it.</p>\n` : ''}${part('Its parts', Object.keys(m.parts).length ? `<dl>\n${Object.entries(m.parts).map(([name, q]) => `<dt id="${slug(name)}"><a href="${up}${esc(drawing('workshop', `${m.id}-${slug(name)}`))}">${esc(name)}</a></dt><dd>${p(q.why, s.cite(m.refs[q.ref]))}${q.fact ? p(q.fact.text, s.cite(m.refs[q.fact.ref])) : ''}</dd>`).join('\n')}\n</dl>` : '')}${sound(m.id, s)}${part('Read on', list(at(`workshop:${m.id}`)))}${s.list(m.refs)}`, { '@type': 'Thing', name: m.name }, `${m.name} and its parts`);
  }
  for (const e of ensembles.items) {
    const s = sources(), who = q => { const x = lib.get(q.inst), name = x?.name || q.inst; return `${x ? link(`field:${q.inst}`, name) : esc(name)}: ${q.exact ? '' : 'about '}${number(q.n)}${q.as && q.as !== name ? ` (${esc(q.as)})` : ''}${s.cite(refs[q.ref])}`; };
    put('stage', e.id, e.name, e.what, `<p class="soft">${esc([e.place, e.year].filter(Boolean).join(', '))}</p>\n${part('The players', list(e.players.map(who)))}${e.seating ? part('Where they sat', p(e.seating)) : ''}${e.piece ? part('On the stands', p(`${e.piece.work}, ${e.piece.by}${year(e.piece.year)}.`)) : ''}${part('Good to know', list((e.quirks || []).map(q => esc(q.text) + s.cite(refs[q.ref]) + s.cite(refs[q.more]))))}${part('Read on', list(at(`stage:${e.id}`)))}${s.list((e.refs || []).map(i => refs[i]))}`, { '@type': 'Thing', name: e.name });
  }
  for (const q of pieces) put('score', q.id, q.name, `${q.by ? `By ${q.by}.` : 'Written for this project.'} A score that you can play and change, with ${q.voices.length > 1 ? `${q.voices.length} voices` : 'one voice'}.`, `${table([...(q.by ? [['Composer', esc(q.by)]] : []), ...(q.tempo ? [['Tempo', esc(q.tempo)]] : [])])}${part('The voices', list(q.voices.map(v => { const x = lib.get(v.inst); return x && x.name !== v.name ? `${esc(v.name)} (${link(`field:${x.id}`, x.name)})` : x ? link(`field:${x.id}`, v.name) : esc(v.name); })))}${part('The score as text', `<p>This is <a href="https://abcnotation.com" rel="noopener">ABC notation</a>. The score is made from it, and you can change it there. The notes are written as they sound.</p>\n<pre tabindex="0">${esc(q.abc.trim())}</pre>`)}${part('Read on', list(at(`score:${q.id}`)))}`, { '@type': 'MusicComposition', name: q.name, ...(q.by && { composer: { '@type': 'Person', name: q.by } }) });
  // A tour: its stops in order. Each has its text, a link to the stop in the drawing, and a link to the text page of what it shows.
  const page = new Map(out.map(t => [t.path, t]));
  for (const t of tours) { const seen = t.stops.map(([d]) => page.get(pageOf(...Object.values(go(d))))); put('tour', t.id, t.name, t.what, part(`Its ${t.stops.length} stops`, `<ol>\n${t.stops.map(([d, says], i) => `<li>${p(says)}<p><a href="${up}${esc(drawing('tour', `${t.id}.${i + 1}`))}">Open stop ${i + 1}</a>${seen[i] ? ` \u00b7 ${link(d, `Read about it: ${seen[i].name}`)}` : ''}</p></li>`).join('\n')}\n</ol>`), { '@type': 'Thing', name: t.name }); }
  out.push(...asked(), ...taking()); return out;
}
const WHERE = { home: 'At home', room: 'In a room with others', out: 'Outside or in a hall' }, SOUND = { silent: 'Nobody else hears it', quiet: 'Quiet', loud: 'Loud' }, cap = s => s[0].toUpperCase() + s.slice(1);
/** A page of "Ideas" or "Take part" in the form of things(). */
const entry = (scene, arg, name, what, body) => ({ path: pageOf(scene, arg), scene, arg, name, title: name, what, body, about: { '@type': 'Thing', name }, image: null });
/** The names of all doors, as the search box has them, and a row of links to them. */
const names = new Map(lists().flatMap(k => k.items.map(([arg, name]) => [`${k.scene}:${arg}`, name]))), row = (title, doors) => (doors?.length ? `<p><b>${title}</b> ${doors.map(d => link(d, names.get(d) || cap(go(d).arg.replaceAll('-', ' ')))).join(', ')}</p>` : ''), to = (scene, ids = []) => ids.map(id => `${scene}:${id}`);
/** The questions. The views stand by their year, as on the page, and no search engine is told that one of them is the answer. */
function asked() {
  const { items } = index(); return questions.map(q => {
    const s = sources(), refs = r => [r].flat().map(n => s.cite(q.refs[n])).join(''), { ways, also } = items.find(x => x.id === q.id), l = q.links, care = careful(q, q.refs);
    return entry('ideas', q.id, q.question, q.why, `<p class="soft">${esc(NOTE)}${care ? ` ${esc(care.text)}` : ''}${care?.url ? ` <a href="${esc(care.url)}" rel="noopener">${esc(new URL(care.url).host)}</a>` : ''}</p>\n${ordered(q.views).map((v, i) => part(`${i + 1} ${esc(v.name)}`, `<p class="soft">${esc(v.who)}. ${esc(v.place)}, ${v.from == null ? 'no year known' : yearText(v.from, v.about)}</p>\n${p(v.says, refs(v.ref))}\n<p><b>Picture this.</b> ${esc(v.does)}</p>\n<p><b>What critics say.</b> ${esc(v.critics)}</p>`)).join('')}${part('What has been tested', list(q.found.map(f => `<b>${TESTED[f.strength][1]}.</b> ${esc(f.text)}${refs(f.ref)}`)))}${part('Try it', list(tries.filter(t => t.ask === q.id).map(t => `${esc(t.do || q.try[t.n - 1].do)} <a href="${up}${esc(drawing('ideas', q.id))}">Press and listen</a>`)))}${part('Read more', list((q.more || []).map(m => `<b>${esc(m.title)}</b>, ${esc(m.by)}, ${m.year}. ${esc(m.what)}${refs(m.ref)}`)))}${part('Go on', [row('The same people also in:', to('ideas', also)), row('Take part:', to('join', ways)), row('Practice:', to('practice', q.practice)), row('Instruments:', to('field', l.instruments)), row('On the stage:', to('stage', l.stage)), row('Pieces:', to('score', l.scores))].filter(Boolean).join('\n'))}${s.list()}`);
  });
}
/** The ways to take part, and one page for the moments at which people stop. */
function taking() {
  const { ways, ages, stay, myths } = join, years = a => (a.from ? a.to ? `${a.from} to ${a.to}` : `${a.from} and older` : `up to ${a.to}`), said = (title, text, r) => `<h3>${esc(title)}</h3>\n${p(text, r)}`, cites = s => r => [r].flat().filter(n => n != null).map(n => s.cite(join.refs[n])).join('');
  const all = ways.map(w => {
    const s = sources(), refs = cites(s), f = w.for;
    return entry('join', w.id, w.name, w.what, `${part('The first step', `${p(w.first)}${w.soft ? p(w.soft) : ''}`)}${part('For whom', table([['Age', ages.filter(a => f.ages.includes(a.id)).map(a => `${esc(a.name)} (${years(a)})`).join(', ')], ['Level', f.levels.length === 5 ? 'Every level' : cap(f.levels.join(', '))], ['With whom', f.alone ? w.together ? 'Alone or with others' : 'Alone' : 'With others'], ['Time', `${f.hours} hours a week`], ['Cost', cap(terms(w).split(', ')[1])], ['Sound', SOUND[f.noise]], ['Where', WHERE[w.at]], ['Good to know', esc(w.easy)]]))}${part('Made to fit', `${list(w.adapt.map(a => `<b>${esc(cap(a.who))}.</b> ${esc(a.how)}${refs(a.ref)}`))}${w.care ? `<p class="soft">${HEALTH}</p>` : ''}`)}${part('Places and groups', `${list(w.examples.map(e => `<a href="${url(e.url)}" rel="noopener">${esc(e.name)}</a>, ${esc(e.place)}. ${esc(e.what)}${refs(e.ref)}`))}<p class="soft">Examples from many countries, and no advertisement. Groups change, so ask before you go.</p>`)}${part('Go on', [p(w.tries), row('Here:', w.doors), row('Questions about it:', to('ideas', w.asks)), row('Read on:', ['join:stay'])].filter(Boolean).join('\n'))}${s.list([w.ref].flat().map(n => join.refs[n]))}`);
  });
  if (!stay.length) return all; const s = sources(), refs = cites(s);
  return [...all, entry('join', 'stay', 'When life gets in the way', 'Twelve moments at which people stop making music, and how to stay. After them stands what is known about music in seven parts of a life, and about eight sentences that keep people away.', `<p class="soft">General information. ${HEALTH}</p>\n${part('Moments', stay.map(x => said(x.when, x.do, refs(x.ref))).join('\n'))}${part('At each age', ages.map(a => said(`${a.name}, ${years(a)}`, a.says, refs(a.ref))).join('\n'))}${part('What people tell you', myths.map(m => said(`\u201c${m.says}\u201d`, m.truth, refs(m.ref))).join('\n'))}${s.list()}`)];
}
const frame = ({ title, about, address, image, up: to, body, thing, wrong = report('fact', { page: HOME + address, name: title.replace(/ \u00b7 TakeNote$/, '') }) }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<link rel="canonical" href="${HOME}${address}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="TakeNote">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about)}">
<meta property="og:url" content="${HOME}${address}">
<meta property="og:image" content="${HOME}${image || MAIN}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="${to}assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${to}src/page.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: about, url: HOME + address, inLanguage: 'en', ...(image && { image: HOME + image }), isPartOf: { '@type': 'WebSite', name: 'TakeNote', url: HOME }, ...(thing && { about: thing }) }).replaceAll('<', '\\u003c')}</script>
</head>
<body>
<header><a href="${to}"><img src="${to}assets/icon.svg" width="28" height="28" alt=""><span>Take<b>Note</b></span></a><a href="${to}contents/">All pages</a></header>
<main>
${body}
</main>
<footer>TakeNote is an independent project. Names of makers and products belong to their owners, who have no part in it and do not endorse it. The recordings keep the licenses of their <a href="${REPO}/blob/main/SOURCES.md">sources</a>. <a href="${esc(wrong.form)}" rel="noopener">${wrong.text}</a> (public, on GitHub) or write an email to <a href="${esc(wrong.mail)}">${MAIL}</a>.</footer>
</body>
</html>
`;
/** The parts of a long list: [id, title, the part of a page]. */
const PARTS = { field: () => SECTIONS.map(([id, title]) => [id, title, arg => lib.get(arg).section]), ideas: () => FIELDS.map(f => [f.id, f.name, arg => questions.find(q => q.id === arg).field]) };
/** The files of all text pages: Map of path -> text. */
export function pages() {
  const all = things(), out = new Map(), sorted = l => [...l].sort((a, b) => a.name.localeCompare(b.name, 'en')), columns = l => `<ul class="columns">\n${sorted(l).map(t => `<li><a href="../${t.path}">${esc(t.name)}</a></li>`).join('\n')}\n</ul>`;
  for (const t of all) { const open = `${up}${esc(drawing(t.scene, t.arg))}`, apart = t.scene === 'field' && modelOf(t.arg)?.id === t.arg && all.some(m => m.scene === 'workshop' && m.arg === t.arg); out.set(`${t.path}index.html`, frame({ title: `${t.title} \u00b7 TakeNote`, about: short(t.what || t.title), address: t.path, image: t.image, up, thing: t.about, body: `<p class="kind">${KIND[t.scene][0]}</p>\n<h1>${esc(t.name)}</h1>\n${p(t.what)}\n${t.image ? `<a class="picture" href="${open}"><img src="${up}${t.image}" width="1200" height="630" alt="3D drawing: ${esc(t.name)}"></a>\n` : ''}<a class="open" href="${open}">${OPEN[t.scene]}</a>${apart ? `<a class="open" href="${up}${esc(drawing('workshop', t.arg))}">${OPEN.workshop}</a>` : ''}\n${t.body}` })); }
  const lists = Object.entries(KIND).map(([scene, [, name]]) => { const l = all.filter(t => t.scene === scene); return l.length ? `<h2>${name}</h2>\n${PARTS[scene] ? PARTS[scene]().map(([id, title, of]) => [title, l.filter(t => of(t.arg) === id)]).filter(([, l]) => l.length).map(([title, l]) => `<h3>${title}</h3>\n${columns(l)}`).join('\n') : columns(l)}` : ''; }).filter(Boolean).join('\n');
  out.set('contents/index.html', frame({ title: 'All pages \u00b7 TakeNote', about: `${all.length} text pages about musical instruments, their parts, ensembles, scores, tours, questions about music and ways to take part, each with its sources and a 3D drawing.`, address: 'contents/', image: MAIN, up: '../', body: `<h1>All pages</h1>\n<p>Each page has the words, the numbers and the sources of one drawing.</p>\n${lists}` }));
  out.set('404.html', frame({ title: 'Not found \u00b7 TakeNote', about: 'This page is not there. The list of all pages leads to each instrument.', address: '404.html', image: MAIN, up: HOME, body: `<h1>This page is not there</h1>\n<p>The address has changed, or it has a mistake. <a href="${HOME}contents/">All pages</a> has a link to each instrument, model, ensemble, piece, tour, question and way to take part.</p>\n<a class="open" href="${HOME}">Open TakeNote</a>` })); // GitHub Pages shows it for each wrong address, at each depth, so its links are complete
  out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'contents/', ...all.map(t => t.path)].map(a => `<url><loc>${HOME}${a}</loc></url>`).join('\n')}\n</urlset>\n`); return out; // no robots.txt: a robot reads it only at the root of a host, and this site is a folder
}
/** The names at the top of the site folder that these pages make. */
export const TOPS = [...Object.values(FOLDER), 'contents', '404.html', 'sitemap.xml'];
