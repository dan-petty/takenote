// node --test src/sound/by-file.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
const wait = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => { const t = wait(f, ms, ...a); if (ms > 5000) t.unref(); return t; }; // the mixer stays for a minute without work, but the test does not have to
/** Elements whose clock runs with the page, and that keep the pieces they get. There is no AudioContext at all: a player that asks for one fails here. */
const made = []; globalThis.Audio = class extends EventTarget {
  constructor() { super(); Object.assign(this, { paused: true, ended: false, volume: 1, got: 0, src: '' }); made.push(this); }
  get currentTime() { const t = this.from ? (this.paused ? this.stopped : performance.now() - this.from) / 1000 : 0; return Audio.step ? Math.floor(t / Audio.step) * Audio.step : t; }
  async play() { this.paused = false; this.from = performance.now(); } pause() { if (this.paused) return; this.stopped = performance.now() - this.from; this.paused = true; this.dispatchEvent(new Event('pause')); } removeAttribute() { this.src = ''; } load() {}
};
globalThis.MediaSource = class extends EventTarget {
  static isTypeSupported() { return true; } constructor() { super(); this.readyState = 'open'; setTimeout(() => this.dispatchEvent(new Event('sourceopen'))); }
  addSourceBuffer() { const b = new EventTarget(); return Object.assign(b, { updating: false, appendBuffer: () => { assert.ok(!b.updating, 'one piece at a time'); if (MediaSource.full) throw new DOMException('full', 'QuotaExceededError'); b.updating = true; setTimeout(() => { b.updating = false; b.dispatchEvent(new Event('updateend')); }); } }); } endOfStream() { this.readyState = 'ended'; }
}; globalThis.OfflineAudioContext = class { sampleRate = 48000; }; URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
const { FilePlayer } = await import('./by-file.js'), { Reel } = await import('./reel.js'), { metronome } = await import('./metronome.js'), { clicks } = await import('./click.js'), sleep = s => new Promise(r => setTimeout(r, 1000 * s)), until = async (ok, what) => { for (let i = 0; i < 2000 && !ok(); i++) await sleep(.01); assert.ok(ok(), what); };
const items = { lute: { recipe: 'plucked', with: { open: [43, 48, 53, 57, 62, 67], mm: 690, made: 'gut', place: 105 } }, cornett: { recipe: 'lips', with: { fall: [17, 11.5], flat: [450, 950] } } }, studio = () => { made.length = 0; return new FilePlayer(async () => ({ items })); }, sounding = () => made.filter(e => !e.paused);

