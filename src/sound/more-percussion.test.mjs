// The tuned cowbell, the box under Mahler's hammer and the pipe with its drum, with the measures of data/sounds.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cowbell, hammerBox, tabor } from './more-percussion.js';
import { jet } from './tubes.js';

const RATE = 48000, hz = n => 440 * 2 ** ((n - 69) / 12), { items } = JSON.parse(readFileSync(new URL('../../data/sounds.json', import.meta.url))), { drum, ...pipe } = items['pipe-and-tabor'].with;
/** How strong a tone is in a part of the samples. */
const tone = (x, f, a, b) => { let s = 0, c = 0; for (let i = a; i < b; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * (i - a) / (b - a)), p = 2 * Math.PI * f * i / RATE; s += x[i] * w * Math.sin(p); c += x[i] * w * Math.cos(p); } return Math.hypot(s, c) / (b - a); };
/** The distance in cents of the strongest tone within a quarter tone around f. */
const cents = (x, f, a, b) => { let best = 0, most = 0; for (let c = -50; c <= 50; c += 2) { const v = tone(x, f * 2 ** (c / 1200), a, b); if (v > most) [best, most] = [c, v]; } return best; };
const clean = (x, name) => { assert.ok(x.every(v => Math.abs(v) < 1), `${name}: too loud or not a number`); assert.ok(Math.abs(x[0]) < .02 && Math.abs(x.at(-1)) < 1e-3, `${name}: a click`); };

test('a cowbell sounds its note as the lowest and strongest tone', () => {
  for (const n of [53, 65, 84, 101]) { const x = cowbell({ rate: RATE, note: n, hz: hz(n), ...items.almglocken.with }).data, b = Math.min(x.length, 24000), at = f => tone(x, f, 1000, b); clean(x, `bell ${n}`); assert.ok(Math.abs(cents(x, hz(n), 1000, b)) <= 4, `${n}`); for (const k of [.5, 1.457, 1.988, 2.423, 3.573]) assert.ok(at(hz(n)) > at(hz(n) * k), `${n}: the tone at ${k} times is stronger`); }
});
test('the box of the hammer has its lowest plate tone at 91 Hz and is quiet within a second', () => {
  const x = hammerBox({ rate: RATE, ...items['mahler-hammer'].with }).data, at = f => tone(x, f, 0, 24000); clean(x, 'hammer'); assert.ok(x.length < RATE); for (const f of [60, 130, 230, 460, 900]) assert.ok(at(91.3) > at(f), `${f} Hz is stronger`);
});
test('the pipe is in tune over its range, and the drum has its deep tone', () => {
  for (const n of [87, 96, 106]) assert.ok(Math.abs(cents(jet({ rate: RATE, note: n, hz: hz(n), ...pipe }).data, hz(n), 24000, 48000)) <= 6, `${n}`);
  const x = tabor({ rate: RATE, ...drum }).data; clean(x, 'drum'); assert.ok(Math.abs(cents(x, drum.low, 0, x.length)) <= 6);
});
