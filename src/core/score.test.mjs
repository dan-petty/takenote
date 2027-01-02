// node --test src/core/score.test.mjs   The parser comes from the network once, see tools/scores/cdn.mjs.
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { KINDS } from './ages.js';
const S = await import('./score.js'), { parse, instrumentOf, handOf, reading, lengthName, spell, pack, unpack, packed } = S;
const data = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data'), json = f => JSON.parse(fs.readFileSync(path.join(data, f), 'utf8')), lib = new Map(fs.readdirSync(path.join(data, 'instruments')).flatMap(f => json(`instruments/${f}`).items.map(x => [x.id, x])));
const { pieces } = json('scores/index.json'), waiting = json('scores/waiting.json').pieces, all = [...pieces, ...waiting], abcOf = id => fs.readFileSync(path.join(data, `scores/${id}.abc`), 'utf8'), near = (a, b, d = .002) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`), head = (more = '') => `X:1\nM:4/4\nL:1/4\nQ:1/4=60\n${more}K:C\n`;

test('a scale becomes notes with times, steps and places in the text', () => {
  const abc = `${head()}C D ^F _B | c4 |`, { events, voices, bars, length, warnings } = parse(abc);
  assert.deepEqual(events.map(e => e.note), [60, 62, 66, 70, 72]); assert.deepEqual(events.map(e => e.step), [0, 1, 3, 6, 7]); assert.deepEqual(events.map(e => e.start), [0, 1, 2, 3, 4]);
  assert.deepEqual(events.map(e => abc.slice(...e.text)), ['C', 'D', '^F', '_B', 'c4']); assert.deepEqual(events.map(e => spell(e.note, e.step)), ['C4', 'D4', 'F\u266f4', 'B\u266d4', 'C5']);
  assert.equal(voices[0].id, 'grand-piano'); assert.deepEqual(bars, [{ at: 0, n: 1, w: 0 }, { at: 4, n: 2, w: 1 }]); near(length, 8, .1); assert.deepEqual(warnings, []);
});
test('tied notes are one note, and a louder mark gives more force', () => {
  const { events } = parse(`${head()}!pp!C2- C D | !ff!E4 |`); assert.equal(events.length, 3); near(events[0].long, 3); assert.ok(events[2].force > events[0].force + .3);
});
test('at a fermata the time stands still for all voices', () => {
  const { events } = parse(`${head('V:1 name="Flute"\nV:2 name="Oboe"\n')}V:1\nC2 !fermata!D2 | E4 |]\nV:2\nz4 | F4 |]\n`), at = v => events.filter(e => e.voice === v && e.note > 63)[0].start; near(at(0), 8); near(at(1), 8);
  near(parse(`${head()}C2 !fermata!D2 | E4 |]`, { hold: 1 }).events[2].start, 4);
});
test('a hold on a short note in a fast piece waits as long as a hold on a beat, and a hold on a rest is as it was', () => {
  const at = (music, tempo = '1/2=60', hold) => parse(`${head(`[Q:${tempo}]`).replace(/^Q:.*\n\[(.*)\]/m, '$1\n')}${music}`, { hold }).events.at(-1).start; near(at('C !fermata!D z2 | E4 |]'), 2 + 2); near(at('C !fermata!z z2 | E4 |]'), 2 + 1); near(at('C4 | !fermata!D4 | E4 |]'), 4 + 4); near(at('C !fermata!D z2 | E4 |]', '1/2=60', 1), 2);
  near(at('C4 [Q:1/4=60] | C !fermata!D z2 | E4 |]'), 2 + 4 + 2); // the beat of the tempo that counts there
});
test('a tie in a chord ends at its own note, and a sign on a tied note counts for the rest of the bar', () => {
  const says = music => parse(`X:1\nM:4/4\nL:1/4\nQ:1/4=60\nK:Cm\n${music} |]`).events.map(e => `${e.note} ${e.start} ${e.long}`); assert.deepEqual(says('[G,=Bg-]2 g2 | z4 | g4'), ['55 0 2', '71 0 2', '79 0 4', '79 8 4']); assert.deepEqual(says('[ce-g]2 [ce]2 | g4'), ['72 0 2', '75 0 4', '79 0 2', '72 2 2', '79 4 4']);
  assert.deepEqual(says('=a4- | =a2 a a | a4'), ['81 0 6', '81 6 1', '81 7 1', '80 8 4']); assert.deepEqual(says('=a4- | =a2 _a a'), ['81 0 6', '80 6 1', '80 7 1']); assert.deepEqual(says('|: c3 a- |1 a4 :|2 a4'), ['72 0 3', '80 3 5', '72 8 3', '80 11 5']);
});
test('a sforzando is louder than the notes around it, and in any strength at most as loud as possible', () => {
  const f = music => parse(`${head()}${music} |]`).events.map(e => e.force), [soft, hit, after] = f('!p!C4 | !sfz!C4 | C4'); near(hit, 1.5 * soft); near(after, soft); assert.equal(f('!ff!C4 | !sfz!C4')[1], 1); near(f('!p!C4 | L!sfz!C4')[1], 1.5 * soft, .01); for (const sign of ['!^!', '!marcato!', '!umarcato!']) near(f(`!p!C4 | ${sign}C4`)[1], 1.5 * soft);
});
test('loud= makes a voice softer than its signs, by so many dB of the sound', () => {
  const force = more => parse(`${head(`V:1 name="Violin I"\nV:2 name="Horn"${more}\n`)}V:1\n!f!c4 |]\nV:2\n!f!C4 |]\n`, { lib }), a = force(''), b = force(' loud=-4'); assert.deepEqual(b.warnings, []); assert.equal(a.events[0].force, b.events.find(e => e.voice === 0).force); const [p, q] = [a, b].map(s => s.events.find(e => e.voice === 1).force); near(20 * Math.log10((q / p) ** 1.4), -4, .01);
});
test('a crescendo that falls back to p grows on its way, and one that leads to f stays as the parser has it', () => {
  const f = music => parse(`${head()}${music} |]`).events.map(e => Math.round(e.force * 127)), flat = f('!p!CDEF GABc | c4'), up = f('!p!C!<(!DEF GAB!<)!c | !p!c4'); assert.deepEqual(up.map((v, i) => v - flat[i]), [0, 0, 5, 10, 15, 20, 25, 30, 0]);
  const loud = f('!p!!<(!CDEF GAB!<)!c | !f!c4'); assert.ok(loud[7] > flat[7] + 30); assert.equal(loud[8], 105);
});
test('loud= can change from a bar on, when the tune goes to another voice', () => {
  const at = more => parse(`${head(`V:1 name="Violin I"\nV:2 name="Cello" clef=bass${more}\n`).replace('M:', '%%setbarnb 140\nM:')}V:1\nc4 | c4 | c4 |]\nV:2\n!f!C,4 | C,4 | C,4 |]\n`, { lib }), a = at(''), b = at(' loud="-1 141:-4 142:0"'); assert.deepEqual(b.warnings, []);
  const by = [0, 1, 2].map(n => { const of = s => s.events.filter(e => e.voice === 1)[n].force; return 28 * Math.log10(of(b) / of(a)); }); by.forEach((dB, i) => near(dB, [-1, -4, 0][i], .01)); near(at(' loud="9 141:0"').events.filter(e => e.voice === 1)[1].force, a.events.filter(e => e.voice === 1)[1].force); /* also after a bar that has reached the full force */ assert.deepEqual(a.events.filter(e => !e.voice), b.events.filter(e => !e.voice).map((e, i) => ({ ...e, text: a.events.filter(e => !e.voice)[i].text, sign: a.events.filter(e => !e.voice)[i].sign })));
});
test('a hairpin that ends at the bar line leads to the last note before it, and a held note falls back to p there', () => {
  const v = parse(`${head()}!p!c4 | !<(!(d e A) f-!<)! | !p!f g2 a |]`).events; assert.deepEqual(v.map(e => Math.round(e.force * 127)), [60, 60, 60, 70, 80, 50, 50]); near(v[4].grow.at(-1)[1], 50 / 80);
});
test('the same sign once more at a tied note changes nothing, wherever the note began in the bar', () => { for (const music of ['!p!c3 d- | !p!d4', '!p!c4- | !p!c4', '!p!c3 z/ d/- | !p!d4']) { const e = parse(`${head()}${music} |]`).events.at(-1); near(e.grow.at(-1)[1], 1); } });
test('loud= changes at its bar also within a held note', () => {
  const [e] = parse(`${head(`V:1 name="Horn" loud="0 2:-6"\n`)}V:1\n!f!C4- | !f!C4 |]\n`, { lib }).events; near(28 * Math.log10(e.grow.at(-1)[1]), -6, .01); near(e.grow[1][1], 1); near(e.force, 105 / 127);
});
test('a held note goes on in the strength of a new sign, at once or along a hairpin', () => {
  const [e] = parse(`${head()}!f!!>(!C4-!>)! | !p!C4- | C4 |]`).events; near(e.long, 12); assert.deepEqual(e.grow, [[0, 1], [4, 60 / 105]]);
  const [s] = parse(`${head()}!p!C4- | !f!C4 |]`).events; assert.deepEqual(s.grow.map(([t, by]) => [+t.toFixed(2), +by.toFixed(2)]), [[0, 1], [4, 1], [4.08, 1.75]]); assert.equal(parse(`${head()}!p!C4- | C4 | !f!C4 |]`).events[0].grow, undefined);
});
test('a held note in a longer hairpin grows as far as the note after it, also when loud= changes on the way', () => {
  for (const [from, sign, to, way] of [['p', '<', 'ff', 1], ['f', '>', 'pp', -1]]) for (const loud of ['', ' loud="-3 3:-9"']) {
    const [e, next] = parse(`${head(`V:1 name="Horn"${loud}\n`)}V:1\n!${from}!!${sign}(!C4- | C4- | C4 | D4 | E4!${sign})! | !${to}!E4 |]\n`, { lib }).events, end = e.grow.at(-1); near(end[0], e.long); near(e.force * end[1], next.force); if (!loud) e.grow.forEach(([, g], i) => assert.ok(!i || way * (g - e.grow[i - 1][1]) > 0));
  }
});
test('the notes of a natural trumpet go down with its key', () => {
  const says = name => parse(`${head(`V:1 name="${name}"\n`)}V:1\nG,4 |]`, { lib }).warnings.join(); assert.equal(says('Natural trumpet in C'), ''); assert.match(says('Natural trumpet in D'), /too low.*A3/); assert.match(says('Natural trumpet'), /too low/);
});
test('rows of voices belong to the right player, also when one has more lines than the other', () => {
  const { events, warnings } = parse(`${head('V:1 name="Flute"\nV:2 name="Cello" clef=bass\n')}V:1\nc4 |\nd4 |\ne4 |]\nV:2\nC,4 | D,4 | E,4 |]\n`); assert.deepEqual(events.map(e => [e.voice, e.start, e.note]), [[0, 0, 72], [1, 0, 48], [0, 4, 74], [1, 4, 50], [0, 8, 76], [1, 8, 52]]); assert.deepEqual(warnings, []);
});
test('names find their instruments, with or without the library', () => {
  for (const [name, id] of [['Violin I', 'violin'], ['Violini II', 'violin'], ['Vn1', 'violin'], ['Horn in F', 'french-horn'], ['Horns in E\u266d', 'french-horn'], ['Natural horn in D', 'natural-horn'], ['Bb Clarinet 2', 'clarinet'], ['Clarinet in B\u266d', 'clarinet'], ['Bass clarinet in B\u266d', 'bass-clarinet'], ['Double basses', 'double-bass'], ['Piano, right hand', 'grand-piano'], ['Four bassoons', 'bassoon'], ['TR-808, cowbell', 'tr-808'], ['Alto sax', 'alto-saxophone'], ['Fl. 1', 'flute'], ['Violoncello', 'cello'], ['Oboe (quail)', 'oboe']]) for (const l of [undefined, lib]) assert.equal(instrumentOf(name, l), id, name);
  assert.equal(instrumentOf('xyz', lib), null); assert.equal(handOf('Piano, right hand'), 'right'); assert.equal(handOf('Piano (left hand)'), 'left'); assert.equal(handOf('Violin'), null); for (const [id, x] of lib) assert.equal(instrumentOf(x.name, lib), id, x.name);
});
test('all instruments that the table names are in the library', () => { for (const m of fs.readFileSync(fileURLToPath(new URL('./score.js', import.meta.url)), 'utf8').match(/const ALSO = \{[\s\S]*?\n\};/)[0].matchAll(/^\s+|(?:^|, )(?:'([a-z0-9-]+)'|([a-z]\w*)): '/gm)) { const id = m[1] || m[2]; if (id) assert.ok(lib.has(id), id); } });
test('a voice without a known name gets a piano, or a drum kit, and the page says so', () => {
  const r = parse(`${head('V:1 name="Zorp"\nV:2 name="Blam" clef=perc\n')}V:1\nC4 |]\nV:2\nF4 |]\n`, { lib }); assert.deepEqual(r.voices.map(v => v.id), ['grand-piano', 'drum-kit']); assert.equal(r.voices[0].known, false); assert.match(r.warnings[0], /Zorp.*piano/);
});
test('a dot makes a note half as long in each tempo, also after the tempo has changed', () => {
  for (const q of [60, 138, 200]) { const [a, b] = parse(`X:1\nM:4/4\nL:1/4\nQ:1/4=${q}\nK:C\n.c2 d2 |]`).events; near(a.dur, 60 / q); near(b.dur, 120 / q); } const { events } = parse(`${head()}.c4 | [Q:1/4=120].c4 |]`); near(events[0].dur, 2); near(events[1].dur, 1);
});
test('dots under a slur make separate notes of three quarters of their length, and a dot on the last note alone makes a short one', () => {
  const of = music => parse(`${head()}${music} |]`).events, said = music => of(music).map(e => [e.slur ? 'bound' : +(e.dur / e.long).toFixed(3), !!e.apart]), P = [.75, true], S = [.5, true], B = ['bound', false], W = [1, false];
  assert.deepEqual(said('(.c .d .e) f'), [P, P, P, W]); assert.deepEqual(said('(c .d) .e2'), [B, S, S]); assert.deepEqual(said('(c .d e) f'), [B, P, W, W]); assert.deepEqual(said('(.[ce] .[df]) z2'), [P, P, P, P]); assert.deepEqual(said('(.c2 .d2 | .e2) z2'), [P, P, P]); assert.deepEqual(said('(.c !trill!d) .e2').at(-1), S);
  for (const q of [60, 138]) near(parse(`X:1\nM:4/4\nL:1/4\nQ:1/4=${q}\nK:C\n(.c .d) e2 |]`).events[0].dur, .75 * 60 / q); const [viola] = ['emperor-quartet'].map(id => parse(abcOf(id)).events.filter(e => e.apart)); assert.ok(viola.length === 4 && viola.every(e => Math.abs(e.dur / e.long - .75) < .01), 'the viola of the Emperor quartet');
});
test('three small notes that lead up to a note come before its beat, and one or two, and a broken chord, begin on it', () => {
  const { events } = parse(`${head()}c {^ga^a}b c'2 |]`), at = n => events.find(e => e.note === n); near(at(83).start, 1); near(at(83).long, 1); assert.deepEqual([80, 81, 82].map(n => +at(n).start.toFixed(2)), [.82, .88, .94]); assert.deepEqual([80, 81, 82].map(n => at(n).grace), [1, 2, 3]);
  for (const small of ['{a}', '{^ga}', '{Gdb}']) near(parse(`${head()}c ${small}b c'2 |]`).events.find(e => e.grace).start, 1);
});
test('from "pizz." to "arco" the strings are plucked, and the words change nothing else', () => {
  const text = (a, b) => `${head('V:1 name="Cello" clef=bass\n')}V:1\n${a}C, D, | ${b}E,4 |]`, { events, warnings } = parse(text('"^pizz."', '"^arco"')); assert.deepEqual(warnings, []); assert.deepEqual(events.map(e => !!e.pluck), [true, true, false]); assert.deepEqual(events.map(({ pluck: _, text: __, sign: ___, ...e }) => e), parse(text('', '')).events.map(({ text: __, sign: ___, ...e }) => e));
});
test('each note of a chord and of a trill has its own letter', () => {
  const says = (key, music) => parse(`X:1\nM:4/4\nL:1/4\nQ:1/4=60\nK:${key}\n${music} |]`).events.map(e => spell(e.note, e.step)), f = '\u266d', s = '\u266f';
  assert.deepEqual(says('Ab', '[FA_c]4'), ['F4', `A${f}4`, `C${f}5`]); assert.deepEqual(says('Eb', '[DE]4'), ['D4', `E${f}4`]); assert.deepEqual(says('C', '^^F4'), [`F${s}${s}4`]); assert.deepEqual(new Set(says('Eb', '!trill!B4')), new Set(['C5', `B${f}4`])); assert.deepEqual(new Set(says('D', '!trill!E4')), new Set([`F${s}4`, 'E4']));
  assert.deepEqual(parse(`X:1\nM:4/4\nL:1/4\nQ:1/4=60\nK:C clef=bass-8\nC4 |]`).events.map(e => spell(e.note, e.step)), ['C3']);
});
test('no note of a piece has a strange name', () => { for (const p of pieces) for (const { events, voices } of [parse(abcOf(p.id), { lib })]) for (const e of events) if (!voices[e.voice].drums) assert.ok(Math.abs(e.note - S.natural(e.step)) <= (/\^\^|__/.test(abcOf(p.id).slice(...e.text)) ? 2 : 1) /* a double sharp that the composer wrote */, `${p.id}: ${spell(e.note, e.step)}`); });
test('drums: a letter is a drum', () => { const { events } = parse(`${head('V:1 name="Drum kit" clef=perc\n')}V:1\nF c g ^g |]`); assert.deepEqual(events.map(e => e.note), [36, 38, 42, 46]); assert.equal(S.drumName(42), 'closed hi-hat'); assert.equal(S.drumName(42, 'turntable'), 'transform scratch'); assert.equal(S.drumName(62, 'frame-drum'), 'muted stroke'); });
test('mistakes are told in plain words with the right line', () => {
  const says = t => parse(t, { lib }).warnings.join(' '), two = 'V:1 name="Flute"\nV:2 name="Oboe"\n'; assert.match(says(`${head()}C D ? E F |]`), /Line 6: the sign \? has no meaning/); assert.match(says(`${head(two)}V:1\nC4 |\nD4 |]\nV:2\nC4 |\nD3 ? E |]\n`), /Line 13: the sign \?/);
  assert.match(says(`${head()}C D E F | G A B | c4 |]`), /Line 6: bar 2 of .* has 3 quarter notes, and 4 fit into it/); assert.match(says('X:1\nM:4/4\nL:1/4\nK:C\nC4 |]'), /no line Q:/); assert.match(says(`${head('V:1 name="Flute"\n')}V:1\nC,,4 |]`), /too low for this instrument: Flute/); assert.deepEqual(parse('').events, []); assert.match(says(`${head()}C4 |]\n\n${head()}D4 |]`), /holds 2 scores.*the first one/);
});
test('what the player reads', () => {
  const r = (name, id, clef = 'treble') => reading({ name, clef }, lib.get(id)); assert.deepEqual(r('Horn in F', 'french-horn'), { key: 'F', shift: -7, steps: -4, clef: 'treble' }); assert.equal(r('Natural horn in E flat', 'natural-horn').shift, -9); assert.equal(r('Horn 1 in C', 'french-horn').shift, -12); assert.equal(r('Clarinet in A', 'clarinet').shift, -3); assert.equal(r('Clarinet', 'clarinet').shift, -2); assert.equal(r('Double bass', 'double-bass', 'bass').shift, -12); assert.equal(r('Violin', 'violin'), null); assert.equal(r('Natural trumpet in C', 'natural-trumpet'), null);
});
test('lengths have names', () => { assert.equal(lengthName(1 / 8), 'an eighth note'); assert.equal(lengthName(3 / 8), 'a dotted quarter note'); assert.equal(lengthName(1 / 12), 'an eighth note of a triplet'); });
test('a score fits into an address and comes back', async () => { const abc = abcOf('beethoven-5'), a = await pack(abc); assert.ok(packed(a) && /^pako:[\w-]+$/.test(a) && a.length < 2500, `${a.length}`); assert.equal(await unpack(a), abc); await assert.rejects(unpack(a.slice(0, -40))); await assert.rejects(unpack('pako:abc')); const bomb = await pack('C'.repeat(400000)); assert.ok(bomb.length < 2000); await assert.rejects(unpack(bomb), /too long/); });

