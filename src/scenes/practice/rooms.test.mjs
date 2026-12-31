// node --test src/scenes/practice/rooms.test.mjs   What a visitor presses in the rooms of the MetroGnome and of the conductor, on a page of plain objects, with the real models.
import '../../../tools/crowd.mjs' /* three.js as in the page */; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
class Thing {
  constructor(tag) { const c = new Set(); Object.assign(this, { tagName: tag.toUpperCase(), children: [], dataset: {}, said: {}, classList: { add: x => c.add(x), remove: x => c.delete(x), toggle() {} } }); }
  set textContent(t) { this.children = t === '' ? [] : [t]; } get textContent() { return this.children.map(k => k.textContent ?? k).join(''); } get lastChild() { return this.children.at(-1); }
  append(...k) { for (const x of k) if (x instanceof Thing) x.up = this; this.children.push(...k); } insertBefore(k) { this.append(k); } replaceChildren(...k) { this.children = []; this.append(...k); } remove() { this.up.children = this.up.children.filter(k => k !== this); }
  setAttribute(k, v) { this.said[k] = v; } getAttribute(k) { return this.said[k]; } querySelector() { return new Thing('path'); } contains(e) { return !!this.find(k => k === e); } focus() {}
  find(f) { return f(this) ? this : this.children.reduce((a, k) => a ?? k.find?.(f), undefined); } button(text) { return this.find(e => e.tagName === 'BUTTON' && e.textContent === text); }
}
const page = { document: Object.assign(new Thing('html'), { documentElement: new Thing('html'), createElement: tag => new Thing(tag), body: new Thing('body'), getElementById: () => null, removeEventListener() {}, addEventListener() {} }), matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, fetch: () => new Promise(() => {}) /* the score never comes */, localStorage: { getItem: () => '{"live":{"by":0.1}}', setItem() {} } };
for (const [name, value] of Object.entries(page)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
const kit = await import('../../core/kit.js'), breath = () => new Promise(setImmediate), data = async name => JSON.parse(fs.readFileSync(new URL(`../../../data/${name}.json`, import.meta.url), 'utf8'));
const enter = async (room, sound = {}, arg = '') => { const side = new Thing('aside'), eng = { w: 1000, canvas: { parentElement: new Thing('main') }, touch() {}, stir() {}, sounds() {}, highlight() {} }, there = await (await import(`./${room}.js`)).default.build({ kit, side, eng, arg, data, still: false, setArg() {}, refresh() {}, rebuild() {}, fold() {}, sound: { delay: 0, wake() {}, ready: async () => {}, ...sound } }); return { side, there }; };

test('a sound that does not load is told until the visitor does something, also when he has just tapped the tempo', async t => {
  t.mock.method(console, 'warn', () => {}); t.mock.timers.enable({ apis: ['setTimeout'] }); const { side, there } = await enter('metrognome', { ready: async () => { throw new Error('500'); } }), says = side.find(e => e.className === 'now'), finger = timeStamp => side.button('Tap the tempo').onpointerdown({ button: 0, timeStamp, preventDefault() {} });
  for (const k of [0, 1, 2, 3]) finger(k * 500); assert.match(says.textContent, /^120 /); side.button('Start').onclick(); await breath(); assert.match(says.textContent, /^This sound did not load/); assert.ok(side.button('Start'));
  t.mock.timers.tick(5000); assert.match(says.textContent, /^This sound did not load.*GitHub.*@/); finger(9000); t.mock.timers.tick(5000); assert.equal(says.textContent, ''); there.end();
});
test('who measures the delay again while he conducts stops the players first', async () => {
  const { side, there } = await enter('conduct'), desk = () => document.body.find(e => e.id === 'desk'); side.button('Begin').onclick(); assert.ok(desk()); side.button('Measure again').onclick();
  assert.equal(desk(), undefined); assert.ok(side.button('Start the clicks')); side.button('Back').onclick(); assert.ok(side.button('Begin')); there.end();
});
test('with "No flashing" his lamp rests at each beat, and nothing flashes the whole picture', async () => {
  const { gnome } = await import('../../instruments/build/gnome.js'), man = gnome(kit), tone = () => { let t; man.lamp.traverse(m => { t = m.userData.tone; }); return t; }, rest = tone(), box = side => side.find(e => e.tagName === 'LABEL' && e.textContent === 'No flashing')?.find(e => e.tagName === 'INPUT'), press = (side, on) => { const c = box(side); c.checked = on; c.onchange(); };
  man.light(1, true); assert.ok(tone() > rest); for (const room of ['metrognome', 'conduct']) { const { side, there } = await enter(room); assert.equal(box(side)?.checked, false, room); press(side, true); man.light(1, true); assert.equal(tone(), rest, room); assert.equal(document.documentElement.dataset.calm, '', room); press(side, false); man.light(1, true); assert.ok(tone() > rest, room); assert.ok(!('calm' in document.documentElement.dataset)); assert.ok(!side.find(e => /Flash the whole/.test(e.textContent)), room); there.end?.(); }
});
