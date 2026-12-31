// node --test src/sound/way.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { byFile } from './way.js';
const firefox = (system, v) => `Mozilla/5.0 (${system}; rv:${v}.0) Gecko/${v}.0 Firefox/${v}.0`;
test('only Firefox on Android with the fault takes the way of the <audio> element, and the address can choose', () => {
  const phone = firefox('Android 17; Mobile', 162), pc = firefox('Windows NT 10.0; Win64; x64', 162); assert.ok(byFile(phone)); assert.ok(byFile(firefox('Android 14; Tablet', 151))); assert.ok(!byFile(firefox('Android 17; Mobile', 150))); assert.ok(!byFile(pc));
  assert.ok(!byFile('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/160.0.0.0 Mobile Safari/537.36')); assert.ok(!byFile(phone, '?sound=live')); assert.ok(byFile(pc, '?p=x&sound=file')); assert.ok(byFile(phone, '?sound=loud'));
});
