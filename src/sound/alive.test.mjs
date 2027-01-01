// node --test src/sound/alive.test.mjs   The parser of the scores comes from the network once, see tools/scores/cdn.mjs.
import '../../tools/scores/cdn.mjs';
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { sorted } from './ahead.js'; import { Alive, alive, curves, doors, kindOf, seedFor } from './alive.js'; import { express } from './express.js'; import { placesOf } from './places.js'; import { strength } from './shape.js'; import { padded } from './sinc.js'; import { dice, seedOf } from './tone.js'; const { parse } = await import('../core/score.js');
const R = 48000, near = (a, b, d, what = '') => assert.ok(Math.abs(a - b) <= d, `${what} ${a} is not ${b}`), db = v => 20 * Math.log10(v), rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length), json = f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8')), std = l => { const m = l.reduce((a, b) => a + b, 0) / l.length; return Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / l.length); };
const ONE = ['violin', 'tenor', 'flute', 'clarinet', 'trumpet', 'trombone'], times = Array.from({ length: 1500 }, (_, i) => i * 256 / R), life = (id, seed, o = {}) => { const at = curves({ kind: kindOf(id), dur: 8, force: .6, roll: dice(seed), ...o }); return times.map(at); };
/** The dips of the strength: seconds and dB below the sound beside them. */
const dips = l => { const g = l.map(p => db(p.gain)), list = []; for (let i = 20; i < g.length - 20; i++) if (g[i] === Math.min(...g.slice(i - 20, i + 21)) && g[i] < Math.min(g[i - 20], g[i + 20]) - 1.5) list.push([times[i], Math.min(g[i - 20], g[i + 20]) - g[i]]); return list; };
const still = () => ({ cents: 0, bright: 0, gain: 1 }), play = (sound, n, { step = 1, place = 0, seed = 5, curve = still, slide } = {}) => { const a = new Alive(sound, step, R, { roll: dice(seed), curve, slide }), out = new Float32Array(n); for (let i = 0; i < n; i += 256) { const b = new Float32Array(256); a.read(b, 0, 256, place); out.set(b.subarray(0, Math.min(256, n - i)), i); } return out; };
const sound = (f, n, loop) => ({ data: padded(Float32Array.from({ length: n }, (_, i) => f(i / R)), loop), loop }), tone = hz => t => .3 * Math.sin(2 * Math.PI * hz * t);
/** The strength of a at a frequency, in dB, under a window that lets nothing leak. */
const line = (a, hz) => { let s = 0, c = 0, sum = 0; a.forEach((v, i) => { const x = 2 * Math.PI * i / a.length, w = .35875 - .48829 * Math.cos(x) + .14128 * Math.cos(2 * x) - .01168 * Math.cos(3 * x); s += w * v * Math.sin(2 * Math.PI * hz * i / R); c += w * v * Math.cos(2 * Math.PI * hz * i / R); sum += w; }); return db(2 * Math.hypot(s, c) / sum + 1e-12); };

