// node --test src/sound/lines.test.mjs   The line of a note: where its pitch goes, its vibrato and its breath, from the list to the samples. The parser of the scores comes from the network once, see tools/scores/cdn.mjs.
import '../../tools/scores/cdn.mjs';
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { sorted } from './ahead.js'; import { Alive, alive, contour, curves, kindOf } from './alive.js'; import { express } from './express.js'; import { reach, sing, throats } from './lines.js'; import { mixer } from './mixer.js'; import { placesOf } from './places.js'; import { curved } from './shape.js'; import { padded } from './sinc.js'; import { dice } from './tone.js'; const { parse } = await import('../core/score.js');
const R = 48000, near = (a, b, d, what = '') => assert.ok(Math.abs(a - b) <= d, `${what} ${a} is not ${b}`), db = v => 20 * Math.log10(v + 1e-12), rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length), lin = d => 10 ** (d / 20);
const sine = (hz, secs = 3) => Float32Array.from({ length: secs * R }, (_, i) => .5 * Math.sin(2 * Math.PI * hz * i / R)), still = () => ({ cents: 0, bright: 0, gain: 1 }), sound = (x, loop = [R, 2 * R]) => ({ data: padded(x, loop), loop });
/** A voice with harmonics, whose pitch goes as cents(t) says. */
const voice = (hz, cents, secs = 2) => { let p = 0; return Float32Array.from({ length: secs * R }, (_, i) => { p += hz * 2 ** (cents(i / R) / 1200) / R; let s = 0; for (let h = 1; h < 9 && h * hz < 9000; h++) s += Math.sin(2 * Math.PI * h * p + h * h) * [0, .5, 1, .5][h] || Math.sin(2 * Math.PI * h * p) * .12; return .15 * s; }); };
const play = (s, secs, o = {}, place = 0) => { const a = new Alive(s, 1, R, { roll: dice(5), curve: still, ...o }), out = new Float32Array(Math.round(secs * R / 256) * 256), one = new Float32Array(256); for (let i = 0; i < out.length; i += 256) { a.read(one, 0, 256, place); out.set(one, i); } return out; };
/** The cents beside hz at each rising zero of a wave without harmonics: [[second, cents], ...]. */
const pitch = (x, hz) => { const ups = []; for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) ups.push(i - x[i] / (x[i] - x[i - 1])); return ups.slice(1).map((t, k) => [(t + ups[k]) / 2 / R, 1200 * Math.log2(R / (t - ups[k]) / hz)]); };
/** What is left of a sound above a frequency, in dB. */
const above = (x, hz) => { let s = [...x]; for (let k = 0; k < 8; k++) { const c = Math.exp(-2 * Math.PI * hz / R); let p = s[0], y = 0; s = s.map(v => { y = c * (y + v - p); p = v; return y; }); } return db(rms(s.slice(4800))); };

