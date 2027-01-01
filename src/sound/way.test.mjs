// node --test src/sound/way.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { byFile, lateness } from './way.js';
const firefox = (system, v) => `Mozilla/5.0 (${system}; rv:${v}.0) Gecko/${v}.0 Firefox/${v}.0`;
test('only Firefox on Android with the fault takes the way of the <audio> element, and the address can choose', () => {
  const phone = firefox('Android 17; Mobile', 162), pc = firefox('Windows NT 10.0; Win64; x64', 162); assert.ok(byFile(phone)); assert.ok(byFile(firefox('Android 14; Tablet', 151))); assert.ok(!byFile(firefox('Android 17; Mobile', 150))); assert.ok(!byFile(pc));
  assert.ok(!byFile('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/160.0.0.0 Mobile Safari/537.36')); assert.ok(!byFile(phone, '?sound=live')); assert.ok(byFile(pc, '?p=x&sound=file')); assert.ok(byFile(phone, '?sound=loud'));
});
test('the clock of an element is put right only in the browser that has it wrong, and in no other one that takes that way for a test', () => {
  const chrome = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/160.0.0.0 Mobile Safari/537.36', iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
  for (const agent of [firefox('Android 17; Mobile', 162), firefox('Android 14; Tablet', 151)]) assert.ok(lateness(agent) > .049 && lateness(agent) < .091, 'between what was measured as the least and as the most'); for (const agent of [firefox('Windows NT 10.0; Win64; x64', 162), firefox('X11; Linux x86_64', 162), firefox('Android 17; Mobile', 150), chrome, iphone, iphone.replace('Version/26.0', 'FxiOS/162.0')]) assert.equal(lateness(agent), 0, agent);
});
test('the page hands the number to the player of the elements: without that line nothing is put right, and nobody sees a fault', () => assert.match(readFileSync(new URL('../app.js', import.meta.url), 'utf8'), /FilePlayer\(lists, lateness\(navigator\.userAgent\)\)/));
