// node --test src/sound/by-file.test.mjs
import test, { afterEach } from 'node:test'; import assert from 'node:assert/strict';
const { setTimeout: wait, setInterval: every } = globalThis; globalThis.setTimeout = (f, ms, ...a) => { const t = wait(f, ms, ...a); if (ms > 5000) t.unref(); return t; }; globalThis.setInterval = (...a) => every(...a).unref(); // the mixer stays for a minute without work, but the test does not have to, and after a fault no element may keep it here
/** Elements whose clock runs with the page, and that end when they have played all that they got. crackles: how many times the page stopped one that sounded, or changed its volume. There is no AudioContext at all: a player that asks for one fails here. */
const made = []; let crackles = 0; globalThis.Audio = class extends EventTarget {
  constructor() { super(); Object.assign(this, { paused: true, ended: false, loud: 1, got: 0, src: '' }); made.push(this); } get sounds() { return !this.paused && !this.ended && this.currentTime > 0 && this.currentTime < this.got / 48000 - .02 /* one that has run dry on a busy computer is silent already, and Reel.look() stops one that gets no more so long before that */; } get volume() { return this.loud; } set volume(v) { if (this.sounds) crackles++; this.loud = v; }
  get currentTime() { const t = this.from ? (this.paused ? this.stopped : performance.now() - this.from) / 1000 : 0; return Audio.step ? Math.floor(t / Audio.step) * Audio.step : t; }
  async play() { this.paused = false; this.from = performance.now(); } cut() { if (this.paused) return; this.stopped = performance.now() - this.from; this.paused = true; this.dispatchEvent(new Event('pause')); } pause() { if (this.sounds) crackles++; this.cut(); } removeAttribute() { this.src = ''; } load() {}
};
globalThis.MediaSource = class extends EventTarget {
  static isTypeSupported() { return true; } constructor() { super(); this.readyState = 'open'; this.el = made.at(-1); setTimeout(() => this.dispatchEvent(new Event('sourceopen'))); }
  addSourceBuffer() { const b = new EventTarget(), { el } = this; return Object.assign(b, { updating: false, appendBuffer: x => { assert.ok(!b.updating, 'one piece at a time'); if (MediaSource.full) throw new DOMException('full', 'QuotaExceededError'); const v = new DataView(x.buffer); for (let at = 0; at < x.length; at += v.getUint32(at)) if (v.getUint32(at + 4) === 0x6d6f6f66 /* moof */) el.got = v.getUint32(at + 64) + 480 * v.getUint32(at + 80); b.updating = true; setTimeout(() => { b.updating = false; b.dispatchEvent(new Event('updateend')); }); } }); }
  endOfStream() { this.readyState = 'ended'; const { el } = this, t = setInterval(() => { if (el.src && el.currentTime < el.got / 48000) return; clearInterval(t); if (!el.src || el.paused) return; el.ended = true; el.dispatchEvent(new Event('ended')); }, 5); t.unref(); }
}; globalThis.OfflineAudioContext = class { sampleRate = 48000; }; URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
const { FilePlayer } = await import('./by-file.js'), { Reel } = await import('./reel.js'), { metronome } = await import('./metronome.js'), { perform } = await import('./perform.js'), { clicks } = await import('./click.js'), sleep = s => new Promise(r => setTimeout(r, 1000 * s)), until = async (ok, what) => { for (let i = 0; i < 2000 && !ok(); i++) await sleep(.01); assert.ok(ok(), what); };
const open = []; afterEach(() => { for (const p of open.splice(0)) p.silence(); }); // a test that fails leaves no notes to the next one
const items = { lute: { recipe: 'plucked', with: { open: [43, 48, 53, 57, 62, 67], mm: 690, made: 'gut', place: 105 } }, cornett: { recipe: 'lips', with: { fall: [17, 11.5], flat: [450, 950] } } }, studio = () => { made.length = 0; const p = new FilePlayer(async () => ({ items })); open.push(p); return p; }, sounding = () => made.filter(e => !e.paused && !e.ended), /** They have been told to end: they fade, and then their elements end by themselves. reel.test.mjs has the time that it takes. */
  over = async (...all) => { for (const v of all) assert.ok(v.of.reel.fall.n <= 4800, 'they fade'); await until(() => all.every(v => v.ended), 'they end'); for (const { of: { reel: { el } } } of all) assert.ok(el.ended || el.stopped / 1000 > el.got / 48000 - .03 /* a busy computer had no more for it */, 'by themselves'); };

