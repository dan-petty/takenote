import test from 'node:test'; import assert from 'node:assert/strict'; import { Gate } from './gate.js'; import { live } from './live.js'; import { Player } from './player.js';

const RATE = 8000;
/** A sound card like that of Firefox. All that the page says comes `late` seconds after the page said it, and what should have begun by then is in its middle. A gain is 1 until its first event. Each source gives 1, so that one sees the gates alone. */
function card(late) {
  const c = { sampleRate: RATE, currentTime: 0, state: 'running', here: () => c.currentTime + late };
  const param = value => { const p = { events: [], from: [], get value() { return value; }, set value(v) { value = v; }, add(kind, v, t, tau) { p.events.push({ kind, v, t, tau, here: c.here() }); }, setValueAtTime(v, t) { p.add('set', v, t); }, linearRampToValueAtTime(v, t) { p.add('line', v, t); }, setTargetAtTime(v, t, tau) { p.add('to', v, t, tau); }, cancelScheduledValues(t) { p.events = p.events.filter(e => e.t < t); },
    /** Its value at each sample. */
    line(n) {
      const x = new Float64Array(n); let last = null, v = value; for (let i = 0; i < n; i++) { const t = i / RATE; let e = null, next = null; for (const q of p.events) if (q.here <= t) { if (q.kind !== 'line' ? q.t <= t : q.t < t) e = q; else next ??= q; } if (e !== last) { if (e?.kind === 'to') e.v0 = v; last = e; } if (e?.kind === 'to') v = e.v + (e.v0 - e.v) * Math.exp((e.t - t) / e.tau); else if (e) v = e.v; x[i] = next?.kind === 'line' && e ? v + (next.v - v) * (t - e.t) / (next.t - e.t) : v; }
      for (const s of p.from) s.line(n).forEach((v, i) => { x[i] += v; }); return x; } }; return p; };
  const node = more => { const o = { from: [], connect(to) { to.from.push(o); return to; }, disconnect() {}, sum(n) { const x = new Float64Array(n); for (const s of o.from) s.line(n).forEach((v, i) => { x[i] += v; }); return x; }, line: n => o.sum(n), ...more }; return o; };
  const source = more => { const o = node({ over: Infinity, start(at = 0) { o.at = Math.max(at, c.here()); }, stop(at = 0) { o.over = Math.max(at, c.here()); }, line(n) { const x = new Float64Array(n), d = o.buffer?.x; for (let i = 0; i < n; i++) { const t = i / RATE; if (t < o.at || t >= o.over) continue; let k = Math.round((t - o.at) * RATE * (o.playbackRate?.value ?? 1)); if (o.loop && k >= o.loopEnd * RATE) k = Math.round(o.loopStart * RATE) + (k - Math.round(o.loopStart * RATE)) % Math.round((o.loopEnd - o.loopStart) * RATE); x[i] = d ? d[k] ?? 0 : 1; } return x; }, ...more }); return o; };
  return Object.assign(c, { destination: node(), createGain: () => { const gain = param(1), g = node({ gain, line: n => { const a = gain.line(n); return g.sum(n).map((v, i) => v * a[i]); } }); return g; }, createBiquadFilter: () => node({ frequency: param(350) }), createOscillator: () => source({ frequency: param(440) }), createBufferSource: () => source({ playbackRate: param(1) }),
    createDynamicsCompressor: () => node({ threshold: param(0), knee: param(0), ratio: param(0), attack: param(0), release: param(0) }), createBuffer: (_, n) => { const x = new Float32Array(n); return { x, sampleRate: RATE, numberOfChannels: 1, duration: n / RATE, copyToChannel: d => x.set(d), getChannelData: () => x }; }, decodeAudioData: async () => { const b = c.createBuffer(1, 4 * RATE); b.x.fill(1); return b; } });
}
/** The highest step from one sample to the next, as a share of the loudest one. */
const step = x => { let most = 0, top = 0; for (let i = 1; i < x.length; i++) { most = Math.max(most, Math.abs(x[i] - x[i - 1])); top = Math.max(top, Math.abs(x[i])); } return most / top; }, at = (x, t) => x[Math.round(t * RATE)], SMOOTH = .04 /* a rise of 6 ms has steps of .033 at this rate */;

