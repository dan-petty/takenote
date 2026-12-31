import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { asking, go, guided, kept, learning, says, slug, spot3, step } from './doors.js'; import { catalogue, modelOf } from '../instruments/index.js'; import { scenes } from '../scenes/index.js';
const text = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
test('doors open scenes with and without a name', () => { assert.deepEqual(go('range'), { scene: 'range', arg: '' }); assert.deepEqual(go('field:tr-808'), { scene: 'field', arg: 'tr-808' }); assert.equal(go(undefined), undefined); });
test('each scene has a hint, and a name keeps its capital letters', () => { for (const { id } of scenes) assert.match(says({ scene: id, arg: 'x' }), /^Click /, id); assert.equal(says(go('field:french-horn'), 'French horn'), 'Click to read about it: French horn.'); assert.equal(says(go('field:lute'), 'it'), 'Click to read about it.'); assert.equal(says(go('field')), 'Click to see all instruments.'); });
test('a door to a part finds its model, and the longest name wins', () => { assert.equal(modelOf('violin-sound-post').id, 'violin'); assert.equal(modelOf('harpsichord-jack-tongue').id, 'harpsichord-jack'); assert.equal(modelOf('harpsichord-case').id, 'harpsichord'); assert.equal(modelOf('violins'), undefined); assert.equal(modelOf(''), undefined); });
test('an instrument has three questions at most, and the ones about it come first', () => { const { items } = JSON.parse(text('data/ideas/index.json')), of = id => asking(items, id).map(q => q.id); assert.equal(of('violin').length, 3); assert.equal(of('harpsichord')[0], 'old-sound'); assert.deepEqual(of('no-such-thing'), []); });
test('a guide leads to three pages at most, and a question about learning to two guides', () => {
  const index = JSON.parse(text('data/ideas/index.json')), at = id => { const { asks, way } = learning(index, id); return [asks.map(q => q.id), way?.id]; }; assert.deepEqual(at('violin'), [['talent', 'start'], 'free-school']); assert.deepEqual(at('siren'), [[], undefined]); assert.deepEqual(at('viola'), [[], undefined], 'a question about schools is not about playing');
  for (const q of index.items) for (const id of guided(q)) assert.ok(q.field === 'learning' && q.instruments.includes(id), q.id); assert.deepEqual(guided(index.items.find(q => q.id === 'body')), ['grand-piano', 'violin']); assert.deepEqual(guided(index.items.find(q => q.id === 'power')), []);
});
test('no model has the address of a part of another one', () => { assert.equal(new Set(catalogue.map(c => c.id)).size, catalogue.length); for (const c of catalogue) assert.equal(slug(c.id), c.id); });
test('the place of a part inside its instrument is not a point of the drawing', () => { const v = { isVector3: true }, label = { at: () => v }; assert.equal(spot3({ at: [0, 1, 0] }), undefined); assert.equal(spot3({ at: [0, 1, 0], item: label }), v); assert.equal(spot3({ at: v }), v); assert.equal(spot3({}), undefined); });
test('a page that the visitor opens is a step of the Back button, and nothing else is', () => {
  const at = { hash: '#b', now: '#a' }; assert.equal(step({ ...at, opened: true }), 'push'); assert.equal(step({ ...at, opened: false }), 'replace'); assert.equal(step({ ...at, opened: true, embed: true }), 'replace'); assert.equal(step({ hash: '#a', now: '#a', opened: true }), null);
  assert.deepEqual(kept([{ scene: 'stage', arg: '', title: 'Stage', page: { scene: () => {} } }]), [{ scene: 'stage', arg: '', title: 'Stage' }]); // the browser cannot keep a function
});
test('the help box names each key of the page', async () => {
  const { KEYS } = await import('../help.js'), line = text('src/app.js').split('\n').find(l => l.startsWith("addEventListener('keydown'")), used = new Set([...line.matchAll(/k === '([^']+)'/g)].map(m => m[1])), keys = KEYS.flatMap(k => k[0]); assert.ok(line.includes('/^arrow/')); used.add('arrow');
  assert.deepEqual(keys.filter(k => !/[1-9]/.test(k)).sort(), [...used].sort()); assert.deepEqual([keys.filter(k => /[1-9]/.test(k)), scenes.length], [['1', '9'], 10], 'one number for each scene, and 0 for the tenth');
});
test('a visitor can switch off the commands of single keys', async () => {
  const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }; const { letters } = await import('../keys.js'); assert.equal(letters.on, true); letters.on = false; assert.equal(letters.on, false); assert.deepEqual([...kept.values()], ['off']);
  const line = text('src/app.js').split('\n').find(l => l.startsWith("addEventListener('keydown'")); assert.ok(line.indexOf('!letters.on') < line.indexOf('app.keys.type'), 'the switch comes before all keys');
});
