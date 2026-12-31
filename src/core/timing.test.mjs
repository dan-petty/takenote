// node --test src/core/timing.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { follow } from './beat.js'; import { countIn, delayOf, finer, judge, offBy, windowsOf } from './timing.js';
const { parse } = await import('./score.js'), near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), rhythm = (body, more = 'M:4/4\nQ:1/4=60') => parse(`X:1\n${more}\nL:1/4\nK:C\n${body}\n`);
/** The same noise each time. */
const noise = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5) * 2;

test('he counts one whole bar, and the first note comes exactly after it', () => {
  for (const [more, n] of [['M:4/4\nQ:1/4=60', 4], ['M:3/4\nQ:1/4=90', 3], ['M:6/8\nQ:3/8=60', 2], ['M:2/4\nQ:1/4=100', 4]]) {
    const s = rhythm(more.includes('6/8') ? 'c3/2 c3/2|c3/2 c3/2|]' : more.includes('3/4') ? 'c c c|c3|]' : more.includes('2/4') ? 'c c|c2|]' : 'c c c c|c4|]', more), all = follow(s), line = countIn(all, 0, s.length), count = line.beats.filter(b => b.count);
    assert.equal(count.length, n, more); near(line.at(s.events[0].start), line.lead); near(count.at(-1).end, line.lead, 1e-3); line.beats.slice(1).forEach((b, i) => { near(b.t, line.beats[i].end, 1e-3); assert.equal(b.k, (line.beats[i].k + 1) % b.of); });
  }
});
test('who plays slowly gets more beats, on the same places of the music', () => {
  const waltz = follow(rhythm('c/c/c/|c3/2|]', 'M:3/8\nQ:3/8=60')), slow = finer(waltz, .5); assert.deepEqual(waltz.map(b => b.of), [1, 1]); assert.deepEqual(finer(waltz, 1), waltz); assert.deepEqual(slow.map(b => [b.k, b.of]), [[0, 3], [1, 3], [2, 3], [0, 3], [1, 3], [2, 3]]); slow.forEach((b, i) => near(b.t, i / 3, 1e-3)); near(slow.at(-1).end, waltz.at(-1).end);
  const four = finer(follow(rhythm('c c c|]', 'M:3/4\nQ:1/4=60')), .5); assert.deepEqual(four.map(b => b.k), [0, 1, 2, 3, 4, 5]); near(four[1].usual, .5, 1e-3); const { beats, lead } = countIn(slow, 0, 2, .5); assert.equal(beats.filter(b => b.count).length, 3); near(lead, 2, 1e-2);
  const many = follow(rhythm('c c c c|]', 'M:4/4\nQ:1/4=60')); assert.deepEqual(finer(many, .5).map(b => b.parts), [2, 2, 2, 2]); assert.deepEqual(finer(many, .4).map(b => b.parts), [4, 4, 4, 4]); // eight beats in a bar are more than a baton can show
  const two = finer(follow(rhythm('c/c/c/ c3/2|]', 'M:6/8\nQ:3/8=54')), .75, 1); assert.deepEqual(two.map(b => [b.k, b.of, b.parts]), [[0, 2, 3], [1, 2, 3]]); // slowly too, 6/8 keeps its two large beats
});

test('a passage from the middle of a piece has its own beats and nothing else', () => { const s = rhythm('c c c c|d d d d|e e e e|f4|]'), line = countIn(follow(s), 4, 12), own = line.beats.filter(b => !b.count); assert.deepEqual(own.map(b => b.bar), [2, 2, 2, 2, 3, 3, 3, 3]); near(line.at(4), 4); near(line.length, 12, 1e-3);
  const slow = countIn(follow(s), 4, 12, .5); assert.deepEqual(slow.beats.map(b => +b.t.toFixed(2)), Array.from({ length: 12 }, (_, i) => i * 2)); near(slow.at(5), 10); });
test('no tap can belong to two notes, also when they are very fast', () => { for (const gap of [.08, .15, .3, 1, 3]) for (const ease of [1, 1.3]) { const times = [0, gap, 3 * gap, 3.5 * gap], w = windowsOf(times, ease); w.forEach((a, i) => { assert.ok(a.good < a.reach); if (i) assert.ok(times[i - 1] + w[i - 1].reach < times[i] - a.reach); }); } });
test('the judge tells good, early, late, left out and too many', () => {
  const j = judge([0, 1, 2, 3, 4].map(t => ({ t }))); assert.equal(j.tap(.03).how, 'good'); assert.equal(j.tap(.86).how, 'early'); assert.equal(j.tap(2.15).how, 'late'); assert.equal(j.tap(2.2).how, 'extra'); assert.equal(j.tap(2.5).how, 'extra'); assert.deepEqual(j.over(3.2), []); assert.deepEqual(j.over(3.3), [3]); assert.deepEqual(j.over(3.4), []); assert.equal(j.tap(4).i, 4); assert.deepEqual(j.over(9), []);
  const r = j.result(); assert.deepEqual([r.good, r.near, r.missed, r.extra], [2, 2, 1, 2]); near(r.share, 3 / 7);
});
test('another note at the right time can be corrected, and it counts only a little', () => { const j = judge([{ t: 0, note: 60 }, { t: 1, note: 62 }]); assert.equal(j.tap(0, 61).how, 'wrong'); assert.equal(j.tap(.05, 60).how, 'good'); assert.equal(j.tap(1, 62).how, 'good'); const r = j.result(); assert.equal(r.slips, 1); assert.ok(r.share > .7 && r.share < 1); });
test('a player who does nothing gets nothing, and one who taps wildly gets little', () => { const notes = Array.from({ length: 12 }, (_, i) => ({ t: i / 2 })), none = judge(notes); none.over(99); assert.equal(none.result().share, 0); const wild = judge(notes); for (let t = 0; t < 6; t += .07) wild.tap(t); wild.over(99); assert.ok(wild.result().share < .3, String(wild.result().share)); });
test('the usual scatter of a hand is in time for a beginner', () => { const r = noise(7), notes = Array.from({ length: 200 }, (_, i) => ({ t: i * .8 })), j = judge(notes, { ease: 1.3 }); for (const { t } of notes) j.tap(t - .02 + .06 * r()); assert.ok(j.result().share > .95); });
test('the delay is that of the hand, a slip does no harm, and wild taps give none', () => {
  const r = noise(3), clicks = Array.from({ length: 12 }, (_, i) => i * .6), taps = clicks.map(t => offBy(t + .18 + .02 * r(), clicks)); taps[4] = -.29; const d = delayOf(taps); assert.ok(d.ok); near(d.by, .18, .015);
  assert.equal(delayOf(taps.slice(0, 4)).ok, false); assert.equal(delayOf(clicks.map(() => .3 * r())).ok, false);
});
