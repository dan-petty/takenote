// The text pages of the site, one for each instrument, model, ensemble, piece of music, region of the world and tour, and a list of all pages. tools/site.mjs calls it when it makes the site folder.
// A search engine, a shared link and a browser without 3D see one address for each thing. Each page has the words, the numbers, the sound and the sources of its drawing, and a link to the drawing.
import { FOLDER, REPO, mistake, pageOf } from '../src/core/pages.js'; import { go, slug } from '../src/core/doors.js'; import { SECTIONS, span } from '../src/core/library.js'; import { hz, midi, pretty } from '../src/core/music.js'; import { modelOf } from '../src/instruments/index.js'; import { REGIONS, UNREAD, regionOf } from '../src/core/world.js'; import { beside, scale } from '../src/core/tuning.js'; import { scenes } from '../src/scenes/index.js';
import { ensembles, json, lib, licensePage, models, others, pieces, read, sounds, there, tours } from './data.mjs';
/** The address of the site. */
export const HOME = read('index.html').match(/rel="canonical" href="([^"]+)"/)?.[1] || 'https://takenote.danielpetty.com/';
const KIND = { field: ['Instrument', 'Instruments'], workshop: ['Model that comes apart', 'Models that come apart'], stage: ['Ensemble', 'Ensembles'], score: ['Piece of music', 'Pieces of music'], world: ['Region', 'Regions of the world'], tour: ['Tour', 'Tours'] };
/** What the button to the drawing says. */
const OPEN = { field: 'See it in the 3D drawing', workshop: 'Take it apart and play it', stage: 'Go to the stage', score: 'Open the score and play it', world: 'See it on the map', tour: 'Start the tour' }, up = '../../';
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
const LANGUAGE = { de: 'German', fr: 'French', it: 'Italian', es: 'Spanish', other: 'Also called' }, PLACE = { orchestra: 'orchestra', chamber: 'chamber music', early: 'early music', opera: 'opera', band: 'band', church: 'church', folk: 'folk music', jazz: 'jazz', rock: 'rock and pop', studio: 'studio', electronic: 'electronic music', solo: 'solo', court: 'at court', ceremony: 'ceremonies', dance: 'dance', story: 'stories and songs', street: 'on the street' }, REL = { earlier: 'Before it', later: 'After it', relatives: 'Its relatives' };
const steps = n => { const k = Math.abs(n), o = k / 12; return Number.isInteger(o) ? `${o === 1 ? 'one octave' : `${o} octaves`}` : k === 1 ? 'one half step' : `${k} half steps`; };
/** The rows of numbers of an instrument. */
function numbers(x, { cite }) {
  const { range: r, written: w } = x, f = n => number(Math.round(hz(midi(n)))), rows = Object.entries(x.also || {}).filter(([, v]) => [v].flat().length).map(([k, v]) => { const names = esc([v].flat().join(', ')); return [LANGUAGE[k] || k, k === 'other' ? names : `<span lang="${k}">${names}</span>`]; });
  if (x.own?.length) rows.unshift(['In its own language', x.own.map(o => `<span lang="${esc(o.lang)}" dir="auto">${esc(o.text)}</span>${o.say ? ` (say ${esc(o.say)})` : ''}`).join(', ')]); if (x.home) rows.push(['Home', `${esc(x.home.place)}, ${link(`world:${x.home.region}`, regionOf(x.home.region).name)}${cite(x.home.ref)}`]); if (x.home?.people) rows.push(['Players', esc(x.home.people)]);
  rows.push(['Played', esc(span(x))]); if (x.scene?.length) rows.push(['Where', esc(x.scene.map(s => PLACE[s] || s).join(', '))]); if (r) rows.push(['Range', `${pretty(r.low)} to ${pretty(r.high)}, ${f(r.low)} to ${f(r.high)} Hz${cite(r.ref)}${r.note ? `<br>${esc(r.note)}` : ''}`]);
  if (x.tones) rows.push(['Its scale', `${esc(`${scale(x)} ${beside(x)}`.trim())}${cite(x.tones.ref)}`]); if (x.tuning) rows.push(['Open strings', x.tuning.map(pretty).join(', ')]); if (w?.shift) rows.push(['In a score', `It sounds ${steps(w.shift)} ${w.shift < 0 ? 'lower' : 'higher'} than written.`]); if (w?.clefs?.length) rows.push([w.clefs.length > 1 ? 'Clefs' : 'Clef', esc(w.clefs.join(', '))]);
  for (const s of x.sizes) rows.push([s.name, `${number(s.value)} ${esc(s.unit)}${cite(s.ref)}`]); if (x.materials?.length) rows.push(['Made of', esc(x.materials.join(', '))]); if (x.hs) rows.push(['Hornbostel-Sachs number', esc(x.hs)]); return table(rows);
}

