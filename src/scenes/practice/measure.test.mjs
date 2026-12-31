// node --test src/scenes/practice/measure.test.mjs   The short test of the sound delay on a page of plain objects, with a clock that the test moves, and headphones of which the browser says nothing.
import test from 'node:test'; import assert from 'node:assert/strict'; import { delays } from '../../core/delay.js'; import { delayLine, measure } from './measure.js';
const near = (a, b, d) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
/** Taps that lie everywhere between the clicks, which come every .7 seconds. */
const uneven = i => .7 * ((i * 3) % 8) / 8;
class Thing {
  constructor(tag) { Object.assign(this, { tagName: tag.toUpperCase(), children: [], said: {}, classes: new Set(), classList: { toggle: (c, on) => this.classes[on ? 'add' : 'delete'](c) } }); }
  append(...k) { this.children.push(...k); } replaceChildren(...k) { this.children = k; } setAttribute(k, v) { this.said[k] = v; } scrollIntoView() {}
  get text() { return (this.textContent ?? '') + this.children.map(k => k.text ?? k).join(''); }
  find(f) { return f(this) ? this : this.children.reduce((a, k) => a ?? k.find?.(f), undefined); }
}
/** The view on such a page. wire: how late the headphones are. habit(i): how far beside the i-th click that he hears the visitor taps, or null. press: how. run(s): so many seconds go by, and he taps in them. */
function visit(t, { sound: way = {}, delay, wire = 0, habit = () => 0, press = 'finger', taps = 12 } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); const ctx = { currentTime: 10, state: 'running' }, heard = [], keys = new Set(), log = { done: 0, back: 0, beaten: [] }; let frames = [], tapped = 0; t.mock.method(performance, 'now', () => ctx.currentTime * 1000);
  const page = { document: { createElement: tag => new Thing(tag) }, matchMedia: () => ({ matches: false }), addEventListener: (type, f) => keys.add(f), removeEventListener: (type, f) => keys.delete(f), requestAnimationFrame: f => frames.push(f), cancelAnimationFrame() {} }; Object.assign(globalThis, page); t.after(() => { for (const k in page) delete globalThis[k]; });
  const sound = { ...way, delay: 0, wake: () => ctx, ready: async () => {}, silence() {}, play: (id, note, { when }) => { heard.push(when + wire); return { stop() {} }; } }, own = (delay ?? delays({ get: () => ({}), set() {} }, { get: () => ({}) }))(sound);
  const view = measure(sound, own, { done: () => log.done++, back: () => log.back++, beaten: (show, beats) => log.beaten.push(!!show) }), says = view.node.find(e => e.id === 'measure-says'), named = text => view.node.find(e => e.tagName === 'BUTTON' && e.text === text);
  const event = more => ({ timeStamp: ctx.currentTime * 1000, target: view.first, preventDefault() {}, stopImmediatePropagation() {}, ...more }), tap = more => { if (press === 'finger') view.first.onpointerdown(event(more)); else for (const type of ['keydown', 'keyup']) for (const f of keys) f(event({ key: press, type, ...more })); };
  const run = async s => { for (let k = 0; k < s * 60; k++) { ctx.currentTime += 1 / 60; t.mock.timers.tick(1000 / 60); for (const f of frames.splice(0)) f(ctx.currentTime * 1000); await new Promise(setImmediate); for (; tapped < Math.min(taps, heard.length); tapped++) { const by = habit(tapped), at = heard[tapped] + (by ?? 0); if (at > ctx.currentTime) break; if (by !== null) tap({ timeStamp: at * 1000 }); } } };
  return { view, says, named, tap, run, log, own, keys, again() { heard.length = tapped = 0; tap(); }, get frames() { return frames.length; } };
}