test('bows, breaths and voices live; organs, bags, keys and machines are steady', () => {
  for (const id of ['violin', 'viola-da-gamba', 'soprano', 'choir', 'flute', 'oboe', 'trumpet', 'mellophone', 'trombone', 'cornett']) assert.ok(kindOf(id), id); assert.ok(kindOf('cello').bow && !kindOf('flute').bow);
  for (const id of ['pipe-organ', 'harmonium', 'accordion', 'bagpipe', 'regal', 'hurdy-gurdy', 'glass-armonica']) assert.equal(kindOf(id), undefined, id); for (const f of ['keyboards', 'plucked', 'tuned-percussion', 'electronic', 'drums-and-effects']) for (const { id } of json(`instruments/${f}.json`).items) assert.equal(kindOf(id), undefined, id);
});
test('the changes are small, start from nothing, and have the size that the table says', () => {
  for (const id of ONE) {
    const k = kindOf(id), all = Array.from({ length: 30 }, (_, s) => life(id, s + 1, { bound: true })), of = f => { const l = all.flat().map(f); return [Math.min(...l), Math.max(...l)]; }, [low, high] = of(p => p.cents), [soft, loud] = of(p => db(p.gain)), [dark, bright] = of(p => p.bright);
    near(std(all.flat().map(p => p.cents)) / k.cents, 1, .15, id); assert.ok(low > -7 && high < 7, `${id} ${low} ${high} cents`); assert.ok(loud < 2.2 && soft > (k.bow ? -5.5 : -2.5), `${id} ${soft} ${loud} dB`); assert.ok(dark > -5 && bright < 5, `${id} bright ${dark} ${bright}`); for (const [p] of all) { assert.equal(p.cents, 0); near(db(p.gain), 0, .6); }
    const free = Array.from({ length: 30 }, (_, s) => life(id, s + 1)), off = Math.max(...free.map(l => Math.abs(l[0].cents))); assert.ok(off <= k.settle && off > k.settle / 2, id); for (const l of free) near(l[150].cents, 0, 4 * k.cents, `${id} settles`);
  }
});
test('no regular wobble: no single frequency holds the slow changes, and nothing is as fast as a vibrato', () => {
  const part = (l, hz) => { let s = 0, c = 0; l.forEach((v, i) => { const x = 2 * Math.PI * hz * times[i]; s += v * Math.sin(x); c += v * Math.cos(x); }); return 2 * (s * s + c * c) / l.length ** 2; }; let most = 0;
  for (let s = 1; s < 25; s++) { const l = life('tenor', s, { bound: true }).map(p => p.cents), m = l.reduce((a, b) => a + b, 0) / l.length, own = l.map(v => v - m), power = std(own) ** 2; let fast = 0; for (let f = 2.5; f < 9; f += .125) fast += part(own, f); assert.ok(fast < .02 * power, `${s}: ${fast / power}`); for (let f = .3; f < 2; f += .05) most += part(own, f) / power > .6 ? 1 : 0; } assert.ok(most < 6, `${most}`);
});
test('a bow turns after a sensible time, sooner when it is loud, with a small dip; a breath does not', () => {
  const turns = dur => dips(life('violin', 3, { dur, force: 1 }).filter((_, i) => times[i] < dur)).length; assert.deepEqual([2.9, 3.6, 4.4, 7].map(turns), [0, 0, 1, 2], 'no bow is much shorter than the table says');
  for (let s = 1; s < 30; s++) {
    const soft = dips(life('violin', s, { force: .2 })), loud = dips(life('violin', s, { force: 1 })), once = dips(life('violin', s, { dur: 3.2, force: .3 })); assert.equal(soft.length, 1, `${s}`); assert.ok(loud.length >= 2 && loud.length <= 3, `${s}`); assert.equal(once.length, 0);
    for (const [t, deep] of [...soft, ...loud]) { assert.ok(t > 1.5 && t < 6.5, `at ${t}`); assert.ok(deep > 2 && deep < 4.5, `${deep} dB`); } assert.equal(dips(life('flute', s)).length, 0);
  }
});
test('the middle of a breath is louder and brighter than its ends', () => { for (const id of ['flute', 'trumpet']) { const l = Array.from({ length: 80 }, (_, s) => life(id, s + 1, { swell: .2 })), mean = (i, k) => l.reduce((s, a) => s + (k === 'gain' ? db(a[i].gain) : a[i][k]), 0) / l.length; assert.ok(mean(750, 'gain') > mean(4, 'gain') + .4, id); assert.ok(mean(750, 'bright') > mean(4, 'bright') + 1, id); } });
test('a crescendo of the score is heard in each life of a note, and it gets brighter without leaving the color of its neighbors', () => {
  const mean = l => l.reduce((a, b) => a + b, 0) / l.length; for (const id of ONE) for (const [parts, to] of [[4, 2.2], [2, 1.36]]) {
    const more = [], grow = [[0, 1], [8, to]]; for (let s = 1; s < 25; s++) {
      const l = life(id, s, { grow }), part = (k, f) => mean(l.map(f).filter((_, i) => Math.floor(times[i] / 8 * parts) === k)), loud = Array.from({ length: parts }, (_, k) => part(k, (p, i) => db(p.gain * strength(times[i], 8, 0, grow)))); loud.forEach((v, k) => assert.ok(!k || v > loud[k - 1], `${id} ${s} ${loud}`)); more.push(part(parts - 1, p => p.bright) - part(0, p => p.bright));
    } assert.ok(mean(more) > .5 && mean(more) < 5, `${id} ${to} ${mean(more)} dB brighter`);
  }
});

