// node --test src/graph/letters.test.mjs   The font comes from the network once, see tools/scores/cdn.mjs.
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const { letter, letterable } = await import('./letters.js'), flat = t => letter(t, 21).strokes.flat(), top = t => Math.max(...flat(t).map(p => p[1])), foot = t => Math.min(...flat(t).map(p => p[1]));

test('a name keeps its marks, and they need no more width', () => {
  for (const [a, b] of [['Pūtōrino', 'Putorino'], ['Bağlama', 'Baglama'], ['Güiro', 'Guiro'], ['Gendèr', 'Gender'], ['Cuíca', 'Cuica']]) { const x = letter(a, 21), y = letter(b, 21); assert.equal(x.width, y.width, a); assert.notDeepEqual(x.strokes, y.strokes, a); }
  assert.ok(top('ū') > 14 + 2 && top('ū') < 21, 'a mark stands over a small letter'); assert.ok(top('Ū') > 21 && top('Ū') < 28, 'and over a capital'); assert.ok(foot('ç') < -3, 'the tail of the c hangs below it');
  assert.equal(letter('í', 21).strokes.length, 2, 'the mark of an i takes the place of its dot'); assert.notDeepEqual(letter('ʻ', 21).strokes, letter('\'', 21).strokes, 'the ʻokina is a letter and no apostrophe');
});
test('every mark in a name of an instrument can be drawn', () => {
  const at = new URL('../../data/instruments/', import.meta.url); for (const f of fs.readdirSync(at)) for (const { name } of JSON.parse(fs.readFileSync(new URL(f, at))).items) { assert.ok(letterable(name), name); for (const c of new Set(name.normalize('NFD').match(/\p{M}/gu))) assert.ok(letter(`a${c}`, 1).strokes.length > letter('a', 1).strokes.length, `${name}: ${c.codePointAt(0).toString(16)}`); }
});