test('a smooth line goes through each point, turns only there, and stays where it is outside', () => {
  const points = [[0, 0], [.1, -200], [.2, -200], [.5, 0], [.6, 30]], f = curved(points); for (const [x, y] of points) near(f(x), y, 1e-9); near(f(-1), 0, 0); near(f(9), 30, 0); near(f(.15), -200, 1e-9); near(f(.05), -100, 1e-9);
  for (let x = 0, last = 0; x <= .1; x += .002) { assert.ok(f(x) <= last + 1e-9); last = f(x); } for (let x = .2, last = -200; x <= .6; x += .002) { assert.ok(f(x) >= last - 1e-9); last = f(x); }
});
test('the pitch follows its line within 3 cents, also over the end of the loop, and nothing else comes with it', () => {
  const path = [[.5, 0], [.65, -200], [1, -200], [1.15, 0], [1.9, 0], [2, 300]], f = curved(path), x = play(sound(sine(440)), 2.4, { path }); let worst = 0; for (const [t, c] of pitch(x, 440)) worst = Math.max(worst, Math.abs(c - f(t))); assert.ok(worst < 3, `${worst} cents`);
  const y = play(sound(sine(1000)), 2.4, { path }); assert.ok(above(y, 4000) < -75, `${above(y, 4000)} dB`);
});
test('a high tone that is bent up does not fold back', () => { const x = play(sound(sine(20000)), 1, { path: [[0, 0], [.1, 900]] }); assert.ok(rms(x.slice(R / 2)) < lin(-40), `${db(rms(x.slice(R / 2)))} dB`); });
test('the movement that lies in a recording is found, and held still', () => {
  for (const hz of [99, 220, 522.5]) /* whole waves in the loop */ {
    const s = sound(voice(hz, t => 60 * Math.sin(2 * Math.PI * 5.5 * t)), [.4 * R, (.4 + 4 / 5.5) * R]), c = contour(s.data, s.loop, hz, R); near(c.size, 60, 4, hz); const x = padded(play(s, 1.6, { own: c }, 2000)), left = contour(x, [.2 * R, 1.4 * R], hz, R); assert.ok(!left || left.size < 11, `${hz}: ${left?.size}`);
  }
  const s = sound(voice(220, () => 0)); assert.equal(contour(s.data, s.loop, 220, R), null);
});
test('a note with a vibrato has only that one, and its breath makes it softer and darker', () => {
  const s = sound(voice(440, t => 60 * Math.sin(2 * Math.PI * 5.5 * t)), [.4 * R, (.4 + 4 / 5.5) * R]), n = { id: 'tenor', note: 69, held: true, dur: 1.5, force: .6, enter: 0, swell: 0 }, take = more => { const a = alive({ ...n, ...more }, s, 1, R, dice(3), 0, 440), out = new Float32Array(256 * 280), one = new Float32Array(256); for (let i = 0; i < out.length; i += 256) { a.read(one, 0, 256, 2000); out.set(one, i); } return out; }, size = x => contour(padded(x), [.2 * R, 1.4 * R], 440, R)?.size ?? 0;
  assert.ok(size(take({})) > 50); assert.ok(size(take({ vibrato: [] })) < 15); near(size(take({ vibrato: Array.from({ length: 20 }, (_, k) => [k * .09, k % 2 ? 30 : -30]) })), 30, 6);
  const loud = take({ vibrato: [], breath: [[0, 0]] }), soft = take({ vibrato: [], breath: [[0, -6]] }); near(db(rms(soft)) - db(rms(loud)), -6, .8); assert.ok(above(soft, 2500) - above(loud, 2500) < -8);
  assert.equal(alive({ ...n, dur: .4 }, s, 1, R, dice(3)), null); assert.ok(alive({ ...n, dur: .4, path: [[0, 0]] }, s, 1, R, dice(3)));
});
test('who begins to hear a note in its middle hears the same samples from there on', () => {
  const s = sound(voice(220, t => 60 * Math.sin(2 * Math.PI * 5.5 * t))), make = () => new Alive(s, 1, R, { roll: dice(5), curve: curves({ kind: kindOf('tenor'), dur: 9, force: .6, roll: dice(6) }), path: [[0, -100], [.2, 0]], vibrato: [[.1, 0], [.2, 40], [3, -40], [4, 40]], own: contour(s.data, s.loop, 220, R) });
  for (const n of [100, 700, 5 * R, 6.37 * R | 0]) { const a = make(), b = make(), one = new Float32Array(256), two = new Float32Array(256); for (let i = 0; i < n; i += 256) a.read(one, 0, Math.min(256, n - i), 500); b.skip(n, 500); for (let i = 0; i < 40; i++) { a.read(one, 0, 256); b.read(two, 0, 256); assert.deepEqual(one, two, `${n} samples later`); } }
});
test('a copy goes on with its line, sample by sample', () => { const s = sound(voice(220, t => 60 * Math.sin(2 * Math.PI * 5.5 * t))), a = new Alive(s, 1, R, { roll: dice(5), curve: Object.assign(still, { copy: () => still }), path: [[0, -100], [.2, 0]], vibrato: [[.1, 0], [.2, 40], [.3, -40], [.4, 40]], own: contour(s.data, s.loop, 220, R) }), one = new Float32Array(256), two = new Float32Array(256); for (let i = 0; i < 30; i++) a.read(one, 0, 256, 500); const b = a.copy(); for (let i = 0; i < 80; i++) { a.read(one, 0, 256); b.read(two, 0, 256); assert.deepEqual(one, two); } });