test('only a held note of a second or more lives, and not the strings that answer', () => {
  const s = sound(tone(440), 2 * R, [R / 2, 1.5 * R]), n = { id: 'violin', note: 69, held: true, dur: 2, force: .5, enter: 0, swell: 0, slide: null }, roll = dice(1); assert.ok(alive(n, s, 1, R, roll) instanceof Alive);
  for (const [o, p] of [[{ dur: .9 }], [{ held: false }], [{ id: 'pipe-organ' }], [{}, { loop: null }], [{}, { answers: 2 }], [{}, { free: true }]]) assert.equal(alive({ ...n, ...o }, { ...s, ...p }, 1, R, roll), null);
});
test('the same dice give the same samples, and other dice another note', () => {
  const s = sound(tone(440), 2 * R, [R / 2, 1.5 * R]), note = seed => { const a = alive({ id: 'cello', note: 69, held: true, dur: 5, force: .5, enter: 0, swell: 0, slide: null }, s, 1, R, dice(seed)), out = new Float32Array(256 * 700); for (let i = 0; i < out.length; i += 256) { const b = new Float32Array(256); a.read(b, 0, 256, 5000); out.set(b, i); } return out; };
  const a = note(3), b = note(3), c = note(4); assert.ok(a.every((v, i) => v === b[i])); assert.ok(rms(a.map((v, i) => v - c[i])) > .01);
});
test('a very high note gets brighter and not only louder', () => { const s = sound(tone(3322), 3 * R, [R, 2.5 * R]), top = l => l.reduce((m, v) => Math.max(m, Math.abs(v)), 0), note = seed => { const a = alive({ id: 'piccolo', note: 103.6, held: true, dur: 5, force: .8, enter: 0, swell: .2, slide: null }, s, 1, R, dice(seed)), b = new Float32Array(256); let m = 0; for (let i = 0; i < 900; i++) { a.read(b, 0, 256, 9000); m = Math.max(m, top(b)); } return db(m / .3); }; for (let s = 1; s < 9; s++) assert.ok(note(s) < 3, `${note(s)} dB`); });
test('without its curves it reads as clean as the tape, also through the loops, and at the edge of a sample', () => {
  const s = sound(tone(440), 1.6 * R, [.5 * R, 1.5 * R]); assert.ok(doors(s.data, s.loop, R).length > 3);
  for (const step of [1, 1.06, .943]) { const a = play(s, 5 * R, { step, place: 5000 }).subarray(R, 5 * R); let x = 0, y = 0, z = 0; /* the residue of y[i+1] + y[i-1] = 2 cos(w) y[i] is nothing but noise and clicks */ const w = 2 * Math.cos(2 * Math.PI * 440 * step / R); for (let i = 1; i < a.length - 1; i++) { x = Math.max(x, Math.abs(a[i + 1] + a[i - 1] - w * a[i])); y += a[i] ** 2; z++; } near(Math.sqrt(y / z), .3 / Math.SQRT2, .002); assert.ok(x < 3e-4, `step ${step}: ${x}`); }
  for (const place of [9000, 9000.9999, 71999.9999, 200000.5]) assert.ok(play(s, 6 * R, { place }).every(v => Math.abs(v) < .31), `from ${place}`);
});
test('the curves make no zipper: nothing at the rate of the blocks, and no corner', () => {
  const hz = 1000, s = sound(tone(hz), 3 * R, [R, 2.5 * R]); for (const id of ONE) for (const seed of [1, 2]) {
    const a = play(s, 7 * R, { step: 1.02, place: 9000, seed, curve: curves({ kind: kindOf(id), dur: 7, force: .8, roll: dice(seed), swell: .2 }) }), top = line(a.subarray(2 * R, 3 * R), hz * 1.02); for (const k of [-3, -2, -1, 1, 2, 3]) assert.ok(line(a.subarray(2 * R, 3 * R), hz * 1.02 + k * R / 256) < top - 75, `${id} ${k}`);
    let m = 0; for (let i = 300; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - 2 * a[i - 1] + a[i - 2])); const pure = .3 * (2 * Math.PI * hz * 1.02 / R) ** 2; assert.ok(m < pure * 1.6, `${id}: ${m / pure}`);
  }
});
test('it slides like the tape: from below to its pitch, without a step', () => { const s = sound(tone(440), 3 * R, [R, 2.5 * R]), n = .055 * R, a = play(s, R, { place: 9000, slide: { by: -.02, n } }), b = play(s, R, { place: 9000 - .01 * n }); near(rms(a.subarray(3000).map((v, i) => v - b[3000 + i])), 0, .003); const c = i => (a[i + 1] + a[i - 1]) / a[i] / 2; near(Math.acos(c(20)) * R / 2 / Math.PI, 440 * .98, 1.5); });

