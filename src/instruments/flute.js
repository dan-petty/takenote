// Boehm flute in C with closed cups, an offset G and a C foot, in millimeters from the middle of the mouth hole. Hole positions, hole and pad sizes, key travel and the bore: Paul Dickens,
// thesis on the acoustics of the flute (UNSW), appendix B, a flute by Pearl. The places of rods, posts, arms and touches: read from the pictures in Yamaha's instrument guide, about 2 mm exact.
import { M } from '../core/materials.js';
import { midi } from '../core/music.js';
import { TAU, air, along, around, bead, breath, cm, fingertips, hole, mm, steps, turned } from './build/flutes.js';
import { skin } from './build/shapes.js';
export const meta = { id: 'flute', name: 'Flute', caption: 'The concert flute of today: sixteen holes, most of them too large for a finger, and a key for each. Take it apart, or play it and watch the keys.', view: {} };

const D = Math.PI / 180, TILT = 20, LOW = midi('C4'), TOP = -60, NECK = 115.8, FOOT = 469, END = 600.4, TUBE = 9.9, SEAT = 12;
/** The rods along the tube: angle in degrees and radius of the axis. */
const ROD = { main: [72, 17.2], offset: [43, 16.6], trill: [82, 21.6], foot: [15, 17] };
// Each hole: x, angle, hole diameter, pad diameter, lift of the pad, its rod, and 1 when a spring keeps it closed.
const HOLE = {
  'D# trill': [200.7, 140, 7.4, 13, 1.6, 'trill', 1], 'D trill': [218, 140, 7.8, 13, 1.6, 'trill', 1], vent: [234.4, 0, 7, 13, 1.9, 'main'], C: [266.9, 134, 13.2, 19, 2.6], B: [286.1, 0, 13.2, 19, 2.2, 'main'], 'A#': [307.1, 0, 13.2, 19, 2.5, 'main'],
  A: [330.3, -17, 13.2, 19, 2.4, 'offset'], 'G#': [352, 143, 13.4, 19, 2.4, 'main', 1], twin: [352.5, -17, 13.4, 19, 2.5, 'offset'], G: [376.9, 0, 14.2, 19, 2.1, 'main'], 'F#': [402.6, 0, 14.2, 19, 2.3, 'main'], F: [429.9, 0, 14.2, 19, 2.5, 'main'], E: [458.7, 0, 14.2, 19, 2.4, 'main'],
  'D#': [490.3, -38, 15.4, 20.6, 2.8, 'foot', 1], D: [524.3, 70, 15.4, 20.6, 2.8, 'foot'], 'C#': [557.3, 70, 15.4, 20.6, 2.8, 'foot'],
};
// The fingers of each note from C4 to C7. Left hand: T thumb, 1 2 3, g little finger. Right hand, after the point: 1 2 3, d and x for the trill keys, and the little finger on e (D sharp), s (C sharp) or c (C).
// Source: The Woodwind Fingering Guide, basic fingerings for a C foot. The pads that they close agree with the tables of the thesis.
const FINGERS = 'T123.123c,T123.123s,T123.123,T123.123e,T123.12e,T123.1e,T123.3e,T123.e,T123g.e,T12.e,T1.1e,T1.e,1.e,.e,T23.123,T23.123e,T123.12e,T123.1e,T123.3e,T123.e,T123g.e,T12.e,T1.1e,T1.e,1.e,.e,T23.e,T123g.123e,T12.12e,T13.1e,T13.3e,123.e,23g.e,T2.1e,T.1d,T13.x,123g.1'.split(',').map(f => f.split('.'));
const SHUTS = [{ T: ['C'], 1: ['vent'], 2: ['B', 'A#'], 3: ['A', 'twin'] }, { 1: ['B', 'G', 'F#'], 2: ['G', 'F'], 3: ['G', 'E'], s: ['D'], c: ['D', 'C#'] }], OPENS = { g: 'G#', e: 'D#', d: 'D trill', x: 'D# trill' };
// For each note the closed pads, the partial k, and the place where the wave ends. There the half waves reach 6 cm beyond the hole. In the third octave the hole and the partial that fit this rule are calculated here; open holes before that one are vents.
const NOTES = FINGERS.map(([l, r], i) => {
  const shut = new Set(Object.keys(HOLE).filter(n => HOLE[n][6])); [l, r].forEach((s, hand) => { for (const c of s) { for (const n of SHUTS[hand][c] || []) shut.add(n); shut.delete(OPENS[c]); } });
  const end = i === 26 ? 'G' : i === 13 || i === 25 ? 'vent' : ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][i % 12]; return { l, r, shut, end, x: i ? HOLE[end][0] : END, k: i < 14 ? 1 : i < 26 ? 2 : i > 26 ? 4 : 3 };
});

