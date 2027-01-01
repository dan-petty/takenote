// node --test src/core/timing.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { follow } from './beat.js'; import { countIn, countTo, delayOf, finer, fitting, judge, numbered, windowsOf } from './timing.js'; import fs from 'node:fs';
const { parse } = await import('./score.js'), near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), rhythm = (body, more = 'M:4/4\nQ:1/4=60') => parse(`X:1\n${more}\nL:1/4\nK:C\n${body}\n`);
/** The same noise each time. */
const noise = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5) * 2;

test('he counts one whole bar, and the first note comes exactly after it', () => {
  for (const [more, n] of [['M:4/4\nQ:1/4=60', 4], ['M:3/4\nQ:1/4=90', 3], ['M:6/8\nQ:3/8=60', 2], ['M:2/4\nQ:1/4=100', 4]]) {
    const s = rhythm(more.includes('6/8') ? 'c3/2 c3/2|c3/2 c3/2|]' : more.includes('3/4') ? 'c c c|c3|]' : more.includes('2/4') ? 'c c|c2|]' : 'c c c c|c4|]', more), all = follow(s), line = countIn(all, 0, s.length), count = line.beats.filter(b => b.count);
    assert.equal(count.length, n, more); near(line.at(s.events[0].start), line.lead); near(count.at(-1).end, line.lead, 1e-3); line.beats.slice(1).forEach((b, i) => { near(b.t, line.beats[i].end, 1e-3); assert.equal(b.k, (line.beats[i].k + 1) % b.of); });
  }
});
test('who plays slowly gets more beats, on the same places of the music', () => {
  const waltz = follow(rhythm('c/c/c/|c3/2|]', 'M:3/8\nQ:3/8=60')), slow = finer(waltz, .5); assert.deepEqual(waltz.map(b => b.of), [1, 1]); assert.deepEqual(finer(waltz, 1), waltz); assert.deepEqual(slow.map(b => [b.k, b.of]), [[0, 3], [1, 3], [2, 3], [0, 3], [1, 3], [2, 3]]); slow.forEach((b, i) => near(b.t, i / 3, 1e-3)); near(slow.at(-1).end, waltz.at(-1).end);
  const four = finer(follow(rhythm('c c c|]', 'M:3/4\nQ:1/4=60')), .5); assert.deepEqual(four.map(b => b.k), [0, 1, 2, 3, 4, 5]); near(four[1].usual, .5, 1e-3); const { beats, lead } = countIn(slow, 0, 2, .5); assert.equal(beats.filter(b => b.count).length, 3); near(lead, 2, 1e-2);
  const many = follow(rhythm('c c c c|]', 'M:4/4\nQ:1/4=60')); assert.deepEqual(finer(many, .5).map(b => b.parts), [2, 2, 2, 2]); assert.deepEqual(finer(many, .4).map(b => b.parts), [4, 4, 4, 4]); // eight beats in a bar are more than a baton can show
  const two = finer(follow(rhythm('c/c/c/ c3/2|]', 'M:6/8\nQ:3/8=54')), .75, 1); assert.deepEqual(two.map(b => [b.k, b.of, b.parts]), [[0, 2, 3], [1, 2, 3]]); // slowly too, 6/8 keeps its two large beats
});

test('a passage from the middle of a piece has its own beats and nothing else', () => { const s = rhythm('c c c c|d d d d|e e e e|f4|]'), line = countIn(follow(s), 4, 12), own = line.beats.filter(b => !b.count); assert.deepEqual(own.map(b => b.bar), [2, 2, 2, 2, 3, 3, 3, 3]); near(line.at(4), 4); near(line.length, 12, 1e-3);
  const slow = countIn(follow(s), 4, 12, .5); assert.deepEqual(slow.beats.map(b => +b.t.toFixed(2)), Array.from({ length: 12 }, (_, i) => i * 2)); near(slow.at(5), 10); });