/** A tenor with one recording of C4. */
const files = { 60: 'tenor/60' }; files.list = [{ note: 60, cents: 0, loop: [.5, 1.5], buffer: { getChannelData: () => sine(261.6256, 2) } }]; const about = new Map([['tenor', { files, gain: 1, release: .2 }]]), sung = list => sorted(list.map((e, i) => ({ id: 'tenor', force: .7, voice: 0, dur: 1, at: i, ...e })), about, R).notes;
test('a glide: both notes follow one line, and they cross in its middle', () => {
  const [a, b] = sung([{ note: 60 }, { note: 64, glide: [-.1, .08], cross: .05 }]); near(a.end, .975 * R, 1); near(b.at, .975 * R, 1); near(a.fall, .05 * R, 1); near(b.lead, .025, 1e-4); assert.ok(a.bound); const one = curved(a.path), two = curved(b.path); near(one(.5), 0, 0); for (let t = -.1; t < .09; t += .01) near(one(1 + t), 400 + two(t), 1e-6); near(two(.2), 0, 0); near(one(1.2), 400, 0);
  const c = sung([{ note: 60 }, { note: 60, glide: [-.1, .08] }]); assert.ok(c[0].bound); assert.ok(!sung([{ note: 60 }, { note: 60 }])[0].bound, 'the same note once more has its own beginning');
  const d = sung([{ note: 60, past: true }, { note: 64, glide: [-.1, .08] }])[1]; assert.ok(!d.enter && d.path.every(p => Math.abs(p[1]) < 71), 'a note after a jump too'); near(d.breath[0][1] - d.breath[1][1], -20, 1e-6); /* and he takes a new breath for it */
});
test('the next note does not come, because the visitor has changed his choice: the pitch stays, and no note sounds twice', () => {
  const both = sorted([{ note: 60, at: 0, dur: 1 }, { note: 65, at: 1, dur: 1, glide: [-.12, .1] }].map(e => ({ id: 'tenor', force: .7, voice: 0, vibrato: [], ...e })), about, R), samples = () => [{ key: 'tenor/60', data: padded(sine(261.6256, 2)), loop: [.5 * R, 1.5 * R] }], ask = change => { const out = [], mix = mixer(m => out.push(m.out[0])); mix({ turn: 1, each: 1, rate: R, room: null, notes: both.notes, others: [], samples: samples(), keys: ['tenor/60'] }); for (let i = 0; i < 2; i++) mix({ turn: 1, next: R / 2, keep: 0 }); if (change) { mix({ turn: 1, lot: 1, back: 1, x: R, cut: null, notes: [], others: [], samples: [], strings: null, rate: R }); out.length = 1; mix({ turn: 1, next: R / 2, keep: 0 }); } return Float32Array.from([...out[0], ...out[1]]); };
  const high = x => Math.max(...pitch(x, 261.6256).filter(([t]) => t > .6 && t < .99).map(([, c]) => c)); assert.ok(high(ask(false)) > 200); assert.ok(high(ask(true)) < 12);
});

