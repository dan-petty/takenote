// One key of a modern grand piano with all that belongs to it, cut out of the instrument. Measures in millimeters.
// Shape and positions follow the section of a Steinway action in Askenfelt and Jansson, From touch to string vibration, fig. 1 (KTH),
// scaled to a hammer shank of 130 mm. The key goes down 10 mm, the hammer rises 46 mm and is let off 1 to 3 mm below the string (same source).
import { hz, midi } from '../core/music.js';
import { M, shade } from '../core/materials.js';
import { disc, moved, pose, prism, root, round, speaking, turned, unmoved } from './build/pianos.js';
const { sin, cos, min, max, hypot, asin, PI } = Math, RAD = PI / 180;
export const meta = {
  id: 'piano-action', name: 'One key of a piano',
  caption: 'What happens between your finger and the string. Hold a note: first comes the stroke, as fast as on a piano, and then each step again in slow motion.',
  view: { az: .5, pol: 1.17 },
};

// The pins about which the parts turn: key, wippen, jack, repetition lever, hammer, damper lever. x: toward the player.
const KEY = [0, 33.6], WIPPEN = [-174.7, 86.8], JACK = [-75.1, 89.4], LEVER = [-127.8, 117.9], HAMMER = [-82.4, 156.8], DAMPER = [-293, 62.3];
const REACH = 130, HIGH = 47, STRING = HAMMER[1] + HIGH, REST = 19.45 * RAD, DIP = 10, RATE = 40;
const KNUCKLE = { at: [-16.7, -9.7], r: 5 }, CAPSTAN = { at: [-113.6, 66.3], r: 4 }, HEEL = 70.3, SLOPE = 23.7 * RAD, TAIL = { at: [-50.5, 93.5], r: 2.4 }, BUTTON = 103.4, DROP = { at: [-74.5, 155.6], r: 2.2 }, EDGE = 1.6;
const up = [-sin(SLOPE), cos(SLOPE)], fore = [cos(SLOPE), sin(SLOPE)], knuckle = h => { const [x, y] = turned(h, KNUCKLE.at); return [HAMMER[0] + x, HAMMER[1] + y]; }, along = (p, o, d) => (p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1];
const kr = knuckle(REST), ON_LEVER = kr.map((v, i) => v - KNUCKLE.r * up[i]), ON_JACK = kr.map((v, i) => v - (KNUCKLE.r + .15) * up[i]), CORNER = ON_JACK.map((v, i) => v - EDGE * fore[i]);
const CATCH = { at: [-95.5, -14], r: 42 }, CHECK = { at: [-221, 116.9], up: [cos(10.7 * RAD), sin(10.7 * RAD)] }; // the round back of the hammer tail, and the face of the backcheck
const LIFT = { at: [-233, 35.4], r: 2.6 }, UNDER = { at: [-233, 42.2], up: [.0877, .9961] }; // the end of the key, and the lower side of the damper lever

/**
 * The motion, found from the contacts: each part turns until it just touches the one that drives or stops it.
 * One frame for each 1/40 second of slow motion: [key, wippen, jack, repetition lever, hammer, damper lever] as angles.
 * Down, let-off, stroke and check. Up by a third and down again: the second stroke. Then up, to rest.
 */
