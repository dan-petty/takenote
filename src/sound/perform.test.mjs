// node --test src/sound/perform.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { perform } from './perform.js';
const near = (a, b, d = .002) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);

/** A sound card whose clock runs only when the test says so. */
function studio(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); const ctx = { currentTime: 10, outputLatency: 0 }, played = [], sound = { delay: 0, wake: () => ctx, ready: async () => {}, play: (id, note, o) => { const v = { id, note, when: ctx.currentTime + o.at, ahead: o.at, ...o, stopped: 0, stop() { v.stopped++; } }; played.push(v); return v; } }; t.mock.method(performance, 'now', () => ctx.currentTime * 1000);
  return { ctx, sound, played, async run(sec, step = 40) { const rest = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); } /* all that the page does without a pause */; await rest(); for (let k = 0; k < sec * 1000 / step; k++) { ctx.currentTime += step / 1000; t.mock.timers.tick(step); await rest(); } } };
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
test('while recordings still arrive, the music waits for all of them', async t => {
  const { sound, played, run } = studio(t), three = ['a', 'b', 'c'].map((id, i) => ({ ...tune[0], id, start: i })), got = {}; sound.ready = id => new Promise(r => { got[id] = r; }); perform(three, sound, { patience: 2000 }); for (const id of ['a', 'b']) { await run(1.5); got[id](); await run(.1); assert.equal(played.length, 0); } await run(1.5); assert.equal(played.length, 0); got.c(); await run(.5); assert.ok(played.length > 0);
});
test('a recording that does not come does not hold up the music for ever', async t => { const { sound, played, run } = studio(t); sound.ready = () => new Promise(() => {}); perform(tune, sound, { patience: 2000 }); await run(1.5); assert.equal(played.length, 0); await run(1.5); assert.ok(played.length > 0); });
/** A player that can mix: it takes the even notes and leaves the others. */
const mixing = sound => { const seen = { list: null, from: null, stopped: 0 }; sound.ahead = async (list, more) => { Object.assign(seen, { list, more, at: sound.wake().currentTime }); return { gain: .3, rest: list.filter(n => n.note % 2 && !n.past).map(n => ({ ...n, place: { ...n.place, pan: .1 } })), start(t) { seen.from = t; }, stop() { seen.stopped++; } }; }; return seen; };
test('what the player can mix is on the tape, and only the rest is played note by note', async t => {
  const { sound, played, run } = studio(t), seen = mixing(sound), on = []; perform(tune, sound, { from: 1.5, speed: 2, hears: e => e.note !== 64, on: e => on.push(e.note) }); await run(3);
  const [past, list] = [true, undefined].map(k => seen.list.filter(n => n.past === k)); assert.deepEqual(list.map(n => [n.note, n.at, n.opens]), [[61, -.25, 0], [62, .25, undefined], [63, .75, undefined]], 'the note in the middle goes along whole, and it says from when on one hears it'); for (const n of list) near(n.dur, .45); assert.deepEqual(past.map(n => [n.note, n.at]), [[60, -.75]]); near(past[0].dur, .45); /* what has sounded already goes along for the loudness */ near(seen.from, seen.at + .08); assert.deepEqual(played.map(v => v.note), [61, 63]); assert.deepEqual(on, [61, 62, 63, 64]);
});
test('the marks of a note come with the times of the tape, also those of a note that one hears from its middle', async t => {
  const marks = [{ mark: 'slide', at: 0, long: 2 }, { mark: 'fall', at: 0, long: 2 }], { sound, run } = studio(t), seen = mixing(sound); perform([60, 62].map((note, i) => ({ id: 'x', note, start: 1 + 3 * i, dur: 2, force: .5, marks })), sound, { from: 2, speed: 2 }); await run(.1);
  const [a, b] = seen.list.filter(n => !n.past).map(n => n.marks); for (const l of [a, b]) { assert.deepEqual(l.map(m => m.mark), ['slide', 'fall']); for (const m of l) { near(m.at, 0); near(m.long, 1); } } const [n] = seen.list.filter(n => !n.past); near(n.at, -.5); near(n.opens, 0);
});
test('who plays freely can be a little early at the beginning of a place: this is one note, and not the rest of one', async t => {
  const score = Array.from({ length: 24 }, (_, i) => ({ id: 'tenor', voice: 0, note: 50 + i % 7, start: i * .5, dur: .5, force: .5 })), bars = Array.from({ length: 6 }, (_, i) => ({ n: i + 1, at: 2 * i })); let early = 0;
  for (const from of bars.map(b => b.at)) await t.test(`from ${from}`, async t => { const { sound, run } = studio(t), seen = mixing(sound); perform(score, sound, { from, bars, free: true, lead: .5 }); await run(.1); const on = seen.list.filter(n => !n.past), first = on[0]; early += first.at < .5 - 1e-6; assert.equal(seen.list.length, 24); assert.equal(on.length, 24 - 2 * from); near(first.at, .5, .016); for (const n of on) assert.ok(n.opens === undefined && n.dur > .3); }); assert.ok(early, 'some of them are early');
});
test('a stop while a slow phone still prepares the piece leaves the mixer to the next one', async t => {
  const { sound, run } = studio(t); let now = 0, asked = 0, late = 0, p = null; t.mock.method(performance, 'now', () => (now += 9)); sound.ahead = async () => { asked++; if (!p.going) late++; return { gain: 1, rest: [], start() {}, stop() {} }; };
  for (let k = 0; k < 40; k++) { p = perform(tune, sound, {}); await run(k * .04); p.stop(); await run(2); } assert.ok(asked > 3 && asked < 40, `${asked}`); assert.equal(late, 0);
});
test('a stop ends the tape, also while it is mixed, and without a mixer all notes are still there', async t => {
  const { sound, played, run } = studio(t), seen = mixing(sound); const p = perform(tune, sound, {}); await run(1); p.stop(); assert.equal(seen.stopped, 1); const was = seen.from, q = perform(tune, sound, {}); q.stop(); await run(.5); assert.equal(seen.from, was);
  t.mock.method(console, 'warn', () => {}); played.length = 0; sound.ahead = async () => { throw new Error('The mixer is too slow.'); }; perform(tune, sound, {}); await run(6); assert.deepEqual(played.map(v => v.note), [60, 61, 62, 63, 64]);
});
test('the player learns who is silent and in which room they play, and a live note fits to the tape', async t => {
  const { sound, played, run } = studio(t), seen = mixing(sound); let ended = 0; perform(tune, sound, { hears: e => e.voice === 1, place: { room: 'church', of: () => ({ pan: .3 }) }, echo: sound.wake, end: () => ended++ }); await run(6); assert.equal(seen.more.echo, sound.wake, 'the ear that listens to the visitor gets the tape'); assert.deepEqual(seen.list.map(n => n.note), [61, 63]); assert.deepEqual(seen.more.silent.map(n => n.note), [60, 62, 64]); assert.equal(seen.more.room, 'church'); assert.equal(seen.list[0].place.pan, .3);
  assert.deepEqual(played.map(v => [v.note, v.gain, v.pan]), [[61, .3, .1], [63, .3, .1]], 'its gain and its seat in the balance'); for (const v of played) near(v.when, seen.from + v.note - 60, 1e-9); assert.equal(ended, 1); assert.equal(seen.stopped, 0, 'the room rings on after the last note');
});
test('free players leave the beat a little, and the drawing still follows the score', async t => {
  const { sound, run } = studio(t), seen = mixing(sound), bars = [0, 1, 2, 3, 4].map(i => ({ n: i + 1, at: i })), times = []; const p = perform(tune, sound, { bars, free: true, on: e => times.push(p.time() - e.start) }); await run(7); assert.ok(seen.list.some(n => Math.abs(n.at - n.n.e.start) > .001)); assert.equal(times.length, 5); for (const s of times) assert.ok(s >= -.02 && s < .06, `${s}`);
});
test('in headphones that are later than the browser says, all that he sees and heard() go by his ear, and the sound itself does not move', async t => {
  const got = []; for (const late of [0, .28]) await t.test(`${late}`, async t => { const { ctx, sound, played, run } = studio(t), on = [], p = perform(tune, sound, { late, on: () => on.push(ctx.currentTime) }); await run(2.4); got.push({ on, heard: p.heard(ctx.currentTime * 1000), played: played.slice(0, 3).map(v => v.when) }); });
  const [a, b] = got; assert.deepEqual(a.played, b.played); near(a.heard - b.heard, .28, 1e-6); for (const i of [0, 1]) near(b.on[i] - a.on[i], .28, 1e-6);
});
test('what one sees never goes back a little: when the sound comes later now, it waits for the ear, and only after a long stop it follows back', async t => {
  const { ctx, sound, run } = studio(t), p = perform(tune, sound), all = []; await run(1.5); for (const late of [.05, .2, 0, .09]) { ctx.outputLatency = late; for (let i = 0; i < 12; i++) { await run(.04); all.push(p.line()); } } assert.ok(all.every((v, i) => !i || v >= all[i - 1]), `${all.map(v => v.toFixed(2))}`); near(p.line(), p.heard(ctx.currentTime * 1000), 1e-6);
  ctx.outputLatency = 2; await run(.04); near(p.line(), p.heard(ctx.currentTime * 1000), 1e-6);
});
test('with some players and places it says whose music one hears or waits for, and where this begins', async t => {
  const { sound, run } = studio(t), block = { soft: .5, lead: 0 }, blocks = [{ ...block, from: 0, edge: 0, to: 1, at: 0, counts: 0, who: new Set([0]) }, { ...block, from: 2.5, edge: 3, to: 5, at: 3, counts: 2, who: new Set([1]) }], p = perform(tune, sound, { blocks }), all = [];
  for (let i = 0; i < 20; i++) { await run(.2); all.push([p.line(), [...p.who][0], p.edge, p.rests, p.blocks.length]); } const at = t => all.find(([l]) => l >= t).slice(1); assert.deepEqual(at(.5), [0, 0, false, 2]); assert.deepEqual(at(1.4), [0, 0, true, 2], 'his staff is still down'); assert.deepEqual(at(2.2), [1, 3, true, 1]); assert.deepEqual(at(3.1), [1, 3, false, 1], 'the count is over, and the first note comes half a beat later');
});
test('an upbeat for the one who conducts: the first note waits for it, nothing is lit in it, and only time(true) and heard() count it', async t => {
  const { ctx, sound, played, run } = studio(t), seen = mixing(sound), on = [], p = perform(tune, sound, { from: 1, speed: 2, lead: .5, on: e => on.push([e.note, ctx.currentTime]) }); assert.equal(p.time(true), 0); await run(.32); assert.equal(p.time(), 1); const early = p.time(true); assert.ok(early > 0 && early < .6, `${early}`); near(p.heard(ctx.currentTime * 1000 - 100), early - .2, 1e-6); assert.equal(on.length, 0);
  await run(2); near(seen.from, seen.at + .08); assert.deepEqual(seen.list.filter(n => !n.past).map(n => +n.at.toFixed(6)), [.5, 1, 1.5, 2]); assert.deepEqual(seen.list.filter(n => n.past).map(n => n.at), [0]); near(played[0].when, seen.at + .58); near(on[0][1], seen.at + .6, .021); assert.equal(p.time(), p.time(true));
});
test('the strokes of the MetroGnome go onto the tape with the notes, each with its own height, and nobody sees them as notes', async t => {
  const { sound, played, run } = studio(t), seen = mixing(sound), on = [], strokes = [-.2, .5, 2].map((start, i) => ({ role: ['first', 'beat', 'between'][i], start })); perform(tune, sound, { from: .5, strokes, lead: .5, hears: e => e.voice === 1, on: e => on.push(e.note) }); await run(6.5);
  const clicks = seen.list.filter(n => n.peak); assert.deepEqual(clicks.map(n => n.at), [.5, 2]); assert.ok(clicks[0].peak > clicks[1].peak); assert.deepEqual(on, [60, 61, 62, 63, 64]); assert.ok(seen.list.every(n => n.peak || n.note % 2)); assert.ok(seen.more.silent.every(n => !n.peak)); assert.ok(played.length > 0);
});
test('he counts before the music: each click is on the tape at its exact place, also from the middle, at another speed and with free players, and the clock of the count is as even as the clicks', async t => {
  const { ctx, sound, played, run } = studio(t), seen = mixing(sound), on = [], strokes = [.5, 1, 1.5, 2, 2.5].map((start, i) => ({ role: 'beat', start, gain: i ? 1 : 1.25 })), bars = [0, 2, 4].map((at, n) => ({ at, n: n + 1 })), p = perform(tune, sound, { from: 3, speed: 2, lead: 1.35, strokes, bars, free: true, on: e => on.push(e.note) });
  await run(.52); near(p.time(true), 3 - 2.7 + 2 * (ctx.currentTime - seen.from), .05); assert.equal(p.time(), 3); assert.deepEqual(on, []); await run(3); const clicks = seen.list.filter(n => n.peak), notes = seen.list.filter(n => !n.peak && !n.past); clicks.forEach((n, i) => near(n.at, 1.35 - (2.5 - i * .5) / 2, 1e-9)); near(notes[0].at, 1.35, .008 /* the freedom of a player */); near(notes[0].at - clicks.at(-1).at, .25, .008); near(clicks[0].peak / clicks[1].peak, 1.25, 1e-9);
  const live = played.filter(v => v.id === 'woodblock').map(v => v.when - seen.from); live.forEach((w, i) => near(w, clicks[i].at, 1e-6)); assert.equal(live.length, 5, 'what the mixer does not take comes one by one, at the same time');
});
test('until: a line that ends in a rest goes on to its last beat', async t => { const { sound, run } = studio(t); let ended = 0; perform(tune, sound, { until: 7, end: () => ended++ }); await run(6.5); assert.equal(ended, 0); await run(1); assert.equal(ended, 1); });

test('a note beside its key keeps its cents, on the tape and one by one', async t => {
  const { sound, played, run } = studio(t), slendro = [{ id: 'a', note: 60, bend: .4, start: 0, dur: .5, force: .7, voice: 0 }]; perform(slendro, sound, {}); await run(1); assert.deepEqual(played.map(v => [v.note, v.bend]), [[60, .4]]);
  let tape = null; sound.ahead = async list => { tape = list; return { rest: [], gain: 1, lost: null, start() {}, stop() {} }; }; perform(slendro, sound, {}); await run(1); assert.deepEqual(tape.map(n => [n.note, n.bend]), [[60, .4]]);
});
