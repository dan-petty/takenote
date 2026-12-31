// node --test src/sound/ahead.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { ahead, flowing, sorted } from './ahead.js';
import { PEAK, struck } from './click.js';
import { SEAM } from './flow.js';
import { mixer } from './mixer.js';
import { recipes } from './recipes.js';
import { padded } from './sinc.js';
import { BLOCK } from './tape.js';

const wait = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => { const t = wait(f, ms, ...a); if (ms > 5000) t.unref(); return t; }; // the mixer stays for a minute without work, but the test does not have to

/** Plays twenty seconds of a made instrument into an element that only counts. times: how many times slower the mixer seems to be. Returns how many pieces were there when the music could begin. */
async function begun(t, times) {
  const now = performance.now.bind(performance), reel = { n: 0, add() { this.n++; }, finish() {}, halt() {}, close() {} }; t.mock.method(performance, 'now', () => now() * times);
  const player = { ctx: { sampleRate: 8000 }, way: null, about: async () => ({ recipe: 'reed', gain: 1, with: {} }), reel: async () => reel }, list = Array.from({ length: 20 }, (_, i) => ({ id: 'oboe', note: 70, force: .6, at: i, dur: .9, voice: 0 }));
  const tape = await ahead(player, list), { n } = reel; tape.stop(); t.mock.restoreAll(); return n;
}
test('a device that mixes slower than it plays begins later, so that the element does not run dry', async t => {
  assert.equal(await begun(t, .001), 3); const slow = await begun(t, 1e4); assert.ok(slow > 30, `${slow} pieces of 40`);
});
test('both ways give the same samples to the loudspeaker, also notes that live and strings that answer', async () => {
  const node = () => ({ gain: {}, connect: x => x, disconnect() {}, start() {}, stop() {} }); let got; const ctx = { sampleRate: 8000, currentTime: 0, createGain: node, createBufferSource: node, createBuffer: (sides, n) => { const l = []; if (sides === 2) got.push(l); return { copyToChannel: (d, i) => { l[i] = d; } }; } };
  const reel = { end: 0, add(out) { got.push(out); this.end += out[0].length; }, finish() {}, start() {}, close() {} }, live = { ctx, way: null, about: async id => ({ recipe: { oboe: 'reed', minimoog: 'only live' }[id] ?? 'plucked', with: {} }) }, file = { ...live, reel: async () => reel };
  const play = async (player, id, beside = []) => { got = []; const own = got, tape = await ahead(player, [...beside, ['oboe', 60, 0], ['oboe', 64, 1], [id, 67, 2], ['oboe', 62, 0, 2.2], ['oboe', 65, 1, 2.2]].map(([id, note, voice, at = 0]) => ({ id, note, force: .6, at, dur: 2, voice }))); tape.start(.1); while (own.length < 9) await new Promise(r => setTimeout(r, 20)); tape.stop(); return own.slice(0, 9); };
  const same = (a, b) => a.every((p, i) => p.every((x, j) => x.every((v, k) => v === b[i][j][k]))) /* deepEqual needs minutes to say what differs */, plain = 'a plucked thing without free strings', a = await play(live, 'ukulele'); assert.ok(same(await play(file, 'ukulele'), a)); assert.ok(a[2][0].some(v => Math.abs(v) > .01)); assert.ok(!same(await play(live, plain), a));
  const synth = [['minimoog', 48, 9]]; assert.ok(same(await play(live, 'ukulele', synth), await play(live, plain, synth)), 'the strings could not hear the synthesizer in both ways, so they are silent');
});
test('a synthesizer counts as loud as one hears it: a strong drum more than a weak one, also after its key, and one that nobody can measure as usual', async t => {
  t.mock.method(console, 'warn', () => {}); t.after(() => { delete recipes.beep; delete globalThis.OfflineAudioContext; }); let made = 0; globalThis.OfflineAudioContext = class { constructor(sides, n) { this.x = new Float32Array(n); } async startRendering() { made++; return { getChannelData: () => this.x }; } };
  recipes.beep = (c, out, { note, at, ring = 0, fault }) => { if (fault) throw new Error('a fault'); let from = Math.round(at * 48000); const { x } = c, play = to => { for (let i = from; i < Math.min(x.length, to * 48000); i++) x[i] = note / 1000 * Math.sin(2 * Math.PI * 997 * i / 48000); }; play(Infinity); return when => { x.fill(0, Math.min(x.length, Math.round((when + ring) * 48000))); return ring + .001; }; };
  const gain = async (list, more = {}) => (await ahead({ ctx: { sampleRate: 48000 }, about: async id => ({ recipe: id === 'nobody' ? 'no such recipe' : 'beep', with: more }) }, list.map(e => ({ at: 0, dur: 1.5, force: .8, voice: 0, ...e })))).gain, near = (a, b, db = .1) => assert.ok(Math.abs(20 * Math.log10(a / b)) < db, `${a} is not ${b}`);
  const strong = await gain([{ id: 'one', note: 100 }]); near(strong * .1, 10 ** (-16.5 / 20), .5) /* a sine of 997 Hz with the height 1 on both sides has 0 LUFS */; near(await gain([{ id: 'one', note: 50 }]), 2 * strong); near(await gain([{ id: 'one', note: 100, dur: 8 }]), strong, .5); near(await gain([{ id: 'one', note: 100, force: .4 }]), strong * 2 ** 1.4); const before = made; await gain([{ id: 'one', note: 100 }]); assert.equal(made, before, 'each note is measured once');
  const bell = Array.from({ length: 4 }, (_, i) => ({ note: 100, at: i, dur: .1 })), dry = await gain(bell.map(e => ({ ...e, id: 'dry' }))), rings = await gain(bell.map(e => ({ ...e, id: 'rings' })), { ring: .7 }); assert.ok(rings < .6 * dry, `${rings} and ${dry}`); const [fault, usual] = [await gain([{ id: 'broken', note: 60 }], { fault: true }), await gain([{ id: 'nobody', note: 60 }])]; assert.equal(fault, usual); assert.ok(usual > .5 && usual < 2);
});
test('a visitor who presses twice hears only the second piece, and the page has its turn while the notes are sorted', async t => {
  const now = performance.now.bind(performance); t.mock.method(performance, 'now', () => now() * 1000) /* a slow phone */; let turns = 0, over = false; const page = () => { turns++; if (!over) setTimeout(page); }; setTimeout(page);
  const node = () => ({ gain: {}, connect: x => x, disconnect() {}, start() { began++; }, stop() {} }), player = { ctx: { sampleRate: 8000, currentTime: 0, createGain: node, createBufferSource: node, createBuffer: () => ({ copyToChannel() {} }) }, way: null, about: async () => ({ recipe: 'reed', with: {} }) }, list = Array.from({ length: 60 }, (_, i) => ({ id: 'oboe', note: 60 + i % 9, force: .6, at: i / 9, dur: .1, voice: 0 })); let began = 0;
  const [a, b] = await Promise.all([ahead(player, list), ahead(player, list)]), seen = turns; over = true; assert.ok(seen > 60, `${seen} turns`); began = 0; a.start(.1); assert.equal(began, 0); b.start(.1); assert.ok(began >= 3); b.stop();
});
/** A sound card that writes down what it plays. A source that goes into a gain is a fade, see gate.js. */
const card = () => { const c = { sampleRate: 48000, currentTime: 5, played: [], createBuffer: () => ({ copyToChannel(d) { this.data ??= d; } }), createGain: () => ({ gain: { value: 1 }, connect: x => x, disconnect() {} }), createBufferSource: () => ({ connect(x) { this.to = x; }, disconnect() {}, start(when, from = 0) { if (this.to.connect) c.played.push({ when, from, to: this.to, data: this.buffer.data }); }, stop() {} }) }; return c; };
test('the parts of a piece that somebody conducts play at their time, and a late one softly from its middle', async () => {
  const c = card(), data = Float32Array.from({ length: 48000 }, (_, i) => .5 * Math.sin(i * .0576)), about = { files: { 69: 'a4', list: [{ note: 69, cents: 0, buffer: { getChannelData: () => data }, loop: [.2, .7] }] }, gain: 1 }, late = [], made = [], player = { ctx: c, way: {}, wake: () => c, about: async () => about }, n = 20 * BLOCK, long = n / 48000, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`), until = async ok => { for (let i = 0; i < 300 && !ok(); i++) await new Promise(r => wait(r, 10)); assert.ok(ok()); };
  const f = await flowing(player, [{ id: 'x', note: 69, force: .8, at: 0, dur: 1, group: 0, times: 2 }, { id: 'x', note: 76, force: .8, at: 1, dur: 1, group: 1 }], 2, { made: p => made.push(p), late: (s, when) => late.push(s, when) }), order = (more, when) => f.next({ next: n, start: [], stop: [], loud: [1, 1], ...more }, when); assert.equal(made.at(-1), 1);
  order({ start: [[0, 0]] }, 5.5); order({ stop: [[0, 6000]] }, 5.5 + long); await until(() => c.played.length === 2); const [a, b] = c.played; near(a.when, 5.5 - SEAM / 48000); near(b.when - a.when, long); assert.ok(a.from === 0 && b.from === 0 && a.to === b.to && a.data.length === n + SEAM); assert.ok(a.data.some(v => Math.abs(v) > .05)); assert.equal(f.quiet, false);
  c.currentTime = 5.55 + 2 * long; order({}, 5.5 + 2 * long); await until(() => c.played[2]); const p = c.played[2]; assert.notEqual(p.to, a.to, 'through a gate of its own'); near(p.when - p.from, a.when + 2 * long); near(late[0], .05 + SEAM / 48000); near(late[1], 5.5 + 2 * long); for (let k = 0; k < 4; k++) order({ next: 100 * BLOCK }, 6 + k); await until(() => f.quiet);
  const { length } = c.played; await flowing(player, [{ id: 'x', note: 69, force: .8, at: 0, dur: 1, group: 0 }], 1); order({}, 9); await new Promise(r => wait(r, 60)); assert.equal(c.played.length, length, 'a new piece ends the old one');
});
test('a conductor who begins again gets only the last piece, also when its notes go to the mixer in parts', async () => {
  const c = Object.assign(card(), { sampleRate: 8000 }), player = { ctx: c, way: {}, wake: () => c, about: async () => ({ recipe: 'plucked', with: {} }) }, list = Array.from({ length: 1000 }, (_, i) => ({ id: 'x', note: 60 + i % 5, force: .6, at: i / 20, dur: .04, group: 0 })), [a, b] = await Promise.allSettled([1, 1].map(n => flowing(player, list, n)));
  assert.match(a.reason.message, /Another piece/); assert.equal(b.status, 'fulfilled'); b.value.next({ next: 20 * BLOCK, start: [[999, 0]], stop: [], loud: [1] }, 6); for (let i = 0; i < 100 && !c.played.length; i++) await new Promise(r => wait(r, 10)); assert.ok(c.played[0].data.some(v => Math.abs(v) > .01), 'the last of the thousand notes is there'); b.value.stop();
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
