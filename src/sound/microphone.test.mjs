// node --test src/sound/microphone.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { ask, listen, words } from './microphone.js';

/** A browser with a microphone whose clock runs only when the test says so. Whoever asks which microphone it is makes an error. */
function browser(t, { slow = null } = {}) {
  const on = new Map(), target = { addEventListener: (k, f) => on.set(k, f), removeEventListener: (k, f) => on.get(k) === f && on.delete(k) }, secret = () => { throw new Error('the page asks which microphone it is'); }, track = { live: true, stop() { this.live = false; }, getSettings: secret, get label() { return secret(); }, get id() { return secret(); } }, stream = { getTracks: () => [track], getAudioTracks: () => [track] }, port = {}, ctx = { closed: 0 };
  const put = (k, v) => { const was = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); t.after(() => (was ? Object.defineProperty(globalThis, k, was) : delete globalThis[k])); };
  put('document', { hidden: false, ...target }); put('addEventListener', target.addEventListener); put('removeEventListener', target.removeEventListener); put('AudioWorkletNode', class { port = port; });
  put('AudioContext', class { sampleRate = 48000; audioWorklet = { addModule: () => slow ?? Promise.resolve() }; createMediaStreamSource() { return { connect() {}, disconnect() {} }; } async resume() {} close() { ctx.closed++; } });
  let now = 5000, from = 480000, slept = 0; t.mock.method(performance, 'now', () => now); t.mock.method(Date, 'now', () => 1e12 + now);
  return { stream, track, ctx, on, port, hide() { document.hidden = true; on.get('visibilitychange')?.(); }, /** One block of the microphone, 21 ms of sound. late: milliseconds that the thread of the sound needs more for it. busy: milliseconds until the page has time for it. lost: so many samples before it never came. sleep: so many milliseconds before it the thread of the sound slept, and its numbers do not show it. */ block(v = .1, { late = 0, busy = 0, lost = 0, sleep = 0 } = {}) { from += lost; slept += sleep; const data = { from, block: new Float32Array(1024).fill(v) }; from += 1024; now = 5000 + (from - 480000) / 48 + late + slept; data.full = Date.now(); now += busy; port.onmessage?.({ data }); } };
}
const SECOND = 47; // blocks