// ---- he counts a piece in ----
const DATA = new URL('../../data/scores/', import.meta.url), all = fs.readdirSync(DATA).filter(f => f.endsWith('.abc')).map(f => { const s = parse(fs.readFileSync(new URL(f, DATA), 'utf8')); return { id: f.slice(0, -4), s, beats: follow(s) }; }), SPEEDS = Array.from({ length: 21 }, (_, i) => .5 + i * .05);
/** The count of a piece from a text: its numbers, and the knocks as seconds before the music. */
const said = (body, more, from = 0, speed = 1) => { const c = countTo(finer(follow(rhythm(body, more)), speed, numbered), from, speed); return { ...c, numbers: c.beats.map(b => b.say).join(' '), strong: c.strokes.filter(k => k.role === 'beat').map(k => +((c.from - k.start) / speed).toFixed(2)), soft: c.strokes.filter(k => k.role === 'between').length }; };
test('he counts each piece in, from each place and at each speed: the last beat of the count is one beat before the next one of the music, no knock lies on a note, and nobody waits long', () => {
  for (const { id, s, beats } of all) for (const speed of SPEEDS) {
    const own = finer(beats, speed, numbered), places = [0, s.events[0].start, ...[.1, .37, .5, .62, .83, .97].map(k => k * s.length), ...s.bars.filter((_, i) => i % 9 === 0).map(b => Math.max(0, b.at))];
    for (const ask of places) {
      const c = countTo(own, ask, speed), say = `${id} x${speed.toFixed(2)} from ${ask.toFixed(2)}`, next = own.find(b => b.t >= c.from - 1e-3) ?? own[0], one = next.usual; assert.ok(c.beats.length, say); assert.ok(c.from <= ask + 1e-6 && ask - c.from <= Math.max(.06, ...own.map(b => b.end - b.t)) + 1e-3, `${say}: the music begins at ${c.from}`);
      near(next.t - c.beats.at(-1).t, one, 1e-6); c.beats.slice(1).forEach((b, i) => near(b.t - c.beats[i].t, one, 1e-6)); assert.ok(c.beats.every(b => b.t < c.from - 1e-3 && b.of === next.of && b.count), say); c.beats.forEach((b, i) => assert.equal(b.k, (((next.k - c.beats.length + i) % b.of) + b.of) % b.of, say));
      for (const k of c.strokes) assert.ok((c.from - k.start) / speed >= .12, `${say}: a knock ${((c.from - k.start) / speed).toFixed(3)} s before the music`); near(c.lead, (c.from - c.beats[0].t) / speed); assert.ok(c.lead >= 1.1 && c.lead <= 5.1, `${say}: ${c.lead.toFixed(2)} s`); assert.ok(c.strokes.length > 1, say);
    }
  }
});
test('what he counts is what musicians count', () => {
  assert.equal(said('c c c c|]', 'M:4/4\nQ:1/4=100').numbers, '1 2 3 4'); assert.equal(said('c c c c|]', 'M:4/4\nQ:1/4=180').numbers, '1 2 3 4 1 2 3 4'); assert.equal(said('c c|]', 'M:2/4\nQ:1/4=100').numbers, '1 2 1 2'); assert.equal(said('c c c|]', 'M:3/4\nQ:1/4=90').numbers, '1 2 3');
  const six = said('c/c/c/ c/c/c/|]', 'M:6/8\nQ:3/8=84'); assert.equal(six.numbers, '1 2 1 2'); assert.equal(said('c/c/c/ c/c/c/|]', 'M:6/8\nQ:3/8=60', 0, .6).numbers, '1 2 3 4 5 6', 'a slow 6/8 in six'); assert.equal(said('c/c/c/|c3/2|]', 'M:3/8\nQ:3/8=60', 0, .6).numbers, '1 2 3', 'a slow 3/8 in three'); assert.equal(said('c/c/c/|c3/2|]', 'M:3/8\nQ:3/8=100').numbers, '1 2 3 4', 'four fast bars');
  const waltz = said('c c c|]', 'M:3/4\nQ:1/4=80', 0, .5); assert.equal(waltz.numbers, '1 2 3', 'a slow 3/4 stays in three'); assert.equal(waltz.soft, 3, 'and between its beats there is a soft knock');
});
test('a piece that begins with an upbeat is counted through to it', () => {
  const quarter = said('c|c c c c|]', 'M:4/4\nQ:1/4=120'); assert.equal(quarter.numbers, '1 2 3 4 1 2 3'); assert.deepEqual(quarter.strong.slice(-1), [.5]); const eighth = said('c/|c c c c|]', 'M:4/4\nQ:1/4=120'); assert.equal(eighth.numbers, '1 2 3 4'); assert.deepEqual(eighth.strong, [1.75, 1.25, .75, .25], 'the note is the second half of four');
  assert.equal(said('c|c c c c|]', 'M:4/4\nQ:1/4=72').numbers, '1 2 3', 'the rest of a slow bar is enough'); const hair = said('c/8|c c c c|]', 'M:4/4\nQ:1/4=100'); assert.equal(hair.numbers, '1 2 3 4'); assert.equal(said('z/ c/ c c c|]', 'M:4/4\nQ:1/4=100').from, 0, 'a rest at the beginning is a part of the music');
});
test('from the middle he counts to the beat that sounds there, and who has no meter gets no count', () => { const s = 'c c c c|d d d d|e e e e|f4|]', c = said(s, 'M:4/4\nQ:1/4=120', 3.2); assert.equal(c.from, 3); assert.equal(c.numbers, '1 2 3 4 1 2'); assert.equal(said(s, 'M:4/4\nQ:1/4=120', .03).from, 0); assert.equal(countTo([], 0), null); });
test('the knocks are as loud as the piece begins: softer before a quiet beginning, but never lost and never louder than in the practice rooms', () => {
  const db = (id, from = 0) => 20 * Math.log10(fitting(all.find(p => p.id === id).s.events, from)); for (const { id, s } of all) for (let t = 0; t < s.length; t += s.length / 7) assert.ok(db(id, t) >= -10 - 1e-9 && db(id, t) <= 0, `${id} from ${t}: ${db(id, t)}`);
  assert.ok(db('vienna-1824') < db('bayreuth-1876') - 6, 'the symphony begins very softly'); near(db('bolero'), db('bayreuth-1876'), 2.5); /* all of this piece is soft, and the mixer makes it as loud as the others */ assert.ok(db('ode-to-joy-grows') < db('ode-to-joy-grows', all.find(p => p.id === 'ode-to-joy-grows').s.length * .9) - 3, 'at the end all play'); assert.equal(fitting([]), 1);
  const c = countTo(all.find(p => p.id === 'paris-1830').beats, 0, 1, []); near(c.strokes[0].gain / c.strokes[1].gain, 1.25); near(c.strokes[2].gain, c.strokes[0].gain);
});
test('no tap can belong to two notes, also when they are very fast', () => { for (const gap of [.08, .15, .3, 1, 3]) for (const room of [.12, .2]) { const times = [0, gap, 3 * gap, 3.5 * gap], w = windowsOf(times, .8, room); w.forEach((a, i) => { assert.ok(a.good < a.reach); if (i) assert.ok(times[i - 1] + w[i - 1].reach < times[i] - a.reach); }); } });
/** A judge who knows already that this visitor has no offset. */
const plain = (notes, o) => judge(notes, { from: 0, ...o });
test('the judge tells good, early, late, left out and too many', () => {
  const j = plain([0, 1, 2, 3, 4].map(t => ({ t }))); assert.equal(j.tap(.03).how, 'good'); assert.equal(j.tap(.76).how, 'early'); assert.equal(j.tap(2.24).how, 'late'); assert.equal(j.tap(2.3).how, 'extra'); assert.equal(j.tap(2.5).how, 'extra'); assert.deepEqual(j.news(3.2).map(n => [n.i, n.how]), [[0, 'good'], [1, 'early'], [2, 'late']]); assert.deepEqual(j.news(3.4), [{ i: 3, how: 'missed' }]); assert.deepEqual(j.news(3.5), []); assert.equal(j.tap(4).i, 4);
  const r = j.result(); assert.deepEqual([r.good, r.near, r.early, r.missed, r.extra], [2, 2, 1, 1, 2]);
});
test('another note at the right time can be corrected, and it counts only a little', () => { const j = plain([{ t: 0, note: 60 }, { t: 1, note: 62 }]); assert.equal(j.tap(0, 61).how, 'wrong'); assert.deepEqual(j.news(0), [{ i: 0, how: 'wrong' }]); assert.equal(j.tap(.05, 60).how, 'good'); assert.deepEqual(j.news(.1), [{ i: 0, how: 'good' }]); assert.equal(j.tap(1, 62).how, 'good'); const r = j.result(); assert.equal(r.slips, 1); assert.ok(r.share > .7 && r.share < 1); });
test('a player who does nothing gets nothing, and one who taps wildly gets little', () => { const notes = Array.from({ length: 12 }, (_, i) => ({ t: i / 2 })), none = plain(notes); assert.equal(none.news(99).length, 12); assert.equal(none.result().share, 0); const wild = plain(notes); for (let t = 0; t < 6; t += .07) wild.tap(t); assert.ok(wild.result().share < .3, String(wild.result().share)); });
test('who taps with him while he counts loses nothing', () => { const j = plain([4, 5, 6, 7].map(t => ({ t }))); for (const t of [0, 1, 2, 3]) assert.equal(j.tap(t).how, 'count'); for (const t of [4, 5, 6, 7]) j.tap(t); assert.equal(j.result().share, 1); });
test('a melody forgives a note at another place, but in a rhythm it is the thing to learn', () => { const times = [0, 1, 2, 4, 5, 6, 7], play = notes => { const j = plain(notes); for (const t of [0, 1, 3, 4, 5, 6, 7]) j.tap(t, 60); return j.result().share; }; assert.ok(play(times.map(t => ({ t, note: 60 }))) > .7); assert.ok(play(times.map(t => ({ t }))) < .5); });