test('a new tempo counts for all voices, also when only one of them names it, and its bars are still full', () => {
  const abc = (one, two) => `X:1\nM:3/4\nL:1/4\nQ:1/4=60\nV:1 name="Violin I"\nV:2 name="Cello"\nK:C\nV:1\nC D E | ${one}F G A | [M:2/4] B c |]\nV:2\nC3 | ${two}C3 | [M:2/4] C2 |]\n`, q = '[Q:1/4=120]', a = parse(abc(q, '')), b = parse(abc(q, q)), c = parse(abc('', q));
  for (const { events, bars, warnings, length } of [a, b, c]) { assert.deepEqual(warnings, []); assert.deepEqual(events.filter(e => e.voice === 0).map(e => +e.start.toFixed(3)), [0, 1, 2, 3, 3.5, 4, 4.5, 5]); assert.deepEqual(events.filter(e => e.voice === 1).map(e => +e.long.toFixed(3)), [3, 1.5, 1]); assert.deepEqual(events.filter(e => e.voice === 1).map(e => +e.whole.toFixed(3)), [.75, .75, .5]); assert.deepEqual(bars.map(b => +b.at.toFixed(3)), [0, 3, 4.5]); near(length, 5.5, .1); }
});
test('a good player goes above the usual range, but a key that is not there is a mistake', () => {
  const says = (name, note) => parse(`${head(`V:1 name="${name}"\n`)}V:1\n${note}4 |]`, { lib }).warnings.join(); assert.equal(says('Trumpet', "c'"), ''); assert.match(says('Trumpet', "c''"), /too high/); assert.equal(says('Double bass', 'C,,,'), ''); assert.match(says('Violin I', 'F,'), /too low/); assert.match(says('Piano', "c''''"), /too high/);
});
test('the list of pieces is complete and in the order of time', () => {
  assert.ok(pieces.length >= 16); assert.equal(new Set(pieces.map(p => p.id)).size, pieces.length); const years = pieces.map(p => p.year); assert.deepEqual(years, [...years].sort((a, b) => a - b)); for (const p of pieces) assert.ok(fs.existsSync(path.join(data, `scores/${p.id}.abc`)), p.id);
  for (const p of all) { for (const k of ['name', 'composer', 'bars', 'listen', 'source', 'license']) assert.ok(p[k], `${p.id}: ${k}`); assert.ok(p.own || /^https:/.test(p.url), p.id); assert.ok(!/[\u2013\u2014]| - /.test([p.listen, p.left, ...(p.places || []).flatMap(q => [q.name, q.listen])].join(' ')), p.id); if (p.places) { assert.ok(p.places.length >= 2 && p.places.length <= 5 && p.places.every(q => q.name && q.listen), p.id); assert.ok(p.places.every((q, i, l) => !i || q.bar > l[i - 1].bar), p.id); } }
});
test('a piece that waits is complete, says for what it waits, and the page does not know it yet', async () => {
  const { pieces: known } = await import('../../tools/data.mjs'); for (const p of waiting) { assert.ok(p.waits?.length > 30, p.id); assert.ok(fs.existsSync(path.join(data, `scores/${p.id}.abc`)), p.id); assert.ok(![...pieces, ...known].some(q => q.id === p.id), p.id); } assert.ok(!pieces.some(p => p.waits)); assert.equal(known.length, pieces.length);
});
test('each piece has a kind of music that a visitor knows, and words of respect have a source', () => {
  for (const p of pieces) { assert.ok(KINDS.includes(p.kind), `${p.id}: ${p.kind}`); if (p.respect) { const { text, source: [title, url] } = p.respect; assert.match(text, /^[A-Z].*\.$/, p.id); assert.ok(text.length < 200 && !/[\u2013\u2014]| - /.test(text), p.id); assert.ok(title && /^https:/.test(url), p.id); } } for (const k of KINDS) assert.ok(pieces.filter(p => p.kind === k).length > 1, k);
});
test('a whole section has places, and when a short piece belongs to it they lead to each other', () => {
  const long = all.filter(p => p.lasts); assert.ok(long.length); for (const p of long) { const short = p.of && pieces.find(q => q.id === p.of), { length } = parse(abcOf(p.id), { lib }); assert.ok(p.places.length >= 3 && Math.abs(p.lasts - length) < 1.5, `${p.id}: ${length} s`); if (!p.of) continue; assert.ok(short && !short.of, p.id); assert.equal(short.composer, p.composer); assert.equal(pieces.filter(q => q.of === p.of).length, 1); }
});
test('a number that would stop the page is refused at once, and a long rest is not', () => {
  for (const abc of [`${head()}C z999999999 | C`, `${head()}Z99999999 | C`, `${head()}C`.replace('M:4/4', 'M:99999999/4'), `${head()}${'TC999 |'.repeat(5000)}`, `${head()}C|`.replace('M:4/4', 'M:4/0'), `${head()}C [M:4/0] D|`, `${head()}|:C|1-9999 D:|2 E|`, `${head()}${'C&'.repeat(1000)}C|`, `${head()}[${'C'.repeat(5000)}]|`, `${head()}${Array.from({ length: 1000 }, (_, i) => `V:${i}\nC|`).join('\n')}`]) { const from = performance.now(), r = parse(abc); assert.equal(r.events.length, 0); assert.match(r.warnings[0], /too long/); assert.ok(performance.now() - from < 5000); }
  assert.equal(parse(`${head()}C4 | Z128 | C4 |`).events.length, 2);
  for (const line of ['T:Suite [1720]', 'C:Bach |1720', 'V:1\n"^[1824]"C D|', '|:C D|1,3 E F:|2 G A|']) assert.ok(parse(`${head(line.startsWith('V') || line.startsWith('|') ? '' : `${line}\n`)}${line.startsWith('V') || line.startsWith('|') ? line : 'C D|'}`).events.length > 1, line);
});
test('a line that is only half typed gives no note without a length, and its message has no code in it', () => {
  for (const line of ['M:3', 'M:0/0', 'M:3/', 'M:x', 'Q:1/4=', 'Q:1/0=80', 'K:C clef=']) { const r = parse(`X:1\nM:4/4\nL:1/8\nQ:1/4=80\nK:C\nC D E |`.replace(new RegExp(`^${line[0]}:.*`, 'm'), line)); assert.ok(r.events.every(e => Number.isFinite(e.start) && e.long > 0), line); assert.ok(r.warnings.length && !r.warnings.some(w => /<|TypeError|NaN/.test(w)), `${line}: ${r.warnings}`); }
});
for (const p of all) test(`the score of ${p.id}: no warning, 8 to 40 seconds or a whole section with its places, its instruments, and notes that they have`, () => {
  const { events, voices, warnings, length, bars } = parse(abcOf(p.id), { lib }); assert.deepEqual(warnings, []); assert.ok(Math.round(length) >= 8 && Math.round(length) <= (p.places ? 240 : 40), `${length} s`); for (const { bar } of p.places || []) assert.ok(bars.some(b => b.n === bar), `bar ${bar}`); assert.deepEqual(new Set(voices.map(v => v.id)), new Set(p.ids)); assert.ok(voices.every(v => v.known && v.name)); assert.ok(events.every(e => e.dur > 0 && e.force > 0 && e.force <= 1)); const abc = abcOf(p.id); for (const e of events) assert.match(abc.slice(...e.text), /^[^\s|][^|]*[^\s|]?$/, abc.slice(...e.text));
});

