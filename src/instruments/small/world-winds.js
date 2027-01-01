// Small models of regional flutes, oboes, trumpets and horns of the world, see docs/MODELS.md. All measures here are millimeters, from the sources in data/instruments.
// A pipe stands upright on y = 0 with the mouth end on top and its front, the side of the finger holes, to +z. The right side of the player is -x. Each function returns { make, hold }, so that the lips meet the same mouthpiece that is drawn.
import { M, shade } from '../../core/materials.js';
import { inHand, person } from '../build/player.js';
import { arc, pipe, skin, smooth } from '../build/shapes.js';
import { NOSE, RAD, aim, band, down, held, holes, knots, lathe, mm, mouth, moved, oval, reed, rim, rings, rods, squared, studs, table } from '../build/world-winds.js';

const CANE = shade(M.boxwood, .06), BAMBOO = shade(M.boxwood, -.03), WAX = M.lacquer, RED = M.felt, BLACK = M.black, THREAD = shade(M.felt, -.12);
/** A cylinder of one thickness. */
const even = d => () => d;

// ---- Flutes that are blown at the end ----

/** A cane with a notch like a U in the front of its rim. */
function quena() {
  const long = 384, d = 27, wide = even(d);
  return {
    make: k => k.group(lathe(k, [[0, d - 1], [2, d], [334, d]], CANE, { deep: 30, wall: 4 }), rim(334, long, d, 18, CANE, a => (Math.abs(a) < .4 ? 10 : 0), [6, 15, 22, 24, 30]), knots(k, wide, [226], shade(CANE, -.18), 1.6), rings(k, [[318, d + 1.4, 7], [14, d + 1.4, 7]], RED), rings(k, [[327, d + 1.4, 3], [312, d + 1.4, 3], [23, d + 1.4, 3], [8, d + 1.4, 3]], BLACK), holes(k, wide, [[184, 10], [157, 10], [128, 10], [97, 9.5], [72, 10], [44, 7], [206, 8.5, 180]])),
    hold: held('stand', { tip: [0, long, -9], ...down(.5), right: [-12, 72, -44], left: [12, 158, -44] }),
  };
}
/** Two separate rows of cane, for two players who share one scale. The long tubes are on the right side of the player. */
function siku() {
  const d = 10, gap = 10.7, rows = [[-94, [290, 239, 197, 162, 134, 110, 90]], [22, [265, 226, 193, 165, 141, 120]]], top = 290, all = rows.flatMap(([x, list]) => list.map((l, i) => [x + gap * (i + .5), l])), slats = rows.flatMap(([x, { length: n }]) => [[x + gap * n / 2, 248, gap * n + 5], [x + gap * (n - 2) / 2, 192, gap * (n - 2) + 5]]), tie = shade(M.gut, .06);
  const cross = k => k.weld(k.group(...[-1, 1].map(s => k.turn(k.at(k.box(.0125, .0016, .001, tie), 0, -.0008, 0), 0, 0, s * .75))), tie);
  return {
    make: k => k.group(k.many(k.cyl(.5, .5, 1, CANE, 10), all.map(([x, l]) => [mm(x), mm(top - l), 0, 0, mm(d), mm(l), mm(d)]), CANE), k.many(k.cyl(.5, .5, 1, M.hollow, 8), all.map(([x]) => [mm(x), mm(top), 0, 0, mm(7), mm(.6), mm(7)]), M.hollow),
      k.many(k.box(1, 1, 1, CANE), slats.flatMap(([x, y, w]) => [-1, 1].map(s => [mm(x), mm(y), mm(s * (d / 2 + 1)), 0, mm(w), mm(7), mm(2)])), shade(CANE, -.1)), k.many(cross(k), slats.flatMap(([x, y, w]) => Array.from({ length: Math.round((w - 5) / gap) }, (_, i) => [mm(x - (w - 5) / 2 + gap * (i + .5)), mm(y + 3.5), mm(d / 2 + 2.6)])), tie),
      k.tube([[-20, 252, 0], [-12, 214, 3], [2, 196, 4], [14, 214, 3], [20, 252, 0]].map(p => p.map(mm)), .0012, RED, 14, 4)),
    hold: held('stand', { tip: [-56, top + 1, -4], up: [0, .97, -.24], front: [0, .24, .97], right: [-108, 206, -4], left: [102, 226, -4] }),
  };
}
/** One carved bar with four flat sides: a thick head, a thinner middle and a thick foot. */
function tarka() {
  const wood = shade(M.rosewood, .16), body = [[96, 40, 40, 6], [230, 37, 37, 6], [388, 40, 40, 6]], front = y => table(body, 2)(y);
  return {
    make: k => k.group(squared([[0, 50, 50, 5], [82, 48, 48, 5], [96, 40, 40, 5]], wood), squared(body, wood), squared([[388, 40, 40, 5], [402, 48, 48, 5], [562, 51, 51, 5], [570, 48, 48, 6]], wood), squared([[570, 30, 24, 5], [584, 27, 20, 5]], shade(wood, -.08)), k.at(k.box(.014, .0006, .0035, M.hollow), 0, mm(584), 0),
      k.at(k.box(.017, .022, .004, M.hollow), 0, mm(520), mm(24.2)), k.at(k.turn(k.box(.015, .02, .004, shade(wood, .12)), .28, 0, 0), 0, mm(516), mm(23.2)), mouth(k, -.3, 17), holes(k, front, [336, 300, 264, 220, 184, 148].map(y => [y, 9]))),
    hold: held('stand', { tip: [0, 580, 0], ...down(.3), right: [-12, 184, -52], left: [12, 300, -52] }),
  };
}
/** The female flute of the pair: a long tube of cactus wood. Its head of black wax has a thick rim, a quill in the middle of the top and below the rim a long slot, where the breath meets the edge of the wood. */
function gaita() {
  const long = 800, tube = [[0, 25], [300, 26], [710, 31]], wood = shade(M.boxwood, -.08), wide = table(tube);
  return {
    make: k => k.group(lathe(k, tube, wood, { deep: 24, wall: 6 }), lathe(k, [[694, 32], [698, 37], [712, 43], [738, 47], [764, 47], [768, 56], [776, 62], [785, 60], [791, 48], [794, 18]], WAX, { sides: 16 }), k.at(k.box(.0105, .029, .004, M.hollow), 0, mm(736), .0222), k.at(k.box(.009, .013, .004, shade(M.boxwood, .1)), 0, mm(737), .0226), k.bar([0, .786, -.004], [0, mm(long + 6), -.008], .0026, M.white, 8), knots(k, wide, [500, 640], shade(wood, -.08), .8), holes(k, wide, [336, 276, 215, 160, 97].map(y => [y, 9]))),
    hold: held('stand', { tip: [0, long, -8], ...down(.24), right: [-12, 188, -46], left: [12, 306, -46] }),
  };
}

