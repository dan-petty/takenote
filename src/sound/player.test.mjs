import test from 'node:test'; import assert from 'node:assert/strict'; import { Player } from './player.js';
/** A sound card that only counts: it knows which parts are connected. */
function card(t) {
  const param = () => ({ value: 1, fades: [], get now() { return this.value + this.fades.filter(s => s.to === this).reduce((sum, s) => sum + s.buffer.last, 0); }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} }), node = more => ({ to: null, connect(n) { this.to = n; return n; }, disconnect() { this.to = null; }, ...more });
  const c = { currentTime: 0, sampleRate: 1000, state: 'running', destination: node(), sources: [], createGain: () => node({ gain: param() }), createAnalyser: () => node({}), createDynamicsCompressor: () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }), createBiquadFilter: () => node({ frequency: param() }), createBuffer: () => ({ copyToChannel(x) { this.last = x.at(-1); } }), createBufferSource() { const s = node({ playbackRate: param(), connect(n) { if (n.connect) c.sources.push(s); else n.fades.push(s); /* a fade, see gate.js: its last sample counts */ s.to = n; return n; }, start() {}, stop(at) { this.over = at; } }); return s; }, decodeAudioData: async () => ({ duration: 9, sampleRate: 1000, numberOfChannels: 1, getChannelData: () => new Float32Array(9000).fill(.7) }) };
  t.mock.timers.enable({ apis: ['setTimeout'] }); globalThis.AudioContext = class { constructor() { return c; } }; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => null }); t.after(() => { delete globalThis.AudioContext; delete globalThis.fetch; }); return c;
}
const heard = (c, s) => { let loud = 1, n = s; while (n && n !== c.destination) { loud *= n.gain?.now ?? 1; n = n.to; } return n ? loud : 0; }, rest = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); }, list = async () => ({ items: { bell: { files: { 60: 'b.mp3' }, rings: true }, horn: { files: { 60: 'h.mp3' } } }, sources: {} });

test('silence ends a bell that would ring on, and the next note sounds again', async t => {
  const c = card(t), p = new Player(list); const v = p.play('bell', 60); await rest(); v.stop(); assert.ok(heard(c, c.sources[0]) > 0, 'a bell rings on after the key'); p.silence(); assert.equal(heard(c, c.sources[0]), 0); p.play('bell', 60); await rest(); assert.ok(heard(c, c.sources[1]) > 0); assert.equal(heard(c, c.sources[0]), 0);
});
test('a note whose recording comes after the silence stays silent', async t => { const c = card(t), p = new Player(list); p.play('bell', 60, { dur: 1 }); p.silence(); await rest(); assert.equal(c.sources.length, 0); });
test('a note with a length ends at its time, or before it when somebody stops it, and never later', async t => {
  const c = card(t), p = new Player(list), a = p.play('horn', 60, { dur: 5 }), b = p.play('horn', 60, { dur: 5 }); await rest(); assert.ok(c.sources[0].over > 5); a.stop(1); assert.ok(c.sources[0].over < 2); b.stop(9); assert.ok(c.sources[1].over < 6);
  t.mock.timers.tick(3000); assert.deepEqual([...p.voices], [b], 'a voice counts until its sound is over'); t.mock.timers.tick(9000); assert.equal(p.voices.size, 0);
});
test('a note can come in and go away slowly, and its recording lasts until then', async t => {
  const c = card(t), p = new Player(list), v = p.play('horn', 60, { rise: .4, fall: .9 }); await rest(); assert.ok(heard(c, c.sources[0]) > 0); v.stop(1); assert.equal(heard(c, c.sources[0]), 0); assert.ok(c.sources[0].over > 1.9); t.mock.timers.tick(1800); assert.equal(p.voices.size, 1); t.mock.timers.tick(2000); assert.equal(p.voices.size, 0);
});
test('a list that did not load the first time is asked for again with the next note', async t => {
  const c = card(t); t.mock.method(console, 'warn', () => {}); let down = true; const p = new Player(async () => { if (down) throw new Error('no network'); return list(); }); p.play('horn', 60); await rest(); assert.equal(c.sources.length, 0); down = false; p.play('horn', 60); await rest(); assert.equal(c.sources.length, 1);
});
test('a page that nobody sees starts no note', async t => {
  const c = card(t), p = new Player(list); globalThis.document = { hidden: true }; t.after(() => { delete globalThis.document; }); p.play('horn', 60).stop(); p.play('horn', 60, { dur: 1 }); await rest(); assert.equal(c.sources.length, 0); document.hidden = false; p.play('horn', 60); await rest(); assert.equal(c.sources.length, 1);
});
test('the sound goes on after the phone has interrupted it', t => { const c = card(t); let woken = 0; Object.assign(c, { state: 'interrupted', resume: async () => { woken++; } }); new Player(list).wake(); assert.equal(woken, 1); });
test('an instrument that is not in the list stays silent, and gets no sound of another one', async t => { const c = card(t), p = new Player(list); t.mock.method(console, 'warn', () => assert.fail('it is no fault')); p.play('kazoo', 60, { dur: 1 }); await rest(); assert.equal(c.sources.length, 0); assert.equal(p.voices.size, 0); });
test('keys together make room for each other, one key alone keeps its strength, and a time of the sound card is kept exactly', async t => {
  const c = card(t), p = new Player(list), high = n => c.sources.slice(-n).reduce((s, q) => s + .7 * heard(c, q), 0), at = []; c.createBufferSource = (old => () => { const s = old(); s.start = w => at.push(w); return s; })(c.createBufferSource); const play = n => { for (let i = 0; i < n; i++) p.play('horn', 60, { force: 1, when: 2 }); return rest(); };
  await play(1); const one = high(1); await play(5); const six = high(6); assert.ok(one > .5 && six < 1.9 && six > one, `${one} and ${six}`); assert.ok(at.every(w => w === 2)); p.silence(); await play(1); assert.ok(Math.abs(high(1) - one) < 1e-6);
});
