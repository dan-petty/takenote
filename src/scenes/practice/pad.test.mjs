// node --test src/scenes/practice/pad.test.mjs   the way of the hand is drawn where one still sees who shows it
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wayOf } from '../../core/beat.js';
import { placeOf } from './pad.js';

const SHEETS = { phone: { x: 0, y: 50, w: 486, h: 516 }, 'small phone': { x: 0, y: 50, w: 360, h: 300 }, 'wide phone': { x: 0, y: 0, w: 915, h: 220 }, computer: { x: 0, y: 0, w: 760, h: 520 } }, NUMBER = 26, DOT = 11; // so far a number reaches below its beat, and so wide is the dot, in pixels

test('the way with its numbers ends above his hat, and the largest beat stays in the picture', () => {
  const beats = [0, 1, 2, 3].map(k => ({ k, of: 4, size: 1.24, short: .25 })), high = Math.max(...wayOf(beats).line.map(p => p[1])), deep = Math.min(...wayOf(beats).line.map(p => p[1]));
  for (const [name, sheet] of Object.entries(SHEETS)) for (const hat of [.72, .8, .9].map(f => sheet.y + f * sheet.h)) { const { s, y } = placeOf(sheet, hat); assert.ok(y - deep * s + NUMBER < hat, `${name}: the numbers end at ${y - deep * s + NUMBER}, and his hat begins at ${hat}`); assert.ok(y - high * s - DOT > sheet.y, `${name}: the way begins at ${y - high * s}`); }
});
test('when nobody stands there, the way keeps its usual place, and a figure below it does not move it', () => { for (const sheet of Object.values(SHEETS)) assert.deepEqual(placeOf(sheet), placeOf(sheet, sheet.y + sheet.h)); });