const boreR = along([[TOP, 8.25], [-17, 8.45], [0, 8.53], [113.5, 9.4], [154.5, 9.5]]), headR = x => boreR(x) + .4;
/** y and z of a point at angle a (degrees) and radius r, and of the axis of a rod. */
const polar = (a, r) => [r * Math.cos(a * D), r * Math.sin(a * D)], axis = rod => polar(...ROD[rod]);
/** A round outline with square shoulders, for the mouth hole and what surrounds it. */
const oval = (w, h, t, p = .72) => [w * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** p, h * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** p];

/** A forged arm: a soft band through stations [x, y, z, half width, half thickness]. Its flat side looks away from the tube. */
function limb(stations, hint = M.silver, n = 4) {
  const mix = (i, t) => stations[0].map((_, c) => { const [a, b, q, d] = [-1, 0, 1, 2].map(o => stations[Math.min(stations.length - 1, Math.max(0, i + o))][c]); return b + .5 * t * (q - a + t * (2 * a - 5 * b + 4 * q - d + t * (3 * (b - q) + d - a))); });
  const P = stations.slice(1).flatMap((_, i) => steps(0, 1, n).slice(i ? 1 : 0).map(t => mix(i, t))), unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return skin(P.map(([x, y, z, w, h], i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(P.length - 1, i + 1)], t = unit([0, 1, 2].map(c => q[c] - p[c])), b = unit(cross(t, [0, y, z])), up = cross(b, t); return Array.from({ length: 10 }, (_, j) => { const [u, v] = oval(Math.max(.1, w), Math.max(.1, h), j / 10 * TAU, .8); return [x, y, z].map((c, m) => mm(c + b[m] * u + up[m] * v)); }); }), hint, { around: true, ends: true });
}
/** The same with stations [x, angle, radius, half width, half thickness]. */
const reach = (...s) => limb(s.map(([x, a, r, w, h]) => [x, ...polar(a, r), w, h]));

