// The groups of figures with their true shapes: nobody goes through anybody, nobody is hidden, and a group stays over its own text.
import test from 'node:test'; import assert from 'node:assert/strict';
import { figures, hidden, sets, through, wide } from './groups.mjs'; import { THINGS } from '../src/core/groups.js';
const { things } = await import('../src/instruments/build/groups.js'); // after ./groups.mjs, which tells Node where three.js is

test('each word for a thing has its shape', () => assert.deepEqual([...things].sort(), [...THINGS].sort()));
test('no figure goes through another one, is hidden, or leaves the room of its group', async () => {
  for (const [i, s] of sets().entries()) { if (i % 4) continue; /* all of them take a minute: node tools/groups.mjs */ const all = await figures(s.lines), at = `${s.page} ${s.name}`; assert.deepEqual(through(all), [], at); assert.deepEqual(hidden(all).map(u => u.name), [], at); assert.ok(wide(all) <= 1.7, `${at}: ${wide(all).toFixed(2)} m to one side`); }
});
test('the measure finds somebody who stands in a chair', async () => assert.equal(through(await figures(['stand 0', 'chair 0'])).length, 1));
