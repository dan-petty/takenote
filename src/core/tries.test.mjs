import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { lasts, mixed, strokes } from './tries.js';
const json = f => JSON.parse(readFileSync(new URL(`../../data/${f}.json`, import.meta.url), 'utf8')), { tries } = json('ideas/tries'), sounds = json('sounds').items, asked = new Map(['learning', 'appreciating', 'culture', 'science', 'education'].flatMap(f => json(`ideas/${f}`).topics).map(q => [q.id, q]));
test('a tune becomes notes: chords, rests, notes between two keys, and a longer last one', () => {
  assert.deepEqual(strokes({ play: [{ on: 'harp', notes: [60, null, [62.25, 64]], each: .5, last: 2, force: .4 }] }), [{ id: 'harp', note: 60, bend: 0, at: 0, dur: .5, force: .4 }, { id: 'harp', note: 62, bend: .25, at: 1, dur: 2, force: .4 }, { id: 'harp', note: 64, bend: 0, at: 1, dur: 2, force: .4 }]);
  assert.deepEqual(strokes({ play: [{ on: 'djembe', notes: [62, 63], each: [1, .5], times: 2, at: 1 }] }).map(n => n.at), [1, 2, 2.5, 3.5]); const many = strokes({ crowd: 5, play: [{ on: 'recorder', notes: [72], each: 1 }] }); assert.equal(many.length, 5); assert.ok(many.every(n => n.at <= .08 && Math.abs(n.bend) <= .25));
});
test('the order changes, and nothing gets lost', () => { const l = [1, 2, 3, 4, 5]; assert.deepEqual(mixed(l, () => 0), [2, 3, 4, 5, 1]); assert.deepEqual(mixed(l).sort(), l); assert.deepEqual(l, [1, 2, 3, 4, 5]); });
test('each experiment belongs to a question, and each of its tunes has a sound and an end', () => {
  for (const t of tries) {
    const at = `${t.ask} ${t.n}`, words = asked.get(t.ask)?.try[t.n - 1]; assert.ok(words?.learn && (t.do || words.do), at); assert.ok(!(t.pick && t.marks), at);
    for (const x of t.tunes) {
      assert.ok(x.play ? !('as' in x) : t.tunes[x.as].play, at); assert.ok(x.name || x.was, at); if (t.mix && !x.later) assert.ok(!x.name && x.was, `${at}: a hidden tune gets its name at the end`); if (x.right) assert.ok(t.pick ? x.right === true : t.marks.includes(x.right), at);
      if (x.play) { const notes = strokes(x); assert.ok(lasts(notes) >= 1 && lasts(notes) <= 42, `${at}: ${lasts(notes)} s`); for (const { id, note, force } of notes) { const s = sounds[id]; assert.ok(s, `${at}: no sound ${id}`); assert.ok(!s.unpitched || s.files[note], `${at}: ${id} has no ${note}`); assert.ok(force > 0 && force <= 1, at); } }
    }
  } assert.equal(new Set(tries.map(t => `${t.ask} ${t.n}`)).size, tries.length);
});
test('the longest tune is no longer than what its text says', () => { for (const t of tries.filter(t => /40 seconds/.test(t.do))) for (const x of t.tunes.filter(x => x.play)) assert.ok(Math.abs(lasts(strokes(x)) - 40) < .5); });
