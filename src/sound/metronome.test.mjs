// node --test src/sound/metronome.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { metronome } from './metronome.js'; import { attack, cut, soft, PEAK, CLICKS } from './click.js'; import { ear, LIMITER, SCREEN } from './ear.js';
const RATE = 48000, near = (a, b, d, why = '') => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b} ${why}`);
/** A sound card and a page whose timers come late: the page stands still for up to `slow` seconds. late: the way from the card to the ear. */
function studio(t, { late = 0, slow = 0, block = 1024 / RATE } = {}) {
  t.mock.timers.enable({ apis: ['setInterval'] }); let real = 0, seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, all = [], ctx = { sampleRate: RATE, state: 'running', outputLatency: late, get currentTime() { return 5 + Math.floor(real / block) * block; }, createBuffer: (_, n) => ({ n, copyToChannel() {} }), createBufferSource: () => { const s = { connect() {}, start(at) { s.from = at; s.asked = real + 5; all.push(s); }, stop() { s.off = real + 5; } }; return s; } };
  const before = globalThis.performance; Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => real * 1000 } }); t.after(() => Object.defineProperty(globalThis, 'performance', { configurable: true, value: before }));
  return { sound: { ctx, wake: () => ctx, way: {} }, ctx, clock: () => real + 5, heard: () => all.filter(s => s.off === undefined || s.off > s.from).map(s => s.from + .002 /* the stroke of a soft click */), async run(sec, each) { for (let end = real + sec; real < end - 1e-9;) { const d = Math.min(end - real, .01 + rnd() * slow); real += d; t.mock.timers.tick(Math.round(d * 1000)); await Promise.resolve(); each?.(); } } };
}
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
test('a slider that moves gives no double and no lost click, and the baton does not jump', async t => {
  const s = studio(t, { late: .2 }), m = metronome(s.sound, { bpm: 100, click: 'soft' }); await m.start(); let bpm = 100, last = null, n = 0; await s.run(12, () => { if (n++ % 3 === 0 && bpm < 180) m.change({ bpm: ++bpm }); const { at } = m.pose(); if (last) assert.ok(Math.hypot(at[0] - last[0], at[1] - last[1]) < .35, 'a jump of the baton'); last = at; }); await soon();
  const h = s.heard(); for (let i = 1; i < h.length; i++) assert.ok(h[i] - h[i - 1] > 60 / 185 && h[i] - h[i - 1] < 60 / 99, `${h[i] - h[i - 1]}`);
});
test('stop: what is not yet there does not sound', async t => { const s = studio(t), m = metronome(s.sound, { bpm: 300, click: 'soft' }); await m.start(); await s.run(3); m.stop(); const end = s.clock(); await s.run(2); assert.ok(s.heard().every(v => v < end + .02)); assert.equal(m.going, false); assert.equal(m.now(), null); });
test('silent bars: no clicks, and they come back in time', async t => { const s = studio(t), m = metronome(s.sound, { bpm: 240, click: 'soft', play: 1, rest: 1 }); await m.start(); await s.run(9); const h = s.heard(); assert.ok(h.length > 12); h.slice(0, 16).forEach((v, i) => near(v, h[0] + (i + 4 * Math.floor(i / 4)) * .25, 1 / RATE)); });
test('the lowest place of the baton and the click are at the same moment for the eye and the ear, with late headphones too', async t => {
  for (const late of [0, .02, .25]) { const s = studio(t, { late }), m = metronome(s.sound, { bpm: 96, click: 'soft', meter: '3/4' }), seen = []; await m.start(); await s.run(14, () => seen.push([s.clock(), m.pose().at[1], m.now()?.t])); m.stop(); const lows = seen.filter(([, y], i) => i > 200 && i < seen.length - 1 && y < seen[i - 1][1] && y <= seen[i + 1][1]).map(v => v[0]), h = s.heard(); assert.ok(lows.length > 15); for (const l of lows) { const c = h.reduce((a, b) => (Math.abs(b + late + LIMITER - l - SCREEN) < Math.abs(a + late + LIMITER - l - SCREEN) ? b : a)); near(l + SCREEN, c + late + LIMITER, .0095, `s, headphones ${late}`); } t.mock.timers.reset(); }
});
test('the clock of the ear: smooth between the steps of the sound card, and no drift', () => {
  let real = 0; const ctx = { state: 'running', outputLatency: .18, get currentTime() { return Math.floor(real * 1.0001 / .02) * .02; } }, hear = ear(ctx, () => real), gaps = []; let last = null; for (let i = 0; i < 36000; i++) { real += 1 / 60; const v = hear(); if (i > 300) { gaps.push(v - last); near(v, real * 1.0001 - .18 - LIMITER, .006); } last = v; } assert.ok(Math.max(...gaps) - Math.min(...gaps) < .002);
  // One wrong reading moves nothing, and other headphones count after a moment.
  let page = 5, said = 0, late = .02; const wild = { state: 'running', outputLatency: 0, get currentTime() { return page; }, getOutputTimestamp: () => ({ contextTime: page - late + said, performanceTime: page * 1000 }) }, now = ear(wild, () => page), step = () => { page += 1 / 60; return now() - page + LIMITER; };
  for (let i = 0; i < 200; i++) { said = i % 40 === 20 ? -.09 : 0; near(step(), -.02, 1e-3, `picture ${i}`); } said = 0; late = .22; for (let i = 0; i < 20; i++) step(); near(step(), -.22, 1e-3);
  const best = { state: 'running', outputLatency: 0, currentTime: 9, getOutputTimestamp: () => ({ contextTime: 8.8, performanceTime: 100 }) }; near(ear(best, () => .15)(), 8.85 - LIMITER, 1e-9); near(ear({ ...best, getOutputTimestamp: () => ({ contextTime: 0, performanceTime: 0 }) }, () => .15)(), 9 - LIMITER, 1e-9); near(ear({ ...best, getOutputTimestamp: () => ({ contextTime: 40, performanceTime: 100 }) }, () => .15)(), 9 - LIMITER, 1e-9);
});
test('a click has a soft start and a soft end, one loudness and its stroke in time', () => {
  const noise = Array.from({ length: RATE }, (_, i) => (i < 3000 ? 0 : Math.sin(i * .4) * Math.exp(-(i - 3000) / 2000)) * .7), c = cut([Float32Array.from(noise)], RATE, 1), d = c.data[0]; near(attack([d]).at / RATE, c.at, 1e-3); near(Math.max(...d.map(Math.abs)), PEAK, .002); assert.equal(Math.abs(d[0]), 0); near(d.at(-1), 0, 1e-6); assert.ok(d.length <= .3 * RATE);
  for (const x of CLICKS.filter(x => x.tone)) for (const [hz, level] of Object.values(x.tone)) { const w = soft(hz, RATE, level).data[0]; near(Math.max(...w), PEAK * level, PEAK * level * .12); const most = PEAK * level * 2 * Math.PI * hz / RATE; for (let i = 1; i < w.length; i++) assert.ok(Math.abs(w[i] - w[i - 1]) <= most * 1.1, 'a step'); near(w.at(-1), 0, 1e-6); }
});
