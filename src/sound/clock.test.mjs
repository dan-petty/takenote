// node --test src/sound/clock.test.mjs   does a light come when the ear hears its note?
import test from 'node:test'; import assert from 'node:assert/strict';
import { Ear, Pace } from './clock.js'; import { perform } from './perform.js';
const near = (a, b, d, say = '') => assert.ok(Math.abs(a - b) <= d, `${say} ${a} is not ${b}`);

/**
 * A computer with three clocks. page: ms of performance.now(). The clock of the sound card runs `fast` parts faster, and currentTime shows it in steps of `block` seconds. What it gets leaves the loudspeaker `lag` seconds later. A picture begins each `every` ms, at the times that a slow page keeps, and is on the screen from the next one on.
 */
function world(t, { every = 1000 / 60, block = 128 / 48000, lag = .02, fast = 0, exact = false, slow = () => 0 } = {}) {
  const w = { page: 5000, asked: [], pictures: [], lag }, card = () => (w.page / 1000) * (1 + fast) - 1; t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); t.mock.method(performance, 'now', () => w.page); let id = 0; globalThis.requestAnimationFrame = f => { w.asked.push([++id, f]); return id; }; globalThis.cancelAnimationFrame = i => { w.asked = w.asked.filter(a => a[0] !== i); }; t.after(() => { delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame; });
  w.ctx = { get currentTime() { return Math.floor(card() / block) * block; }, get outputLatency() { return w.lag; }, ...(exact && { getOutputTimestamp: () => ({ contextTime: card() - w.lag, performanceTime: w.page }) }) };
  /** When a time of the sound card leaves the loudspeaker, in ms of the page. */
  w.heard = when => (when + w.lag + 1) / (1 + fast) * 1000; const rest = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  w.run = async sec => { await rest(); let next = w.page + every, tick = w.page; for (const end = w.page + sec * 1000; w.page < end;) { w.page = Math.min(next, tick + 1); while (tick + 1 <= w.page) { tick++; t.mock.timers.tick(1); } if (w.page >= next) { next += every; w.pictures.push(w.page); const list = w.asked.splice(0), from = w.page; for (const [, f] of list) f(from); w.page += slow(w.pictures.length); while (next < w.page) next += every; } await rest(); } }; return w;
}
const tune = Array.from({ length: 700 }, (_, i) => ({ voice: 0, id: 'violin', note: 60 + i % 5, start: i * .1734, dur: .15, force: .5 }));
/** Plays the tune and gives for each note: the middle of the time that its light is on the screen for the first picture, minus the time that one hears it, in ms. */
async function late(t, o, sec, more = {}) {
  const w = world(t, o), at = new Map(), out = []; let t0 = 0; const sound = { delay: 0, wake: () => w.ctx, ready: async () => {}, play: (id, note, q) => ({ stop() {}, when: q.when }), ahead: async l => { for (const n of l) at.set(n.n.e, n.at); return { rest: [], gain: 1, start(v) { t0 = v; }, stop() {} }; } }, every = o.every ?? 1000 / 60;
  const show = perform(tune, sound, { on: e => out.push([w.pictures.at(-1) + 1.5 * every - w.heard(t0 + at.get(e)), show.time() - e.start]), ...more }); await w.run(sec); o.then?.(w); if (o.then) { out.length = 0; await w.run(sec); } show.stop(); return { diff: out.map(x => x[0]), time: out.map(x => x[1]), w };
}
for (const [name, o] of Object.entries({ 'a computer with 60 pictures': {}, 'one that says its time exactly': { exact: true }, '120 pictures': { every: 1000 / 120 }, 'a phone with 30 pictures and large blocks': { every: 1000 / 30, block: 1024 / 44100, lag: .09 }, 'wireless headphones': { lag: .28 }, 'a sound card that runs too fast': { fast: 3e-4 } })) {
  test(`a light is on the screen when one hears its note: ${name}`, async t => { const { diff, time } = await late(t, o, 100), every = o.every ?? 1000 / 60; assert.ok(diff.length > 500); for (const d of diff) assert.ok(Math.abs(d) <= every / 2 + 4, `${d} ms`); const mean = l => l.reduce((a, b) => a + b, 0) / l.length; near(mean(diff.slice(-100)), mean(diff.slice(0, 100)), 2, 'no drift:'); for (const s of time) assert.ok(Math.abs(s) * 1000 <= every / 2 + 4); });
}
test('a page that stops for a moment is right again with the next picture', async t => { const { diff } = await late(t, { slow: n => (n % 200 === 0 ? 300 : 0) }, 60); assert.ok(diff.filter(d => Math.abs(d) > 13).length < diff.length * .1); assert.ok(Math.max(...diff) < 320); });
test('new headphones that are later: the lights follow within a second', async t => { const { diff } = await late(t, { then: w => { w.lag = .3; } }, 20); for (const d of diff.slice(8)) assert.ok(Math.abs(d) < 13, `${d} ms`); });
test('the light moves evenly between the steps of the clock', t => { const w = world(t, { block: .02 }), ear = new Ear(w.ctx), l = []; for (let i = 0; i < 300; i++) { w.page += 16.7; l.push(ear.at()); } for (let i = 100; i < 300; i++) near(l[i] - l[i - 1], .0167, .003); });
test('the time between pictures is the usual one, not the one of a slow picture', () => { const p = new Pace(); let t = 0; for (const d of [8, 8, 8, 90, 8, 8, 8, 8]) p.tick(t += d); near(p.of, .008, 1e-9); });
test('a drawing that calls look() has the light in its own picture, once', async t => { const w = world(t), seen = []; const sound = { delay: 0, wake: () => w.ctx, play: () => ({ stop() {} }), ahead: async () => ({ rest: [], start() {}, stop() {} }) }; let own = 0; const show = perform(tune.slice(0, 20), sound, { on: e => seen.push([e, own]) }); const loop = () => { own = 1; show.look(); own = 0; requestAnimationFrame(loop); }; w.asked.unshift([0, loop]); await w.run(3); assert.ok(seen.length > 10); assert.ok(seen.slice(1).every(([, o]) => o === 1)); assert.equal(new Set(seen.map(s => s[0])).size, seen.length); show.stop(); });
