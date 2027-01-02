import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { called, entrance, sentence, turns } from './entrance.js'; import { midi } from './music.js'; import { BAR, BEAT, reading } from './pace.js'; import { seatOf } from './seating.js';
const json = f => JSON.parse(readFileSync(new URL(`../../data/${f}.json`, import.meta.url), 'utf8')), files = ['bowed', 'plucked', 'keyboards', 'flutes-and-oboes', 'clarinets-and-saxophones', 'brass', 'tuned-percussion', 'drums-and-effects', 'electric', 'electronic', 'voice'], lib = new Map(files.flatMap(f => json(`instruments/${f}`).items.map(x => [x.id, x]))), all = json('ensembles').items;
const groups = e => e.players.map((p, i) => ({ ...p, i, name: p.as || lib.get(p.inst).name, notes: lib.get(p.inst)?.range ? [midi(lib.get(p.inst).range.low), midi(lib.get(p.inst).range.high)] : null, layer: seatOf(p.inst).layer, short: /harp|timpani|drum|piano|cymbals/.test(p.inst) })).sort((a, b) => a.layer - b.layer || a.i - b.i);
test('each group comes in once, in at most twelve steps, and all together at the end', () => {
  for (const e of all) { const list = groups(e), { steps, events } = entrance(list); assert.ok(steps.length <= 12, e.id); assert.deepEqual(steps.flatMap(s => s.list), list); if (list.length > 1) assert.equal(new Set(events.filter(q => q.step === steps.length - 1).map(q => q.g)).size, list.length, e.id); }
});
test('each step can be read, each tone stays for four beats or more, and a stroke comes at every second beat at most', () => {
  for (const e of all) { const { steps, events } = entrance(groups(e)), times = new Set(steps.map(s => s.at)); steps.forEach((s, k) => assert.ok(s.long >= BAR - 1e-9 && s.long >= reading(s.text, steps[k - 1]?.text) - 1e-9, `${e.id}: ${s.text}`)); const before = new Map(); for (const q of events) { const held = events.some(o => !o.g.short && o.start <= q.start), gap = held ? BAR : 2 * BEAT, turn = (q.start - steps[q.step].at) / gap; if (q.g.short) assert.ok(Math.abs(turn - Math.round(turn)) < 1e-6 && q.start - (before.get(q.g) ?? -BAR) >= 2 * BEAT - 1e-6 && q.start + q.dur <= steps[q.step].at + steps[q.step].long + 1e-6, `${e.id}: ${q.g.name}`); else assert.ok(times.has(q.start) && q.dur >= BAR - 1e-9, 'a tone begins with a step'); before.set(q.g, q.start); assert.ok(!q.g.notes || (q.note >= q.g.notes[0] && q.note <= q.g.notes[1])); } }
});
test('a long tone goes on without a hole until the chord of all', () => {
  const { steps, events } = entrance(groups(all.find(e => e.id === 'munich-1910'))), end = steps.at(-1).at + steps.at(-1).long; for (const g of new Set(events.map(q => q.g))) { if (g.short) continue; const own = events.filter(q => q.g === g); for (const [i, q] of own.entries()) assert.ok(Math.abs(q.start + q.dur - (own[i + 1]?.start ?? end)) < 1e-6, g.name); }
});
test('the light goes out with the sound: a drum without a pitch is there when it comes in and with all, and a harp is struck in each bar', () => {
  const { steps, events } = entrance(groups(all.find(e => e.id === 'vienna-1824'))), of = id => events.filter(q => q.id === id), last = steps.length - 1; for (const id of ['bass-drum', 'cymbals']) assert.deepEqual(of(id).map(q => [q.step, q.dur <= BAR]), [[steps.findIndex(s => s.list.some(g => g.inst === id)), true], [last, true]], id);
  const drum = of('timpani'); assert.equal(drum.length, Math.round((steps.at(-1).at + steps.at(-1).long - drum[0].start) / BAR)); assert.ok(drum.slice(1).every((q, i) => q.start - drum[i].start - drum[i].dur > .5)); 
  const rock = entrance(groups(all.find(e => e.id === 'london-1969')).map(g => ({ ...g, short: true }))), ends = rock.events.filter(q => q.g.notes).map(q => [q.start, q.start + q.dur]); let to = 0; for (const [a, b] of ends) { assert.ok(a <= to + 1e-6, 'a band that only strikes and plucks leaves no hole'); to = Math.max(to, b); } assert.ok(Math.abs(to - rock.steps.at(-1).at - rock.steps.at(-1).long) < 1e-6);
});
test('the sentences are English', () => {
  const g = (name, n = 1, more) => ({ name, n, exact: true, inst: 'oboe', ...more }); assert.equal(sentence([g('Oboes, two parts', 4), g('English horn')]), 'The oboes and the English horn come in: 5 people.'); assert.equal(sentence([g('Percussion, bass drum')]), 'The percussion comes in.'); assert.equal(sentence([g('Violas, an estimate', 22, { exact: false })]), 'The violas come in: about 22 people.');
  assert.equal(sentence([g('Jess Stacy, piano. Teddy Wilson took over')]), 'Jess Stacy (piano) comes in.'); assert.equal(called('Small French violins, "violini"'), 'small French violins'); assert.equal(called('Wagner tubas, played by horns'), 'Wagner tubas'); assert.equal(called('Miles Davis, trumpet'), 'Miles Davis'); for (const n of ['SP-1200', 'TR-808', 'DX7', 'Rhodes piano', 'Hammond organ', 'Celtic harp', 'Auto-Tune']) assert.equal(called(n), n); assert.equal(called('Erhu'), 'erhu'); assert.equal(called('Lap steel'), 'lap steel');
});

