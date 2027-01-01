import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as R from './ranges.js'; import { hz } from './music.js';
const ids = new Map([['violin', 1], ['bass', 1], ['bass-clarinet', 1], ['voice-box', 1]]);

test('the keyboard has the proportions of a real one', () => {
  assert.equal(R.place(12).left, 0); assert.equal(R.place(24).left, 7); assert.equal(R.SPAN, 64); assert.equal(R.place(60).x, 28.5);
  for (let n = R.LOW; n < R.HIGH; n++) assert.ok(R.place(n + 1).x > R.place(n).x, `key ${n}`); // from left to right
  for (let n = R.LOW; n <= R.HIGH; n++) { const p = R.place(n); if (p.black) { assert.ok(R.place(n - 1).right > p.left && R.place(n + 1).left < p.right, `black key ${n}`); } assert.ok(Math.abs(R.even(n) - p.x) < .26, `even ${n}`); }
});
test('a point of the keyboard finds its key', () => {
  for (let n = R.LOW; n <= R.HIGH; n++) { const p = R.place(n); assert.equal(R.keyAt(p.x, p.black ? .8 : .1), n); }
  assert.equal(R.keyAt(R.place(61).x, .1) === 61, false); /* in front of the black keys there are white ones only */ assert.equal(R.keyAt(-1, .5), null); assert.equal(R.keyAt(70, .5), null); assert.equal(R.keyAt(10, 1.2), null);
});
test('rows are sorted by family, with the lowest one at the back', () => {
  const list = R.pitched([{ id: 'b', name: 'B', section: 'strings', range: { low: 'G3', high: 'A7' } }, { id: 'a', name: 'A', section: 'strings', range: { low: 'C2', high: 'A5' } }, { id: 'd', name: 'D', section: 'percussion', range: null }, { id: 's', name: 'S', section: 'voice', range: { low: 'C4', high: 'C6' } }]);
  assert.deepEqual(list.map(r => r.id), ['s', 'b', 'a']); assert.ok(R.reaches(list[2], 36) && !R.reaches(list[2], 35));
});
test('an address and back', () => {
  for (const [arg, want] of [['', { filter: null, size: false, one: null }], ['violin', { filter: null, size: false, one: 'violin' }], ['size', { filter: null, size: true, one: null }], ['strings-size', { filter: 'strings', size: true, one: null }], ['size-bass-clarinet', { filter: null, size: true, one: 'bass-clarinet' }], ['voices', { filter: 'voice', size: false, one: null }], ['orchestra-size-violin', { filter: 'orchestra', size: true, one: 'violin' }], ['violin-size', { filter: null, size: true, one: 'violin' }], ['voice-box', { filter: null, size: false, one: 'voice-box' }], ['nonsense', { filter: null, size: false, one: null }]]) assert.deepEqual(R.parse(arg, ids), want, arg);
  for (const s of [{ filter: 'strings', size: false, one: null }, { filter: 'orchestra', size: true, one: 'violin' }, { filter: 'winds', size: true, one: null }]) assert.deepEqual(R.parse(R.address(s), ids), s); assert.equal(R.address({ filter: 'bowed', size: false, one: 'violin' }, 'bowed'), 'violin'); assert.equal(R.address({ filter: 'strings', size: false, one: 'violin' }, 'bowed'), 'strings-violin'); assert.deepEqual(R.parse('flutes-and-oboes-size', ids), { filter: 'flutes-and-oboes', size: true, one: null }); assert.equal(R.address({ filter: 'all', size: false, one: null }), '');
});
test('terraces rise to the back and do not touch', () => {
  const list = ['voice', 'voice', 'strings', 'strings', 'strings', 'brass'].map(section => ({ section })), { rows, floors, deep } = R.terraces(list, { pitch: 2, gap: 1, pad: .5, step: .6 });
  assert.equal(floors.length, 3); assert.deepEqual(floors.map(f => f.n), [2, 3, 1]); rows.forEach((r, i) => { const f = floors.find(f => f.section === list[i].section); assert.ok(r.z + 1 <= f.near + 1e-9 && r.z - 1 >= f.far - 1e-9, `row ${i} lies on its floor`); assert.equal(r.y, f.y); });
  for (let i = 1; i < floors.length; i++) { assert.ok(Math.abs(floors[i - 1].far - floors[i].near - 1) < 1e-9); assert.ok(floors[i].y > floors[i - 1].y); } assert.ok(deep > 0); assert.deepEqual(R.terraces([]).rows, []);
});
test('a pile of beams: no two of them in one place, and none hangs in the air', () => {
  const list = [[40, 80], [50, 60], [45, 62], [82, 90], [20, 100]].map(([low, high]) => ({ low, high })), l = R.pile(list); assert.deepEqual(l, [1, 3, 2, 1, 0]);
  list.forEach((a, i) => list.forEach((b, j) => { if (i < j && a.low <= b.high && b.low <= a.high) assert.notEqual(l[i], l[j]); }));
});
test('a mountain counts the instruments of each key', () => {
  const c = R.skyline([{ low: 12, high: 14 }, { low: 14, high: 20 }, { low: 30, high: 31 }]); assert.deepEqual(c.slice(0, 5), [1, 1, 2, 1, 1]); assert.equal(c[18], 1); assert.equal(c[17], 0);
  const o = R.outlines(c, .5); assert.equal(o.length, 2); for (const p of o) { assert.equal(p[0][1], 0); assert.equal(p.at(-1)[1], 0); for (let i = 1; i < p.length; i++) assert.ok(p[i][0] >= p[i - 1][0] && (p[i][0] === p[i - 1][0]) !== (p[i][1] === p[i - 1][1]), 'level or upright'); } assert.equal(Math.max(...o[0].map(q => q[1])), 1);
  assert.equal(R.column(12)[0], 0); assert.equal(R.column(120)[1], 64); for (let n = 12; n < 120; n++) assert.equal(R.column(n)[1], R.column(n + 1)[0]);
});
test('the halves of a large family', () => {
  const r = { section: 'strings', x: { id: 'violin', group: 'bowed' } }; for (const f of ['all', 'orchestra', 'strings', 'bowed']) assert.ok(R.chosen(r, f), f); for (const f of ['plucked', 'winds']) assert.ok(!R.chosen(r, f), f); assert.equal(R.homeOf(r), 'bowed'); assert.equal(R.kinOf('bowed'), 'strings'); assert.equal(R.kinOf('all'), 'all'); assert.equal(R.homeOf({ section: 'voice', x: { group: 'voice' } }), 'voice');
});
test('ranks keep things apart', () => { const list = [{ at: 0, wide: 2, tall: 3 }, { at: 1, wide: 2, tall: 1 }, { at: 5, wide: 1, tall: 1 }], r = R.ranks(list); assert.deepEqual(r, [1, 0, 0]); });
test('sentences', () => { assert.equal(R.reach(61, 196), '61 of 196 instruments can play this note.'); assert.equal(R.reach(0, 11, R.NOUN.voice), 'None of the 11 voices can play this note.'); assert.equal(R.reach(3, 3, R.NOUN.brass), 'All 3 brass instruments can play this note.'); assert.equal(R.tell(69), 'A4, 440 Hz'); assert.equal(R.long(.315), '32 cm'); assert.equal(R.long(2.585), '2.6 m'); assert.ok(R.about(12).startsWith('Below')); assert.ok(hz(15) < 20 && hz(16) > 20); });
test('the measure of an instrument is its tube, or its whole length', () => {
  const all = fs.readdirSync(new URL('../../data/instruments/', import.meta.url)).flatMap(f => JSON.parse(fs.readFileSync(new URL(`../../data/instruments/${f}`, import.meta.url))).items), of = id => R.measure(all.find(x => x.id === id) || {});
  for (const [id, m] of [['violin', .59], ['bassoon', 2.585], ['flute', .67], ['clarinet', .66], ['pipe-organ', 11], ['basset-clarinet', .89], ['cello', 1.24], ['serpent', 2.302], ['soprano', .141], ['grand-piano', 2.74], ['clavichord', 1.79], ['siku', .29], ['launeddas', .722], ['morin-khuur', 1.15]]) if (all.some(x => x.id === id)) assert.ok(Math.abs(of(id).value - m) < 1e-9, `${id}: ${of(id).value}`);
  for (const x of all) if (x.range && x.sizes?.length) { const m = R.measure(x); if (m) assert.ok(m.value > .02 && m.value < 40, `${x.id} ${m.value}`); }
  for (const x of all) assert.ok(R.rule(x), x.id); const share = id => R.SHARE[R.rule(all.find(x => x.id === id))]; assert.equal(share('clarinet'), .25); assert.equal(share('flute'), .5); assert.equal(share('duduk'), .25); assert.equal(R.rule(all.find(x => x.id === 'santur')), 'string'); assert.equal(R.rule({ section: 'voice' }), 'voice');
});
test('the idea of the page holds: half a wave for an open tube, a quarter for a closed one', () => {
  const near = (m, n, k, by) => assert.ok(Math.abs(m / (R.waveOf(n) * k) - 1) < by, `${m} beside ${R.waveOf(n) * k}`); near(.67, 59, .5, .08); /* flute, B3 */ near(2.585, 34, .5, .15); /* bassoon, Bb1 */ near(.66, 50, .25, .15); /* clarinet, D3 */ near(11, 12, .5, .06); /* organ, C0 */ near(.98, 41, .25, .05); /* arghul, F2 */
});

