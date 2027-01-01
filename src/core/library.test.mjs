import test from 'node:test'; import assert from 'node:assert/strict'; import { GROUPS, WORLD, join, known, library, mutes, period, unheard } from './library.js';

test('a group that did not load the first time is there the next time', async t => {
  t.mock.method(console, 'warn', () => {}); let down = true; const asked = [], item = g => ({ id: g, from: 1900, links: {}, quirks: [], refs: [] }), data = async name => { const g = name.split('/')[1]; asked.push(g); if (down && g === 'brass') throw new Error('no network'); return { items: [item(g)], refs: [] }; };
  const first = await library(data, []); assert.equal(first.size, GROUPS.length - 1); down = false; const next = await library(data, ['brass']); assert.ok(next.has('brass')); assert.equal(await library(data, ['voice', 'brass']), next, 'a complete library is kept');
  assert.ok(!asked.some(g => WORLD.includes(g)), 'the first page does not load the world'); assert.equal(known, next); const all = await library(data, ['voice', 'world-brass']); assert.equal(all.size, GROUPS.length + WORLD.length); assert.equal(await library(data), all); assert.equal(known, all); assert.equal(await library(data, []), next);
});

test('a name in the language of the players does not repeat the name, and it says only what the letters do not say', () => {
  const own = (name, own) => join([{ items: [{ id: 'x', name, from: 1900, links: {}, quirks: [], refs: [], own }], refs: [] }]).get('x').own.map(o => [o.text, o.say]);
  assert.deepEqual(own('Mvet', [{ text: 'mvet', say: 'mvet' }]), []); assert.deepEqual(own('Talking drum', [{ text: 'tama', say: 'Tama' }]), [['tama', null]]); assert.deepEqual(own('Tres', [{ text: 'tres', say: 'trehs' }]), [['tres', 'trehs']]); assert.deepEqual(own('Oud', [{ text: 'عود', say: 'ood' }]), [['عود', 'ood']]);
});

test('a disputed fact brings both of its sources', () => {
  const refs = [{ url: 'https://example.com/a' }, { url: 'https://example.com/b' }], item = { id: 'x', from: 1900, links: {}, refs: [0, 1], quirks: [{ text: 'People do not agree.', ref: 0, more: 1 }, { text: 'Everybody agrees.', ref: 1 }] };
  const [disputed, plain] = join([{ group: 'brass', items: [item], refs }]).get('x').quirks; assert.deepEqual([disputed.ref, disputed.more], refs); assert.ok(!('more' in plain));
});

test('a page knows who has no sound, and says the reason where there is one', async () => {
  const [a, b, c] = [{ id: 'a' }, { id: 'b' }, { id: 'c', silent: { text: 'Only its own people may hear it.', ref: null } }], sound = { about: async id => (id === 'a' ? { recipe: 'reed' } : null) }; assert.deepEqual([...await mutes([a, b, c], sound)], [b, c]); assert.match(unheard(b).text, /no sound of it yet/); assert.equal(unheard(c), c.silent);
});

test('a period of the music of Europe names nothing from elsewhere', () => {
  const x = (era, region) => ({ era, home: { region } }); for (const r of ['southeast-asia', 'north-america']) assert.equal(period(x(3, r)), ''); assert.equal(period(x(3, 'western-europe')), 'Romantic. '); assert.equal(period(x(5, 'west-africa')), 'Record age. ');
});
