// node --test src/sound/players.test.mjs   how players shape their notes: shape.js, express.js and places.js
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { express, ground, hurries, MOST, tempo } from './express.js'; import { placesOf, soundOf } from './places.js'; import { familyOf, joint, shape } from './shape.js'; const { parse } = await import('../core/score.js');
const read = f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}.json`, import.meta.url), 'utf8')), S = read('sounds').items, bands = read('ensembles').items, near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
const bars = n => Array.from({ length: n }, (_, i) => ({ n: i + 1, at: 2 * i })), line = (n, long = .5, more = () => ({})) => Array.from({ length: n }, (_, i) => ({ voice: 0, id: 'violin', note: 60 + [0, 2, 4, 5, 7, 5, 4, 2][i % 8], start: i * long, dur: long - .02, force: .6, ...more(i) }));

test('each held sound of the list starts within 10 to 60 ms and ends within 120 to 400 ms, and a short note still speaks', () => {
  for (const id of Object.keys(S)) for (const force of [.1, .6, 1]) for (const dur of [.05, .1, .3, 1, 4]) { const { rise, fall } = shape(id, force, dur, S[id].release); assert.ok(rise >= .01 - 1e-9 && rise <= .06 + 1e-9 && rise <= Math.max(.01, dur / 4), `${id} ${force} ${dur}: ${rise}`); assert.ok(fall >= .12 && fall <= .4, `${id}: ${fall}`); }
  assert.ok(shape('violin', .9, 1).rise < shape('violin', .2, 1).rise); assert.ok(shape('violin', .5, .1).rise < shape('violin', .5, 1).rise); for (const d of [.05, .2, 2]) for (const s of [true, false]) assert.ok(joint(s, d) >= .03 && joint(s, d) <= .07);
});
test('who can bind, and who sings', () => { for (const id of ['tenor', 'choir']) assert.ok(familyOf(id).sings, id); for (const id of ['violin', 'trombone', 'flute', 'oboe', 'french-horn']) assert.ok(familyOf(id).binds && !familyOf(id).sings, id); for (const id of ['pipe-organ', 'grand-piano', 'harp']) assert.ok(!familyOf(id).binds, id); });

test('a bass that comes again and again breathes after each turn and plays no turn like another one, and an accompaniment goes on', () => {
  const l = line(80, 1, i => ({ id: 'cello', dur: 1 })), { notes } = express(l, { bars: bars(40) }), db = n => 28 * Math.log10(n.force / n.e.force), turns = Array.from({ length: 10 }, (_, k) => notes.slice(8 * k, 8 * k + 8)), gap = i => notes[i + 1].start - notes[i].start - notes[i].dur;
  for (let i = 0; i < 79; i++) { if (i % 8 === 7) assert.ok(gap(i) > .015 && gap(i) < .1, `${i}: ${gap(i)}`); else near(gap(i), 0, 1e-9); } const loud = turns.map(t => t.reduce((s, n) => s + db(n), 0) / 8); assert.ok(Math.max(...loud) - Math.min(...loud) > .5 && Math.max(...loud) - Math.min(...loud) < 2); for (const t of turns) assert.ok(db(t[4]) > db(t[0]) - 1);
  const of = l => { const c = l.map(e => ({ start: e.start, list: [e] })); return ground(c, c.map((x, i) => (c[i + 1]?.start ?? x.start + 1) - x.start)); }; assert.equal(of(l), 8); assert.equal(of(line(80, .25)), 0, 'a quick figure'); assert.equal(of(line(40, 1)), 0, 'five times'); assert.equal(of(line(80, 1, () => ({ note: 60 }))), 0, 'one note'); assert.equal(of(line(80, 1, i => ({ note: i === 50 ? 61 : 60 + [0, 2, 4, 5, 7, 5, 4, 2][i % 8] }))), 0, 'it changes');
});

test('a piece that gets faster to its end does not slow down in its last bar, and one with another meter there still does', () => {
  const list = pace => { let at = 0; return Array.from({ length: 16 }, (_, i) => { const b = { n: i + 1, at, w: i }; at += pace(i); return b; }); }, fast = list(i => 2 - .05 * i), even = list(() => 2), slow = list(i => 2 + .05 * i), last = l => { const end = l.at(-1).at + 1, { at } = tempo(end + .5, l, end); return (at(end) - at(end - .2)) / .2; };
  assert.ok(hurries(fast)); near(last(fast), 1, .02); for (const l of [even, slow, even.map(b => ({ ...b, at: b.at - Math.max(0, b.n - 9), w: b.w - Math.max(0, b.n - 9) / 2 }))]) { assert.ok(!hurries(l)); assert.ok(last(l) > 1.15); } assert.ok(!hurries(fast.slice(0, 6))); assert.ok(!hurries(bars(16)));
});
test('a plucked string has the sound of one player or of a section, and each of these recordings is there', () => {
  const place = n => ({ of: () => ({ players: n }) }), e = { id: 'cello', voice: 0, pluck: true }; assert.equal(soundOf(e, place(1)), 'cello-pizzicato'); assert.equal(soundOf(e, place(8)), 'cellos-pizzicato'); assert.equal(soundOf({ ...e, pluck: false }, place(8)), 'cello'); assert.equal(soundOf({ ...e, id: 'viola' }, place(8)), 'viola');
  for (const id of ['violin', 'cello', 'double-bass']) for (const n of [1, 8]) assert.ok(S[soundOf({ ...e, id }, place(n))]?.files, id);
});
test('the tempo moves in phrases and slows down at the end, and the way back to the score is exact', () => {
  const { at, back } = tempo(32, bars(16), 31.5); for (let s = 0; s <= 32; s += .37) near(back(at(s)), s, 1e-9); const speed = s => .1 / (at(s + .1) - at(s)); for (let s = 0; s < 28; s += .5) near(speed(s), 1, .02); assert.ok(speed(4) > speed(.2)); assert.ok(speed(31.4) < .85 && speed(31.4) > .7); for (let s = 0; s < 32; s += .1) assert.ok(at(s + .1) > at(s));
});
test('at a slow speed a breath, a gap and a shift last as long for the ear as at full speed, and no longer', () => {
  for (const id of ['come-again', 'canon', 'vienna-1781', 'maple-leaf-rag']) { const { events, bars } = parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8')), at_ = speed => express(events, { bars, speed }), end = Math.max(...events.map(e => e.start)) - 3 /* the slower end is a part of the music */, full = at_(1), much = (x, speed) => x.notes.filter(n => n.e.start < end).map(n => [(n.start - n.e.start) / speed, n.e.dur ? (x.at(n.e.start + Math.min(n.e.dur, n.e.long) /* under a slur it goes on a moment */) - n.start - n.dur) / speed : 0]), most = much(full, 1);
    for (const speed of [.5, 1.5]) { const now = much(at_(speed), speed); now.forEach((n, i) => n.forEach((v, k) => { if (speed < 1) near(v, most[i][k], .004); else assert.ok(Math.abs(v) <= Math.abs(most[i][k]) + .001, `${id} ${speed}: ${v}, and ${most[i][k]} at full speed`); })); } }
});
test('a dot is no rest: a phrase goes on over it, and ends where the score has a rest', () => {
  const loud = l => express(l, { bars: bars(8) }).notes.map(n => n.force / n.e.force), list = dur => line(16, .5, () => ({ note: 60, dur, long: .5 })).map(e => (e.start >= 4 ? { ...e, start: e.start + 1 } : e)), even = loud(list(.5)), dots = loud(list(.25)); dots.forEach((v, i) => near(v, even[i], 1e-9));
});
test('a single note moves at most 15 ms against the curve of all, so nothing drifts', () => { const e = line(64), { notes, at, back } = express(e, { bars: bars(16) }); notes.forEach((n, i) => { assert.equal(n.e, e[i]); near(n.start, at(e[i].start), MOST + 1e-9); near(back(n.start), e[i].start, .02); }); assert.ok(new Set(notes.map(n => (n.start - at(n.e.start)).toFixed(5))).size > 40); });
test('the same piece is played the same each time, and a machine as it is written', () => { const e = line(40); assert.deepEqual(express(e, { bars: bars(10) }).notes, express(e, { bars: bars(10) }).notes); const { notes, at } = express(e, { bars: bars(10), free: false }); for (const [i, n] of notes.entries()) assert.deepEqual([n.start, n.dur, n.force, n.swell], [e[i].start, e[i].dur, e[i].force, 0]); assert.equal(at(7), 7); });
test('a held note that gets softer does so in the time of the players, and has no swell of its own', () => {
  const e = { ...line(6, 2)[0], grow: [[0, 1], [1, .5]] }, l = [e, ...line(6, 2).slice(1)]; for (const free of [true, false]) { const { notes: [n, next], at } = express(l, { bars: bars(6), free }); assert.equal(n.grow.length, 2); assert.ok(Math.abs(n.grow[1][0] - (at(e.start + 1) - n.start)) < 1e-9); assert.ok(Math.abs(n.grow[1][1] - .5 ** 1.4) < 1e-9); assert.equal(n.swell, 0); assert.equal(next.swell > 0, free); }
});
test('higher is a little louder, a repeated note leaves a gap, and only a long note swells', () => {
  const up = express(line(24, .5, i => ({ note: 48 + i })), { bars: bars(6) }).notes, mean = l => l.reduce((s, n) => s + 28 * Math.log10(n.force / n.e.force), 0) / l.length, high = mean(up.slice(16)) - mean(up.slice(0, 8)); assert.ok(high > .8 && high < 3, `${high} dB`); for (const n of up) assert.ok(Math.abs(28 * Math.log10(n.force / n.e.force)) < 3.5);
  const same = express(line(8, .5, () => ({ note: 60, dur: .5 })), { bars: bars(2) }).notes, step = express(line(8, .5, () => ({ dur: .5 })), { bars: bars(2) }).notes, gap = l => l[3].start - l[2].start - l[2].dur; assert.ok(gap(same) > .015); near(gap(step), 0, 1e-9);
  const [long, short] = [2, .4].map(d => express(line(3, d), { bars: bars(3) }).notes[1].swell); assert.ok(long > 1 && long <= 2); assert.equal(short, 0);
});

test('the players sit as on the stage: the first violins at the left, the basses at the right, the drums at the back', () => {
  const e = bands.find(b => b.kind === 'orchestra' && b.players.some(p => p.inst === 'double-bass') && b.players.some(p => p.inst === 'timpani')), ids = ['violin', 'violin', 'double-bass', 'timpani'], { room, of } = placesOf(ids.map(id => ({ id })), e); assert.equal(room, 'hall'); assert.ok(of(0).pan < of(2).pan); assert.ok(of(3).far > of(0).far); assert.ok(of(0).players > 3); assert.equal(of(3).players, 1); assert.ok(of(0).spread > 0);
});
test('every ensemble of the stage has places for all its players', () => { for (const e of bands) { const { of } = placesOf(e.players.map(p => ({ id: p.inst })), e); e.players.forEach((_, i) => { const p = of(i); assert.ok(Math.abs(p.pan) <= .9 && p.far >= 0 && p.far <= 1 && p.players >= 1 && p.spread >= 0, `${e.id} ${JSON.stringify(p)}`); }); } });
test('one player is in the middle, two hands are one player, and drums alone keep the beat', () => { assert.equal(placesOf([{ id: 'cello' }]).of(0).pan, 0); const { of } = placesOf([{ id: 'grand-piano', hand: 'right' }, { id: 'grand-piano', hand: 'left' }]); assert.deepEqual(of(0), of(1)); assert.ok(placesOf([{ id: 'snare-drum' }]).steady); assert.ok(placesOf([{ id: 'electric-guitar' }, { id: 'violin' }]).steady); assert.ok(!placesOf([{ id: 'cello' }]).steady); });
