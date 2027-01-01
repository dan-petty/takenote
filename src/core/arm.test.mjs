// node --test src/core/arm.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { BATON, BODY, FOOT, FORE, HEEL, LEFT, SEAT, SHOULDER, UPPER, armAt, grounded, reach } from './arm.js'; import { hang } from './beard.js'; import { FASTEST, METERS, REST, SETUP, SINK, SLOWEST, beatAt, pose, sinkAt, stroke } from './beat.js';
const less = (a, b) => a.map((v, i) => v - b[i]), long = a => Math.hypot(...a), angle = (a, b) => Math.acos(Math.min(1, a.reduce((s, v, i) => s + v * b[i], 0) / long(a) / long(b))) * 180 / Math.PI;
/** Each way that he can make, as [place, joints] close together: small and large beats, short and long notes, with the first lift, the holds, the baton that sinks, and a new beginning while it sinks. loudest: core/beat.js makes no beat of a score larger. */
const ways = [], loudest = 1.15, STEPS = 60, many = (n, f) => ways.push(Array.from({ length: n + 1 }, (_, i) => { const place = f(i / n); return [place, armAt(place)]; }));
for (const m of METERS) for (const [bpm, loud] of [[SLOWEST, loudest], [90, 1], [FASTEST, .6]]) {
  const beats = m.beats.map((_, k) => { const b = beatAt({ ...SETUP, meter: m.id, bpm }, 0, k); return { ...b, size: b.size * loud }; }), of = (k, held) => f => stroke(beats[k], beats[(k + 1) % beats.length], f, held); many(STEPS, f => stroke(null, beats[0], f)); many(STEPS, f => stroke(beats.at(-1), null, f));
  for (const k of beats.keys()) { many(STEPS, of(k)); many(STEPS, of(k, true)); for (const f of [.2, .5, .8]) { many(20, s => sinkAt(of(k, true)(f), s * SINK)); many(STEPS, s => sinkAt(of(k, true)(f), s * SINK, stroke(null, beats[0], s))); } }
}
const ok = (good, place, what) => { if (!good) assert.fail(`${what} at ${place.map(v => v.toFixed(3)).join(' ')}`); }, each = f => { for (const way of ways) for (const [place, joints] of way) f(joints, place); };

