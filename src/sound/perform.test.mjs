// node --test src/sound/perform.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { perform } from './perform.js';
const near = (a, b, d = .002) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);

/** A sound card whose clock runs only when the test says so. */
function studio(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); const ctx = { currentTime: 10, outputLatency: 0 }; t.mock.method(performance, 'now', () => ctx.currentTime * 1000); /* the clock of the page runs with it */ const played = [], sound = { wake: () => ctx, ready: async () => {}, play: (id, note, o) => { const v = { id, note, when: ctx.currentTime + o.at, ahead: o.at, ...o, stopped: 0, stop() { v.stopped++; } }; played.push(v); return v; } };
  return { ctx, sound, played, async run(sec, step = 40) { const rest = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); }; await rest(); for (let k = 0; k < sec * 1000 / step; k++) { ctx.currentTime += step / 1000; t.mock.timers.tick(step); await rest(); } } };
}
const tune = [0, 1, 2, 3, 4].map(i => ({ voice: i % 2, id: 'violin', note: 60 + i, start: i, dur: .9, force: .5 }));
test('the clock plays each note once, at its exact time, and never schedules more than a second ahead', async t => {
  const { sound, played, run } = studio(t), on = [], off = []; let ended = 0; const p = perform(tune, sound, { on: e => on.push([e.note, p.time()]), off: e => off.push(e.note), end: () => ended++ }); assert.equal(p.time(), 0); assert.equal(p.waiting, true); await run(6);
  assert.deepEqual(played.map(v => v.note), [60, 61, 62, 63, 64]); for (const [i, v] of played.entries()) near(v.when - played[0].when, i, 1e-6); assert.ok(played.every(v => v.ahead < 1)); assert.deepEqual(on.map(x => x[0]), [60, 61, 62, 63, 64]); for (const [i, [, at]] of on.entries()) near(at, i, .06); assert.deepEqual(off, [60, 61, 62, 63, 64]); assert.equal(ended, 1); assert.equal(p.going, false);
});
test('stop ends all that sounds, and nothing comes after it', async t => { const { sound, played, run } = studio(t), off = []; let quiet = 0; sound.silence = () => quiet++; const p = perform(tune, sound, { off: e => off.push(e.note), end: () => assert.fail('not at its end') }); await run(1.7); assert.equal(quiet, 0); p.stop(); assert.equal(quiet, 1); const n = played.length; assert.ok(n >= 2 && n <= 3); assert.ok(played.every(v => v.stopped === 1)); assert.deepEqual(off, [60, 61]); await run(3); assert.equal(played.length, n); });
test('it starts in the middle of a note, can be faster, and can leave out a player', async t => {
  const { sound, played, run } = studio(t); perform(tune, sound, { from: 1.5, speed: 2 }); await run(3); assert.deepEqual(played.map(v => v.note), [61, 62, 63, 64]); near(played[0].dur, .2, .03); near(played[2].when - played[1].when, .5, 1e-6);
  played.length = 0; perform(tune, sound, { hears: e => e.voice === 0 }); await run(6); assert.deepEqual(played.map(v => v.note), [60, 62, 64]);
});
test('a slow page skips what is over and does not play it late in a heap', async t => { const { ctx, sound, played, run } = studio(t); perform(tune, sound, {}); await run(.4); ctx.currentTime += 3; await run(1); assert.ok(!played.some(v => v.note === 61 || v.note === 62)); assert.ok(played.some(v => v.note === 64)); });
test('a recording that does not come does not hold up the music for ever', async t => { const { sound, played, run } = studio(t); sound.ready = () => new Promise(() => {}); perform(tune, sound, { patience: 2000 }); await run(1.5); assert.equal(played.length, 0); await run(1.5); assert.ok(played.length > 0); });
/** A player that can mix: it takes the even notes and leaves the others. */
const mixing = sound => { const seen = { list: null, from: null, stopped: 0 }; sound.ahead = async list => { seen.list = list; return { rest: list.filter(n => n.note % 2), start(t) { seen.from = t; }, stop() { seen.stopped++; } }; }; return seen; };
test('what the player can mix is on the tape, and only the rest is played note by note', async t => {
  const { ctx, sound, played, run } = studio(t), seen = mixing(sound), on = []; perform(tune, sound, { from: 1.5, speed: 2, hears: e => e.note !== 64, on: e => on.push(e.note) }); const begun = ctx.currentTime; await run(3);
  assert.deepEqual(seen.list.map(n => [n.note, n.at]), [[61, 0], [62, .25], [63, .75]]); near(seen.list[0].dur, .2); near(seen.list[1].dur, .45); near(seen.from, begun + .08); assert.deepEqual(played.map(v => v.note), [61, 63]); assert.deepEqual(on, [61, 62, 63, 64]);
});
test('a stop ends the tape, also while it is mixed, and without a mixer all notes are still there', async t => {
  const { sound, played, run } = studio(t), seen = mixing(sound); const p = perform(tune, sound, {}); await run(1); p.stop(); assert.equal(seen.stopped, 1); const was = seen.from, q = perform(tune, sound, {}); q.stop(); await run(.5); assert.equal(seen.from, was);
  t.mock.method(console, 'warn', () => {}); played.length = 0; sound.ahead = async () => { throw new Error('The mixer is too slow.'); }; perform(tune, sound, {}); await run(6); assert.deepEqual(played.map(v => v.note), [60, 61, 62, 63, 64]);
});
test('with look() in each picture a note is lit in the picture that comes to the screen when one hears it', async t => {
  const { ctx, sound, played, run } = studio(t), seen = []; ctx.outputLatency = .2; const late = e => seen.push(ctx.currentTime + 1 / 60 - .206 - 10 - .08 - e.start), p = perform(tune, sound, { on: late, off: e => seen.push(ctx.currentTime + 1 / 60 - .206 - 10 - .08 - e.start - e.dur) }); await run(.04); ctx.currentTime = 10;
  for (let i = 0; i < 400; i++) { ctx.currentTime += 1 / 60; t.mock.timers.tick(1000 / 60); p.look(); } assert.equal(played.length, 5); assert.equal(seen.length, 10); for (const s of seen) assert.ok(s > -1e-6 && s < 1 / 60 + 1e-6, `${s * 1000} ms`);
});
test('an upbeat for the one who conducts: the first note waits for it, and only time(true) counts it', async t => {
  const { ctx, sound, played, run } = studio(t), begun = ctx.currentTime, p = perform(tune, sound, { from: 1, speed: 2, lead: .5 }); assert.equal(p.time(true), 0); await run(.32); assert.equal(p.time(), 1); const early = p.time(true); assert.ok(early > 0 && early < .6, `${early}`); await run(2); near(played[0].when, begun + .58, .002); assert.equal(p.time(), p.time(true));
});
test('the strokes of the MetroGnome are there with the notes, to the sample, whatever silence their recordings begin with', async t => {
  const { ctx, sound, run } = studio(t), seen = mixing(sound), rate = (ctx.sampleRate = 48000), rec = quiet => ({ numberOfChannels: 1, getChannelData: () => Float32Array.from({ length: 9600 }, (_, i) => (i < quiet ? 0 : Math.exp((quiet - i) / 900))) }), sources = [];
  sound.ctx = ctx; ctx.createBuffer = () => { const b = { copyToChannel(d) { b.data = d; } }; return b; }; ctx.createBufferSource = () => { const s = { connect() {}, start(at) { s.at = at; }, stop(at) { s.off = at; } }; sources.push(s); return s; }; sound.ready = async id => (id === 'woodblock' ? { files: { list: [{ note: 76, buffer: rec(96) }, { note: 77, buffer: rec(370) }] } } : null);
  const strokes = [0, .5, 1, 1.25].map((start, i) => ({ role: ['first', 'beat', 'beat', 'between'][i], start })), p = perform(tune, sound, { strokes, lead: .5 }); await run(1.2);
  assert.equal(sources.length, 4); for (const [i, s] of sources.entries()) { const top = Math.max(...s.buffer.data), stroke = s.buffer.data.findIndex(v => v >= top / 4); near(s.at + stroke / rate, seen.from + strokes[i].start, 1.01 / rate); }
  p.stop(); assert.ok(sources.every(s => s.off > ctx.currentTime && s.off < ctx.currentTime + .2));
});
test('most: loud notes become softer together, so that the limiter has nothing to do, and soft ones stay', async t => {
  const loud = { files: { list: [{ note: 60, cents: 0, buffer: { numberOfChannels: 1, getChannelData: () => new Float32Array(100).fill(.8) } }] } }, forces = async most => { const { sound, run } = studio(t), seen = mixing(sound); sound.ready = async () => loud; perform(tune.map((e, i) => ({ ...e, force: i ? .8 : .4 })), sound, { most }); await run(.2); t.mock.timers.reset(); return seen.list.map(n => n.force); };
  const free = await forces(), kept = await forces(.2), high = await forces(4); assert.deepEqual(free, [.4, .8, .8, .8, .8]); assert.deepEqual(high, free); for (const f of kept) assert.ok(.8 * f ** 1.4 <= .2 + 1e-9); near(kept[1] / kept[0], 2, 1e-9);
});