/** A slim body like a cocoon, of two halves with bands of root around it. The wide end is for the lips, the far end is almost closed. */
function putorino() {
  const long = 340, wood = M.varnish, half = [[0, 13], [14, 17], [45, 30], [90, 45], [135, 53], [170, 55], [205, 53], [250, 45], [290, 35], [322, 28], [340, 27]], w = table(half), flat = .66, ring = (y, h, out) => [[y - h / 2, .5], [y - h / 2 + 1, out], [y + h / 2 - 1, out], [y + h / 2, .5]].map(([q, o]) => [q, w(q) + 2 * o, w(q) * flat + 2 * o]);
  const bore = (k, y, d) => k.at(k.cyl(mm(d / 2), mm(d / 2), .0006, M.hollow, 12), 0, mm(y), 0), eye = 170, z = w(eye) * flat / 2, ellipse = (a, b, n = 18) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI; return [mm(Math.cos(t) * a), mm(eye + Math.sin(t) * b * (1 - .25 * Math.cos(t) ** 2))]; });
  return {
    make: k => k.group(oval(half.map(([y, d]) => [y, d, d * flat]), wood, 20), bore(k, long, 17), bore(k, -.6, 3), k.weld(k.group(...[38, 74, 116, 224, 264, 304].map(y => oval(ring(y, 10, 1.3), M.cane, 20, false))), shade(M.cane, -.4)), k.weld(k.group(...[-1, 1].map(s => k.tube(half.map(([y, d]) => [mm(s * (d / 2 + .1)), mm(y), 0]), .0007, M.hollow, 20, 4))), shade(wood, -.3)),
      k.at(k.extrude(ellipse(17, 14), .006, shade(wood, -.12), [ellipse(11, 8)]), 0, 0, mm(z - .8)), k.at(k.extrude(ellipse(11, 8), .004, M.hollow), 0, 0, mm(z - .6)), oval([[326, 27, 18], [330, 32, 23], [336, 32, 23], [340, 27, 18]], shade(wood, -.12), 20, false)),
    hold: held('stand', { tip: [0, long, 0], ...down(.72, .16), right: [-10, 160, -52], left: [18, 262, -46], elbows: [[-1, -.6, 0], [1, -.6, 0]] }),
  };
}
/** One joint of bamboo that the nose blows. The knot closes its upper end. */
function oheHanoIhu() {
  const long = 457, d = 43, wide = even(d), burned = shade(BAMBOO, -.38), spots = [[437, 9.5], [347, 8], [137, 8]];
  return {
    make: k => k.group(lathe(k, [[0, d - 1], [2, d], [446, d], [449, d + 3], [452, d + 1], [457, d - 3]], BAMBOO, { deep: 40, wall: 4, sides: 18 }), mouth(k, 38, d - 9), studs(k, wide, spots.map(([y, q]) => [y, q + 5]), burned, .3), holes(k, wide, spots), rings(k, [[0, d + .6, 3]], shade(BAMBOO, -.2), 18)),
    hold: held('sit', { tip: [0, 437, d / 2], off: [-10, 26, 34], up: [.42, .6, -.68], front: [-.2, 1, .3], right: [-6, 232, -50], left: [44, 440, -8], elbows: [[-.8, -1, 0], [.8, -.8, .2]] }),
  };
}
/** Fourteen tubes in one row. Seven tubes make an octave of equal steps, so the eighth has half the length of the first. */
function areArePanpipes() {
  const long = 450, tubes = Array.from({ length: 14 }, (_, i) => ({ l: long * 2 ** (-i / 7), d: 19 - i * .5 })), all = tubes.reduce((s, t) => s + t.d, 0), dark = shade(M.walnut, -.08), feet = 34, top = long + feet; let x = all / 2; for (const t of tubes) { x -= t.d / 2; t.x = x; x -= t.d / 2; }
  /** The vine is twined around the tubes: one slanting stitch before and one behind each tube, in rows. */
  const vine = shade(M.cane, -.22), stitch = k => k.turn(k.box(1.06, .3, .3, vine), 0, 0, .42), stitches = [72, 81].flatMap(y => tubes.flatMap(({ x, d }) => [1, -1].map(s => [mm(x), mm(top - y), mm(s * (d / 2 + .6)), s > 0 ? 0 : Math.PI, mm(d), mm(17), mm(12)])));
  return {
    make: k => k.group(k.many(k.cyl(.5, .5, 1, dark, 10), tubes.map(({ x, l, d }) => [mm(x), mm(top - l), 0, 0, mm(d - .4), mm(l), mm(d - .4)]), dark), k.many(k.cyl(.5, .5, 1, dark, 10), tubes.slice(0, 2).map(({ x, l, d }) => [mm(x), mm(top - l - feet), 0, 0, mm(d * .66), mm(feet), mm(d * .66)]), shade(dark, -.08)), k.many(k.cyl(.5, .5, 1, dark, 10), tubes.map(({ x, d }) => [mm(x), mm(top - 1.5), 0, 0, mm(d), mm(2), mm(d)]), shade(dark, .3)),
      k.many(k.cyl(.5, .5, 1, M.hollow, 8), tubes.map(({ x, d }) => [mm(x), mm(top + .4), 0, 0, mm(d - 5), mm(.6), mm(d - 5)]), M.hollow), k.many(k.weld(k.group(stitch(k)), vine), stitches, vine)),
    hold: held('stand', { tip: [12, top + 1, -7], up: [0, .985, -.17], front: [0, .17, .985], right: [-all / 2 - 16, top - 66, -4], left: [all / 2 + 18, top - 92, -4] }),
  };
}
/** Two rooms in one tube: a block that is tied on covers the way of the air from the first one to the second. */
function nativeAmericanFlute() {
  const long = 660, d = 40, wood = shade(M.varnish, .06), wide = even(d), hide = shade(M.leather, .22), side = [[-31, 0], [31, 0], [31, 6], [22, 9], [14, 19], [2, 21], [-6, 13], [-20, 12], [-31, 7]];
  return {
    make: k => k.group(lathe(k, [[0, d - 2], [3, d], [646, d], [654, d - 3], [660, d - 14]], wood, { deep: 40, wall: 6, sides: 18 }), mouth(k, long, 14), mouth(k, 38, d - 14), k.at(k.turn(k.extrude(side.map(p => p.map(mm)), .017, shade(wood, -.18)), 0, Math.PI / 2, Math.PI / 2), 0, mm(488), mm(d / 2 - 1.5)), k.at(k.box(.013, .01, .004, M.hollow), 0, mm(445), mm(d / 2 - 1.4)), rings(k, [[492, d + 1.6, 3], [496.4, d + 1.6, 3], [500.8, d + 1.6, 3]], hide),
      rods(k, [[[-9, 498, 18], [-9, 498, 33]], [[9, 498, 18], [9, 498, 33]], [[-9, 498, 33], [9, 498, 33]], [[-9, 494, 18], [-9, 494, 33]], [[9, 494, 18], [9, 494, 33]], [[-9, 494, 33], [9, 494, 33]]], 1.4, hide), rods(k, [[[20, 495, 6], [25, 462, 12]], [[20, 495, 2], [27, 450, -4]]], 1.4, hide), holes(k, wide, [352, 315, 279, 242, 207, 173].map(y => [y, 9]).concat([[110, 6, 60], [110, 6, -60]]))),
    hold: held('stand', { tip: [0, long, 0], ...down(.5), right: [-12, 207, -52], left: [12, 316, -52] }),
  };
}
/** As tall as a man. The breath goes up through the thin side tube to the window near the top. */
function fujara() {
  const long = 1800, wood = shade(M.boxwood, .04), body = [[0, 44], [900, 45], [1786, 47], [1800, 42]], wide = table(body), x = 18, z = -32, low = 1095, dark = shade(M.rosewood, .04);
  /** A strap around both tubes. */
  const belt = y => band([...arc([z, x], 14.6, 150 * RAD, 240 * RAD, 3), ...arc([0, 0], 24.6, -120 * RAD, 60 * RAD, 8), ...arc([z, x], 14.6, 60 * RAD, 150 * RAD, 3)].map(([a, b]) => [b, a]), y - 10, y + 10, M.leather);
  const stem = Array.from({ length: 41 }, (_, i) => { const t = i / 40, y = 720 + 940 * t, a = Math.sin(t * 7 * Math.PI) * .95, r = wide(y) / 2 + .7; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
  return {
    make: k => k.group(lathe(k, body, wood, { deep: 40, wall: 7 }), mouth(k, 38, 28), k.at(lathe(k, [[low, 20], [low + 4, 25], [1790, 26], [1800, 22]], wood, { sides: 10 }), mm(x), 0, mm(z)), k.weld(k.group([1150, 1430, 1710].map(belt)), M.leather), k.bar([mm(x), mm(low + 35), mm(z - 9)], [mm(x), mm(low + 35), mm(z - 36)], .0052, M.bone, 8), k.at(k.box(.018, .017, .005, M.hollow), 0, mm(1738), mm(21.4)), k.at(k.turn(k.box(.017, .02, .005, shade(wood, -.18)), .2, 0, 0), 0, mm(1716), mm(20.8)), holes(k, wide, [610, 480, 350].map(y => [y, 11])),
      rings(k, [[40, 46, 5], [52, 46, 3], [250, 46, 3], [258, 46, 5], [700, 46.4, 5], [712, 46.4, 3], [1680, 48, 3], [1770, 48, 5]], dark), k.tube(stem.map(p => p.map(mm)), .0011, dark, 60, 3), studs(k, wide, stem.slice(2, -2).filter((_, i) => i % 2 === 0).map(([x, y, q], i) => [y + (i % 2 ? 9 : -9), 7, Math.atan2(x, q) / RAD * .55, 15]), dark, .3, 2, 6)),
    hold: held('stand', { tip: [x, low + 35, z - 36], up: [.05, 1, -.1], front: [0, .1, 1], right: [-22, 402, -44], left: [22, 610, -44], elbows: [[-1, -.3, 0], [1, -.3, 0]] }),
  };
}

// ---- Flutes that lie to the side ----

/** The hold of a flute to the right side of the player. hole: the height of the mouth hole. The holes look up, so -x of the model is the side of the lips. */
const side = (how, hole, d, right, left, dip = .1) => held(how, { tip: [-d * .55, hole, d * .4], up: [.95, dip, -.24], front: [0, .9, .43], right: [6, right, -d / 2 - 28], left: [-18, left, -d / 2 - 26], elbows: [[-.7, -1, -.1], [.4, -.3, .6]] });
/** The long flute of the concert stage: a cork closes the bamboo at the lips, and bands of thread keep it from splitting. */
function bansuri() {
  const long = 813, d = 30, wide = even(d), mouthHole = 700, threads = [798, 746, 654, 500, 313, 62, 20], open = [[mouthHole, 13, 0, 11], ...[418, 378, 338, 288, 248, 208].map(y => [y, 10.5]), [118, 8, 24]];
  return {
    make: k => k.group(lathe(k, [[0, d - 1.5], [2, d], [long - 2, d], [long, d - 1.5]], BAMBOO, { deep: 40, wall: 3, sides: 16 }), mouth(k, 38, d - 7), mouth(k, long, d - 7), rings(k, threads.map(y => [y - 7, d + 1.4, 14]), THREAD, 16), rings(k, threads.flatMap(y => [[y - 11, d + 1.5, 4], [y + 7, d + 1.5, 4]]), BLACK, 16), studs(k, wide, open.map(([y, q, a, l = q]) => [y, q + 3.4, a, l + 3.4]), shade(BAMBOO, -.4), .3), holes(k, wide, open)),
    hold: side('floor', mouthHole, d, 248, 378, .2),
  };
}
/** A dark vine with two walls of wax at the mouth hole and rings of cowrie shells. */
function tambin() {
  const long = 686, tube = [[0, 25], [420, 29], [600, 33], [640, 35]], wide = table(tube), hide = shade(M.leather, -.14), shell = k => { const o = k.ball(1, M.white, 8); o.scale.set(.0062, .0088, .004); return k.group(o); };
  const shells = [[668, 0, 37], [668, 90, 37], [668, 180, 37], [668, 270, 37], ...[540, 330].flatMap(y => [-60, -20, 20, 60, 180].map(a => [y, a, 38]))];
  return {
    make: k => k.group(lathe(k, tube, hide, { deep: 40, wall: 4 }), mouth(k, 38, 16), lathe(k, [[640, 37], [652, 41], [672, 40], [682, 30], [686, 12]], WAX), lathe(k, [[572, 33], [577, 38], [628, 39], [633, 35]], WAX), k.weld(k.group(...[-1, 1].map(s => k.at(k.turn(k.extrude([[-19, 8], [-13, 25], [-5, 30], [5, 30], [13, 25], [19, 8]].map(p => p.map(mm)), .006, WAX), 0, Math.PI / 2, Math.PI / 2), mm(s * 11.5), mm(602), 0))), shade(WAX, .06)), k.at(k.box(.014, .017, .004, M.hollow), 0, mm(593.5), mm(17.6)), lathe(k, [[522, 33], [526, 37], [554, 37], [558, 34]], shade(M.leather, .08)), lathe(k, [[312, 30], [316, 35], [344, 35], [348, 31]], shade(M.leather, .08)), rings(k, [[348, 32.6, 174]], RED), rings(k, [[400, 33.4, 66]], shade(M.leather, -.26)),
      k.weld(k.group(shells.map(([y, a, q]) => { const o = shell(k); o.rotation.y = a * RAD; o.position.set(mm(Math.sin(a * RAD) * q / 2), mm(y), mm(Math.cos(a * RAD) * q / 2)); return o; })), M.white), holes(k, wide, [222, 180, 138].map(y => [y, 9]))),
    hold: side('stand', 602, 34, 180, 330, .42),
  };
}
/** A bamboo with many bands of thread, ends of bone and a hole with a thin skin between the lips and the fingers. */
function dizi() {
  const long = 673, d = 21, wide = even(d), mouthHole = 520, dark = shade(M.pear, .04), bands = [492, 470, 414, 394, 338, 300, 262, 224, 186, 148, 128, 82, 62, 34, 575, 600, 625, 645];
  return {
    make: k => k.group(lathe(k, [[0, d], [long, d]], dark, { deep: 30, wall: 2.5, sides: 16 }), mouth(k, 28, d - 6), rings(k, [[0, d + 2, 12], [long - 12, d + 2, 12.2]], M.bone, 16), rings(k, [[372, d + 2, 15]], M.brass, 16), rings(k, bands.map(y => [y - 2.5, d + 1.1, 5]), THREAD, 16), holes(k, wide, [[mouthHole, 9.5, 0, 12], ...[356, 319, 281, 243, 205, 167].map(y => [y, 8, 0, 10]), [108, 7, 0, 9], [94, 6, 180], [50, 7, 0, 8]]), studs(k, wide, [[442, 9, 0, 11]], M.white)),
    hold: side('stand', mouthHole, d, 205, 320),
  };
}

// ---- Flutes with a rim of their own ----

/** Nine joints of thin reed. The rim at the lips is a small funnel of black horn. */
function ney() {
  const long = 780, d = 22, wide = even(d), joints = [58, 146, 234, 322, 410, 498, 586, 674];
  return {
    make: k => k.group(lathe(k, [[0, d], [756, d]], BAMBOO, { deep: 30, wall: 3 }), mouth(k, 28, d - 6), k.revolve([[mm(8), mm(750)], [mm(11.6), mm(750)], [mm(11.6), mm(756)], [mm(18), mm(769)], [mm(18.6), mm(774)], [mm(16), mm(779)], [mm(12), mm(780)], [mm(8), mm(764)]], { crease: .5 }, WAX, 16), mouth(k, 765, 16), knots(k, wide, joints, shade(BAMBOO, -.32), 2.4, 4), rings(k, [[738, d + 1.8, 11], [2, d + 1.8, 9]], M.silver), holes(k, wide, [300, 270, 240, 182, 152, 122].map(y => [y, 7]).concat([[388, 7, 172]]))),
    hold: held('sit', { tip: [6, long, -8], ...down(.42, .38), right: [-12, 152, -42], left: [12, 278, -42] }),
  };
}
/** The root end of a bamboo: thick at the foot, with the scars of its roots. A piece of horn makes the edge at the lips. */
function shakuhachi() {
  const long = 545, body = [[0, 53, 25], [20, 54, 19], [44, 46, 11], [80, 41, 3], [104, 39.5, 0], [516, 38, 0]], wide = table(body), bend = table(body, 2), joints = [12, 28, 48, 76, 186, 316, 430], root = shade(BAMBOO, -.2);
  const scars = Array.from({ length: 22 }, (_, i) => { const y = [6, 20, 38, 60][i % 4], a = i * 137.5 * RAD, r = wide(y) / 2; return [mm(Math.sin(a) * r), mm(y), mm(bend(y) + Math.cos(a) * r), a, mm(5.5), mm(5.5), mm(3)]; });
  return {
    make: k => k.group(oval(body.map(([y, d, z]) => [y, d, d, z]), BAMBOO, 18), rim(516, long, 38, 20, BAMBOO, (a, r) => Math.max(0, r * Math.cos(a) - 9.5) * 1.25, [12, 26, 40, 52, 60]), k.at(k.turn(k.box(.011, .009, .0024, WAX), -.9, 0, 0), 0, mm(535.6), mm(14)), k.many(k.cyl(.5, .5, 1, BAMBOO, 18), joints.map(y => [0, mm(y - 1.5), mm(bend(y)), 0, mm(wide(y) + 2.4), mm(3), mm(wide(y) + 2.4)]), shade(BAMBOO, -.26)), k.many(k.ball(.5, root, 6), scars, root), k.at(k.cyl(.0095, .0095, .0005, M.hollow, 12), 0, mm(-.3), mm(25)), holes(k, wide, [[285, 10.5], [229, 10.5], [173, 10.5], [117, 10.5], [322, 10.5, 180]])),
    hold: held('floor', { tip: [0, long, -13], ...down(.5), right: [-12, 146, -52], left: [12, 268, -52] }),
  };
}
/** A thin tube of bamboo. The knot at its upper end has the small hole for the nose. */
function tongali() {
  const long = 575, body = [[0, 21], [560, 18.5]], wide = table(body), rattan = shade(M.cane, -.45);
  return {
    make: k => k.group(lathe(k, [...body, [562, 21], [566, 20], [575, 16]], BAMBOO, { deep: 30, wall: 2, sides: 16 }), mouth(k, 28, 16), mouth(k, long, 5), rings(k, [[544, 20.4, 10], [310, 21, 8], [254, 21.4, 8], [22, 22.2, 12]], rattan, 16), rings(k, [[534, 20, 4], [302, 21, 4], [246, 21.4, 4], [14, 22.2, 4]], BLACK, 16), holes(k, wide, [[214, 7], [168, 7], [122, 7], [287, 7, 180]])),
    hold: held('stand', { tip: [0, long, 0], off: NOSE, ...down(.2, .14), right: [-12, 282, -44], left: [12, 150, -40] }),
  };
}

// ---- Pipes with a double reed ----

/** A reed that is a whole piece of cane, round below and pressed flat above: rows of [height, width, thickness]. */
const duck = (rows, hint = M.cane) => oval(rows, hint, 14);
/** A pipe of apricot wood with a reed that is as wide as two fingers. */
function duduk() {
  const long = 350, wood = shade(M.varnish, .1), body = [[0, 25], [2, 26], [296, 25], [312, 28], [326, 30], [342, 29], [350, 25]], wide = table(body), front = [276, 246, 216, 186, 156, 126, 96, 66];
  return {
    make: k => k.group(lathe(k, body, wood, { deep: 30, wall: 6 }), mouth(k, 28, 13), duck([[346, 13, 13], [362, 15, 15], [388, 19, 13], [412, 24, 8], [436, 28, 4.5], [446, 28.5, 3]]), duck([[392, 25, 16.5], [401, 27, 15]], shade(M.pear, -.12)), k.at(k.box(.021, .0004, .0012, M.hollow), 0, mm(446), 0), holes(k, wide, front.map(y => [y, 8]).concat([[290, 8, 180], [40, 7, 180]]))),
    hold: held('sit', { tip: [0, 440, 0], ...down(.52), right: [-12, 112, -44], left: [12, 234, -44], elbows: [[-1, -.7, 0], [1, -.7, 0]] }),
  };
}
/** Hardly longer than two hands. Bark is wound around the pipe between the holes. */
function hichiriki() {
  const long = 183, body = [[0, 19], [120, 20.5], [183, 24]], wide = table(body), front = [146, 128, 111, 94, 78, 62, 47], bare = shade(M.boxwood, -.34), wraps = [[0, 38], [52, 5], [67, 6], [83, 6], [99, 7], [116, 7], [133, 8], [153, 30.6]];
  return {
    make: k => k.group(lathe(k, body, bare, { deep: 20, wall: 3 }), mouth(k, 18, 12), k.weld(k.group(wraps.map(([y, l]) => lathe(k, [[y, wide(y) + 2], [y + l, wide(y + l) + 2]], BLACK))), BLACK), duck([[180, 13, 13], [188, 13.5, 13.5]], M.white), duck([[186, 12.5, 12.5], [198, 13.5, 11], [208, 15.5, 7.5], [217, 18, 3.4]]), duck([[201, 19, 13], [205, 20, 12]], shade(M.cane, -.2)), k.at(k.box(.013, .0004, .001, M.hollow), 0, mm(217), 0), studs(k, wide, front.map(y => [y, 8.6]), shade(bare, .16), .3), studs(k, wide, front.map(y => [y, 6]).concat([[137, 6, 180], [103, 6, 180]]), M.hollow, .8)),
    hold: held('floor', { tip: [0, 212, 0], ...down(.5), right: [-14, 62, -42], left: [14, 128, -44], elbows: [[-1, -1, 0], [1, -1, 0]] }),
  };
}
/** The reed of the loud oboes: a fan of cane on a thin tube of metal. */
const loudReed = (k, y, wide, long, hint) => k.at(reed(k, wide, long, 3, hint), 0, mm(y), 0);
/** A long black pipe that gets wider all the way, with a bell like a flower. Spare reeds hang from its top. */
function nadaswaram() {
  const body = [[150, 41], [400, 32], [700, 23], [872, 17]], wide = table(body), bell = [[0, 144], [3, 150], [9, 147], [24, 112], [48, 80], [80, 60], [118, 49], [150, 45]], cord = shade(M.brass, .08), ends = [[-13, 800, -40], [0, 782, -46], [13, 806, -38]];
  return {
    make: k => k.group(lathe(k, bell, M.darkVarnish, { deep: 105, wall: 4, sides: 20, crease: .5 }), mouth(k, 104, 44), rings(k, [[116, 54, 5], [142, 52, 12]], shade(M.darkVarnish, -.1), 16), lathe(k, body, M.ebony), rings(k, [[262, 41, 20], [260, 44, 3], [281, 43, 3]], M.brass, 16), lathe(k, [[838, 22], [842, 25], [862, 25], [868, 21]], cord, { sides: 10 }), k.at(k.cyl(.004, .0028, .044, M.brass, 8), 0, .872, 0), loudReed(k, 914, 17, 30), rings(k, [[919, 9, 4]], cord, 8),
      k.weld(k.group(ends.map(([x, y, z]) => k.tube([[0, 846, -11], [x * .5, 838, z * .6], [x, y + 14, z]].map(p => p.map(mm)), .0012, cord, 5, 4))), cord), k.weld(k.group(ends.slice(0, 2).map(p => aim(reed(k, 13, 20, 4), p, [0, -1, 0]))), M.cane), rods(k, [[[13, 822, -38], [13, 758, -40]]], 1.6, M.ivory), holes(k, wide, [745, 695, 645, 595, 545, 495, 445].map(y => [y, 9])), studs(k, wide, [[238, 6], [218, 6, 55], [218, 6, -55], [196, 6], [178, 6, 60]], M.gold)),
    hold: held('stand', { tip: [0, 934, 0], ...down(.66), right: [-12, 520, -46], left: [12, 695, -44] }),
  };
}
/** A cone of wood in a coat of leather with a round bell. The lips lie on a wide disk of brass. */
function algaita() {
  const body = [[0, 60], [4, 64], [34, 62], [58, 52], [84, 38], [112, 28], [150, 24], [392, 20]], wide = table(body), coat = shade(M.leather, -.04);
  return {
    make: k => k.group(lathe(k, body, coat, { deep: 60, wall: 5, sides: 18 }), mouth(k, 59, 30), rings(k, [[126, 29, 8], [318, 25, 9], [386, 23, 9]], shade(coat, -.14)), rods(k, [[[0, 6, -31.6], [0, 58, -26.4]], [[0, 58, -26.4], [0, 112, -14.4]], [[0, 112, -14.4], [0, 386, -10.4]]], 1.3, shade(coat, -.2)), k.at(k.cyl(.0052, .0032, .112, M.brass, 8), 0, .392, 0), k.at(k.cyl(.027, .027, .002, M.brass, 24), 0, .506, 0), rings(k, [[440, 11, 4], [500, 9, 5]], M.brass, 8), loudReed(k, 508, 11, 22), holes(k, wide, [352, 264, 236, 208].map(y => [y, 9]))),
    hold: held('stand', { tip: [0, 511, 0], ...down(.88), right: [-10, 352, -44], left: [12, 236, -46], elbows: [[-1, -.6, 0], [1, -.6, .2]] }),
  };
}
/** A cone of wood with soft waves, a loose bell of thin brass, and a metal tube with two balls and a disk for the lips. */
function suona() {
  const ring = [330, 304, 278, 252, 227, 202, 178], wood = shade(M.rosewood, .1), core = table([[126, 27], [376, 14]]), waves = [[126, 27], ...ring.slice().reverse().flatMap(y => [[y - 12, core(y - 12) + 2.6], [y, core(y) - 1]]), [342, core(342) + 2.6], [360, 17], [376, 17]], wide = table(waves), bell = [[0, 131], [3, 137], [8, 134], [28, 96], [48, 66], [58, 57], [61, 66], [66, 66], [69, 52], [100, 43], [132, 36]];
  return {
    make: k => k.group(lathe(k, waves, wood, { crease: .3 }), lathe(k, bell, shade(M.brass, -.04), { deep: 57, wall: 1.5, sides: 24, crease: .7 }), mouth(k, 56, 48), lathe(k, [[374, 12], [377, 30], [379, 30], [382, 8], [386, 10], [392, 19], [398, 19], [404, 9], [407, 9], [412, 16], [417, 16], [422, 7], [426, 6], [427, 25], [429, 25], [430, 6], [438, 4]], M.brass, { sides: 12, crease: .5 }), loudReed(k, 434, 10, 12), holes(k, wide, ring.map(y => [y, 8]).concat([[316, 8, 180]]))),
    hold: held('stand', { tip: [0, 431, 0], ...down(1.08), right: [-14, 216, -44], left: [14, 304, -42], elbows: [[-1, -.35, 0], [1, -.35, 0]] }),
  };
}

// ---- Trumpets and horns ----

/** A tube along a path, in parts: [[from, to, material, how much thicker], ...]. path: from a height to a point. wide: from a height to the diameter. */
const parts = (list, path, wide, { sides = 14, steps = 120 } = {}) => list.map(([a, b, hint, out = 0]) => { const n = Math.max(1, Math.round((b - a) / steps)), ys = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); return pipe(ys.map(y => path(y).map(mm)), t => mm(wide(a + (b - a) * t) / 2 + out), hint, { sides }); });
/** A trunk that termites made hollow: long, a little crooked and wider toward the ground. The paint is plain bands. */
function yidaki() {
  const long = 1550, wide = table([[0, 112], [40, 102], [300, 88], [900, 68], [1400, 54], [1550, 51]]), path = y => [9 * Math.sin(y / 210), y, 12 * Math.sin(y / 330 + .6) - 7], wood = shade(M.walnut, .14), ocher = { ...M.varnish, tone: .42 }, lip = path(long);
  return {
    make: k => k.group(parts([[2, long, wood]], path, wide, { steps: 70 }), k.at(k.cyl(.043, .043, .001, M.hollow, 14), mm(path(0)[0]), 0, mm(path(0)[2])), parts([[120, 270, ocher, .9], [290, 330, M.white, .9], [350, 390, BLACK, .9], [410, 450, M.white, .9], [470, 620, ocher, .9], [1010, 1050, M.white, .9], [1070, 1160, ocher, .9], [1180, 1220, M.white, .9]], path, wide), k.at(k.ring(.0212, .0062, shade(M.leather, -.2), 14), mm(lip[0]), mm(long - 1), mm(lip[2])), k.at(k.cyl(.0165, .0165, .001, M.hollow, 12), mm(lip[0]), mm(long + .6), mm(lip[2]))),
    hold: held('floor', { tip: [lip[0], long + 3, lip[2]], up: [0, .478, -.878], front: [0, .878, .478], right: [-14, 1130, -62], left: [56, 1240, 6], elbows: [[-1, -.6, 0], [1, -.6, 0]] }),
  };
}
/** One length of bamboo with a hole in the wall of its last knot. The stick is for the side of the tube. */
function vaksin() {
  const long = 1000, d = 62, wide = even(d), green = shade(M.boxwood, .02), stickEnd = [-d / 2 - 4, 560, 6];
  return {
    make: k => { const stick = inHand(k.bar([-150, 470, 44].map(mm), stickEnd.map(mm), .0045, M.maple, 7)); return k.group(lathe(k, [[0, d], [980, d], [986, d + 5], [992, d + 3], [1000, d - 4]], green, { deep: 70, wall: 6, sides: 18 }), mouth(k, 68, d - 14), mouth(k, long, 21), rings(k, [[944, d + 3, 36]], shade(M.leather, -.1), 18), ...[300, 640].map(y => lathe(k, [[y - 7, d], [y - 2, d + 6], [y + 2, d + 6], [y + 6, d]], shade(green, -.12), { sides: 18 })), rings(k, [[180, d + 1.6, 26]], RED, 18), rings(k, [[210, d + 1.6, 26]], M.paint, 18), studs(k, wide, [[566, 9, -88, 26], [545, 7, -74, 16], [592, 7, -98, 14]], shade(green, -.3), .3), stick); },
    hold: held('stand', { tip: [0, long, -8], ...down(.52, .22), right: [-150, 470, 44], left: [14, 850, -62], elbows: [[-1, -.7, -.2], [1, -.7, 0]] }),
  };
}
/** The cup or the plate at the thin end of a long trumpet: from the height y, a disk of the width d. */
const plate = (k, y, d, neck, hint, high = 14) => lathe(k, [[y - high, neck], [y - high * .5, neck + (d - neck) * .4], [y - high * .25, d], [y, d], [y + .2, d - 5], [y - high * .3, neck]], hint, { sides: 18, crease: .5 });
/** The trumpet of the palace: taller than its player, of thin tin, with a small bell. Two tubes slide into each other in the middle. */
function kakaki() {
  const long = 2464, low = [[0, 100], [3, 102], [8, 99], [40, 82], [90, 73], [160, 69], [700, 49], [1232, 33]], tin = M.nickel;
  return {
    make: k => k.group(lathe(k, low, tin, { deep: 150, wall: 1.5, sides: 18 }), mouth(k, 148, 62), lathe(k, [[1190, 27], [2450, 27]], shade(tin, -.05)), rings(k, [[1214, 37, 26]], M.brass), lathe(k, [[1178, 36], [1184, 40], [1192, 36]], shade(tin, -.12)), rings(k, [[1700, 29, 8], [2150, 29, 8], [150, 72, 6], [560, 56, 6]], shade(tin, -.14)), rods(k, [[[0, 92, -36.6], [0, 1180, -17.6]]], .8, shade(tin, -.3)), plate(k, long, 46, 27, M.brass, 26), mouth(k, long - 1, 24)),
    hold: held('stand', { tip: [0, long - 1, 0], off: [0, 0, 5], ...down(1.1), right: [-6, 2380, -44], left: [6, 2095, -48], elbows: [[-1, -.5, 0], [.5, -1, 0]] }),
  };
}
/** The trumpet of weddings: three pieces of brass that plug together with a ball at each joint. It stands on its bell, because its mouthpiece must not lie on the ground. */
function karnay() {
  const long = 1900, bell = [[0, 226], [4, 234], [10, 230], [40, 176], [90, 128], [170, 90], [280, 62], [420, 43], [500, 36]], ball = (k, y) => lathe(k, [[y - 26, 33], [y - 14, 50], [y, 56], [y + 14, 50], [y + 26, 33]], M.gold, { sides: 14, crease: .4 });
  return {
    make: k => k.group(lathe(k, bell, M.brass, { deep: 270, wall: 1.5, sides: 24 }), mouth(k, 268, 58), lathe(k, [[498, 33], [1868, 33]], M.brass), ...[526, 1090, 1650].map(y => ball(k, y)), rings(k, [[568, 36, 5], [580, 36, 3], [1050, 36, 5], [1130, 36, 5], [1610, 36, 5], [1690, 36, 5], [420, 46, 6], [280, 65, 4]], shade(M.brass, -.18)), rings(k, [[1200, 38, 42]], RED), rings(k, [[1194, 40, 6], [1242, 40, 6]], M.gold), plate(k, long, 58, 30, M.gold, 34), mouth(k, long - 2, 30)),
    hold: held('stand', { tip: [0, long - 1, 0], off: [0, -5, 15], ...down(1.4), right: [-6, 1812, -48], left: [6, 1585, -48], elbows: [[-1, -.6, .1], [.6, -1, 0]] }),
  };
}
/** One bright piece of plastic. One arm is enough, so the other one is in the air. */
function vuvuzela() {
  const long = 650, red = { ...M.felt, tone: .62 }, bell = [[0, 108], [5, 116], [14, 119], [24, 116], [55, 92], [90, 73], [165, 50], [305, 32]];
  return {
    make: k => k.group(lathe(k, bell.concat([[430, 23], [433, 27], [437, 23.5], [460, 23.5], [464, 27], [467, 19], [612, 17], [615, 21], [620, 21], [623, 17], [632, 20], [644, 29], [648, 29], [650, 26]]), red, { deep: 170, wall: 2, sides: 22 }), mouth(k, 168, 40), mouth(k, long, 22), k.weld(k.group(...[-1, 1].map(s => k.tube([...bell.slice(4), [425, 23.5]].map(([y, d]) => [mm(s * d / 2), mm(y), 0]), .0012, red, 8, 4))), shade(red, -.2))),
    hold: held('stand', { tip: [0, long - 2, 0], off: [0, 0, 5], ...down(1.22), right: [-8, 560, -42], left: [0, 0, 0], free: [null, [430, 300, -10]], elbows: [[-1, -.8, 0], [1, .2, 0]] }),
  };
}

/** The form for the hands: three meters of hose in a coil, wrapped in bright wool, with a tip of cane and the horn of a cow. */
function trutruka() {
  const R = 150, r = 14, turns = 3, from = 150, c = R + r, yellow = { ...M.brass, tone: .84 }, wool = [RED, yellow, M.paint, M.white], on = a => [R * Math.cos(a * RAD), c + R * Math.sin(a * RAD)], z = t => (t / turns - .5) * 2 * 27, S = on(from), t = [Math.sin(from * RAD), -Math.cos(from * RAD)], go = (s, out = 0, q = z(0)) => [S[0] + t[0] * s - t[1] * out, S[1] + t[1] * s + t[0] * out, q];
  const piece = i => pipe(Array.from({ length: 4 }, (_, j) => { const n = (i + j / 3 * 1.03) / 8; return [...on(from - n * 360), z(n)].map(mm); }), mm(r), wool[i % 4], { sides: 8, ends: false }), horn = smooth([[0, 0], [70, 3], [140, 18], [205, 48], [250, 88]].map(([s, out]) => go(s, out, z(turns)).map(mm)), 9), tie = () => band([...arc([0, 28], 16.2, -90 * RAD, 90 * RAD, 5, [0, 1], [1, 0]).map(([z, x]) => [z, x]), ...arc([0, -28], 16.2, 90 * RAD, 270 * RAD, 5, [0, 1], [1, 0])], -5, 5, M.leather), end = horn.at(-1), look = end.clone().sub(horn.at(-2)).normalize().toArray();
  return {
    make: k => k.group(...wool.map((hint, q) => k.weld(k.group(Array.from({ length: turns * 2 }, (_, i) => piece(i * 4 + q))), hint)), k.weld(k.group(k.bar(go(-62).map(mm), go(4).map(mm), .0135, M.felt, 10)), shade(RED, -.1)), k.bar(go(-158).map(mm), go(-58).map(mm), .0095, CANE, 10), k.bar(go(-158.6).map(mm), go(-157).map(mm), .0065, M.hollow, 8),
      pipe(horn, q => mm(17 + 27 * q ** 1.3), M.bone, { sides: 14 }), pipe(horn.slice(0, 3), mm(22), shade(M.cane, -.3), { sides: 12 }), pipe(horn.slice(-2), q => mm(42.6 + 2 * q), shade(M.iron, .06), { sides: 14 }), k.bar(end.toArray(), end.toArray().map((v, i) => v + look[i] * .001), .037, M.hollow, 14), k.weld(k.group([95, 225, 345].map(a => k.at(k.turn(tie(), 0, 0, a * RAD), ...[...on(a), 0].map(mm)))), shade(M.leather, -.1))),
    hold: held('stand', { tip: go(-150), up: [-.21, .94, .28], front: [-.8, 0, -.6], right: [...on(-45), 0], left: [...on(236), 0], elbows: [[-1, -.8, 0], [1, -.8, 0]] }),
  };
}

// ---- Large things ----

/** The union pipes, built in the place where the player holds them: all points are those of a seated figure. The bag is under the left arm and the bellows is under the right one. */
function uilleannPipes() {
  const wood = M.ebony, bone = M.ivory, hide = shade(M.leather, -.06), velvet = shade(M.paint, -.3);
  // The bag from its back to the neck: [x, y, z of its middle, half width, half height]. The arm lies on its upper edge.
  const sack = [[200, 745, -165, 8, 26], [206, 752, -130, 38, 74], [208, 762, -40, 52, 100], [205, 768, 50, 50, 98], [190, 784, 130, 40, 74], [152, 812, 196, 27, 44], [98, 838, 246, 19, 26], [40, 850, 280, 16, 18], [12, 846, 298, 15, 15]], edge = sack.map(([x, y, z, w, h]) => Array.from({ length: 10 }, (_, j) => { const a = j / 10 * 2 * Math.PI; return [mm(x + Math.cos(a) * w * (1 - .3 * Math.sin(a))), mm(y + Math.sin(a) * h), mm(z)]; }));
  // The stock with its six pipes stands on y = 0 and looks to +z, and then lies down over the right thigh. regulators: [across, length, number of keys]; drones: [across, length].
  const regulators = [[-23, 448, 5], [0, 372, 4], [23, 330, 4]], drones = [[-20, 521], [2, 432], [22, 300]], lay = o => aim(o, [118, 640, 214], [-1, -.17, .07], [-.17, 1, .1]);
  const knob = (k, x, y, z, d) => k.at(lathe(k, [[0, d * .8], [9, d * .7], [18, d * 1.4], [25, d]], bone, { sides: 6, crease: .5 }), mm(x), mm(y), mm(z));
  const set = k => k.group(lathe(k, [[0, 52], [10, 62], [96, 62], [108, 56]], shade(M.rosewood, -.04), { sides: 12 }), rings(k, [[0, 58, 12], [84, 64, 24]], M.brass, 12), k.weld(k.group(regulators.map(([x, l]) => k.at(k.cyl(.0095, .0085, mm(l - 100), wood, 8), mm(x), .1, .014))), wood),
    k.many(k.box(1, 1, 1, M.brass), regulators.flatMap(([x, l, n]) => Array.from({ length: n }, (_, i) => [mm(x), mm(150 + (l - 190) * i / (n - 1)), mm(26), 0, .015, .034, .005])), M.brass), k.weld(k.group(drones.map(([x, l]) => k.at(k.cyl(.0062, .0062, mm(l - 100), wood, 7), mm(x), .1, -.02))), wood), k.weld(k.group(drones.flatMap(([x, l]) => [[l * .45, 52], [l - 70, 58]].map(([y, h]) => k.at(k.cyl(.0078, .0078, mm(h), M.brass, 6), mm(x), mm(y), -.02))), pipe([[-20, 515, -20], ...arc([-31, 521, -20], 11, 0, Math.PI, 5), [-42, 330, -20]].map(p => p.map(mm)), .0055, M.brass, { sides: 6 })), M.brass),
    k.weld(k.group(regulators.map(([x, l]) => knob(k, x, l - 2, 14, 15)), drones.slice(1).map(([x, l]) => knob(k, x, l - 8, -20, 13)), k.at(k.cyl(.03, .03, .005, bone, 12), 0, .108, 0)), bone));
  const chanter = k => { const body = [[16, 27], [40, 23], [270, 17], [300, 21], [330, 21]], wide = table(body); return aim(k.group(lathe(k, body, wood, { sides: 10 }), rings(k, [[0, 30, 17], [292, 24, 9], [328, 25, 12]], bone, 10), lathe(k, [[338, 18], [362, 16]], M.brass, { sides: 8 }), studs(k, wide, [262, 236, 210, 176, 150, 124, 92].map(y => [y, 6]), M.hollow, .5, 3, 6), studs(k, wide, [[193, 8, 78], [165, 8, -72], [108, 9, 70], [74, 10, -40]], M.brass, 4, 5, 6), rods(k, [[[14, 193, 4], [14, 236, 4]], [[-14, 165, 4], [-14, 208, 4]], [[14, 108, 4], [14, 144, 4]]], 1.8, M.brass)), [-56, 492, 322], [66, 354, -24]); };
  // The bellows: two boards like a pear with folds of leather between them. Its nose looks to the front.
  const pear = s => [[-26, 96], [26, 96], [34, 60], [62, 10], [76, -50], [66, -108], [34, -142], [0, -150], [-34, -142], [-66, -108], [-76, -50], [-62, 10], [-34, 60]].map(p => p.map(v => mm(v * s))), board = (k, s, deep, hint) => k.extrude(pear(s), mm(deep), hint), blow = o => aim(o, [-190, 760, -10], [0, -.12, 1], [-1, 0, 0]);
  return {
    make: k => k.group(skin(edge, velvet, { around: true, ends: true, flip: true }), k.bar([12, 846, 298].map(mm), [10, 838, 300].map(mm), .0165, bone, 10), lay(set(k)), pipe(smooth([[192, 716, 96], [176, 672, 168], [148, 646, 206], [114, 639, 215]].map(p => p.map(mm)), 5), t => .046 - .018 * t, velvet, { sides: 10 }), chanter(k),
      blow(k.group(...[-1, 1].map(s => k.at(board(k, 1, 8, shade(M.walnut, .16)), 0, 0, mm(s * 21))), ...[-1, 0, 1].map(s => k.at(board(k, .95 + (s ? 0 : .04), 11, hide), 0, 0, mm(s * 11))), k.at(k.turn(k.cyl(.014, .014, .003, M.hollow, 12), Math.PI / 2, 0, 0), 0, mm(-40), mm(25)))), k.tube([[-186, 750, 82], [-150, 742, 146], [-40, 735, 178], [90, 735, 168], [178, 742, 118]].map(p => p.map(mm)), .0095, M.brass, 10, 5), skin([[153, 768], [153, 792], [150, 792], [150, 768]].map(([r, y]) => Array.from({ length: 12 }, (_, i) => { const a = i / 6 * Math.PI; return [mm(Math.sin(a) * r), mm(y), mm(Math.cos(a) * (r - 17))]; })), hide, { around: true, flip: true })),
    hold: { how: 'sit', turn: [0, 0, 0], at: [0, 0, 0], hands: [[-.052, .632, .272], [.004, .738, .262]], elbows: [[-1, .1, -.3], [1, .1, -.3]] },
  };
}

/** Two horns of the same size side by side, as monks play them. They are longer than a car, so they rest on a stand near the bell and on a second one near the lips. The player is at the first horn. A second one belongs to it like a stick to a drum, so nobody stands there when nobody plays. */
function dungchen() {
  const arms = { hands: [[-.004, 1.424, .47], [.006, 1.484, .234]], elbows: [[-.5, -1, 0], [.5, -1, 0]] };
  const long = 4500, dip = .252, flat = Math.sqrt(1 - dip * dip), lips = [0, 1555, 127], next = 580, on = s => [lips[1] - dip * s, lips[2] + flat * s], up = [0, dip, -flat], red = { ...M.felt, tone: .5 };
  const rolled = (y, d, l) => [[y, d], [y + 9, d + 34], [y + 22, d + 34], [y + 34, d + 6], [y + l - 8, d + 3], [y + l, d - 4]];
  const horn = k => k.group(lathe(k, [[0, 292], [4, 302], [14, 298], [50, 246], [120, 196], [230, 160], [420, 138], [1430, 104]], M.copper, { deep: 235, wall: 2, sides: 12 }), mouth(k, 232, 150), lathe(k, [[1420, 88], [2930, 64]], M.copper, { sides: 10 }), lathe(k, [[2920, 52], [4478, 27]], M.copper, { sides: 8 }), ...[rolled(250, 164, 70), rolled(1390, 116, 110), rolled(2890, 76, 90)].map(p => lathe(k, p, M.brass, { sides: 8, crease: .5 })), lathe(k, [[4430, 32], [4487, 32], [4490, 76], [4500, 76]], M.brass, { sides: 10, crease: .4 }), mouth(k, 4500, 22));
  /** A stand under both horns at a distance from the lips: two posts with feet, a rail, and pegs that keep the horns apart. thick: the horn there. */
  const stand = (k, s, thick) => { const [y, z] = on(s), top = y - thick / 2 / flat - 3, ends = [-170, next + 170], box = (w, h, d, x, y0, hint) => k.at(k.box(mm(w), mm(h), mm(d), hint), mm(x), mm(y0), mm(z)); return [k.weld(k.group(box(next + 410, 46, 60, next / 2, top - 46), ...ends.flatMap(x => [box(52, top + 20, 52, x, 0), box(70, 44, 380, x, 0)]), box(next + 300, 36, 30, next / 2, top * .4)), red), k.weld(k.group(...ends.map(x => k.at(k.ball(.038, M.gold, 8), mm(x), mm(top + 42), mm(z))), ...[0, next].flatMap(x => [-1, 1].map(q => box(18, 74, 40, x + q * (thick / 2 + 14), top)))), M.gold)]; };
  return {
    make: k => k.group(...[0, next].map(x => { const [y, z] = on(long); return aim(horn(k), [x, y, z], up); }), ...stand(k, 4180, 176), ...stand(k, 1130, 48), inHand(k.at(person('stand', arms), mm(next), 0, 0))),
    hold: { how: 'stand', turn: [0, 0, 0], at: [0, 0, 0], ...arms },
  };
}
/** Ten of the seventy meters of steps at the shore, cut open: a wide tube begins in the water, gets narrow below the stone and leads to a pipe of steel. Nobody plays it but the sea. All measures here are meters. */
function seaOrgan() {
  const rise = .36, deep = .56, steps = 5, deck = .6 + rise * steps, face = .3, cut = 1.7, flight = Array.from({ length: steps }, (_, i) => [[-face - deep * i, deck - rise * i], [-face - deep * i, deck - rise * (i + 1)]]).flat(), front = flight.at(-1)[0] - deep, side = [[3, 0], [3, deck], ...flight, [front, flight.at(-1)[1]], [front, 0]], tunnel = [[.6, .5], [2.2, .5], [2.2, 2], [.6, 2]];
  // The section is drawn with the sea at -x and is then turned, so that the sea is in front.
  const along = (k, pts, from, to, hint, gaps) => k.at(k.turn(k.extrude(pts, to - from, hint, gaps), 0, Math.PI / 2, 0), (from + to) / 2, 0, 0), stone = shade(M.ivory, -.05), sea = { ...M.paint, tone: .5 }, z = -front;
  const pipeAt = (k, x, l) => k.group(pipe(smooth([[x, .4, z + .16], [x, .43, z - .5], [x, .62, z - 1.3], [x, .74, z - 2.2], [x, .76, -.2], [x, .78, -.86], [x, .9, -1.16], [x, 1.02, -1.2]], 18), t => .19 - .13 * Math.min(1, t * 1.25), M.plastic, { sides: 9 }), k.at(k.cyl(.12, .12, .001, M.hollow, 12).rotateX(Math.PI / 2), x, .4, z + .162), k.at(k.box(.19, l, .19, M.steel), x, 1, -1.2), k.at(k.box(.13, .05, .01, M.hollow), x, 1.14, -1.106), k.at(k.turn(k.box(.13, .09, .012, shade(M.steel, -.2)), -.18, 0, 0), x, 1.19, -1.1), k.at(k.box(.3, .5, .4, M.grey), x, .1, -1.2));
  const body = [[0, .2], [.03, .21], [.24, .148], [.5, .145], [.56, .125], [.6, .085], [.62, .047], [.72, .045]], who = (k, x, step) => k.at(k.group(k.revolve([[0, 0], ...body.map(([y, r]) => [r, y]), [0, .72]], { crease: .3 }, shade(M.walnut, -.06), 12), k.at(k.ball(.112, M.maple, 14), 0, .8, .01)), x, deck - rise * step, face + deep * (step - .45));
  return {
    make: k => k.group(along(k, side, -5, cut, stone, [tunnel]), k.at(k.turn(k.extrude(side.map(([x, y]) => [x * .985, y * .985]), .02, M.grey, [tunnel]), 0, Math.PI / 2, 0), cut + .006, 0, 0), k.at(k.box(.02, 1.5, 1.6, { tone: .16 }), cut - .5, .5, -1.4), k.at(k.box(5 - cut, .1, 3 + z, M.lightGrey), (5 + cut) / 2, 0, (z - 3) / 2), k.at(k.box(5 - cut, deck, .12, M.lightGrey), (5 + cut) / 2, 0, -2.94), k.at(k.box(10, .44, 1.5, sea), 0, 0, z + .752), k.many(k.box(1, .02, .05, M.white), [[-3.6, .3, 1.7], [-1.2, .75, 2.3], [2.2, .5, 1.5], [3.9, 1, 1.2], [-4, 1.15, 1.1], [.6, 1.2, 1.4]].map(([x, d, w]) => [x, .435, z + d, 0, w, 1, 1]), shade(sea, .3)),
      k.many(k.cyl(.045, .045, .012, M.hollow, 8).rotateX(Math.PI / 2), [0, 1].flatMap(i => Array.from({ length: 10 }, (_, j) => [-4.6 + j * .64, deck - rise * (i + .5), face + deep * i + .001])), M.hollow), k.many(k.cyl(.09, .09, .012, M.hollow, 10), [-4.2, -2.7, -1.2, .3].map(x => [x, deck - .006, -.9]), M.hollow), pipeAt(k, 2.6, 1.15), pipeAt(k, 4.1, .74), who(k, -2.4, 3)),
    hold: { how: 'none' },
  };
}

const list = {
  quena: quena(), siku: siku(), tarka: tarka(), 'gaita-colombiana': gaita(), putorino: putorino(), 'ohe-hano-ihu': oheHanoIhu(), 'are-are-panpipes': areArePanpipes(), 'native-american-flute': nativeAmericanFlute(),
  'uilleann-pipes': moved([20, -489, -90], uilleannPipes()), fujara: fujara(), 'sea-organ': seaOrgan(),
  bansuri: bansuri(), nadaswaram: nadaswaram(), algaita: algaita(), tambin: tambin(), ney: ney(), duduk: duduk(), dizi: dizi(), suona: suona(), shakuhachi: shakuhachi(), hichiriki: hichiriki(), tongali: tongali(),
  trutruka: trutruka(), vaksin: vaksin(), didgeridoo: yidaki(), dungchen: moved([-290, 0, -2300], dungchen()), kakaki: kakaki(), karnay: karnay(), vuvuzela: vuvuzela(),
};
export default list;