test('names on top of standing things cover nothing', () => {
  const flute = { from: 10, to: 11, tall: 5, wide: 2.3 }, tuba = { from: 11.4, to: 12.4, tall: 9, wide: 2 }, two = R.tops([flute, tuba], 1);
  assert.deepEqual(two.map(o => [o.i, o.x, o.align]), [[0, 11, 'end'], [1, 11.9, 'middle']]); // the tuba is higher, so the name of the flute goes to the other side
  assert.ok(two[0].y >= 5); assert.deepEqual(R.tops([flute, tuba, { from: 8, to: 9, tall: 9 }], 1).map(o => o.i), [1]); // between two higher ones is no room
  assert.deepEqual(R.tops([{ from: 0, to: 1, tall: 2, wide: 2 }], 1).map(o => o.align), ['start']); assert.deepEqual(R.tops([tuba], 1, { taken: [[0, 64, 9, 20]] }), []);
  assert.ok(R.tops([flute], 1, { lines: [[0, 64, 5, 5.3]] })[0].y > 5.3); assert.equal(R.tops([flute], 1, { lines: [[0, 64, 5, 9]] }).length, 1); // over a line, but better on it than nowhere
});

test('thin rows: only some carry a name, the best known ones first', () => {
  const at = [0, -1, -2, -3, -4], rank = k => (k === 1 ? 0 : 9); assert.deepEqual(R.spaced(at, .9, rank), [0, 1, 2, 3, 4]); assert.deepEqual(R.spaced(at, 1.5, rank), [1, 3]); assert.deepEqual(R.spaced([], 1, rank), []);
});