test('a gate opens, closes, closes earlier and opens again without a step, also when the page is busy', () => {
  for (const late of [0, .013, .09]) {
    const c = card(late), g = new Gate(c, c.destination, { at: .01, rise: .05 }), s = c.createBufferSource(); s.connect(g.in); s.start(.01); let x = c.destination.line(RATE); assert.equal(x[0], 0); assert.ok(step(x) < SMOOTH); assert.ok(Math.abs(at(x, .3) - 1) < 1e-6);
    g.close(1.5, .4, s); c.currentTime = .4; g.close(.4, .2, s); x = c.destination.line(2 * RATE); assert.ok(step(x) < SMOOTH, `${late}`); assert.ok(at(x, .39) > .99); assert.equal(at(x, .61 + late), 0, 'silent before its source stops'); assert.ok(s.over > .6 + late);
    c.currentTime = .45; g.open(); s.stop(9); x = c.destination.line(2 * RATE); assert.ok(step(x) < SMOOTH, `${late}`); assert.ok(Math.abs(at(x, 1.5) - 1) < 1e-6, 'open again');
  }
});
test('a recording starts and ends without a step', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const c = card(.013); globalThis.AudioContext = class { constructor() { return c; } }; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => null }); t.after(() => { delete globalThis.AudioContext; delete globalThis.fetch; });
  const p = new Player(async () => ({ items: { horn: { files: { 60: 'h.mp3' }, loops: { 60: [1, 2] } } } })); await p.ready('horn'); const v = p.play('horn', 60); for (let i = 0; i < 9; i++) await Promise.resolve(); c.currentTime = .5; v.stop(); const x = c.destination.line(2 * RATE); assert.ok(at(x, .5) > .1); assert.ok(step(x) < SMOOTH, `${step(x)}`); assert.equal(at(x, 1.2), 0);
});
test('a held note far above its recording starts as softly as the others', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const c = card(0); globalThis.AudioContext = class { constructor() { return c; } }; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => null }); t.after(() => { delete globalThis.AudioContext; delete globalThis.fetch; });
  const p = new Player(async () => ({ items: { organ: { files: { 60: 'o.mp3' }, loops: { 60: [1, 2] } } } })); await p.ready('organ'); p.play('organ', 84); for (let i = 0; i < 9; i++) await Promise.resolve(); const x = c.destination.line(RATE); assert.ok(at(x, .1) > .1); assert.ok(step(x) < SMOOTH, `${step(x)}`);
});
test('a tone changes and ends without a step', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); let now = 0; t.mock.method(performance, 'now', () => now * 1000); const c = card(.013), v = live({ wake: () => c, out: c.destination }).tone([{ hz: 100, a: .5 }, { hz: 200, a: .5 }]), wait = s => { now += s; c.currentTime = now; t.mock.timers.tick(s * 1000); };
  wait(.3); v.change([{ hz: 100, a: .1 }, { hz: 200, a: 0 }]); wait(.01); v.change([{ hz: 100, a: .2 }, { hz: 200, a: .6 }]); wait(.3); let x = c.destination.line(RATE); assert.ok(step(x) < SMOOTH); assert.ok(Math.abs(at(x, .8) - .8) < .01);
  v.change([{ hz: 100, a: 0 }, { hz: 200, a: 0 }], { after: 2, tau: .1 }); wait(.1); v.change([{ hz: 100, a: .3 }, { hz: 200, a: .3 }]); wait(.2); v.stop(); x = c.destination.line(4 * RATE); assert.ok(step(x) < SMOOTH); assert.ok(at(x, .9) > .5); assert.equal(at(x, 1.4), 0);
});
