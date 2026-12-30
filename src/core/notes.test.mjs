import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
// The smallest page that el() needs: an element keeps its text and its address.
globalThis.document = { createElement: () => ({ kids: [], append(...k) { this.kids.push(...k); }, setAttribute() {} }) };
const { origin } = await import('./notes.js'), { sources, items } = JSON.parse(await readFile(new URL('../../data/sounds.json', import.meta.url), 'utf8'));
const words = id => origin({ ...items[id], from: sources[items[id].source] }).map(x => (typeof x === 'string' ? x : x.kids.join(''))).join('');

test('each sound says what it is, and a calculated one never passes as a recording', () => {
  for (const [id, s] of Object.entries(items)) { const t = words(id); assert.match(t, s.files ? /^A recording\. \S/ : /^Calculated by this page, not a recording\. \S/, id); assert.doesNotMatch(t, /undefined|null|\.\.|Calculated: /, id); }
});
test('a recording names its license, because some of them ask for it', () => { for (const [id, s] of Object.entries(items)) if (s.files) assert.ok(words(id).endsWith(`${sources[s.source].license}, cut into notes for this page`), id); });
test('an instrument without a sound says so', () => assert.deepEqual(origin(null), ['There is no sound for it yet.']));
