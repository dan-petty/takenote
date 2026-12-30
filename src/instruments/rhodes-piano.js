// An electric piano with 73 keys on its stand, after a Stage model of the 1970s. Millimeters; the case floor is 0 in the drawing of the works and stands 680 above the ground.
// The section of the case, key, hammer, damper, tine, tone bar and pickup is read from fig. 2-1 and 4-1 of the service manual (fenderrhodes.com), and its chapter 4 gives key dip, escapement, striking line, damper clearance and tips.
// Width 45 and depth 23 inches: Fender catalogue of 1972, copied out at ep-forum.com (topic 2034). Height of the stand: Stage 61 of today (rhodesmusic.com).
// The curves of the harp follow photos of a piano of 1973, and lid, legs, braces and pedal follow a photo of a Stage 88 of 1970 (Wikimedia Commons).
import { mergeGeometries, T } from '../core/kit.js';
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { cord, mm, pivot, rod, spun } from './build/electromechanical.js';
import { across, keyboard, level, round, row, slab as S } from './build/pianos.js';
const { sin, cos, PI, min, max, exp } = Math;
export const meta = {
  id: 'rhodes-piano', name: 'Rhodes piano',
  caption: 'An electric piano without strings. A hammer hits a thin steel rod, and a magnet with a coil listens to it. Play a note and take the piano apart to see its rod swing.',
  view: {},
};

const LOWEST = midi('E1'), HIGHEST = midi('E7'), HALF = 572, D = 292, UP = 680, KEY = 23.5, SPAN = 43 * KEY / 2, TINE = 152;
const NOTES = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, i) => LOWEST + i), mix = (a, b, t) => a + (b - a) * t, clamp = v => min(1, max(0, v)), ease = t => t * t * (3 - 2 * t);
// A rod that is held at one end sounds an octave higher when it is shorter by the root of 2. Fig. 4-1 shows the longest one: 155 mm.
const long = n => 155 / 2 ** ((n - LOWEST) / 24);
// The hammers stand in a straight line. The blocks of the tines do not: the hammer hits 57 mm from the block in the bass and 3 mm in the treble.
const STRIKE = -38, block = n => STRIKE + long(n) * mix(57.15 / 155, 3.175 / long(HIGHEST), (n - LOWEST) / (HIGHEST - LOWEST)), tip = n => block(n) - long(n);
// Five kinds of hammer tips: [first key of 88, hardness, height].
const TIPS = [[1, 30, 6.35], [31, 50, 7.94], [41, 70, 9.53], [51, 90, 11.1], [65, 0, 11.1]], tipOf = n => TIPS.findLast(t => n - 20 >= t[0]);
const KEYPIN = [36, 58], DIP = 9.5 / (263 - KEYPIN[1]), HINGE = [90, -121.5], REST = .36, LEAF = [91, -225], CLEAR = .06;
/** How far a rod that is held at one end bends at the part s of its length. */
const bend = s => s * s * (6 - 4 * s + s * s) / 3;

