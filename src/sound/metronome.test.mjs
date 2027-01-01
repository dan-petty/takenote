// node --test src/sound/metronome.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { metronome } from './metronome.js'; import { attack, cut, soft, PEAK, CLICKS } from './click.js'; import { GUARD, RATE, studio } from '../../tools/studio.mjs';
const near = (a, b, d, why = '') => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b} ${why}`);
const soon = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

test('clicks are exact to a sample for minutes, also when the page is slow', async t => {
  const s = studio(t, { slow: .3 }), m = metronome(s.sound, { bpm: 137, click: 'soft', between: 'triplets' }); await m.start(); await s.run(120); m.stop(); const h = s.heard(), gap = 60 / 137 / 3; assert.ok(h.length > 800); h.forEach((v, i) => near(v, h[0] + i * gap, 1.01 / RATE, `click ${i}`));
});
test('a slow page that stands still for two seconds goes on in time, and nothing comes in a heap', async t => {
  const s = studio(t), m = metronome(s.sound, { bpm: 120, click: 'soft' }); await m.start(); await s.run(3); const first = s.heard()[0]; await s.run(.01); t.mock.timers.setTime?.(0); const before = s.heard().length; for (let i = 0; i < 1; i++) await s.run(2); assert.ok(s.heard().length >= before); await s.run(2); for (const v of s.heard()) { const k = (v - first) / .5; near(k, Math.round(k), 1e-3); } assert.equal(new Set(s.heard().map(v => v.toFixed(3))).size, s.heard().length);
});
test('a new tempo counts at once, and the beat that has begun goes on', async t => {
  const s = studio(t), m = metronome(s.sound, { bpm: 60, click: 'soft' }); await m.start(); await s.run(1 + 1.3); const h0 = s.heard()[0]; await m.change({ bpm: 120 }); const at = s.clock() + .03, done = at - h0 - Math.floor(at - h0); await s.run(3); const h = s.heard().filter(v => v > at); near(h[0], at + (1 - done) * .5, .021); for (let i = 1; i < h.length; i++) near(h[i] - h[i - 1], .5, 1 / RATE); assert.equal(m.setup.bpm, 120);
});
test('quick presses on plus all count, also before one hears the first of them', async t => {
  const s = studio(t, { late: .2 }), m = metronome(s.sound, { bpm: 60, click: 'soft' }); assert.equal(m.bpm, 60); await m.start(); await s.run(3); for (let i = 1; i < 11; i++) { m.change({ bpm: m.bpm + 1 }); assert.equal(m.bpm, 60 + i); await s.run(.1); } await s.run(3); assert.equal(m.now().bpm, 70);
  const up = metronome(s.sound, { bpm: 200, click: 'soft', by: 10, every: 1, goal: 240 }); await up.start(); await s.run(1.2 + .4 + 2 * 4 * .3); assert.ok(up.bpm > 200, 'the tempo that the training has reached'); assert.equal(up.bpm, up.now().bpm);
});
test('a slider that moves gives no double and no lost click, and the baton does not jump', async t => {
  const s = studio(t, { late: .2 }), m = metronome(s.sound, { bpm: 100, click: 'soft' }); await m.start(); let bpm = 100, last = null, n = 0; await s.run(12, () => { if (n++ % 3 === 0 && bpm < 180) m.change({ bpm: ++bpm }); const { at } = m.pose(); if (last) assert.ok(Math.hypot(at[0] - last[0], at[1] - last[1]) < .35, 'a jump of the baton'); last = at; }); await soon();
  const h = s.heard(); for (let i = 1; i < h.length; i++) assert.ok(h[i] - h[i - 1] > 60 / 185 && h[i] - h[i - 1] < 60 / 99, `${h[i] - h[i - 1]}`);
});
test('stop: what is not yet there does not sound', async t => { const s = studio(t), m = metronome(s.sound, { bpm: 300, click: 'soft' }); await m.start(); await s.run(3); m.stop(); const end = s.clock(); await s.run(2); assert.ok(s.heard().every(v => v < end + .02)); assert.equal(m.going, false); assert.equal(m.now(), null); });
test('silent bars: no clicks, and they come back in time', async t => { const s = studio(t), m = metronome(s.sound, { bpm: 240, click: 'soft', play: 1, rest: 1 }); await m.start(); await s.run(9); const h = s.heard(); assert.ok(h.length > 12); h.slice(0, 16).forEach((v, i) => near(v, h[0] + (i + 4 * Math.floor(i / 4)) * .25, 1 / RATE)); });
test('the lowest place of the baton and the click are at the same moment for the eye and the ear, with late headphones too', async t => {
  for (const late of [0, .02, .25]) { const s = studio(t, { late }), m = metronome(s.sound, { bpm: 96, click: 'soft', meter: '3/4' }), seen = []; await m.start(); await s.run(14, () => seen.push([s.clock(), m.pose().at[1]])); m.stop(); const lows = seen.filter(([, y], i) => i > 200 && i < seen.length - 1 && y < seen[i - 1][1] && y <= seen[i + 1][1]).map(v => v[0]), h = s.heard().map(v => v + late + GUARD); assert.ok(lows.length > 15); for (const l of lows) near(l, h.reduce((a, b) => (Math.abs(b - l) < Math.abs(a - l) ? b : a)), .0095, `s, headphones ${late}`); t.mock.timers.reset(); }
});
/** Two long sounds that begin a quarter of a second before their place, on each first and third beat. */
const LONG = { long: { data: [new Float32Array(RATE)], at: .25 } }, tale = more => ({ bpm: 96, kit: async () => LONG, score: (bar, k) => ({ size: 1, clicks: k % 2 ? [] : [{ at: 0, role: 'long', gain: .5 }, { at: .5, role: 'missing' }] }), ...more });
test('a long sound begins before its stroke, a change neither doubles nor loses one that has begun, and a sound that is not there is silent', async t => {
  const s = studio(t, { slow: .06 }), m = metronome(s.sound, tale()); await m.start(); let n = 0; await s.run(30, () => { if (n++ % 2) m.change({}); }); m.stop(); const on = s.all.filter(v => v.off === undefined || v.off > v.from).map(v => v.from); assert.ok(on.length > 20); on.forEach((v, i) => near(v, on[0] + i * 1.25, 1.01 / RATE, `sound ${i}`));
});
test('a page that stood still gives the rest of a long sound at its right time', async t => {
  const s = studio(t, { slow: 1.2 }), m = metronome(s.sound, tale()); await m.start(); await s.run(60); const [first] = s.all.map(v => v.from - v.skip); assert.ok(s.all.some(v => v.skip > .05) && s.all.length > 15); for (const v of s.all) { const k = (v.from - v.skip - first) / 1.25; near(k, Math.round(k), 1e-3); assert.ok(v.from >= v.asked - 1024 / RATE - 1e-6, 'nothing begins in the past'); }
});
test('open: the first bar that one can still change as a whole', async t => {
  const s = studio(t), bars = new Set(), m = metronome(s.sound, tale({ score: bar => { const other = bars.has(bar); return { size: 1, clicks: [{ at: 0, role: other ? 'other' : 'long' }] }; }, kit: async () => ({ ...LONG, other: { data: [new Float32Array(100)], at: .25 } }) })); assert.equal(m.open, 1); await m.start(); await s.run(.6 + 2.5 - .27); assert.equal(m.open, 1); bars.add(1); await m.change({}); await s.run(.06); assert.equal(m.open, 2, 'its first sound has begun'); await s.run(4); m.stop();
  const kinds = s.all.filter(v => v.off === undefined || v.off > v.from).map(v => v.buffer.n); assert.deepEqual(kinds.slice(0, 9), [...Array(4).fill(RATE), 100, 100, 100, 100, RATE]);
});
test('a click has a soft start and a soft end, one loudness and its stroke in time', () => {
  const noise = Array.from({ length: RATE }, (_, i) => (i < 3000 ? 0 : Math.sin(i * .4) * Math.exp(-(i - 3000) / 2000)) * .7), c = cut([Float32Array.from(noise)], RATE, 1), d = c.data[0]; near(attack([d]).at / RATE, c.at, 1e-3); near(Math.max(...d.map(Math.abs)), PEAK, .002); assert.equal(Math.abs(d[0]), 0); near(d.at(-1), 0, 1e-6); assert.ok(d.length <= .3 * RATE);
  for (const x of CLICKS.filter(x => x.tone)) for (const [hz, level] of Object.values(x.tone)) { const w = soft(hz, RATE, level).data[0]; near(Math.max(...w), PEAK * level, PEAK * level * .12); const most = PEAK * level * 2 * Math.PI * hz / RATE; for (let i = 1; i < w.length; i++) assert.ok(Math.abs(w[i] - w[i - 1]) <= most * 1.1, 'a step'); near(w.at(-1), 0, 1e-6); }
});