export function motion() {
  const path = [[0, 0], [1.5, 8], [2.4, DIP], [3.8, DIP], [4.8, 6.3], [5.3, 6.3], [6.5, DIP], [7.4, DIP], [8.8, 0], [9.4, 0]], end = path.at(-1)[0], dipAt = t => { let i = 1; while (i < path.length - 1 && path[i][0] < t) i++; const [a, p] = path[i - 1], [b, q] = path[i], s = (t - a) / (b - a); return p + (q - p) * (i === 1 ? s ** 1.25 : i === 2 ? s : s * s * (3 - 2 * s)); };
  const out = []; let mode = 'carried', since = 0, from = 0, h = REST, jack = 0, tripped = false, last = 0;
  for (let i = 0; i <= end * RATE; i++) {
    const t = i / RATE, dip = dipAt(t), key = -asin(dip / 240), cap = moved(KEY, KEY, key, CAPSTAN.at), wippen = root(w => HEEL - unmoved(WIPPEN, WIPPEN, w, cap)[1] - CAPSTAN.r, -.02, .3), pin = moved(WIPPEN, WIPPEN, wippen, JACK), hinge = moved(WIPPEN, WIPPEN, wippen, LEVER);
    const tail = j => BUTTON - moved(JACK, pin, wippen + j, TAIL.at)[1] - TAIL.r, stopped = tail(0) < 0 ? root(tail, -.6, 0) : 0; // the let-off button holds the tail of the jack
    const toDrop = l => along(unmoved(LEVER, hinge, wippen + l, DROP.at), ON_LEVER, up) - DROP.r, open = toDrop(0) < 0 ? root(toDrop, -.5, 0) : 0; // the drop screw holds the front of the repetition lever
    const onTop = (a, j) => { const p = unmoved(JACK, pin, wippen + j, knuckle(a)); return [along(p, CORNER, fore), along(p, CORNER, up)]; }, toJack = (a, j) => { const [x, y] = onTop(a, j); return (x >= 0 ? y : y > 0 ? hypot(x, y) : -x) - KNUCKLE.r; }, toLever = (a, l) => along(unmoved(LEVER, hinge, wippen + l, knuckle(a)), ON_LEVER, up) - KNUCKLE.r;
    const sinks = f => { let a = -.12; while (a < .6 && f(a + .004) > 0) a += .004; return root(f, a, a + .004); }, onLever = sinks(a => toLever(a, open));
    if (mode === 'carried') { const a = tripped ? onLever : min(onLever, sinks(b => toJack(b, stopped))); if (!tripped && stopped < 0 && onTop(a, stopped)[0] < 0) { mode = 'flies'; since = t; from = h; tripped = true; } else h = a; }
    const checked = root(a => { const c = moved(KEY, KEY, key, CHECK.at), q = turned(a, CATCH.at); return along([HAMMER[0] + q[0], HAMMER[1] + q[1]], c, turned(key, CHECK.up)) - CATCH.r; }, 0, .3);
    if (mode === 'flies') { h = from * max(0, 1 - (t - since) / .35); if (!h) { mode = 'falls'; since = t; } }
    else if (mode === 'falls') { h = checked * min(1, (t - since) / .4); if (h === checked) mode = 'checked'; }
    else if (mode === 'checked' && dip < last && dip < DIP - .4) { mode = 'lifted'; since = t; from = h; }
    if (mode === 'lifted') { const s = min(1, (t - since) / .3); h = from + (onLever - from) * s * s * (3 - 2 * s); if (s === 1) mode = 'carried'; }
    const lever = toLever(h, open) < 0 ? root(l => toLever(h, l), -.6, open) : open, beside = tripped && toJack(h, stopped) < -.01 ? root(j => toJack(h, j), -.6, stopped) : stopped; // the knuckle keeps the jack out until the lever has lifted it
    jack = min(beside, jack + 1.2 / RATE); if (mode === 'carried' && onTop(h, jack)[0] >= 0) tripped = false; last = dip;
    const end = moved(KEY, KEY, key, LIFT.at), toEnd = a => along(unmoved(DAMPER, DAMPER, a, end), UNDER.at, UNDER.up) + LIFT.r;
    out.push([key, wippen, jack, lever, h, toEnd(0) > 0 ? root(toEnd, 0, .3) : 0, mode]);
  }
  return out;
}