test('his bones keep their length, and he can reach each place', () => each(({ elbow, hand, tip }, at) => { for (const [a, b, l] of [[SHOULDER, elbow, UPPER], [elbow, hand, FORE], [hand, tip, BATON]]) ok(Math.abs(long(less(b, a)) - l) < 1e-9, at, 'a wrong length'); }));
test('he looks like a conductor: the elbow below the shoulder and bent, the staff goes on from the forearm at the angle of a fist that holds a handle, and both are in front of him', () => each(({ elbow, hand, tip }, at) => {
  const fore = less(hand, elbow), wrist = angle(fore, less(tip, hand)), bent = angle(less(elbow, SHOULDER), fore); ok(wrist > 18 && wrist < 37, at, `a wrist of ${wrist} degrees`); ok(bent > 22 && bent < 110, at, `an elbow of ${bent} degrees`); ok(elbow[1] < SHOULDER[1], at, 'a high elbow');
  ok(elbow[2] < hand[2] && hand[2] < tip[2], at, 'it points back'); ok(hand[0] < elbow[0] && tip[0] < hand[0], at, 'it points across his body');
}));
const wide = y => { const i = BODY.findIndex((b, i) => i > 1 && b[1] >= y); if (i < 0) return 0; const [[a, p], [b, q]] = [BODY[i - 1], BODY[i]]; return a + (b - a) * (y - p) / (q - p); };
/** The lower end of the staff: behind the hand, and a little to the side that looks away from the forearm. */
const heel = (elbow, hand, tip) => { const way = less(tip, hand).map(v => v / BATON), f = less(hand, elbow), k = f.reduce((s, v, i) => s + v * way[i], 0), low = f.map((v, i) => v - k * way[i]); return hand.map((v, i) => v - HEEL * way[i] + .05 * low[i] / long(low)); };
/** How far the staff of build/staff.js reaches to a side, with its bends, its knots and the broken twigs. */
const STAFF = .115;
test('the arm and the staff go through nothing: not through the body, the head, the hat or the ground', () => {
  each(({ elbow, hand, tip }, at) => { for (const [a, b, thick] of [[elbow, hand, .037], [hand, tip, STAFF], [hand, heel(elbow, hand, tip), .032]]) for (const f of [0, .25, .5, .75, 1]) { const [x, y, z] = a.map((v, i) => v + (b[i] - v) * f); ok(Math.hypot(x, z) - wide(y) > thick, at, 'through the body'); ok(-x - thick > (y > .4 ? .2 : .15), at, 'through the head, the hat or the beard'); ok(y > .07, at, 'into the ground'); } });
});
test('no joint jumps: the elbow and the hand move much less than the place of the beat, and the point a little farther', () => { for (const way of ways) way.reduce(([p, a], [q, b]) => { const far = long(less(q, p)); for (const [j, most] of [['elbow', .1], ['hand', .4], ['tip', 1.5]]) ok(long(less(b[j], a[j])) <= most * far + 1e-9, q, `${j}: a jump`); return [q, b]; }); });
test('one sees the beat from far away: the staff is twice as long as the baton before it, its way is more than half again as wide and as high in each room, and his hand goes no faster than that of a man', () => {
  assert.ok(Math.abs(BATON + HEEL - 2 * .52) < 1e-9); const WAS = { room: [.05, 1.4, .27, .538], read: [-.12, 1.44, .313, .536], behind: [Math.PI, .955, .284, .443], score: [.36, .955, .179, .547] }; // the way of the point of that baton in one bar of 4/4 at 90, in meters, as one sees it there
  const way = bpm => { const l = [0, 1, 2, 3].map(k => beatAt({ ...SETUP, bpm }, 0, k)); return Array.from({ length: 241 }, (_, i) => armAt(stroke(l[Math.floor(i / 60) % 4], l[(Math.floor(i / 60) + 1) % 4], i / 60 % 1))); }, span = l => Math.max(...l) - Math.min(...l);
  for (const [room, [az, pol, wide, high]] of Object.entries(WAS)) { const l = way(90).map(q => q.tip); assert.ok(span(l.map(([x, , z]) => x * Math.cos(az) - z * Math.sin(az))) > 1.6 * wide, `${room}: too narrow`); assert.ok(span(l.map(([x, y, z]) => y * Math.sin(pol) - (x * Math.sin(az) + z * Math.cos(az)) * Math.cos(pol))) > 1.6 * high, `${room}: too low`); }
  for (const [bpm, most] of [[90, 1], [200, 1.5]]) way(bpm).reduce((a, b) => { const v = long(less(b.hand, a.hand)) * bpm; /* 60 pictures in each beat */ assert.ok(v < most, `${bpm}: his hand goes ${v.toFixed(2)} m/s`); return b; });
});
test('he takes up the staff that stands beside him, and puts it down again, without a jump: it stands on its lower end, it never goes into the ground, and for the beat he has it exactly as armAt() says', () => {
  for (const [foot, from, ground] of [[FOOT, SHOULDER, 0], [SEAT, SHOULDER, 0]]) for (const place of [REST, [0, 0], [.1, .6], [-.3, .3]]) {
    const was = armAt(place); assert.deepEqual(grounded(was, 0, from, foot, ground), { ...was, slide: 0 }); let before = null;
    for (let i = 0; i <= 200; i++) { const q = grounded(was, i / 200, from, foot, ground), up = less(q.tip, q.hand).map(v => v / (BATON - q.slide)), end = q.hand.map((v, k) => v - (HEEL + q.slide) * up[k]), say = `${place}, ${i / 200}`; assert.ok(Math.abs(long(up) - 1) < 1e-9, `${say}: the staff is ${long(up)} times as long`); assert.ok(Math.abs(long(less(q.elbow, q.hand)) - FORE) < 1e-9, `${say}: a wrong forearm`); assert.ok(Math.abs(long(less(q.elbow, from)) - UPPER) < .05, `${say}: a wrong upper arm`); assert.ok(end[1] > ground + .003, `${say}: into the ground`); if (before) for (const [j, most] of [['elbow', .006], ['hand', .008], ['tip', .025]]) assert.ok(long(less(q[j], before[j])) < most, `${say}: ${j}: a jump of ${long(less(q[j], before[j]))}`); before = q; if (i === 200) { assert.ok(Math.hypot(end[0] - foot[0], end[1] - ground, end[2] - foot[1]) < .005, `${say}: it does not stand on its place`); assert.ok(up[1] > .99, `${say}: it does not stand up`); } }
  }
});
test('the baton is at its lowest place at the beat, for who looks from the front and from behind', () => {
  for (const [az, pol] of [[.05, 1.4], [-.12, 1.44], [Math.PI, .955]]) for (const m of METERS) for (const bpm of [SLOWEST, 90, FASTEST]) for (const k of m.beats.keys()) {
    const beat = i => beatAt({ ...SETUP, meter: m.id, bpm }, 0, (i + m.beats.length) % m.beats.length), high = place => { const [x, y, z] = armAt(place).tip; return y * Math.sin(pol) - (x * Math.sin(az) + z * Math.cos(az)) * Math.cos(pol); }, at = high(stroke(beat(k), beat(k + 1), 0));
    for (const f of [.02, .06, .15]) { assert.ok(high(stroke(beat(k), beat(k + 1), f)) > at, `${m.id}, beat ${k + 1}: it falls after the beat`); assert.ok(high(stroke(beat(k - 1), beat(k), 1 - f)) > at, `${m.id}, beat ${k + 1}: it rises before the beat`); }
  }
});
/** How far a point is from the line between two others. */
const off = (p, a, b) => { const d = less(b, a), f = Math.min(1, Math.max(0, less(p, a).reduce((s, v, i) => s + v * d[i], 0) / (long(d) ** 2 || 1))); return long(p.map((v, i) => v - a[i] - d[i] * f)); }, mirror = ([x, ...yz]) => [-x, ...yz];
test('the beard swings freely: not through the coat, an arm, the hand on his hip or the baton', () => {
  const left = reach(mirror(SHOULDER), LEFT), flat = .52, NAMES = ['the upper arm', 'the forearm', 'the baton', 'the left upper arm', 'the left forearm', 'the left hand'], fail = (what, m, bpm, at) => assert.fail(`${m.id} at ${bpm}: the beard goes through ${what} at ${at.map(v => v.toFixed(3)).join(' ')}`); // in build/gnome.js a lock is about half as deep as it is wide, and it lies around him
  for (const m of METERS.filter(m => ['2/4', '3/4', '4/4', '6/8', '7/8-2+2+3'].includes(m.id))) for (const [bpm, sits] of [[72], [160], [72, true]]) {
    let t = 0; const n = m.beats.length, beats = Array.from({ length: 3 * n }, (_, i) => { const b = beatAt({ ...SETUP, meter: m.id, bpm }, Math.floor(i / n), i % n); b.t = t; b.end = t += b.usual; return b; });
    for (const b of beats) for (let i = 0; i < 12; i++) { const { at } = pose(beats, b.t + i / 12 * b.usual), { elbow, hand, tip } = armAt(at), bars = [[SHOULDER, elbow, .05], [elbow, hand, .045], [hand, tip, .012], [mirror(SHOULDER), left.elbow, .05], [left.elbow, left.hand, .045], [left.hand, left.hand, .05]];
      for (const lock of hang(at.slice(2), undefined, sits)) for (const [x, y, z, half, angle] of lock) for (const side of [-1, 0, 1]) { const w = side * half * (1 - flat), l = Math.hypot(x, z), c = w * Math.cos(angle) / l, p = [x + c * z, y + w * Math.sin(angle), z - c * x], r = half * flat; if (y < .44 && Math.hypot(p[0], p[2]) - r < wide(y) - .01) fail('the coat', m, bpm, at); if (y < .46) bars.forEach(([a, b, thick], k) => { if (off(p, a, b) - r < thick) fail(NAMES[k], m, bpm, at); }); } }
  }
});
test('the left arm reaches a place with bones of the same length, stops before what is too far, and its elbow does not jump', () => {
  const from = mirror(SHOULDER); let was = null; for (let i = 0; i <= 600; i++) { const a = i / 600 * 2 * Math.PI, to = [.27 + .12 * Math.cos(a), .4 + .18 * Math.sin(2 * a), .16 + .14 * Math.sin(a)], { elbow, hand } = reach(from, to); assert.ok(Math.abs(long(less(elbow, from)) - UPPER) < 1e-9 && Math.abs(long(less(hand, elbow)) - FORE) < 1e-9); if (long(less(to, from)) < UPPER + FORE - 1e-3) assert.ok(long(less(hand, to)) < 1e-9); if (was) assert.ok(long(less(elbow, was)) < .012, `a jump at ${i}`); was = elbow; }
  const far = reach(from, [1, .39, .03]); assert.ok(far.hand[0] < -SHOULDER[0] + UPPER + FORE && far.hand[0] > .5); assert.ok(reach(from, LEFT).elbow[0] > LEFT[0] + .03, 'the elbow stands out beside him');
});
