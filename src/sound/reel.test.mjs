// node --test src/sound/reel.test.mjs   An element whose clock the test moves, and that gives back the samples that it got. It is as strict as Firefox on a phone: what it has it plays, and a pause or another volume while it sounds is a crackle.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Ear } from './clock.js'; import { onward, Reel } from './reel.js'; import { lateness } from './way.js';
const R = 48000, F = 480, near = (a, b, d, what = '') => assert.ok(Math.abs(a - b) <= d, `${what} ${a} is not ${b}`), wave = (n, from = 0) => Float32Array.from({ length: n }, (_, i) => .5 * Math.sin((from + i) * .03));
/** The samples of the left side in a piece from flac.js: each frame has a head of 7 bytes and its number, and keeps the samples as they are. */
const unpack = x => { const v = new DataView(x.buffer), out = []; let at = v.getUint32(0) + 8; while (at < x.length) { const n = x[at + 4] < 0x80 ? 1 : Math.clz32(~(x[at + 4] << 24)), from = at + 8 + n; for (let i = 0; i < F; i++) { const o = from + 3 * i; out.push((v.getInt8(o) << 16 | x[o + 1] << 8 | x[o + 2]) / 8388607); } at = from + 3 * F + 1 + 3 * F + 2; } return out; };
/** The pieces that came at once, without the beginning of the stream. */
const pieces = x => { const v = new DataView(x.buffer), out = []; for (let at = 0; at < x.length;) { let n = v.getUint32(at); if (v.getUint32(at + 4) === 0x6d6f6f66 /* moof, and behind it its samples */) out.push(x.slice(at, at + (n += v.getUint32(at + n)))); at += n; } return out; };
/** run(seconds): time goes by, in pictures of 10 ms. el.got: what one hears, sample by sample. hole: seconds that the sound stands still. */
function studio(t) {
  let now = 1000; const all = []; t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); t.mock.method(performance, 'now', () => now); Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }); t.after(() => { Reel.near = NEAR; });
  globalThis.Audio = class extends EventTarget {
    constructor() { super(); Object.assign(this, { paused: true, ended: false, got: [], lost: 0, crackles: 0, loud: 1 }); all.push(this); } get sounds() { return !this.paused && this.currentTime > 0 && Math.abs(this.got[Math.round(this.currentTime * R)] ?? 0) > 1e-4; }
    /** The second that one hears. */ get heard() { return (now - this.from - 60) / 1000 - this.lost; }
    /** Audio.late: seconds. Then the clock is that of Firefox on Android, as measured and as read in its source. In its first tenth of a second and after the last samples have been handed over it tells what the mixer of the phone has taken, and that is ahead of the ear. In between it is late. */
    get phone() { const h = Math.floor((now - this.from - 60) / 40) * .04 - this.lost, end = this.got.length / R; return (this.said = h + this.lost < 0 ? 0 : Math.max(this.said ?? 0, .08, h > end - .28 && this.reel.media.readyState === 'ended' ? Math.min(end, h + .1) : h - Audio.late)); }
    get currentTime() { if (Audio.late && this.from != null) return this.phone; return this.from == null ? 0 : Math.min(this.got.length / R, Math.max(0, Math.floor(((this.paused ? this.stopped : now) - this.from - 60) / 40) * .04 - this.lost)); } /* it begins after 60 ms, and its clock has steps of 40 ms */ get volume() { return this.loud; } set volume(v) { if (this.sounds) this.crackles++; this.loud = v; }
    async play() { this.paused = false; this.from ??= now; } pause() { if (this.paused) return; if (this.sounds) this.crackles++; this.stopped = now; this.paused = true; this.dispatchEvent(new Event('pause')); } removeAttribute() { this.src = ''; } load() {}
  };
  globalThis.MediaSource = class extends EventTarget { static isTypeSupported() { return true; } constructor() { super(); this.readyState = 'open'; const el = all.at(-1); this.el = el; setTimeout(() => this.dispatchEvent(new Event('sourceopen')), 0); }
    addSourceBuffer() { const b = new EventTarget(), { el } = this; return Object.assign(b, { updating: false, appendBuffer: x => { assert.ok(!b.updating, 'one piece at a time'); assert.ok(el.begun ||= new DataView(x.buffer).getUint32(4) === 0x66747970 /* ftyp */, 'the head of the stream comes first'); el.got.push(...pieces(x).flatMap(unpack)); b.updating = true; setTimeout(() => { b.updating = false; b.dispatchEvent(new Event('updateend')); }, MediaSource.slow ?? 0); } }); } endOfStream() { this.readyState = 'ended'; } };
  const run = secs => { for (let k = 0; k < Math.round(secs * 100); k++) { now += 10; t.mock.timers.tick(10); for (const el of all) if (!el.ended && !el.paused && el.src !== '' && el.got.length && el.currentTime >= el.got.length / R) { assert.ok(el.reel.over, 'the element runs dry'); el.ended = true; el.dispatchEvent(new Event('ended')); } } };
  const reel = o => { const r = new Reel(R, o); r.el.reel = r; r.ends = 0; r.done = () => r.ends++; return r; }; return { run, reel, stand: secs => { now += 1000 * secs; }, get now() { return now; } };
}
const NEAR = Reel.near, add = (reel, secs) => { const x = wave(secs * R, reel.end); reel.add([x, x]); };

