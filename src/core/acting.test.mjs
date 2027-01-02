// node --test src/core/acting.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { BOW, BREATH, HANDS, STILL, act, bow, fields, learn, stillAt, wait } from './acting.js'; import { LEFT } from './arm.js'; import { REST, SETUP, beatAt, follow, meterOf, pose } from './beat.js'; import { mime } from './mime.js'; import { countIn } from './timing.js'; import { calm, less, long, parts, rooms } from '../../tools/limbs.mjs';
const { parse } = await import('./score.js'), { placesOf } = await import('../sound/places.js'), { SIDE } = await import('../sound/sides.js'), read = f => fs.readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8');
/** Each piece of the page with the places of its players, and a metronome. played: bpm says how many beats a minute, and 0 is the tempo of the piece. */
const pieces = JSON.parse(read('ensembles.json')).items.filter(e => e.piece?.score).map(e => { const s = parse(read(`scores/${e.piece.score}.abc`)), place = placesOf(s.voices, e); return { id: e.piece.score, s, side: v => Math.max(-1, Math.min(1, place.of(v).pan / SIDE)) }; });
const played = ({ s, side }, bpm) => { const beats = follow(s), k = bpm ? 60 / bpm / beats[0].usual : 1; return learn(beats.map(b => ({ ...b, t: b.t * k, end: b.end * k, usual: b.usual * k })), s.events.map(e => ({ ...e, start: e.start * k })), side); };
const room = (bpm, meter = '4/4', bars = 9) => { const n = meterOf(meter).beats.length, out = []; let t = 0; for (let i = 0; i < bars * n; i++) { const b = beatAt({ ...SETUP, meter, bpm }, Math.floor(i / n), i % n); out.push({ ...b, t, end: t += b.usual }); } return out; };
const at = (beats, t) => { const p = pose(beats, t); return fields(act(beats, p.i, p.f, p.at.slice(2)), p.at); }, rests = p => fields(p, REST), waits = (t, quiet) => wait(t, quiet, Infinity) /* somebody is there all the time */;

