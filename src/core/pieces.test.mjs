// node --test src/core/pieces.test.mjs   How a visitor finds a piece: by the kind of music, by chance, or from the page of an instrument.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { KINDS } from './ages.js'; import { KNOWN, saw, shelves, surprise, titled, within } from './pieces.js';
const json = f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8')), { pieces } = json('scores/index.json'), one = id => pieces.find(p => p.id === id);

test('the list has the headings of KINDS in their order, and each piece once', () => {
  const all = shelves(pieces); assert.deepEqual(all.map(([k]) => k), KINDS); assert.deepEqual(all.flatMap(([, l]) => l.map(p => p.id)).sort(), pieces.map(p => p.id).sort()); for (const [k, l] of all) assert.ok(l.every(p => p.kind === k), k);
  assert.deepEqual(shelves([{ id: 'a', kind: KINDS[2] }]).map(([k]) => k), [KINDS[2]], 'a heading without a piece is not there');
});
test('the best-known piece of a kind comes first, and a piece that nobody has placed yet comes last', () => {
  const at = Object.fromEntries(shelves(pieces).map(([k, l]) => [k, l.map(p => p.id)])); assert.equal(at.Orchestra[0], 'beethoven-5'); assert.equal(at['Ragtime, blues and jazz'][0], 'maple-leaf-rag'); assert.equal(at['Marches, circus and film'][0], 'gladiators');
  assert.equal(new Set(KNOWN).size, KNOWN.length); const more = [{ id: 'new', kind: 'Orchestra' }, ...pieces]; assert.equal(shelves(more)[0][1].at(-1).id, 'new');
  for (const p of pieces.filter(p => p.of)) { const l = at[p.kind]; assert.equal(l[l.indexOf(p.id) - 1], p.of, `${p.id} stands behind its short piece`); }
});
test('an entry begins with the name of the piece, and no two are alike', () => {
  assert.equal(titled(one('el-choclo')), 'El choclo, by Villoldo'); assert.equal(titled(one('irish-dances')), 'A jig and a reel, from Ireland'); assert.equal(titled(one('rock-groove')), 'Rock groove');
  const all = pieces.map(titled); assert.equal(new Set(all).size, all.length); for (const p of pieces) assert.ok(titled(p).startsWith(p.name) && titled(p).length <= 64, titled(p));
  const works = Map.groupBy(pieces.filter(p => !p.own), p => `${p.composer}: ${p.name.split(',')[0]}`); for (const [work, l] of works) if (l.length > 1) for (const p of l) assert.ok(p.name.includes(','), `${work}: which part of it?`);
});
test('Surprise me takes each piece once before one comes again, and never the one that is there', () => {
  saw('beethoven-5'); let now = 'beethoven-5'; const first = [now]; for (let i = 1; i < pieces.length; i++) { now = surprise(pieces, now); saw(now); first.push(now); } assert.equal(new Set(first).size, pieces.length);
  for (let i = 0; i < 200; i++) { const next = surprise(pieces, now); assert.notEqual(next, now); saw(next); now = next; }
  assert.ok(surprise(pieces, 'own'), 'also beside the score of the visitor');
});
test('an instrument knows its pieces, and first those with few players', () => {
  assert.deepEqual(within(pieces, 'bandoneon').map(p => p.id), ['el-choclo']); assert.deepEqual(within(pieces, 'octobass'), []);
  const l = within(pieces, 'violin'); assert.ok(l.length > 8 && l.every(p => p.ids.includes('violin'))); assert.ok(l.every((p, i) => !i || p.ids.length >= l[i - 1].ids.length));
});