// "Hear this note" in the Range: four sections, of tones that last, of strokes, of both, and of one player. The second one plays an octave lower.
const who = (name, n, more = () => ({})) => Array.from({ length: n }, (_, i) => ({ id: `${name}-${i}`, name: `${name} ${i + 1}`, note: 69, notes: true, short: false, ...more(i) })), SECTIONS = [{ name: 'Voices', of: 9, list: who('Singer', 6) }, { name: 'Brass', of: 40, joins: 'an octave lower, on A3', list: who('Horn', 40, () => ({ note: 57 })) }, { name: 'Percussion', of: 3, list: who('Bell', 3, () => ({ short: true })) }, { name: 'Electric', of: 12, list: who('Synthesizer', 12, i => ({ heavy: i % 4 > 0, short: i === 5 })) }, { name: 'Strings', of: 1, list: who('Violin', 1) }];
const ways = [[true, false], [false, false], [true, true], [false, true]].map(([keep, each]) => ({ keep, each, ...turns(SECTIONS, { keep, each }) })), players = SECTIONS.flatMap(g => g.list), during = (events, a, b) => new Set(events.filter(q => q.start < b - 1e-6 && q.start + q.dur > a + 1e-6).map(q => q.id));
test('in each of the four ways each one comes in once, on the note of its section, and its words can be read', () => {
  for (const { keep, each, steps, events, long } of ways) {
    assert.deepEqual(steps.flatMap(s => s.list), players); assert.equal(steps.filter(s => s.group).length, each ? players.length : SECTIONS.length); assert.equal(!steps.at(-1).group, keep); let t = 0; for (const [k, s] of steps.entries()) { assert.equal(s.at, t); t += s.long; assert.ok(s.long >= reading(s.text, steps[k - 1]?.text) - 1e-9, s.text); if (!each) assert.ok(s.long <= 2 * BAR + 1e-9, s.text); } assert.equal(long, t);
    for (const [k, s] of steps.entries()) for (const x of s.list) { const own = events.filter(q => q.id === x.id); assert.equal(own[0].start, s.at); assert.equal(own[0].step, k); assert.ok(own.every(q => q.note === x.note && q.force > 0 && q.force <= 1)); assert.equal(new Set(own.map(q => q.voice)).size, 1); } assert.ok(events.every((q, i) => !i || q.start >= events[i - 1].start)); assert.ok(events.every(q => q.start + q.dur <= long + 1e-6));
  }
});
test('the words say how many play, and that is what one hears', () => {
  for (const { keep, each, steps, events } of ways) for (const [k, s] of steps.entries()) {
    const heard = during(events, s.at, s.at + s.long), now = s.on.length; if (s.group || !each) assert.deepEqual([...heard].sort(), s.on.map(x => x.id).sort(), `${keep} ${each} ${s.text}`); const come = steps.slice(0, k + 1).flatMap(s => s.list).length, said = s.more.match(/\d+/g)?.map(Number) ?? []; if (each && keep && s.group) assert.deepEqual(said, now < come ? [now, come, players.length] : [come, players.length]); if (each && !keep) assert.deepEqual(said, [come, players.length]);
  }
  const text = ways.map(w => w.steps.map(s => s.text)); assert.match(text[0][0], /^Voices, 6 of 9: Singer 1, .* 6 play now\.$/); assert.match(text[0][1], /^Brass joins an octave lower, on A3: Horn 1.* and \d+ more\. 46 play now\.$/); assert.match(text[0][4], /^Strings, the only one: Violin 1\./); assert.equal(text[0].at(-1), 'All 62 play together.'); assert.match(text[1][2], /Section 3 of 5\.$/); assert.equal(text[3][0], 'Singer 1. 1 of 62.');
});
test('who keeps playing has no hole, few enough play at once, and the first ones make room', () => {
  for (const { keep, each, steps, events } of ways) {
    const end = steps.at(-1).at + steps.at(-1).long; for (const x of players.filter(x => !x.short)) { const own = events.filter(q => q.id === x.id); own.slice(1).forEach((q, i) => { if (!each || q.step < steps.length - 1) assert.ok(Math.abs(own[i].start + own[i].dur - q.start) < 1e-6, x.id); }); if (keep && !each) assert.ok(Math.abs(own.at(-1).start + own.at(-1).dur - end) < 1e-6, x.id); }
    if (each) for (const s of steps) { const l = during(events, s.at, s.at + s.long); assert.ok(l.size <= (keep ? 24 : 1), s.text); assert.ok([...l].filter(id => players.find(x => x.id === id).heavy).length <= 3, s.text); if (s.group) assert.ok(l.has(s.list[0].id)); }
  }
  const { steps, events } = ways[1]; for (const q of events) assert.ok(steps[q.step].list.some(x => x.id === q.id) && q.start + q.dur <= steps[q.step].at + steps[q.step].long + 1e-6, 'one at a time: each one ends with its step');
  const one = turns([{ name: 'Strings', of: 1, list: who('Violin', 1) }], { keep: true, each: true }); assert.equal(one.steps.length, 1); assert.deepEqual(turns([]), { steps: [], events: [], long: 0 });
});
test('the whole becomes hardly softer when some come in', () => {
  const loud = (events, s) => 10 * Math.log10(events.filter(q => q.start <= s.at + .1 && q.start + q.dur > s.at + .1).reduce((sum, q) => sum + q.force ** 2.8, 0)); // as loud as the players are with this force, in dB
  for (const each of [false, true]) { const { steps, events } = turns(SECTIONS.map(g => ({ ...g, list: g.list.slice(0, 6) })), { each }); steps.slice(1).forEach((s, k) => assert.ok(loud(events, s) > loud(events, steps[k]) - 2, s.text)); }
});
test('who comes in is louder than each one that plays on, and a stroke comes again softly', () => {
  for (const { keep, events } of ways) { const first = events.filter((q, i) => events.findIndex(o => o.id === q.id) === i), again = events.filter(q => !first.includes(q)); if (keep) for (const q of first) for (const o of again) if (o.step === q.step && o.g.short === q.g.short) assert.ok(o.force < q.force); }
});