export default k => {
  const { group, at, bar, ball, revolve } = k, S = M.silver;
  /** An object turned around the tube: its y points away from the axis at the angle a. */
  const facing = (a, o, x = 0, r = 0) => { const g = group(at(o, mm(x), mm(r), 0)); g.rotation.x = a * D; return g; };
  const line = (x0, x1, [y, z], r, hint = S, sides = 16) => bar([x0, y, z].map(mm), [x1, y, z].map(mm), mm(r), hint, sides), sleeve = (rod, x0, x1) => line(x0, x1, axis(rod), 1.9);
  const collar = (rod, x) => { const [y, z] = axis(rod); return at(turned(k, [[x - 1.8, 1.8], [x - .4, 2.7], [x + .4, 2.7], [x + 1.8, 1.8]], 1.2, S, { seg: 14 }), 0, mm(y), mm(z)); };
  /** Objects that swing about a rod. */
  const hinge = (rod, ...o) => { const [y, z] = axis(rod), g = group(at(group(...o.flat()), 0, -mm(y), -mm(z))); return at(g, 0, mm(y), mm(z)); };

  const cup = R => { const f = R / 10; return revolve([[0, 2.7], [5, 2.85], [5.15, 3.6], [5.95, 3.6], [6.1, 3.15], [8.6, 2.9], [9.6, 2.2], [10, 1.2], [10, -.2], [9.5, -.2], [9.4, 1.6], [0, 1.8]].map(([r, y]) => [mm(r * f), mm(y)]), { crease: .8 }, S, 26); };
  const disc = R => (R < 8 ? revolve([[0, .05], [R - .8, .05], [R, .7], [R - .2, 1.5], [0, 1.5]].map(p => p.map(mm)), { crease: .8 }, M.skin, 24) : group(revolve([[2.4, .3], [3, .05], [R - .8, .05], [R, .7], [R - .2, 1.5], [2.4, 1.5]].map(p => p.map(mm)), { crease: .8 }, M.skin, 28), revolve([[0, -.3], [1, -.3], [1.2, .02], [3.4, .02], [3.4, -.15], [3.6, .04], [2.3, .7], [0, .7]].map(p => p.map(mm)), {}, M.steel, 16)));
  /** A cup at x and the angle a, with the arm that holds it on its rod. */
  function cupped(x, a, R, rod) {
    const [ra, rr] = ROD[rod], side = Math.sign(ra - a), local = (h, s, w, t) => [x, h * Math.cos(a * D) - side * s * Math.sin(a * D), h * Math.sin(a * D) + side * s * Math.cos(a * D), w, t], neck = local(SEAT + 1.1, 1.12 * R, .24 * R, .8), out = polar(ra, rr + 1.9), tip = polar(ra + side * 9, rr + .9);
    return group(facing(a, cup(R), x, SEAT), collar(rod, x), limb([local(SEAT + 1.6, .55 * R, .72 * R, .5), local(SEAT + 1.6, .86 * R, .52 * R, .7), neck, [x, ...[0, 1].map(i => (neck[i + 1] + out[i]) / 2 * 1.05), 1.35, .9], [x, ...out, 1.4, .8], [x, ...tip, .5, .5]]));
  }
  /** How far a key turns when its pad leaves the hole: the lift over the arm. */
  const swing = name => { const [, a, , , lift, rod] = HOLE[name], [y, z] = axis(rod), [cy, cz] = polar(a, SEAT); return lift / ((cy - y) * Math.sin(a * D) - (cz - z) * Math.cos(a * D)); };
  const moves = [], padR = name => HOLE[name][3] / 2;
  /** The key of a hole: its cup and more objects on the same tube. */
  const key = (name, ...more) => { const [x, a, , , , rod] = HOLE[name], g = hinge(rod, cupped(x, a, padR(name) + .5, rod), ...more), turn = swing(name); moves.push({ name, set: v => { g.rotation.x = v * turn; } }); return g; };
  const felt = name => facing(HOLE[name][1], disc(padR(name) - .2), HOLE[name][0], SEAT);
  const pad = name => { const g = hinge(HOLE[name][5], felt(name)), turn = swing(name); moves.push({ name, set: v => { g.rotation.x = v * turn; } }); return g; };

  /** The short chimney of a hole, drawn from the wall, with a rolled rim and the dark inside. */
  function chimney(name) {
    const [x, a, d] = HOLE[name], r = d / 2, ringAt = (q, h) => Array.from({ length: 28 }, (_, j) => { const t = j / 28 * TAU, s = q * Math.sin(t); return [x + q * Math.cos(t), h ?? Math.sqrt(TUBE ** 2 - s * s) - .3, s].map(mm); }), g = group(skin([ringAt(r + .4), ringAt(r + .4, SEAT - .7), ringAt(r + .75, SEAT - .4), ringAt(r + .4, SEAT - .02), ringAt(r, SEAT - .2), ringAt(r, 9.9)], S, { around: true, flip: true }), skin([ringAt(r, 10), ringAt(.005, 10)], M.hollow, { around: true, flip: true }));
    g.rotation.x = a * D; return g;
  }
  /** A post with a ball that carries a rod at x, on the tube or on another ball. */
  const post = (rod, x, from = polar(ROD[rod][0], TUBE - .3)) => { const p = axis(rod); return group(bar([x, ...from].map(mm), [x, ...p].map(mm), mm(1.25), S, 10), at(ball(mm(2.6), S, 12), mm(x), ...p.map(mm))); };
  /** The strap on the tube that the posts stand on. */
  const rib = (a, x0, x1, w = 11) => { const rows = (list, flip) => skin([x0, x0 + 6, x1 - 6, x1].map((x, i) => list.map(([side, r]) => around(x, (a + side * (i % 3 ? w : 1)) * D, r))), S, { flip }); return [rows([[-1, TUBE + .9], [0, TUBE + .92], [1, TUBE + .9]], true), rows([[-1, TUBE - .2], [-1, TUBE + .9]], true), rows([[1, TUBE + .9], [1, TUBE - .2]], true)]; };

  // Head joint.
  const crown = turned(k, [[-70.4, 0], [-70.2, 3], [-69.4, 5.8], [-67.9, 7.8], [-66.2, 8.7], [-65.4, 8.8], [-65.2, 8.3], [-64.6, 8.3], [-64.4, 9.1], ...bead(-64.2, 3.6, 9, .5), [TOP - .2, 8.8], [TOP - .2, 0]], [[-70.4, 0], [TOP - .2, 0]], S);
  const cork = group(turned(k, [[-48, 0], [-48, 8], [-47.5, 8.3], [-19.2, 8.4], [-18.7, 8.1], [-18.7, 0]], [[-48, 0], [-18.7, 0]], M.cork), turned(k, [[-18.6, 0], [-18.6, 8], [-17.5, 8], [-17.5, 0]], [[-18.6, 0], [-17.5, 0]], M.steel), turned(k, [[-50.4, 0], [-50.4, 2.6], [-49.6, 3], [-49, 7], [-48.1, 7], [-48.1, 0]], [[-50.4, 0], [-48.1, 0]], M.brass), turned(k, steps(-65.5, -50.5, 18).map((x, i) => [x, i % 2 ? 1.9 : 1.5]), 0, M.steel, { seg: 12 }));
  const head = group(turned(k, [[TOP, headR(TOP)], [0, headR(0)], [113.5, headR(113.5)], [155, 9.88]], [[TOP, boreR(TOP)], [0, boreR(0)], [113.5, 9.4], [155, 9.5]], S), hole(0, 0, 5.9, headR));
  // The mouth hole is a rounded square, about 12 mm by 10.5 mm. The riser stands on the tube, and the lip plate is bent over it.
  const LIP = 13.4, wall = (w, s, r = 9.05) => Array.from({ length: 40 }, (_, j) => { const [x, z] = oval(w, s, j / 40 * TAU, .8); return [x, Math.sqrt(r * r - z * z), z].map(mm); });
  const riser = skin([wall(6.3, 5.7), wall(8.6, 7.6), wall(8, 7), wall(7.7, 6.7, 12), wall(8.6, 7.4, 12.5), wall(6, 5.25, 12.6)], S, { around: true, flip: true }), chute = skin([wall(6, 5.25, 12.6), wall(6.3, 5.7)], M.hollow, { around: true, flip: true });
  const plateAt = (q, t, drop = 0) => { const [hx, hs] = oval(6, 5.25, t, .8), [X, A] = oval(24.5, 72 * D, t, .56), x = hx + (X - hx) * q, a = hs / LIP + (A + 6 * D - hs / LIP) * q; return around(x, a, 9.7 + (LIP - 9.7) * Math.cos(Math.min(1, Math.abs(x) / 25) * Math.PI / 2) ** .9 - drop); };
  const loop = (q, drop) => Array.from({ length: 52 }, (_, j) => plateAt(q, j / 52 * TAU, drop)), Q = steps(0, 1, 7);
  const lip = group(skin(Q.map(q => loop(q)), S, { around: true, flip: true }), skin(Q.map(q => loop(q, .6)), S, { around: true }), skin([loop(1), loop(1, .6)], S, { around: true }), skin([loop(0, .6), loop(0)], S, { around: true })), jet = breath(k, 14, 9, 5); lip.add(jet.node);

  // Body and foot joint: the tubes with their chimneys, ribs and posts. The barrel takes the head joint, and the foot joint goes over the end of the body.
  const main = [224, 296.5, 316.5, 363, 414.6, 467], over = x => post('trill', x, axis('main')), upTo = ['D# trill', 'D trill', 'vent', 'C', 'B', 'A#', 'A', 'G#', 'twin', 'G', 'F#', 'F', 'E'];
  const body = group(
    turned(k, [[NECK, 10.2], ...bead(NECK + .2, 2, 10.5, .6), [118.2, 10.6], [153, 10.6], ...bead(153.2, 2.2, 10.5, .7), [155.8, TUBE], [FOOT - .6, TUBE], [FOOT - .5, 9.75], [481, 9.75]], [[NECK, 9.95], [155.4, 9.95], [155.6, 9.5], [481, 9.5]], S), upTo.map(chimney), rib(72, 219, 321), rib(72, 358, 471), rib(43, 316, 365, 9), rib(90, 186, 200),
    main.map(x => post('main', x)), [319.6, 361.2].map(x => post('offset', x)), post('trill', 191, polar(88, TUBE)), over(296.5), over(363), post('trill', 451.5, polar(92, TUBE)),
    facing(136, group([-1, 1].flatMap(s => [bar([0, 3.6, 9 * s].map(mm), [0, 13.5, 9 * s].map(mm), mm(1.1), S, 10), at(ball(mm(2), S, 14), 0, mm(13.5), mm(9 * s))]), bar([0, 13.5, -9].map(mm), [0, 13.5, 9].map(mm), mm(1), M.steel, 10)), 300));
  const foot = group(
    turned(k, [[FOOT, 10.2], ...bead(FOOT + .2, 1.8, 10.5, .7), [471.2, 10.6], [479.6, 10.6], ...bead(479.8, 2.4, 10.5, .8), [482.6, TUBE], [595.4, TUBE], ...bead(595.6, 1.6, TUBE, .7), ...bead(597.4, 2.8, TUBE, 1.1), [END, 9.8]], [[FOOT, 9.8], [481.2, 9.8], [481.4, 9.5], [END, 9.5]], S), ['D#', 'D', 'C#'].map(chimney), rib(12, 496, 572, 7), [474.6, 499.6, 531, 566].map(x => post('foot', x)));
  const rods = group(line(222.5, 468.5, axis('main'), 1, M.steel, 12), line(318, 363, axis('offset'), 1, M.steel, 12), line(189.5, 453, axis('trill'), 1, M.steel, 12)), axle = line(473, 567.5, axis('foot'), 1, M.steel, 12);

  // The keys. A small tab at the seam of two tubes passes the push from one key to the next.
  const tab = (rod, x) => { const [a, r] = ROD[rod]; return facing(a - 9, k.box(mm(5), mm(1.1), mm(2.6), S), x, r + 1.4); };
  const left = group(key('vent', sleeve('main', 227, 271.6), cupped(264.8, 0, 7.4, 'main')), key('B', sleeve('main', 273.4, 293.6), tab('main', 292.4)), key('A#', sleeve('main', 299.4, 313.6), tab('main', 300.6)));
  const offset = group(key('A', sleeve('offset', 322.4, 340.8)), key('twin', sleeve('offset', 342.2, 358.4)));
  const right = group(key('G', sleeve('main', 372.6, 391), tab('main', 391.6)), key('F#', sleeve('main', 392.2, 411.6), tab('main', 409.8)), key('F', sleeve('main', 417.6, 443), tab('main', 443.6)), key('E', sleeve('main', 444.2, 464)), hinge('main', sleeve('main', 366, 371.4), collar('main', 368), reach([368, 72, 19.2, 1.4, .9], [368, 60, 19.6, 1.4, 1], [370, 51, 19.4, 1.4, 1], [376, 48, 19, 1.3, .9], [383, 43, 18.6, 1.6, .9], [387, 36, 18.2, 2.6, .9], [390.5, 29, 17.8, 2.4, .8], [393, 25, 17.6, .6, .5])));
  const sharp = group(key('G#', sleeve('main', 338, 359.6), collar('main', 343.4), reach([343.4, 76, 19.2, 1.4, .9], [342.8, 54, 19.8, 1.2, 1], [341.5, 28, 18.6, .95, 1.1], [341.4, 2, 17.6, .95, 1.2], [341.3, -22, 17.8, 1, 1.2], [340, -40, 18.8, 1.5, 1], [336.6, -52, 20, 3, .9], [331.4, -58, 20.8, 4.4, .8], [326, -60, 21, 3.6, .8], [323.4, -60.5, 21, 1, .5])));
  const lever = x => [collar('trill', x), reach([x, 86, 23.4, 1.3, .8], [x, 74, 22.6, 1.3, 1], [x, 58, 20, 1.2, 1], [x, 42, 18.2, 1.7, 1], [x, 27, 17.4, 2.7, 1], [x, 15, 17, 2.5, .9], [x, 8, 16.7, .7, .5])];
  const trills = group(key('D# trill', sleeve('trill', 197, 212), sleeve('trill', 422.6, 448.6), ...lever(444.6)), key('D trill', sleeve('trill', 213, 421.8), ...lever(416.3)));
  const across = (s0, s1) => facing(136, bar([0, 13.5, s0].map(mm), [0, 13.5, s1].map(mm), mm(1.7), S, 12), 300), thumbKey = group(facing(134, cup(10), HOLE.C[0], SEAT), felt('C'), across(-.6, 6.6), reach([272, 134, 14, 6.6, .6], [278, 135, 14.6, 5, .7], [285, 138, 15, 5.4, .7], [291, 140, 14.9, 3.4, .8], [297, 141, 14.8, 1.7, .9], [308, 139, 14.8, 1.4, .9], [319, 135, 14.6, 1.3, .8], [324, 133, 14.4, .8, .6]));
  const flat = group(across(-6.8, -1.2), reach([255.4, 112, 20, 1, .5], [258, 112, 20.2, 3.4, .7], [263.4, 112, 20, 4.7, .8], [269, 113, 19.2, 3.6, .8], [275, 115, 18, 1.8, .9], [287, 118, 16.6, 1.3, .9], [300, 120, 16, 1.3, .9], [313, 118, 15.8, 1.2, .9], [322, 115, 15.6, .9, .7]));
  const thumbArm = at(facing(-136, at(thumbKey, 0, 0, 0)), -mm(300), -mm(13.5), 0), thumbPivot = at(group(thumbArm), mm(300), mm(13.5), 0), thumb = group(facing(136, group(thumbPivot)), flat); moves.push({ name: 'C', set: v => { thumbPivot.rotation.z = -v * HOLE.C[4] / (300 - HOLE.C[0]); } });
  const roller = line(486.4, 498.4, polar(46, 19.4), 2.4), feet = group(
    key('D#', felt('D#'), sleeve('foot', 477.4, 497), collar('foot', 480), reach([480, 13, 19, 1.3, .8], [479.8, 30, 19.6, 1.9, .9], [479, 46, 19.4, 3.8, .8], [478.4, 62, 19, 5.7, .8], [478.2, 78, 18.6, 5.5, .8], [478.2, 89, 18.3, 2.6, .6], [478.2, 92, 18.2, .8, .4])),
    key('D', felt('D'), sleeve('foot', 502.6, 528.4), collar('foot', 505.6), reach([505.6, 13, 19, 1.4, .8], [505.6, 34, 19.3, 1.4, 1], [505.2, 56, 19.3, 1.8, 1], [502.8, 69, 19, 3.6, .9], [497.4, 75, 18.8, 5.9, .8], [490.4, 75, 18.8, 6.1, .8], [486.4, 75, 18.7, 3.4, .6], [485.2, 75, 18.7, 1, .4])),
    key('C#', felt('C#'), sleeve('foot', 533.6, 563.4), collar('foot', 536), roller, reach([497, 46, 19.4, 1.4, 1.2], [501.4, 43, 20.4, 1.4, 1.1], [505, 33, 21.6, 1.4, 1], [512, 28, 21.6, 1.3, 1], [524, 28, 21.4, 1.3, 1], [533, 26, 20.8, 1.3, 1], [536, 13, 19, 1.3, .8])));

  const tips = (...spots) => fingertips(k, spots.map(([x, a, R, size = 7]) => ({ x, a: a * D, R, size }))), top = SEAT + 3.3;
  const press = [ // the part, its fingertips, and the letter of each
    [left, tips([264.8, 0, top], [307.1, 0, top]), 0, '12'], [offset, tips([330.3, -17, top]), 0, '3'], [sharp, tips([331.4, -57, 16.5, 6]), 0, 'g'], [thumb, tips([284, 137, 15]), 0, 'T'],
    [right, tips([402.6, 0, top], [429.9, 0, top], [458.7, 0, top]), 1, '123'], [trills, tips([416.3, 24, 17, 6], [444.6, 24, 17, 6]), 1, 'dx'], [feet, tips([478.4, 62, 17.2, 6], [493.6, 75, 18.4, 6], [492.4, 46, 21, 6]), 1, 'esc'],
  ].map(([part, tip, hand, letters]) => { part.add(tip.node); return { tip, hand, letters }; });

  const x0 = -mm((END - 70) / 2), y0 = mm(18), roll = o => { const g = group(o); g.rotation.x = TILT * D; return at(g, x0, y0, 0); }, away = (a, d) => [0, ...polar(a + TILT, d)];
  const part = (name, note, node, explode, more) => ({ name, note, node: roll(node), explode: explode && explode.map(p => p.map(mm)), ...more });
  const parts = [
    part('Crown', 'The cap at the closed end.', crown, [[-114, 0, 0]]),
    part('Cork', 'The closed end of the air column. Its plate sits 17 mm from the mouth hole.', cork, [[-84, 0, 0]]),
    part('Head joint', 'A tube that gets narrower toward the closed end.', head, [[-40, 0, 0]]),
    part('Riser', 'The short chimney between the tube and the lip plate.', group(riser, chute), [away(0, 24)], { on: 'Head joint' }),
    part('Lip plate', 'It rests on the chin. The far edge of its hole splits the breath.', lip, [away(0, 60)], { on: 'Head joint' }),
    part('Body', 'A plain tube with thirteen holes, each with a short chimney.', body),
    part('Rods', 'Thin steel axles. The key tubes turn on them.', rods, [[0, 0, 58]]),
    part('Pads', 'Felt under a thin skin. They seal the holes.', group(['vent', 'B', 'A#', 'A', 'twin', 'G', 'F#', 'F', 'E'].map(pad)), [away(0, 30)]),
    part('Left hand keys', 'The first two fingers close three holes here.', left, [away(0, 78)]),
    part('G keys', 'Two cups in one, set aside for the ring finger.', offset, [away(0, 78)]),
    part('Right hand keys', 'Each finger closes its own cup and the G cup above it.', right, [away(0, 78)]),
    part('G sharp key', 'The left little finger opens it.', group(sharp, pad('G#')), [away(0, 164)]),
    part('Trill keys', 'Two small holes that open for fast changes and for the highest notes.', group(trills, pad('D# trill'), pad('D trill')), [[0, -42, 100]]),
    part('Thumb keys', 'The left thumb closes the C hole from below.', thumb, [[0, -52, 44]]),
    part('Foot joint', 'It carries the three lowest holes.', group(foot, axle), [[34, 0, 0]]),
    part('Foot keys', 'All three belong to the right little finger.', feet, [[0, 68, 0]], { on: 'Foot joint' }),
  ];

  const JOINTS = [['Head joint', 155], ['Body', 481], ['Foot joint', END]];
  const play = {
    low: LOW, high: midi('C7'), middle: midi('A4'),
    act(note, t = 0) {
      const n = note == null ? null : NOTES[note - LOW], f = Math.min(1, t / .08); jet.play(n ? t : null);
      for (const { name, set } of moves) { const rest = HOLE[name][6] ? 0 : 1; set(n ? rest + ((n.shut.has(name) ? 0 : 1) - rest) * f : rest); }
      for (const { tip, hand, letters } of press) tip.press(n && [...letters].map(c => (hand ? n.r : n.l).includes(c)), t);
    },
    wave(note) { const { k: n, x } = NOTES[note - LOW]; return air(JOINTS, 0, x, n, 17).map(p => ({ ...p, pts: p.pts.map(([px, y, z]) => [px + x0, y + y0, z]) })); },
    say(note) {
      const { shut, k: n, x, end } = NOTES[note - LOW], far = cm(x), vents = Object.keys(HOLE).filter(h => !shut.has(h) && HOLE[h][0] < x - 1).length;
      return `${shut.size === 16 ? 'All 16 holes' : `${shut.size} of the 16 holes`} are closed. ${n === 1 ? `The air swings over ${far}, from the mouth hole to ${end === 'C' && x === END ? 'the open end' : 'the first open hole'}.` : `The air swings in ${n} parts over ${far}${vents ? `, and ${vents > 1 ? `${vents} open holes` : 'one open hole'} on the way ${vents > 1 ? 'help' : 'helps'} it to split` : ''}.`}`;
    },
  };
  play.act(null);
  return Object.assign(k.assembly({ id: 'flute', name: meta.name, parts, dims: [mm(671), mm(40), mm(44)] }), { play });
};
