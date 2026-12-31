import test from 'node:test'; import assert from 'node:assert/strict'; import { GROUPS, join, library } from './library.js';

test('a group that did not load the first time is there the next time', async t => {
  t.mock.method(console, 'warn', () => {}); let down = true; const item = g => ({ id: g, from: 1900, links: {}, quirks: [], refs: [] }), data = async name => { const g = name.split('/')[1]; if (down && g === 'brass') throw new Error('no network'); return { items: [item(g)], refs: [] }; };
  const first = await library(data); assert.equal(first.size, GROUPS.length - 1); down = false; const next = await library(data); assert.ok(next.has('brass')); assert.equal(await library(data), next, 'a complete library is kept');
});

test('a disputed fact brings both of its sources', () => {
  const refs = [{ url: 'https://example.com/a' }, { url: 'https://example.com/b' }], item = { id: 'x', from: 1900, links: {}, refs: [0, 1], quirks: [{ text: 'People do not agree.', ref: 0, more: 1 }, { text: 'Everybody agrees.', ref: 1 }] };
  const [disputed, plain] = join([{ group: 'brass', items: [item], refs }]).get('x').quirks; assert.deepEqual([disputed.ref, disputed.more], refs); assert.ok(!('more' in plain));
});