/** A score as the page plays it: its notes for the mixer, without the recordings themselves. */
const json = f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8')), lib = new Map(fs.readdirSync(new URL('../../data/instruments', import.meta.url)).flatMap(f => json(`instruments/${f}`).items.map(x => [x.id, x]))), sounds = json('sounds.json').items, score = (id, more = {}) => {
  const { events, voices, bars } = parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8'), { lib }), place = placesOf(voices, json('ensembles.json').items.find(e => e.piece?.score === id)), all = new Map(events.map(({ id }) => { const s = { ...sounds[id] }; if (s.files) { s.files = { ...s.files }; s.files.list = Object.keys(s.files).map(n => ({ note: +n, cents: 0, loop: s.loops?.[n], buffer: { getChannelData: () => [] } })); } return [id, s]; }));
  return sorted(express(events, { bars, free: !place.steady }).notes.map(n => ({ id: n.e.id, note: n.e.note, force: n.force, tone: n.e.force, at: n.start, dur: n.dur ?? null, voice: n.e.voice, slur: n.e.slur, swell: n.swell, grow: n.grow, place: place.of(n.e.voice), ...more })), all, R).notes;
};
test('how long a step takes: as in the singers that we measured', () => { const line = (half, by) => { const f = curved([[-half, 0], [half, by]]); let a, b; for (let t = -half; t < half; t += 1e-4) { const u = f(t) / by; if (a === undefined && u > .1) a = t; if (u < .9) b = t; } return 1000 * (b - a); }; for (const [by, ms] of [[1, 75], [2, 95], [5, 130], [-3, 70]]) near(line(reach(true, by, .5), by), ms, 1); near(reach(true, 2, 0) / reach(true, 2, .5), .7, 1e-9); near(reach(true, 2, 1) / reach(true, 2, .5), 1.3, 1e-9); for (const luck of [0, 1]) { const ms = line(reach(false, 2, luck), 2); assert.ok(ms > 20 && ms < 40, ms); } });
test('in a chord each singer goes to a note near his own, and nobody crosses another one', () => {
  const notes = (...chords) => chords.flatMap((c, i) => c.map(note => ({ note, at: i, dur: 1 }))), pairs = (...chords) => [...throats(notes(...chords))].map(([b, a]) => `${a.note}-${b.note}`).sort().join(' '); assert.equal(pairs([60, 64, 67], [64, 67, 72]), '60-64 64-67 67-72'); assert.equal(pairs([60, 64, 67], [59, 65]), '60-59 64-65'); assert.equal(pairs([60], [55, 61, 70]), '60-61'); assert.equal(pairs([60, 70], [62], [71]), '60-62 62-71');
  const held = [{ note: 50, at: 0, dur: 2 }, { note: 60, at: 0, dur: 1 }, { note: 62, at: 1, dur: 1 }, { note: 52, at: 2, dur: 1 }, { note: 64, at: 2.5, dur: 1 }], from = throats(held); assert.equal(from.get(held[2]), held[1]); assert.equal(from.get(held[3]), held[0]); assert.ok(!from.has(held[4]), 'after a rest he begins by himself');
});
test('a note with a dot goes to no other note, also where the next one is near', () => {
  const two = (id, dur, more) => sorted([{ note: 60, apart: true }, { note: 62 }].map((e, i) => ({ id, force: .7, voice: 0, dur: i ? .5 : dur, at: .2 * i, ...e, ...(!i && more) })), new Map([[id, about.get('tenor')]]), R).notes;
  for (const [id, dur] of [['tenor', .15], ['violin', .18]]) { const [a, b] = two(id, dur); assert.ok(!a.bound && !b.enter, id); near(a.end, dur * R, 1); assert.ok(a.fall <= (id === 'tenor' ? .0801 : 1) * R); const [c, d] = two(id, dur, { apart: false, slur: id === 'violin' }); assert.ok(c.bound && d.enter === 2, `${id} without the dot`); }
});
test('one singer sings one pitch at a time, in all our scores', () => {
  for (const id of ['hurdy-gurdy-man', 'come-again', 'vienna-1824']) { const parts = Map.groupBy(score(id).filter(n => /^(soprano|alto|tenor|bass|choir)$/.test(n.id)), n => n.who); let joined = 0; for (const l of parts.values()) { l.sort((a, b) => a.at - b.at); l.slice(1).forEach((b, i) => { const a = l[i]; if (b.at - a.end > .02 * R || a.note === b.note) return; joined++; assert.ok(a.bound && b.enter === 2 && Math.abs(a.end - b.at) <= 1 && a.fall <= .0701 * R, `${id}: ${a.note} rings under ${b.note} at ${b.at / R}`); near(a.path.at(-1)[1], 100 * (b.note - a.note), 1e-6); }); } assert.ok(joined > 15, `${id}: ${joined}`); }
  const choir = score('munich-1910').filter(n => n.id === 'choir'), alone = choir.filter(b => !b.enter && choir.some(a => !a.bound && a.at < b.at - 480 && Math.abs(a.end - b.at) < .03 * R && Math.abs(a.note - b.note) > .1)); assert.ok(choir.filter(n => n.enter).length > 100); assert.ok(alone.length < 20, `${alone.length} notes of the choir begin while another one ends`);
});
test('a singer who sings the same note once more ends it first, and his vibrato goes on, so nobody hears two singers', () => {
  const [a, b] = sung([{ note: 60, dur: .93 }, { note: 60 }]), f = curved(a.vibrato), g = curved(b.vibrato); assert.ok(!b.enter && a.end + a.fall <= (1 + .02) * R, `${(a.end + a.fall) / R}`); for (let t = -.07; t < .1; t += .01) near(f(1 + t), g(t), 1e-6);
  assert.ok(sung([{ note: 60, dur: .8 }, { note: 60 }])[0].fall > .15 * R, 'before a rest it fades'); const [x, y, z, last] = sung([60, 64, 67, 64].map((note, i) => ({ note, at: i > 2 ? 1 : 0, place: { pan: 0, far: 0, players: 9, spread: 0 } }))); assert.ok(last.at > .9 * R); for (const n of [x, y, z]) assert.ok(n.fall <= .0801 * R, `${n.note} rings under the next chord`);
  assert.ok(sung([{ note: 60 }, { note: 60, lies: 2 }])[0].fall > .15 * R, 'what comes after a jump does not end it');
});
test('the chance is the same each time, and it does not change what comes after a jump', () => { const line = n => JSON.stringify(n.path); assert.deepEqual(score('come-again').map(line), score('come-again').map(line)); });
test('fingers under a slur are fast, far leaps only cross, and without a slur nothing moves', () => { const two = (note, more) => sorted([{ note: 60, at: 0, slur: true, ...more }, { note, at: 1 }].map(e => ({ id: 'flute', force: .6, voice: 0, dur: 1, ...e })), new Map([['flute', { files, gain: 1 }]]), R).notes; const [a, b] = two(62); assert.ok(a.path && b.path[1][0] < .035); assert.ok(two(72)[1].enter === 2 && !two(72)[1].path); assert.ok(two(62, { slur: false })[1].enter === 1 && !two(62, { slur: false })[1].path); });