test('notes that begin together are one element, and a key that goes up ends only its own', async () => {
  const p = studio(), chord = [60, 64, 67].map(n => p.play('cornett', n)); await until(() => sounding().length === 1, 'the chord sounds'); const one = sounding()[0], v = p.play('cornett', 72); await until(() => sounding().length === 2, 'and one note more');
  chord[0].stop(); await sleep(.2); assert.ok(!one.paused, 'two keys of the chord are still down'); chord[1].stop(); chord[2].stop(); await over(...chord); assert.ok(one.ended); assert.equal(sounding().length, 1); assert.ok(!v.ended); p.silence(); await over(v); assert.equal(sounding().length, 0);
});
test('a short touch is a short note, and a note that waits needs no mixer', async () => {
  const p = studio(); await p.expect('cornett', [60, 62]); assert.equal(made.length, 2); const mix = p.mixer, seen = []; p.mixer = mix.then(send => (m, over) => { seen.push(m); return send(m, over); }); const v = p.play('cornett', 60); await sleep(.15); v.stop(); await over(v);  assert.ok(!seen.some(m => m.notes));
  await until(() => made.length === 3, 'the same note waits again'); p.silence();
});
test('an answer that was expected begins at once, ends by itself after its length, and waits again', async () => {
  const p = studio(), o = { dur: .3, force: .75 }; await p.expect('cornett', [60], o); const [el] = made, v = p.play('cornett', 60, o); await sleep(.005); assert.ok(!el.paused, 'its element was there'); assert.equal(sounding().length, 1); const { tops } = v.of; assert.ok(tops[1] > .02 && tops.length > 10 && tops.slice(7).every(t => t < .001), `${tops}`);
  await until(() => made.length === 2, 'the same answer waits again'); p.play('cornett', 60, { ...o, dur: .6 }); await until(() => made.length === 3, 'another length is another sound'); p.silence();
});
test('the age of a note grows evenly, also where the clock of an element moves in steps', async () => {
  const { now } = performance; Audio.step = .04; try { const p = studio(), v = p.play('cornett', 60); await until(() => v.since > .1, 'it sounds'); const off = []; let t = now.call(performance); performance.now = () => t; /* a clock of its own: a busy computer would else look like an uneven age */ for (let i = 0; i < 120; i++) { const o = v.since - t / 1000; if (i >= 60) off.push(o); /* the ear looks back a quarter of a second, so first it needs one */ t += 3 + (i % 5); } performance.now = now; v.stop(); assert.ok(Math.max(...off) - Math.min(...off) < .015, `${Math.max(...off) - Math.min(...off)}`); } finally { Audio.step = 0; performance.now = now; }
});
test('there are never more than 12 elements that sound, and the first one makes room', async () => { const p = studio(); await p.expect('cornett', [60]); const all = []; for (let i = 0; i < 14; i++) { all.push(p.play('cornett', 60)); await until(() => all[i].of, 'it has its element'); } assert.equal(sounding().filter(e => p.sounding.size && [...p.sounding].some(t => t.reel.el === e && !t.reel.fall)).length, 12); await over(all[0], all[1]); assert.ok(!all[2].ended); p.silence(); });
test('the phone ends the music: the page hears of it, and nothing can begin the element again', async () => {
  const p = studio(), tape = await p.ahead([60, 62, 64].map((note, i) => ({ id: 'lute', note, force: .7, at: i, dur: 1, voice: 0, place: { pan: 0, far: .2, players: 1, spread: 0 } })), { room: 'chamber' }); let cut = 0; tape.reel.cut = () => cut++; const clock = p.wake(), t = clock.currentTime; tape.start(t + .1); await sleep(.4); const [el] = sounding(), heard = el.currentTime - .2 /* silence before the piece */; assert.ok(Math.abs(clock.currentTime - t - .1 - heard) < .1, 'the clock goes on from the time of the page');
  el.cut(); assert.equal(cut, 1); tape.stop(); assert.equal(cut, 1); await sleep(.5); assert.equal(tape.reel.el.src, '');
});
test('a held note of a synthesizer is made only for a second, and it goes on as long as the key is down, also the second time', async () => {
  const p = studio(), made = secs => [Float32Array.from({ length: secs * 48000 }, (_, i) => .3 * Math.sin(i * .05))]; p.note = async () => [{ at: 0, end: null, data: made(1)[0], step: 1, gain: 1, rise: 0, fall: 2400, other: async secs => made(secs) }];
  await p.expect('cornett', [60]); for (let i = 0; i < 2; i++) { const v = p.play('cornett', 60); await until(() => v.of, 'it begins'); await sleep(1.6); assert.ok(!v.of.reel.over, `it still has sound, time ${i + 1}`); assert.ok(v.of.reel.end > 1.9 * 48000); v.stop(); await until(() => v.ended && p.first.size, 'and it waits again'); }
});
test('a note that should go away slowly fades in its element, also a lute that would ring on', async () => {
  const p = studio(); for (const id of ['cornett', 'lute']) { const v = p.play(id, 60, { rise: .1, fall: .9 }); await until(() => v.of, 'it begins'); const el = v.of.reel.el; await sleep(.4); v.stop(); await sleep(.2); assert.ok(!el.paused, `${id} still fades`); await until(() => v.ended || v.of.reel.over, `${id} ends`); assert.ok(v.of.reel.end < 2.2 * 48000, `${id}: ${v.of.reel.end}`); } p.silence();
});
test('a note with a slow end ends also where the mixer never gets ahead', async () => {
  const p = studio(), { send } = p, said = []; Object.defineProperty(p, 'send', { value: m => { said.push(m); if (said.length > 1 && m.next) setTimeout(() => send({ ...m, next: 480 }), 15); else send(m); } }); /* 10 ms of sound in 15 ms */
  const v = p.play('cornett', 60, { fall: .9 }); await until(() => v.of && v.of.reel.left < .05, 'it runs dry'); v.stop(); await sleep(.3); assert.ok(said.some(m => 'stop' in m), 'the mixer hears of the end');
});
/** All samples that the page has put into elements while the test ran, before they are packed. */
async function written(job) { const all = new Map(), { feed } = Reel.prototype; Reel.prototype.feed = function () { const { more } = this, l = all.get(this) ?? []; all.set(this, l); if (more) this.more = () => { const x = more(); if (x) l.push([this.end, x[0]]); return x; }; try { return feed.call(this); } finally { this.more = more; } }; try { await job(all); } finally { Reel.prototype.feed = feed; } return reel => { const x = new Float32Array(reel.end); for (const [at, out] of all.get(reel)) x.set(out, at); return x; }; }
test('a metronome in an element: each click is the same wave at its exact sample, also when the tempo changes while it runs', async () => {
  const p = studio(), m = metronome(p, { bpm: 240, click: 'soft', meter: '4/4' }); let reel; const wave = await written(async all => { await m.start(); [reel] = all.keys(); await sleep(1.6); await m.change({ bpm: 300 }); await sleep(1.4); m.stop(); await until(() => !sounding().length, 'it is silent'); }), x = wave(reel), { first, beat } = await clicks(p, 'soft'), starts = [];
  for (let i = 0; i < x.length; i++) if (x[i]) { const c = [first, beat].map(c => c.data[0]).find(d => d.slice(0, 3000).every((v, k) => Math.abs((x[i - 1 + k] ?? v) - v) < 1e-7)); assert.ok(c || i + 6000 > x.length, `the sound at ${i} is no whole click`); starts.push(i); i += 5900; }
  const gaps = starts.slice(1).map((v, i) => v - starts[i]), k = gaps.findIndex(g => g < 11990); assert.ok(k >= 3 && gaps.length - k > 4, `${gaps}`); for (const g of gaps.slice(0, k)) assert.ok(Math.abs(g - 12000) <= 1, `${gaps}`); for (const g of gaps.slice(k + 1)) assert.ok(Math.abs(g - 9600) <= 1, `${gaps}`); assert.ok(gaps[k] > 9599, `${gaps}`);
});
test('somebody conducts through an element: it runs before the first beat, each part goes on where the last one ended, and one hears of a part that is late', async () => {
  const p = studio(), late = [], flow = p.flow({ late: s => s > 0 && late.push(s), gone() {} }), part = [new Float32Array(3840), new Float32Array(3840)]; await flow.ready; const [reel] = p.tones, was = reel.now /* a busy computer can wait here */, at = flow.begin(flow.lead[0]); assert.ok(at >= was + flow.lead[0] - .005 && at <= reel.now + flow.lead[0] + .05, 'the mixer has all of its time for the first part too');
  for (let i = 0; i < 4; i++) flow.add(part); assert.equal(reel.end, Math.round(at * 48000) + 4 * 3840); assert.equal(late.length, 0); await until(() => reel.left < Reel.near - .15, 'the next part is late'); const left = reel.left; flow.add(part); const then = reel.left - .08; assert.equal(late.length, 1); assert.ok(late[0] >= Reel.near - .05 - left && late[0] <= Reel.near - .05 - then, `${late} with ${left} to ${then} seconds left`); flow.stop(); assert.ok(!reel.over, 'the end needs more than there is'); flow.add(part); assert.ok(reel.over, 'so it takes one more part'); await until(() => !sounding().length && !p.tones.size, 'then it is silent');
});
test('a phrase that was planned ends at once, and what comes too late leaves nothing behind', async () => {
  const p = studio(), l = [0, 1, 2].map(at => p.play('cornett', 60, { at, dur: .9 })); await until(() => l[0].of, 'the phrase sounds'); for (const v of l) v.stop(); await over(...l); assert.equal(sounding().length, 0);
  const { mix } = p; p.mix = async (...a) => { const take = await mix.apply(p, a); await sleep(.5); return take; }; const v = p.play('cornett', 62); await sleep(.05); v.stop(); await until(() => p.count > 1 && !p.takes.size, 'the take is gone'); assert.equal(sounding().length, 0);
});
test('a slow end does not wait for a mixer whose answer nobody takes', async () => {
  const p = studio(), v = p.play('cornett', 60, { fall: .9 }); await until(() => v.of, 'it begins'); const take = v.of; take.asked = true; v.until = .1; const end = take.let().then(() => true); take.reel.el.cut(); assert.ok(await Promise.race([end, sleep(.3)]));
});
test('a recording that comes later than the piece is left for the player', async () => {
  const p = studio(), late = { id: 'cello', note: 48, at: 0, dur: 1, force: .5 }, here = { ...late, id: 'viol' }, rest = [late, here], reel = await p.reel({ rest, notes: [], used: new Map(), others: [] }, new Map([['cello', { files: { 48: 'c.mp3' } }], ['viol', { files: { list: [] } }]])); assert.deepEqual(rest, [late]); reel.halt();
});
test('a piece that begins again waits until the last one has faded', async () => {
  const p = studio(), show = () => perform([{ voice: 0, id: 'cornett', note: 60, start: 0, dur: 9, force: .5 }], p), begins = async was => { await until(() => p.last !== was && p.last?.time > .05, 'it begins'); return p.last; };
  const a = show(), one = await begins(); assert.equal(one.rest, 0); a.stop(); const b = show(); await begins(one); assert.ok(one.quiet || one.rest < .2, `the last one sounds for ${one.rest} s more`); b.stop(); await until(() => !sounding().length, 'it is silent');
});
test('a browser whose store is full gets the rest later, and nothing is lost', async () => {
  const reel = new Reel(48000), side = new Float32Array(480); await sleep(.05); MediaSource.full = true; for (let i = 0; i < 3; i++) reel.add([side, side]); reel.finish(); await sleep(.1); assert.equal(reel.el.got, 0); assert.equal(reel.media.readyState, 'open'); MediaSource.full = false; await until(() => reel.media.readyState === 'ended', 'all of it is handed over'); assert.equal(reel.el.got, 3 * 480);
});
test('all sounds of the page ended in their samples: no element was stopped or got another volume while it sounded', () => assert.equal(crackles, 0));