/** The picture for a chat, for each page that has none of its own. The page itself does not show it: a jazz band says music also when it is small. index.html names it too. */
const MAIN = 'assets/share/ensemble-fargo-1940.jpg';
/** All pages as { path, scene, arg, name, title, what, image, body, about }. title: for the tab, when the name is there twice. about: the thing for a search engine, in the words of schema.org. */
export function things() {
  const out = [], put = (scene, arg, name, what, body, about, title = name) => { const own = `assets/share/${FOLDER[scene]}-${arg}.jpg`, model = `assets/share/${FOLDER.workshop}-${arg}.jpg`; out.push({ path: pageOf(scene, arg), scene, arg, name, title, what, body, about, image: there(own) ? own : scene === 'field' && there(model) ? model : null }); };
  const model = new Map(models.map(m => [m.id, m])), refs = ensembles.refs, year = x => (x ? `, ${x}` : ''), at = door => tours.filter(t => t.stops.some(([d]) => pageOf(...Object.values(go(d))) === pageOf(...Object.values(go(door))))).map(t => link(`tour:${t.id}`, `Tour: ${t.name}`));
  for (const x of lib.values()) {
    const s = sources(), bands = ensembles.items.filter(e => e.players.some(q => q.inst === x.id)), scores = pieces.filter(q => q.voices.some(v => v.inst === x.id));
    put('field', x.id, x.name, x.what, `${p(x.respect)}${part('How it works', p(x.how))}${model.has(x.id) ? `<p>${link(`workshop:${x.id}`, 'See its parts, one by one')}.</p>\n` : ''}${part('Names and numbers', numbers(x, s))}${sound(x.id, s)}${part('Good to know', list(x.quirks.map(q => esc(q.text) + s.cite(q.ref) + s.cite(q.more))))}${part('Music to hear it in', list(x.hear.map(h => `<b>${esc(h.work)}</b>, ${esc(h.by)}${year(h.year)}. ${esc(h.what || '')}${s.cite(h.ref)}`)))}${part('Where to meet it', list([...bands.map(e => link(`stage:${e.id}`, `${e.name}${year(e.year)}`)), ...scores.map(q => link(`score:${q.id}`, `Score: ${q.name}`)), ...at(`field:${x.id}`)]))}${part('Its family', Object.entries(REL).filter(([k]) => x.rel[k].length).map(([k, t]) => `<h3>${t}</h3>\n${list(x.rel[k].map(y => link(`field:${y.id}`, y.name)))}`).join('\n'))}${s.list(x.refs)}`, { '@type': 'Thing', name: x.name, alternateName: others(x) });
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
  const tales = json('regions', { items: [], refs: [] }); for (const r of REGIONS) { const s = sources(), l = [...lib.values()].filter(x => x.home?.region === r.id), story = tales.items.find(q => q.id === r.id)?.story || []; if (l.length) put('world', r.id, r.name, `${l.length} instrument${l.length === 1 ? '' : 's'} with a home in this region.`, `<p>${story.map(q => esc(q.text) + s.cite(tales.refs[q.ref])).join(' ')}</p>\n${SECTIONS.map(([k, title]) => part(title, list(l.filter(x => x.section === k).sort((a, b) => a.from - b.from).map(x => `${link(`field:${x.id}`, x.name)}, ${esc(x.home.place)}`)))).join('')}<p>${UNREAD}</p>\n${s.list()}`, { '@type': 'Place', name: r.name }); }
  // A tour: its stops in order. Each has its text, a link to the stop in the drawing, and a link to the text page of what it shows.
  const page = new Map(out.map(t => [t.path, t]));
  for (const t of tours) { const seen = t.stops.map(([d]) => page.get(pageOf(...Object.values(go(d))))); put('tour', t.id, t.name, t.what, part(`Its ${t.stops.length} stops`, `<ol>\n${t.stops.map(([d, says], i) => `<li>${p(says)}<p><a href="${up}${esc(drawing('tour', `${t.id}.${i + 1}`))}">Open stop ${i + 1}</a>${seen[i] ? ` \u00b7 ${link(d, `Read about it: ${seen[i].name}`)}` : ''}</p></li>`).join('\n')}\n</ol>`), { '@type': 'Thing', name: t.name }); }
  return out;
}
const frame = ({ title, about, address, image, up: to, body, thing }) => `<!DOCTYPE html>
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
<footer>TakeNote is an independent project. Names of makers and products belong to their owners, who have no part in it and do not endorse it. The recordings keep the licenses of their <a href="${REPO}/blob/main/SOURCES.md">sources</a>. <a href="${esc(mistake(HOME + address, {}))}" rel="noopener">Found a mistake? Tell us</a> on GitHub.</footer>
</body>
</html>
`;
/** The files of all text pages: Map of path -> text. */
export function pages() {
  const all = things(), out = new Map(), sorted = l => [...l].sort((a, b) => a.name.localeCompare(b.name, 'en')), names = l => `<ul class="columns">\n${sorted(l).map(t => `<li><a href="../${t.path}">${esc(t.name)}</a></li>`).join('\n')}\n</ul>`;
  for (const t of all) { const open = `${up}${esc(drawing(t.scene, t.arg))}`, apart = t.scene === 'field' && modelOf(t.arg)?.id === t.arg && all.some(m => m.scene === 'workshop' && m.arg === t.arg); out.set(`${t.path}index.html`, frame({ title: `${t.title} \u00b7 TakeNote`, about: short(t.what || t.title), address: t.path, image: t.image, up, thing: t.about, body: `<p class="kind">${KIND[t.scene][0]}</p>\n<h1>${esc(t.name)}</h1>\n${p(t.what)}\n${t.image ? `<a class="picture" href="${open}"><img src="${up}${t.image}" width="1200" height="630" alt="3D drawing: ${esc(t.name)}"></a>\n` : ''}<a class="open" href="${open}">${OPEN[t.scene]}</a>${apart ? `<a class="open" href="${up}${esc(drawing('workshop', t.arg))}">${OPEN.workshop}</a>` : ''}\n${t.body}` })); }
  const lists = Object.entries(KIND).map(([scene, [, name]]) => { const l = all.filter(t => t.scene === scene); return l.length ? `<h2>${name}</h2>\n${scene === 'field' ? SECTIONS.map(([id, title]) => [title, l.filter(t => lib.get(t.arg).section === id)]).filter(([, l]) => l.length).map(([title, l]) => `<h3>${title}</h3>\n${names(l)}`).join('\n') : names(l)}` : ''; }).filter(Boolean).join('\n');
  out.set('contents/index.html', frame({ title: 'All pages \u00b7 TakeNote', about: `${all.length} text pages about musical instruments, their parts, ensembles, scores and tours, each with its sources and a 3D drawing.`, address: 'contents/', image: MAIN, up: '../', body: `<h1>All pages</h1>\n<p>Each page has the words, the numbers and the sources of one drawing.</p>\n${lists}` }));
  out.set('404.html', frame({ title: 'Not found \u00b7 TakeNote', about: 'This page is not there. The list of all pages leads to each instrument.', address: '404.html', image: MAIN, up: HOME, body: `<h1>This page is not there</h1>\n<p>The address has changed, or it has a mistake. <a href="${HOME}contents/">All pages</a> has a link to each instrument, model, ensemble, piece and tour.</p>\n<a class="open" href="${HOME}">Open TakeNote</a>` })); // GitHub Pages shows it for each wrong address, at each depth, so its links are complete
  out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'contents/', ...all.map(t => t.path)].map(a => `<url><loc>${HOME}${a}</loc></url>`).join('\n')}\n</urlset>\n`); return out; // no robots.txt: a robot reads it only at the root of a host, and this site is a folder
}
/** The names at the top of the site folder that these pages make. */
export const TOPS = [...Object.values(FOLDER), 'contents', '404.html', 'sitemap.xml'];