test('measures that do not belong to the lowest note are left out', () => {
  const cm = (name, value) => ({ name, value, unit: 'cm' }), of = (...sizes) => R.measure({ sizes });
  assert.equal(of(cm('Shortest of a set of eight', 21)), null); assert.equal(of(cm('Length of each oval speaker', 20)), null); assert.equal(of(cm('Height, about', 180)).what, 'Height');
  assert.equal(of(cm('Height as it hangs', 67), cm('Length around the curve, without the crook', 87)).value, .87);
  assert.equal(R.rule({ id: 'aulos', section: 'winds', hs: '422' }), 'closed'); assert.equal(R.rule({ id: 'hammered-dulcimer', section: 'percussion' }), 'string');
});

test('tubes without holes and valves have gaps', () => {
  const [bugle, horn, trumpet] = R.pitched([{ id: 'bugle', name: 'Bugle', section: 'brass', range: { low: 'Bb3', high: 'F5' } }, { id: 'alphorn', name: 'Alphorn', section: 'brass', range: { low: 'F2', high: 'F5' } }, { id: 'trumpet', name: 'Trumpet', section: 'brass', range: { low: 'E3', high: 'Bb5' } }].reverse()).sort((a, b) => b.id.startsWith('b') - a.id.startsWith('b') || a.id.localeCompare(b.id));
  assert.deepEqual([...bugle.only], [58, 65, 70, 74, 77]); /* the five notes of all bugle calls */ assert.ok(R.reaches(bugle, 65)); assert.ok(!R.reaches(bugle, 64)); assert.ok(!R.reaches(bugle, 82)); assert.deepEqual(R.three(bugle), [58, 70, 77]);
  assert.equal(trumpet.only, null); assert.ok(R.reaches(trumpet, 64)); assert.equal(horn.only.size, 15); /* the tones 2 to 16 */ assert.equal(R.skyline([bugle, trumpet])[64 - R.LOW], 1); assert.equal(R.skyline([bugle, trumpet])[65 - R.LOW], 2);
});

