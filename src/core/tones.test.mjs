import test from 'node:test'; import assert from 'node:assert/strict';
import { BAR, hz, mode } from './music.js';
import { arch, blown, clipped, coneMode, high, hit, KETTLE, KILO, ladder, lesson, limits, partialsOf, passes, pipeFor, pipeHz, plank, pluck, shapeOf, skinHz, steady, string, stringLength, struck, sum, sung, swing, THINGS, throat, tops, trace, VOWELS, WAVES, WAYS, zeros } from './tones.js';
const close = (a, b, by, what = '') => assert.ok(Math.abs(a - b) <= by, `${what} ${a} is not ${b}`);

test('ten decibels more are twice as loud, and the way back is exact', () => { close(high(10 ** .5) / high(1), 2, 1e-9); for (const a of [.01, .3, 1]) close(swing(high(a)), a, 1e-9); });
test('a string: half the length is an octave, four times the pull too, and its length can be found', () => {
  const s = { length: .65, pull: 6.5 * KILO, gauge: 4e-4 }, a = string(s); close(string({ ...s, length: .325 }).hz / a.hz, 2, 1e-9); close(string({ ...s, pull: 4 * s.pull }).hz / a.hz, 2, 1e-9); close(stringLength(a.hz, s), .65, 1e-9); close(a.hz, 195.6, 1); assert.ok(a.ratio(8) > 8 && a.ratio(8) < 8.05); close(a.ratio(1), 1, 1e-12);
});
test('a pluck in the middle has no even partials, and one at a third no third one', () => { const p = pluck(.5); for (const k of [2, 4, 6, 8]) close(p[k - 1], 0, 1e-9); close(pluck(1 / 3)[2], 0, 1e-9); close(Math.abs(p[2]), 1 / 3, 1e-9); });
test('the plucked string begins as a corner', () => { const n = 40, a = pluck(.2, n), parts = a.map((v, i) => ({ ratio: i + 1, a: v / (i + 1), shape: shapeOf('string', i + 1) })), y = x => sum(parts, x, 0); close(y(.1) / y(.2), .5, .02); close(y(.6) / y(.2), .5, .02); const [lo, hi] = limits(parts, .2); close(hi, y(.2), 1e-6); assert.ok(lo < 0); });
test('pipes: a stopped one of the same length is an octave lower, and lengths can be found', () => { close(pipeHz(.6, 0, 'open') / pipeHz(.6, 0, 'closed'), 2, 1e-9); close(pipeHz(.6, .0095, 'open'), 280.67, .4); for (const e of ['open', 'closed']) close(pipeFor(pipeHz(.5, .02, e), .02, e), .5, 1e-9); });
test('the air of a cone rests at its tip and moves most at its end or near it', () => { for (const k of [1, 2, 5]) { close(coneMode(k, .0001), 0, .01); const max = Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(coneMode(k, (i + 1) / 200)))); close(max, 1, .02); assert.equal(zeros(x => coneMode(k, x + 1e-3)).length, k - 1); } });
test('a reed that is blown hard comes near a square wave', () => { const soft = clipped(.9), hard = clipped(12); close(soft[2], 0, 1e-3); close(hard[2], 1 / 3, .02); close(hard[4], .2, .03); for (const l of [soft, hard]) close(l[1], 0, 1e-6); assert.ok(blown(.9)[4] > blown(.1)[4]); });
test('a plain bar has the known tones and rests at 22.4 percent of its length', () => {
  const b = plank({ length: .3, thick: .004, speed: Math.sqrt(7e10 / 2700) }); close(b.hz[0], 233, 2, 'aluminum'); close(b.ratio[1], BAR[1] / BAR[0], .005); close(b.ratio[2], BAR[2] / BAR[0], .02); const [a, z] = b.still(1); close(a, .224, .002); close(z, .776, .002); assert.equal(b.still(3).length, 4); for (const x of [0, .2, .5]) close(b.shape(1, x), mode('bar', 1, x), .01);
});
test('an arch below the bar moves the second tone to four times the first one', () => { let d = 0; while (d < .9 && plank({ length: .35, thick: .02, depth: d, speed: 4600 }).ratio[1] < 4) d += .01; assert.ok(d > .3 && d < .8, `depth ${d}`); const flat = plank({ length: .35, thick: .02, speed: 4600 }), cut = plank({ length: .35, thick: .02, depth: d, speed: 4600 }); assert.ok(cut.hz[0] < flat.hz[0]); close(arch(.5, d), 1 - d, 1e-9); close(arch(0, d), 1, 1e-9); close(struck(flat, .5)[1], 0, 1e-6); });
test('a stroke in the middle of a drum moves only the round ways', () => { const h = hit(0); WAYS.forEach((w, i) => (w.m ? close(h[i], 0, 1e-9) : assert.ok(Math.abs(h[i]) > .1))); assert.ok(Math.abs(hit(.6)[1]) > .3); close(WAYS[1].ratio, 1.593, .001); close(skinHz(.18, 3000, .26), 228, 2); });
test('a plain tube of 17 cm has the resonances 515, 1544 and 2574 Hz, a little lower at an open end', () => { const t = tops(f => passes(Array(40).fill(4e-4), f)); [500, 1500, 2500].forEach((f, i) => close(t[i].hz, f, 40)); });
test('the vowels stand apart', () => {
  const F = v => tops(f => passes(throat(v), f), 2).map(t => t.hz), ee = F({ place: .72, gap: .0035, lips: .008 }), ah = F({ place: .28, gap: .0045, lips: .014 }), oo = F({ place: .6, gap: .005, lips: .0035 });
  assert.ok(ee[0] < 400 && ee[1] > 1800, `ee ${ee}`); assert.ok(ah[0] > 580 && ah[1] < 1400, `ah ${ah}`); assert.ok(oo[0] < 420 && oo[1] < 1200, `oo ${oo}`); assert.equal(Math.max(...sung(196, f => passes(throat({ place: .28, gap: .0045, lips: .014 }), f))), 1);
});
test('the ladder keeps the low, takes 24 dB for each octave and sings at its edge', () => { close(ladder(.01), 1, .01); close(20 * Math.log10(ladder(16) / ladder(8)), -24, .3); assert.ok(ladder(1, 3.6) > 2 * ladder(.05, 3.6)); close(WAVES.square(4), 0, 0); });
test('a recording shows its partials where they are', () => {
  const rate = 44100, f = 220, real = [[1, 1], [2.02, .5], [3, .2], [5.4, .1]], data = Float32Array.from({ length: 40000 }, (_, i) => real.reduce((s, [r, a]) => s + a * Math.sin(2 * Math.PI * f * r * i / rate + r), 0)), p = partialsOf(data, rate, f); assert.equal(p.length, 4); p.forEach((q, i) => { close(q.ratio, real[i][0], .004); close(q.a, real[i][1], .02); }); const [a] = trace(data, rate, 220, [.3]); close(a, 1, .02);
});
test('the lesson of a row of partials', () => { const h = l => l.map((a, i) => ({ ratio: i + 1, a })); const reed = [1, .02, .5, .03, .3, .02, .1]; assert.equal(lesson(h(reed)).kind, 'odd'); assert.equal(lesson(h(reed)).later, false); assert.equal(lesson(h([...reed, .3])).later, true); assert.equal(lesson(h([1, .6, .5, .3, .3, .2, .1])).kind, 'rich'); assert.equal(lesson(h([1, .05, .02])).kind, 'pure'); assert.equal(lesson([{ ratio: 1, a: 1 }, { ratio: 2.76, a: .5 }, { ratio: 5.4, a: .3 }]).kind, 'free'); assert.equal(lesson(h([.2, .6, 1, .8])).kind, 'high'); });
test('lessons of real recordings: the first partials as this page measured them', () => {
  const row = (...l) => l.map(([ratio, a]) => ({ ratio, a })), kind = (...l) => lesson(row(...l)).kind;
  assert.equal(kind([1, .4], [2.09, .01], [3, 1], [4, .05], [5, .29], [6, .01], [6.99, .7], [7.99, .24]), 'odd', 'clarinet F3');
  assert.equal(kind([1, .18], [2, .32], [3.01, 1], [4.01, .06], [5.01, .02], [6.01, .02]), 'high', 'oboe B flat 4 is a cone: its even partials are weak here, not missing');
  const piano = lesson(row([.42, .02], [1, 1], [2, .27], [3, .24], [4, .34], [5, .13], [6.02, .25], [7.04, .14], [8.06, .03], [9.09, .26])); assert.deepEqual([piano.kind, piano.k, piano.ratio], ['stiff', 9, 9.09]);
  assert.equal(kind([.4, .01], [1, 1], [2, .28], [3.02, .14], [4.03, .02], [5.06, .05]), 'soft', 'a rumble below the tone does not count');
  assert.equal(kind([1, .59], [3.05, .26], [5.72, 1], [8.98, .26]), 'free', 'glockenspiel');
});
test('a steady tone stands on whole numbers, also with a vibrato', () => {
  const p = steady([{ ratio: .47, a: .01 }, { ratio: .95, a: 1 }, { ratio: 1.9, a: .35 }, { ratio: 2.85, a: .13 }, { ratio: 5.67, a: .06 }, { ratio: 6.2, a: .01 }]); assert.deepEqual(p.map(q => q.ratio), [1, 2, 3, 6]);
});
test('each key of the keyboard gives its own note, whatever the visitor has changed before', () => {
  const states = { cone: [{ tube: 'cone' }, { tube: 'cylinder' }], bar: [{ depth: 0 }, { depth: .35 }, { depth: .68 }], skin: [{ kettle: false }, { kettle: true, size: .3 }, { size: .33 }, { size: .13 }], string: [{}, { pull: 118 }, { pull: 19.6 }] };
  for (const [id, thing] of Object.entries(THINGS)) if (thing.range) for (const more of states[id] || [{}]) { const v = { ...thing.start, ...more }, [low, high] = thing.range; for (const keys of [[low, high], [high, low]]) for (const n of [...keys, ...Array.from({ length: high - low + 1 }, (_, i) => low + i)]) {
    thing.tune(v, hz(n)); const off = 1200 * Math.log2(thing.tone(v).hz / hz(n)); assert.ok(Math.abs(off) < 3, `${id} ${JSON.stringify(more)} key ${n} is ${off.toFixed(0)} cents off`); for (const [key, [a, b]] of Object.entries(thing.limits)) assert.ok(v[key] >= a - 1e-9 && v[key] <= b + 1e-9, `${id} ${key} ${v[key]}`);
  } }
});
test('the arch of the bar can go to four times the first tone and past it, and its third tone agrees with a calculation by finite elements', () => { const r = depth => plank({ length: .32, thick: .024, depth, speed: 4633 }).ratio; assert.ok(r(THINGS.bar.limits.depth[1])[1] > 4.05); close(r(.6)[1], 3.882, .01); close(r(.6)[2], 9.27, .06); });
test('the ways of a kettledrum stand near 2, 3, 4, 5 and 6 times one deep tone', () => { Object.values(KETTLE).forEach((r, i) => close(2 * r, i + 2, .05)); assert.deepEqual(Object.keys(KETTLE), ['1,1', '2,1', '3,1', '4,1', '5,1']); });
test('the formants of the vowels are near those of 33 men (Peterson and Barney, 1952)', () => { for (const [id, first, second] of [['ee', 270, 2290], ['eh', 530, 1840], ['ah', 730, 1090], ['oo', 300, 870]]) { const [a, b] = tops(f => passes(throat(VOWELS[id]), f), 2).map(t => t.hz); close(a / first, 1, .15, `${id} 1`); close(b / second, 1, .2, `${id} 2`); } });
test('a natural tone has every step-th tone of the tube as its partials', () => { const t = THINGS.lips.tone({ ...THINGS.lips.start, step: 3 }); assert.deepEqual(t.parts.filter(p => p.a).map(p => p.k), [3, 6, 9, 12, 15]); close(t.hz, 116.54, .2); });