// Visitors with a hand that scatters: a part of the time since their last tap, one beat at most because the clicks go on, and 20 ms at least.
const RHYTHMS = { 'long and short': [0, 2, 3, 4, 5, 6], 'two in a beat': [0, 1, 1.5, 2, 3, 4, 4.5, 5, 5.5, 6], 'between the beats': [0, .5, 1.5, 2, 3, 4, 5.5, 6] }, BEAT = 60 / 76, LONG = 8;
const gauss = seed => { const r = noise(seed), u = () => (r() + 1) / 2; return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); };
/** A visitor plays many lines. plan(beats): what he does, in beats. early: where he taps by himself. Returns the share of the lines that are fine, and what the judge has learned. */
const visit = (at, { spread, early = -.05, device = 0, room, plan = l => l, lines = 60 }) => { const hand = gauss(11), notes = at.map(b => ({ t: (4 + b) * BEAT })); let from, fine = 0; for (let n = 0; n < lines; n++) { const j = judge(notes, { beat: BEAT, room, from }), taps = plan(at); taps.map((b, i) => (4 + b) * BEAT + early + device + hand() * Math.max(.02, spread * BEAT * Math.min(1, i ? b - taps[i - 1] : 1))).filter(t => t < (4 + LONG) * BEAT + .4).sort((a, b) => a - b).forEach(t => j.tap(t)); const r = j.result(); from = r.own; fine += r.share >= .8; } return { fine: fine / lines, own: from }; };
test('who plays the rhythm passes, also a child, and also on a device that is late', () => {
  for (const [name, at] of Object.entries(RHYTHMS)) for (const device of [0, .06, .15]) for (const [who, o] of Object.entries({ child: { spread: .1, room: .2 }, adult: { spread: .08, room: .18 }, amateur: { spread: .04, early: -.025, room: .12 } })) { const { fine, own } = visit(at, { ...o, device }); assert.ok(fine >= .9, `${who}, ${name}, ${device}: ${fine}`); near(own, (o.early ?? -.05) + device, .045); }
});
test('a wrong rhythm does not pass, and no offset hides it', () => {
  const equal = at => at.map((_, i) => i * LONG / at.length), swapped = at => { const i = at.findIndex((b, i) => Math.abs((at[i + 1] ?? LONG) - b - ((at[i + 2] ?? LONG) - at[i + 1])) > .1); return at.map((b, k) => (k === i + 1 ? at[i] + (at[i + 2] ?? LONG) - at[i + 1] : b)); }, later = by => at => at.map(b => b + by);
  for (const [name, at] of Object.entries(RHYTHMS)) for (const device of [0, .15]) for (const [what, plan] of Object.entries({ equal, swapped, 'a beat late': later(1), 'a beat early': later(-1), 'half a beat late': later(.5) })) { const { fine } = visit(at, { spread: .04, room: .2, device, plan }); assert.ok(fine <= .05, `${what}, ${name}, ${device}: ${fine}`); }
});
test('who taps all the time does not pass, also in a line that is full of short notes, and one tap too many is a slip', () => {
  const at = [0, .25, .5, .75, 1, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], o = { spread: .02, room: .14 }; assert.equal(visit(at, { ...o, plan: () => Array.from({ length: 16 }, (_, i) => i / 4) }).fine, 0); assert.equal(visit(at, { ...o, plan: l => [...l, 1.5].sort((a, b) => a - b) }).fine, 1);
});
test('the first taps show what is usual, and then an early sign becomes a good one', () => {
  const j = plain([0, 1, 2, 3, 4, 5].map(t => ({ t }))), late = .17; assert.equal(j.tap(late).how, 'late'); assert.deepEqual(j.news(late), [{ i: 0, how: 'late' }]); for (let t = 1; t < 6; t++) j.tap(t + late); assert.ok(j.news(6).some(n => n.i === 0 && n.how === 'good')); assert.equal(j.result().good, 6);
  const next = judge([{ t: 0 }], { from: j.result().own }); assert.equal(next.tap(late).how, 'good', 'the next line begins with it');
});
/** Taps with clicks that come every .7 seconds, by a hand that scatters. */
const GAP = .7, clicked = (hand, late, spread, n = 8) => Array.from({ length: n }, (_, i) => (i + 4) * GAP + late + spread * hand());
test('the delay is that of the hand, however late the headphones are, and a slip or a tap that is left out does no harm', () => {
  for (const late of [-.15, -.05, 0, .06, .15, .3, .45]) { const taps = clicked(gauss(3), late, .02), slip = taps.with(2, taps[2] - .3), gone = taps.toSpliced(4, 2); for (const l of [taps, slip, gone, [...slip].reverse()]) { const d = delayOf(l, GAP); assert.ok(d.ok, `${late}`); near(d.by, late, .03); } }
});
test('a child and somebody who trembles can measure it too, and wild taps or too few give nothing', () => {
  const pass = f => Array.from({ length: 300 }, f).filter(l => delayOf(l, GAP).ok).length / 300, hand = gauss(5), any = noise(77), wild = () => Array.from({ length: 8 }, () => 5 + 2.8 * any());
  for (const late of [0, .3]) { assert.ok(pass(() => clicked(hand, late, .1 * GAP)) > .95, 'a child'); assert.ok(pass(() => clicked(hand, late, .14 * GAP)) > .75, 'a hand that trembles'); } assert.ok(pass(wild) < .15); assert.equal(delayOf(clicked(hand, .1, 0, 4), GAP).ok, false); assert.equal(delayOf([], GAP).ok, false);
});
test('the judge says it when all taps are suddenly at another place, and a wrong rhythm is no new place', () => {
  const hand = gauss(7), line = (at, jump, plan = l => l) => { const j = judge(at.map(b => ({ t: (4 + b) * BEAT })), { beat: BEAT, room: .18, from: -.03 }); for (const b of plan(at)) j.tap((4 + b) * BEAT - .03 + jump + .03 * hand()); return j.result().far; };
  for (const [name, at] of Object.entries(RHYTHMS)) { for (const jump of [-.25, .2, .3]) near(line(at, jump) ?? NaN, jump - .03, .05); for (let i = 0; i < 20; i++) { assert.equal(line(at, 0), null, name); assert.equal(line(at, 0, l => l.slice(0, 2)), null, name); } }
});
