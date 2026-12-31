// node --test src/core/hand.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { beatAt, stroke } from './beat.js'; import { Hand } from './hand.js';
const HIGH = 360, dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
/** A hand that beats a meter: the way of the baton in pixels, looked at `rate` times a second. shake: pixels of trembling, wobble: seconds by which each beat comes early or late. */
function moves({ meter = '4/4', bpm = 90, bars = 6, size = 130, rate = 60, shake = 0, wobble = 0, seed = 7 }) {
  const r = dice(seed), beats = [], times = []; let t = 1; for (let bar = 0; bar < bars; bar++) for (let k = 0; ; k++) { const b = beatAt({ bpm, meter }, bar, k); beats.push(b); times.push(t + wobble * gauss(r)); t += b.usual; if (k + 1 === b.of) break; }
  const points = []; for (let s = times[0]; s < times.at(-1); s += (1 / rate) * (.8 + .4 * r())) { const i = times.findLastIndex(x => x <= s), [x, y] = stroke(beats[i], beats[i + 1], (s - times[i]) / (times[i + 1] - times[i])); points.push([s, 180 + x * size + shake * gauss(r), 250 - y * size + shake * gauss(r)]); }
  return { times, points };
}
const found = ({ points }, period = 0, hand = new Hand(HIGH)) => points.map(p => ({ now: p[0], b: hand.move(...p, period) })).filter(x => x.b);
/** Each beat but the first, which has no way down before it, and the last. */
const check = (m, most, period) => { const all = found(m, period), want = m.times.slice(1, -1), off = want.map(t => Math.min(...all.map(({ b }) => Math.abs(b.t - t)))); assert.equal(all.length, want.length, `${all.length} beats in place of ${want.length}`); assert.ok(Math.max(...off) < most, `${Math.max(...off) * 1000} ms`); return all; };

test('each meter of the baton gives its beats, slow and fast, small and large, at the lowest point', () => {
  for (const meter of ['1', '2/4', '3/4', '4/4', '6/8-6']) for (const bpm of [50, 90, 138]) for (const size of [70, 130, 220]) check(moves({ meter, bpm, size }), .02, 60 / bpm);
});
test('a hand that trembles makes no more beats, and they stay in their places', () => { for (const seed of [3, 11, 29]) for (const rate of [60, 120]) check(moves({ shake: 1.6, wobble: .02, rate, seed }), .035, 60 / 90); });
test('the beat is known soon after the turn', () => { for (const bpm of [60, 90, 132]) { const late = check(moves({ bpm, rate: 120 }), .02, 60 / bpm).map(({ now, b }) => now - b.t); assert.ok(late.reduce((a, b) => a + b) / late.length < .075, `${late.map(v => Math.round(v * 1000))}`); } });
test('a rebound is no beat, and a hand that comes down and stops has beaten', () => {
  const hand = new Hand(HIGH), at = [], go = (t0, t1, y0, y1) => { for (let t = t0; t < t1; t += .008) { const b = hand.move(t, 100, y0 + (y1 - y0) * (t - t0) / (t1 - t0), .7); if (b) at.push(b.t); } };
  go(0, .3, 200, 100); go(.3, .5, 100, 250); go(.5, .56, 250, 225); go(.56, .6, 225, 240); go(.6, 1, 240, 100); go(1, 1.2, 100, 250); go(1.2, 1.6, 250, 250); assert.equal(at.length, 2, `${at}`); assert.ok(Math.abs(at[0] - .5) < .012); assert.ok(Math.abs(at[1] - 1.2) < .012);
});
test('a larger movement has a larger size, whatever its meter', () => { for (const meter of ['2/4', '3/4', '4/4']) { const mean = size => { const l = found(moves({ meter, size })).slice(2).map(({ b }) => b.size); return l.reduce((a, b) => a + b) / l.length; }, [a, b, c] = [60, 120, 200].map(mean); assert.ok(b > 1.6 * a && c > 1.4 * b, `${meter}: ${a} ${b} ${c}`); } });
test('two taps in one beat count once', () => { const h = new Hand(HIGH); assert.deepEqual([[1, .6], [1.09, .6], [1.6, .6], [1.8, .6], [2.2, .6]].map(a => h.tap(...a)), [true, false, true, false, true]); });