test('notes that begin together are one element, and a key that goes up ends only its own', async () => {
  const p = studio(), chord = [60, 64, 67].map(n => p.play('cornett', n)); await until(() => sounding().length === 1, 'the chord sounds'); const one = sounding()[0], v = p.play('cornett', 72); await until(() => sounding().length === 2, 'and one note more');
  chord[0].stop(); await sleep(.2); assert.ok(!one.paused, 'two keys of the chord are still down'); chord[1].stop(); chord[2].stop(); await until(() => one.paused, 'the chord is over'); assert.ok(chord.every(v => v.ended)); assert.equal(sounding().length, 1); assert.ok(!v.ended); p.silence(); assert.equal(sounding().length, 0); assert.ok(v.ended);
});
test('a short touch sounds as long as the key was down, and a note that waits needs no mixer', async () => {
  const p = studio(); await p.expect('cornett', [60, 62]); assert.equal(made.length, 2); const mix = p.mixer, seen = []; p.mixer = mix.then(send => (m, over) => { seen.push(m); return send(m, over); }); const v = p.play('cornett', 60); await sleep(.15); v.stop(); await until(() => v.ended, 'it ends'); const el = made.find(e => e.from); assert.ok(el.currentTime > .14 && el.currentTime < .6, `${el.currentTime} s`); assert.ok(!seen.some(m => m.notes));
  await until(() => made.length === 3, 'the same note waits again'); p.silence();
});
test('a tone of a scale of its own waits for its key like each other, and it sounds at its own pitch', async () => {
  const p = studio(), low = { note: 62, bend: -.4 }, seen = [], parts = p.parts.bind(p); p.parts = async (s, n) => { const l = await parts(s, n); seen.push(...l.map(q => q.more.hz)); return l; }; await p.expect('cornett', [low, 62]); assert.equal(made.length, 2, 'the two pitches of one key are two sounds'); assert.ok(Math.abs(seen[0] - 440 * 2 ** ((61.6 - 69) / 12)) < 1e-6);
  const [el] = made, v = p.play('cornett', 62, { bend: -.4 }); await sleep(.01); assert.ok(!el.paused, 'its element was there'); await until(() => made.length === 3, 'the same tone waits again'); assert.ok(p.first.has('cornett 62 -0.4 ')); p.silence(); assert.ok(v.ended);
});
test('an answer that was expected begins at once, ends by itself after its length, and waits again', async () => {
  const p = studio(), o = { dur: .3, force: .75 }; await p.expect('cornett', [60], o); const [el] = made, v = p.play('cornett', 60, o); await sleep(.005); assert.ok(!el.paused, 'its element was there'); assert.equal(sounding().length, 1); const { tops } = v.of; assert.ok(tops[1] > .02 && tops.length > 10 && tops.slice(7).every(t => t < .001), `${tops}`);
  await until(() => made.length === 2, 'the same answer waits again'); p.play('cornett', 60, { ...o, dur: .6 }); await until(() => made.length === 3, 'another length is another sound'); p.silence();
});
test('the age of a note grows evenly, also where the clock of an element moves in steps', async () => {
  Audio.step = .04; try { const p = studio(), v = p.play('cornett', 60); await until(() => v.since > .1, 'it sounds'); const off = []; for (let i = 0; i < 60; i++) { off.push(v.since - performance.now() / 1000); await sleep(.005); } v.stop(); assert.ok(Math.max(...off) - Math.min(...off) < .015, `${Math.max(...off) - Math.min(...off)}`); } finally { Audio.step = 0; }
});
test('there are never more than 12 elements that sound, and the first one makes room', async () => { const p = studio(); await p.expect('cornett', [60]); const all = []; for (let i = 0; i < 14; i++) { all.push(p.play('cornett', 60)); await until(() => all[i].of, 'it has its element'); } assert.equal(sounding().length, 12); assert.ok(all[0].ended && all[1].ended && !all[2].ended); p.silence(); });
test('the phone ends the music: the page hears of it, and nothing can begin the element again', async () => {
  const p = studio(), tape = await p.ahead([60, 62, 64].map((note, i) => ({ id: 'lute', note, force: .7, at: i, dur: 1, voice: 0, place: { pan: 0, far: .2, players: 1, spread: 0 } })), { room: 'chamber' }); let cut = 0; tape.reel.cut = () => cut++; const clock = p.wake(), t = clock.currentTime; tape.start(t + .1); await sleep(.4); const [el] = sounding(), heard = el.currentTime - .2 /* silence before the piece */; assert.ok(Math.abs(clock.currentTime - t - .1 - heard) < .1, 'the clock goes on from the time of the page');
  el.pause(); assert.equal(cut, 1); tape.stop(); assert.equal(cut, 1); await sleep(.5); assert.equal(tape.reel.el.src, '');
});
test('a held note of a synthesizer is made only for a second, and it goes on as long as the key is down, also the second time', async () => {
  const p = studio(), made = secs => [Float32Array.from({ length: secs * 48000 }, (_, i) => .3 * Math.sin(i * .05))]; p.note = async () => [{ at: 0, end: null, data: made(1)[0], step: 1, gain: 1, rise: 0, fall: 2400, other: async secs => made(secs) }];
  await p.expect('cornett', [60]); for (let i = 0; i < 2; i++) { const v = p.play('cornett', 60); await until(() => v.of, 'it begins'); await sleep(1.6); assert.ok(!v.of.reel.over, `it still has sound, time ${i + 1}`); assert.ok(v.of.reel.end > 1.9 * 48000); v.stop(); await until(() => v.ended && p.first.size, 'and it waits again'); }
});
test('a note that should go away slowly fades in its element, also a lute that would ring on', async () => {
  const p = studio(); for (const id of ['cornett', 'lute']) { const v = p.play(id, 60, { rise: .1, fall: .9 }); await until(() => v.of, 'it begins'); const el = v.of.reel.el; await sleep(.4); v.stop(); await sleep(.2); assert.ok(!el.paused, `${id} still fades`); await until(() => v.ended || v.of.reel.over, `${id} ends`); assert.ok(v.of.reel.end < 2.2 * 48000, `${id}: ${v.of.reel.end}`); } p.silence();
});
/** All samples that the page has put into elements while the test ran, before they are packed. */
async function written(job) { const all = new Map(), add = Reel.prototype.add; Reel.prototype.add = function (out, n) { const l = all.get(this) ?? []; l.push([this.end, out]); all.set(this, l); return add.call(this, out, n); }; try { await job(all); } finally { Reel.prototype.add = add; } return reel => { const x = new Float32Array(reel.end); for (const [at, out] of all.get(reel)) x.set(out[0], at); return x; }; }
test('a metronome in an element: each click is the same wave at its exact sample, also when the tempo changes while it runs', async () => {
  const p = studio(), m = metronome(p, { bpm: 240, click: 'soft', meter: '4/4' }); let reel; const wave = await written(async all => { await m.start(); [reel] = all.keys(); await sleep(1.6); await m.change({ bpm: 300 }); await sleep(1.4); m.stop(); assert.equal(sounding().length, 0); }), x = wave(reel), { first, beat } = await clicks(p, 'soft'), starts = [];
  for (let i = 0; i < x.length; i++) if (x[i]) { const c = [first, beat].map(c => c.data[0]).find(d => d.slice(0, 3000).every((v, k) => Math.abs((x[i - 1 + k] ?? v) - v) < 1e-7)); assert.ok(c || i + 6000 > x.length, `the sound at ${i} is no whole click`); starts.push(i); i += 5900; }
  const gaps = starts.slice(1).map((v, i) => v - starts[i]), k = gaps.findIndex(g => g < 11990); assert.ok(k >= 3 && gaps.length - k > 4, `${gaps}`); for (const g of gaps.slice(0, k)) assert.ok(Math.abs(g - 12000) <= 1, `${gaps}`); for (const g of gaps.slice(k + 1)) assert.ok(Math.abs(g - 9600) <= 1, `${gaps}`); assert.ok(gaps[k] > 9599, `${gaps}`);
});
test('somebody conducts through an element: it runs before the first beat, each part goes on where the last one ended, and one hears of a part that is late', async () => {
  const p = studio(), late = [], flow = p.flow({ late: s => late.push(s), gone() {} }), part = [new Float32Array(3840), new Float32Array(3840)]; await flow.ready; const at = flow.begin(); assert.ok(at > flow.clock.currentTime && at - flow.clock.currentTime <= flow.lead[0] + .03); assert.equal(Math.round(at * 48000) % flow.frame, 0);
  const [reel] = p.tones; for (let i = 0; i < 4; i++) flow.add(part, 0, 3840); assert.equal(reel.end, Math.round(at * 48000) + 4 * 3840); assert.equal(late.length, 0); await until(() => reel.left < .2, 'the next part is late'); flow.add(part, 0, 3840); flow.stop(); assert.equal(late.length, 1); assert.ok(late[0] > .1 && late[0] < .45); assert.equal(sounding().length, 0); assert.ok(!p.tones.size);
});
test('a phrase that was planned ends at once, and what comes too late leaves nothing behind', async () => {
  const p = studio(), l = [0, 1, 2].map(at => p.play('cornett', 60, { at, dur: .9 })); await until(() => l[0].of, 'the phrase sounds'); for (const v of l) v.stop(); assert.equal(sounding().length, 0); assert.ok(l.every(v => v.ended));
  const { mix } = p; p.mix = async (...a) => { const take = await mix.apply(p, a); await sleep(.5); return take; }; const v = p.play('cornett', 62); await sleep(.05); v.stop(); await until(() => p.count > 1 && !p.takes.size, 'the take is gone'); assert.equal(sounding().length, 0);
});
test('a slow end does not wait for a mixer whose answer nobody takes', async () => {
  const p = studio(), v = p.play('cornett', 60, { fall: .9 }); await until(() => v.of, 'it begins'); const take = v.of; take.asked = true; v.until = .1; const end = take.let().then(() => true); take.reel.halt(); assert.ok(await Promise.race([end, sleep(.3)]));
});
test('a recording that comes later than the piece is left for the player', async () => {
  const p = studio(), late = { id: 'cello', note: 48, at: 0, dur: 1, force: .5 }, here = { ...late, id: 'viol' }, rest = [late, here], reel = await p.reel({ rest, notes: [], used: new Map(), others: [] }, new Map([['cello', { files: { 48: 'c.mp3' } }], ['viol', { files: { list: [] } }]])); assert.deepEqual(rest, [late]); reel.halt();
});
test('a browser whose store is full gets the rest later, and nothing is lost', async () => {
  const reel = new Reel(48000), side = new Float32Array(480); await sleep(.05); MediaSource.full = true; for (let i = 0; i < 3; i++) reel.add([side, side], 480); reel.finish(); await sleep(.1); assert.equal(reel.line.length, 3); assert.equal(reel.media.readyState, 'open'); MediaSource.full = false; await until(() => reel.media.readyState === 'ended', 'all of it is handed over'); assert.equal(reel.line.length, 0);
});
test('a page that is too busy to fill an element in time keeps more ready from then on', async () => {
  const p = studio(), clicks = p.ticker(() => {}); clicks.go(); const [reel] = p.tones; await until(() => reel.time > 0, 'it runs'); for (const end = performance.now() + 1000 * (reel.left - .05); performance.now() < end;); await sleep(.1); assert.ok(reel.left > .85, `${reel.left} s`); clicks.stop();
});
