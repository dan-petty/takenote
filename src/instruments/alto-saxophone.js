// Alto saxophone in E-flat.
// The curves, the places of the holes, pads and touches are read from photographs of two current models, one of them seen straight from the side, in units of about a millimeter. S makes them true: an alto in the Victoria and Albert Museum (O1781871) has a body of 572 mm and a neck of 165 mm. The largest pad is then 5 cm wide, as in the guide of Yamaha.
// Which touch lies where: the labeled photographs of the fingering scheme for the saxophone in the Woodwind Fingering Guide.
// Fingerings: Woodwind Fingering Guide (wfg.woodwind.org), and the charts of the University of New South Wales.
import * as T from 'three';
import { M } from '../core/materials.js';
import { C_AIR, hz, midi, pretty } from '../core/music.js';
import { any, fingering, firstOpen, horn, keywork, mouthpiece, works } from './build/single-reeds.js';

export const meta = {
  id: 'alto-saxophone', name: 'Alto saxophone',
  caption: 'The alto saxophone in its parts. Press a key or a letter: the pads move, and the air in the tube shows its wave.',
  view: { target: [0, .34, 0], height: .76 },
};
/** In sounding pitch, nine half steps below the written notes. l: the table of the left little finger, p: palm keys, s: side keys. */
const press = fingering(`
49:123456 lBb C:1; 50:123456 lB C:1; 51:123456 C:1; 52:123456 lC# C:1; 53:123456:1; 54:123456 Eb:1; 55:12345:1; 56:1234:1; 57:1235:1; 58:123:1; 59:123 lG#:1; 60:12:1; 61:12 sBb:1; 62:1:1; 63:2:1; 64:-:1
65:123456 oct:2; 66:123456 oct Eb:2; 67:12345 oct:2; 68:1234 oct:2; 69:1235 oct:2; 70:123 oct:2; 71:123 oct lG#:2; 72:12 oct:2; 73:12 oct sBb:2; 74:1 oct:2; 75:2 oct:2; 76:- oct:2; 77:- oct pD:2; 78:- oct pD pEb:2; 79:- oct pD pEb sE:2; 80:- oct pD pEb pF sE:2; 81:- oct pD pEb pF sE sF#:2`);
const S = 1.08, MOUTH = 87, LONG = 453, FRONT = 50, RAD = Math.PI / 180, RK = 42, SPIN = 22 * RAD, R = u => 11.5 + .0262 * u; // the straight cone, the direction of its holes seen from the bell, the circle of the long rods, a turn toward the reader so that the bell keys show
const LOWVENT = keys => keys.has('oct') && keys.has('3'), TOPVENT = keys => keys.has('oct') && !keys.has('3');
/** The holes from the neck to the bell. u: distance from the top of the body, for the last ones a share of the bow or the bell. */
const HOLES = [
  { u: 33, a: 5, r: 7, opens: any('sF#') }, { u: 42, a: -150, r: 3.6, opens: LOWVENT, vent: true }, { u: 56, a: 82, r: 7.5, opens: any('pF') }, { u: 61, a: 3, r: 7.7, opens: any('sE') }, { u: 79, a: 103, r: 7.8, opens: any('pEb') }, { u: 96, a: 116, r: 8, opens: any('pD') },
  { u: 103, a: 5, r: 7.2, shuts: any('1', '2') }, { u: 134, a: 0, r: 13, shuts: any('1') }, { u: 150, a: -140, r: 9.6, opens: any('sC') }, { u: 160.5, a: 0, r: 11.4, shuts: any('2') }, { u: 193, a: 0, r: 12.6, shuts: any('2') }, { u: 205, a: -140, r: 10.4, opens: any('sBb') },
  { u: 226, a: 0, r: 13.2, shuts: any('3') }, { u: 263, a: 0, r: 14, opens: any('lG#') }, { u: 301, a: 0, r: 14.6, shuts: any('4', '5', '6') }, { u: 331, a: -174, r: 11.6, opens: any('tF#') }, { u: 336, a: 0, r: 15.6, shuts: any('4') }, { u: 383, a: 0, r: 16.8, shuts: any('5') }, { u: 429, a: 0, r: 17.4, shuts: any('6') },
  { on: 'Bow', u: .14, r: 17, opens: any('Eb') }, { on: 'Bow', u: .5, r: 17.6, shuts: any('C') }, { on: 'Bow', u: .83, r: 17.6, opens: any('lC#') }, { on: 'Bell', u: .13, r: 22.6, shuts: any('lB', 'lBb') }, { on: 'Bell', u: .42, r: 23, shuts: any('lBb') },
];