test('the same moment gives the same pose, in whatever order one asks, and the baton and the beard stay as beat.js has them', () => {
  const beats = played(pieces[3]), times = Array.from({ length: 60 }, (_, i) => i * .37 - .5), first = times.map(t => at(beats, t)); assert.deepEqual(times.toReversed().map(t => at(played(pieces[3]), t)).toReversed(), first);
  times.forEach((t, i) => { const p = pose(beats, t).at; assert.deepEqual([first[i].beard, first[i].carry], [p.slice(2), 0]); });
});
test('nothing of him jumps or hurries, in each piece as it is played, at 40, at 100 and at 200, and with a metronome', () => {
  for (const p of pieces) for (const bpm of [0, 40, 100, 200]) { const beats = played(p, bpm); calm(`${p.id} at ${bpm || 'its tempo'}`, t => at(beats, t), beats[0].t - 1, beats.at(-1).end); }
  for (const [bpm, meter] of [[30, '4/4'], [72, '3/4'], [100, '6/8'], [200, '4/4'], [300, '2/4']]) { const beats = room(bpm, meter); calm(`${meter} at ${bpm}`, t => at(beats, t), -1, beats.at(-1).end); }
});
test('the weight falls into the beat: he is lowest a moment after it, most of all on the first one, and rises before the next', () => { for (const bpm of [50, 90, 160]) {
  const beats = room(bpm), low = beats.slice(4, 12).map(b => { let best = [-1, 0]; for (let f = -.3; f < .7; f += .01) { const { sink } = at(beats, b.t + f * b.usual); if (sink > best[0]) best = [sink, f]; } assert.ok(best[1] > .02 && best[1] < .25, `${bpm}, beat ${b.k + 1}: ${best[1]}`); assert.ok(best[0] - at(beats, b.t + .6 * b.usual).sink > .004); return best[0]; }); assert.ok([1, 2, 3].every(k => low[0] > low[k] + .004), `${bpm}: ${low}`);
} });
/** A piece in 4/4 in which voice 0 always plays, and the others come in after a rest, as [voice, beat, side]. loud(beat): how loud it is there. */
const invented = (come, loud = () => .6, n = 40, bpm = 80) => { const beats = room(bpm, '4/4', n / 4).map((b, i) => ({ ...b, loud: loud(i) })), one = beats[0].usual, events = beats.map(b => ({ voice: 0, start: b.t, dur: one, notes: 1 })); for (const [voice, at] of come) for (let i = at; i < at + 4; i++) events.push({ voice, start: i * one, dur: one, notes: 1 }); return learn(beats, events.sort((a, b) => a.start - b.start), v => come.find(c => c[0] === v)?.[2] ?? 0); };
test('his eyes and his chest are with the players one beat before they come in, and the left hand gives them the beat when they sit at that side', () => {
  const beats = invented([[1, 12, .8], [2, 25, -.8]]), of = p => fields(act(beats, Math.floor(p), p % 1), REST); assert.deepEqual(beats.cues.map(c => [c.p, c.x]), [[12, .8], [25, -.8]]);
  for (const { p, x } of beats.cues) { const before = of(p - .9), then = of(p + .15), after = of(p + 5), gone = (before.head[1] + before.turn) * Math.sign(x); assert.ok(gone > .15, `beat ${p}: he looks elsewhere`); assert.ok(before.brows[0] > after.brows[0] - .2); const [far, , ahead] = then.left.hand; if (x > 0) assert.ok(far > .36 && ahead > .22, `beat ${p}: no hand`); else assert.ok(long(less(then.left.hand, LEFT)) < .02, `beat ${p}: the left hand lies before his beard`); assert.ok(long(less(after.left.hand, LEFT)) < .02, 'the hand goes back to the hip'); }
});
test('he is larger where it is loud, listens where it gets soft, and shows from its beginning what grows', () => {
  const beats = invented([], i => (i < 8 ? .85 : i < 16 ? .3 : i < 32 ? .3 + (i - 16) * .036 : .9)), of = p => fields(act(beats, Math.floor(p), p % 1), REST), span = (a, b) => { const l = Array.from({ length: 40 }, (_, i) => of(a + (b - a) * i / 40).sink); return Math.max(...l) - Math.min(...l); }, near = (p, hand, d = .09) => assert.ok(long(less(of(p).left.hand, HANDS[hand])) < d, `beat ${p}: ${of(p).left.hand.map(v => v.toFixed(2))} is not ${hand}`);
  assert.ok(span(3, 6) > 1.4 * span(11, 14)); assert.ok(of(12.6).lean[0] > of(4.6).lean[0] + .03, 'he leans in'); near(2.5, 'loud'); near(10, 'ear'); near(17.5, 'low', .12); near(30.5, 'high', .12); assert.ok(of(30.5).left.hand[1] > of(24).left.hand[1] && of(24).left.hand[1] > of(18).left.hand[1] + .03, 'the hand rises with the music');
});
test('who is counted in sees him breathe, count with small movements and look at him, and then he gets his entry, also after one short bar', () => {
  for (const meter of ['4/4', '3/4']) {
    const plain = room(80, meter, 8).map(b => ({ ...b, loud: .7 })), { beats, lead, at } = countIn(plain, 0, plain.at(-1).end), n = beats.filter(b => b.count).length, notes = plain.filter(b => b.bar !== 3 && b.bar !== 4).map(b => ({ voice: 0, start: at(b.t), dur: b.usual })); learn(beats, notes);
    const of = p => fields(act(beats, Math.floor(p), p - Math.floor(p)), REST), span = (a, b) => { const l = Array.from({ length: 60 }, (_, i) => of(a + (b - a) * i / 60).sink); return Math.max(...l) - Math.min(...l); }, hand = p => of(p).left.hand; assert.equal(n, lead / beats[0].usual);
    assert.ok(long(less(hand(-.25), HANDS.breath)) < .2, 'the breath'); for (let p = 1; p < n - 1.3; p += .25) { const { head, turn, eyes } = of(p); assert.ok(Math.abs(head[1] + turn) < .05 && long(less(hand(p), LEFT)) < .02, `${meter}, beat ${p}`); assert.ok(eyes[1] > .5); } assert.ok(span(0, n - 1) < .8 * span(n + 3, n + 6));
    assert.deepEqual(beats.cues.map(c => c.p), [n, n + 5 * plain[0].of]); for (const { p } of beats.cues) assert.ok(hand(p + .15)[2] > .28, `${meter}: no hand at beat ${p}`);
  }
});
test('without a reason the left hand rests on his hip, and the visitor gets a look every four bars', () => { const beats = room(80), of = p => fields(act(beats, Math.floor(p), p % 1), REST), away = i => Math.abs(of(i).head[1] + of(i).turn); for (let i = 2; i < 26; i++) assert.ok(long(less(of(i).left.hand, LEFT)) < .02, `beat ${i}`); assert.ok(away(14) < .05 && of(14).brows[1] > of(10).brows[1] + .4); assert.ok(away(6) > .08 && away(22) > .15); });
test('he waits quietly from his pose at rest, strokes his beard once in a while, and stands still when nobody comes', () => {
  calm('he waits', t => rests(waits(t)), 0, 40); calm('nobody comes', t => rests(wait(t)), 0, 40); assert.ok(long(less(parts(rests(wait(0))).crown, parts(rests(STILL)).crown)) < .01); const strokes = quiet => { let n = 0, was = false; for (let t = 0; t < 60; t += .1) { const now = long(less(waits(t, quiet).slice(9, 12), HANDS.beard.slice(0, 3))) < .05; n += now && !was; was = now; } return n; }; assert.equal(strokes(false), 3); assert.equal(strokes(true), 0); for (let from = 0; from < 90; from += .7) { const end = stillAt(from), { crown } = parts(rests(wait(end, false, end))); assert.ok(end - from > 25 && end - from < 40, `${from}: ${end}`); assert.ok(Math.abs(end / BREATH - Math.round(end / BREATH)) < 1e-9, 'at the end of a breath'); assert.ok(long(less(crown, parts(rests(STILL)).crown)) < 1e-9); for (let t = end - BREATH; t < end + 30; t += .2) assert.ok(long(less(wait(t, false, end).slice(9, 12), HANDS.beard.slice(0, 3))) > .15, `${from}: his hand is in the beard at ${t.toFixed(1)}`); }
});
test('he holds the last note, closes it on its end, stands still, and bows once with his hat in his hand', () => {
  const beats = played(pieces[3]), z = beats.at(-1), last = fields(act(beats, beats.length - 1, 1), REST); assert.ok(long(less(last.left.hand, HANDS.cut)) < .02); assert.ok(z.end - z.t > 0);
  for (const turns of [false, true]) { calm(turns ? 'he turns and bows' : 'he bows', t => rests(bow(t, turns)), 0, BOW(turns)); const l = Array.from({ length: Math.ceil(BOW(turns) * 50) + 1 }, (_, i) => bow(i / 50, turns)).map(rests); assert.ok(long(less(l[0].left.hand, HANDS.cut)) < 1e-9); const off = l.filter(p => p.hat > 0); assert.ok(off.length > 50); l.forEach((p, i) => { if (p.hat > 0 && p.hat < 1) assert.ok(long(less(p.left.hand, HANDS.brim)) < .04, `${i / 50} s: the hat goes without his hand`); }); assert.equal(l.filter((p, i) => i && p.lean[0] > .3 && l[i - 1].lean[0] <= .3).length, 1, 'one bow'); assert.deepEqual(l.at(-1).left.hand.map(v => +v.toFixed(6)), LEFT); assert.ok(l.at(-1).hat === 0 && Math.abs(l.at(-1).about + (turns ? Math.PI : 0)) < 1e-9 /* to his right: so the staff goes behind him and not over his music stand */); }
});
test('the staff stands beside him while he waits; he takes it up at the start of the upbeat, has it free in his hand at each beat, and puts it down after the last note', () => {
  for (let t = 0; t < 60; t += .5) assert.equal(rests(wait(t)).stand, 1); assert.equal(rests(STILL).stand, 1);
  for (const beats of [room(40), room(200), ...pieces.map(p => played(p))]) { const one = Math.min(1, Math.max(.3, beats[0].usual)) /* the upbeat, see pose() */, first = beats[0].t; assert.ok(at(beats, first - one).stand > .999); let was = 1; for (let f = -1; f < 0; f += .01) { const { stand } = at(beats, first + f * one); assert.ok(stand <= was + 1e-9 && was - stand < .04, `${f}: ${was} to ${stand}`); was = stand; if (f > -.35) assert.equal(stand, 0, `${f}: the staff is not free`); } for (const b of beats) for (const f of [0, .3, .7, .999]) assert.equal(at(beats, b.t + f * (b.end - b.t)).stand, 0); }
  for (const turns of [false, true]) { let was = 0; for (let t = 0; t <= BOW(turns); t += .02) { const { stand } = rests(bow(t, turns)); assert.ok(stand >= was - 1e-9 && stand - was < .05, `${t}: ${was} to ${stand}`); was = stand; } assert.equal(was, 1); assert.equal(rests(bow(0, turns)).stand, 0); }
});
/** The moments in which his eyes are closed, between two times. */
const blinks = (f, from, to) => { const out = []; for (let t = from, a = 0, b = 0; t < to; t += .02) { const c = f(t).eyes[0]; if (b > .9 && b >= a && b > c) out.push(t - .02); a = b; b = c; } return out; };
test('he blinks slowly, about each 4 to 7 seconds, never on the first beat of a bar and never while he gives an entry', () => {
  const gaps = (say, l, least, most) => l.slice(1).forEach((t, i) => assert.ok(t - l[i] > least && t - l[i] < most, `${say}: ${(t - l[i]).toFixed(1)} s near ${t.toFixed(1)} s`)), on = (say, beats, l) => { for (const b of beats) if (b.k === 0) for (const t of l) assert.ok(Math.abs(t - b.t) > Math.min(.3, .3 * b.of * b.usual), `${say}: a blink on the first beat at ${b.t.toFixed(1)} s`); };
  gaps('he waits', blinks(t => rests(waits(t)), 0, 80), 3.9, 7.1); assert.ok(blinks(t => rests(waits(t)), 0, 80).length > 11);
  for (const [bpm, meter] of [[30, '4/4'], [60, '4/4'], [72, '3/4'], [100, '6/8'], [200, '4/4'], [300, '1']]) { const beats = room(bpm, meter, Math.ceil(60 / (60 / bpm * meterOf(meter).beats.length))), l = blinks(t => at(beats, t), 0, beats.at(-1).end); gaps(`${meter} at ${bpm}`, l, 2.9, 9); if (bpm < 300) on(`${meter} at ${bpm}`, beats, l); /* there a bar is shorter than a blink */ assert.ok(l.length > 6); }
  for (const p of pieces) { const { cues, blinks: l } = played(p), beats = played(p).map(b => ({ ...b, t: b.mind.sec })); assert.ok(l.length || beats.at(-1).t < 7, p.id); gaps(p.id, l, 3, 40); on(p.id, beats, l); for (const { p: q } of cues) for (const t of l) { const b = beats[Math.min(q, beats.length - 1) | 0], d = t - b.t; assert.ok(d < -1.8 * b.usual || d > 1.2 * b.usual, `${p.id}: he blinks at the entry at beat ${q}`); } }
});
test('he smiles with his eyes at the visitor and at the end, his lids sink a little where he listens, and his brows come back to calm', () => {
  const beats = room(80), of = p => fields(act(beats, Math.floor(p), p % 1), REST); assert.ok(of(14).eyes[1] > .7 && of(9).eyes[1] < .05); assert.ok(rests(wait(2)).eyes[1] > .7 && rests(wait(6)).eyes[1] < .05); assert.deepEqual(rests(STILL).eyes, [0, 0]);
  const soft = invented([], i => (i < 8 ? .85 : .3)), seen = p => fields(act(soft, Math.floor(p), p % 1), REST), open = [2, 10].map(p => Math.min(...[0, .5, 1, 1.5].map(d => seen(p + d).eyes[0]))); assert.ok(open[0] < .02 && open[1] > .1 && open[1] < .4, open.join(' ')); assert.ok(seen(39.99).eyes[1] > .5 && rests(bow(2.5)).eyes[1] > .8 && rests(bow(BOW())).eyes[1] === 0);
  for (const p of pieces) { const l = played(p); l.forEach((b, i) => { for (const f of [0, .4, .8]) { const { brows, eyes } = fields(act(l, i, f), REST); assert.ok(brows.every(v => v > -.31 && v < 1.01) && eyes.every(v => v > -1e-9 && v < 1 + 1e-9), `${p.id}, beat ${i + 1}: ${brows} ${eyes}`); } }); }
});
test('nothing goes through anything: not the baton, the arms, the head, the beard or the coat, in no piece and in no pause', () => {
  const { look, check } = rooms();
  for (const p of pieces) { const beats = played(p); beats.forEach((b, i) => { for (const f of [0, .3, .6, .8]) look(`${p.id}, beat ${i + 1}`, fields(act(beats, i, f), pose(beats, b.t + f * (b.end - b.t)).at)); }); }
  for (const bpm of [40, 100, 200]) { const beats = room(bpm); for (let t = -beats[0].usual; t < beats.at(-1).end; t += beats[0].usual / 5) look(`a metronome at ${bpm}, ${t.toFixed(1)} s`, at(beats, t)); }
  for (let t = 0; t < 40; t += .1) look(`waiting, ${t.toFixed(1)} s`, rests(waits(t)), t % 23 > 6 && t % 23 < 10); for (let t = 0; t < BOW(); t += .05) look(`the bow, ${t.toFixed(2)} s`, rests(bow(t)));
  check();
});
const SIZED = { fine: .002, node: { matrixWorld: { getMaxScaleOnAxis: () => 1 } } };
test('mime() takes the lines of his age away while he is small on the screen, also without motion', () => { const seen = [], eng = { pxW: 80, ss: 1.33, dpr: 2, touch() {} }, he = mime({ eng, still: true }, { ...SIZED, pose({ far }) { seen.push(far); } }); he.tick(); he.tick(); eng.pxW = 400; he.tick(); assert.deepEqual(seen, [1, 0]); });
test('with a visitor as conductor the place reaches the end of the piece before anybody stops: mime() goes on there, and he bows', () => {
  const beats = played(pieces[3]), real = performance.now; let ms = 0, shown = null; performance.now = () => ms;
  try { const he = mime({ eng: { stir() {} } }, { ...SIZED, pose(p) { shown = p; }, moves: [] }), last = beats.length - 1; for (const [i, f] of [[last, .5], [last, .95], [last + 1, 0], [last + 1, 0]]) { ms += 40; he.tick({ at: [...REST], beats, i, f }); } assert.ok(he.busy && shown); he.end(); for (const end = ms + 1000 * BOW() + 80; ms < end;) { ms += 40; he.tick(); } assert.ok(!he.busy); }
  finally { performance.now = real; }
});
test('mime() goes softly from one part into the next: a start while his hand is in the beard, a stop in the middle, a new start at once, another place in the piece, and the bow', () => {
  const beats = played(pieces[3]), z = beats.at(-1).end, real = performance.now; let ms = 0; performance.now = () => ms;
  try {
    let shown = null, drawn = 0, k = 0, began = 0; const he = mime({ eng: { stir() { drawn++; } } }, { ...SIZED, pose(p) { shown = p; }, moves: [] }), run = sec => { for (let i = 0; i < 25 * sec; i++) { ms += 40; he.tick(); } };
    const play = [[6.8], [5, -.7], [.5], [3, 3], [4, 20], [z - 27, 27], [BOW() - .1], [4]], long_ = play.reduce((sum, [sec]) => sum + sec, 0); // seconds, and where the music is at their start
    calm('mime', () => { ms += 40; if (ms / 1000 >= began + play[k][0] && play[k + 1]) { began += play[k++][0]; if (k === 6) he.end(); if (k === 7) assert.ok(he.busy); } const [, t] = play[k]; he.tick(t === undefined ? null : pose(beats, t + ms / 1000 - began)); return shown; }, 0, long_ - .1);
    assert.ok(!he.busy && shown.hat === 0); run(120); const n = drawn; run(5); assert.equal(drawn, n, 'nobody comes, and nothing is drawn');
    const still = mime({ eng: { stir() { assert.fail('without motion he stands still'); } }, still: true }, SIZED); still.tick(pose(beats, 3)); still.tick();
  } finally { performance.now = real; }
});
