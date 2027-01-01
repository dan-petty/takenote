// node --test src/sound/level.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { even, gainFor, Limiter, LOUD, profile, TOP } from './level.js';
const RATE = 48000, near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), sine = (hz, n, amp = 1) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin(2 * Math.PI * hz * i / RATE)), db = v => 20 * Math.log10(v);

test('the measure is the one of the standard: a full tone of 997 Hz on one side has -3 LUFS', () => { const { p, top } = profile(sine(997, RATE), RATE); near(10 * Math.log10(p[20]) - .691, -3.01, .1); near(top, 1, .01); });
test('the gain brings a piece to the wanted loudness, whatever its number of voices, and silence does not count', () => {
  const { p } = profile(sine(997, 2 * RATE, .1), RATE), note = at => ({ at, long: 2, power: 1, p }), one = gainFor([note(0)]); near(db(one), LOUD + 20, .4); /* the ends of the piece count a little */ near(db(gainFor([note(0), note(0), note(0), note(0)])), db(one) - 6.02, .1); near(db(gainFor([note(0), note(60)])), db(one), .2); assert.equal(gainFor([]), 1);
  near(db(gainFor([note(-6), note(-2), note(1)])), db(gainFor([note(0), note(4), note(7)])), 1e-9);
});
test('a slow swell of a loop gets even, without a step, and a loop that is even stays as it is', () => {
  const loop = [.5 * RATE, 2 * RATE], swell = d => sine(400, 2.02 * RATE, .3).map((v, i) => v * 10 ** (d * Math.sin(2 * Math.PI * (i / RATE - .5) / 1.5) / 20)), rough = x => { const l = []; for (let i = loop[0]; i < loop[1]; i += 2400) { let s = 0; for (let k = i; k < i + 2400; k++) s += x[k] ** 2; l.push(10 * Math.log10(s)); } return Math.max(...l) - Math.min(...l); };
  for (const d of [2.5, 0]) { const x = swell(d), was = x.slice(), before = rough(x), got = profile(x, RATE, loop); even(x, RATE, got); assert.ok(rough(x) < (d ? 2.4 : .05), `${before} becomes ${rough(x)}`); let step = 0; for (let i = 2; i < loop[1]; i++) step = Math.max(step, Math.abs(x[i] / (was[i] || 1) - x[i - 1] / (was[i - 1] || 1)) * (Math.abs(was[i]) > .05 && Math.abs(was[i - 1]) > .05)); assert.ok(step < 1e-3); near(x[loop[1]], x[loop[0]], .02); }
});
test('the limiter keeps the true peak, moves slowly, and does nothing below it', () => {
  const size = 256, run = loud => { const lim = new Limiter(size, RATE), n = 400, x = sine(11000, n * size).map((v, i) => v * loud(i / RATE) * (i % 5 ? 1 : .999)), g = []; for (let k = 0; k < n; k++) { const b = x.slice(k * size, k * size + size); lim.see(b, b, b.reduce((a, v) => Math.max(a, Math.abs(v)), 0)); if (k >= lim.ahead) g.push(lim.gains(k - lim.ahead)); } return { x, g }; };
  assert.ok(run(() => .5).g.every(([a, b]) => a > .999999 && b > .999999)); const { x, g } = run(t => (t > 1 && t < 1.1 ? 2 : .5)); assert.ok(g.every(([a, b], k) => Math.abs(db(b / a)) < .45 && (!k || Math.abs(g[k - 1][1] - a) < 1e-9)), 'slow and without a step'); for (const [k, [a]] of g.entries()) if (k * size / RATE > 1.005 && k * size / RATE < 1.09) near(a * 2, TOP, .02 * TOP); assert.ok(g.at(-1)[1] > .999); assert.ok(x.length);
});
