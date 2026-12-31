// node --test src/sound/ahead.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { ahead } from './ahead.js';

/** Plays twenty seconds of a made instrument into an element that only counts. times: how many times slower the mixer seems to be. Returns how many pieces were there when the music could begin. */
async function begun(t, times) {
  const now = performance.now.bind(performance), reel = { end: 0, frame: 0, n: 0, add(out, n) { this.end += n; this.n++; }, finish() {}, halt() {} }; t.mock.method(performance, 'now', () => now() * times);
  const player = { ctx: { sampleRate: 8000 }, way: null, about: async () => ({ recipe: 'reed', gain: 1, with: {} }), reel: async () => reel }, list = Array.from({ length: 20 }, (_, i) => ({ id: 'oboe', note: 70, force: .6, at: i, dur: .9, voice: 0 }));
  const tape = await ahead(player, list), { n } = reel; tape.stop(); t.mock.restoreAll(); return n;
}
test('a device that mixes slower than it plays begins later, so that the element does not run dry', async t => {
  assert.equal(await begun(t, .001), 3); const slow = await begun(t, 1e4); assert.ok(slow > 30, `${slow} pieces of 40`);
});
test('both ways give the same samples to the loudspeaker: tuned players, notes that live and strings that answer', async () => {
  const node = () => ({ gain: {}, connect: x => x, disconnect() {}, start() {}, stop() {} }); let got; const ctx = { sampleRate: 8000, currentTime: 0, createGain: node, createBufferSource: node, createBuffer: (sides, n) => { const l = []; if (sides === 2) got.push(l); return { copyToChannel: (d, i) => { l[i] = d; } }; } };
  const reel = { end: 0, frame: 0, add(out, n) { got.push(out); this.end += n; }, finish() {}, start() {}, halt() {} }, live = { ctx, way: null, about: async id => ({ recipe: { oboe: 'reed', minimoog: 'only live' }[id] ?? 'plucked', with: {} }) }, file = { ...live, reel: async () => reel };
  const play = async (player, id, beside = []) => { got = []; const own = got, tape = await ahead(player, [...beside, ['oboe', 60, 0], ['oboe', 64, 1], [id, 67, 2], ['oboe', 62, 0, 2.2], ['oboe', 65, 1, 2.2]].map(([id, note, voice, at = 0]) => ({ id, note, force: .6, at, dur: 2, voice }))); tape.start(.1); while (own.length < 9) await new Promise(r => setTimeout(r, 20)); tape.stop(); return own.slice(0, 9); };
  const same = (a, b) => a.every((p, i) => p.every((x, j) => x.every((v, k) => v === b[i][j][k]))) /* deepEqual needs minutes to say what differs */, plain = 'a plucked thing without free strings', a = await play(live, 'ukulele'); assert.ok(same(await play(file, 'ukulele'), a)); assert.ok(a[2][0].some(v => Math.abs(v) > .01)); assert.ok(!same(await play(live, plain), a));
  const synth = [['minimoog', 48, 9]]; assert.ok(same(await play(live, 'ukulele', synth), await play(live, plain, synth)), 'the strings could not hear the synthesizer in both ways, so they are silent');
});
test('a visitor who presses twice hears only the second piece, and the page has its turn while the notes are sorted', async t => {
  const now = performance.now.bind(performance); t.mock.method(performance, 'now', () => now() * 1000) /* a slow phone */; let turns = 0, over = false; const page = () => { turns++; if (!over) setTimeout(page); }; setTimeout(page);
  const node = () => ({ gain: {}, connect: x => x, disconnect() {}, start() { began++; }, stop() {} }), player = { ctx: { sampleRate: 8000, currentTime: 0, createGain: node, createBufferSource: node, createBuffer: () => ({ copyToChannel() {} }) }, way: null, about: async () => ({ recipe: 'reed', with: {} }) }, list = Array.from({ length: 60 }, (_, i) => ({ id: 'oboe', note: 60 + i % 9, force: .6, at: i / 9, dur: .1, voice: 0 })); let began = 0;
  const [a, b] = await Promise.all([ahead(player, list), ahead(player, list)]), seen = turns; over = true; assert.ok(seen > 60, `${seen} turns`); began = 0; a.start(.1); assert.equal(began, 0); b.start(.1); assert.ok(began >= 3); b.stop();
});