export default k => {
  const { group, at, turn, weld, box, ring, bar, cyl, tube } = k, mm = v => v / 1000, Y = 77, brass = M.brass, steel = M.nickel;
  /** A place for a set of keys: front: the direction of its angle 0, in degrees from the bell toward the listener; x, y: where its u is 0, y from the lower end of the body. */
  const frame = (front, x, y) => (...o) => at(turn(group(o.flat(2)), 0, -front * RAD, -Math.PI / 2), mm(x), mm(Y + y), 0), onBody = frame(FRONT, 0, LONG), onBell = frame(90, 82, 0), onBow = frame(90, 24, -45);
  const w = works(k, R, brass, 10), b = works(k, 28.6, brass, 10), c = works(k, 26, brass, 10), { turned, hoop, rod, P, set, axle } = w, { post } = works(k, R, brass, 8), keys = keywork(k), lever = (pts, o) => w.lever(pts, { steps: 3, sides: 8, ...o });
  const SEAT = 2.6, TOP = SEAT + 4.7, cup = (o, q = w) => q.cup(o.u, o.a, o.r, SEAT), pad = (o, q = w) => q.pad(o.u, o.a, o.r, SEAT, M.leather), find = u => HOLES.find(o => o.u === u && !o.on), line = (a, h) => [P(0, a, h), P(LONG, a, h)];
  const drill = (q, list) => [weld(group(list.map(o => q.seat(o.u, o.a, o.r * .86, SEAT, brass))), brass), weld(group(list.map(o => q.hole(o.u, o.a, o.r * .76, SEAT + .05))), M.hollow)];
  const put = (part, o) => keys.put(part, { w, lift: 3.2, padsIn: 'pads', ...o }), pearl = (u, a, h, q) => [set(cyl(mm(q + 1), mm(q + 1), mm(2.2), brass, 20), u, a, h), set(cyl(mm(q), mm(q), mm(.7), M.pearl, 20), u, a, h + 2)];
  /** The same key once more for a piece of another material, such as a pearl under the finger. */
  const inlay = (part, o, pieces, hint) => put(part, { ...o, id: null, when: o.when || any(o.id), pads: [], tip: null, metal: [weld(group(pieces), hint)] });

  // The tube: neck, straight cone, bow and bell. All of it widens.
  const neckLine = [[0, 455], [-1, 468], [-6, 485], [-16.5, 500], [-33, 511], [-56, 518], [-94, 528], [-112, 533]], neck = horn(k, neckLine.map(([x, y]) => [x, Y + y, 0]), [[0, 11.2], [31, 10.8], [50, 10.2], [69, 9.4], [93, 8.3], [132, 6.7], [152, 6.5]], brass, { steps: 26, sides: 22, wall: 0 });
  const bow = horn(k, [[0, 0], [.4, -9], [4, -23], [13, -37], [27, -46.4], [44, -49], [60.5, -42.6], [73, -28], [80, -10], [81, 0]].map(([x, y]) => [x, Y + y, 0]), [[0, R(LONG)], [60, 25.4], [130, 27], [160, 27.6]], brass, { steps: 26, sides: 30, wall: 0 });
  const bell = horn(k, [[81, 0], [82, 30], [83, 63], [84, 102], [88, 136], [96, 163], [112, 190]].map(([x, y]) => [x, Y + y, 0]), [[0, 27.6], [60, 28.6], [100, 30.2], [137, 33.6], [160, 38.6], [178, 45.6], [189, 52], [195, 56]], brass, { steps: 30, sides: 40, wall: 0 });
  const [near, far] = bell.line.slice(-2), rim = at(turn(ring(mm(bell.r(bell.long) - .4), mm(1.5), brass, 44), 0, 0, -Math.atan2(far[0] - near[0], far[1] - near[1])), ...far);
  const lean = 16 * RAD, shank = [-93.4, 528], mouthAt = [shank[0] - MOUTH / S * Math.cos(lean), shank[1] + MOUTH / S * Math.sin(lean)], face = ([x, y], q, ...o) => at(turn(group(o), 0, 0, -lean), mm(x) * q, mm(Y + y) * q, 0);
  const mouth = mouthpiece(k, { L: MOUTH, r0: 9.4, r1: 13, beak: 42, table: 10, drop: 2.4, reed: { L: 72, w: 15.8, t: 2.9, cut: 31 }, ligature: { from: 37, to: 63, wide: 6 }, metal: brass, end: at(turn(cyl(mm(7.8), mm(7.8), mm(.3), M.hollow, 28), 0, 0, -Math.PI / 2), mm(MOUTH), 0, 0) }), strip = group(mouth.reed); strip.position.set(mouth.pivot, 0, 0); mouth.reed.position.set(-mouth.pivot, 0, 0);
  const vent = [-52, 526.6], neckNode = group(neck.node, face(shank, 1, turned([[-18, 6.4], [-18, 7.4], [8, 7.6], [8, 6.6]], M.cork, 28), hoop(8, 10, 6.8, 7.9, brass, 28)), onBody(hoop(-4, 0, 11, 13.2, steel), hoop(0, 22, 10.6, 11.3, steel, 32)), at(turn(cyl(mm(2.6), mm(2.2), mm(4), brass, 16), 0, 0, -.25), mm(vent[0] - .8), mm(Y + vent[1] - 3.4), 0));

  // Keys for the left hand. The pads lie in a row on the front, and all rods run beside them.
  const stack = (part, a, h) => (o, pads, { rods, arms = [], pearls } = {}) => {
    const all = pads.map(find), own = { ...o, axis: line(a, h), up: [all[0].u, 0], open: true }, arm = all.map(q => lever([[q.u, a, h + .2, 4.4], [q.u, a * .62, h + 1.6, 3.6], [q.u, a * .2, TOP + .4, 3], [q.u, -Math.sign(a) * 5, TOP - .3, 1.8]], { steps: 2 }));
    put(part, { ...own, pads: all.map(q => pad(q)), tip: pearls && w.dot(pearls[0], pearls[1], pearls[3] - .6, pearls[2] + 3), metal: [...all.map(q => cup(q)), ...rods.map(([u0, u1]) => rod(u0, u1, a, h)), ...arm, ...arms] });
    if (pearls) { const [base, top] = pearl(...pearls); inlay(part, own, [top], M.pearl); inlay(part, own, [base], brass); }
  };
  const left = stack('Left hand keys', -50, 7), right = stack('Right hand keys', 55, 8), LEFT = -50;
  left({ when: any('1', '2') }, [103], { rods: [[97, 119]] });
  left({ id: '1' }, [134], { rods: [[121, 147]], arms: [lever([[137, LEFT, 7.2, 4], [137, -20, 9.4, 3.4], [137, 8, 9.2, 3.4], [137, 32, 11.4, 5]])], pearls: [137, 36, 12, 7] });
  left({ when: any('2') }, [160.5], { rods: [[150, 164]], arms: [lever([[156, -6, TOP, 2], [154, 14, 9, 2.6], [152.5, 32, 11, 4]])], pearls: [152.5, 36, 11.6, 4.6] });
  left({ id: '2' }, [193], { rods: [[166, 200]], arms: [lever([[169, LEFT, 7.2, 4], [169, -20, 9, 3.4], [169, 8, 8.6, 3.4], [169, 32, 11.4, 5]])], pearls: [169, 36, 12, 7] });
  left({ id: '3' }, [226], { rods: [[202, 236]], arms: [lever([[208, LEFT, 7.2, 4], [207, -26, 8.8, 3.4], [203, 8, 8.4, 3.4], [194, 34, 12, 3.8], [188, 44, 13, 5]])], pearls: [187, 46, 13.4, 7] });

  // The front key for high F lies above the first pearl. The fingerings here do not use it.
  put('Left hand keys', { id: 'fF', axis: line(LEFT, 7), up: [108, 34], metal: [rod(39, 93, LEFT, 7), lever([[88, LEFT, 7.2, 4], [88, -22, 11, 3.2], [91, 4, 13.4, 3.2], [99, 26, 14.6, 4.6], [108, 34, 14, 7.4], [116, 36, 13.4, 8.6], [122, 36, 13, 6.4]])] });

  const palm = (id, u, [m, am, hm], path) => { const o = find(u), end = path.at(-2); put('Palm keys', { id, axis: [P(m, am - 12, hm), P(m, am + 12, hm)], up: [u, o.a], pads: [pad(o)], tip: w.dot(end[0], end[1], 4, end[2] + 1.4), metal: [cup(o), axle(m, am, 18, hm, 1.6), lever([[u, o.a, TOP - .2, 2], [u + 6, o.a - 3, TOP + .6, 3.4], ...path], { hint: brass })] }); };
  palm('pF', 56, [84, 64, 8], [[84, 64, 9.6, 4.6], [100, 57, 14, 5], [120, 53, 18.4, 5.4], [138, 50, 23, 8], [150, 48, 25, 12], [164, 47, 22, 9]]);
  palm('pEb', 79, [101, 86, 8.4], [[101, 86, 10, 4.6], [109, 78, 14.6, 6], [119, 71, 18, 11.4], [131, 68, 16.6, 9]]);
  palm('pD', 96, [120, 98, 8.6], [[120, 98, 10.4, 4.6], [129, 92, 17, 6], [138, 87, 23, 11.6], [151, 85, 22, 9]]);

  // The table of the left little finger, and its rods down to the bow and the bell. They run straight down at the same distance from the middle of the body.
  const away = u => RK - R(u), long = a => [P(200, a, away(200)), P(500, a, away(500))], ROD = { 'lG#': 24, lB: 38, 'lC#': 48, lBb: 58 };
  const table = (id, u, a, wide, tall, u1, rise, round = [false, false]) => { const e = ROD[id], h = away(u), o = { id, axis: long(e), up: [u, a + 16], lift: -3 }; put('Table keys', { ...o, tip: w.dot(u, a, 4, h + rise + 1.4), metal: [bar(P(u - 3, e, away(u - 3)), P(u1, e, away(u1)), mm(1.7), brass, 10), lever([[u, e, h, 5], [u, (e * 2 + a) / 3, h + rise - 1, 5], [u, a, h + rise - .6, tall * .6]]), lever([[u, a - wide / 2, h + rise, tall], [u, a, h + rise + .6, tall], [u, a + wide / 2, h + rise, tall]], { round })] }); return o; };
  const roller = (part, o, u, a, h, wide, q = w) => inlay(part, o, [bar(q.P(u, a - wide / 2, h), q.P(u, a + wide / 2, h), mm(1.9), M.black, 12)], M.black);
  table('lG#', 204, 54, 35, 14, 270, 4.4, [true, true]); const bn = table('lB', 219.5, 45, 17, 13, 432, 4), cs = table('lC#', 219.5, 64.5, 17, 13, 470, 4), bb = table('lBb', 236, 54, 35, 12, 376, 4.6, [true, true]);
  roller('Table keys', bn, 227, 45, away(227) + 4, 14); roller('Table keys', cs, 227, 64.5, away(227) + 4, 14); roller('Table keys', bb, 230, 54, away(230) + 4.6, 31);
  { const o = find(263), e = ROD['lG#']; put('Table keys', { when: any('lG#'), axis: long(e), up: [263, 0], pads: [pad(o)], metal: [cup(o), lever([[263, e, away(263), 5], [263, 20, 15, 4], [263, 10, 9, 3], [263, -4, TOP - .3, 1.8]])] }); }

  // Cups on the bell and the bow: arms from the same rods, given in the frame of the bell.
  const seen = (f, x0, R0, Rf) => { const x = f * Math.cos(Rf) - x0, z = f * Math.sin(Rf); return [((450 - Math.atan2(z, x) / RAD) % 360 + 180) % 360 - 180, Math.hypot(x, z) - R0]; };
  const BELL = { lC: { u: 31, a: -22, r: 17.6 }, lB: { u: -27, a: -21, r: 22.6 }, lBb: { u: -83, a: -19, r: 23 } };
  /** from: where the arm leaves its rod. It passes between the other rods and the bell, climbs over the edge of the cup and ends in its middle. */
  const low = (id, o, when, from, open) => {
    const [a, h] = seen(RK, 82, b.r(), (FRONT - ROD[id]) * RAD), top = b.r() + TOP, edge = Math.atan(o.r / top), over = f => [o.a - edge * f / RAD, top / Math.cos(edge * f) - b.r() + .5], go = f => from + (o.u - from) * f, [a1, h1] = over(1.12), [a2, h2] = over(.55);
    keys.put('Bell keys', { w: b, when, axis: [b.P(-100, a, h), b.P(60, a, h)], up: [o.u, o.a], lift: open ? 5 : 3.6, open, pads: [pad(o, b)], padsIn: 'bell pads', metal: [cup(o, b), b.lever([[from, a, h, 6], [go(.05), a + 1, h - 4, 5], [go(.2), -71, 9.4, 4.6], [go(.5), a1, h1, 4.4], [go(.75), a2, h2, 3.6], [o.u, o.a + 3, TOP - .2, 1.8]], { steps: 3, sides: 8 })] });
  };
  low('lC#', BELL.lC, any('lC#'), 12, false); low('lB', BELL.lB, any('lB', 'lBb'), -23, true); low('lBb', BELL.lBb, any('lBb'), -78, true);

  // Keys for the right hand.
  right({ when: any('4', '5', '6') }, [301], { rods: [[292, 322]] });
  right({ id: '4' }, [336], { rods: [[324, 364]], arms: [lever([[358, 55, 8.2, 4.4], [358, 34, 9.6, 3.6], [358, 6, 8, 4.6]])], pearls: [358, 0, 7.6, 7] });
  right({ id: '5' }, [383], { rods: [[366, 397]], pearls: [389, -2, TOP - .6, 7] }); right({ id: '6' }, [429], { rods: [[399, 443]], arms: [lever([[419, 55, 8.2, 4.4], [419, 34, 10, 3.6], [419, 6, 9, 4.6]])], pearls: [419, 0, 8.4, 7] });
  const side = (id, u, a, tu, ta, roll = 40, h = 6, half = 9.6) => { const o = find(u), mid = (a + o.a) / 2; put('Side keys', { id, axis: line(a, h), up: [u, o.a], pads: [pad(o)], tip: w.dot(tu, ta, 3.8, 12), metal: [cup(o), rod(u - 7, tu + 6, a, h), lever([[u, a, h + .2, 4], [u, mid, 7.6, 3.4], [u, o.a, TOP - .2, 1.8]], { steps: 2 }), lever([[tu, a, h + .2, 4.4], [tu, (a + ta) / 2, 9, 4], [tu, ta, 9.6, 5]], { steps: 2 }), lever([[tu - half, ta, 9.4, 6, 2.2, roll], [tu - half + 2.4, ta, 10, 9.6, 2.4, roll], [tu + half - 2.4, ta, 10, 9.6, 2.4, roll], [tu + half, ta, 9.4, 6, 2.2, roll]], { round: [false, false] })] }); };
  side('sF#', 33, -84, 375, -62, 0, 6, 15); side('sE', 61, -70, 311, -122); side('sC', 150, -98, 332, -123); side('sBb', 205, -111, 353, -124);

  // The trill key for F sharp: its hole lies at the back.
  { const o = find(331), t = { id: 'tF#', axis: line(-126, 5), up: [331, o.a] }; put('Side keys', { ...t, pads: [pad(o)], metal: [cup(o), rod(318, 405, -126, 5), lever([[331, -126, 5.2, 4], [331, -150, 7.8, 3.4], [331, o.a, TOP - .2, 1.8]]), lever([[401, -126, 5.2, 4.2], [401, -94, 8.4, 3.6], [401, -62, 7.4, 5]])] }); const [base, top] = pearl(401, -58, 7.4, 6); inlay('Side keys', t, [top], M.pearl); inlay('Side keys', t, [base], brass); }

  const EB = { u: 470, a: -169, r: 17 }, C = { u: 0, a: 0, r: 17.6 }, wide = 33.5, small = (id, a, u, u1, s) => { const h = u => wide - R(Math.min(u, LONG)), o = { id, axis: [P(400, a, h(400)), P(LONG, a, h(LONG))], up: [u, -56], lift: -3 }, H = h(u); put('Low keys', { ...o, tip: w.dot(u, -62, 4, H + 6), metal: [bar(P(u - 8, a, h(u - 8)), P(u1, a, h(u1)), mm(1.8), brass, 10), lever([[u, a, H, 7], [u, -86, H + 3, 13]]), lever([[u - s * 9, -64, H + 2.4, 13], [u - s * 6.6, -64, H + 3.4, 23], [u - s * 2, -64, H + 4, 30], [u + s * 5.6, -64, H + 4, 32]], { round: [false, false] })] }); return o; };
  const eb = small('Eb', -110, 424, 480, 1), cc = small('C', -97, 442, 460, -1); roller('Low keys', eb, 431, -64, wide - R(431) + 4, 31); roller('Low keys', cc, 435, -64, wide - R(435) + 4, 31);
  put('Low keys', { when: any('Eb'), axis: eb.axis, up: [EB.u, EB.a], pads: [pad(EB)], padsIn: 'bow pads', metal: [cup(EB), lever([[EB.u, -110, wide - R(LONG), 5], [EB.u, -138, 9, 4], [EB.u, EB.a, TOP - .2, 1.8]])] });
  { const [a, h] = seen(wide, 24, c.r(), (FRONT + 97) * RAD); keys.put('low C', { w: c, when: any('C'), axis: [c.P(-60, a, h), c.P(0, a, h)], up: [0, 0], lift: 4.6, open: true, pads: [pad(C, c)], padsIn: 'low C pad', metal: [cup(C, c), c.lever([[-46, a, h, 6], [-36, -58, 20, 5], [-20, -36, 13, 4.4], [-7, -12, TOP + 1, 3.4], [2, 3, TOP - .2, 1.8]], { steps: 4 })] }); }

  // The octave key: a touch for the left thumb, and two vents that the third finger chooses between.
  put('octave', { id: 'oct', axis: line(163, 7), up: [112, -146], lift: -2.4, tip: w.dot(112, 214, 4, 12), metal: [rod(60, 106, 163, 7), lever([[100, 163, 7.2, 5], [97, 178, 9.6, 6], [101, 196, 10.6, 8], [111, 212, 10.4, 10], [123, 217, 8.6, 6]]), lever([[65, 163, 7.2, 4], [65, 196, 9.4, 3.2], [65, 226, 9.4, 3]])] });
  put('octave', { when: any('oct'), axis: line(-130, 7), up: [112, -165], lift: -2.4, metal: [rod(-9, 92, -130, 7)] });
  put('octave', { when: LOWVENT, axis: line(-130, 7), up: [42, -150], lift: 2, pads: [w.pad(42, -150, 3.6, SEAT, M.leather)], metal: [w.cup(42, -150, 3.6, SEAT), lever([[46, -130, 7.4, 3.4], [44, -142, 7.8, 3], [42, -150, TOP - .2, 1.8]])] });
  const n = works(k, 0, brass, 8), p3 = ([x, y, z = 0]) => [mm(x), mm(Y + y), mm(z)], onVent = m => at(turn(group(m), 0, 0, -.25), ...p3(vent)), half = [[8, 492, 0], [13, 484, 8], [9, 472, 15], [-5, 465, 15.6], [-17, 463, 9], [-21, 462.5, 0]];
  keys.put('neck key', { w: { V: () => new T.Vector3(...p3([-52, 528])) }, when: TOPVENT, axis: [p3([-12, 512, -6]), p3([-12, 512, 6])], up: [0, 0], lift: 3, padsIn: 'neck key', pads: [onVent(n.pad(0, 0, 4.4, 0, M.leather))], metal: [tube([[-52, 531], [-38, 527.4], [-22, 520], [-12, 512], [-1, 502], [8, 492]].map(p3), mm(1.7), brass, 20, 8), tube([...half, ...half.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z])].map(p3), mm(1.5), brass, 40, 8), bar(p3([-12, 512, -5]), p3([-12, 512, 5]), mm(2.2), brass, 12), onVent(n.cup(0, 0, 4.4, 0))] });

  // Body, bow and bell with the seats of the pads, the posts and the guards.
  const holes = HOLES.filter(o => !o.on), posts = weld(group([[36, -50], [95, -50], [148, -50], [240, -50], [288, 55, 8], [323, 55, 8], [365, 55, 8], [398, 55, 8], [446, 55, 8], [24, -84, 6], [388, -84, 6], [52, -70, 6], [319, -70, 6], [141, -98, 6], [341, -98, 6], [196, -111, 6], [362, -111, 6], [28, -130], [88, -130], [57, 163], [109, 163], [315, -126, 5], [408, -126, 5]].map(([u, a, h = 7]) => post(u, a, h, 2.4)), [215, 300, 368, 440].flatMap((u, i) => [post(u, 42, away(u) - 3, 2.2), bar(P(u, 22, away(u) - 3.2), P(u, 60, away(u) - 3.2), mm(1.5), brass, 8)]), post(414, -104, wide - R(414), 2.4), post(449, -104, wide - R(449), 2.4), [[84, 64, 8], [101, 86, 8.4], [120, 98, 8.6]].flatMap(([u, a, h]) => [-24, 24].map(d => post(u, a + d, h - .6, 1.7)))), brass);
  const brace = group(at(ring(mm(13), mm(2), brass, 32).rotateX(Math.PI / 2), mm(38), mm(Y + 172), mm(-13)), [[[14, 158], [28, 163]], [[14, 186], [28, 181]], [[50, 167], [58, 165]]].map(([a, b]) => bar(p3([...a, -13]), p3([...b, -13]), mm(3), brass, 12)));
  const body = group(onBody(turned([[0, 11.35], [0, 11.6], [LONG, R(LONG)], [LONG, R(LONG) - .8]], brass, 44), hoop(0, 14, 11.35, 13.2, steel), hoop(14, 17, 11.35, 12.7), drill(w, holes), posts, weld(group(bar(P(6, 44, 5), P(6, 100, 5), mm(1.6), brass, 10), lever([[6, 100, 5, 6], [6, 118, 7, 8], [6, 136, 9, 6]])), steel)), weld(brace, brass));
  const bowNode = group(bow.node, onBody(hoop(LONG - 5, LONG + 4, R(LONG) - 1, R(LONG) + 1.4), drill(w, [EB])), onBell(hoop(.2, 6, 25.6, 29.1), drill(b, [BELL.lC])), onBow(drill(c, [C]))), bellNode = group(bell.node, rim, onBell(hoop(-9, -.2, 26.4, 29.3), drill(b, [BELL.lB, BELL.lBb])));
  // The guards: plates on feet, with an eye over each large cup. A screw with felt in the eye stops the cup.
  const stop = (q, u, a) => q.eye(u, a, 9, 3.6, G), felt = (q, u, a) => q.set(cyl(mm(3.1), mm(3.1), mm(5), M.felt, 16), u, a, G - 4.6), strap = (q, ...pts) => q.lever(pts, { steps: 3, sides: 6 }), foot = (q, u, a, h) => group(bar(q.P(u, a, -1), q.P(u, a, h), mm(1.7), brass, 8), q.set(cyl(mm(2.6), mm(2.6), mm(1), brass, 12), u, a, h + .8)), G = 15.5, guards = [
    onBell(weld(group(stop(b, -80, 2), stop(b, -21, -2), strap(b, [-114, -9, G - 3, 9], [-103, -6, G, 7], [-88, 1, G, 6]), foot(b, -112, -9, G - 3), strap(b, [-82, 14, G, 6], [-72, 27, G, 8], [-59, 33, G, 10], [-46, 27, G, 8], [-27, 8, G, 6]), strap(b, [-59, 32, G - .4, 9], [-59, 48, G - 4, 9]), foot(b, -59, 46, G - 4), strap(b, [-13, 2, G, 6], [-6, 1, G, 7.6], [2, -7, G - 2, 9]), foot(b, 0, -6, G - 2)), brass), felt(b, -80, 2), felt(b, -21, -2)),
    onBow(weld(group(stop(c, 19, -8), strap(c, [-1, -55, 11, 9], [5, -42, 14.6, 7], [12, -26, G, 7], [17, -17, G, 6]), foot(c, 0, -53, 11), strap(c, [20, 1, G, 6], [18, 14, G, 7], [13, 31, G, 7], [6, 46, 13.6, 9]), foot(c, 7, 44, 13.6)), brass), felt(c, 19, -8)),
    onBody(weld(group(stop(w, 474, -169), strap(w, [447, -146, 11, 9], [457, -158, G, 7], [467, -166, G, 6]), foot(w, 448, -147, 11), strap(w, [481, -170, G, 6], [490, -173, G - 2, 7], [497, -178, 6, 7.4], [501, -183, -7, 8])), brass), felt(w, 474, -169)),
    // A plate between the rods and the clothes of the player, and the half ring of the trill key.
    onBody(weld(group(post(313, 77, 9), post(429, 77, 9), [[64, 1], [90, -1]].map(([a, d]) => strap(w, [309, 77, 9.6, 4], [318, a + d * 2, 9.8, 4.4], [344, a, 9.8, 3.6], [371, a + d * 5, 9.8, 3.6], [398, a, 9.8, 3.6], [424, a + d * 2, 9.8, 4.4], [433, 77, 9.6, 4])), strap(w, [338, 64, 9.8, 3.4], [370, 86, 9.8, 3.4]), strap(w, [372, 86, 9.8, 3.4], [404, 64, 9.8, 3.4]), strap(w, [314, -190, 6, 6], [319, -202, 9.4, 4.6], [331, -210, 10.4, 5], [343, -202, 9.4, 4.6], [348, -190, 6, 6]), foot(w, 315, -191, 6), foot(w, 347, -191, 6)), brass)),
  ];
  const loop = ring(mm(5.4), mm(1.4), brass, 24); loop.geometry.rotateX(Math.PI / 2);
  const hook = onBody(weld(group(lever([[396, -165, 1, 5], [388, -165, 1.6, 11], [372, -165, 1.6, 14], [352, -165, 1.6, 14], [346, -165, 1.4, 11]], { round: [true, false] }), set(cyl(mm(4), mm(4), mm(4), brass, 18), 376, -165, 0), lever([[384, -165, 3.8, 8], [374, -165, 4, 12], [362, -165, 4.6, 12.6], [355, -165, 9, 13], [354, -165, 17, 13.6], [357, -165, 26, 12, 2.2], [360, -165, 30, 8]]), set(cyl(mm(6.4), mm(6.4), mm(1.6), brass, 20), 243, -165, -.4), set(loop, 243, -165, 6)), brass), set(cyl(mm(9), mm(8.4), mm(2.6), M.black, 28), 129, -174, 2), set(cyl(mm(5), mm(5), mm(3), brass, 18), 129, -174, -.6));

  const part = (name, note, node, explode, more) => ({ name, note, node: turn(node, 0, SPIN, 0), explode, ...more }), across = (s, y = 0, toward = 0) => [(s + toward) * .7071, y, (toward - s) * .7071], homes = (...names) => names.map(n => keys.home(n)), big = (...o) => { const g = group(...o); g.scale.setScalar(S); return g; };
  const parts = [
    part('Mouthpiece', 'It fits over the cork of the neck. Pushed in, it raises the pitch.', face(mouthAt, S, mouth.piece), across(-.05, .12)),
    part('Reed', 'One strip of cane beats against the mouthpiece.', face(mouthAt, S, strip), across(-.09, .04)),
    part('Ligature', 'Two bands with screws. They hold the reed.', face(mouthAt, S, mouth.ligature), across(-.02, .18)),
    part('Neck', 'Here the cone begins, 13 mm wide.', big(neckNode), across(0, .1)),
    part('Octave key', 'One thumb key for two vents, one on the neck and one on the body.', big(onBody(homes('octave')), homes('neck key')), across(.1, .12)),
    part('Body', 'A straight brass cone with drawn holes.', big(body), [0, 0, 0]),
    part('Bow', 'It turns the tube upward. Two rings join it to body and bell.', big(bowNode), across(0, -.07)),
    part('Bell', 'Here the tube opens to about 120 mm.', big(bellNode), across(.36, 0)),
    part('Palm keys', 'Three keys for the highest notes. The side of the left hand opens them.', big(onBody(homes('Palm keys'))), across(.1, .04)),
    part('Left hand keys', 'Cups on one rod and pearls for three fingers. The long touch above is for high F.', big(onBody(homes('Left hand keys'))), across(-.12)),
    part('Side keys', 'The right hand presses them. Long rods lead up to the holes.', big(onBody(homes('Side keys'))), across(-.22)),
    part('Table keys', 'Four plates for the left little finger, with rollers between them.', big(onBody(homes('Table keys'))), across(.11, -.02)),
    part('Right hand keys', 'Larger cups for the lower half of the body.', big(onBody(homes('Right hand keys'))), across(-.12)),
    part('Low keys', 'Two keys for the right little finger: written E flat and low C.', big(onBody(homes('Low keys')), onBow(homes('low C'))), across(-.12, -.05)),
    part('Bell keys', 'The largest cups. They work over the rods of the table.', big(onBell(homes('Bell keys'))), across(.155, -.045)),
    part('Key guards', 'They protect the big cups. A felt stop limits how far each opens.', big(guards), across(.285, -.09)),
    part('Pads', 'Leather over felt, in each cup.', big(onBody(homes('pads'))), across(-.17)),
    { ...part('Pads', 'Leather over felt, in each cup.', big(onBody(homes('bow pads')), onBell(homes('bell pads')), onBow(homes('low C pad'))), across(.22, -.07)), call: false },
    part('Thumb hook', 'Hook, strap ring and thumb rest on the back.', big(hook), across(.075, 0, -.1)),
  ]; parts[17].n = 17; parts[18].n = 18;

  const cut = (pts, t) => pts.slice(0, Math.max(2, Math.round(t * (pts.length - 1)) + 1)), mouthLine = [mouthAt, shank].map(p => p3(p)), neckPath = [...neck.line].reverse().filter(q => q[0] > mm(shank[0])).concat([p3([0, LONG])]), top = p3([0, LONG]);
  /** The tube from the tip of the reed to its first open hole: [part, points] in meters. */
  const path = f => {
    const end = firstOpen(HOLES, f), on = end?.on || (end ? 'Body' : 'out'), list = [['Mouthpiece', mouthLine], ['Neck', neckPath], ['Body', [top, on === 'Body' ? p3([0, LONG - end.u]) : p3([0, 0])]]];
    if (on !== 'Body') list.push(['Bow', on === 'Bow' ? cut(bow.line, end.u) : bow.line]); if (on === 'Bell' || on === 'out') list.push(['Bell', on === 'Bell' ? cut(bell.line, end.u) : bell.line]);
    return list.map(([on, pts]) => [on, pts.map(p => p.map(v => v * S))]);
  };
  const cm = f => Math.round(path(f).flatMap(([, pts]) => pts.slice(1).map((p, i) => Math.hypot(...p.map((v, j) => v - pts[i][j])))).reduce((a, b) => a + b) * 100);
  let last = null, then = 0;
  const play = {
    low: midi('Db3'), high: midi('A5'), middle: midi('Db4'),
    act(note, t = 0) {
      const f = note == null ? null : press(note), fresh = note !== last || t < then; last = note; then = t; keys.move(f?.keys, f ? t : 1, fresh); strip.rotation.z = f ? .012 * Math.sin(t * 50) - .006 : 0;
    },
    // The air in a cone rests at the reed and swings most at the open end. Its resting places lie close to those of the odd numbered shapes of a closed tube, so the kind is `closed`.
    wave: note => path(press(note)).map(([on, pts]) => ({ on, kind: 'closed', k: press(note).partial, pts: pts.map(([x, y, z]) => [x * Math.cos(SPIN) + z * Math.sin(SPIN), y, z * Math.cos(SPIN) - x * Math.sin(SPIN)]), dir: [.7071, 0, -.7071], size: .03 })),
    say(note) {
      const f = press(note), half = Math.round(C_AIR / hz(note) / 2 * 100);
      if (f.partial === 1) return `${firstOpen(HOLES, f) ? `The first open hole lies about ${cm(f)} cm from the tip of the reed` : `All holes are closed. The tube is about ${cm(f)} cm long`}. The missing point of the cone counts too, so half a wave measures about ${half} cm.`;
      return note > 76 ? 'The octave key and small holes near the neck are open. The short tube above them sounds its 2nd partial.' : `The ${LOWVENT(f.keys) ? 'vent on the body' : 'vent on the neck'} is open. The tube of ${pretty(note - 12)} sounds its 2nd partial, an octave higher.`;
    },
  };
  play.act(null, 0);
  return Object.assign(k.assembly({ id: 'alto-saxophone', name: meta.name, parts, dims: [mm(341), mm(675), mm(182)] }), { play });
};
