import test from 'node:test'; import assert from 'node:assert/strict'; import { clicks } from './click.js'; import { homes } from './gate.js'; import { lasts, Player } from './player.js'; import { SIDE } from './sides.js';
/** A sound card that only counts: it knows which parts are connected. */
function card(t) {
  const param = () => ({ value: 1, fades: [], get now() { return this.value + this.fades.filter(s => s.to === this && !(c.currentTime >= s.over) /* a fade that is over holds the gain no longer */).reduce((sum, s) => sum + s.buffer.last, 0); }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} }), node = more => ({ to: null, connect(n) { this.to = n; return n; }, disconnect() { this.to = null; }, ...more });
  const c = { currentTime: 0, sampleRate: 1000, state: 'running', destination: node(), sources: [], createGain: () => node({ gain: param() }), createAnalyser: () => node({}), createDynamicsCompressor: () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }), createBiquadFilter: () => node({ frequency: param() }), createBuffer: () => ({ copyToChannel(x) { this.last = x.at(-1); } }), createBufferSource() { const s = node({ playbackRate: param(), connect(n) { if (n.connect) c.sources.push(s); else n.fades.push(s); /* a fade, see gate.js: its last sample counts */ s.to = n; return n; }, start() {}, stop(at) { this.over = at; } }); return s; }, decodeAudioData: async () => ({ duration: 9, length: 9000, sampleRate: 1000, numberOfChannels: 1, getChannelData: () => new Float32Array(9000).fill(.7) }) };
  t.mock.timers.enable({ apis: ['setTimeout'] }); globalThis.AudioContext = class { constructor() { return c; } }; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => null }); t.after(() => { delete globalThis.AudioContext; delete globalThis.fetch; }); return c;
}
const heard = (c, s) => { let loud = 1, n = s; while (n && n !== c.destination) { loud *= n.gain?.now ?? 1; n = n.to; } return n ? loud : 0; }, rest = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); }, list = async () => ({ items: { bell: { files: { 60: 'b.mp3' }, rings: true }, horn: { files: { 60: 'h.mp3' } } }, sources: {} });

