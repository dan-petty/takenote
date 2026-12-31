// node --test src/sound/steps.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { atOnce, gently } from './steps.js';
/** Ten parts of work of 3 milliseconds each on the clock of the test. */
const work = (t, seen) => { let now = 0; t.mock.method(performance, 'now', () => now); return (function* () { for (let i = 0; i < 10; i++) { now += 3; seen.push(i); yield; } return 'done'; })(); };
test('the page has its turn after each 8 milliseconds of work, and the work goes on where it was', async t => {
  const seen = [], turns = []; let over = false; const page = () => { turns.push(seen.length); if (!over) setTimeout(page); }; setTimeout(page); assert.equal(await gently(work(t, seen)), 'done'); over = true; assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.deepEqual([...new Set(turns)].slice(0, 3), [3, 6, 9]);
});
test('it waits for a promise that the work gives it', async () => { let there = false; const l = []; await gently((function* () { yield new Promise(r => setTimeout(() => { there = true; r(); }, 5)); l.push(there); })()); assert.deepEqual(l, [true]); });
test('without a pause all of it is done at once', t => { const seen = []; assert.equal(atOnce(work(t, seen)), 'done'); assert.equal(seen.length, 10); });
