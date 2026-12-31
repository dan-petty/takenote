// The groups of figures in words. tools/ideas.mjs reads the lines of all groups with faults(), and tools/groups.test.mjs measures the drawn figures.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { faults, figure, MARKS, POSES, ROOM, SIZES, THINGS } from './groups.js'; import { GROUPS } from './library.js';
const inst = new Set(GROUPS.flatMap(g => JSON.parse(fs.readFileSync(new URL(`../../data/instruments/${g}.json`, import.meta.url), 'utf8')).items.map(i => i.id)));

test('one line is a word, a place and marks', () => {
  assert.deepEqual(figure('violin -.95 0 40 child stand'), { word: 'violin', own: false, x: -.95, z: 0, turn: 40, y: 0, size: SIZES.child, marks: ['stand'] });
  assert.deepEqual(figure('=gong .3 -.35'), { word: 'gong', own: true, x: .3, z: -.35, turn: 0, y: 0, size: 1, marks: [] }); assert.equal(figure('book 0 .3 10 y.75').y, .75);
});
test('a word has one meaning', () => { for (const w of [...Object.keys(POSES), ...THINGS]) assert.ok(!inst.has(w), `${w} is an instrument too`); for (const w of Object.keys(POSES)) assert.ok(!THINGS.includes(w), w); for (const m of MARKS) assert.ok(!(m in SIZES), m); });
test('a fault in a line has a name', () => {
  const say = lines => faults(lines, id => inst.has(id)).join(); assert.equal(say(['violin -.5', 'lap .5 0 -20 sit']), ''); assert.match(say([]), /no group/); assert.match(say(['violn 0']), /no such word/); assert.match(say(['violin 0 0 0 chld']), /no such mark/); assert.match(say([`violin ${ROOM.side + .1}`]), /outside/); assert.match(say(Array(ROOM.most + 1).fill('stand 0')), /have room/);
  assert.match(say(['=stand 0']), /no such word/, 'only an instrument can stand there without a player');
});
