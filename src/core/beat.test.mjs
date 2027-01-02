// node --test src/core/beat.test.mjs   The parser comes from the network once, see tools/scores/cdn.mjs.
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as B from './beat.js'; import { written } from './following.js'; const { parse } = await import('./score.js');
const near = (a, b, d = 1e-6, why = '') => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b} ${why}`), head = (more = 'Q:1/4=60\n') => `X:1\nM:4/4\nL:1/4\n${more}K:C\n`, setup = (more = {}) => ({ ...B.SETUP, ...more });
/** So many beats of the MetroGnome with their times. */
const run = (s, n, from = B.beatAt(s, -s.lead, 0)) => { const out = []; let t = 0, b = from; for (let i = 0; i < n; i++) { out.push({ ...b, t, end: (t += b.usual) }); b = B.after(s, b); } return out; };

test('the point of each beat is the lowest place of the baton, with a rebound', () => {
  for (const m of B.METERS) for (const bpm of [20, 60, 120, 300]) {
    const beats = run(setup({ meter: m.id, bpm }), 14); for (const b of beats.slice(1, -2)) {
      const y = t => B.pose(beats, t).at[1], low = y(b.t); for (const d of [.002, .01, .05, .2]) for (const s of [-1, 1]) assert.ok(y(b.t + s * d * b.usual) > low + d * d * .1, `${m.id} at ${bpm}, beat ${b.k + 1}: ${s * d}`);
      const steps = Array.from({ length: 400 }, (_, i) => b.t - .5 * b.usual + i / 400 * b.usual), least = steps.reduce((a, t) => (y(t) < y(a) ? t : a)); near(least, b.t, b.usual / 390, 'the lowest place'); // and there is no other low place around it
    }
  }
});
test('the first beat falls straight from the highest place, and after the last one the baton goes up', () => {
  for (const m of B.METERS) { const beats = run(setup({ meter: m.id }), 14), top = b => Math.max(...Array.from({ length: 50 }, (_, i) => B.pose(beats, b.t + i / 50 * b.usual).at[1])), all = beats.slice(0, 12); const highest = Math.max(...all.map(top)); for (const b of all) assert.equal(top(b) > highest - .02, b.k === b.of - 1, `${m.id}: ${b.k + 1}`);
    const one = beats.find((b, i) => i && b.k === 0); for (const f of [.3, .2, .1, 0]) near(B.pose(beats, one.t - f * .4 * beats[0].usual).at[0], 0, .02); }
});
test('the way has no jump, not at a beat and not in a hold', () => {
  const s = parse(`${head()}C D !fermata!E2 | .F .G !ff!A B | c4 |]`), beats = B.follow(s); let last = B.pose(beats, -1.5).at; for (let t = -1.5; t < beats.at(-1).end + 1; t += .002) { const at = B.pose(beats, t).at; assert.ok(Math.hypot(at[0] - last[0], at[1] - last[1]) < .03, `a jump at ${t.toFixed(3)}`); last = at; }
});
test('loud beats and slow beats are larger', () => {
  const size = abc => { const beats = B.follow(parse(abc)); const { line } = B.wayOf(beats.slice(4, 8)), y = line.map(p => p[1]); return Math.max(...y) - Math.min(...y); }, four = m => `${m}C C C C | C C C C | C C C C |]`;
  assert.ok(size(head() + four('!ff!')) > 1.3 * size(head() + four('!pp!'))); assert.ok(size(head('Q:1/4=50\n') + four('!f!')) > 1.2 * size(head('Q:1/4=180\n') + four('!f!')));
});
test('short notes give a sharper turn than long ones', () => {
  const rise = short => { const b = { k: 0, of: 1, size: 1, short }; return B.stroke(b, b, .03)[1]; }; assert.ok(rise(1) > 2 * rise(0)); const cut = m => B.follow(parse(`${head()}${m}C ${m}D ${m}E ${m}F | ${m}C ${m}D ${m}E ${m}F |]`)).at(-1).short; assert.ok(cut('.') > cut('') + .3);
});
test('clicks: the places between the beats, and the strong first beat', () => {
  const at = (meter, between, k = 0) => B.beatAt(setup({ meter, between }), 0, k).clicks.map(c => +c.at.toFixed(3)); assert.deepEqual(at('4/4', 'swing'), [0, .667]); assert.deepEqual(at('6/8', 'eighths'), [0, .333, .667]); assert.deepEqual(at('7/8-2+2+3', 'eighths', 1), [0, .5]); assert.deepEqual(at('7/8-2+2+3', 'eighths', 2), [0, .333, .667]); assert.deepEqual(at('6/8', 'swing'), [0], 'there is no swing in 6/8');
  assert.deepEqual(run(setup({ meter: '3/4' }), 4).map(b => b.clicks[0].role), ['first', 'beat', 'beat', 'first']); assert.equal(B.beatAt(setup({ strong: false }), 0, 0).clicks[0].role, 'beat');
  for (const m of B.METERS) { const eighth = run(setup({ meter: m.id, bpm: 90 }), m.beats.length).map((b, i) => b.usual / m.parts[i]); for (const e of eighth) near(e, eighth[0], 1e-9, `${m.id}: all eighths are equally long`); }
});
test('training: faster after some bars up to the goal, or slower down to it; the count-in is not part of it', () => {
  const s = setup({ bpm: 60, by: 5, every: 2, goal: 72, lead: 1 }); assert.deepEqual([-1, 0, 1, 2, 3, 4, 6, 40].map(b => B.tempoAt(s, b)), [60, 60, 60, 65, 65, 70, 72, 72]); assert.deepEqual([0, 2, 40].map(b => B.tempoAt({ ...s, goal: 52 }, b)), [60, 55, 52]); assert.equal(B.tempoAt({ ...s, by: 0 }, 40), 60);
  assert.deepEqual(run(s, 5).map(b => [b.bar, b.lead]), [[-1, true], [-1, true], [-1, true], [-1, true], [0, false]]);
});
test('silent bars have no clicks, and the baton waits above until the clicks come back', () => {
  const s = setup({ play: 2, rest: 1 }); assert.deepEqual([0, 1, 2, 3, 4, 5].map(b => B.silentAt(s, b)), [false, false, true, false, false, true]); assert.deepEqual(B.beatAt(s, 2, 1).clicks, []); assert.equal(B.silentAt(s, -1), false);
});
test('a new meter in the middle of a bar goes on with a beat that this meter has', () => { const b = B.beatAt(setup({ meter: '4/4' }), 3, 2); const n = B.after(setup({ meter: '2/4' }), b); assert.deepEqual([n.bar, n.k], [4, 0]); });
/** What each tap says: a tempo, or how many taps are missing. */
const tapped = (times, tap = B.tapper()) => times.map(t => { const { bpm, more, even } = tap(t); return bpm ?? (even ? `${more} more` : 'uneven'); });
test('tapping: the tempo stays as it is until three taps in a row have equal gaps, and then it is their average', () => {
  assert.deepEqual(tapped([0, .5, 1]), ['2 more', '1 more', 120]); assert.deepEqual(tapped([0, .56, 1]), ['2 more', '1 more', 120], '12 percent beside the average'); assert.deepEqual(tapped([0, .6, 1, 1.45]), ['2 more', '1 more', 'uneven', 141], '20 percent, and then two that agree'); assert.deepEqual(tapped([0, .5, 1, 1.5, 2, 2.44]).at(-1), 123, 'the average of five gaps');
  assert.deepEqual(tapped([0, .05, .5, .56, 1]), ['2 more', '2 more', '1 more', '1 more', 120], 'a finger that bounces is no tap'); assert.deepEqual(tapped([0, .5, 1, 9, 10, 11]), ['2 more', '1 more', 120, '2 more', '1 more', 60], 'after a pause it begins again'); assert.deepEqual(tapped([0, .16, .32]).at(-1), B.FASTEST);
});
test('tapping: one wrong tap between good ones does not move the tempo, wherever it comes', () => { for (let f = .02; f < 1; f += .02) for (const v of tapped([0, .6, 1.2, 1.8, 1.8 + .6 * f, 2.4, 3, 3.6]).slice(3)) assert.ok(typeof v === 'string' || Math.abs(v - 100) <= 5, `${f.toFixed(2)}: ${v}`); assert.deepEqual(tapped([0, .6, 1.2, 1.5, 1.8]), ['2 more', '1 more', 100, 'uneven', 100]); assert.equal(tapped([0, .6, 1.2, 1.8, 3, 3.6]).at(-1), 100, 'and one that is missing'); });
test('tapping: another tempo counts as soon as three taps agree on it, and the old ones have no part in it', () => { for (const gap of [.2, .4, .75, 1, 1.5]) assert.deepEqual(tapped([0, .6, 1.2, 1.8, 1.8 + gap, 1.8 + 2 * gap]).slice(-3), [100, 'uneven', Math.round(60 / gap)]); assert.deepEqual(tapped([0, .6, 1.2, 1.5, 1.8, 2.1]).slice(-3), ['uneven', 100, 200], 'twice as fast looks like one tap too many until the third new one'); });
test('tapping: a device that is late by the same time for each tap changes nothing', () => { let seed = 9; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, taps = [0]; while (taps.length < 60) taps.push(taps.at(-1) + (taps.length % 13 ? .45 + .3 * r() : 4)); for (const late of [.06, .3]) assert.deepEqual(tapped(taps.map(t => t + late)), tapped(taps)); });
test('names of a tempo: each tempo has one, and they overlap', () => { for (let b = B.SLOWEST; b <= B.FASTEST; b++) assert.ok(B.namesOf(b).length, String(b)); assert.deepEqual(B.namesOf(60), ['Largo', 'Adagio', 'Andante']); assert.deepEqual(B.namesOf(132), ['Allegro']); });

test('a bar falls into the beats that one can show with an arm', () => {
  const s = (...a) => B.split(...a).map(l => +(l * 8).toFixed(3)), fast = l => l < .3; assert.deepEqual(s(4, 4, .25), [2, 2, 2, 2]); assert.deepEqual(s(9, 8, .375), [3, 3, 3]); assert.deepEqual(s(9, 8, .25), [3, 3, 3]); assert.deepEqual(s(5, 8, .25), [3, 2]); assert.deepEqual(s(7, 8, .25), [2, 2, 3]); assert.deepEqual(s(5, 8, .125), [1, 1, 1, 1, 1]); assert.deepEqual(s(7, 8, .125), [2, 2, 3]); assert.deepEqual(s(12, 8, .125), [3, 3, 3, 3]); assert.deepEqual(s(4, 4, .125), [2, 2, 2, 2]);
  assert.deepEqual(s(4, 4, .25, fast), [4, 4]); assert.deepEqual(s(3, 4, .25, fast), [6]); for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 17, 21]) for (const d of [1, 2, 4, 8, 16]) for (const u of [1 / 8, 1 / 4, 3 / 8, 1 / 2]) { const b = B.split(n, d, u); near(b.reduce((x, y) => x + y), n / d, 1e-9); assert.ok(b.length <= B.MOST, `${n}/${d}`); }
});
test('a score: bars, an upbeat, a new tempo and a new meter', () => {
  const b = B.follow(parse(`${head()}G | C D E F | [Q:1/4=120] C D E F | [M:3/4] C D E |]`)); assert.deepEqual(b.map(x => `${x.bar}.${x.k + 1}`), ['0.4', '1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '3.3']); assert.deepEqual(b.map(x => +x.t.toFixed(3)), [0, 1, 2, 3, 4, 5, 5.5, 6, 6.5, 7, 7.5, 8]); assert.equal(b.at(-1).of, 3); near(b.at(-1).end, 8.5, 1e-6);
  const half = B.follow(parse(`${head()}G/ | C D E F |]`)); near(half[0].t, -.5); near(half[1].t, .5); assert.equal(half[0].k, 3); // an upbeat of half a beat begins inside the beat before
});
test('a slower tempo that begins in the middle of a bar is no hold: nobody waits', () => {
  const s = parse(`${head('Q:1/4=100\n')}C4 | C2 C [Q:1/4=72]C | D4 |]`), b = B.follow(s); assert.deepEqual(b.filter(x => x.held), []); near(b[7].end - b[7].t, 60 / 72); near(b[6].end - b[6].t, .6); assert.equal(written(s).length, 12);
});
test('a hold: he goes up in the time of the beat, waits, and comes down for the next note', () => {
  const b = B.follow(parse(`${head()}C D !fermata!E2 | F4 |]`)); assert.deepEqual(b.map(x => `${x.bar}.${x.k + 1}`), ['1.1', '1.2', '1.3', '2.1', '2.2', '2.3', '2.4']); const h = b[2]; near(h.end - h.t, 6, 1e-3); assert.ok(h.held); const y = t => B.pose(b, h.t + t).at[1]; for (const t of [.6, 2, 5.4]) near(y(t), y(3), 1e-9); assert.ok(y(3) > .6); assert.ok(y(5.99) < .2);
});
test('each bar has the beats of its own meter and tempo, also after a change', () => {
  const beats = (...lines) => { const b = B.follow(parse(`${head()}${lines.join(' | ')} |]`)), n = b.at(-1).bar; return b.filter(x => x.bar === n).map(x => +x.usual.toFixed(3)); };
  assert.deepEqual(beats('C D E F', '[M:6/8][Q:3/8=60] C3/2 D3/2'), [1, 1]); assert.deepEqual(beats('C D E F', '[M:6/8] C3/2 D3/2'), [1.5, 1.5]); assert.deepEqual(beats('C D E F', '[M:2/2][Q:1/2=60] C2 D2'), [1, 1]); // two beats, and not three or four quarter notes
  assert.equal(B.split(6, 8, .25).length, 2); assert.equal(B.split(12, 8, .25).length, 4); assert.equal(B.split(6, 8, .125).length, 6); assert.equal(B.split(6, 8, .75).length, 1); assert.equal(B.split(12, 8, .75).length, 2);
});
test('a silent bar at the end has its first beat too', () => { const b = B.follow(parse(`${head()}C4 | z4 | z4 |]`)); assert.deepEqual(b.map(x => `${x.bar}.${x.k + 1}`), ['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3', '2.4', '3.1']); });
test('all scores of the page have beats without a gap, and each bar begins with its first beat', () => {
  const root = new URL('../../data/scores/', import.meta.url); for (const f of fs.readdirSync(root).filter(f => f.endsWith('.abc'))) { const s = parse(fs.readFileSync(new URL(f, root), 'utf8')), b = B.follow(s); assert.ok(b.length >= s.bars.length, f); for (let i = 1; i < b.length; i++) near(b[i].t, b[i - 1].end, 1e-3, f); for (const x of s.bars.slice(1)) assert.ok(b.some(q => q.k === 0 && Math.abs(q.t - x.at) < 1e-3), `${f}: bar ${x.n}`); assert.ok(b.at(-1).end > s.length - .1 && b.at(-1).end < s.length + 2, f); }
});
test('strange texts of a visitor give beats or none, but no fault', () => { for (const abc of ['X:1\nM:none\nK:C\nC D E |]', 'X:1\nM:13/16\nL:1/16\nQ:1/4=300\nK:C\nCDEFGABcCDEFG|]', 'X:1\nM:C|\nK:C\nC8|]', 'X:1\nK:C\n|: C4 | D2 :| E8 |]', 'X:1\nK:C\n', 'X:1\nM:3/4\nK:C\nZ4 | C3 |]']) { const b = B.follow(parse(abc)); for (const x of b) assert.ok(Number.isFinite(x.t + x.end + x.size + x.short) && x.end > x.t, abc); } });
