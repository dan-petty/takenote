// The data as a whole: each file keeps the rules, each door leads somewhere, and the files that tools write are fresh.
import test from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path';
import { bandFaults, bandParts, faults, fingerFaults, load, partFaults, regionFaults } from './check.mjs'; import { ensembles, json, lib, models, names, pieces, read, sounds, there, tours, guides } from './data.mjs'; import { lists, text, topics } from './search.mjs'; import { text as sources } from './sources.mjs'; import { faults as ideaFaults, index, part, questions, text as ideas } from './ideas.mjs';
import { GROUPS, WORLD } from '../src/core/library.js'; import { go, slug } from '../src/core/doors.js'; import { address, parse } from '../src/core/ranges.js'; import { readYear } from '../src/core/years.js'; import { regionOf } from '../src/core/world.js'; import { beside, place, rings, within } from '../src/core/globe.js'; import { AGES } from '../src/core/ages.js'; import { readIdea } from '../src/core/ideas.js'; import { catalogue, modelOf } from '../src/instruments/index.js'; import { recipes, there as fetched } from '../src/sound/recipes.js'; import { ROOMS } from '../src/scenes/practice.js'; import { read as howTo, write as wayTo, hasGuide } from '../src/core/play.js'; import { EXERCISES } from '../src/core/poses.js';
const none = (list, why) => assert.deepEqual(list, [], why);

