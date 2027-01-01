// node --test src/sound/early.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
/** A worker that answers a moment later, as a real one does. asked: the notes that it got. */
const asked = []; globalThis.Worker = class { constructor() { setTimeout(() => this.onmessage({ data: 'here' })); } postMessage({ key, name, o }) { asked.push(key); setTimeout(() => this.onmessage({ data: { key, note: calculate(name, o) } }), 5); } terminate() {} };
const { calculate, missing } = await import('./acoustic.js'), { early, reach } = await import('./early.js'), { ofWorld, recipes, there } = await import('./recipes.js'); await there('fiddle');
const { items } = JSON.parse(fs.readFileSync(new URL('../../data/sounds-world.json', import.meta.url), 'utf8')), calculated = Object.entries(items).filter(([, s]) => s.recipe), RATE = 8000, wants = (s, note, force = .8) => missing(RATE, c => recipes[s.recipe](c, {}, { note, hz: 440 * 2 ** ((note - 69) / 12), at: 0, force, ...s.with }));

test('each calculated instrument of the world says what it needs, and then it has it', async () => {
  for (const [id, s] of calculated) { const note = s.pads?.[0][0] ?? 60, [job, ...more] = wants(s, note); assert.ok(ofWorld(s.recipe) ? job && more.length < 5 : true, id); if (!ofWorld(s.recipe)) continue; assert.ok(await early(s, { note }, RATE) > 100, id); assert.equal(wants(s, note).length, 0, `${id}: nobody waits for its next stroke`); assert.equal(wants(s, note, .5).length, 0, `${id}: nor for a softer one`); }
});
test('the notes that the hands can reach come one after the other, until another instrument opens', async () => {
  const s = items.goje, notes = [57, 58.5, { note: 62, bend: -.3 }, 64, 65]; asked.length = 0; let open = 3; await reach(s, notes, RATE, () => open-- > 0); assert.equal(asked.length, 3); assert.ok(notes.slice(0, 2).every(n => !wants(s, n).length)); assert.equal(wants(s, 65).length, 1);
});