const AGRAFFE = -169.4, PINNED = AGRAFFE - 344, CUT = -548, UNISON = [-3.9, 0, 3.9], BACK = -16, FRONT = 7; // C5: three strings of 344 mm. The slice goes from z = BACK to FRONT
const PINS = [[-66, -4], [-45, 0], [-24, 3]], JOINT = [-254, 50.5]; // the damper stands on its lever here
export default k => {
  const { bar, at, turn, revolve, weld } = k, group = (...c) => k.group(...c.flat(3)), mm = v => v / 1000;
  /** A round piece about a vertical axis, from [radius, height]. */
  const lathe = (x, z, line, hint, seg = 20) => at(revolve([[0, line[0][1]], ...line, [0, line.at(-1)[1]]].map(p => p.map(mm)), {}, hint, seg), mm(x), 0, mm(z)), wire = (pts, r, hint, sides = 8) => pts.slice(1).map((p, i) => bar(pts[i].map(mm), p.map(mm), mm(r), hint, sides));
  /** A flat piece of wood, w to each side. slab: the same over the whole slice. fork: two cheeks with a gap. */
  const wood = (pts, w, hint, holes) => prism(round(pts), -w, w, hint, holes), slab = (pts, hint, a = BACK, b = FRONT) => prism(round(pts), a, b, hint), fork = (pts, gap, w) => [prism(round(pts), gap, w, M.maple), prism(round(pts), -w, -gap, M.maple)], pin = ([x, y], w, r = 1.3) => prism(disc(x, y, r, 12), -w, w, M.steel);

  // The key and what stands on it. low, top: its two sides at rest.
  const low = x => 33.6 + .0447 * x, top = x => low(x) + 23, plank = M.spruce;
  const body = [[-243, low(-243)], [240.7, low(240.7)], [240.7, top(240.7)], [89, top(89)], [18, top(18)], [16, 62, 5], [-38, 60, 5], [-42, top(-42)], [-150, top(-150), 4], [-160, 40.6, 5], [-243, 35.4]];
  const cover = (a, b, z0, z1) => prism([[a, top(a)], [b, top(b)], [b, top(b) + 2.2], [a, top(a) + 2.2]], z0, z1), white = weld(group(cover(89, 190.5, -6.8, 6.8), cover(190.5, 242, -15.6, 6.8), prism([[240.8, top(240) - 14], [242, top(240) - 14], [242, top(242)], [240.8, top(240.8)]], -15.6, 6.8)), M.ivory);
  const key = group(wood(body, 6.5, plank), prism([[191, low(191)], [240.6, low(240.6)], [240.6, top(240.6)], [191, top(191)]], -15.2, -6.5, plank), white, [110, 131].map(x => prism(disc(x, low(x) + 11.5, 6.3), -6.8, 6.8, M.iron)), prism([[-243, 35.4], [-223, 36.3], [-223, 38], [-243, 38]], -6.3, 6.3, M.felt), wood([[-223, 36.7], [-180, 39.4], [-180, 46.5, 2], [-219, 45.5, 2]], 6, M.maple));
  const capstan = group(lathe(CAPSTAN.at[0], 0, [[2, 50], [2, 56.5], [4.8, 57.4], [4.8, 63.5], ...Array.from({ length: 7 }, (_, i) => [4 * cos(i / 6 * 1.45), 66.3 + 4 * sin(i / 6 * 1.45)])], M.brass), prism(disc(CAPSTAN.at[0], 60.4, 1.1, 10), -5, 5, M.hollow));
  const face = (y, d = 0) => [CHECK.at[0] - (y - CHECK.at[1]) * CHECK.up[1] / CHECK.up[0] - d, y - d * .19], backcheck = group(k.tube([[-200, 44, 0], [-203, 56, 0], [-209, 70, 0], [-215.5, 86, 0]].map(p => p.map(mm)), mm(1.4), M.brass, 16, 8), wood([face(121, 3), face(82, 3), [...face(80, 11), 3], [...face(116, 13), 5], [...face(123, 6), 4]], 5.2, M.maple), wood([[...face(122.5), 1.5], face(84), face(84, 3), [...face(122.5, 3.4), 1]], 5.2, M.leather));

  // Rails and bracket stand still.
  const keybed = slab([[-345, -20], [246, -20], [246, 0], [-345, 0]], M.walnut), frame = group(keybed, slab([[-262, 0], [240, 0], [240, 24], [158, 24], [158, 13], [-262, 13]], shade(M.spruce, -.1)), slab([[-26, 13], [19, 13], [19, 29, 3], [7, 31.6], [-7, 31.6], [-26, 29, 3]], M.maple), slab([[-250, 13], [-182, 13], [-188, 18, 8], [-212, 24, 30], [-240, 22.7, 10], [-250, 17, 4]], M.felt),
    lathe(0, 0, [[6, 31.6], [6, 33.4]], M.felt), lathe(0, 0, [[2, 30], [2, 72], [1.2, 73]], M.nickel, 12), lathe(213, 0, [[8.5, 24], [8.5, 33.4]], M.felt), lathe(213, 0, [[2.6, 24], [2.6, 56], [1.6, 57]], M.nickel, 12));
  const cast = prism(round([[-186, 13], [-148, 13], [-148, 28, 6], [-62, 32, 8], [-57, 13], [-22, 13], [-22, 20, 3], [-33, 38, 12], [-38, 110, 40], [-42, 156], [-66, 156], [-66, 141], [-55, 138, 6], [-52, 70, 40], [-60, 54, 10], [-152, 47, 6], [-154, 77], [-176, 77], [-176, 32, 8], [-186, 22, 3]]), BACK - 5, BACK, shade(M.gold, .1)); // a slim one, so that the levers stay clear
  const bracket = group(cast, slab([[-168.5, 60], [-155, 60], [-155, 76], [-168.5, 76]], M.silver), slab([[-66, 140, 2], [-51, 140, 2], [-51, 155.6], [-66, 155.6]], M.silver), slab([[-57, 117], [-44, 117], [-44, 133], [-57, 133]], shade(M.maple, -.1)), wood([[-177.5, 58], [-168.5, 58], [-168.5, 88], [-171.5, 91.5, 3], [-178, 91.5, 3]], 2.3, M.maple), wood([[-184.5, 60], [-177.7, 60], [-177.7, 96], [-184.5, 96]], 4, M.maple), wood([[-188, 95, 3], [-171, 95, 3], [-170, 107, 5], [-187, 103, 5]], 5, M.hair));

  // Wippen, spring, jack and repetition lever.
  const upper = ON_LEVER.map((v, i) => v + fore[i] * along(LEVER, ON_LEVER, fore)), lv = (s, m, r) => [...upper.map((v, i) => v + fore[i] * s + up[i] * m), r], axis = turned(PI / 2, ON_JACK.map((v, i) => (v - JACK[i]) / hypot(ON_JACK[0] - JACK[0], ON_JACK[1] - JACK[1]))), left = y => { const d = [axis[1], -axis[0]], s = (y - CORNER[1]) / d[1]; return CORNER[0] + d[0] * s; };
  const wippen = group(fork([[-179.5, 91.6, 4.5], [-166, 91], [-142, 90.5, 4], [-133, 95, 4], [-132.4, 122.5, 4.5], [-123.2, 122.5, 4.5], [-122.4, 98, 6], [-112, 94, 8], [-70.4, 94.2, 4.6], [-70.4, 84.6, 4.6], [-97, 84.4, 5], [-101, 73.3, 2], [-126, 73.3, 2], [-130, 81.6, 8], [-179.5, 82, 4.6]], 2.7, 5.2), prism(round([[-166, 90.6], [-142, 90.2, 4], [-133, 94.5, 3], [-121, 94.5, 3], [-98, 93], [-97.5, 84.6], [-101, 73.6, 2], [-126, 73.6, 2], [-130, 81.8, 8], [-166, 82]]), -2.8, 2.8, M.maple), wood([[-125.5, HEEL], [-101.5, HEEL], [-101.5, 73.3], [-125.5, 73.3]], 5.4, M.felt), wood([[-166, 90.4], [-155, 90.4], [-155, 94.2, 1], [-166, 94.2, 1]], 4.6, M.felt), wire([[left(116) - 5, 92, 0], [left(116) - 5, 116, 0]], .7, M.brass), bar([left(116) - 5.4, 116, 0].map(mm), [left(116) - .1, 116, 0].map(mm), mm(2.6), M.felt, 14), pin(WIPPEN, 5.5), pin(JACK, 5.5));
  const jack = group(wood([[...CORNER, .6], [CORNER[0] + 6.2 * fore[0], CORNER[1] + 6.2 * fore[1], 1.2], [-70.6, 95.2, 5], [-60, 94.6], [-51, 95.9, 1], [-47.4, 95.6, 2], [-47.8, 91.6, 2], [-58, 88.8, 6], [-70.4, 85, 4], [-79.2, 85, 4.2], [left(94), 94]], 2.4, shade(M.pear, .06)), bar([left(97.5) - 2.4, 97.5, 0].map(mm), [left(97.5) + .2, 97.5, 0].map(mm), mm(.45), M.hair, 6)); // with the cord that ties the spring to it
  const lever = group(wood([lv(-41, 0, 2), lv(9, 0), lv(9, -9.5), lv(5, -10.2, 3), lv(-6, -10, 4), lv(-18, -6, 6), lv(-41, -5, 2)], 2.3, M.maple), wood([lv(9, 0), lv(29, 0), lv(29, -5.2), lv(16, -8, 6), lv(9, -8)], 5, M.maple), fork([lv(29, 0), lv(53, 0), lv(53, -4.8), lv(29, -5.2)], 2.8, 5), wood([lv(53, 0), lv(61, 0, 2.4), lv(61, -4.8, 2.4), lv(53, -4.8)], 5, M.maple), wood([lv(54, -1.4), lv(59, -1.4), lv(59, .02), lv(54, .02)], 5.2, M.leather), pin(LEVER, 5.5), at(turn(group(k.cyl(mm(.9), mm(.9), mm(19), M.brass, 8), at(k.cyl(mm(2.6), mm(2.6), mm(4), M.felt, 14), 0, mm(-1.2), 0)), 0, 0, SLOPE), mm(lv(-36, -11.8)[0]), mm(lv(-36, -11.8)[1]), 0));
  const arch = (pts, r = .6) => k.tube(pts.map(([x, y]) => [mm(x), mm(y), 0]), mm(r), M.steel, 24, 8), springUp = arch([[-123, 110], [-116.5, 104.5], [-108.5, 106], [-103.6, 113], lv(22, -7.2)]), spring = group(springUp, arch([[-123, 103], [-115, 106.5], [-102, 105.5], [-91, 101], [left(97.5) - .4, 97.5]]), prism(disc(-122.6, 106.6, 3.2, 16), -1.6, 1.6, M.steel));
  const button = group(lathe(TAIL.at[0], 0, [[4.4, BUTTON], [4.4, BUTTON + 2]], M.felt), lathe(TAIL.at[0], 0, [[4.4, BUTTON + 2.1], [4.4, 114.5], [2, 115]], M.maple), wire([[TAIL.at[0], 114, 0], [TAIL.at[0], 137, 0]], 1.3, M.brass), prism(disc(TAIL.at[0], 139.5, 3), -1, 1, M.brass, [disc(TAIL.at[0], 139.5, 1.3, 12)]));

  // The hammer, drawn with a level shank and then lowered to its rest.
  const sh = pts => pts.map(([x, y, r]) => [...moved([0, 0], HAMMER, REST, [x, y]), r]), egg = (w, low, mid, high, lap) => [...Array.from({ length: 25 }, (_, i) => { const a = i / 24 * PI; return [-REACH + w * cos(a), mid + (high - mid) * sin(a)]; }), ...Array.from({ length: 9 }, (_, i) => [-REACH - lap - (w - lap) * cos(i / 8 * PI / 2), mid - (mid - low) * i / 8]), ...Array.from({ length: 9 }, (_, i) => [-REACH + lap + (w - lap) * sin(i / 8 * PI / 2), low + (mid - low) * i / 8]).slice(0, -1)];
  const back = Array.from({ length: 9 }, (_, i) => { const y = -28 + i * 3.3; return [CATCH.at[0] - Math.sqrt(CATCH.r ** 2 - (y - CATCH.at[1]) ** 2), y]; });
  const head = group(prism(sh(egg(12.2, 8, 31, HIGH, 4.6)), -5.2, 5.2, M.hair), prism(sh(egg(5.4, 9, 31, 43.5, 4)), -5.45, 5.45, M.felt), wood(sh([[-131.3, 40, 1.2], [-134, 16], [-135.2, 2], ...back.reverse(), [-131.5, -28, 1.5], [-128.4, -8, 9], [-125.6, 2, 3], [-126, 16], [-128.7, 40, 1.2]]), 5.7, shade(M.pear, -.1)));
  const [a0, a1] = sh([[-33, 0], [-126, 0]]), shank = group(wire([[...a0.slice(0, 2), 0], [...a1.slice(0, 2), 0]], 2.9, M.maple, 14), wood(sh([[-34, 3.6], [-34, -3.4], [-30, -4.6, 3], [-6, -4.6], [-6, 4.6], [-30, 4.6, 3]]), 5, M.maple), fork(sh([[-6, -4.6], [0, -4.6], ...Array.from({ length: 7 }, (_, i) => [4.6 * sin(i / 6 * PI), -4.6 * cos(i / 6 * PI)]), [-6, 4.6]]), 2.6, 5), prism(sh(disc(...KNUCKLE.at, KNUCKLE.r, 28)), -4.9, 4.9, M.skin), prism(sh(disc(...KNUCKLE.at, 2.6, 16)), -5.15, 5.15, M.felt), prism(sh([[-17.5, -9], [-15.9, -9], [-15.9, -4.7], [-17.5, -4.7]]), -5.3, 5.3, M.maple), pin(HAMMER, 5.4));
  const drop = group(wood([[-76.6, 155.7], [-50, 155.7], [-50, 163, 1], [-76.6, 163, 1]], 5, shade(M.maple, -.12)), wood([[-76.6, 153], [-76.6, 160.6], [-82.4, 161, 4], [-86.4, 157, 4], [-82.4, 152.8, 4]], 2.3, shade(M.maple, -.12)), lathe(-59, 0, [[4, 163], [4, 165], [2, 166.4]], M.brass), lathe(DROP.at[0], 0, [[1.8, DROP.at[1] - DROP.r], [2.2, DROP.at[1] - DROP.r + .8], [2.2, 155.6]], M.leather, 14), lathe(DROP.at[0], 0, [[1.3, 163], [1.3, 167], [.8, 167.4]], M.brass, 12));

  // Damper, strings, and what holds the strings.
  const damper = group(wood([[-285, 212.5], [-223, 212.5], [-223, 220, 3], [-238, 223, 8], [-246, 232, 5], [-262, 232, 5], [-270, 223, 8], [-285, 220, 3]], 5.6, M.ebony), wood([[-284.4, 211], [-223.6, 211], [-223.6, 212.5], [-284.4, 212.5]], 5.4, M.felt), [[-284, -259], [-249, -224]].map(([a, b]) => wood([[a, STRING + .6], [b, STRING + .6], [b, 211], [a, 211]], 5.4, M.hair)), bar([-254, 98, 1.95].map(mm), [-254, 224, 1.95].map(mm), mm(.9), M.brass, 8), wood([[-258.5, 70, 2], [-249.5, 70, 2], [-249.5, 103, 2], [-258.5, 103, 2]], 5.4, M.maple), fork([[-258.5, 70], [-249.5, 70], [-249.5, 46, 4.4], [-258.5, 46, 4.4]], 3.3, 5.4), pin(JOINT, 5.8), bar([-249.6, 94, 0].map(mm), [-245, 94, 0].map(mm), mm(1.8), M.brass, 10));
  const under = group(wood([[-297.6, 67, 4.6], [-297.6, 57.6, 4.6], [-285, 46.8, 5], [-225, 41.5, 5], [-225, 54, 5], [-286, 59.6], [-288.4, 67, 4.6]], 3, shade(M.maple, .08)), [[-272, 53.2], [-236.5, 49]].map(c => prism(disc(...c, 3.6), -3.3, 3.3, M.iron)), pin(DAMPER, 5.8));
  const underlever = group(under, fork([[-298, 34], [-288, 34], [-288, 67, 4.8], [-298, 67, 4.8]], 3.3, 5.5), slab([[-314.6, 32], [-298, 32], [-298, 56], [-314.6, 56]], M.walnut));
  const strings = group(UNISON.map((z, i) => { const [x, w] = PINS[i]; return wire([[CUT, STRING - 1.6, z], [PINNED - 9, STRING - .2, z], [PINNED, STRING, z], [AGRAFFE, STRING, z], [x, 214.6 + i * .8, w + 3.2]], .55, M.steel, 6); }));
  const block = group(slab([[-160, 168], [-14, 168], [-14, 198], [-160, 198]], shade(M.maple, -.2)), slab([[-180, 184, 2], [-160.4, 184], [-160.4, 198.2], [-14, 198.2], [-14, 206], [-150, 206, 6], [-162, 196.5, 5], [-180, 196.5, 2]], M.gold), wood([[-174, 196.5], [-164.8, 196.5], [-164.8, 207, 1.5], [-174, 207, 1.5]], 6.2, M.brass), PINS.map(([x, z]) => [lathe(x, z, [[3.4, 206], [3.4, 232], [2.6, 233]], M.steel, 16), ...[0, 1, 2].map(i => at(k.ring(mm(3.7), mm(.6), M.steel, 20), mm(x), mm(212.8 + i * 1.2), mm(z)))]));
  const sound = group(slab([[-345, 0], [-315, 0], [-315, 158], [-345, 158]], shade(M.walnut, .08)), slab([[CUT, 158.2], [-305, 158.2], [-305, 166.6], [CUT, 166.6]], M.spruce), slab([[CUT, 134], [-372, 134], [-350, 152, 10], [-350, 158], [CUT, 158]], shade(M.spruce, -.14), -14, 4), slab([[PINNED - 17, 166.8], [PINNED + 15, 166.8], [PINNED + 13, 194], [PINNED + 8, STRING - .7], [PINNED - 12, STRING - 1.2], [PINNED - 15, 194]], M.maple), UNISON.flatMap(z => [[0, 1.2], [-9, -1.2]].map(([d, s]) => bar([PINNED + d, STRING - 3, z + s].map(mm), [PINNED + d, STRING + 2.6, z + s * 1.4].map(mm), mm(.8), M.brass, 8))), slab([[-312, 166.8], [-305, 166.8], [-305, 183], [-249, 183], [-249, 189, 1], [-312, 189, 2]], M.maple));

  const place = [.16, .02, 0], part = (name, note, node, explode, more) => ({ name, note, node, explode: explode.map(p => (Array.isArray(p) ? p.map(mm) : mm(p))), at: place, ...more });
  const parts = [
    part('Key frame', 'Carries the key on a rail in the middle. Felt stops it at both ends.', frame, [0, 0, 0]),
    part('Key', 'A seesaw. Your finger pushes its front down by 10 mm, and its other end goes up.', key, [0, 45, 0]),
    part('Capstan', 'A brass screw on the key. It lifts the wippen.', capstan, [0, 72, 0]),
    part('Backcheck', 'Catches the hammer on its way back, so that it cannot bounce.', backcheck, [0, 78, 0]),
    part('Wippen', 'The lever that carries the jack and the repetition lever.', wippen, [0, 98, 0]),
    part('Repetition spring', 'Pushes the repetition lever up and pulls the jack back.', spring, [0, 128, 0]),
    part('Jack', 'Pushes the hammer up, then slips out from under it.', jack, [62, 128, 0]),
    part('Repetition lever', 'Lifts the hammer a little after the stroke, so that the jack can slip back.', lever, [0, 160, 0]),
    part('Let-off button', 'Stops the tail of the jack. Its height sets the moment when the hammer flies free.', button, [105, 100, 0]),
    part('Action bracket', 'Holds the rails with the pins of all levers.', bracket, [30, 0, -200]),
    part('Shank and knuckle', 'The jack pushes on the knuckle, a small roll of leather.', shank, [0, 188, 0]),
    part('Hammer head', 'Felt, pressed around a wooden core.', head, [-30, 188, 0]),
    part('Drop screw', 'Stops the repetition lever just before the stroke.', drop, [40, 203, 0]),
    part('Damper lever', 'The end of the key lifts it, and it lifts the damper.', underlever, [-25, 28, 0]),
    part('Damper', 'Felt that stops the string when the key comes up.', damper, [-45, 215, 0]),
    part('Strings', 'Three steel strings sound one note.', strings, [0, 285, 0]),
    part('Pin block', 'Wood below an iron plate. It holds the tuning pins and the end of the strings.', block, [30, 228, 0]),
    part('Bridge and soundboard', 'The bridge carries the swinging of the strings into the thin board.', sound, [-40, 62, 0]),
  ];

  const frames = motion(), now = frames[0].slice(), last = frames.length - 1, hit = frames.findIndex(f => !f[4]), caught = frames.findIndex(f => f[6] === 'checked'), leave = frames.findLastIndex(f => f[6] === 'checked'), home = frames.findIndex((f, i) => i > leave && !f[0]);
  const frameAt = t => (t < .08 ? t / .08 * hit : t < .13 ? hit + (t - .08) / .05 * (caught - hit) : t < .5 ? caught : t < .9 ? leave + (t - .5) / .4 * (home - leave) : max(0, t - 1.2) * RATE % last);
  const play = {
    low: midi('F2'), high: midi('F6'), /* here a concert grand has steel strings and dampers */ middle: midi('C5'), bends: false,
    /** The stroke comes with the sound, as fast as on a piano. The backcheck holds the hammer for a moment, and the key comes up. Then all steps come again in slow motion, as long as the note is held. */
    act(note, t = 0) {
      const f = note == null ? 0 : frameAt(t), i = min(last - 1, Math.floor(f)); for (let j = 0; j < 6; j++) now[j] = frames[i][j] + (frames[i + 1][j] - frames[i][j]) * (f - i);
      const [a, w, j, l, h, d] = now, atJack = moved(WIPPEN, WIPPEN, w, JACK), atLever = moved(WIPPEN, WIPPEN, w, LEVER);
      for (const n of [key, capstan, backcheck]) pose(n, KEY, KEY, a); for (const n of [wippen, spring]) pose(n, WIPPEN, WIPPEN, w); pose(jack, JACK, atJack, w + j); pose(lever, LEVER, atLever, w + l); pose(springUp, LEVER, LEVER, l);
      for (const n of [head, shank]) pose(n, HAMMER, HAMMER, h - REST); pose(under, DAMPER, DAMPER, d); damper.position.y = mm(moved(DAMPER, DAMPER, d, JOINT)[1] - JOINT[1]);
    },
    wave: () => [{ on: 'Strings', kind: 'string', k: 1, pts: [AGRAFFE, PINNED].map(x => [mm(x) + place[0], mm(STRING) + place[1], 0]), dir: [0, 1, 0], size: .013 }],
    say: note => `The hammer flies the last 3 mm alone and touches the strings for ${note < 60 ? 'two to three' : 'less than two'} thousandths of a second. On a concert grand they are about ${Math.round(speaking(note) / 10)} cm long for this note and swing ${Math.round(hz(note))} times in a second.`,
  };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [mm(246 - CUT), mm(252), mm(28)] }), { play });
};
