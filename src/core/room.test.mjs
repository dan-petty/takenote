import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { room, column } from './room.js'; import { AGES } from './ages.js';
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('the text takes the room that the expanded drawing leaves, with little free space beside it', () => { assert.equal(room(1600, 1000), 528); assert.deepEqual(column(528), { width: 480, pad: 24 }); });
test('a wide drawing leaves enough for a list, and a narrow one keeps most of the screen', () => { assert.equal(room(1600, 1590), 408); assert.equal(room(1600, 200), 592); assert.ok(column(room(1280, 1270)).width >= 340); });
test('the styles of the periods stand in the order of the periods', () => { const menu = read('styles/index.js').match(/const ids = \[(.*?)\]/s)[1].match(/[\w-]+/g), ages = AGES.map(a => a.style); assert.deepEqual(menu.filter(i => ages.includes(i)), ages.filter(i => menu.includes(i))); });
