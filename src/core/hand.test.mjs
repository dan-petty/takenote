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
test('a thumb that moves little on a tall phone gives each beat too', () => { for (const meter of ['2/4', '3/4', '4/4']) for (const bpm of [60, 110]) check(moves({ meter, bpm, size: 44, bars: 8 }), .03, 60 / bpm); });
test('a hand that trembles makes no more beats, and they stay in their places', () => { for (const seed of [3, 11, 29]) for (const rate of [60, 120]) check(moves({ shake: 1.6, wobble: .02, rate, seed }), .035, 60 / 90); });
test('the beat is known soon after the turn', () => { for (const bpm of [60, 90, 132]) { const late = check(moves({ bpm, rate: 120 }), .02, 60 / bpm).map(({ now, b }) => now - b.t); assert.ok(late.reduce((a, b) => a + b) / late.length < .075, `${late.map(v => Math.round(v * 1000))}`); } });
test('a rebound is no beat, and a hand that comes down and stops has beaten', () => {
  const hand = new Hand(HIGH), at = [], go = (t0, t1, y0, y1) => { for (let t = t0; t < t1; t += .008) { const b = hand.move(t, 100, y0 + (y1 - y0) * (t - t0) / (t1 - t0), .7); if (b) at.push(b.t); } };
  go(0, .3, 200, 100); go(.3, .5, 100, 250); go(.5, .56, 250, 225); go(.56, .6, 225, 240); go(.6, 1, 240, 100); go(1, 1.2, 100, 250); go(1.2, 1.6, 250, 250); assert.equal(at.length, 2, `${at}`); assert.ok(Math.abs(at[0] - .5) < .012); assert.ok(Math.abs(at[1] - 1.2) < .012);
});
test('a larger movement has a larger size, whatever its meter', () => { for (const meter of ['2/4', '3/4', '4/4']) { const mean = size => { const l = found(moves({ meter, size })).slice(2).map(({ b }) => b.size); return l.reduce((a, b) => a + b) / l.length; }, [a, b, c] = [60, 120, 200].map(mean); assert.ok(b > 1.6 * a && c > 1.4 * b, `${meter}: ${a} ${b} ${c}`); } });
test('a hand that is suddenly small still beats, and its small rebound is still no beat', () => {
  const sizes = [...Array(8).fill(.45), ...Array(8).fill(.09), ...Array(8).fill(.45)], P = .65; for (const high of [180, HIGH, 520]) for (const rebound of [0, .2]) { const hand = new Hand(high), at = [], y = (i, f) => sizes[i] * (f < .3 ? (i && rebound) * Math.sin(Math.PI * f / .3) : Math.sin(Math.PI * (f - .3) / .7)); let period = 0; for (let t = 0; t < P * sizes.length; t += .008) { const i = Math.floor(t / P), b = hand.move(t + 1, 100 + 40 * Math.sin(3 * t), 300 - y(i, t / P - i) * high, period); if (b) { at.push(b.t - 1); if (at.length > 1) period = P; } } assert.equal(at.length, sizes.length - 1, `${high} ${rebound}: ${at.map(t => (t / P).toFixed(1))}`); for (const [i, t] of at.entries()) assert.ok(Math.abs(t - (i + 1) * P) < .02); }
});
test('a finger that bounces taps once, and after a slip the next beat is not too soon', () => { const h = new Hand(HIGH); assert.deepEqual([1, 1.09, 1.6].map(t => h.tap(t)), [true, false, true]); const dip = slip => { const hand = new Hand(HIGH), at = [], y = t => { const [a, b, up] = t < 1 ? [0, 1, 120] : t < 1.6 ? [1, 1.6, 90] : [1.6, 2, 110]; return 250 - up * Math.sin(Math.PI * (t - a) / (b - a)); }; for (let t = 0; t < 2.2; t += .008) { const b = hand.move(t, 100, t < 2 ? y(t) : 250 - 400 * (t - 2), 1); if (b) { at.push(Math.round(b.t * 10) / 10); if (slip && at.length === 2) hand.slip(); } } return at; }; assert.deepEqual(dip(true), [1, 1.6, 2]); assert.deepEqual(dip(false), [1, 1.6]); });