test('the orchestra: each of its instruments is in the data and has a range', () => {
  const all = fs.readdirSync(new URL('../../data/instruments/', import.meta.url)).flatMap(f => JSON.parse(fs.readFileSync(new URL(`../../data/instruments/${f}`, import.meta.url))).items); for (const id of R.ORCHESTRA) { const x = all.find(x => x.id === id); assert.ok(x?.range && x.scene.includes('orchestra'), id); }
});

test('what swings: some instruments are not what their family says', () => {
  const rule = (id, section, hs) => R.rule({ id, section, hs }); assert.equal(rule('slide-whistle', 'winds', '421.221.312'), 'closed'); assert.equal(rule('oboe', 'winds', '422.112'), 'cone'); assert.equal(rule('flute', 'winds', '421.121.12'), 'open'); assert.equal(rule('pipe-and-tabor', 'percussion'), 'high');
  assert.equal(rule('clavinet', 'electronic'), 'string'); assert.equal(rule('keyboard-glockenspiel', 'keyboards', '111.222'), 'bar'); assert.equal(rule('positive-organ', 'keyboards'), 'lids'); assert.equal(rule('ocarina', 'winds', '421.221.42'), 'hollow');
  const mm = (name, value) => ({ name, value, unit: 'mm' }), size = (id, section, ...sizes) => R.measure({ id, section, sizes }); // without a tube or a string the longest side counts, and it is one of the instrument itself
  assert.equal(size('dx7', 'electronic', mm('Height', 102), mm('Width', 1018)).what, 'Width'); assert.equal(size('glockenspiel', 'percussion', mm('Length of the case', 760), mm('Height on its stand, highest setting', 940)).value, .76); assert.equal(size('steelpan', 'percussion', mm('Diameter of the drum', 595), mm('Height of the cut side of a lead pan', 140)).value, .595);
  assert.equal(size('upright-piano', 'keyboards', mm('Height', 1320), mm('Width', 1525)).what, 'Height');
});