test('silence ends a bell that would ring on, and the next note sounds again', async t => {
  const c = card(t), p = new Player(list); const v = p.play('bell', 60); await rest(); v.stop(); assert.ok(heard(c, c.sources[0]) > 0, 'a bell rings on after the key'); p.silence(); assert.equal(heard(c, c.sources[0]), 0); p.play('bell', 60); await rest(); assert.ok(heard(c, c.sources[1]) > 0); assert.equal(heard(c, c.sources[0]), 0);
});
test('a note whose recording comes after the silence stays silent', async t => { const c = card(t), p = new Player(list); p.play('bell', 60, { dur: 1 }); p.silence(); await rest(); assert.equal(c.sources.length, 0); });
test('the first touch of an instrument is heard, also when its key is up before the recording is here; when that takes long, nobody waits for it', async t => {
  const c = card(t); let now = 0; t.mock.method(performance, 'now', () => now); const touch = async (comes, o) => { const p = new Player(list), n = c.sources.length, v = p.play('horn', 60, o); now += 90; v.stop(); now += comes - 90; await rest(); return c.sources.slice(n); };
  const [s, ...more] = await touch(300); assert.equal(more.length, 0); assert.ok(heard(c, s) === 0 && s.over > .09 && s.over < 3, `it is as short as the touch: ${s.over}`); assert.equal((await touch(500)).length, 0, 'too late'); assert.equal((await touch(300, { at: 1 })).length, 0, 'stopped before its time'); assert.equal((await touch(300, { dur: 1 })).length, 0, 'a note of a phrase that is over');
});
test('a note with a length ends at its time, or before it when somebody stops it, and never later', async t => {
  const c = card(t), p = new Player(list), a = p.play('horn', 60, { dur: 5 }), b = p.play('horn', 60, { dur: 5 }); await rest(); assert.ok(c.sources[0].over > 5); a.stop(1); assert.ok(c.sources[0].over < 2); b.stop(9); assert.ok(c.sources[1].over < 6);
  t.mock.timers.tick(3000); assert.deepEqual([...p.voices], [b], 'a voice counts until its sound is over'); t.mock.timers.tick(9000); assert.equal(p.voices.size, 0);
});
test('a note can come in and go away slowly, and its recording lasts until then', async t => {
  const c = card(t), p = new Player(list), v = p.play('horn', 60, { rise: .4, fall: .9 }); await rest(); assert.ok(heard(c, c.sources[0]) > 0); v.stop(1); assert.equal(heard(c, c.sources[0]), 0); assert.ok(c.sources[0].over > 1.9); t.mock.timers.tick(1800); assert.equal(p.voices.size, 1); t.mock.timers.tick(2000); assert.equal(p.voices.size, 0);
});
test('a list that did not load the first time is asked for again with the next note', async t => {
  const c = card(t); t.mock.method(console, 'warn', () => {}); let down = true; const p = new Player(async () => { if (down) throw new Error('no network'); return list(); }); let told = 0; p.failed = () => told++; p.play('horn', 60); await rest(); assert.equal(c.sources.length, 0); assert.equal(told, 1, 'the page can say it'); down = false; p.play('horn', 60); await rest(); assert.equal(c.sources.length, 1); assert.equal(told, 1); p.known = null; down = true; p.play('horn', 60); p.silence(); await rest(); assert.equal(told, 1, 'the visitor has left this page');
});
test('the player knows what each sound of the page is, for a report, and the newest one is the last', async () => { const p = new Player(async () => ({ items: { horn: { files: {} }, bell: { recipe: 'bell' } } })); for (const id of ['horn', 'bell', 'kazoo', 'horn']) await p.about(id); assert.deepEqual([...p.asked], [['bell', 'calculated'], ['horn', 'recording']]); p.context = { sampleRate: 48000 }; await clicks(p, 'soft'); assert.deepEqual([...p.asked].at(-1), ['soft-click', 'calculated'], 'a click of the MetroGnome too'); });
test('a page that nobody sees starts no note', async t => {
  const c = card(t), p = new Player(list); globalThis.document = { hidden: true }; t.after(() => { delete globalThis.document; }); p.play('horn', 60).stop(); p.play('horn', 60, { dur: 1 }); await rest(); assert.equal(c.sources.length, 0); document.hidden = false; p.play('horn', 60); await rest(); assert.equal(c.sources.length, 1);
});
test('the sound goes on after the phone has interrupted it', t => { const c = card(t); let woken = 0; Object.assign(c, { state: 'interrupted', resume: async () => { woken++; } }); new Player(list).wake(); assert.equal(woken, 1); });
test('an instrument that is not in the list stays silent, and gets no sound of another one', async t => { const c = card(t), p = new Player(list); t.mock.method(console, 'warn', () => assert.fail('it is no fault')); p.play('kazoo', 60, { dur: 1 }); await rest(); assert.equal(c.sources.length, 0); assert.equal(p.voices.size, 0); });
test('keys together make room for each other, one key alone keeps its strength, and a time of the sound card is kept exactly', async t => {
  const c = card(t), p = new Player(list), high = n => c.sources.slice(-n).reduce((s, q) => s + .7 * heard(c, q), 0), at = []; c.createBufferSource = (old => () => { const s = old(); s.start = w => at.push(w); return s; })(c.createBufferSource); const play = n => { for (let i = 0; i < n; i++) p.play('horn', 60, { force: 1, when: 2 }); return rest(); };
  await play(1); const one = high(1); await play(5); const six = high(6); assert.ok(one > .5 && six < 1.9 && six > one, `${one} and ${six}`); assert.ok(at.every(w => w === 2)); p.silence(); await play(1); assert.ok(Math.abs(high(1) - one) < 1e-6);
});
test('a bell that has faded away does not come back, although its recording goes on', async t => {
  const c = card(t), p = new Player(list), v = p.play('bell', 60, { fall: .5 }); await rest(); v.stop(); for (const at of [1, 4, 8, 9.4]) { c.currentTime = at; assert.equal(heard(c, c.sources[0]), 0, `after ${at} s`); }
});
test('notes that were planned and then stopped are not heard, and until they begin they take no strength from the others', async t => {
  const c = card(t), p = new Player(list), l = [0, 1, 2, 3, 4, 5].map(i => p.play('horn', 60, { at: i, dur: .4, force: 1 })); await rest(); assert.equal(p.open.to, 1); c.currentTime = 1.5; for (const v of l) v.stop(); const now = c.sources.map(s => heard(c, s) > 0); assert.deepEqual(now.slice(2), [false, false, false, false]);
});
test('a room hears each note as it comes out, and all notes share the room', async t => {
  const c = card(t), p = new Player(async () => ({ items: { synth: { recipe: 'plucked' } } })), outs = []; p.recipe = (s, note, at, force, bend, gain, voice, out) => { outs.push(homes.get(out)); return () => .1; }; const v = p.play('synth', 60, { fall: .5 }); p.play('synth', 62); await rest(); assert.equal(outs[0].to, outs[1].to); assert.notEqual(outs[0].from, outs[1].from);
  const loud = () => heard(c, { to: outs[0].from }); assert.ok(loud() > 0); v.stop(); assert.equal(loud(), 0);
});
test('recordings that nobody has used for half a minute go when there are too many, the oldest first', async t => {
  const c = card(t); let now = 0, asked = 0; t.mock.method(performance, 'now', () => now); globalThis.fetch = async () => { asked++; return { ok: true, arrayBuffer: async () => null }; }; c.decodeAudioData = async () => ({ length: 1e7, sampleRate: 1000, numberOfChannels: 1 }); // 40 MB
  const items = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map(id => [id, { files: { 60: `${id}.mp3` } }])), p = new Player(async () => ({ items })), here = () => Object.keys(items).filter(id => p.buffers.has(items[id].files)).join('');
  for (const id of 'abc') { now += 1000; await p.ready(id); } assert.equal(here(), 'abc', 'all are fresh'); now = 40000; await p.ready('a'); await p.ready('d'); assert.equal(here(), 'ad'); await p.ready('b'); assert.equal(asked, 5, 'it is loaded again'); assert.ok(items.b.files.list);
});

