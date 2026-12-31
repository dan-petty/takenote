// node --test src/scenes/practice/levels.test.mjs   Each level has pieces that fit to what it teaches, and each address comes back.
import '../../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { written } from '../../core/following.js'; import { entries, wish } from '../../core/review.js'; import { LEVELS, addressOf, slugOf } from './levels.js';
const { parse } = await import('../../core/score.js'), file = p => fs.readFileSync(new URL(`../../../data/${p}`, import.meta.url), 'utf8'), all = JSON.parse(file('ensembles.json')).items.filter(e => e.piece?.score), ids = all.map(e => e.id), score = id => parse(file(`scores/${all.find(e => e.id === id).piece.score}.abc`));
test('each address names its level and its piece again, and a strange one opens the first level', () => {
  for (const l of LEVELS) for (const p of l.pieces || ids) assert.deepEqual(addressOf(slugOf(l, p), ids), { level: l, piece: p, known: true }); assert.equal(addressOf('leipzig-1730', ids).level.id, 'free'); assert.equal(addressOf('4', ids).piece, 'leipzig-1730');
  for (const a of ['9', 'nobody', '4-vienna-1781', 'free-x']) assert.equal(addressOf(a, ids).known, false); assert.equal(addressOf('', ids).known, true);
});
test('the pieces of a level need what it teaches', () => {
  const beats = Object.fromEntries(ids.map(id => [id, written(score(id))])), level = id => LEVELS.find(l => l.id === id).pieces, signs = id => { const s = score(id); return entries(s.events, beats[id], e => e.voice).length; };
  assert.deepEqual(new Set(level('2').map(id => beats[id][8].of)), new Set([2, 3, 4])); for (const id of level('3')) { const w = beats[id].map(b => wish(b.loud)); assert.ok(Math.max(...w) - Math.min(...w) > .3, `${id}: ${Math.min(...w)} to ${Math.max(...w)}`); } for (const id of level('4')) assert.ok(signs(id) > 1, id); assert.equal(beats['vienna-1781'].filter(b => b.hold).length, 2);
});
