import test from 'node:test'; import assert from 'node:assert/strict'; import { GROUPS, library } from './library.js';

test('a group that did not load the first time is there the next time', async t => {
  t.mock.method(console, 'warn', () => {}); let down = true; const item = g => ({ id: g, from: 1900, links: {}, quirks: [], refs: [] }), data = async name => { const g = name.split('/')[1]; if (down && g === 'brass') throw new Error('no network'); return { items: [item(g)], refs: [] }; };
  const first = await library(data); assert.equal(first.size, GROUPS.length - 1); down = false; const next = await library(data); assert.ok(next.has('brass')); assert.equal(await library(data), next, 'a complete library is kept');
});