test('a recording lasts until it is 20 dB softer, and what is a little softer in between does not end it', () => {
  const tape = f => ({ sampleRate: 1000, getChannelData: () => Float32Array.from({ length: 2000 }, (_, i) => f(i / 1000)) }); assert.equal(lasts(tape(t => (t < .45 ? .8 : .05))), .5); assert.equal(lasts(tape(t => (t < .45 || (t > 1 && t < 1.15) ? .8 : .05))), 1.2); assert.equal(lasts(tape(() => .8)), 2);
});
test('the list of the world comes only for an instrument that the first list does not know', async () => {
  const asked = [], p = new Player(async world => { asked.push(world); return { items: world ? { kora: { recipe: 'strung', source: 'q' } } : { horn: { files: {} } }, sources: { q: { url: 'https://example.com' } } }; }); assert.ok(await p.about('horn')); assert.deepEqual(asked, [false]);
  assert.equal((await p.about('kora')).from.url, 'https://example.com'); assert.equal(await p.about('nobody'), null); await p.about('kora'); assert.deepEqual(asked, [false, true]); assert.deepEqual([...p.asked], [['horn', 'recording'], ['kora', 'calculated']]);
});
test('a live note of a piece has a seat: each side of its sound gets its own gain, both go into the same hands, and a note without a seat needs none of it', async t => {
  const c = card(t), p = new Player(list), made = [], part = kind => () => { const to = [], n = { kind, to, connect(o, from = 0, side = 0) { to.push([o, from, side]); return o; }, disconnect() {} }; made.push(n); return n; }; c.createChannelSplitter = part('two'); c.createChannelMerger = part('both');
  p.play('horn', 60); p.play('horn', 60, { pan: 0 }); await rest(); assert.equal(made.length, 0); p.play('horn', 60, { pan: SIDE }); p.play('horn', 60, { pan: SIDE }); await rest(); const [two, both] = made; assert.equal(made.length, 2, 'who sits there again takes the same seat'); assert.equal(both.to[0][0], p.open.hands);
  const [l, r] = two.to.map(([g]) => g.gain.value ** 2); assert.deepEqual(two.to.map(([, from]) => from), [0, 1]); assert.ok(Math.abs(r / (l + r) - .75) < 1e-9); assert.ok(Math.abs(l + r - 2) < 1e-9, 'as loud as in the middle');
});
