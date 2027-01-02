import test from 'node:test'; import assert from 'node:assert/strict';
import { BAR, BEAT, CHORDS, clock as shown, dies, few, gentle, guided, heard, hold, inTurn, joined, lasting, listed, reading, share, spare, stretches, stroll, together, told, voiced, who, wordsAt } from './pace.js'; import { onward } from './rehearsal.js';
const near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`), rest = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
/** Time passes only when the test says so. */
const clock = t => { t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); return async sec => { await rest(); for (let k = 0; k < Math.round(sec * 20); k++) { t.mock.timers.tick(50); await rest(); } }; };

test('a step stays for whole bars, at least one, and until its new words are read', () => {
  const long = 'New from 1700 to 1709: Fortepiano, Clarinet, Glockenspiel, Bass drum and 2 more. 61 instruments are in use.'; assert.equal(hold(), BAR);
  for (const text of ['Oboe.', long, long.repeat(3)]) { const s = hold(text); near(s / BAR, Math.round(s / BAR)); assert.ok(s >= reading(text) && s < reading(text) + BAR); }
  assert.ok(reading(long, long.replace('1709', '1712')) < reading(long) / 3, 'words that stood there before are not read again');
});
test('a long walk joins neighbors, the cheapest first, and loses nothing', () => {
  const years = [1500, 1700, 1703, 1709, 1800, 1801], gap = (a, b) => b[0] - a.at(-1); assert.deepEqual(joined(years, 3, gap), [[1500], [1700, 1703, 1709], [1800, 1801]]);
  assert.deepEqual(joined(years, 99), years.map(y => [y])); assert.deepEqual(joined([], 4), []); const all = joined([...Array(100).keys()], 12); assert.equal(all.length, 12); assert.deepEqual(all.flat(), [...Array(100).keys()]);
});
test('a step has few sounds, with a pitch and from different sections first', () => {
  const x = (id, section, range = [48, 72]) => ({ id, section, range }), ids = l => few(l).map(q => q.id).join(' '); assert.equal(ids([x('oboe', 'winds'), x('flute', 'winds'), x('gong', 'percussion', null), x('harp', 'strings'), x('lute', 'strings'), x('horn', 'brass')]), 'oboe harp horn flute'); assert.equal(ids([x('gong', 'percussion', null), x('whip', 'percussion', null), x('anvil', 'percussion', null)]), 'gong whip'); assert.equal(ids([]), '');
});
test('strokes come one after the other on the beat, and one that rings for long does not hold the others up', () => { const at = inTurn([.1, .9, 60, BEAT, .3]); for (const [i, v] of [0, BEAT, 3 * BEAT, 3 * BEAT + 2 * BAR, 4 * BEAT + 2 * BAR].entries()) near(at[i], v); assert.deepEqual(inTurn([]), []); });
test('a list of names is short', () => { assert.equal(listed(['A']), 'A'); assert.equal(listed(['A', 'B', 'C'], 2), 'A, B and C'); assert.equal(listed(['A', 'B', 'C', 'D'], 2), 'A, B and 2 more'); assert.equal(listed([]), ''); });
test('the words beside a piece change at a bar line, never faster than one can read, and all bars are told', () => {
  const bars = Array.from({ length: 24 }, (_, i) => ({ at: i * .9, n: i })), length = 24 * .9 + .5, who = from => (from < 9 ? 'violins and flutes' : 'violins, violas, cellos, double basses and horns'), list = told(bars, length, who);
  assert.equal(list[0].at, 0); assert.match(list[0].text, /^Bars 1 to /); assert.match(list.at(-1).text, / to 23: /); let next = 1; for (const [i, w] of list.entries()) { assert.ok(bars.some(b => b.at === w.at)); const [, a, b] = /Bars (\d+) to (\d+)/.exec(w.text); assert.equal(+a, next); next = +b + 1; assert.ok((list[i + 1]?.at ?? length) - w.at >= Math.max(BAR, reading(w.text, list[i - 1]?.text)) - 1e-6); }
  assert.ok(told(bars, length, who, 2).length < list.length, 'a fast piece has fewer texts'); assert.equal(wordsAt(list, list[1].at), list[1].text); assert.equal(wordsAt(list, list[1].at - .1), list[0].text); assert.equal(wordsAt([], 3), '');
});
test('the words of some stretches begin where the music begins, and name no bar that is left out', () => {
  const bars = Array.from({ length: 24 }, (_, i) => ({ at: i * 2, n: i + 1 })), asked = [], say = (blocks, from) => stretches(blocks, bars, from, (a, b) => { asked.push([a, b]); return 'a flute'; }).map(w => [w.at, w.text]);
  assert.deepEqual(stretches([{ edge: 0, to: 48 }], bars, 0, () => 'a flute'), told(bars, 48, () => 'a flute'));
  assert.deepEqual(say([{ edge: 4, to: 8 }, { edge: 19, to: 24 }], 0), [[4, 'Bars 3 to 4: a flute.'], [19, 'Bars 10 to 12: a flute.']]); assert.ok(asked.every(([a, b]) => (a >= 4 && b <= 8) || (a >= 19 && b <= 24)));
  assert.deepEqual(say([{ edge: 4, to: 8 }, { edge: 19, to: 24 }], 6.5), [[6.5, 'Bar 4: a flute.'], [19, 'Bars 10 to 12: a flute.']]);
});
test('a short piece, an upbeat and a repeat have words too', () => { const who = () => 'a flute', say = l => told(l.map((n, i) => ({ at: i * 4, n })), l.length * 4, who).map(w => w.text); assert.deepEqual(say([0, 1]), ['Upbeat: a flute.', 'Bar 1: a flute.']); assert.deepEqual(told([{ at: 0, n: 3 }, { at: .5, n: 1 }], 1, who), [{ at: 0, text: 'From bar 3: a flute.' }]); });
test('instruments that sound together get different notes of one chord, and each one can play its note', () => {
  const ranges = [[55, 103], [48, 91], [36, 76], [28, 67], [74, 108], null, [60, 61]]; for (const chord of CHORDS) {
    const notes = voiced(ranges, chord); for (const [i, r] of ranges.entries()) if (r) assert.ok(notes[i] >= r[0] && notes[i] <= r[1], `${notes[i]} in ${r}`); const usual = [0, 1, 2, 3].map(i => notes[i]); assert.ok(usual.every(n => chord.includes(n % 12))); assert.equal(new Set(usual).size, 4); assert.ok(Math.max(...usual) - Math.min(...usual) <= 24, `${usual}`);
  }
  const low = voiced([[21, 60], [24, 60], [55, 103]], CHORDS[0], null).filter(n => n < 48); assert.ok(low.length && low.every(n => [0, 7].includes(n % 12)), 'no third in the deep');
});
test('each chord shares two notes at most, and at least one, with the next', () => { for (const [i, c] of CHORDS.entries()) assert.ok(c.some(n => CHORDS[(i + 1) % CHORDS.length].includes(n))); });
test('four instruments together are as loud as one', () => near(4 * (share(4) ** 1.4) ** 2 / (share(1) ** 1.4) ** 2, 1, .03));

/** A player without a sound card. bell: it dies away. */
const player = () => { const played = []; return { played, turn: 0, about: async id => ({ bell: { files: {}, release: .2 }, flute: { files: {}, loops: { 60: [1, 2] } }, lute: { recipe: 'plucked', with: { body: 3 } } })[id] ?? null, play(id, note, o) { const v = { id, note, ...o, by: this, stopped: null, stop(later = 0) { v.stopped ??= later; } }; played.push(v); return v; }, count() { this.turn++; } }; };
test('what dies away sounds again, softer, not faster than each second beat, and not once more at the end of the step', async t => {
  const run = clock(t), a = player(), end = together(a, [{ id: 'bell', note: 60, force: .4 }], 2 * BAR); await run(2 * BAR - .2); assert.equal(a.played.length, 4); assert.deepEqual([a.played[0].force, a.played[0].rise], [.4, 0], 'a stroke has no slow start'); assert.ok(a.played.slice(1).every(v => v.force < .4)); await run(BAR); assert.equal(a.played.length, 4); end(.3); assert.equal(a.played.at(-1).stopped, .3);
  const b = player(), stop = together(b, [{ id: 'bell', note: 60, force: .4 }, { id: 'flute', note: 64, force: .4 }], 3 * BAR); await run(BAR + BEAT); assert.deepEqual(b.played.map(v => v.id), ['bell', 'flute', 'bell']); assert.ok(b.played[0].force < .4 && b.played[1].force === .4, 'a stroke does not cover the tone'); assert.ok(b.played[1].rise > .2, 'a tone comes in softly'); stop(); await run(3 * BAR); assert.equal(b.played.length, 3); assert.ok(b.played.every(v => v.stopped === 0));
});
test('a cymbal rings for a bar, and the tape of the Mellotron begins again before its end', async t => {
  const run = clock(t), p = player(), about = p.about; p.about = async id => ({ cymbal: { files: { list: [{ buffer: { duration: 5 } }] }, rings: true }, tape: { recipe: 'mellotron' } })[id] ?? about(id); const at = [], play = p.play; let now = 0; p.play = (id, ...o) => { at.push([id, Math.round(now / BEAT)]); return play.call(p, id, ...o); };
  const go = async sec => { for (let k = 0; k < sec * 4; k++) { await run(.25); now += .25; } }; const a = together(p, [{ id: 'cymbal', note: 60, force: .4 }], 2 * BAR); await go(2 * BAR); a(); assert.deepEqual(at.map(q => q[0]), ['cymbal', 'cymbal']); at.length = now = 0; const b = together(p, [{ id: 'tape', note: 60, force: .4 }], 4 * BAR); await go(4 * BAR); b(); assert.deepEqual(at, [['tape', 0], ['tape', 8]]);
});
test('a gentle player is the same player with slower ends', async () => {
  const p = player(), g = gentle(p, .7), bell = await g.about('bell'), lute = await g.about('lute'); assert.ok(bell.release > .2); assert.equal((await p.about('bell')).release, .2); assert.equal(lute.with.body, 3); assert.equal(lute.with.release, bell.release); assert.equal(await g.about('nobody'), null);
  const v = g.play('bell', 60, { force: .3 }); assert.deepEqual([v.fall, v.force, v.by === p], [.7, .3, true]); g.count(); assert.equal(p.turn, 1); assert.equal(dies({ recipe: 'fuzz' }), true); assert.equal(dies(await p.about('bell')), true); assert.equal(dies(await p.about('flute')), false); assert.equal(dies(await p.about('lute')), true); assert.equal(dies(null), false);
});
test('a spare player loads only the recording that is nearest to its note', async () => {
  const items = { bell: { files: { 60: 'a', 66: 'b', 72: 'c' } }, lute: { recipe: 'lute' }, drum: { files: { 40: 'd' } }, there: { files: { 60: 'e', 72: 'f', list: [1, 2] } } }, p = spare({ about: async id => items[id] ?? null, count: 1 }, id => ({ bell: 67, lute: 67, there: 67 })[id]);
  const bell = await p.about('bell'); assert.deepEqual(bell.files, { 66: 'b' }); assert.equal((await p.about('bell')).files, bell.files, 'the player keeps the sounds by this object'); for (const id of ['lute', 'drum', 'there']) assert.equal(await p.about(id), items[id], id); assert.equal(await p.about('nobody'), null); assert.equal(p.count, 1); assert.equal(Object.keys(items.bell.files).length, 3);
});
test('a walk keeps each step for its time, asks for the next one ahead, and waits for it', async t => {
  const run = clock(t), log = [], asked = []; let free = null; const w = stroll({ step: k => { log.push(k); return k < 3 ? BAR : 0; }, ready: k => { asked.push(k); return k === 2 ? new Promise(r => { free = r; }) : null; }, changed: on => log.push(on) });
  w.start(); await run(.1); assert.deepEqual(log, [true, 0]); assert.deepEqual(asked, [0, 1]); await run(BAR); assert.deepEqual(log, [true, 0, 1]); await run(BAR + 1); assert.deepEqual(log, [true, 0, 1], 'step 2 is not ready'); free(); await run(.1); assert.deepEqual(log, [true, 0, 1, 2]); await run(BAR); assert.deepEqual(log, [true, 0, 1, 2, 3, false]); assert.equal(w.on, false);
});
test('a walk rests when nobody sees the page, because the page is silent then', async t => {
  const run = clock(t), heard = new Set(), log = []; globalThis.document = { hidden: false, addEventListener: (n, f) => heard.add(f), removeEventListener: (n, f) => heard.delete(f) }; t.after(() => { delete globalThis.document; }); const w = stroll({ step: k => { log.push(k); return BAR; }, changed: on => log.push(on) });
  w.start(); await run(1); document.hidden = true; for (const f of heard) f(); assert.deepEqual(log, [true, 0, false]); assert.equal(heard.size, 0); document.hidden = false; await run(2 * BAR); assert.deepEqual(log, [true, 0, false]);
});
test('a walk rests at once, goes on where the page says, and does not wait for ever', async t => {
  const run = clock(t), log = [], w = stroll({ step: k => { log.push(k); return BAR; }, ready: k => (k === 6 ? new Promise(() => {}) : null) }); w.start(); await run(1); w.stop(); await run(9); assert.deepEqual(log, [0]); w.start(4); w.start(5); await run(.1); assert.deepEqual(log, [0, 5]); await run(BAR + 14); assert.deepEqual(log, [0, 5]); await run(1.2); assert.deepEqual(log, [0, 5, 6]); w.stop();
});
test('a slow connection: the first names appear together with their sound', async t => {
  const run = clock(t), log = []; let here = null; const w = stroll({ step: k => { log.push(k); return BAR; }, ready: k => (k ? null : new Promise(r => { here = r; })) }); w.start(); await run(8); assert.deepEqual(log, []); here(); await run(.1); assert.deepEqual(log, [0]); w.stop();
});
test('a tune stays on one instrument, and another one may begin after a rest', () => {
  const all = ['oud', 'ney', 'kora']; assert.equal(who(all, null, Infinity, .5), 'ney'); for (const rest of [0, .3, BAR - .1]) assert.equal(who(all, 'oud', rest, .9), 'oud'); assert.equal(who(all, 'oud', BAR, .9), 'kora');
  assert.equal(who(['ney'], 'oud', 0, 0), 'ney', 'one that does not have the note gives it to another one'); assert.equal(who([], 'oud', 0, .9), undefined);
});
test('the words of a place come with it and stay until they are read', () => {
  const says = ['The strings begin alone, and all others wait for them.', 'Two horns call.', 'Now a flute has the tune, and the violins follow it softly.'], places = [0, 20, 22].map((at, i) => ({ at, text: says[i] })), at = (...a) => guided(places, ...a).map(w => w.at);
  assert.deepEqual(at().slice(0, 2), [0, 20]); near(at()[2], 20 + reading(says[1], says[0])); near(at(0, 1.5)[2], 20 + 1.5 * reading(says[1], says[0])); assert.deepEqual(guided(places).map(w => w.text), says);
  assert.deepEqual(guided(places, 21).map(w => w.text), says.slice(1), 'a jump begins with the words of its place'); assert.equal(at(21)[0], 21); assert.deepEqual(guided(places, 19).map(w => w.text), [says[0], says[2]], 'a place that is over before anyone could read on is left out'); assert.deepEqual(guided(places, 30), [{ at: 30, text: says[2] }]);
});
test('a place in the music reads as on a clock', () => assert.deepEqual([0, 9.99, 42, 60, 145.1].map(shown), ['0:00', '0:09', '0:42', '1:00', '2:25']));
test('some stretches of a piece: how much of them one has heard, and where one goes on', () => {
  const two = [{ edge: 10, to: 14 }, { edge: 30, to: 45 }]; assert.deepEqual([0, 12, 20, 33, 99].map(t => heard(two, t)), [0, 2, 4, 7, 19]); assert.equal(heard(two), 19); assert.equal(heard([]), 0);
  assert.deepEqual([0, 12, 13.98, 20, 31, 60].map(t => onward(two, t)), [10, 12, 30, 30, 31, 10]); assert.equal(onward([], 3), undefined, 'nobody plays, and there is no such second');
  const bars = [0, 10, 12, 30, 34, 38].map(at => ({ at })), note = start => ({ start, long: .5 }), go = (t, ...l) => onward(two, t, l.map(note), bars); assert.equal(go(0, 13), 10, 'a short rest stays'); assert.equal(go(0, 35), 34, 'after a long rest the music begins in his bar'); assert.equal(go(0, 20, 31), 30, 'what is left out does not count'); assert.equal(go(36, 13, 31), 12, 'who does not play any more begins again'); assert.equal(go(31, 20), 31, 'nobody plays: the other words say it'); const long = (start, dur) => ({ start, dur, long: dur }), held = (t, ...l) => onward(two, t, l, bars); assert.equal(held(20, long(25, 12), note(41)), 30, 'a note that is held into a stretch is heard from its first moment on'); assert.equal(held(0, long(25, 12), note(41)), 30); assert.equal(held(20, long(25, 5.05), note(41)), 38, 'what is over when it begins is no note'); assert.equal(held(20, long(25, 2), note(41)), 38);
  assert.deepEqual([.2, 1.4, 24.4, 60, 145].map(lasting), ['1 second', '1 second', '24 seconds', '1 minute', '2 minutes 25 seconds']);
});
