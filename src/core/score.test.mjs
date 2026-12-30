// node --test src/core/score.test.mjs   The parser comes from the network once, see tools/scores/cdn.mjs.
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const S = await import('./score.js'), { parse, perform, instrumentOf, handOf, reading, lengthName, spell, pack, unpack, packed } = S;
const data = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data'), json = f => JSON.parse(fs.readFileSync(path.join(data, f), 'utf8')), lib = new Map(fs.readdirSync(path.join(data, 'instruments')).flatMap(f => json(`instruments/${f}`).items.map(x => [x.id, x])));
const { pieces } = json('scores/index.json'), abcOf = id => fs.readFileSync(path.join(data, `scores/${id}.abc`), 'utf8'), near = (a, b, d = .002) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`), head = (more = '') => `X:1\nM:4/4\nL:1/4\nQ:1/4=60\n${more}K:C\n`;

test('a scale becomes notes with times, steps and places in the text', () => {
  const abc = `${head()}C D ^F _B | c4 |`, { events, voices, bars, length, warnings } = parse(abc);
  assert.deepEqual(events.map(e => e.note), [60, 62, 66, 70, 72]); assert.deepEqual(events.map(e => e.step), [0, 1, 3, 6, 7]); assert.deepEqual(events.map(e => e.start), [0, 1, 2, 3, 4]);
  assert.deepEqual(events.map(e => abc.slice(...e.text)), ['C', 'D', '^F', '_B', 'c4']); assert.deepEqual(events.map(e => spell(e.note, e.step)), ['C4', 'D4', 'F\u266f4', 'B\u266d4', 'C5']);
  assert.equal(voices[0].id, 'grand-piano'); assert.deepEqual(bars, [{ at: 0, n: 1 }, { at: 4, n: 2 }]); near(length, 8, .1); assert.deepEqual(warnings, []);
});
test('tied notes are one note, and a louder mark gives more force', () => {
  const { events } = parse(`${head()}!pp!C2- C D | !ff!E4 |`); assert.equal(events.length, 3); near(events[0].long, 3); assert.ok(events[2].force > events[0].force + .3);
});
test('at a fermata the time stands still for all voices', () => {
  const { events } = parse(`${head('V:1 name="Flute"\nV:2 name="Oboe"\n')}V:1\nC2 !fermata!D2 | E4 |]\nV:2\nz4 | F4 |]\n`), at = v => events.filter(e => e.voice === v && e.note > 63)[0].start; near(at(0), 8); near(at(1), 8);
  near(parse(`${head()}C2 !fermata!D2 | E4 |]`, { hold: 1 }).events[2].start, 4);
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
test('each note of a chord and of a trill has its own letter', () => {
  const says = (key, music) => parse(`X:1\nM:4/4\nL:1/4\nQ:1/4=60\nK:${key}\n${music} |]`).events.map(e => spell(e.note, e.step)), f = '\u266d', s = '\u266f';
  assert.deepEqual(says('Ab', '[FA_c]4'), ['F4', `A${f}4`, `C${f}5`]); assert.deepEqual(says('Eb', '[DE]4'), ['D4', `E${f}4`]); assert.deepEqual(says('C', '^^F4'), [`F${s}${s}4`]); assert.deepEqual(new Set(says('Eb', '!trill!B4')), new Set(['C5', `B${f}4`])); assert.deepEqual(new Set(says('D', '!trill!E4')), new Set([`F${s}4`, 'E4']));
  assert.deepEqual(parse(`X:1\nM:4/4\nL:1/4\nQ:1/4=60\nK:C clef=bass-8\nC4 |]`).events.map(e => spell(e.note, e.step)), ['C3']);
});
test('no note of a piece has a strange name', () => { for (const p of pieces) for (const { events, voices } of [parse(abcOf(p.id), { lib })]) for (const e of events) if (!voices[e.voice].drums) assert.ok(Math.abs(e.note - S.natural(e.step)) <= 1, `${p.id}: ${spell(e.note, e.step)}`); });
test('drums: a letter is a drum', () => { const { events } = parse(`${head('V:1 name="Drum kit" clef=perc\n')}V:1\nF c g ^g |]`); assert.deepEqual(events.map(e => e.note), [36, 38, 42, 46]); assert.equal(S.drumName(42), 'closed hi-hat'); });
test('mistakes are told in plain words with the right line', () => {
  const says = t => parse(t, { lib }).warnings.join(' '), two = 'V:1 name="Flute"\nV:2 name="Oboe"\n'; assert.match(says(`${head()}C D ? E F |]`), /Line 6: the sign \? has no meaning/); assert.match(says(`${head(two)}V:1\nC4 |\nD4 |]\nV:2\nC4 |\nD3 ? E |]\n`), /Line 13: the sign \?/);
  assert.match(says(`${head()}C D E F | G A B | c4 |]`), /Line 6: bar 2 of .* has 3 quarter notes, and 4 fit into it/); assert.match(says('X:1\nM:4/4\nL:1/4\nK:C\nC4 |]'), /no line Q:/); assert.match(says(`${head('V:1 name="Flute"\n')}V:1\nC,,4 |]`), /too low for this instrument: Flute/); assert.deepEqual(parse('').events, []); assert.match(says(`${head()}C4 |]\n\n${head()}D4 |]`), /holds 2 scores.*the first one/);
});
test('what the player reads', () => {
  const r = (name, id, clef = 'treble') => reading({ name, clef }, lib.get(id)); assert.deepEqual(r('Horn in F', 'french-horn'), { key: 'F', shift: -7, steps: -4, clef: 'treble' }); assert.equal(r('Natural horn in E flat', 'natural-horn').shift, -9); assert.equal(r('Horn 1 in C', 'french-horn').shift, -12); assert.equal(r('Clarinet in A', 'clarinet').shift, -3); assert.equal(r('Clarinet', 'clarinet').shift, -2); assert.equal(r('Double bass', 'double-bass', 'bass').shift, -12); assert.equal(r('Violin', 'violin'), null); assert.equal(r('Natural trumpet in C', 'natural-trumpet'), null);
});
test('lengths have names', () => { assert.equal(lengthName(1 / 8), 'an eighth note'); assert.equal(lengthName(3 / 8), 'a dotted quarter note'); assert.equal(lengthName(1 / 12), 'an eighth note of a triplet'); });
test('a score fits into an address and comes back', async () => { const abc = abcOf('beethoven-5'), a = await pack(abc); assert.ok(packed(a) && /^pako:[\w-]+$/.test(a) && a.length < 2500, `${a.length}`); assert.equal(await unpack(a), abc); await assert.rejects(unpack(a.slice(0, -40))); await assert.rejects(unpack('pako:abc')); const bomb = await pack('C'.repeat(400000)); assert.ok(bomb.length < 2000); await assert.rejects(unpack(bomb), /too long/); });

/** A sound card whose clock runs only when the test says so. */
function studio(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); const ctx = { currentTime: 10, outputLatency: 0 }, played = [], sound = { wake: () => ctx, ready: async () => {}, play: (id, note, o) => { const v = { id, note, when: ctx.currentTime + o.at, ahead: o.at, ...o, stopped: 0, stop() { v.stopped++; } }; played.push(v); return v; } };
  return { ctx, sound, played, async run(sec, step = 40) { const rest = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); }; await rest(); for (let k = 0; k < sec * 1000 / step; k++) { ctx.currentTime += step / 1000; t.mock.timers.tick(step); await rest(); } } };
}
const tune = [0, 1, 2, 3, 4].map(i => ({ voice: i % 2, id: 'violin', note: 60 + i, start: i, dur: .9, force: .5 }));
test('the clock plays each note once, at its exact time, and never schedules more than a second ahead', async t => {
  const { sound, played, run } = studio(t), on = [], off = []; let ended = 0; const p = perform(tune, sound, { on: e => on.push([e.note, p.time()]), off: e => off.push(e.note), end: () => ended++ }); assert.equal(p.time(), 0); assert.equal(p.waiting, true); await run(6);
  assert.deepEqual(played.map(v => v.note), [60, 61, 62, 63, 64]); for (const [i, v] of played.entries()) near(v.when - played[0].when, i, 1e-6); assert.ok(played.every(v => v.ahead < 1)); assert.deepEqual(on.map(x => x[0]), [60, 61, 62, 63, 64]); for (const [i, [, at]] of on.entries()) near(at, i, .06); assert.deepEqual(off, [60, 61, 62, 63, 64]); assert.equal(ended, 1); assert.equal(p.going, false);
});
test('stop ends all that sounds, and nothing comes after it', async t => { const { sound, played, run } = studio(t), off = []; let quiet = 0; sound.silence = () => quiet++; const p = perform(tune, sound, { off: e => off.push(e.note), end: () => assert.fail('not at its end') }); await run(1.7); assert.equal(quiet, 0); p.stop(); assert.equal(quiet, 1); const n = played.length; assert.ok(n >= 2 && n <= 3); assert.ok(played.every(v => v.stopped === 1)); assert.deepEqual(off, [60, 61]); await run(3); assert.equal(played.length, n); });
test('it starts in the middle of a note, can be faster, and can leave out a player', async t => {
  const { sound, played, run } = studio(t); perform(tune, sound, { from: 1.5, speed: 2 }); await run(3); assert.deepEqual(played.map(v => v.note), [61, 62, 63, 64]); near(played[0].dur, .2, .03); near(played[2].when - played[1].when, .5, 1e-6);
  played.length = 0; perform(tune, sound, { hears: e => e.voice === 0 }); await run(6); assert.deepEqual(played.map(v => v.note), [60, 62, 64]);
});
test('a slow page skips what is over and does not play it late in a heap', async t => { const { ctx, sound, played, run } = studio(t); perform(tune, sound, {}); await run(.4); ctx.currentTime += 3; await run(1); assert.ok(!played.some(v => v.note === 61 || v.note === 62)); assert.ok(played.some(v => v.note === 64)); });
test('a recording that does not come does not hold up the music for ever', async t => { const { sound, played, run } = studio(t); sound.ready = () => new Promise(() => {}); perform(tune, sound, { patience: 2000 }); await run(1.5); assert.equal(played.length, 0); await run(1.5); assert.ok(played.length > 0); });

test('a new tempo counts for all voices, also when only one of them names it, and its bars are still full', () => {
  const abc = (one, two) => `X:1\nM:3/4\nL:1/4\nQ:1/4=60\nV:1 name="Violin I"\nV:2 name="Cello"\nK:C\nV:1\nC D E | ${one}F G A | [M:2/4] B c |]\nV:2\nC3 | ${two}C3 | [M:2/4] C2 |]\n`, q = '[Q:1/4=120]', a = parse(abc(q, '')), b = parse(abc(q, q)), c = parse(abc('', q));
  for (const { events, bars, warnings, length } of [a, b, c]) { assert.deepEqual(warnings, []); assert.deepEqual(events.filter(e => e.voice === 0).map(e => +e.start.toFixed(3)), [0, 1, 2, 3, 3.5, 4, 4.5, 5]); assert.deepEqual(events.filter(e => e.voice === 1).map(e => +e.long.toFixed(3)), [3, 1.5, 1]); assert.deepEqual(events.filter(e => e.voice === 1).map(e => +e.whole.toFixed(3)), [.75, .75, .5]); assert.deepEqual(bars.map(b => +b.at.toFixed(3)), [0, 3, 4.5]); near(length, 5.5, .1); }
});
test('a good player goes above the usual range, but a key that is not there is a mistake', () => {
  const says = (name, note) => parse(`${head(`V:1 name="${name}"\n`)}V:1\n${note}4 |]`, { lib }).warnings.join(); assert.equal(says('Trumpet', "c'"), ''); assert.match(says('Trumpet', "c''"), /too high/); assert.equal(says('Double bass', 'C,,,'), ''); assert.match(says('Violin I', 'F,'), /too low/); assert.match(says('Piano', "c''''"), /too high/);
});
test('the list of pieces is complete and in the order of time', () => {
  assert.ok(pieces.length >= 16); assert.equal(new Set(pieces.map(p => p.id)).size, pieces.length); const years = pieces.map(p => p.year); assert.deepEqual(years, [...years].sort((a, b) => a - b)); for (const p of pieces) assert.ok(fs.existsSync(path.join(data, `scores/${p.id}.abc`)), p.id);
  for (const p of pieces) { for (const k of ['name', 'composer', 'bars', 'listen', 'source', 'license']) assert.ok(p[k], `${p.id}: ${k}`); assert.ok(p.own || /^https:/.test(p.url), p.id); assert.ok(!/[\u2013\u2014]| - /.test(p.listen + (p.left || '')), p.id); }
});
test('a number that would stop the page is refused at once, and a long rest is not', () => {
  for (const abc of [`${head()}C z999999999 | C`, `${head()}Z99999999 | C`, `${head()}C`.replace('M:4/4', 'M:99999999/4'), `${head()}${'TC999 |'.repeat(5000)}`, `${head()}C|`.replace('M:4/4', 'M:4/0'), `${head()}C [M:4/0] D|`, `${head()}|:C|1-9999 D:|2 E|`, `${head()}${'C&'.repeat(1000)}C|`, `${head()}[${'C'.repeat(5000)}]|`, `${head()}${Array.from({ length: 1000 }, (_, i) => `V:${i}\nC|`).join('\n')}`]) { const from = performance.now(), r = parse(abc); assert.equal(r.events.length, 0); assert.match(r.warnings[0], /too long/); assert.ok(performance.now() - from < 5000); }
  assert.equal(parse(`${head()}C4 | Z128 | C4 |`).events.length, 2);
  for (const line of ['T:Suite [1720]', 'C:Bach |1720', 'V:1\n"^[1824]"C D|', '|:C D|1,3 E F:|2 G A|']) assert.ok(parse(`${head(line.startsWith('V') || line.startsWith('|') ? '' : `${line}\n`)}${line.startsWith('V') || line.startsWith('|') ? line : 'C D|'}`).events.length > 1, line);
});
test('a line that is only half typed gives no note without a length, and its message has no code in it', () => {
  for (const line of ['M:3', 'M:0/0', 'M:3/', 'M:x', 'Q:1/4=', 'Q:1/0=80', 'K:C clef=']) { const r = parse(`X:1\nM:4/4\nL:1/8\nQ:1/4=80\nK:C\nC D E |`.replace(new RegExp(`^${line[0]}:.*`, 'm'), line)); assert.ok(r.events.every(e => Number.isFinite(e.start) && e.long > 0), line); assert.ok(r.warnings.length && !r.warnings.some(w => /<|TypeError|NaN/.test(w)), `${line}: ${r.warnings}`); }
});
for (const p of pieces) test(`the score of ${p.id}: no warning, 8 to 40 seconds, its instruments, and notes that they have`, () => {
  const { events, voices, warnings, length } = parse(abcOf(p.id), { lib }); assert.deepEqual(warnings, []); assert.ok(Math.round(length) >= 8 && Math.round(length) <= 40, `${length} s`); assert.deepEqual(new Set(voices.map(v => v.id)), new Set(p.ids)); assert.ok(voices.every(v => v.known && v.name)); assert.ok(events.every(e => e.dur > 0 && e.force > 0 && e.force <= 1)); const abc = abcOf(p.id); for (const e of events) assert.match(abc.slice(...e.text), /^[^\s|][^|]*[^\s|]?$/, abc.slice(...e.text));
});
