// The rows and columns of a page that one reads. src/scenes/ideas.css asks for the same sizes.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { beside, column, GAP, nowAt, row, SIDE, spread, WIDE } from './reading.js';

test('each group stands over its own text, on each screen and with each number of views', () => {
  for (let w = 621; w <= 2560; w += 7) for (const band of [150, 216, 420]) for (let n = 3; n <= 5; n++) {
    const { k, pitch } = spread(w, band, n), text = (w - 2 * SIDE - (n - 1) * GAP) / n; // the CSS grid: equal columns with a gap
    for (let i = 0; i < n; i++) { const group = w / 2 + (i - (n - 1) / 2) * pitch * k, middle = SIDE + i * (text + GAP) + text / 2; assert.ok(Math.abs(group - middle) < 1, `${w}, ${n} views, number ${i + 1}: ${group - middle}`); }
  }
});
test('no group is larger than its column or the band above the texts', () => {
  for (let w = 621; w <= 2560; w += 13) for (const band of [150, 216, 420]) for (let n = 3; n <= 5; n++) { const { k, pitch } = spread(w, band, n); assert.ok(pitch >= 3.4 - 1e-9, `${w}, ${n} views: ${pitch} m from one group to the next`); assert.ok(2.36 * k <= band + 1e-9); }
});
test('the texts stand beside each other where a line has room for some words, and else the names keep one row', () => {
  assert.equal(beside(1440, 5), true); assert.equal(beside(1280, 5), true); assert.equal(beside(1024, 5), false); assert.equal(beside(1024, 4), true); assert.equal(beside(1024, 5, 190), true);
  assert.equal(row(1024, 5), true); assert.equal(row(700, 5), false); assert.equal(row(700, 4), true); assert.ok(column(700, 4) < column(700, 3));
});
test('the reader is at the last text that begins above the line', () => { const tops = [-900, -200, 80, 700]; assert.equal(nowAt(tops, 100), 2); assert.equal(nowAt(tops, 79), 1); assert.equal(nowAt(tops, -5000), 0); assert.equal(nowAt(tops, 5000), 3); });
test('the CSS knows the same screens and the same sizes', () => { const css = fs.readFileSync(new URL('../scenes/ideas.css', import.meta.url), 'utf8'); assert.ok(css.includes(`@media${WIDE}{`)); assert.ok(css.includes(`gap:0 ${GAP}px`)); assert.ok(css.includes(`padding:0 ${SIDE}px`)); });