test('a sound that ends goes on with the same samples, fades to nothing and runs out, soon after the order and without a crackle', t => {
  const { run, reel } = studio(t), r = reel(); for (let i = 0; i < 100; i++) add(r, .05 + 1 / R); r.play(); run(1); const { got } = r.el; assert.ok(got.length < 1.4 * R, `the element has only what comes next: ${got.length / R} s`); const from = got.length, heard = r.now; r.close(.05); run(.01); const all = wave(got.length);
  for (let i = 0; i < from; i++) near(got[i], all[i], 1e-6, i); for (let i = from; i < got.length; i++) { near(got[i], all[i] * Math.max(0, .5 + .5 * Math.cos(Math.PI * Math.min(1, (i - from) / (.05 * R)))), 1e-6, i); } assert.ok(got.slice(-.1 * R).every(v => !v), 'it ends in silence'); assert.ok((from + .05 * R) / R - heard < Reel.ready + .1); near(r.rest, (from + .05 * R) / R - r.now, 1e-9);
  assert.equal(r.ends, 0); r.close(); r.finish(); run(1); assert.equal(r.ends, 1); assert.ok(r.quiet); assert.equal(r.el.crackles, 0); assert.ok(!r.el.paused);
});
test('the end can wait for a moment, and samples that are still being made come into it', t => {
  const { run, reel } = studio(t), r = reel(); add(r, .6); r.play(); run(.2); r.close(.1, .8); run(.01); assert.equal(r.el.got.length, .6 * R); add(r, .2); add(r, .2); run(.01); const { got } = r.el; near(got.findLastIndex(v => v) / R, .9, .001); near(got[.8 * R - 5], wave(1, .8 * R - 5)[0], 1e-6); run(2); assert.equal(r.ends, 1); assert.equal(r.el.crackles, 0);
});
test('an end whose samples never come is made of the last ones: no step, no crackle, and silent as soon as the others', t => {
  const { run, reel } = studio(t); for (const more of [0, .02]) { /* and also when only a part of them is here */ const r = reel(); for (let i = 0; i < 5; i++) add(r, .08); r.play(); run(.15); if (more) { add(r, more); r.held.length || assert.fail('the element has all of it'); } else assert.equal(r.given, r.end); const from = r.end; r.close(); run(1); assert.equal(r.ends, 1); assert.equal(r.el.crackles, 0);
    const { got } = r.el, last = got.findLastIndex(v => Math.abs(v) > 1e-4), all = wave(got.length); assert.ok(last > from && last < from + .06 * R, `${(last - from) / R} s behind what was there`); for (let i = 1; i < got.length; i++) assert.ok(Math.abs(got[i] - got[i - 1]) < .0165, `a step at ${i}, and ${from} was the end`); assert.ok(got.slice(from, from + 480).every((v, i) => Math.abs(v) <= Math.abs(all[from + i]) + .03), 'it goes on as before'); }
  assert.equal(onward([wave(2000), wave(2000)], 1900), null, 'too little to go on with');
});
test('another loudness is in the samples: it comes soon and without a step, and the volume of the element stays', t => {
  const { run, reel } = studio(t), r = reel({ early: true }); r.room = 1.5; add(r, 6); r.volume = .4; near(r.el.volume, .4, 1e-9); r.play(); run(1); const a = r.el.got.length; r.volume = .1; run(1); const b = r.el.got.length; r.volume = .9; run(2); const { got } = r.el, all = wave(got.length), g = i => got[i] / all[i], loud = k => { let i = k; while (Math.abs(all[i]) < .4) i++; return g(i); };
  near(loud(a - 300), 1, 1e-5); near(loud(a + .1 * R), .25, .01); near(loud(b - 300), .25, 1e-3); near(loud(got.length - 400), 1.5, .01, 'no louder than there is room'); for (let i = 1; i < got.length; i++) if (Math.abs(all[i]) > .1 && Math.abs(all[i - 1]) > .1) assert.ok(Math.abs(g(i) - g(i - 1)) < .002, `${i}`); assert.equal(r.el.crackles, 0); near(r.el.volume, .4, 1e-9);
});
test('who makes the sound while it plays is asked only for what must be ready, and once it is silent nobody asks any more', t => {
  const { run, reel } = studio(t), r = reel({ whole: false }); let made = 0, stop = Infinity; r.more = () => { if (made >= stop) return null; const x = wave(960, made); made += 960; return [x, x]; }; r.play(); for (let k = 0; k < 50; k++) { run(.05); if (r.runs) near(made / R - r.now, Reel.ready, .1); } stop = made; run(2); assert.equal(r.ends, 1); assert.equal(made, stop); assert.equal(r.el.crackles, 0);
});
test('a page that stood still has more ready for some seconds, and a device whose sound has holes always', t => {
  const { run, reel, stand } = studio(t), r = reel(); add(r, 60); r.play(); run(2); near(Reel.ready, NEAR, 1e-9); stand(.25); run(.1); near(Reel.ready, NEAR + .15, .03); run(12); near(Reel.ready, NEAR, 1e-9); assert.equal(Reel.near, NEAR); r.el.lost += .1; run(2); near(Reel.near, NEAR + .1, 1e-9); run(5); near(Reel.near, NEAR + .1, 1e-9); r.close(); run(2);
});
test('after a page that stood still the element has all of it again at once, also when the page gets its turn seldom', t => {
  const { run, reel, stand } = studio(t), r = reel(); add(r, 9); r.play(); run(1); t.after(() => { delete MediaSource.slow; }); MediaSource.slow = 90; stand(NEAR - .1); run(.12); near(r.el.got.length / R - r.now, Reel.ready, .1); assert.equal(r.el.crackles, 0);
});
test('what nobody has heard ends at once, and what the phone has ended cannot begin again', t => {
  const { run, reel } = studio(t), r = reel(); add(r, 1); r.close(); assert.equal(r.ends, 1); const p = reel(); let cut = 0; p.cut = () => cut++; add(p, 3); p.play(); run(1); p.el.pause(); assert.equal(cut, 1); assert.equal(p.ends, 1); p.close(); run(1); assert.equal(p.ends, 1); assert.equal(p.el.src, '');
});
test('a sound that is one file begins when all of it is there, and ends when it is told to', t => { const { run, reel } = studio(t), r = reel({ whole: true }); r.play(); add(r, 1); assert.ok(r.el.paused); r.finish(); assert.ok(!r.el.paused); run(.3); r.close(); assert.equal(r.ends, 1); assert.ok(r.el.paused); });
test('Firefox on Android tells the time of an element late, and jumps ahead at both ends: what one sees stays with what one hears', t => {
  const { run, reel, stand } = studio(t), put = lateness('Mozilla/5.0 (Android 17; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0'); t.after(() => { delete Audio.late; });
  /** What happens after two seconds, and the seconds until the clock must be right again. The sound of a device that runs dry stands still. */
  const all = { nothing: [() => {}, 0], 'the page stands still': [() => stand(.8), .05], 'nobody sees the page': [() => run(1.5), .05], 'the device runs dry for a moment': [r => { for (let i = 0; i < 10; i++) { r.el.lost += .01; run(.01); } }, .3], 'the device runs dry': [r => { for (let i = 0; i < 40; i++) { r.el.lost += .01; run(.01); } }, .3] };
  for (const late of [.049, .065, .09]) for (const [what, [happens, calm]] of Object.entries(all)) {
    Audio.late = late; const r = reel({ spare: .7, after: .4 }), ear = new Ear(r.clock, -put); add(r, 4); r.finish(); r.play(); let was = -Infinity, done = false, free = 0, n = 0;
    while (r.el.from == null || r.el.heard < 4) { run(.01); const h = r.el.heard, sees = ear.at(); if (sees > 0 && h < 2) { assert.ok(sees >= was, `${late}, second ${h}: the picture goes back`); was = sees; } if (h >= .5 && h > free) { near(sees, h, .03, `${what}, ${late}:`); n++; } if (h > 2 && !done) { done = true; happens(r); free = r.el.heard + calm; } }
    assert.ok(n > 150); assert.ok(!r.quiet, 'the element ends only when nothing sounds any more'); run(1); assert.equal(r.ends, 1); assert.equal(r.el.crackles, 0); near(r.el.got.length, 4.4 * R, 1); assert.ok(r.el.got.slice(4 * R).every(v => !v)); Reel.near = NEAR;
  }
});
test('a sound with silence before it: it begins with the head of its stream, and a new end takes the place of the old one from the sample on that the page says', t => {
  const { run, reel } = studio(t), r = reel({ before: 960 }), one = new Float32Array(R).fill(.25), two = new Float32Array(R).fill(-.25); r.put([one, one], 0); r.put([one, one], R); r.finish(); run(.2); r.play(); run(.4); assert.ok(r.can); const at = Math.round(1.7 * R); assert.ok(r.ahead < 1.6); r.put([two, two], at); r.finish(); run(4); const { got } = r.el; assert.ok(r.el.ended && r.el.crackles === 0);
  assert.ok(got.slice(0, 960).every(v => v === 0)); assert.ok(got.slice(960, 960 + at).every(v => Math.abs(v - .25) < 1e-6)); assert.ok(got.slice(960 + at, 960 + at + R).every(v => Math.abs(v + .25) < 1e-6)); assert.ok(got.slice(960 + at + R).every(v => v === 0)); assert.ok(!r.can);
});
