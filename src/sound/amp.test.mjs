// node --test src/sound/amp.test.mjs   The amplifier of the harmonica: the same samples in the worker and in node.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Amp, BREATH, held } from './amp.js'; import { padded } from './sinc.js'; import { Pitched, Tape } from './tape.js';
const R = 48000, near = (a, b, d, what = '') => assert.ok(Math.abs(a - b) <= d, `${what} ${a} is not ${b}`), db = v => 20 * Math.log10(v + 1e-12), rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
const same = (a, b) => assert.ok(a.length === b.length && a.every((v, i) => v === b[i]), `the samples differ from ${a.findIndex((v, i) => v !== b[i])} on`);
const through = (f, secs = 1, open = 0, amp = new Amp(R)) => { const out = new Float64Array(Math.round(secs * R / 256) * 256); for (let i = 0; i < out.length; i += 256) out.set(amp.block(Float64Array.from({ length: 256 }, (_, k) => f((i + k) / R)), open), i); return out; }, tone = (hz, gain) => t => gain * Math.sin(2 * Math.PI * hz * t);
/** The strength of one frequency in the last half second, in dB. hz: a whole number of waves must fit, so even numbers only. */
const at = (x, hz) => { let a = 0, b = 0; const n = R / 2, from = x.length - n; for (let i = 0; i < n; i++) { a += x[from + i] * Math.cos(2 * Math.PI * hz * i / R); b += x[from + i] * Math.sin(2 * Math.PI * hz * i / R); } return db(2 * Math.hypot(a, b) / n); };

test('a soft breath stays clear, and a hard one growls', () => { const grit = gain => { const x = through(tone(440, gain)); return Math.max(...[2, 3, 4, 5].map(k => at(x, 440 * k))) - at(x, 440); }; assert.ok(grit(.001) < -30, `${grit(.001)}`); assert.ok(grit(.07) > -20, `${grit(.07)}`); });
test('what the tube adds above the hearing does not come back as a wrong tone', () => { for (const hz of [614, 1046, 2094]) for (const gain of [.07, .2]) { const x = through(tone(hz, gain)), all = db(rms(x.slice(-R / 2))); let wrong = -200; for (let k = 2; k < 90; k++) { const f = Math.abs(k * hz - R * Math.round(k * hz / R)); if (k * hz > R / 2 && f % hz && f < 20000) wrong = Math.max(wrong, at(x, f)); } assert.ok(wrong - all < -60, `${hz} Hz at ${gain}: ${wrong - all}`); } });
test('the loudspeaker lets nothing through that is sharp', () => { const x = through(tone(1000, .2)); assert.ok(at(x, 9000) - at(x, 1000) < -38, `${at(x, 9000) - at(x, 1000)}`); });
test('the echo comes once more after .118 s, and then it is nearly over', () => { const x = through(t => (t < .03 ? tone(900, .05)(t) : 0), .5), part = (a, b) => db(rms(x.slice(a * R, b * R))); near(part(.123, .145) - part(.005, .027), -14, 4); assert.ok(part(.06, .11) < -60); assert.ok(part(.24, .265) < part(.123, .145) - 12); });
test('hands that open let the high and the low tones out', () => { const many = t => [330, 660, 990, 1320, 1980, 2640, 3300].reduce((s, hz) => s + tone(hz, .0004)(t), 0), ring = x => at(x, 990) - at(x, 2640); assert.ok(ring(through(many)) > ring(through(many, 1, 1)) + 12); });
test('after the last note it gets silent, and it does not slow the processor down with numbers that are nearly zero', () => { const amp = new Amp(R); through(tone(440, .1), .5, 0, amp); const x = through(() => 0, 2, 0, amp); assert.ok(x.slice(-R).every(v => Math.abs(v) < 1e-7)); for (const c of [amp.closed, amp.cone, amp.box, amp.far]) for (const f of c.all) for (const v of f.slice(5)) assert.ok(!v || Math.abs(v) >= 1e-60, `${v}`); });
test('a copy goes on as the first one does', () => { const a = new Amp(R); through(tone(440, .1), .5, .3, a); const b = a.copy(), f = tone(550, .1); same(through(f, .3, 1, b), through(f, .3, 1, a)); });
test('the tube holds the loudness: 12 dB less breath is only some dB softer, and held() knows it', () => { const loud = d => [330, 392, 524, 660, 784].reduce((s, hz) => s + db(rms(through(t => [1, .9, .8, .5, .3].reduce((s, g, k) => s + tone(hz * (k + 1), .025 * g * BREATH * 10 ** (d / 20))(t), 0), .5).slice(-R / 4))) / 5, 0); for (const d of [-12, -6, 6]) near(loud(d) - loud(0), held(d), 2, d); });

const sound = hz => new Pitched(padded(Float32Array.from({ length: R }, (_, i) => .15 * Math.sin(2 * Math.PI * hz * i / R))), 1), play = (notes, o = {}, n = R) => { const t = new Tape(R, o); for (const x of notes) t.add({ at: 0, ...x }); return t.next(n); };
test('two notes of one player go through one tube: it adds tones that neither of them has', () => {
  const two = who => play([{ sound: sound(440), amp: { who: 0, level: 1 } }, { sound: sound(660), amp: { who, level: 1 } }])[0]; /* 220 Hz is the difference, a bass that nobody plays */ assert.ok(at(two(0), 220) > at(two(1), 220) + 25, `${at(two(0), 220)} ${at(two(1), 220)}`);
});
test('the amplifier has a seat, and its level does not change the sound of the tube', () => {
  const [l, r] = play([{ sound: sound(440), pan: .5, amp: { who: 0, level: .5 } }]), [m] = play([{ sound: sound(440), amp: { who: 0, level: 1 } }]); assert.ok(rms(r) > 1.5 * rms(l)); near(l.reduce((s, v) => s + v * v, 0) + r.reduce((s, v) => s + v * v, 0), 2 * .25 * m.reduce((s, v) => s + v * v, 0), 1); near(at(l, 1320) - at(l, 440), at(m, 1320) - at(m, 440), .01);
});
test('who plays without an amplifier sounds the same, sample by sample, when another one has one', () => {
  const plain = { sound: sound(523), gain: .3, pan: -.2, wet: .5, tone: 3000, rise: 300, end: 20000, fall: 3000 }, t = (...l) => play(l, { room: 'studio' }), [a] = t(plain), [b] = t(plain, { sound: sound(440), gain: 0, amp: { who: 1, level: 1 } }); same(a, b);
});
test('a tape with an amplifier goes back and is the same again, and it ends', () => {
  const t = new Tape(R); t.add({ at: 1000, sound: sound(440), amp: { who: 0, level: 1, hands: [[0, 0], [9000, 1]] }, end: 30000, fall: 2000 }); t.next(5120); const kept = t.copy(), one = t.next(40960); kept.again().next(40960).forEach((x, i) => same(x, one[i])); for (let k = 0; k < 20 && !t.quiet; k++) t.next(R / 2); assert.ok(t.quiet);
});