test('a staff cannot show a scale of its own: a piano plays these notes, and the page says why', () => {
  const x = [...lib.values()].find(x => x.tones), r = parse(`${head(`V:1 name="${x.name}"\n`)}V:1\nC4 |]\n`, { lib }); assert.equal(r.voices[0].id, 'grand-piano'); assert.ok(r.events.every(e => e.id === 'grand-piano')); assert.match(r.warnings.join(), /staff cannot show the scale/); assert.ok(r.warnings.join().includes(x.name));
});
test('a comma stands behind its note, and behind the last part of a tied one', () => { const r = parse(`${head('V:1 name="Trumpet"\n')}V:1\n!breath!C2 D2- !breath!D2 E2 |]\n`, { lib }); assert.deepEqual(r.warnings, []); assert.deepEqual(r.events.map(e => !!e.breath), [true, true, false]); });
test('a note can have several marks, and each part of a tied note its own ones', () => {
  const r = parse(`${head('V:1 name="Trumpet"\n')}V:1\n!slide!!fall!C !accent!!bend!D2- !fall!D | !fall![CE]4 |]\n`, { lib }), says = r.events.map(e => (e.marks ?? []).map(m => m.mark).join()); assert.deepEqual(r.warnings, []); assert.deepEqual(says, ['slide,fall', 'bend,fall', 'fall', 'fall']);
  const [, d] = r.events, [bend, fall] = d.marks; assert.equal(bend.at, 0); assert.ok(Math.abs(fall.at - bend.long) < 1e-9 && Math.abs(fall.at + fall.long - d.long) < 1e-9); assert.ok(d.accent); assert.ok(!r.events[0].accent); assert.ok(parse(`${head('')}C !wobble!D |]\n`).warnings.join().includes('!wobble!'), 'a mark that nobody knows is still told');
});
test('the acid bass slides from E to D to C, and nowhere else: only there a note begins before the last one ends', () => {
  const { events } = parse(fs.readFileSync(new URL('../../data/scores/acid-bass.abc', import.meta.url), 'utf8'), { lib }), own = events.filter(e => e.id === 'tb-303'), slid = own.flatMap((e, i) => (i && e.start < own[i - 1].start + own[i - 1].dur ? [[own[i - 1].note, e.note]] : [])); assert.deepEqual(slid, Array(3).fill([[64, 62], [62, 60]]).flat());
});
test('a harmonica that is amplified has another sound, and the harmonica of its key', () => { const of = (name, key) => { const [e] = parse(`X:1\nM:4/4\nL:1/4\nQ:1/4=80\nV:1 name="${name}"\nK:${key}\nA4 |]\n`, { lib }).events; return [e.id, e.sound, e.harp]; }; assert.deepEqual(of('Amplified harmonica', 'A'), ['harmonica', 'blues-harmonica', 62]); assert.deepEqual(of('Harmonica, amplified', 'Bb'), ['harmonica', 'blues-harmonica', 63]); assert.deepEqual(of('Harmonica', 'A'), ['harmonica', undefined, undefined]); });