test('each file of instruments keeps the rules of docs/DATA.md', () => { const files = load(), ids = new Set(files.flatMap(f => f.file.items.map(x => x.id))); assert.deepEqual(files.map(f => f.name.slice(0, -5)).sort(), [...GROUPS, ...WORLD].sort(), 'the page loads the groups of src/core/library.js'); none(files.flatMap(({ name, file }) => faults(file, ids).map(f => `${name}: ${f}`))); });
test('no instrument has its home in the sea of the map', () => { const { land } = rings(JSON.parse(read('data/land.json'))); none([...lib.values()].filter(x => { const p = place(x.home.at); return !land.some(r => within(r, p) || beside(r, p) < .02) && x.id !== 'garamut' /* Baluan is too small for the file: the page draws a round plate for it */; }).map(x => `${x.id}: ${x.home.at}. Run tools/land.mjs again`)); });
test('each region has its story with sources', () => none(regionFaults(JSON.parse(read('data/regions.json')), new Map([...lib.values()].map(x => [x.id, x.home.region])))));
test('no instrument is there twice', () => { const ids = load().flatMap(f => f.file.items.map(x => x.id)); none(ids.filter((x, i) => ids.indexOf(x) !== i)); });
/** All words in quotes in the file of a model and in the shared files that it imports, in the form of an address; a name with a value in it, such as `${inch} inch drum`, fits each value. A model needs three.js, so its list of parts cannot be read here. */
function quotes(m) {
  const seen = new Set(), walk = f => { if (seen.has(f) || !there(f)) return ''; seen.add(f); const code = read(f); return code + [...code.matchAll(/from\s+['"](\.[^'"]+)['"]/g)].map(([, to]) => walk(path.posix.join(path.posix.dirname(f), to))).join('\n'); };
  const all = [...walk(`src/instruments/${m.id}.js`).matchAll(/(?<=(['"`]))[^'"`\n]{2,60}(?=\1)/g)].map(q => q[0]), made = all.filter(q => /\$\{[^}]*\}/.test(q) && q.replace(/\$\{[^}]*\}/g, '').trim().length > 4).map(q => new RegExp(`^${q.split(/\$\{[^}]*\}/).map(slug).filter(Boolean).join('.*')}$`.replace(/^\^/, q.startsWith('$') ? '^.+-' : '^').replace(/\$$/, q.endsWith('}') ? '-.+$' : '$')));
  const words = new Set(all.map(slug)); return { has: k => words.has(k) || made.some(r => r.test(k)) };
}
test('each text of a part keeps the rules of docs/MODELS.md, and its model has this part', () => {
  none(names('data/parts').flatMap(f => { const id = f.slice(0, -5), file = JSON.parse(read(`data/parts/${f}`)), bad = partFaults(file); if (file.id !== id) bad.push(`its id is ${file.id}`); if (!models.some(m => m.id === id)) bad.push('it has no model'); return bad.map(b => `${f}: ${b}`); }));
  none(models.flatMap(m => { const words = quotes(m); return Object.keys(m.parts).filter(k => !words.has(slug(k))).map(k => `${m.id} has no part ${k}`); }));
});
test('each model of the menu has its file', () => none(catalogue.filter(c => !there(`src/instruments/${c.id}.js`)).map(c => c.id)));
test('each model has a line for its title', () => none(models.filter(m => m.caption.length < 20).map(m => m.id)));

/** Does the page of a door exist? */
function exists(door) {
  const { scene, arg } = go(door); if (!arg) return ['field', 'range', 'stage', 'sound', 'score', 'practice', 'workshop', 'world', 'play', 'ideas', 'join'].includes(scene);
  if (scene === 'workshop') { const m = models.find(m => m.id === modelOf(arg)?.id), part = m && arg.slice(m.id.length + 1); return !!m && (!part || Object.keys(m.parts).some(k => slug(k) === part)); }
  if (scene === 'range') { const q = parse(arg, lib); return !!(q.one || q.filter || q.size) && parse(address(q), lib).one === q.one; }
  return { field: () => lib.has(arg) || readYear(arg) != null || AGES.some(a => arg === `period-${a.era}`), stage: () => ensembles.items.some(e => e.id === arg), score: () => arg === 'own' || pieces.some(p => p.id === arg), sound: () => topics().includes(arg), practice: () => ROOMS.some(r => r.id === arg), world: () => arg === 'travel' || !!regionOf(arg) || !!lib.get(arg.replace(/^travel-/, ''))?.home, tour: () => tours.some(t => t.id === arg), play: () => wayTo(howTo(arg, lib, new Set(Object.keys(EXERCISES)))) === arg, ideas: () => { const { id, view } = readIdea(arg), q = questions.find(q => q.id === id); return !!q && (view == null || (view >= 1 && view <= q.views.length)); }, join: () => arg === 'stay' || part.ways.some(w => w.id === arg) }[scene]?.() || false;
}
test('each door of the search leads to a page that is there', () => none(lists().flatMap(k => k.items.flatMap(([arg, , , , inner = []]) => [`${k.scene}:${arg}`, ...(k.part ? inner.map(t => `${k.scene}:${arg}-${slug(t)}`) : [])])).filter(d => !exists(d))));
test('each player of an ensemble has an instrument, and each number a source', () => { none(ensembles.items.flatMap(e => e.players.filter(p => !lib.has(p.inst)).map(p => `${e.id}: ${p.inst}`))); none(ensembles.items.flatMap(e => [...e.players, ...(e.quirks || [])].filter(p => !ensembles.refs[p.ref]).map(p => `${e.id}: ${p.inst || p.text}`))); assert.equal(new Set(ensembles.items.map(e => e.id)).size, ensembles.items.length); for (const e of ensembles.items) assert.match(e.id, /^[a-z0-9]+(-[a-z0-9]+)*$/); });
test('each instrument that a page of the scene Sound names is there', () => none([...(there('src/scenes/sound.js') ? read('src/scenes/sound.js') : '').matchAll(/\bdoors: \[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(d => d[1])).filter(d => !lib.has(d) && !modelOf(d))));
test('each sound has its files or its recipe, each recording a license, and each file a use', async () => {
  for (const { recipe } of Object.values(sounds.items)) await fetched(recipe);
  none(Object.entries(sounds.items).flatMap(([id, s]) => (s.files ? Object.values(s.files).filter(f => !there(`assets/sound/${f}`)).map(f => `${id}: no file ${f}`) : recipes[s.recipe] ? [] : [`${id}: no recipe ${s.recipe}`])));
  none(Object.entries(sounds.items).filter(([, s]) => s.files && !sounds.sources[s.source]?.license).map(([id]) => id)); const used = new Set(Object.values(sounds.items).flatMap(s => Object.values(s.files || {}))); none(names('assets/sound').flatMap(d => names(`assets/sound/${d}`).map(f => `${d}/${f}`)).filter(f => f.endsWith('.mp3') && !used.has(f)), 'nobody plays these files');
});
test('each stroke of an instrument without a scale has a field with its name on the page, so that a visitor can hear it', () => {
  const more = { 'drum-kit': 'its other strokes are for the scores' }; for (const [id, s] of Object.entries(sounds.items)) {
    const own = s.files ?? s.with?.strokes ?? s.with?.waves /* of a calculated drum or rattle */, files = Object.keys(own ?? {}), pads = s.pads ?? []; if (!s.unpitched) { assert.deepEqual(pads, [], id); continue; } if (files.length > 1 && !more[id]) assert.deepEqual(pads.map(p => `${p[0]}`).sort(), files.sort(), `${id}: put pads into its manifest`);
    none(pads.filter(([n, name]) => (own && !own[n]) || !name), id); assert.equal(new Set(pads.map(p => p[1])).size, pads.length, `${id}: two fields with one name`);
  }
});
test('each model that one can play has a sound, and its words for the visitor hold no note numbers', async () => {
  none(models.filter(m => /\bplay\b/.test(m.code) && !sounds.items[m.id]).map(m => m.id)); none(Object.entries(sounds.items).filter(([, s]) => /\(\d\d\b/.test(s.what)).map(([id, s]) => `${id}: ${s.what}`));
});
test('each piece of a composer has a source that SOURCES.md can name', () => { const recipes = there('tools/scores/recipes.json') ? JSON.parse(read('tools/scores/recipes.json')) : {}; none(pieces.filter(q => q.by && !recipes[q.id]?.url && !(recipes[q.id]?.print && recipes[q.id].license)).map(q => q.id), 'put the source into tools/scores/recipes.json'); });

test('each piece opens in the technique of its time', async () => { const { scenes } = await import('../src/scenes/index.js'), look = scenes.find(s => s.id === 'score').look, style = q => AGES[(q.year < 2000 ? AGES.findLast(a => q.year >= a.from).era : 0) - 1]?.style; none(pieces.filter(q => !look(q.id) || (style(q) && look(q.id) !== style(q))).map(q => `${q.id}: ${look(q.id)}`), 'put it into PIECES of src/core/ages.js'); });

test('each stop of a tour opens a page that is there', () => none(tours.flatMap(t => t.stops.filter(([d]) => !exists(d)).map(([d]) => `${t.id}: ${d}`))));
test('a tour has a name for the address, no stop twice, texts that fit in the box, and notes that can be played', () => {
  assert.equal(new Set(tours.map(t => t.id)).size, tours.length);
  for (const t of tours) { assert.match(t.id, /^[a-z0-9-]+$/); assert.ok(t.name && t.what, t.id); assert.equal(new Set(t.stops.map(s => s[0])).size, t.stops.length, t.id); assert.ok(t.stops.length >= 4 && t.stops.length <= 12, `${t.id}: ${t.stops.length} stops`); for (const [d, says, notes] of t.stops) { assert.ok(says.length >= 40 && says.length <= 250, `${t.id}, ${d}: ${says.length} letters`); for (const [n, at, long] of notes || []) assert.ok(n >= 0 && n < 128 && at >= 0 && long > 0, `${t.id}, ${d}: ${[n, at, long]}`); } }
});

test('each piece of "Play along" keeps the rules of docs/DATA.md: full bars, a place to breathe, and a sound for each note of each instrument', async () => none(await bandFaults(lib, sounds)));
test('each player of "Play along" has a fingering for each note of each piece, and who adds a piece or a player reads what is missing', async () => {
  const parts = await bandParts(lib), facts = json('fingers'), { players } = facts, less = (id, row) => fingerFaults(parts.filter(p => p.who.id === id), { ...facts, players: { ...players, [id]: { ...players[id], ...row } } }).faults; none(fingerFaults(parts, facts).faults);
  const { G4, ...notes } = players.trumpet.notes, { 'joy tune': line, ...lines } = players.marimba.lines; assert.ok(less('trumpet', { notes }).includes('band-joy: trumpet: no fingering for the written note G4 in data/fingers.json, and no word why')); assert.ok(less('marimba', { lines }).includes('band-joy: marimba: needs a line "joy tune" in data/fingers.json')); assert.deepEqual(less('marimba', { lines: { ...lines, 'joy tune': line.slice(1) } }), ['band-joy: marimba: bar 1 has 4 notes, and 3 signs in data/fingers.json']); assert.deepEqual(less('marimba', { lines: { ...lines, 'joy tune': line.replace('LRLRL RLR', 'RLRLR LRL') } }), ['band-joy: marimba: bar 12: the left beater plays F5, far above the right one, so the arms cross']);
  assert.match(less('trumpet', { notes: { ...notes, G4: '1' } }).join(), /trumpet: not all its notes are in one tube/); assert.match(less('violin', { notes: { ...players.violin.notes, E4: [1, 3, 1] } }).join(), /violin: E4: place 3 on string 2 is another note/); const { cornet, ...others } = players; assert.deepEqual(fingerFaults(parts, { ...facts, players: others }).family, ['cornet'], 'the usual way of his family stands in for him');
});
test('the questions and the ways to take part keep the rules of docs/DATA.md, and each of their doors leads to a page', () => none(ideaFaults(exists)));
test('data/ideas/index.json is fresh', () => assert.ok(read('data/ideas/index.json') === ideas(index()), 'run: node tools/ideas.mjs'));

test('data/search.json is fresh', () => assert.ok(read('data/search.json') === text(lists()), 'run: node tools/search.mjs'));
test('SOURCES.md is fresh', () => assert.ok(read('SOURCES.md') === sources(), 'run: node tools/sources.mjs'));
test('a button "How to play it" leads to a guide, and each guide has its button', () => none([...lib.values()].filter(x => hasGuide(x) !== guides.has(x.id)).map(x => x.id)));
test('a calculated sound has the same notes as the scale in the data', () => none(Object.entries(sounds.items).filter(([id, s]) => { const own = lib.get(id)?.tones?.notes, made = s.with?.tones; return own && Array.isArray(made?.[0]) && made[0].length === 2 && JSON.stringify(own) !== JSON.stringify(made); }).map(([id]) => id)));
