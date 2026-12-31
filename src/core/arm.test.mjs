// node --test src/core/arm.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { BATON, BODY, FORE, SHOULDER, UPPER, armAt } from './arm.js'; import { FASTEST, METERS, SETUP, SINK, SLOWEST, beatAt, sinkAt, stroke } from './beat.js';
const less = (a, b) => a.map((v, i) => v - b[i]), long = a => Math.hypot(...a), angle = (a, b) => Math.acos(Math.min(1, a.reduce((s, v, i) => s + v * b[i], 0) / long(a) / long(b))) * 180 / Math.PI;
/** Each way that he can make, as [place, joints] close together: small and large beats, short and long notes, with the first lift, the holds, the baton that sinks, and a new beginning while it sinks. loudest: core/beat.js makes no beat of a score larger. */
const ways = [], loudest = 1.15, STEPS = 60, many = (n, f) => ways.push(Array.from({ length: n + 1 }, (_, i) => { const place = f(i / n); return [place, armAt(place)]; }));
for (const m of METERS) for (const [bpm, loud] of [[SLOWEST, loudest], [90, 1], [FASTEST, .6]]) {
  const beats = m.beats.map((_, k) => { const b = beatAt({ ...SETUP, meter: m.id, bpm }, 0, k); return { ...b, size: b.size * loud }; }), of = (k, held) => f => stroke(beats[k], beats[(k + 1) % beats.length], f, held); many(STEPS, f => stroke(null, beats[0], f)); many(STEPS, f => stroke(beats.at(-1), null, f));
  for (const k of beats.keys()) { many(STEPS, of(k)); many(STEPS, of(k, true)); for (const f of [.2, .5, .8]) { many(20, s => sinkAt(of(k, true)(f), s * SINK)); many(STEPS, s => sinkAt(of(k, true)(f), s * SINK, stroke(null, beats[0], s))); } }
}
const ok = (good, place, what) => { if (!good) assert.fail(`${what} at ${place.map(v => v.toFixed(3)).join(' ')}`); }, each = f => { for (const way of ways) for (const [place, joints] of way) f(joints, place); };

test('his bones keep their length, and he can reach each place', () => each(({ elbow, hand, tip }, at) => { for (const [a, b, l] of [[SHOULDER, elbow, UPPER], [elbow, hand, FORE], [hand, tip, BATON]]) ok(Math.abs(long(less(b, a)) - l) < 1e-9, at, 'a wrong length'); }));
test('he looks like a conductor: the elbow below the shoulder and bent, the baton in one line with the forearm, and both in front of him', () => each(({ elbow, hand, tip }, at) => {
  const fore = less(hand, elbow), wrist = angle(fore, less(tip, hand)), bent = angle(less(elbow, SHOULDER), fore); ok(wrist < 35, at, `a wrist of ${wrist} degrees`); ok(bent > 30 && bent < 110, at, `an elbow of ${bent} degrees`); ok(elbow[1] < SHOULDER[1], at, 'a high elbow');
  ok(elbow[2] < hand[2] && hand[2] < tip[2], at, 'it points back'); ok(hand[0] < elbow[0] && tip[0] < hand[0], at, 'it points across his body');
}));
test('the arm goes through nothing: not through the body, the beard or the hat', () => {
  const wide = y => { const i = BODY.findIndex((b, i) => i > 1 && b[1] >= y); if (i < 0) return 0; const [[a, p], [b, q]] = [BODY[i - 1], BODY[i]]; return a + (b - a) * (y - p) / (q - p); };
  each(({ elbow, hand, tip }, at) => { for (const [a, b, thick] of [[elbow, hand, .037], [hand, tip, .012]]) for (const f of [0, .25, .5, .75, 1]) { const [x, y, z] = a.map((v, i) => v + (b[i] - v) * f); ok(Math.hypot(x, z) - wide(y) > thick, at, 'through the body'); ok(-x - thick > (y > .4 ? .2 : .15), at, 'through the head, the hat or the beard'); } });
});
test('no joint jumps: each moves at most a little farther than the baton does', () => { for (const way of ways) way.reduce(([p, a], [q, b]) => { const far = long(less(q, p)); for (const j of ['elbow', 'hand', 'tip']) ok(long(less(b[j], a[j])) <= 1.3 * far + 1e-9, q, `${j}: a jump`); return [q, b]; }); });
test('the baton is at its lowest place at the beat, for who looks from the front and from behind', () => {
  for (const [az, pol] of [[.05, 1.4], [-.12, 1.44], [Math.PI, .955]]) for (const m of METERS) for (const bpm of [SLOWEST, 90, FASTEST]) for (const k of m.beats.keys()) {
    const beat = i => beatAt({ ...SETUP, meter: m.id, bpm }, 0, (i + m.beats.length) % m.beats.length), high = place => { const [x, y, z] = armAt(place).tip; return y * Math.sin(pol) - (x * Math.sin(az) + z * Math.cos(az)) * Math.cos(pol); }, at = high(stroke(beat(k), beat(k + 1), 0));
    for (const f of [.02, .06, .15]) { assert.ok(high(stroke(beat(k), beat(k + 1), f)) > at, `${m.id}, beat ${k + 1}: it falls after the beat`); assert.ok(high(stroke(beat(k - 1), beat(k), 1 - f)) > at, `${m.id}, beat ${k + 1}: it rises before the beat`); }
  }
});