/** Many pieces in one mesh. bow(i, f) moves the points of piece i up by f(z), z in millimeters; without f it lies still again. */
function fleet(pieces, hint, k) {
  const m = k.mesh(mergeGeometries(pieces), hint), p = m.geometry.attributes.position, rest = p.array.slice(), from = [0]; for (const g of pieces) from.push(from.at(-1) + g.attributes.position.count); m.frustumCulled = false;
  m.bow = (i, f) => { for (let v = from[i]; v < from[i + 1]; v++) p.setY(v, rest[3 * v + 1] + (f ? mm(f(rest[3 * v + 2] * 1000)) : 0)); p.needsUpdate = true; }; return m;
}
/** A flat bar along z that can turn on its way. rows: [z, y, half width, half height, turn]. */
function strap(x, rows) {
  const pos = [], idx = [], at = ([z, y, w, h, a], c) => { const u = w * [-1, 1, 1, -1][c], v = h * [1, 1, -1, -1][c]; return [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), z].map(mm); }, quad = (...q) => { const o = pos.length / 3; pos.push(...q.flat()); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let i = 0; i < rows.length - 1; i++) for (let c = 0; c < 4; c++) quad(at(rows[i], c), at(rows[i], (c + 1) % 4), at(rows[i + 1], (c + 1) % 4), at(rows[i + 1], c));
  for (const [r, o] of [[rows[0], [3, 2, 1, 0]], [rows.at(-1), [0, 1, 2, 3]]]) quad(...o.map(c => at(r, c)));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export default k => {
  const { many, box, weld } = k, group = (...c) => k.group(...c.flat(3)), both = f => [-1, 1].map(f), high = (...c) => pivot([0, UP, 0], ...c.flat(3)), black = M.black, metal = shade(M.steel, .04), ply = M.maple;
  const strip = (pts, x0, x1, hint) => across(round(pts), x0, x1, hint), spots = (g, list, hint) => many(g, list.map(p => p.map(mm)), hint);

  // Keys. They rest with the front end up, as the section shows, and are level when they are down.
  const keys = keyboard({ low: LOWEST, high: HIGHEST, width: KEY, front: 263, head: 50, long: 146, sharp: 94, tall: 11, pin: KEYPIN, back: -131, tail: [[-131, 57], [-131, 38]], top: 60, naturals: M.ivory, sharps: black, wood: M.spruce }), X = keys.x;
  const foot = (y0, y1, hint) => row(across([[-100 - KEYPIN[1], y0 - KEYPIN[0]], [-130 - KEYPIN[1], y0 - KEYPIN[0]], [-130 - KEYPIN[1], y1 - KEYPIN[0]], [-100 - KEYPIN[1], y1 - KEYPIN[0]]], -5, 5, hint), NOTES.map(n => [X(n), ...KEYPIN]), hint), feet = [foot(57.4, 76.6, M.spruce), foot(76.9, 79, M.felt)];
  const setKey = (n, a) => { keys.set(n, a); for (const f of feet) f.set(n - LOWEST, a); }; NOTES.forEach(n => setKey(n, -DIP));
  const bed = group(S(-SPAN - 4, SPAN + 4, 14.4, 24, -120, 262, ply), S(-SPAN, SPAN, 24.3, 33, 40, 78, ply), S(-SPAN, SPAN, 33.3, 37, 52, 64, M.felt), S(-SPAN, SPAN, 24.3, 29, 222, 250, ply), S(-SPAN, SPAN, 24.3, 28.4, -128, -100, M.felt), spots(k.cyl(mm(2.2), mm(2.2), mm(24), {}, 6), NOTES.map(n => [X(n), 32, KEYPIN[1]]), M.nickel), spots(k.cyl(mm(2.6), mm(2.6), mm(14), {}, 6), NOTES.map(n => [X(n), 29, 236]), M.nickel));

  // Hammers of plastic. The heel lies on the back end of the key, without any other lever between them.
  const own = pts => pts.map(([z, y, ...r]) => [z - HINGE[1], y - HINGE[0], ...r]), up = { rest: REST }, places = list => list.map(n => [X(n), ...HINGE]);
  const body = across(round(own([[-27, 137.5], [-29.5, 101], [-40, 90], [-90, 90], [-99, 79.2], [-122, 79.2], [-128, 84], [-128, 97], [-118, 102], [-52, 102], [-46, 108], [-45, 137.5]])), -5, 5, M.boxwood), hammers = row(Object.assign(body, up), places(NOTES), M.boxwood);
  const tips = TIPS.map(([, hard, h], i) => { const list = NOTES.filter(n => tipOf(n) === TIPS[i]), hint = hard ? shade(M.rubber, i * .03) : shade(M.leather, .1), piece = across(own([[-27.6, 137.8], [-44.4, 137.8], [-42.5, 137.5 + h], [-37, 137.5 + h], [-28.4, 137.5 + h * .6]]), -4.6, 4.6, hint); return { list, node: row(Object.assign(piece, up), places(list), hint) }; });
  const setHammer = (n, a) => { hammers.set(n - LOWEST, a); const t = tips.find(q => q.list.includes(n)); t.node.set(t.list.indexOf(n), a); };
  const cutX = Array.from({ length: 7 }, (_, i) => [LOWEST + i * 12, min(HIGHEST, LOWEST + i * 12 + 11)]), W = SPAN + 3;
  const rail = group(across([[-136, 14.4], [-136, 24], [-149, 84], [-157, 84], [-157, 60], [-170, 60], [-216, 91], [-216, 96], [-231, 96], [-231, 87], [-221, 87], [-177, 55], [-177, 14.4]], -W, W, metal, [[[-144, 20], [-153, 54], [-169, 54], [-169, 20]]]), cutX.map(([a, b]) => group(S(X(a) - 6, X(b) + 6, 84.4, 88, -156, -130, M.lightGrey), S(X(a) - 6, X(b) + 6, 88, 99, -156, -142, M.lightGrey))), rod([-W, HINGE[0], HINGE[1]], [W, HINGE[0], HINGE[1]], 1.6, M.steel, 8));

  // Dampers: a leaf of aluminum for each tine, with a felt that lies on it from below. A strap ties each leaf to its hammer, so the hammer pulls the felt away when it rises.
  const pad = n => mix(-62, STRIKE - 9, clamp((n - LOWEST) / 62)), kinds = [[LOWEST, 11, 13], [LOWEST + 24, 9.5, 11], [LOWEST + 48, 8, 9]].map(([from, wide, deep], i, all) => { const list = NOTES.filter(n => n >= from && n < (all[i + 1]?.[0] ?? 999)); return { list, wide, deep }; });
  const dampers = kinds.flatMap(({ list, wide, deep }) => [0, 1, 2, 3].map(part => list.filter((_, i) => i * 4 / list.length >= part && i * 4 / list.length < part + 1)).filter(l => l.length).map(some => {
    const z = pad(some[some.length >> 1]), path = [[-225, 91.5], [-170, 113], [-112, 131.5], [z - deep / 2, 140.6], [z + deep / 2, 141.4]].map(([a, b]) => [a - LEAF[1], b - LEAF[0]]), leaf = across([...path, ...path.map(([a, b]) => [a, b - 1]).reverse()], -wide / 2, wide / 2, metal), felt = across([[z - deep / 2, 141.6], [z + deep / 2, 142.2], [z + deep / 2 - 1, TINE - 1], [z - deep / 2, TINE - 1]].map(([a, b]) => [a - LEAF[1], b - LEAF[0]]), -wide / 2, wide / 2, M.hammer), at = some.map(n => [X(n), ...LEAF]); return { some, rows: [row(leaf, at, metal), row(felt, at, M.hammer)] };
  }));
  const straps = row(across([[-112, 130.6], [-111, 130.8], [-128.6, 98], [-129.6, 97.6]].map(([a, b]) => [a - LEAF[1], b - LEAF[0]]), -2.6, 2.6, M.leather), NOTES.map(n => [X(n), ...LEAF]), M.leather);
  const setDamper = (n, a) => { const d = dampers.find(q => q.some.includes(n)); for (const r of d.rows) r.set(d.some.indexOf(n), a); straps.set(n - LOWEST, a); };
  const leaves = group(dampers.map(d => d.rows), straps, cutX.map(([a, b]) => S(X(a) - 6, X(b) + 6, 90, 97.4, -234, -225.4, metal)));
  const release = group(across([[-133, 129.6], [-190, 119], [-236, 107], [-254, 107], [-254, 133], [-248, 133], [-248, 113], [-234, 113], [-190, 126], [-134, 132]], -W + 6, W - 6, M.nickel), both(s => rod([s * (W - 14), 124, -192], [s * (W + 8), 124, -192], 4, M.steel, 12)));

  // The harp: two boards with a curved gap between them, held by irons. The tines reach over the gap.
  const curve = (f, a = -W, b = W) => Array.from({ length: 31 }, (_, i) => { const x = mix(a, b, i / 30), n = clamp((x - X(LOWEST)) / (X(HIGHEST) - X(LOWEST))) * (HIGHEST - LOWEST) + LOWEST; return [x, f(n)]; });
  const mid = n => (X(n) + X(n + 1)) / 2, harp = group(level([[-W, 76], ...curve(n => block(n) + 13), [W, 76]], 138, 166, ply), level([[-W, -214], ...curve(n => tip(n) - 36), [W, -214]], 138, TINE - 4, ply), both(s => group(S(s * (W + 5) - 4, s * (W + 5) + 4, 128, 137.6, -216, 78, shade(M.brass, -.15)), S(s * (W + 8) - 1.6, s * (W + 8) + 1.6, 138, 168, -216, 78, shade(M.brass, -.15)))), [52, 80].map(n => S(mid(n) - 1.4, mid(n) + 1.4, 142, 167, tip(n) - 80, block(n) + 60, M.steel)));
  const supports = both(s => group(S(s * (W + 6) - 5, s * (W + 6) + 5, 14.4, 127.6, -214, 73, metal), S(s * (W + 6) - 6.4, s * (W + 6) + 6.4, 92, 100, -214, 73, metal)));

  // An uneven tuning fork for each note: below a thin tine, above a heavy bar, and an aluminum block that joins them. The long bars are turned on edge.
  const edge = n => n < LOWEST + 40, flat = n => block(n) + 50, bars = fleet(NOTES.map(n => { const b = block(n), end = tip(n) + 4, w = 4.8; if (!edge(n)) return strap(X(n), [[flat(n), 176.5, w, 1.6, 0], [b - 2, 176.5, w, 1.6, 0], [mix(b, end, .5), 176.5, w, 1.6, 0], [end, 176.5, w, 1.6, 0]]);
    const turn = min(18, (b - end) * .4); return strap(X(n), [[flat(n), 176.5, w, 1.6, 0], [b, 176.5, w, 1.6, 0], ...[.25, .5, .75, 1].map(t => [b - 2 - t * turn, 176.5 - t, w + 1.2 * t, 1.6, t * PI / 2]), ...[.4, .7, 1].map(t => [mix(b - 2 - turn, end, t), 175.5, w + 1.2, 1.6, PI / 2])]); }), shade(M.brass, -.06), k);
  const screw = k.cyl(mm(5.4), mm(4), mm(4.6), {}, 8), under = k.cyl(mm(3.6), mm(3.6), mm(8.2), {}, 5), bolts = group(spots(under, NOTES.flatMap(n => [44, 24].map(z => [X(n), 166.3, block(n) + z])), shade(M.steel, -.2)), spots(screw, NOTES.flatMap(n => [44, 24, 5].map(z => [X(n), 178.3, block(n) + z])), M.nickel));
  const joint = spots(box(mm(9), mm(30), mm(9.4), {}), NOTES.map(n => [X(n), 144.6, block(n) + 5]), M.lightGrey), tonebars = group(bars, bolts, joint);
  const wire = n => .95 - .2 * (n - LOWEST) / 72, tines = fleet(NOTES.map(n => cord([0, .5, 1].map(s => [X(n), TINE, block(n) - s * long(n)]), wire(n), {}, 5, 6).geometry), shade(M.steel, .1), k);
  const where = n => block(n) - long(n) * mix(.88, .72, (n - LOWEST) / 72), springs = fleet(NOTES.map(n => spun([X(n), TINE, where(n)], 'z', [[1, -4], [2.3, -2.8], [1.4, -1.4], [2.3, 0], [1.4, 1.4], [2.3, 2.8], [1, 4]].map(([r, z]) => [r, z * mix(1, .7, (n - LOWEST) / 72)]), {}, 6).geometry), shade(M.steel, -.25), k);
  // While it plays, the struck tine shows its swing in the color of the sound.
  const LIVE = 12, live = cord([[0, 0, 0], [0, 0, -50], [0, 0, -100]], 1.25, M.sound, LIVE, 6), glow = group(live), ringOf = live.geometry.attributes.position, ringN = live.geometry.attributes.normal, round0 = ringN.array.slice(); live.frustumCulled = false; live.visible = false;
  const swing = (n, a) => { const L = long(n), z0 = block(n), x = X(n), per = ringOf.count / (LIVE + 1); for (let v = 0; v < ringOf.count; v++) { const s = Math.floor(v / per) / LIVE; ringOf.setXYZ(v, mm(x + 1.25 * round0[3 * v]), mm(TINE + a * bend(s) + 1.25 * round0[3 * v + 1]), mm(z0 - s * L)); } ringOf.needsUpdate = true; };

  // Pickups: a magnet with a pointed end, and copper wire around it. The points stand 2.4 mm from the tines and a little lower.
  const at = NOTES.map(n => [X(n), TINE - .8, tip(n) - 2.4]), pickups = group(spots(spun([0, 0, 0], 'z', [[5, -8], [5, -6], [0, 0]], {}, 10), at, M.steel), spots(box(mm(12.8), mm(13), mm(1.8), {}), at.flatMap(([x, y, z]) => [9.1, 24.9].map(b => [x, y - 6.5, z - b])), M.ivory), spots(spun([0, 0, 0], 'z', [[5.6, -23.8], [5.6, -10.2]], {}, 10), at, M.copper), spots(box(mm(10), mm(1.6), mm(48), {}), at.map(([x, y, z]) => [x, TINE - 3.4, z - 51]), metal), spots(k.cyl(mm(3), mm(2.6), mm(2), {}, 6), at.map(([x, y, z]) => [x, TINE - 1.6, z - 60]), M.nickel));

  // The case: a flat box with black cloth, whose sides rise to the back, and a lid with a round top.
  const side = [[D, 0], [D, 60], [232, 72], [-D, 176], [-D, 0]], tray = group(S(-HALF + 18, HALF - 18, .3, 14, -D + 18, D - 18, black), S(-HALF + 18.4, HALF - 18.4, 0, 60, D - 18, D, black), S(-HALF + 18.4, HALF - 18.4, 0, 172, -D, -D + 18, black), both(s => across(side, s > 0 ? HALF - 18 : -HALF, s > 0 ? HALF : -HALF + 18, black)), both(s => strip([[262, 14.4], [262, 66, 4], [244, 72, 4], [118, 72, 4], [118, 14.4]], s > 0 ? SPAN + 2 : -HALF + 19, s > 0 ? HALF - 19 : -SPAN - 2, shade(black, .03))));
  const corner = (x, y, z) => { const s = Math.sign(x), q = Math.sign(z); return group(S(x - (s > 0 ? 34 : -1), x + (s > 0 ? 1 : 34) , y, y + 30, z - (q > 0 ? 0 : 1.4), z + (q > 0 ? 1.4 : 0), {}), S(x + (s > 0 ? 0 : -1.4), x + (s > 0 ? 1.4 : 0), y, y + 30, z - (q > 0 ? 34 : -1), z + (q > 0 ? 1 : 34), {})); };
  const fittings = weld(group(both(s => both(q => corner(s * HALF, 1, q * D))), both(s => corner(s * HALF, 142, -D)), both(s => group(S(s * (HALF + 1.6) - 1.6, s * (HALF + 1.6) + 1.6, 58, 82, 134, 166, {}), S(s * (HALF + 4) - 2, s * (HALF + 4) + 2, 62, 74, 141, 159, {}))), both(s => group(S(s * 330 - 20, s * 330 + 20, 128, 154, -D - 3.2, -D, {}), S(s * 330 - 11, s * 330 + 11, 132, 146, -D - 6, -D - 3.4, {}))), both(s => [-48, -222].map(z => S(s * (HALF + 5) - 5, s * (HALF + 5) + 5, 74, 94, z - 14, z + 14, {})))), M.nickel);
  const handle = both(s => cord([[s * (HALF + 7), 84, -52], [s * (HALF + 15), 84, -84], [s * (HALF + 17), 84, -135], [s * (HALF + 15), 84, -186], [s * (HALF + 7), 84, -218]], 6, black, 24, 10));
  // The top of the lid is a flat arc, 24 mm higher in its middle than a straight line.
  const E = HALF - 21, vault = d => [[95 - d, 132], [84 - d, 193 - d], [80 - d, 197 - d], ...Array.from({ length: 11 }, (_, i) => { const u = (i + 1) / 12; return [mix(80, -254, u), mix(197, 207, u) + 96 * u * (1 - u) - d]; }), [-254, 207 - d], [-265 + d, 203 - d], [-272 + d, 194 - d], [-272 + d, 178]], outer = vault(0), inner = vault(4.6).reverse(), end = [...outer, [-272, 164], [90.6, 88], [90.6, 131.4]];
  const lid = group(across([...outer, ...inner], -E + 4.6, E - 4.6, black), both(s => across(end, s > 0 ? E - 4.2 : -E, s > 0 ? E : -E + 4.2, shade(black, .03))));
  const ribs = 8, face = [[119, 76], ...Array.from({ length: ribs }, (_, i) => { const a = i / ribs, b = (i + .62) / ribs, c = (i + .98) / ribs; return [[119, 80, a], [119, 80, b], [116.6, 79, b], [116.6, 79, c]].map(([z, y, t]) => [z - 22.6 * t, y + 50 * t]); }).flat(), [96.4, 131], [91, 131], [91, 76]], lean = o => { const g = k.turn(o, -.425); g.position.set(0, mm(105), mm(107.8)); return g; };
  const panel = group(across(face, -E, E, M.steel), S(-SPAN - 1, SPAN + 1, 74, 75.6, 112, 121, M.felt), lean(group(S(-478, -300, -20, 20, .4, 3, M.white), spun([-440, 0, 0], 'z', [[5, 3.2], [9, 3.2], [9, 6], [5, 6]], M.nickel, 20), [-386, -338].map(x => spun([x, 0, 0], 'z', [[0, 3.2], [14, 3.2], [14, 7], [11, 9], [10, 20], [0, 20.6]], M.nickel, 24)))));

  // Four legs that lean outward and get thinner below a clamp, two braces from the rear legs to the middle of the case, and a pedal whose rod pushes up the bar over the dampers.
  const onLeg = (s, q, u) => [[540, 588], [674, 12], [240, 310]].map(([a, b], i) => (a + (b - a) * u) * [s, 1, q][i]), leg = (s, q) => group(rod(onLeg(s, q, 0), onLeg(s, q, .8), 12, M.nickel, 16), rod(onLeg(s, q, .76), onLeg(s, q, .84), 15.5, M.steel, 16), rod(onLeg(s, q, .84), onLeg(s, q, 1), 8, M.nickel, 12), S(s * 540 - 26, s * 540 + 26, 670, 679.6, q * 240 - 26, q * 240 + 26, M.steel), spun(onLeg(s, q, 1), 'y', [[0, -12], [14, -12], [14, 4], [11, 12], [0, 12]], M.rubber, 16));
  const legs = group(both(s => both(q => leg(s, q))), both(s => group(rod(onLeg(s, -1, .78).map((v, i) => (i === 2 ? v + 16 : v)), [s * 100, 674, -60], 5, M.nickel, 12), S(s * 100 - 14, s * 100 + 14, 668, 679.6, -74, -46, M.steel))));
  const PZ = -248, pedal = group(across(round([[12, 9], [12, 40, 12], [-262, 58, 10], [-274, 50, 6], [-274, 9]]), -37, 37, shade(M.black, .05)), both(s => [-255, -8].map(z => spun([s * 26, 0, z], 'y', [[0, 0], [9, 0], [8, 8.6], [0, 8.6]], M.rubber, 12))), strip([[12.4, 30], [26, 31, 10], [44, 15, 12], [116, 10], [116, 6], [40, 9, 12], [22, 22, 8], [12.4, 22]], -27, 27, M.nickel), rod([0, 55, PZ], [0, 690, PZ], 4.5, M.nickel, 12), spun([0, 57, PZ], 'y', [[4.6, 0], [13, 0], [13, 5], [4.6, 8]], M.steel, 16), spun([0, 660, PZ], 'y', [[4.6, -14], [9, -14], [9, 14], [4.6, 14]], M.steel, 14));

  const pull = d => [0, d * .42, -d * .58], parts = [
    { name: 'Lid', note: 'Plastic with a round top.', node: high(lid), explode: pull(2.1) },
    { name: 'Name rail', note: 'It has two knobs and a socket.', node: high(panel), explode: [0, 0, .4] },
    { name: 'Tone bars', note: 'The heavy arm of each fork.', node: high(tonebars), explode: pull(1.74) },
    { name: 'Tines', note: 'Thin steel rods that swing.', node: high(tines, glow), explode: pull(1.54) },
    { name: 'Tuning springs', note: 'They slide along the tine to tune it.', node: high(springs), explode: pull(1.42) },
    { name: 'Pickups', note: 'A magnet and a coil for each tine.', node: high(pickups), explode: pull(1.3) },
    { name: 'Harp frame', note: 'It holds the tines and the pickups.', node: high(harp), explode: pull(1.12) },
    { name: 'Release bar', note: 'With it the pedal moves all dampers.', node: high(release), explode: [0, .3, -.72] },
    { name: 'Dampers', note: 'Felt that stops the tine.', node: high(leaves), explode: pull(.74) },
    { name: 'Hammers', note: 'They have rubber tips.', node: high(hammers, tips.map(t => t.node)), explode: pull(.62) },
    { name: 'Action rail', note: 'The hammers turn on it.', node: high(rail, supports), explode: pull(.45) },
    { name: 'Keys', note: '73 keys of wood.', node: high(keys.node, feet), explode: pull(.4) },
    { name: 'Key bed', note: 'It has a pin for each key.', node: high(bed), explode: pull(.2) },
    { name: 'Case', note: 'Wood with black cloth.', node: high(tray, fittings, handle), explode: [0, 0, 0] },
    { name: 'Legs', note: 'They screw into the case.', node: legs, explode: [0, -.06, 0] },
    { name: 'Pedal', note: 'It lifts the dampers.', node: pedal, explode: [0, -.06, .3] },
  ];

  let last = null; const HIT = .05;
  const still = n => { setKey(n, -DIP); setHammer(n, REST); setDamper(n, 0); for (const f of [tines, springs, bars]) f.bow(n - LOWEST); live.visible = false; };
  const play = {
    low: LOWEST, high: HIGHEST, middle: midi('C4'),
    act(note, t) {
      if (last != null && last !== note) still(last); last = note; if (note == null) return;
      const i = note - LOWEST, down = ease(clamp(t / HIT)), L = long(note), over = t > HIT - .012 && t < HIT + .03 ? sin((t - HIT + .012) / .042 * PI) : 0, u = max(0, t - HIT), a = u ? min(14, L * .13) * exp(-u / mix(3.5, .7, i / 72)) * sin(u * 2 * PI * 6) : 0, z0 = block(note);
      setKey(note, -DIP * (1 - down)); setDamper(note, CLEAR * down);
      setHammer(note, REST * (1 - down) - over * (TINE - .9 - 137.5 - tipOf(note)[2]) / 82);
      const f = z => (z < z0 ? a * bend((z0 - z) / L) : 0); tines.bow(i, f); springs.bow(i, f); bars.bow(i, z => (z < z0 ? -.12 * a * bend(min(1, (z0 - z) / L)) : 0));
      live.visible = u > 0; if (u) swing(note, a);
    },
    say(note) { const h = tipOf(note)[1]; return `The tine swings ${Math.round(hz(note))} times in a second in front of its coil. ${h ? `The rubber tip of its hammer has the hardness ${h}: 30 is for the bass and 90 for high keys.` : 'So high up the hammer has the hardest kind of tip, with a wrapping around it.'}`; },
  };
  return Object.assign(k.assembly({ id: 'rhodes-piano', name: meta.name, parts, dims: [mm(2 * HALF), mm(UP + 226), mm(2 * D)] }), { play });
};