/** What a singer alone does with 200 pairs of notes that touch, with a rest before each pair: [first notes, second ones], each with its lines. */
const pairs = (id = 'tenor', dur = 1.5) => { const notes = Array.from({ length: 200 }, (_, i) => [{ note: 60, at: 5 * i, dur }, { note: 62, at: 5 * i + dur, dur }]).flat(), own = sing(notes, throats(notes), id, 0); return [0, 1].map(k => notes.filter((_, i) => i % 2 === k).map(e => ({ ...e, ...own.get(e) }))); }, turns = n => n.vibrato.filter(([t, v]) => v && t > 0 && t < n.dur), middle = l => l.toSorted((a, b) => a - b)[l.length >> 1];
test('the vibrato of a singer alone opens, more after a rest than after a join, and goes on over the join', () => {
  const [one, two] = pairs(), halves = (l, i) => middle(l.map(n => { const a = turns(n).map(([, v]) => Math.abs(v)); return (a[i] + a[i + 1]) / 2 / middle(a.slice(4)); })); [.55, .7, .9, 1].forEach((v, i) => near(halves(one, i), v, .06, `half ${i} after a rest`)); [.76, .8, .96, 1].forEach((v, i) => near(halves(two, i), v, .06, `half ${i} after a join`));
  one.forEach((a, i) => { const f = curved(a.vibrato), g = curved(two[i].vibrato); for (let t = -.15; t < .15; t += .01) near(f(1.5 + t), g(t), 1e-6); assert.equal(f(0), 0); });
});
test('each note has its own width and speed, as wide as the recordings of the voice, and a short one has no vibrato', () => {
  const [one] = pairs(), wide = one.map(n => middle(turns(n).slice(4).map(([, v]) => Math.abs(v)))), fast = one.map(n => { const l = turns(n); return (l.length - 1) / (l.at(-1)[0] - l[0][0]) / 2; }), ends = (l, a, b) => { near(Math.min(...l), a, .06 * a); near(Math.max(...l), b, .06 * b); }; near(middle(wide), 50, 3); ends(wide, 37.5, 62.5); near(middle(fast), 5.5, .1); ends(fast, 5.1, 5.9);
  for (const n of pairs('soprano', .3).flat()) assert.deepEqual(turns(n), []); const all = [{ note: 60, at: 0, dur: 1 }, { note: 62, at: 1, dur: .3 }, { note: 64, at: 1.3, dur: 1 }], own = sing(all, throats(all), 'tenor', 0), f = curved(own.get(all[1]).vibrato); near(f(.12), 0, .01); near(f(.3), 0, .01); assert.ok(Math.abs(own.get(all[2]).vibrato.find(p => p[1])[1]) < 50);
});
test('in our scores singers who are alone have it, and a choir and all others have not', () => { for (const n of score('come-again')) assert.ok(Array.isArray(n.vibrato)); for (const id of ['munich-1910', 'emperor-quartet']) assert.ok(score(id).every(n => !n.vibrato)); for (const n of sung([{ note: 60 }, { note: 62 }].map(e => ({ ...e, voice: undefined })))) assert.ok(!n.vibrato && !n.bound && !n.enter, 'single notes and a piece that somebody conducts'); const mine = [[0, 0], [.2, 30]]; for (const n of score('come-again', { vibrato: mine })) assert.equal(n.vibrato, mine); });
/** When a line of breath passes a number of dB for the first time. */
const passes = (l, d, from = -.1) => { const f = curved(l), up = f(from) < d; let t = from; while (t < 9 && f(t) < d === up) t += .001; return t; };
test('a singer alone begins softly after a rest and a little beside the pitch, and fades before the next one', () => {
  for (const [dur, rise] of [[.2, .085], [.45, .125], [1.5, .22]]) {
    const [one, two] = pairs('alto', dur), up = one.map(n => { const top = Math.max(...n.breath.map(p => p[1])); return passes(n.breath, top - 3) - passes(n.breath, top - 19.9); }); near(middle(up), rise, .03, `${dur} s`); assert.ok(Math.min(...up) >= .06 && Math.max(...up) <= .25, `${Math.min(...up)} ${Math.max(...up)}`);
    for (const n of one) { const off = n.path[0][1]; assert.ok(Math.abs(off) >= 24 && Math.abs(off) <= 70 && n.path.at(-1)[1] === 0 && n.path.at(-1)[0] < .2); assert.ok(n.early > 0 && n.early <= .06 && n.path[0][0] === -n.early && n.breath[0][0] === -n.early); } assert.ok(Math.abs(one.filter(n => n.path[0][1] > 0).length - 100) < 30);
    for (const n of two) { const top = n.breath[0][1], f = curved(n.breath); assert.ok(!n.path && !n.early); near(f(0), top, .5); near(f(dur), top - 20, 3, 'at its end'); } if (dur > 1) near(middle(two.map(n => passes(n.breath, n.breath[0][1] - 20) - passes(n.breath, n.breath[0][1] - 3))), .2, .03);
    for (const n of [...one, ...two]) { assert.ok(n.breath.every(([t, v], i) => v <= 0 && (!i || t > n.breath[i - 1][0]))); }
  }
  const same = [60, 60, 62].map((note, at) => ({ note, at, dur: 1 })), own = sing(same, throats(same), 'alto', 0); assert.ok(own.get(same[0]).early); for (const e of same.slice(1)) assert.ok(!own.get(e).early && !own.get(e).path, 'no rest before it'); assert.equal(own.get(same[1]).breath.length, 1);
});
test('he is louder where the song goes up, no two notes are the same, and all together he is as loud as before', () => {
  const notes = Array.from({ length: 200 }, (_, i) => ({ note: i % 2 ? 72 : 60, at: i, dur: .9 })), own = sing(notes, throats(notes), 'tenor', 0), all = notes.map(e => db(own.get(e).loud) + Math.max(...own.get(e).breath.map(p => p[1]))), mean = l => l.reduce((a, b) => a + b, 0) / l.length, low = all.filter((_, i) => !(i % 2)), high = all.filter((_, i) => i % 2);
  near(mean(high) - mean(low), 7, .4); near(10 * Math.log10(mean(all.map(d => lin(d) ** 2))), 0, .1); const sd = Math.sqrt(mean(low.map(v => (v - mean(low)) ** 2))); near(sd, 1, .3);
});
test('the tape gets these lines, and the loudness of the piece knows the breath', () => {
  const mine = [[0, 0]], [a] = sung([{ note: 60, at: 1 }]), [b] = sung([{ note: 60, at: 1, breath: mine }]); assert.ok(a.lead > 0 && a.lead <= .06); near(a.at, (1 - a.lead) * R, 1); near(a.w, R, 0); assert.equal(b.breath, mine); const first = sung([{ note: 60, at: 0 }])[0]; assert.equal(first.at, 0); near(first.lead, 0, 1e-9);
  const gain = d => { let g = 0; const mix = mixer(m => { g = m.gain; }), { notes } = sorted([{ id: 'tenor', note: 60, force: .7, voice: 0, at: 0, dur: 2, vibrato: [], breath: [[0, d]], place: { pan: 0, far: 0, players: 2, spread: 0 } }], about, R); mix({ turn: 1, rate: R, room: null, notes, others: [], samples: [{ key: 'tenor/60', data: padded(sine(261.6256, 2)), loop: [.5 * R, 1.5 * R] }], keys: ['tenor/60'] }); mix({ turn: 1, next: R / 2 }); return g; }; near(db(gain(-6) / gain(0)), 6, .1);
});
test('a breath can close a note early, in 35 ms and without a click', () => {
  const n = { id: 'tenor', note: 69, held: true, dur: 1.5, force: .6, enter: 0, swell: 0, vibrato: [], breath: [[.4, 0], [.435, -60]] }, a = alive(n, sound(sine(440)), 1, R, dice(3), 0, 440), out = new Float32Array(256 * 120), one = new Float32Array(256); for (let i = 0; i < out.length; i += 256) { a.read(one, 0, 256, 2000); out.set(one, i); } const level = t => db(rms(out.slice(t * R, t * R + 218)));
  near(level(.39), level(.3), 1); assert.ok(level(.445) < level(.3) - 40); assert.ok(above(out, 6000) < above(out.slice(0, .38 * R), 6000) + 3, `${above(out, 6000)} dB`);
});