test('a finger that is late in wireless headphones gives the value, and the exercise goes on by itself', async t => {
  for (const sound of [{}, { tone: true }]) for (const press of ['finger', ' ']) for (const wire of [0, .3]) await t.test(`${sound.tone ? 'an <audio> element' : 'the sound card'}, ${press === ' ' ? 'a key' : press}, ${wire}`, async t => {
    const v = visit(t, { sound, wire, press, habit: () => .1 }); assert.match(v.says.text, /^First a short test/); assert.equal(v.own.asks, true); assert.equal(v.view.first.text, 'Start the clicks'); assert.equal(v.frames, 0); v.tap(); await v.run(9.5);
    near(v.own.by, wire + .1, .004); assert.match(v.says.text, new RegExp(`^Thank you.* ${Math.round(wire * 1000) + 100} ms`)); assert.equal(v.log.done, 0); await v.run(2.5); assert.equal(v.log.done, 1); assert.equal(v.frames, 0); assert.deepEqual(v.log.beaten, [true, false]);
  });
});
test('he can begin to tap after the first clicks, and what he taps before that does not count', async t => { for (const [name, habit] of Object.entries({ later: i => (i < 4 ? null : .05), wild: i => (i < 3 ? .3 * (i % 2) : .05) })) await t.test(name, async t => { const v = visit(t, { habit }); v.tap(); await v.run(9.5); near(v.own.by, .05, .004); }); });
test('uneven taps bring kind words, another try, and a way to go on without it', async t => {
  const v = visit(t, { habit: uneven }); v.tap(); await v.run(9.2); assert.match(v.says.text, /do not come together yet\. That is quite common/); assert.deepEqual([v.own.known, v.log.done, v.view.first.text], [false, 0, 'Once more']);
  v.tap(); assert.equal(v.view.first.text, 'Once more', 'a finger that taps on starts nothing'); await v.run(1.5); v.named('Go on without it').onclick(); assert.deepEqual([v.log.done, v.own.asks, v.own.known, v.own.late], [1, false, false, 0]);
});
test('the second try counts as the first one', async t => { let bad = true; const v = visit(t, { habit: i => (bad ? uneven(i) : .08) }); v.tap(); await v.run(11); assert.equal(v.own.known, false); bad = false; v.again(); assert.equal(v.named('Go on without it'), undefined); await v.run(9.5); near(v.own.by, .08, .004); });
test('who does not tap is told what to do, and who measures again keeps the old value until there is a new one', async t => {
  const delay = delays({ get: () => ({ live: { by: .2, own: .03 } }), set() {} }, { get: () => ({}) }), v = visit(t, { delay, taps: 0 }); assert.doesNotMatch(v.says.text, /^First/); v.tap(); await v.run(10.5); assert.match(v.says.text, /^No taps came/); assert.equal(v.named('Go on without it'), undefined); assert.deepEqual([v.own.by, v.own.own], [.2, .03]);
});
test('a phone that stops the sound stops the test, and after the end nothing comes any more', async t => {
  const v = visit(t, { habit: () => .1 }); v.tap(); await v.run(5); v.view.stop(); assert.equal(v.view.first.text, 'Start the clicks'); await v.run(6); assert.deepEqual([v.own.known, v.log.done, v.frames], [false, 0, 0]);
  v.again(); await v.run(9.5); assert.equal(v.own.known, true); v.view.end(); await v.run(4); assert.deepEqual([v.log.done, v.keys.size], [0, 0]);
});
test('the small line has the value in words, and a way to measure again', t => {
  visit(t); const line = o => { let n = 0; const p = delayLine(o, () => n++); p.find(e => e.tagName === 'BUTTON').onclick(); assert.equal(n, 1); return p.text; };
  assert.equal(line({ known: true, by: .12 }), 'Sound delay 120 ms. Other headphones? Measure again.'); assert.equal(line({ known: true, by: .12, own: -.05 }), 'Sound delay 70 ms. Other headphones? Measure again.'); assert.match(line({ known: true, by: -.05, own: 0 }), /^You tap 50 ms before the sound\./); assert.match(line({ known: false, by: 0 }), /not measured\. Measure it\.$/);
});
