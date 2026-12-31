// node --test src/sound/ahead.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { ahead, flowing, sorted } from './ahead.js';
import { PEAK, struck } from './click.js';
import { SEAM } from './flow.js';
import { mixer } from './mixer.js';
import { padded } from './sinc.js';
import { BLOCK } from './tape.js';

const wait = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => { const t = wait(f, ms, ...a); if (ms > 5000) t.unref(); return t; }; // the mixer stays for a minute without work, but the test does not have to

/** Plays twenty seconds of a made instrument into an element that only counts. times: how many times slower the mixer seems to be. Returns how many pieces were there when the music could begin. */
async function begun(t, times) {
  const now = performance.now.bind(performance), reel = { end: 0, frame: 0, n: 0, add(out, n) { this.end += n; this.n++; }, finish() {}, halt() {} }; t.mock.method(performance, 'now', () => now() * times);
  const player = { ctx: { sampleRate: 8000 }, way: null, about: async () => ({ recipe: 'reed', gain: 1, with: {} }), reel: async () => reel }, list = Array.from({ length: 20 }, (_, i) => ({ id: 'oboe', note: 70, force: .6, at: i, dur: .9, voice: 0 }));
  const tape = await ahead(player, list), { n } = reel; tape.stop(); t.mock.restoreAll(); return n;
}
test('a device that mixes slower than it plays begins later, so that the element does not run dry', async t => {
  assert.equal(await begun(t, .001), 3); const slow = await begun(t, 1e4); assert.ok(slow > 30, `${slow} pieces of 40`);
});

/** A sound card that writes down what it plays. A source that goes into a gain is a fade, see gate.js. */
const card = () => { const c = { sampleRate: 48000, currentTime: 5, played: [], createBuffer: () => ({ copyToChannel(d) { this.data ??= d; } }), createGain: () => ({ gain: { value: 1 }, connect: x => x, disconnect() {} }), createBufferSource: () => ({ connect(x) { this.to = x; }, disconnect() {}, start(when, from = 0) { if (this.to.connect) c.played.push({ when, from, to: this.to, data: this.buffer.data }); }, stop() {} }) }; return c; };
test('the parts of a piece that somebody conducts play at their time, and a late one softly from its middle', async () => {
  const c = card(), data = Float32Array.from({ length: 48000 }, (_, i) => .5 * Math.sin(i * .0576)), about = { files: { 69: 'a4', list: [{ note: 69, cents: 0, buffer: { getChannelData: () => data }, loop: [.2, .7] }] }, gain: 1 }, late = [], made = [], player = { ctx: c, way: {}, wake: () => c, about: async () => about }, n = 20 * BLOCK, long = n / 48000, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`), until = async ok => { for (let i = 0; i < 300 && !ok(); i++) await new Promise(r => wait(r, 10)); assert.ok(ok()); };
  const f = await flowing(player, [{ id: 'x', note: 69, force: .8, at: 0, dur: 1, group: 0, times: 2 }, { id: 'x', note: 76, force: .8, at: 1, dur: 1, group: 1 }], 2, { made: p => made.push(p), late: s => late.push(s) }), order = (more, when) => f.next({ next: n, start: [], stop: [], loud: [1, 1], ...more }, when); assert.equal(made.at(-1), 1);
  order({ start: [[0, 0]] }, 5.5); order({ stop: [[0, 6000]] }, 5.5 + long); await until(() => c.played.length === 2); const [a, b] = c.played; near(a.when, 5.5 - SEAM / 48000); near(b.when - a.when, long); assert.ok(a.from === 0 && b.from === 0 && a.to === b.to && a.data.length === n + SEAM); assert.ok(a.data.some(v => Math.abs(v) > .05)); assert.equal(f.quiet, false);
  c.currentTime = 5.55 + 2 * long; order({}, 5.5 + 2 * long); await until(() => c.played[2]); const p = c.played[2]; assert.notEqual(p.to, a.to, 'through a gate of its own'); near(p.when - p.from, a.when + 2 * long); near(late[0], .05 + SEAM / 48000); for (let k = 0; k < 4; k++) order({ next: 100 * BLOCK }, 6 + k); await until(() => f.quiet);
  const { length } = c.played; await flowing(player, [{ id: 'x', note: 69, force: .8, at: 0, dur: 1, group: 0 }], 1); order({}, 9); await new Promise(r => wait(r, 60)); assert.equal(c.played.length, length, 'a new piece ends the old one');
});
test('a click of the MetroGnome is on the tape at its sample and has its own height, whatever silence its recording begins with and however soft the piece is', () => {
  const rate = 48000, rec = quiet => Float32Array.from({ length: 9600 }, (_, i) => (i < quiet ? 0 : .3 * Math.exp((quiet - i) / 900) * Math.sin((i - quiet) * .3))), files = [[76, 96], [77, 370]].map(([note, quiet]) => ({ note, cents: 0, buffer: { getChannelData: () => rec(quiet) } })), roles = [['first', 1], ['beat', .8], ['between', .3], ['first', 1]], at = [.5, 1, 1.25, 1.5], heights = [];
  const about = new Map([['woodblock', { gain: .2, rings: true, unpitched: true, files: { 76: 'a', 77: 'b', list: files } }], ['oboe', { recipe: 'reed', gain: 1, with: {} }]]), oboe = { id: 'oboe', note: 70, force: .9, at: 3, dur: 1, voice: 0 };
  for (const loud of [1, .1]) for (const more of [[], [oboe]]) { let m; const { notes, used, others } = sorted([...roles.map(([r], i) => { const { e, ...o } = struck(r); return { ...e, ...o, at: at[i] }; }), ...more], about, rate), mix = mixer(a => { m = a; }); mix({ turn: 1, rate, room: null, loud, notes, others, samples: [...used].map(([key, f]) => ({ key, data: padded(f.buffer.getChannelData(0)), loop: null })), keys: [...used.keys()] }); mix({ next: 2 * rate });
    const [x] = m.out; for (const [i, [role, level]] of roles.entries()) { const a = Math.round(at[i] * rate), part = [...x.slice(a - 200, a + 4000)].map(Math.abs), top = Math.max(...part), stroke = part.findIndex(v => v >= top / 4) - 200; assert.ok(Math.abs(stroke) <= 2, `${role} comes ${stroke} samples late`); assert.ok(Math.abs(top - PEAK * level) < .15 * PEAK * level, `${role}: ${top}`); /* a soft one is darker, and its filter lifts some tones a little */ assert.ok(Math.abs(top - (heights[i] ??= top)) < .001); } }
});

test('a note beside its key, of an instrument with a scale of its own, has its own pitch on the tape', () => {
  const file = { note: 60, cents: 20, buffer: { getChannelData: () => new Float32Array(9) }, loop: [1, 2] }, about = new Map([['harp', { files: { list: [file], 60: 'a.mp3' } }], ['lute', { recipe: 'plucked', with: {} }]]), of = (id, bend) => sorted([{ id, note: 62, bend, force: .7, at: 0, dur: 1, voice: 0 }], about, 48000).notes[0], cents = (a, b) => 1200 * Math.log2(a / b);
  assert.ok(Math.abs(cents(of('harp', -.35).sounds[0].step, 1) - 145) < 1e-6); assert.ok(Math.abs(cents(of('harp').sounds[0].step, 1) - 180) < 1e-6); assert.ok(Math.abs(cents(of('lute', -.35).more.hz, of('lute').more.hz) + 35) < 1e-6);
});