// A note that a section does not have, with all instruments of the page, for each key of the piano.
const rows = R.pitched(fs.readdirSync(new URL('../../data/instruments/', import.meta.url)).flatMap(f => JSON.parse(fs.readFileSync(new URL(`../../data/instruments/${f}`, import.meta.url), 'utf8')).items)), sections = [...new Set(rows.map(r => r.section))].map(id => ({ id, list: rows.filter(r => r.section === id) })), PIANO = Array.from({ length: 88 }, (_, i) => 21 + i), can = (l, n) => l.filter(r => R.reaches(r, n)).length;
test('a mark says truly where a note lies beside a section', () => {
  for (const { id, list } of sections) for (const n of PIANO) {
    const out = R.beside(m => can(list, m) > 0, n), notes = PIANO.concat(R.LOW, ...Array.from({ length: R.HIGH - R.LOW }, (_, i) => R.LOW + i + 1)).filter(m => can(list, m)); if (can(list, n)) { assert.equal(out, null); continue; }
    assert.ok(can(list, out.to), `${id} ${n}`); assert.equal(out.far, Math.min(...notes.map(m => Math.abs(m - n)))); assert.equal(out.far, Math.abs(out.to - n)); assert.equal(out.side, Math.min(...notes) > n ? -1 : Math.max(...notes) < n ? 1 : 0);
  }
  const gap = R.beside(n => [60, 72].includes(n), 63); assert.deepEqual(gap, { side: 0, to: 60, far: 3, below: 60, above: 72 }); assert.equal(R.beside(() => false, 60), null);
});
test('a section without the note joins in the nearest octave that a good group of it can play', () => {
  for (const { id, list } of sections) for (const n of PIANO) {
    const at = R.octave(list, n), all = Array.from({ length: 9 }, (_, i) => [n - 12 * (i + 1), n + 12 * (i + 1)]).flat().filter(m => can(list, m)), most = Math.max(...all.map(m => can(list, m))); if (!all.length) { assert.equal(at, null); continue; }
    assert.equal(Math.abs(at - n) % 12, 0); assert.notEqual(at, n); assert.ok(can(list, at) >= Math.min(3, most), `${id} ${n}`); for (const m of all) if (Math.abs(m - n) < Math.abs(at - n)) assert.ok(can(list, m) < Math.min(3, most), `${id}: ${m} is nearer to ${n} than ${at}`);
  }
  const one = (...only) => ({ low: only[0], high: only.at(-1), only: new Set(only) }); assert.equal(R.octave([one(60)], 61), null); assert.equal(R.octave([one(48), one(48, 72), one(72)], 60, 2), 48); assert.equal(R.octave([one(48), one(72), one(72)], 60, 1), 72);
});
test('the words for a note that is not there', () => {
  assert.equal(R.shift(-12), 'an octave lower'); assert.equal(R.shift(24), 'two octaves higher');
  const x = (name, side, joins) => ({ name, side, joins }); assert.equal(R.missing([x('Voices', 1, -12)]), 'Too high for Voices: they join an octave lower.'); assert.equal(R.missing([x('Brass', 1, -12)]), 'Too high for Brass: it joins an octave lower.'); assert.equal(R.missing([x('Voices', 1, -24), x('Brass', 1, -12)]), 'Too high for Voices and Brass: they join lower.');
  assert.equal(R.missing([x('Voices', -1, 12), x('Percussion', 0, 12)]), 'Too low for Voices: they join an octave higher. Percussion has a gap here: it joins an octave higher.'); assert.equal(R.missing([x('Voices', 1, null)]), 'Too high for Voices.');
  assert.equal(R.distance({ side: -1, to: 55, far: 7 }), '7 keys below its lowest note, G3.'); assert.equal(R.distance({ side: 1, to: 84, far: 1 }, 'their'), '1 key above their highest note, C6.'); assert.equal(R.distance({ side: 0, below: 65, above: 70 }), 'between its notes F4 and B\u266d4.'); assert.equal(R.nearest(36, 60), 'Its nearest C is C4, two octaves higher.');
  assert.equal(R.lasting(52), 'about 50 seconds'); assert.equal(R.lasting(470), 'about 8 minutes');
});
test('a few play for a section: the best known ones, and not three of one kind while another kind is left out', () => {
  const kinds = l => l.map(x => x.kind + x.rank).join(' '), of = (kind, ...ranks) => ranks.map(rank => ({ kind, rank })), list = [...of('bow', 0, 0, 0, 0), ...of('lute', 0, 1, 2), ...of('harp', 1), ...of('zither', 2)]; assert.equal(kinds(R.band(list, 4)), 'bow0 lute0 harp1 bow0'); assert.equal(R.band(list, 9).length, 9); assert.deepEqual(R.band([], 4), []);
});