test('the samples come with their seconds, a lost block leaves no hole, and late messages do not move the clock', async t => {
  const b = browser(t), got = [], mic = await listen(b.stream, { on: (x, s) => got.push([x[0], s]) }); b.block(.1, { late: 9 }); b.block(.2, { late: 40 }); b.block(.3, { lost: 2048, late: 3 }); b.block(.4, { late: 25 });
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} is not ${b}`); assert.deepEqual(got.map(g => Math.round(g[0] * 10)), [1, 2, 0, 0, 3, 4]); got.forEach(([, s], i) => near(s, i * 1024 / 48000)); assert.equal(mic.holes, 2); near(mic.at(5000 + 100), .1 - .003);
});
test('the thread of the sound slept: half a second later the samples stand at their right time again, and a busy page is no such sleep', async t => {
  const b = browser(t), got = [], mic = await listen(b.stream, { on: (x, s) => got.push(s) }), run = (n, late = () => 3) => { for (let i = 0; i < n; i++) b.block(.1, { late: late(i) }); }, ms = () => 5000 + 1000 * (got.at(-1) + 1024 / 48000); run(60); const before = mic.at(9000);
  run(60, i => 3 + 21.3 * (29 - i % 30)); assert.equal(mic.holes, 0); assert.ok(Math.abs(mic.at(9000) - before) < .002, 'each 30 blocks came at once'); b.block(.1, { late: 3, sleep: 150 }); run(24); assert.ok(mic.holes > 0); assert.ok(Math.abs(mic.at(9000) - before) < .002); got.slice(1).forEach((s, i) => assert.ok(s > got[i])); assert.ok(Math.abs(performance.now() - 3 - ms()) < 2, `${performance.now() - 3 - ms()}`);
});
test('a page that is busy for seconds moves no second and makes no hole: the blocks were full in time', async t => {
  const b = browser(t), got = [], mic = await listen(b.stream, { on: (x, s) => got.push(s) }); for (let i = 0; i < 60; i++) b.block(); const before = mic.at(9000); for (let i = 0; i < 4 * SECOND; i++) b.block(.1, { busy: 60 + 40 * (i % 3) });
  assert.equal(mic.holes, 0); assert.ok(Math.abs(mic.at(9000) - before) < .003); got.forEach((s, i) => assert.ok(Math.abs(s - i * 1024 / 48000) < 1e-9));
});
test('it closes when nobody sees the page, when it is pulled out, when one leaves, and when the page wants it: then nothing of it is left', async t => {
  for (const [end, why] of [[b => b.hide(), ['hidden']], [b => b.track.onended(), ['lost']], [b => b.on.get('pagehide')(), ['hidden']], [(b, mic) => mic.close(), []]]) { const b = browser(t), told = [], got = [], mic = await listen(b.stream, { on: x => got.push(x), off: why => told.push(why) }); b.block(); assert.ok(b.track.live); end(b, mic); mic.close(); b.block(); assert.deepEqual(told, why); assert.equal(got.length, 1); assert.equal(b.track.live, false); assert.equal(b.ctx.closed, 1); assert.equal(b.on.size, 0); }
});
test('three minutes without a note close it, and each note counts from the start again', async t => {
  const b = browser(t), told = [], mic = await listen(b.stream, { on() {}, off: why => told.push(why) }); for (let i = 0; i < 170 * SECOND; i++) b.block(); mic.heard(); for (let i = 0; i < 170 * SECOND; i++) b.block(); assert.deepEqual(told, []); assert.ok(b.track.live); for (let i = 0; i < 12 * SECOND; i++) b.block(); assert.deepEqual(told, ['quiet']); assert.equal(b.track.live, false);
});
test('a page that is hidden while the microphone still opens gets none', async t => {
  let go; const b = browser(t, { slow: new Promise(r => { go = r; }) }), told = [], mic = listen(b.stream, { on() {}, off: why => told.push(why) }); b.hide(); go(); assert.equal(await mic, null); assert.deepEqual(told, ['hidden']); assert.equal(b.track.live, false);
  const c = browser(t, { slow: Promise.reject(new Error('no such file')) }); await assert.rejects(listen(c.stream, { on() {} }), /no such file/); assert.equal(c.track.live, false, 'after an error it does not stay open');
});
test('only zeros for a second are told once, and a soft room is no such thing', async t => {
  for (const [v, n] of [[0, 1], [1e-5, 0]]) { const b = browser(t); let silent = 0; await listen(b.stream, { on() {}, silent: () => silent++ }); for (let i = 0; i < 3 * SECOND; i++) b.block(v); assert.equal(silent, n); }
});
test('it asks for a sound that nobody has cleaned, and only a phone that refuses it gives its own', async t => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), asked = [], media = fail => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: fail && { getUserMedia: async ({ audio }) => { asked.push(audio); const name = fail(audio); if (name) throw Object.assign(new Error(name), { name }); return 'the stream'; } } } }); t.after(() => Object.defineProperty(globalThis, 'navigator', had));
  media(() => null); assert.equal(await ask(), 'the stream'); const { echoCancellation, noiseSuppression, autoGainControl } = asked[0]; assert.deepEqual([echoCancellation, noiseSuppression, autoGainControl], [false, false, false]); assert.ok(!('deviceId' in asked[0]));
  media(a => !a.echoCancellation && 'NotReadableError'); assert.equal(await ask(), 'the stream'); media(() => 'NotAllowedError'); asked.length = 0; await assert.rejects(ask(), { name: 'NotAllowedError' }); assert.equal(asked.length, 1, 'who said no is not asked again');
  media(undefined); await assert.rejects(ask(), e => /cannot listen.*play along without it/.test(words(e)));
});
