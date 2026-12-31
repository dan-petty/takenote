import test from 'node:test'; import assert from 'node:assert/strict'; import { GROUPS, join, library } from './library.js';

test('a group that did not load the first time is there the next time', async t => {
  t.mock.method(console, 'warn', () => {}); let down = true; const item = g => ({ id: g, from: 1900, links: {}, quirks: [], refs: [] }), data = async name => { const g = name.split('/')[1]; if (down && g === 'brass') throw new Error('no network'); return { items: [item(g)], refs: [] }; };
  const first = await library(data); assert.equal(first.size, GROUPS.length - 1); down = false; const next = await library(data); assert.ok(next.has('brass')); assert.equal(await library(data), next, 'a complete library is kept');
});

test('a name in the language of the players does not repeat the name, and it says only what the letters do not say', () => {
  const own = (name, own) => join([{ items: [{ id: 'x', name, from: 1900, links: {}, quirks: [], refs: [], own }], refs: [] }]).get('x').own.map(o => [o.text, o.say]);
  assert.deepEqual(own('Mvet', [{ text: 'mvet', say: 'mvet' }]), []); assert.deepEqual(own('Talking drum', [{ text: 'tama', say: 'Tama' }]), [['tama', null]]); assert.deepEqual(own('Tres', [{ text: 'tres', say: 'trehs' }]), [['tres', 'trehs']]); assert.deepEqual(own('Oud', [{ text: 'عود', say: 'ood' }]), [['عود', 'ood']]);
});