test('a place of the piece begins in the middle of a song: he takes a new breath, and all else is as in the whole song, also the vibrato of a note that is held', () => {
  const song = [60, 62, 64, 65, 64, 62, 60].map((note, i) => ({ note, at: i * 1.2, dur: 1.2 })), list = (x, by = 0) => song.map(e => ({ ...e, at: e.at - by, ...(e.at + e.dur <= x + .02 ? { past: true } : e.at < x - .01 && { opens: x - by }) })), own = l => { const o = sing(l, throats(l), 'tenor', 0); return l.map(e => o.get(e)); }, all = own(song);
  const mid = own(list(4.1)); mid.forEach((n, i) => assert.deepEqual(n, all[i], `${i}`)); const first = own(list(3.6)); first.forEach((n, i) => { if (i !== 3) return assert.deepEqual(n, all[i], `${i}`); assert.ok(n.early > 0 && !all[3].early); near(n.breath[1][1] - n.breath[0][1], 20, 1e-6); near(n.breath[1][1], all[3].breath[0][1], 1e-6, 'as loud as in the song'); assert.deepEqual(n.vibrato, all[3].vibrato); });
  const late = own(list(4.1, 7.1)); late.forEach((n, i) => { const f = curved(n.vibrato), g = curved(all[i].vibrato); for (let t = .1; t < 1.1; t += .05) near(f(t), g(t), 1e-6, `${i}: it began before the tape`); });
  const tape = l => sorted(l.map(e => ({ id: 'tenor', force: .7, voice: 0, ...e })), about, R).notes, [a, b] = [song, list(4.1)].map(tape), [c, d] = [a[3], b[3]]; near(d.opens, 4.1 * R, .01); for (const k of ['at', 'end', 'rise', 'enter', 'lead', 'turn', 'gain', 'path', 'vibrato', 'breath']) assert.deepEqual(d[k], c[k], k); assert.ok(b[4].enter === 2 && a[4].turn === b[4].turn);
});
test('a note that one hears in two blocks is the same note both times, and it is no chord', () => {
  const song = [{ note: 60, at: 0, dur: 1 }, { note: 62, at: 1, dur: 8 }, { note: 64, at: 9, dur: 1 }].map(e => ({ id: 'tenor', force: .7, voice: 0, ...e })), held = { ...song[1], cut: { at: 3, fall: .5 }, w: 1 }, list = [song[0], held, { ...song[1], again: held, opens: 7, lies: -2, w: 5 }, { ...song[2], lies: -2 }], [, a, b, c] = sorted(list, about, R).notes, [, x, y] = sorted(song, about, R).notes; for (const n of [a, b]) for (const k of ['enter', 'turn', 'gain', 'vibrato', 'breath']) assert.deepEqual(n[k], x[k], k); assert.ok(a.opens === null && b.opens === 7 * R && b.again && !a.again); assert.ok(!a.bound && b.bound && c.enter === 2, 'and the next one comes from it'); near(c.path[0][1], y.path[0][1], 1e-6);
});
