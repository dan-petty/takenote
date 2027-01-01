// node --test src/core/beard.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { CALM, LOCKS, RINGS, fade, hang, swing } from './beard.js'; import { FASTEST, METERS, SETUP, SINK, SLOWEST, after, apart, beatAt, pose, sinkAt } from './beat.js';
/** So many beats of the MetroGnome with their times. */
const run = (s, n) => { const out = []; let t = 0, b = beatAt({ ...SETUP, ...s }, 0, 0); for (let i = 0; i < n; i++) { out.push({ ...b, t, end: (t += b.usual) }); b = after({ ...SETUP, ...s }, b); } return out; };
const still = hang(), MIDDLE = Math.round((RINGS - 1) * .45), side = (sway, i, lock = 0) => hang(sway)[lock][i][0] - still[lock][i][0], swayAt = (beats, t) => pose(beats, t).at.slice(2), every = f => { for (const m of METERS) for (const bpm of [SLOWEST, 72, 160, FASTEST]) f(run({ meter: m.id, bpm }, 3 * m.beats.length + 3), `${m.id} at ${bpm}`); };
/** How fast the fastest point of the beard goes between two moments, in meters a second for a gnome of one meter. */
const fast = (a, b, sec) => { const to = hang(b); return Math.max(...hang(a).flatMap((lock, k) => lock.map(([x, y, z], i) => Math.hypot(x - to[k][i][0], y - to[k][i][1], z - to[k][i][2]) / sec))); };

test('the middle of the beard passes the center on the beat, and between two beats it is once at the left and once at the right, also from bar to bar', () => every((beats, say) => {
  const far = Math.abs(side(swayAt(beats, beats[4].t + beats[4].usual / 2), MIDDLE)); beats.slice(2, -1).forEach((b, i) => { assert.ok(Math.abs(side(swayAt(beats, b.t), MIDDLE)) < .2 * far, `${say}: beat ${i + 3} is not in the center`); assert.equal(Math.sign(side(swayAt(beats, b.t + b.usual / 2), MIDDLE)), i % 2 ? -1 : 1, `${say}: beat ${i + 3} goes to the wrong side`); });
}));
test('the chin leads, the middle follows, the tip comes last: an S on the way, a C at the side', () => {
  const b = { size: 1 }, at = f => swing(b, b, f, false, 0), when = i => { for (let f = .5; f < 2; f += .002) if (side(swing(b, b, f % 1, false, Math.floor(f)), i) < 0) return f; }, [chin, middle, tip] = [2, MIDDLE, RINGS - 1].map(when); assert.ok(chin < middle && middle < tip, `${chin} ${middle} ${tip}`); assert.ok(tip - chin > .15, 'the lag shows');
  const bend = f => { const a = hang(at(f))[0], turn = i => a[i][4] - still[0][i][4]; return [turn(2), turn(RINGS - 1)]; }, [up, end] = bend(0); assert.ok(up > 0 && end < -.2, `an S: ${up} ${end}`); for (const v of bend(.62)) assert.ok(v > .1, 'a C');
});
test('fast and soft beats swing less, and never hectic', () => {
  const far = b => { const x = Array.from({ length: 48 }, (_, i) => side(swing(b, b, i / 24 % 1, false, Math.floor(i / 24)), RINGS - 1)); return Math.max(...x) - Math.min(...x); }, of = (bpm, loud = 1) => { const b = beatAt({ ...SETUP, bpm }, 0, 0); return far({ ...b, size: b.size * loud }); };
  assert.ok(of(60) > .2 && of(160) < .7 * of(60) && of(300) < .6 * of(160) && of(60, .6) < .5 * of(60)); every((beats, say) => { for (let t = beats[2].t; t < beats[5].t; t += beats[2].usual / 20) { const v = fast(swayAt(beats, t), swayAt(beats, t + .01), .01); assert.ok(v < 1.3, `${say}: ${v.toFixed(2)} m a second`); } });
});
test('no jump: from bar to bar, in a hold, at a new tempo, at the start and at the end', () => {
  const joins = (list, times, say) => { for (const t of times) assert.ok(fast(swayAt(list, t - 1e-7), swayAt(list, t + 1e-7), 1) < 1e-5, `${say}: a jump at ${t.toFixed(3)}`); }, ends = list => [list[0].t - list[0].usual, ...list.map(b => b.t), list.at(-1).end]; every((beats, say) => joins(beats, ends(beats), say));
  const held = run({ bpm: 90 }, 8); held.forEach((b, i) => { if (i > 3) b.t += 3; if (i >= 3) b.end += 3; }); const { t, usual } = held[3]; joins(held, [...ends(held), t + usual / 2, t + 3 + usual / 2], 'a hold'); for (const s of [.4, 1.5, 3]) assert.ok(Math.abs(side(swayAt(held, t + s), RINGS - 1)) < .002, 'in a hold it hangs still');
  for (const [bpm, to] of [[60, 200], [200, 60]]) for (const done of [.1, .5, .9]) { // as change() of sound/metronome.js does it: the rest of the beat goes in the new tempo
    const beats = run({ bpm }, 4), b = beats[3], now = b.t + done * b.usual, fresh = 60 / to; b.marks = [[b.t, 0], [now, done]]; b.zero = now - done * fresh; b.usual = fresh; b.end = b.zero + fresh; let q = b, t = b.end; for (let i = 0; i < 4; i++) { q = after({ ...SETUP, bpm: to }, q); beats.push({ ...q, t, end: (t += q.usual) }); } joins(beats, [...ends(beats), now], `from ${bpm} to ${to}`);
  }
});
test('it swings by itself for a while when he stops, and then it hangs still; he can begin again before that', () => {
  const beats = run({ bpm: 80 }, 6), from = pose(beats, beats[4].t + .2).at, tip = s => side(sinkAt(from, s).slice(2), RINGS - 1), later = Array.from({ length: 100 }, (_, i) => Math.abs(tip(.5 + i / 100))); assert.equal(apart(sinkAt(from, 0), from), 0); assert.ok(Math.max(...later) > .01 && Math.max(...later) < .5 * Math.abs(tip(0)), 'less and less'); assert.ok(apart(sinkAt(from, SINK), sinkAt(from, SINK + 1)) < 1e-12); assert.equal(SINK, CALM); assert.deepEqual(fade(from.slice(2), CALM).slice(0, 2).map(Math.abs), [0, 0]);
  let last = from; for (let s = 0; s < 3; s += .01) { const to = pose(beats, s - .75).at, now = s < SINK ? sinkAt(from, s, to) : to; assert.ok(fast(last.slice(2), now.slice(2), 1) < .013, `a jump ${s.toFixed(2)} s after the new start`); last = now; }
});
test('the locks keep their length, part and come together, and the same moment gives the same beard', () => {
  const b = { size: 1 }, apart_ = f => { const [a, , c] = hang(swing(b, b, f % 1, false, Math.floor(f))); return Math.abs(a[9][0] - c[9][0]); }, all = Array.from({ length: 40 }, (_, i) => apart_(i / 20)); assert.ok(Math.max(...all) > Math.min(...all) + .015);
  for (let f = 0; f < 1; f += .1) { const sway = swing(b, b, f), locks = hang(sway); assert.deepEqual(locks, hang([...sway])); locks.forEach((lock, k) => assert.ok(Math.abs(lock.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - lock[i][0], y - lock[i][1]), 0) - LOCKS[k].long) < 1e-9)); }
});