/** Six partials that come and go as in a recording, each in its own time: the same 1.25 seconds again and again would be heard. */
const breathing = t => { let y = 0; for (let k = 1; k < 7; k++) y += .1 / k * (1 + .35 * Math.sin(2 * Math.PI * t * (.8 + .37 * k % 1.3) + k * k)) * Math.sin(2 * Math.PI * 220 * k * t + k); return y; };
/** How much of the envelope comes again after the same time, 0 to 1: the highest autocorrelation between .3 and 3 s. */
const again = a => { const e = []; for (let i = 0; i + 960 < a.length; i += 480) { let s = 0, last = 0; for (let j = i; j < i + 960; j++) { const d = a[j] - last; last = a[j]; s += j > i ? d * d : 0; } e.push(10 * Math.log10(s + 1e-9)); } const m = e.reduce((x, y) => x + y, 0) / e.length, c = e.map(v => v - m); let most = 0; for (let l = 30; l < 300; l++) { let x = 0, y = 0, z = 0; for (let i = l; i < c.length; i++) { x += c[i] * c[i - l]; y += c[i] ** 2; z += c[i - l] ** 2; } most = Math.max(most, x / Math.sqrt(y * z)); } return most; };
test('the ways back fit: whole waves, other lengths than the loop, and the cross-fade keeps the strength', () => {
  const loop = [.6 * R, 1.85 * R].map(Math.round), s = sound(breathing, 2 * R, loop), l = doors(s.data, loop, R), wave = R / 220; assert.ok(l.length > 3, `${l.length}`); assert.equal(l[0].lag, loop[1] - loop[0]); assert.equal(doors(s.data, loop, R), l, 'only once');
  for (const { at, out, lag, x } of l) { assert.ok(at > loop[0] && out <= loop[1] && out - lag >= loop[0] - 1); assert.ok(x.every(Number.isFinite)); } for (const { at, out, lag, x } of l.slice(1)) { near(lag / wave, Math.round(lag / wave), .03); assert.ok(Math.abs(lag - l[0].lag) > .05 * l[0].lag); const side = i => rms(s.data.subarray(i, i + 2400)), both = [side(at), side(at - lag)]; assert.ok(rms(x) > .97 * Math.min(...both) && rms(x) < 1.03 * Math.max(...both)); assert.ok(Math.abs(db(both[0] / both[1])) < 3); }
});
test('a noise, which fits nowhere, keeps its plain loop', () => { const roll = dice(4), s = sound(() => roll() - .5, 2 * R, [R / 2, 1.5 * R]); assert.equal(doors(s.data, s.loop, R).length, 1); const a = play(s, 4 * R); near(rms(a.subarray(R, 4 * R)), Math.sqrt(1 / 12), .02); });
test('one does not hear the loop come again', () => {
  const loop = [.6 * R, 1.85 * R].map(Math.round), s = sound(breathing, 2 * R, loop), n = 9 * R, plain = new Float32Array(n).map((_, i) => s.data[7 + (i < loop[1] ? i : loop[0] + (i - loop[1]) % (loop[1] - loop[0]))]); const was = again(plain.subarray(R)); assert.ok(was > .95, `${was}`);
  const is = Array.from({ length: 12 }, (_, seed) => again(play(s, n, { seed, curve: curves({ kind: kindOf('clarinet'), dur: 9, force: .5, roll: dice(seed) }) }).subarray(R))); assert.ok(is.every(v => v < .9) && is.reduce((x, y) => x + y, 0) / is.length < .7, `${is}`);
});
test('no two long notes that sound together in a score of the site live the same life', () => {
  const S = json('sounds.json').items, bands = json('ensembles.json').items, about = new Map(Object.entries(S).map(([id, s]) => [id, s.files ? { ...s, files: Object.assign({ ...s.files }, { list: Object.keys(s.files).map(n => ({ note: +n, cents: 0, loop: s.loops?.[n], buffer: null })) }) } : s])); let pairs = 0;
  for (const { id, own } of json('scores/index.json').pieces) {
    const p = parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8')), place = placesOf(p.voices, bands.find(b => b.piece?.score === id)), list = express(p.events, { bars: p.bars, free: !own && !place.steady }).notes.map(({ e, ...n }) => ({ ...n, id: e.id, note: e.note, at: n.start, voice: e.voice, slur: e.slur, place: place.of(e.voice) }));
    const l = sorted(list, about, R).notes.filter(n => n.held && kindOf(n.id)).sort((a, b) => a.at - b.at).map(n => ({ n, life: dice(seedFor(n))() })); l.forEach((a, i) => { for (let k = i + 1; k < l.length && l[k].n.at < a.n.end; k++, pairs++) assert.notEqual(a.life, l[k].life, `${id}: ${a.n.id} ${a.n.note} and ${l[k].n.id} ${l[k].n.note} at ${(l[k].n.at / R).toFixed(2)} s`); });
  }
  assert.ok(pairs > 4000, `${pairs}`); const all = new Set(); for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) for (let c = 0; c < 20; c++) for (let d = 0; d < 20; d++) all.add(seedOf(a, b, c, d)); assert.ok(all.size > 159990, `${all.size}`);
});
