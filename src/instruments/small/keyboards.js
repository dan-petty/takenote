// Small models of the keyboard instruments, for the stage, the field and the range. Measures go in as millimeters, meters come out. Each stands upright on y = 0 and shows its front to +z.
import { M, shade } from '../../core/materials.js';
import { curve } from '../build/shapes.js';
import { prism } from '../build/pianos.js';
import { plan } from '../build/old-keys.js';

const mm = v => v / 1000, SEAT = 330; // from the front edge of an instrument to the middle of the bench
/** A block between three pairs of planes. */
const block = (k, [a, b], [c, d], [e, f], hint) => k.at(k.box(mm(b - a), mm(d - c), mm(Math.abs(f - e)), hint), mm((a + b) / 2), mm(c), mm((e + f) / 2));
/** The same block on the left and on the right. */
const both = (k, [a, b], y, z, hint) => [block(k, [a, b], y, z, hint), block(k, [-b, -a], y, z, hint)];
/** A plate with an outline [[x, z], ...] seen from above, from y = a to y = b. Its curved sides are smooth. */
const plate = (pts, a, b, hint, holes = []) => { const flip = p => p.map(([x, z]) => [x, -z]), m = prism(flip(pts), a, b, hint, holes.map(flip)); m.geometry.rotateX(-Math.PI / 2); return m; };
/** A solid with an outline [[z, y], ...] seen from the side, from x = a to x = b. */
const side = (pts, a, b, hint) => { const m = prism(pts.map(([z, y]) => [-z, y]), a, b, hint); m.geometry.rotateY(Math.PI / 2); return m; };
/** Copies that lean: [[x, y, z, rx, ry, rz], ...] in meters and radians. */
const lean = (k, g, where, hint) => { const m = k.many(g, where.map(() => [0, 0, 0]), hint), o = new k.T.Object3D(); where.forEach(([x, y, z, a = 0, b = 0, c = 0], i) => { o.position.set(x, y, z); o.rotation.set(a, b, c); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); return m; };
/** Several blocks as one piece: [[x from, to], [y from, to], [z from, to]] for each. */
const strip = (k, list, hint) => k.weld(k.group(list.map(q => block(k, ...q))), hint);
/** A turned body from [[radius, y], ...], from the bottom to the top. */
const lathe = (k, pts, sides, from = 0, arc = 2 * Math.PI) => new k.T.LatheGeometry(pts.map(([r, y]) => new k.T.Vector2(mm(r), mm(y))), sides, from, arc);
/** A leg with four sides that gets thinner to the floor. */
const taper = (k, low, high, h) => { const g = new k.T.BoxGeometry(mm(high), mm(h), mm(high)).translate(0, mm(h / 2), 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 1e-6) { p.setX(i, p.getX(i) * low / high); p.setZ(i, p.getZ(i) * low / high); } return g; };
/** Upright wires, [[x, from, to, z], ...] in meters. */
const cords = (k, list, r, hint) => k.many(new k.T.CylinderGeometry(mm(r), mm(r), 1, 3, 1, true).translate(0, .5, 0), list.map(([x, a, b, z]) => [x, a, z, 0, 1, b - a, 1]), hint);
/** Strings that one sees from above, [[from, to], ...] in millimeters: flat bands with two triangles each. Real strings are so thin that a small drawing breaks them into dots, so these are few and wide, above all where they run across the view. */
const strings = (k, list, wide, hint) => {
  const pos = list.flatMap(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), x = -(b[2] - a[2]) / l * wide / 2, z = (b[0] - a[0]) / l * wide / 2; return [[a, -1], [a, 1], [b, 1], [b, -1]].flatMap(([p, s]) => [mm(p[0] + s * x), mm(p[1]), mm(p[2] + s * z)]); }), g = new k.T.BufferGeometry();
  g.setAttribute('position', new k.T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new k.T.Float32BufferAttribute(list.flatMap(() => Array(4).fill([0, 1, 0]).flat()), 3)); g.setIndex(list.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(j => 4 * i + j))); return k.mesh(g, hint);
};

/** A bar without its underside and its far end, which nobody sees. Its upper front edge is at y = 0, z = 0. */
const hood = (k, a, h, d) => { const g = new k.T.BoxGeometry(mm(a), mm(h), mm(d)).translate(0, mm(-h / 2), mm(-d / 2)), i = [...g.index.array]; g.setIndex([...i.slice(0, 18), ...i.slice(24, 30)]); return g; };
/** A row of keys. y: the top of the long keys, z: their front edge, w: the width of a long key. */
function keys(k, { low, high, w = 23.5, long = 150, y, z, x = 0, white = M.ivory, black = M.ebony }) {
  const list = plan({ low, high, w, sharp: w * .45 }), put = (b, g, dy, dz, hint) => k.many(g, list.filter(q => q.black === b).map(q => [mm(q.x + x), mm(y + dy), mm(z + dz)]), hint);
  return k.group(put(false, hood(k, w - .8, 20, long), 0, 0, white), put(true, hood(k, w * .48, 12, long * .64), 11, -long * .36, black));
}
/** A bench for the player of build/player.js, whose seat is 460 mm high. */
const bench = (k, { x = 0, wood = M.walnut, seat = M.leather, wide = 560 }) => k.group(block(k, [x - wide / 2, x + wide / 2], [425, 460], [SEAT - 160, SEAT + 160], seat), k.weld(k.group(block(k, [x - wide / 2 + 15, x + wide / 2 - 15], [385, 425], [SEAT - 145, SEAT + 145]), [-1, 1].flatMap(s => [-1, 1].map(t => block(k, [x + s * (wide / 2 - 40) - 20, x + s * (wide / 2 - 40) + 20], [0, 385], [SEAT + t * 120 - 20, SEAT + t * 120 + 20])))), wood));
/**
 * An instrument with a bench. build(k, s) draws it from its front edge at z = 0 to z = -deep.
 * s.y: the top of the keys. s.x: the middle of the keys. reach: from the front edge to the hands. apart: from the middle to each hand. hands: another place for the right and the left hand, [to the side, height, from the front edge].
 */
const desk = (build, s) => {
  const c = (s.deep - SEAT - 160) / 2, { x = 0, y, reach = 95, apart = 200 } = s, hand = i => { const [a, b, c] = s.hands?.[i < 0 ? 0 : 1] || [apart, y + 42, reach]; return [mm(i * a), mm(b), mm(SEAT + c)]; };
  return { make: k => k.group(k.at(k.group(build(k, s), bench(k, s)), 0, 0, mm(c))), hold: { how: 'sit', chair: false, turn: [0, Math.PI, 0], at: [mm(x), 0, mm(c + SEAT)], hands: [hand(-1), hand(1)] } };
};

// ---- Wings: the strings run away from the player ----
/** A path moved to its left side by d. The outline of a wing goes from the front right to the tail and back on the left, so this is inside. A corner keeps the same distance from both of its sides, or the soundboard would stick out at the tail. */
const inset = (pts, d) => { const side = pts.slice(1).map(([x, z], i) => { const a = x - pts[i][0], b = z - pts[i][1], l = Math.hypot(a, b) || 1; return [b / l, -a / l]; }); return pts.map(([x, z], i) => { const p = side[Math.max(0, i - 1)], q = side[Math.min(side.length - 1, i)], w = d / Math.max(.4, 1 + p[0] * q[0] + p[1] * q[1]); return [x + (p[0] + q[0]) * w, z + (p[1] + q[1]) * w]; }); };
/** The case, the open lid and its stick. path: the outline from the front right over the tail to the front left; well: the depth of the space for the keys; from: where the lid begins; flap: the front part of the lid, folded back. */
function wing(k, { W, path, y0, top, wall, well, from, flap, open = .68, wood, inner = wood, floor = M.spruce, deck }) {
  const h = W / 2, rim = [[h, -well], ...path, [-h, -well]], inn = inset(rim, wall), lid = [[h, -from], ...path.filter(q => q[1] < -from - 1), [-h, -from]].map(([x, z]) => [x + h, z]), t = wall * .5, L = W - wall, up = (o, y = 0) => k.at(k.turn(k.at(k.group(o), 0, mm(y), 0), 0, 0, open), mm(-h), mm(top), 0);
  return k.group(plate([...rim, ...[...inn].reverse()], y0, top, wood), plate(inn, deck - 12, deck, floor), plate(inset(rim, 4), y0 - 1, y0 + 14, shade(wood, .04)),
    up(plate(lid, 0, t, wood)), up(plate(inset(lid, wall * 1.4), -1, -.4, inner)), up(plate([[W - 4, -from - 4], [W - 4, -from - flap], [4, -from - flap], [4, -from - 4]], t + 1, t * 2, wood)),
    k.bar([mm(h - wall / 2), mm(top - 6), mm(-from - flap * .8)], [mm(-h + L * Math.cos(open) ** 2), mm(top + L * Math.cos(open) * Math.sin(open)), mm(-from - flap * .8)], mm(Math.max(5, W * .008)), wood, 5));
}
/** The two ends of the key space, lower at the front. */
const cheeks = (k, W, wide, y0, arm, top, well, hint) => k.weld(k.group([-1, 1].map(s => side([[0, y0], [0, arm - 12], [-12, arm], [-well * .55, arm + 8], [-well * .8, (arm + top) / 2], [-well, top], [-well, y0]], ...(s < 0 ? [-W / 2, -W / 2 + wide] : [W / 2 - wide, W / 2]), hint))), hint);

const BENT = curve([490, -700], [[[484, -880], [330, -1140], [205, -1380]], [[60, -1645], [-110, -2000], [-222, -2310]]], 6);
const GRAND = [[780, -620], ...curve([780, -760], [[[780, -1090], [440, -1260], [320, -1650]], [[230, -1960], [200, -2200], [150, -2440]], [[110, -2640], [-30, -2740], [-240, -2740]]], 6), [-600, -2740], [-740, -2710], [-780, -2620]];
const TOY = [[305, -250], ...curve([305, -280], [[[305, -420], [170, -430], [110, -540]], [[70, -630], [10, -686], [-90, -686]]], 6), [-240, -686], [-290, -672], [-305, -630]];

/** Strings, bridge, rose and pins of the old wings with a wooden frame. */
function oldInside(k, { W, deck, top, pins, rose, bar, wood }) {
  const y = deck + 22, n = 12, w = W / 2 - 60, end = i => { const x = -w + 2 * w * i / (n - 1), p = [[W / 2, -760], ...BENT]; let z = -2250; for (let j = 1; j < p.length; j++) if (x <= p[j - 1][0] && x > p[j][0]) z = p[j - 1][1] + (p[j][1] - p[j - 1][1]) * (p[j - 1][0] - x) / (p[j - 1][0] - p[j][0]); return [x, y, z + 130]; };
  return k.group(strings(k, Array.from({ length: n }, (_, i) => [[-w + 2 * w * i / (n - 1), y, -320], end(i)]), 7, M.brass), k.many(new k.T.CylinderGeometry(mm(3), mm(3), mm(30), 4, 1, true).translate(0, mm(15), 0), Array.from({ length: pins }, (_, i) => [mm(-w + 2 * w * i / (pins - 1)), mm(deck), mm(i % 2 ? -355 : -330)]), M.steel),
    block(k, [-W / 2 + 14, W / 2 - 14], [top - 28, top + 8], [-672, -722], wood), rose && k.at(k.cyl(mm(38), mm(38), .002, M.gold, 12), mm(-120), mm(deck), mm(-1010)), bar);
}

function harpsichord(k, s) {
  const { W, y0, top, y, wood, low, high, w } = s, deck = top - 80, leg = lathe(k, [[16, 0], [30, 60], [14, 110], [34, 330], [18, 500], [32, y0 - 64]], 7);
  return k.group(wing(k, { ...s, deck, wall: 14, well: 200, from: 700, flap: 380 }), cheeks(k, W, 40, y0, y + 60, top, 200, wood), block(k, [-W / 2 + 40, W / 2 - 40], [y0, y - 22], [-4, -300], wood),
    keys(k, { low, high, w, long: 118, y, z: -14, white: M.ebony, black: M.ivory }), keys(k, { low, high, w, long: 118, y: y + 48, z: -138, white: M.ebony, black: M.ivory }), block(k, [-W / 2 + 40, W / 2 - 40], [y + 40, top - 8], [-262, -276], M.gold),
    oldInside(k, { W, deck, top, pins: 26, rose: true, wood }), k.many(leg, [[-440, -70], [0, -70], [440, -70], [-440, -1050], [250, -1050], [-430, -2230], [-240, -2230]].map(([x, z]) => [mm(x), 0, mm(z)]), M.gold), plate([[470, -30], [470, -760], ...inset(BENT, 20), [-470, -2350], [-470, -30]], y0 - 64, y0 - 2, M.gold));
}
function fortepiano(k, s) {
  const { W, y0, top, y, wood, low, high, w } = s, deck = top - 80;
  return k.group(wing(k, { ...s, deck, wall: 14, well: 200, from: 640, flap: 360 }), cheeks(k, W, 60, y0, y + 50, top, 200, wood), block(k, [-W / 2 + 60, W / 2 - 60], [y0, y - 22], [-4, -210], wood),
    keys(k, { low, high, w, long: 140, y, z: -14, white: M.ebony, black: M.ivory }), block(k, [-W / 2 + 60, W / 2 - 60], [y + 5, top - 5], [-160, -174], wood), oldInside(k, { W, deck, top, pins: 26, wood }),
    k.at(k.turn(block(k, [-270, 270], [0, 230], [-6, 6], wood), -.3, 0, 0), 0, mm(top), mm(-330)), both(k, [60, 210], [y0 - 30, y0 - 2], [-60, -190], M.pear),
    k.many(taper(k, 30, 58, y0), [[-450, -90], [450, -90], [-450, -1150], [170, -1150], [-340, -2060]].map(([x, z]) => [mm(x), 0, mm(z)]), wood));
}
function grand(k, s) {
  const { W, y0, top, y, wood, low, high, w } = s, deck = top - 110, hole = (x, z, r) => Array.from({ length: 10 }, (_, i) => [x + r * Math.cos(i * Math.PI / 5), z + r * Math.sin(i * Math.PI / 5)]), rim = [[W / 2, -300], ...GRAND, [-W / 2, -300]], leg = [[-640, -300], [640, -300], [-310, -2380]].map(([x, z]) => [mm(x), 0, mm(z)]);
  return k.group(wing(k, { ...s, deck, wall: 42, well: 300, from: 720, flap: 400 }), cheeks(k, W, 150, y0, y + 125, top, 300, wood), k.weld(k.group(block(k, [-W / 2 + 150, W / 2 - 150], [y0, y - 14], [-4, -300]), k.at(k.turn(block(k, [-W / 2 + 150, W / 2 - 150], [0, 150], [-8, 8]), -.12, 0, 0), 0, mm(y), mm(-196))), shade(wood, .06)),
    keys(k, { low, high, w, y, z: -30 }), plate(inset(rim, 60), deck + 12, deck + 24, M.gold, [hole(-560, -2380, 70), hole(-380, -2480, 60), hole(-200, -2420, 60), hole(330, -1180, 60), hole(470, -1010, 55), hole(-600, -1950, 60)]),
    k.weld(k.group([-420, -120, 180, 420].map((x, i) => k.bar([mm(x), mm(deck + 34), mm(-520)], [mm(x * .55 - 120), mm(deck + 34), mm([-2560, -2560, -1880, -1330][i])], mm(14), M.gold, 5))), shade(M.gold, -.12)),
    strings(k, Array.from({ length: 9 }, (_, i) => [[-250 + 95 * i, deck + 40, -520], [-560 + 125 * i, deck + 40, [-2300, -2250, -2200, -2050, -1850, -1600, -1350, -1130, -980][i]]]), 8, M.steel), strings(k, Array.from({ length: 6 }, (_, i) => [[-660 + 60 * i, deck + 62, -520], [-330 + 70 * i, deck + 62, -2560 + 50 * i]]), 14, M.copper), block(k, [-680, 660], [deck + 60, deck + 85], [-690, -712], M.black),
    k.at(k.turn(block(k, [-350, 350], [0, 230], [-7, 7], wood), -.3, 0, 0), 0, mm(top - 5), mm(-420)), k.many(lathe(k, [[42, 70], [40, 200], [62, 430], [62, y0]], 8), leg, wood), k.many(lathe(k, [[34, 0], [40, 34], [30, 75]], 8), leg, M.brass),
    k.weld(k.group(block(k, [-130, 130], [70, 130], [-300, -420]), both(k, [70, 95], [130, y0], [-345, -375])), wood), k.many(new k.T.BoxGeometry(mm(26), mm(12), mm(150)), [-75, 0, 75].map(x => [mm(x), mm(80), mm(-255)]), M.brass));
}
/** The toy stands on a low table, so that a grown person can play it. */
function toy(k, s) {
  const { W, y0, top, y, wood, low, high, w, table } = s;
  return k.group(wing(k, { ...s, deck: top - 60, wall: 14, well: 120, from: 130, flap: 90 }), cheeks(k, W, 52, y0, y + 40, top, 120, wood), block(k, [-W / 2 + 52, W / 2 - 52], [y0, y - 12], [-3, -130], wood), keys(k, { low, high, w, long: 88, y, z: -14 }), block(k, [-W / 2 + 52, W / 2 - 52], [y, top - 4], [-104, -116], wood),
    strings(k, Array.from({ length: 12 }, (_, i) => [[-240 + 42 * i, top - 40, -170], [-240 + 34 * i, top - 40, -620 + 28 * i]]), 7, M.steel), k.many(taper(k, 26, 40, y0 - table), [[-250, -165], [250, -165], [-120, -590]].map(([x, z]) => [mm(x), mm(table), mm(z)]), wood),
    block(k, [-380, 380], [table - 30, table], [-140, -720], M.maple), k.many(taper(k, 40, 40, table - 30), [[-345, -175], [345, -175], [-345, -685], [345, -685]].map(([x, z]) => [mm(x), 0, mm(z)]), shade(M.maple, -.12)));
}

// ---- Boxes: the strings run from the left to the right ----
/** A flat box with the keys in its long side and the lid up. keyW: the width of the keys, print: two printed bands in the lid, stand(k, s): its legs, inside(k, s): what lies on the soundboard. */
function oblong(k, s) {
  const { W, deep, y0, top, x, y, low, high, w, keyW, wood, inner = wood, white, black, long = 128, lid = deep, tilt = .22, name = wood } = s, h = W / 2, a = x - keyW / 2 - 4, b = x + keyW / 2 + 4, deck = top - 48, t = 14;
  return k.group(k.weld(k.group(block(k, [-h, a], [y0, top], [0, -t]), block(k, [b, h], [y0, top], [0, -t]), block(k, [-h, -h + t], [y0, top], [-t, -deep]), block(k, [h - t, h], [y0, top], [-t, -deep]), block(k, [-h + t, h - t], [y0, top], [-deep + t, -deep]), block(k, [-h + t, h - t], [y0, y0 + 14], [-t, -deep + t]), block(k, [a, b], [y0, y - 21], [0, -t]), block(k, [a - 12, a], [y0, top], [-t, -long - 24]), block(k, [b, b + 12], [y0, top], [-t, -long - 24])), wood),
    k.weld(k.group(block(k, [-h + t, h - t], [deck - 8, deck], [-long - 36, -deep + t]), block(k, [-h + t, a - 12], [deck - 8, deck], [-t, -long - 36]), block(k, [b + 12, h - t], [deck - 8, deck], [-t, -long - 36])), M.spruce), block(k, [a, b], [y - 10, top - 4], [-long - 24, -long - 36], name),
    keys(k, { low, high, w, long: long + 14, y, z: -6, x, white, black }), k.at(k.turn(k.group(block(k, [-h, h], [0, lid], [-5, 5], wood), block(k, [-h + 26, h - 26], [26, lid - 26], [5.4, 6.4], inner), s.print && strip(k, [56, lid - 64].map(a => [[-h + 60, h - 60], [a, a + 8], [6.5, 7.5]]), M.ebony)), -tilt, 0, 0), 0, mm(top - 3), mm(-deep + 6)), s.inside(k, { ...s, deck, a, b }), s.stand(k, { ...s, a, b }));
}
/** Strings at a slant, a curved bridge, a round rose and pins at the right end. */
function across(k, { W, deep, deck, b, top }, { n = Math.round(deep / 110), pins = 20, slant = 90, rose = true, hint = M.brass, long = 128 } = {}) {
  const h = W / 2 - 40, z = i => -long - 70 - (deep - long - 150) * i / (n - 1), y = deck + 16, bridge = curve([b + 60, -deep + 40], [[[b + (h - b) * .45, -deep + 50], [b + (h - b) * .3, -deep * .5], [h - 90, -60]]], 8);
  return k.group(strings(k, Array.from({ length: n }, (_, i) => [[-h, y, z(i) - 10], [h - 10 - (n - i) * 6, y, Math.min(-30, z(i) + slant)]]), 16, hint), k.many(new k.T.CylinderGeometry(mm(2.6), mm(2.6), mm(26), 4, 1, true).translate(0, mm(13), 0), Array.from({ length: pins }, (_, i) => [mm(h + (i % 2 ? 12 : -4)), mm(deck), mm(-40 - (deep - 90) * i / (pins - 1))]), M.steel),
    plate([...bridge, ...inset(bridge, -9).reverse()], deck, deck + 13, M.pear), rose && k.at(k.cyl(mm(34), mm(34), .003, M.gold, 12), mm(b + (h - b) * .28), mm(deck), mm(-deep * .42)));
}
/** Four or more legs under a frame. */
const table = (k, { W, deep, y0 }, { g, rail = 38, foot, hint, xs = [-1, 1] }) => k.group(k.many(g, xs.flatMap(i => [[mm(i * (W / 2 - 50)), 0, mm(-50)], [mm(i * (W / 2 - 50)), 0, mm(-deep + 50)]]), hint), k.weld(k.group(block(k, [-W / 2 + 20, W / 2 - 20], [y0 - rail, y0 - 1], [-20, -40]), block(k, [-W / 2 + 20, W / 2 - 20], [y0 - rail, y0 - 1], [-deep + 40, -deep + 20]), both(k, [W / 2 - 40, W / 2 - 20], [y0 - rail, y0 - 1], [-40, -deep + 40]), foot && [block(k, [-W / 2 + 20, W / 2 - 20], [foot, foot + 45], [-deep / 2 - 25, -deep / 2 + 25]), ...both(k, [W / 2 - 80, W / 2 - 20], [foot, foot + 45], [-20, -deep + 20])]), hint));

// ---- Cabinets: the strings, the reeds or the plates stand or lie behind the keys ----
/** shelf: how far the keys stick out, arm: the width of the two ends of the shelf, bed: its underside. more(k, s): the front of the instrument. */
function cabinet(k, s) {
  const { W, H, deep, shelf, arm, bed, y, wood, low, high, w = 23.5, over = 12, rear = 0, flap = 125, more } = s, h = W / 2, F = -shelf;
  return k.group(block(k, [-h, h], [0, H - 26], [F, -deep + rear], wood), block(k, [-h - over, h + over], [H - 26, H], [F + over, -deep], shade(wood, .05)), k.weld(k.group(block(k, [-h, h], [bed, y - 18], [-2, F]), both(k, [h - arm, h], [y - 18, y + 55], [-2, F])), shade(wood, .03)), keys(k, { low, high, w, long: 145, y, z: -34 }), k.at(k.turn(block(k, [-h + arm, h - arm], [0, flap], [-9, 9], wood), -.16, 0, 0), 0, mm(y - 5), mm(-196)), more(k, s));
}
/** Posts and the pale soundboard at the back of a piano. */
const back = (k, { W, H, deep, rear }) => k.group(k.many(new k.T.BoxGeometry(mm(80), mm(H - 60), mm(rear - 6)).translate(0, mm((H - 60) / 2 + 20), 0), [-1, -.5, 0, .5, 1].map(i => [mm(i * (W / 2 - 50)), 0, mm(-deep + rear / 2 + 2)]), shade(M.spruce, -.16)), block(k, [-W / 2 + 20, W / 2 - 20], [70, H - 70], [-deep + rear - 2, -deep + rear - 12], M.spruce));
/** A back with two panels in a frame, because the audience sees this side. The cloth of the celesta repeats its front: no source for the back was found. */
const grille = (k, { W, H, deep, rear, wood }, cloth) => { const h = W / 2 - 4, z = [-deep + rear + 1, -deep + 2], y = [6, H - 26]; return k.group(block(k, [-h + 60, h - 60], [90, H - 110], [-deep + rear + 1, -deep + rear - 5], cloth), k.weld(k.group(both(k, [h - 90, h], y, z), block(k, [-40, 40], y, z), block(k, [-h + 90, h - 90], [6, 110], z), block(k, [-h + 90, h - 90], [H - 130, H - 26], z)), shade(wood, .04))); };
const panel = (k, x, y, F, hint, out = 8) => block(k, x, y, [F + out, F - 2], hint);
const three = (k, F) => k.many(new k.T.BoxGeometry(mm(30), mm(12), mm(130)), [-85, 0, 85].map(x => [mm(x), mm(62), mm(F + 55)]), M.brass);
const pillars = (k, s, g, hint) => k.many(g, [-1, 1].map(i => [mm(i * (s.W / 2 - 45)), 0, mm(-45)]), hint);

const upright = (k, s) => { const F = -s.shelf, h = s.W / 2; return k.group(back(k, s), panel(k, [-h + 50, h - 50], [s.y + 120, s.H - 60], F, shade(s.wood, .08)), panel(k, [-h + 50, h - 50], [130, s.bed - 30], F, shade(s.wood, .08)), k.at(k.turn(block(k, [-330, 330], [0, 235], [-6, 6], shade(s.wood, .14)), -.2, 0, 0), 0, mm(s.y + 135), mm(F + 66)), block(k, [-420, 420], [s.y + 118, s.y + 134], [F + 80, F], s.wood), pillars(k, s, taper(k, 45, 70, s.bed), s.wood), both(k, [h - 85, h - 5], [0, 60], [-4, F], s.wood), three(k, F)); };

/** The two doors above the keys are open and show the paper roll. The two pedals drive the bellows. */
function player(k, s) {
  const F = -s.shelf, h = s.W / 2, low = s.y + 190, top = s.H - 90, skin = shade(s.wood, .08);
  return k.group(back(k, s), k.weld(k.group(panel(k, [-h + 50, -210], [s.y + 120, s.H - 60], F, skin), panel(k, [210, h - 50], [s.y + 120, s.H - 60], F, skin), panel(k, [-210, 210], [s.y + 120, low], F, skin), panel(k, [-210, 210], [top, s.H - 60], F, skin)), skin), panel(k, [-210, 210], [low, top], F, M.hollow, 1), both(k, [212, 400], [low, top], [F + 22, F + 10], shade(s.wood, .16)),
    k.weld(k.group([low + 55, top - 45].map((y, i) => k.at(k.turn(k.cyl(mm(i ? 40 : 24), mm(i ? 40 : 24), mm(286), M.ivory, 10), 0, 0, Math.PI / 2), mm(143), mm(y), mm(F + 14))), block(k, [-143, 143], [low + 55, top - 45], [F + 34, F + 32])), M.ivory), block(k, [-160, 160], [low + 125, low + 150], [F + 44, F + 30], M.brass), k.many(new k.T.PlaneGeometry(mm(9), 1), Array.from({ length: 16 }, (_, i) => [mm(-120 + i * 16), mm(low + 175 + (i * i * 7 + i * 3) % 17 * 6), mm(F + 34.6), 0, 1, mm(i % 3 ? 14 : 34), 1]), M.hollow), block(k, [-420, 420], [s.y + 118, s.y + 134], [F + 80, F], s.wood),
    panel(k, [-h + 50, h - 50], [130, s.bed - 30], F, skin), panel(k, [-230, 230], [110, 430], F, M.hollow, 9), lean(k, new k.T.BoxGeometry(mm(180), mm(22), mm(300)), [-125, 125].map(x => [mm(x), .04, mm(F + 80), .16]), M.rubber), pillars(k, s, taper(k, 45, 70, s.bed), s.wood), both(k, [h - 85, h - 5], [0, 60], [-4, F], s.wood));
}
function harmonium(k, s) {
  const F = -s.shelf, h = s.W / 2, turned = lathe(k, [[34, 0], [34, 70], [20, 95], [34, 200], [26, 420], [20, s.bed - 90], [34, s.bed - 65], [34, s.bed]], 8), knob = k.turn(k.cyl(mm(15), mm(15), .03, M.ivory, 8), Math.PI / 2, 0, 0); knob.updateMatrixWorld(true); const g = knob.children[0].geometry.applyMatrix4(knob.matrixWorld);
  return k.group(grille(k, s, shade(s.wood, .14)), block(k, [-h + 60, h - 60], [s.y + 60, s.y + 145], [F + 60, F], shade(s.wood, .1)), k.many(g, Array.from({ length: 15 }, (_, i) => [mm(-490 + 70 * i), mm(s.y + 102), mm(F + 60)]), M.ivory), k.at(k.turn(k.group(block(k, [-h + 90, h - 90], [0, 205], [-8, 8], shade(s.wood, .06)), block(k, [-h + 90, h - 90], [0, 18], [8, 42], s.wood)), -.42, 0, 0), 0, mm(s.y + 160), mm(F + 42)),
    panel(k, [-h + 60, h - 60], [380, s.bed - 30], F, shade(s.wood, .1)), both(k, [330, h - 60], [60, 350], [F + 8, F - 2], shade(s.wood, .1)), panel(k, [-310, 310], [40, 360], F, M.hollow, 4), lean(k, new k.T.BoxGeometry(mm(270), mm(26), mm(330)), [-148, 148].map(x => [mm(x), .045, mm(F + 92), .16]), M.felt), both(k, [150, 190], [s.bed - 130, s.bed], [F + 90, F + 70], s.wood), pillars(k, s, turned, shade(s.wood, .06)), both(k, [h - 85, h - 5], [0, 60], [-4, F], s.wood));
}
function celesta(k, s) {
  const F = -s.shelf, h = s.W / 2, frame = shade(s.wood, -.14), cloth = shade(M.felt, .1);
  return k.group(grille(k, s, cloth), [-1, 0, 1].map(i => panel(k, [i * 410 - 180, i * 410 + 180], [130, s.bed - 60], F, frame, 5)), [-1, 0, 1].map(i => panel(k, [i * 410 - 150, i * 410 + 150], [160, s.bed - 90], F, cloth)), panel(k, [-h + 60, h - 60], [s.y + 90, s.H - 60], F, frame, 6), both(k, [h - 60, h], [0, s.bed], [-20, F], s.wood),
    k.at(k.turn(k.group(block(k, [-330, 330], [0, 240], [-7, 7], frame), block(k, [-330, 330], [0, 16], [7, 40], frame)), -.35, 0, 0), 0, mm(s.H), mm(F - 60)), block(k, [-16, 16], [40, 54], [F + 130, F], M.brass));
}

// ---- Boxes with keys: how each one stands ----
const clavichord = (k, s) => oblong(k, { ...s, inside: (k, s) => k.group(across(k, s), block(k, [-s.W / 2 + 20, s.a - 20], [s.deck + 10, s.deck + 22], [-190, -s.deep + 50], M.felt)), stand: (k, s) => table(k, s, { g: taper(k, 26, 46, s.y0), hint: s.wood, rail: 22, xs: [-1, 0, 1] }) });
const square = (k, s) => oblong(k, { ...s, inside: (k, s) => k.group(across(k, s, { slant: 150, rose: false, hint: M.steel }), k.many(k.ball(mm(9), M.ivory, 6), [0, 1, 2].map(i => [mm(-s.W / 2 + 34 + i * 18), mm(s.top + 6), -.06]), M.ivory), block(k, [s.a, s.b], [s.top - 6, s.top + 12], [-200, -225], s.wood)), stand: (k, s) => k.group(table(k, s, { g: taper(k, 34, 46, s.y0), hint: s.wood, rail: 34 }), strip(k, [[[-s.W / 2 + 6, s.W / 2 - 6], [s.y0 + 12, s.y0 + 22], [1, 0]], [[-s.W / 2 + 6, s.a - 6], [s.top - 26, s.top - 16], [1, 0]], [[s.b + 6, s.W / 2 - 6], [s.top - 26, s.top - 16], [1, 0]]], M.maple)) });
/** The jackrail crosses the strings at a slant, and printed paper covers the front. */
const virginal = (k, s) => oblong(k, { ...s, inside: (k, s) => { const h = s.W / 2, paper = (a, b) => [[a + 14, b - 14], [s.y0 + 26, s.top - 22], [1.2, 0]]; return k.group(across(k, s, { slant: 40 }), k.at(k.turn(block(k, [-470, 470], [-6, 16], [-16, 16], s.wood), 0, .2, 0), mm(-40), mm(s.top - 4), mm(-250)), strip(k, [paper(-h, s.a), paper(s.b, h)], M.ivory), strip(k, [[-h, s.a], [s.b, h]].flatMap(([a, b]) => { const n = Math.round((b - a - 60) / 60); return Array.from({ length: n }, (_, i) => { const x = a + 30 + (b - a - 60) * (i + .5) / n; return [[x - 13, x + 13], [s.y0 + 70, s.top - 66], [1.8, 1]]; }); }), M.ebony)); },
  stand: (k, s) => table(k, s, { g: lathe(k, [[30, 0], [30, 60], [18, 80], [34, 200], [17, 380], [30, 400], [30, s.y0]], 8), hint: M.walnut, foot: 60, xs: [-1, 0, 1] }) });

// ---- Free reeds between two boxes ----
/** Straps for the shoulders or the hands: a soft band through points in millimeters. */
const strap = (k, pts, r = 9, hint = M.leather) => k.tube(pts.map(p => p.map(mm)), mm(r), hint, pts.length * 3, 4);
const flat = g => { const o = g.toNonIndexed(); o.computeVertexNormals(); return o; };
/** The low notes are at the top, near the chin. The right hand is on the keys, and the left hand goes through the strap at the bass buttons. */
function accordion(k) {
  const H = 480, y = 8, body = shade(M.felt, .06), n = 15, A = .13, fold = i => [mm(-34 + i * 9), mm(y + 4), 0, 0, 0, -A * i / n], end = o => k.at(k.turn(o, 0, 0, -A), mm(-34 + n * 9 + 2), mm(y + 4), 0), five = new k.T.CircleGeometry(mm(5), 5).rotateY(Math.PI / 2);
  return k.group(plate([[-160, -92], [-40, -92], [-40, 92], [-128, 92], [-160, 56]], y, y + H + 6, body), block(k, [-136, -52], [y + 24, y + H - 20], [92, 97], M.nickel), k.many(new k.T.BoxGeometry(mm(62), mm(11), mm(2)), Array.from({ length: 12 }, (_, i) => [mm(-94), mm(y + 50 + i * 34), mm(98)]), M.black),
    block(k, [-292, -160], [y, y + H + 6], [-26, 18], body), k.at(k.turn(k.turn(keys(k, { low: 53, high: 93, w: 19.9, long: 128, y: 0, z: 0 }), Math.PI / 2, 0, 0), 0, 0, -Math.PI / 2), mm(-290), mm(y + H / 2 + 3), mm(40)), k.many(new k.T.BoxGeometry(mm(12), mm(22), mm(8)), Array.from({ length: 9 }, (_, i) => [mm(-146), mm(y + 90 + i * 36), mm(80)]), M.ivory),
    lean(k, new k.T.BoxGeometry(mm(6.5), mm(H - 6), mm(190)).translate(0, mm(H / 2), 0), Array.from({ length: n }, (_, i) => fold(i)), M.black), prism([[-40, y + 14], [-34 + n * 9, y + 14], [-34 + n * 9 + H * A, y + H - 10], [-40, y + H - 10]], -82, 82, shade(M.felt, -.1)),
    end(k.group(block(k, [0, 92], [0, H], [-92, 92], body), block(k, [30, 62], [30, H - 30], [92, 96], M.nickel))), end(k.many(five, Array.from({ length: 120 }, (_, i) => [mm(93), mm(60 + (i % 20) * 18 + (i / 20 | 0) * 4), mm(-72 + (i / 20 | 0) * 14)]), M.ivory)), end(strap(k, [[88, 20, 48], [112, 60, 48], [128, H / 2, 48], [112, H - 60, 48], [88, H - 20, 48]], 13)),
    [-130, 120].map(x => strap(k, [[x, H - 10, -88], [x, H + 52, -190], [x, H + 40, -310], [x, H - 120, -376], [x, 170, -330], [x, 70, -88]])));
}
/** Six sides, with a flat one below. */
const hexa = (k, r, t) => flat(new k.T.CylinderGeometry(mm(r), mm(r), mm(t), 6).rotateZ(Math.PI / 2));
function concertina(k) {
  const y = mm(76), half = 98, one = s => k.group(k.many(hexa(k, 87, 46), [[mm(s * (half + 23)), y, 0]], M.rosewood), k.many(hexa(k, 70, 3), [[mm(s * (half + 47)), y, 0]], M.nickel), strap(k, [[s * (half + 48), 122, 26], [s * (half + 72), 124, 34], [s * (half + 72), 104, 44], [s * (half + 48), 98, 40]], 5), block(k, [s * (half + 48) - (s < 0 ? 26 : 0), s * (half + 48) + (s < 0 ? 0 : 26)], [36, 40], [44, 20], M.brass));
  const cut = new k.T.CircleGeometry(mm(8), 5).rotateY(Math.PI / 2), holes = s => Array.from({ length: 12 }, (_, i) => { const a = (i + .5) * Math.PI / 6; return [mm(s * (half + 48.9)), mm(76 + 53 * Math.sin(a)), mm(53 * Math.cos(a)), s < 0 ? Math.PI : 0]; });
  return k.group(one(-1), one(1), k.many(cut, [...holes(-1), ...holes(1)], M.hollow), k.many(hexa(k, 84, 9), Array.from({ length: 11 }, (_, i) => [mm(-half + 9 + i * 18), y, 0]), M.black), k.many(hexa(k, 72, 2 * half), [[0, y, 0]], M.leather), k.many(new k.T.CylinderGeometry(mm(3.4), mm(3.4), mm(9), 4).rotateZ(Math.PI / 2), [-1, 1].flatMap(s => Array.from({ length: 24 }, (_, i) => [mm(s * (half + 52)), mm(48 + (i % 6) * 11), mm(-24 + (i / 6 | 0) * 14 + (i % 2) * 2)])), M.ivory));
}
/** The open bellows hangs over the knees like an arch, so the two boxes lean outward. */
function bandoneon(k) {
  const R = 300, H = 235, A = .56, T = 104, low = -(R * Math.cos(A) - T * Math.sin(A)), wood = shade(M.black, .06), n = 15, on = a => [mm((R + H / 2) * Math.sin(a)), mm(low + (R + H / 2) * Math.cos(a)), 0, 0, 0, -a], end = (s, o) => { const [x, y] = on(s * A); return k.at(k.turn(o, 0, 0, -s * A), x, y, 0); }, sector = (r, q) => [...Array.from({ length: 9 }, (_, i) => -A + 2 * A * i / 8).map(a => [q * Math.sin(a), low + q * Math.cos(a)]), ...Array.from({ length: 9 }, (_, i) => A - 2 * A * i / 8).map(a => [r * Math.sin(a), low + r * Math.cos(a)])];
  const hand = s => { const o = (a, b) => (s < 0 ? [-b, -a] : [a, b]); return end(s, k.group(block(k, o(0, T), [-H / 2, H / 2], [-132, 132], wood), k.weld(k.group([[66, 12], [0, 24], [-60, 36]].map(([z, h]) => block(k, o(T, T + h), [-H / 2 + 24, H / 2 - 24], [z, -118], wood))), shade(wood, .1)), strap(k, [[s * T, -90, 96], [s * (T + 42), -40, 96], [s * (T + 46), 40, 96], [s * T, 90, 96]], 14), block(k, o(T - 60, T - 54), [-H / 2 - .6, H / 2 + .6], [-132.8, 132.8], M.pearl), k.many(new k.T.BoxGeometry(mm(9), mm(9), mm(9)), Array.from({ length: s < 0 ? 38 : 33 }, (_, i) => { const r = i % 6, c = i / 6 | 0; return [mm(s * (T + (r < 2 ? 40 : r < 4 ? 28 : 16))), mm(-78 + c * 25 + (r % 2) * 6), mm([-101, -76, -44, -18, 16, 44][r] - Math.abs(c - 3) * 3)]; }), M.ivory))); };
  return k.group(hand(-1), hand(1), prism(sector(R + 12, R + H - 12), -118, 118, shade(M.leather, -.16)), lean(k, new k.T.BoxGeometry(mm(8), mm(H - 6), mm(258)), Array.from({ length: n + 2 }, (_, i) => i).filter(i => i !== 5 && i !== 11).map(i => on(-A + 2 * A * (i + .5) / (n + 2))), M.leather), lean(k, new k.T.BoxGeometry(mm(14), mm(H), mm(264)), [5, 11].map(i => on(-A + 2 * A * (i + .5) / (n + 2))), wood));
}

// ---- Pipes and bellows ----
/** Pipes with a foot, a mouth and a body: [[x, y, z, radius, height, angle], ...] in millimeters. front: only the half that one sees before a case. */
function pipes(k, list, hint, { sides = 8, front = false } = {}) {
  const g = lathe(k, [[340, 0], [1000, 170], [1000, 1000]], sides, front ? -Math.PI / 2 : 0, front ? Math.PI : 2 * Math.PI);
  return k.group(k.many(g, list.map(([x, y, z, r, h, a = 0]) => [mm(x), mm(y), mm(z), a, mm(r), mm(h), mm(r)]), hint), k.many(new k.T.PlaneGeometry(1.2, 1.1), list.map(([x, y, z, r, h, a = 0]) => [mm(x + r * 1.01 * Math.sin(a)), mm(y + h * .17 + r * .75), mm(z + r * 1.01 * Math.cos(a)), a, mm(r)]), M.hollow));
}
/** A bellows like a book that lies on y = 0 with its back at z = 0. a: how far it is open. */
const book = (k, w, l, a, n, wood) => k.group(lean(k, new k.T.BoxGeometry(mm(w), mm(14), mm(l)).translate(0, 0, mm(-l / 2)), [[0, .007, 0], [0, .014, 0, a]], wood), lean(k, new k.T.BoxGeometry(mm(w - 14), mm(7), mm(l - 10)).translate(0, 0, mm(-l / 2)), Array.from({ length: n }, (_, i) => [0, .012, 0, a * (i + 1) / (n + 1)]), M.leather), side([[-20, 10], [-l + 24, 10], [(-l + 24) * Math.cos(a), 10 + (l - 24) * Math.sin(a)]], -w / 2 + 18, w / 2 - 18, shade(M.leather, -.14)));

/** The right hand plays, and the left hand moves the bellows at the back. */
function portative(k) {
  const wood = M.pear, row = q => Array.from({ length: 13 }, (_, i) => { const t = (i + q / 2) / 12.5; return [-160 + 320 * t, 112, 30 - q * 36, 11.5 - 5 * t, 690 * 2 ** (-1.55 * t)]; });
  return k.group(block(k, [-190, 190], [0, 112], [58, -40], wood), block(k, [-196, 196], [98, 114], [64, -46], shade(wood, -.12)), pipes(k, [...row(1), ...row(0)], M.steel, { sides: 7 }), k.weld(k.group(block(k, [-190, -174], [112, 830], [22, -8]), block(k, [174, 190], [112, 420], [22, -8]), k.bar([-.182, .56, .046], [.182, .25, .046], .007, wood, 4), k.bar([-.182, .56, -.026], [.182, .25, -.026], .007, wood, 4)), wood),
    k.many(new k.T.BoxGeometry(mm(17), mm(9), mm(44)), Array.from({ length: 26 }, (_, i) => [mm(-156 + (i >> 1) * 26), mm(i % 2 ? 78 : 48), mm(78 - (i % 2) * 12)]), M.ivory), k.at(k.turn(k.turn(book(k, 330, 330, .5, 4, wood), Math.PI / 2, 0, 0), 0, Math.PI, 0), 0, .004, mm(-42)));
}
/** The two bellows lie behind the keys, where a helper lifts them in turn. */
function regal(k, s) {
  const { y, W, deep, wood } = s, t = y - 96, h = W / 2;
  return k.group(block(k, [-h, h], [t - 34, t], [-36, -deep - 20], M.maple), k.many(taper(k, 50, 60, t - 34), [[-1, -90], [1, -90], [-1, -deep + 40], [1, -deep + 40]].map(([i, z]) => [mm(i * (h - 60)), 0, mm(z)]), shade(M.maple, -.14)), k.weld(k.group(block(k, [-350, 350], [t, y - 22], [-2, -380]), both(k, [302, 350], [y - 22, y + 26], [-2, -380])), wood), keys(k, { low: 36, high: 81, w: 22, long: 120, y, z: -8 }), block(k, [-302, 302], [y - 22, y + 4], [-130, -380], shade(wood, .1)),
    k.many(lathe(k, [[1000, 0], [1000, 700], [1300, 1000]], 6), Array.from({ length: 46 }, (_, i) => [mm(-288 + 12.8 * i), mm(y + 4), mm(i % 2 ? -178 : -156), 0, mm(6.4 - i * .05), mm(78 - i), mm(6.4 - i * .05)]), M.brass), block(k, [-302, 302], [y + 4, y + 62], [-206, -220], shade(wood, .06)),
    [-1, 1].map(i => k.at(k.group(book(k, h - 10, deep - 390, i < 0 ? .34 : .13, i < 0 ? 5 : 3, wood), k.at(k.turn(block(k, [-70, 70], [22, 56], [-deep + 620, -deep + 480], M.iron), i < 0 ? .34 : .13, 0, 0), 0, 0, 0)), mm(i * (h - 5) / 2), mm(t), mm(-388))));
}

const SPOT = 1750; // z of the organist in front of the case
/** A big organ, after the cases of the Baroque in the Netherlands and the north of Germany, but only 9 m high. The console is turned, as in many French churches: the organist sits with his back to the pipes and sees the church. */
function organ(k) {
  const wood = M.darkVarnish, trim = shade(wood, .1), half = (pts, x, y, hint) => k.at(k.group(k.many(lathe(k, pts, 8, -Math.PI / 2, Math.PI), [[0, 0, 0]], hint)), mm(x), mm(y), mm(-441)), towers = [[-2480, 2900, 7300, 640, 5, 112], [0, 3700, 8000, 760, 7, 96], [2480, 2900, 7300, 640, 5, 112]];
  const round = towers.flatMap(([x, a, b, R, n, r]) => Array.from({ length: n }, (_, i) => { const t = (i - (n - 1) / 2) / n * 2.95; return [x + (R - r - 60) * Math.sin(t), a, -420 + (R - r - 60) * Math.cos(t), r, (b - a) * (1 - .1 * Math.abs(t)), t * .8]; }));
  const field = [-1, 1].flatMap(s => [[3500, 1650], [5380, 1250]].flatMap(([y, h]) => Array.from({ length: 8 }, (_, i) => [s * (870 + i * 130), y, -330, 50 - i * 2, h * (1 - .055 * i)])));
  const crown = (x, y, u) => k.group(k.at(k.cyl(mm(90 * u), mm(60 * u), mm(260 * u), M.gold, 6), mm(x), mm(y), -.42), k.at(k.ball(mm(120 * u), M.gold, 6), mm(x), mm(y + 340 * u), -.42), k.at(k.cyl(mm(70 * u), 0, mm(330 * u), M.gold, 5), mm(x), mm(y + 430 * u), -.42)), leaf = (s, y) => prism([[s * 800, y], [s * 1850, y], [s * 1850, y - 560], [s * 1560, y - 420], [s * 1250, y - 190], [s * 800, y - 90]], -300, -280, M.gold);
  return k.at(k.group(block(k, [-2250, 2250], [0, 2900], [-420, -1500], wood), k.weld(k.group([-1650, -560, 560, 1650].map(x => block(k, [x - 440, x + 440], [350, 2450], [-400, -422])), block(k, [-2330, 2330], [0, 220], [-370, -1500])), trim), k.weld(k.group(block(k, [-3080, 3080], [2900, 7000], [-440, -1500]), block(k, [-760, 760], [7000, 7900], [-440, -1500])), shade(wood, -.08)),
    k.weld(k.group(block(k, [-1880, 1880], [2900, 3060], [-250, -440]), [-1, 1].flatMap(s => [block(k, [s * 1335 - 560, s * 1335 + 560], [3320, 3500], [-240, -440]), block(k, [s * 1335 - 560, s * 1335 + 560], [5200, 5380], [-240, -440]), block(k, [s * 1335 - 600, s * 1335 + 600], [6900, 7120], [-200, -1500])])), trim),
    towers.flatMap(([x, a, b, R]) => [half([[R * .1, -R * 1.05], [R * .55, -R * .75], [R * .8, -R * .3], [R, -130], [R, 0], [0, 0]], x, a, trim), half([[R * .92, -160], [R, -60], [R * 1.12, 130], [0, 130]], x, b, trim)]), k.weld(k.group(towers.map(([x, , b, , n]) => crown(x, b + 130, n > 5 ? 1.15 : .85))), M.gold), k.weld(k.group([-1, 1].flatMap(s => [leaf(s, 6900), leaf(s, 5200)])), M.gold), pipes(k, [...round, ...field], M.steel, { sides: 5, front: true }),
    k.at(k.turn(console3(k), 0, Math.PI, 0), 0, 0, mm(SPOT + SEAT))), 0, 0, mm(-(SPOT + 1230 - 1500) / 2));
}
/** The console of an organ: three rows of keys like steps, knobs at both sides, and the pedals. It is low, so that the organist can look over it. The long keys of a row are one piece: nobody stands close enough to count them. */
function console3(k) {
  const wood = M.maple, sharps = plan({ low: 36, high: 96, w: 23.5, sharp: 11 }).filter(q => q.black);
  return k.group(k.weld(k.group(both(k, [470, 830], [0, 860], [-130, -640]), block(k, [-830, 830], [560, 690], [-20, -640]), block(k, [-830, 830], [0, 872], [-480, -640])), wood), k.weld(k.group([0, 1, 2].map(i => block(k, [-424, 424], [690 + i * 60, 730 + i * 60], [-30 - i * 105, -480]))), M.ivory), k.many(new k.T.PlaneGeometry(.013, .068).rotateX(-Math.PI / 2), [0, 1, 2].flatMap(i => sharps.map(q => [mm(q.x), mm(736 + i * 60), mm(-100 - i * 105)])), M.ebony), k.weld(k.group(k.at(k.turn(block(k, [-210, 210], [0, 170], [-8, 8]), -.3, 0, 0), 0, .87, -.56), [-540, 0, 540].map(x => block(k, [x - 240, x + 240], [90, 840], [-636, -648]))), shade(wood, -.2)),
    k.many(hood(k, 30, 30, 34), [-1, 1].flatMap(s => Array.from({ length: 8 }, (_, i) => [mm(s * (530 + (i % 4) * 80)), mm(790 + (i >> 2) * 52), mm(-98)])), M.ivory), k.many(hood(k, 40, 18, 620), Array.from({ length: 15 }, (_, i) => [mm(-490 + i * 70), mm(20), mm(390)]), shade(wood, -.2)), k.weld(k.group(block(k, [-650, 650], [425, 460], [SEAT - 160, SEAT + 160]), both(k, [600, 640], [0, 425], [SEAT - 140, SEAT + 140])), wood));
}

// ---- Others ----
/** Glass bowls on a rod, one in the other. The rims of the short keys are gold, and the foot turns the wheel. */
function armonica(k, s) {
  const { W, deep, wood } = s, h = W / 2, axis = 850, n = 37, rod = -deep / 2, disc = (() => { const g = new k.T.CylinderGeometry(1, .84, 1, 12).rotateZ(-Math.PI / 2), i = [...g.index.array]; g.setIndex(i.slice(0, 12 * 9)); return g; })(), bowls = Array.from({ length: n }, (_, i) => { const r = 115 * (38 / 115) ** (i / (n - 1)); return { gold: [1, 3, 6, 8, 10].includes((i + 7) % 12), at: [mm(-h + 60 + i * 22), mm(axis), mm(rod), 0, .015, mm(r), mm(r)] }; });
  const plan2 = [[h, -46], [h, -deep + 46], [-h, -deep], [-h, 0]], inn = [[-h + 14, -14], [-h + 14, -deep + 14], [h - 14, -deep + 58], [h - 14, -58]], taperUp = m => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < .7) p.setY(i, p.getY(i) + (p.getX(i) + mm(h)) * .15); return m; };
  return k.group(taperUp(plate(plan2, 580, 850, wood, [inn])), taperUp(plate(inn, 582, 600, wood)), k.many(disc, bowls.filter(b => !b.gold).map(b => b.at), M.pearl), k.many(disc, bowls.filter(b => b.gold).map(b => b.at), M.gold), k.bar([mm(-h - 90), mm(axis), mm(rod)], [mm(h), mm(axis), mm(rod)], .007, M.iron, 6),
    k.at(k.turn(k.cyl(.23, .23, .034, shade(wood, .1), 20), 0, 0, Math.PI / 2), mm(-h - 40), mm(axis), mm(rod)), k.bar([mm(-h - 57), mm(axis - 226), mm(rod)], [mm(-h - 57), .08, mm(rod + 60)], .005, M.leather, 4), k.weld(k.group(k.at(k.turn(block(k, [-160, 160], [0, 14], [0, -230], wood), .04, 0, 0), mm(-120), .004, mm(20)), k.bar([mm(-h - 60), .06, mm(rod + 60)], [mm(-120), .03, mm(rod + 60)], .012, wood, 4)), wood),
    k.at(k.turn(k.turn(prism([[-h, 0], [h, 0], [h, 125], [-h, 250]], -6, 6, wood), -2.95, 0, 0), 0, -.05, 0), 0, mm(axis), mm(-deep + 14)), k.many(lathe(k, [[14, 0], [22, 60], [14, 110], [26, 420], [26, 600]], 7), [[-h + 40, -40], [-h + 40, -deep + 40]].map(([x, z]) => [mm(x), 0, mm(z)]), wood), k.many(lathe(k, [[14, 0], [22, 60], [14, 110], [26, 500], [26, 712]], 7), [[h - 40, -80], [h - 40, -deep + 80]].map(([x, z]) => [mm(x), 0, mm(z)]), wood));
}
/** Bells in a steel frame, and below them the wooden levers, which the player strikes with the fists. Thin wires go up to the clappers. */
function carillon(k, s) {
  const { W, deep } = s, h = W / 2, zb = -deep / 2 + 280, bell = n => lathe(k, [[1000, 0], [840, 170], [640, 560], [540, 1080], [300, 1330], [0, 1380]], n), row = (y, list) => { const sum = list.reduce((a, r) => a + 2 * r, 0), gap = (W - 160 - sum) / (list.length + 1); let x = -h + 80 + gap; return list.map(r => { const at = [mm(x + r), mm(y - r * 1.38 - 60), mm(zb), 0, mm(r)]; x += 2 * r + gap; return at; }); };
  const big = row(3080, [400, 330, 270]), small = row(3800, [205, 185, 165, 150, 138, 126]), least = row(4280, [112, 104, 96, 90, 84, 78, 72, 66, 60]), oak = M.maple, stick = hood(k, 26, 26, 330), lever = (n, y, z, w) => Array.from({ length: n }, (_, i) => [mm((i - (n - 1) / 2) * w), mm(y), mm(z)]);
  return k.group(k.weld(k.group([-1, 1].flatMap(i => [block(k, [i * (h - 40) - 40, i * (h - 40) + 40], [0, 4520], [zb + 440, zb + 360]), block(k, [i * (h - 40) - 40, i * (h - 40) + 40], [0, 4520], [zb - 360, zb - 440]), ...[2000, 3080, 3800, 4280, 4440].map(y => block(k, [i * (h - 40) - 30, i * (h - 40) + 30], [y, y + 80], [zb + 360, zb - 360]))]), [zb + 400, zb - 400].flatMap(z => [2000, 4440].map(y => block(k, [-h + 80, h - 80], [y, y + 80], [z + 30, z - 30]))), [2005, 3080, 3800, 4280].map(y => block(k, [-h + 60, h - 60], [y, y + 70], [zb + 35, zb - 35]))), shade(M.iron, .1)),
    k.many(bell(14), big, M.bronze), k.many(bell(9), small, M.bronze), k.many(bell(6), least, M.bronze), k.many(k.ball(mm(56), M.iron, 6), big.map(([x, y]) => [x, y - .1, mm(zb)]), M.iron),
    k.weld(k.group(both(k, [700, 770], [0, 1480], [-190, -290]), both(k, [700, 770], [0, 80], [0, -620]), block(k, [-700, 700], [1380, 1480], [-190, -290]), block(k, [-700, 700], [800, 850], [-190, -290]), block(k, [-700, 700], [1020, 1050], [-190, -290]), block(k, [-700, 700], [330, 380], [-190, -290])), oak), k.many(stick, lever(21, 918, 0, 60), oak), k.many(stick, [...lever(20, 998, -50, 60)].filter((_, i) => ![2, 6, 9, 13, 16].includes(i)), shade(oak, -.2)), k.many(hood(k, 34, 30, 170), lever(12, 205, -145, 80), shade(oak, -.1)),
    cords(k, [...big, ...small].flatMap(([x, y]) => [[x * .52, .95, 2.04, -.24], [x, 2.04, y - .02, mm(zb)]]), 6, M.steel));
}

// ---- A chest with pipes, a grand piano with bolts between its strings, and steel bars with keys ----
/** The chest organ. Its keys stick out at the top of the front, and one sees its square wooden pipes on both sides. The two doors are on the side of the audience. */
function chest(k, s) {
  const { W, H, base, shelf, deep, y, wood } = s, h = W / 2, F = -shelf, B = -deep, n = 11, y0 = base + 60, up = H - 330, hole = h - 95, tall = i => 430 * 2 ** (-i / 9), at = i => -hole + 45 + (2 * hole - 90) * i / (n - 1), dark = shade(wood, -.1), two = [[F - 34, 1], [B + 34, -1]], box = (w, a, d) => new k.T.BoxGeometry(mm(w), a, mm(d)).translate(0, a / 2, 0);
  const frame = z => [block(k, [-h, h], [base, y0], z), block(k, [-h, h], [up, H - 24], z), ...both(k, [hole, h], [y0, up], z)], door = i => k.at(k.turn(k.group(block(k, [0, i * hole].sort((a, b) => a - b), [y0 + 4, up - 4], [-10, 10], wood), block(k, [i * 60, i * (hole - 60)].sort((a, b) => a - b), [y0 + 60, up - 60], [-13, 13], shade(wood, .12))), 0, i * 1.95, 0), mm(-i * hole), 0, mm(B - 12));
  return k.group(block(k, [-h - 34, h + 34], [0, base], [F + 26, B - 26], dark), k.weld(k.group(frame([F, F - 22]), frame([B + 22, B]), both(k, [h - 22, h], [base, H - 24], [F - 22, B + 22])), wood), block(k, [-h - 14, h + 14], [H - 24, H], [F + 12, B - 14], dark), block(k, [-h + 24, h - 24], [y0 - 40, up + 30], [F - 90, B + 90], M.hollow),
    k.many(box(56, 1, 50), two.flatMap(([z, d]) => Array.from({ length: n }, (_, i) => [mm(d * at(i)), mm(y0 - 6), mm(z), 0, 1 - i * .035, mm(tall(i)), 1])), M.spruce), k.many(box(44, mm(26), 4), two.flatMap(([z, d]) => Array.from({ length: n }, (_, i) => [mm(d * at(i)), mm(y0 + 74), mm(z + d * 26), 0, 1 - i * .035, 1, 1])), M.hollow), k.many(box(30, mm(34), 30), two.flatMap(([z, d]) => Array.from({ length: n }, (_, i) => [mm(d * at(i)), mm(y0 - 6 + tall(i)), mm(z)])), M.pear),
    k.weld(k.group(block(k, [-430, 430], [y - 58, y - 20], [0, F]), both(k, [386, 430], [y - 20, y + 30], [0, F])), dark), keys(k, { low: 36, high: 89, w: 24, long: 150, y, z: -22 }), block(k, [-386, 386], [y - 20, y + 34], [-172, F], wood), k.many(new k.T.CylinderGeometry(mm(24), mm(24), mm(44), 9).rotateZ(Math.PI / 2), [[mm(-452), mm(y + 2), mm(-40)], [mm(452), mm(y + 2), mm(-40)]], M.ebony),
    k.many(new k.T.CylinderGeometry(mm(17), mm(13), mm(40), 8).rotateX(Math.PI / 2), [-1, 1].flatMap(i => [0, 1].map(j => [mm(i * (478 + 50 * j)), mm(y + 40), mm(F + 20)])), M.ivory), k.at(k.turn(k.group(block(k, [-290, 290], [0, 235], [-7, 7], wood), block(k, [-290, 290], [0, 16], [7, 42], dark)), -.42, 0, 0), 0, mm(H), mm(F - 120)), [-1, 1].map(door), k.many(new k.T.BoxGeometry(mm(16), mm(22), mm(190)), [-1, 1].map(i => [mm(i * (h + 8)), mm(H - 190), mm((F + B) / 2)]), M.iron));
}
/** A shorter grand piano without its music desk. The bolts, screws and strips of rubber are three times as large as real ones, or a small drawing would lose them. things: [kind, x, z, lean], each one between the strings. */
const BABY = GRAND.filter((_, i) => i < 2 || i > 19 || i % 2).map(([x, z]) => [x * .95, z > -700 ? z : -620 + (z + 620) * .557]);
const THINGS = [['rubber', -590, -800, .1], ['eraser', -470, -960, -.25], ['bolt', -400, -780, .1], ['rubber', -290, -1050, .2], ['screw', -260, -800, -.14], ['nuts', -130, -960, .12], ['bolt', -30, -790, -.08], ['rubber', 80, -900, -.15], ['bolt', 60, -1130, .16], ['screw', 200, -790, .1], ['nuts', 300, -950, -.12], ['screw', 420, -800, .14], ['bolt', 545, -850, -.1], ['screw', -330, -1290, -.1], ['bolt', -120, -1330, .1]];
function prepared(k, s) {
  const { W, y0, top, y, wood, low, high, w } = s, deck = top - 110, rim = [[W / 2, -300], ...BABY, [-W / 2, -300]], leg = [[-600, -300], [600, -300], [-330, -1540]].map(([x, z]) => [mm(x), 0, mm(z)]), of = (...n) => THINGS.filter(t => n.includes(t[0])).map(([, x, z, a]) => [mm(x), mm(deck + 20), mm(z), a, 0, -a]), flat = (n, d) => THINGS.filter(t => t[0] === n).map(([, x, z, a]) => [mm(x), mm(deck + d), mm(z), 0, a, a * .5]);
  return k.group(wing(k, { ...s, path: BABY, deck, wall: 42, well: 300, from: 720, flap: 120 }), k.weld(k.group(cheeks(k, W, 120, y0, y + 125, top, 300, wood), block(k, [-130, 130], [70, 130], [-300, -420]), both(k, [70, 95], [130, y0], [-345, -375])), wood), k.weld(k.group(block(k, [-W / 2 + 120, W / 2 - 120], [y0, y - 14], [-4, -300]), k.at(k.turn(block(k, [-W / 2 + 120, W / 2 - 120], [0, 150], [-8, 8]), -.12, 0, 0), 0, mm(y), mm(-196))), shade(wood, .06)), keys(k, { low, high, w, y, z: -30 }), plate(inset(rim, 60), deck + 12, deck + 24, M.gold),
    strings(k, Array.from({ length: 11 }, (_, i) => [[-300 + 92 * i, deck + 40, -520], [-480 + 100 * i, deck + 40, [-1610, -1600, -1580, -1500, -1400, -1270, -1130, -1020, -930, -850, -780][i]]]), 8, M.steel), strings(k, Array.from({ length: 5 }, (_, i) => [[-640 + 62 * i, deck + 62, -520], [-420 + 70 * i, deck + 62, -1660 + 30 * i]]), 14, M.copper), block(k, [-660, 640], [deck + 60, deck + 85], [-690, -712], M.black),
    lean(k, lathe(k, [[17, 0], [17, 150], [44, 150], [44, 190], [0, 190]], 6), of('bolt', 'nuts'), M.steel), lean(k, lathe(k, [[50, 78], [50, 108], [17, 108]], 6), of('nuts'), M.copper), lean(k, lathe(k, [[7, 0], [19, 60], [19, 120], [46, 158], [0, 166]], 8), of('screw'), M.brass), lean(k, new k.T.BoxGeometry(mm(84), mm(8), mm(13)).translate(0, mm(166), 0), of('screw'), M.black), lean(k, new k.T.BoxGeometry(mm(230), mm(38), mm(58)), flat('rubber', 78), M.grey), lean(k, new k.T.BoxGeometry(mm(180), mm(54), mm(80)), flat('eraser', 92), { ...M.felt, tone: .74 }),
    k.many(lathe(k, [[38, 0], [42, 50], [40, 200], [62, 430], [62, y0]], 8), leg, wood), k.many(new k.T.BoxGeometry(mm(26), mm(12), mm(150)), [-75, 0, 75].map(x => [mm(x), mm(80), mm(-255)]), M.brass));
}
/** The glockenspiel of Papageno: two side walls with a box between them, and the steel bars lie open on its top. A bronze ball on a thin arm waits over each bar. */
function bells(k, s) {
  const { W, H, deep, shelf, bed, y, wood, low, high, w } = s, h = W / 2, F = -shelf, dark = shade(wood, -.12), naturals = 26, step = (W - 110) / naturals, X = i => -h + 55 + step * (i + .5), bar = new k.T.BoxGeometry(mm(step * .78), mm(12), 1), sharps = Array.from({ length: naturals - 1 }, (_, i) => i).filter(i => ![2, 6].includes(i % 7)), long = i => 190 - 4.2 * i, high2 = H + 26;
  return k.group(both(k, [h - 28, h], [0, H - 30], [-2, -deep], wood), k.weld(k.group(block(k, [-h + 28, h - 28], [bed, y - 18], [-6, F]), both(k, [h - 116, h - 28], [y - 18, y + 40], [-6, F]), block(k, [-h + 28, h - 28], [bed, H - 90], [F, -deep + 14])), shade(wood, .04)), keys(k, { low, high, w, long: 145, y, z: -30 }), block(k, [-h + 60, h - 60], [bed + 40, H - 130], [-deep + 14, -deep + 6], dark), strip(k, [[[-h + 28, h - 28], [H - 90, H - 30], [F, F - 18]], [[-h + 28, h - 28], [H - 90, H - 30], [-deep + 18, -deep]]], wood), block(k, [-h + 28, h - 28], [H - 90, H - 78], [F - 18, -deep + 18], M.felt),
    k.many(bar, Array.from({ length: naturals }, (_, i) => [mm(X(i)), mm(H - 26), mm(F - 118), 0, 1, 1, mm(long(i))]), M.steel), k.many(bar, sharps.map(i => [mm(X(i) + step / 2), mm(high2 - 14), mm(-deep + 92), 0, 1, 1, mm(long(i) * .8)]), M.silver), strip(k, [[[-h + 30, h - 30], [H - 62, H - 32], [F - 60, F - 72]], [[-h + 30, h - 30], [H - 62, H - 32], [F - 164, F - 176]], [[-h + 30, h - 30], [H - 62, H + 4], [-deep + 66, -deep + 54]]], dark),
    k.many(new k.T.CylinderGeometry(mm(3), mm(3), mm(120), 4, 1, true).rotateX(-1.1).translate(0, mm(28), mm(-54)), Array.from({ length: naturals }, (_, i) => [mm(X(i)), mm(H - 26), mm(F + 4)]), M.pear), k.many(new k.T.IcosahedronGeometry(mm(13), 0), Array.from({ length: naturals }, (_, i) => [mm(X(i)), mm(H + 28), mm(F - 104)]), M.bronze),
    block(k, [90, 210], [58, 72], [F + 70, F - 90], M.brass), k.bar([.15, mm(70), mm(F - 80)], [.15, mm(bed), mm(F - 80)], mm(7), M.steel, 5), block(k, [-h + 28, h - 28], [70, 130], [-deep + 120, -deep + 90], dark));
}

const CHEST = { W: 1120, H: 1100, base: 270, shelf: 200, deep: 760, y: 905, wood: M.maple };
const keyset = (low, high) => ({ low, high });
/** at, turn: the place in the hands of the figure of build/player.js. */
export default {
  'harpsichord': desk(harpsichord, { W: 980, deep: 2380, path: [...BENT, [-490, -2380]], y0: 640, top: 930, y: 748, w: 22.6, ...keyset(29, 89), wood: shade(M.paint, -.25), inner: M.ivory, reach: 75 }),
  'fortepiano': desk(fortepiano, { W: 1020, deep: 2190, path: [...BENT.map(([x, z]) => [x + 20, z * .92]), [-510, -2190]], y0: 600, top: 870, y: 725, w: 22.4, ...keyset(29, 91), wood: M.varnish, reach: 80 }),
  'grand-piano': desk(grand, { W: 1560, deep: 2740, path: GRAND, y0: 620, top: 1000, y: 745, ...keyset(21, 108), wood: M.black, seat: M.plastic }),
  'toy-piano': desk(toy, { W: 610, deep: 686, path: TOY, table: 280, y0: 610, top: 822, y: 715, w: 22, ...keyset(53, 89), wood: M.varnish, reach: 60, apart: 130, wide: 400 }),
  'square-piano': desk(square, { W: 1265, deep: 470, y0: 600, top: 763, x: -150, y: 712, w: 22, keyW: 792, ...keyset(29, 89), lid: 460, name: M.maple, wood: M.varnish, reach: 75, apart: 170 }),
  'clavichord': desk(clavichord, { W: 1790, deep: 581, y0: 588, top: 774, x: -300, y: 712, w: 22, keyW: 792, ...keyset(29, 89), lid: 560, white: M.ebony, black: M.ivory, wood: shade(M.paint, -.2), inner: M.ivory, reach: 75, apart: 170 }),
  'virginal': desk(virginal, { W: 1523, deep: 480, y0: 610, top: 850, x: -250, y: 745, w: 24.4, keyW: 708, ...keyset(36, 84), lid: 470, white: M.ivory, wood: M.darkVarnish, inner: M.ivory, print: true, reach: 75, apart: 160 }),
  'upright-piano': desk(cabinet, { W: 1525, H: 1320, deep: 680, shelf: 300, arm: 140, bed: 610, y: 735, rear: 110, ...keyset(21, 108), wood: M.black, more: upright, seat: M.plastic, reach: 110 }),
  'player-piano': desk(cabinet, { W: 1570, H: 1390, deep: 760, shelf: 320, arm: 160, bed: 610, y: 735, rear: 110, ...keyset(21, 108), wood: M.walnut, more: player, reach: 110 }),
  'harmonium': desk(cabinet, { W: 1390, H: 1090, deep: 680, shelf: 300, arm: 262, bed: 610, y: 735, rear: 16, ...keyset(36, 96), flap: 60, wide: 440, wood: M.walnut, more: harmonium, reach: 110 }),
  'regal': desk(regal, { W: 910, deep: 1165, y: 716, wood: M.darkVarnish, reach: 75, apart: 150 }),
  'portative-organ': { make: k => k.group(k.at(portative(k), 0, 0, .06)), hold: { how: 'sit', turn: [0, -.75, 0], at: [.03, .565, .35], hands: [[-.085, .67, .44], [.14, .8, .23]], elbows: [[-1, -.6, .1], [1, -.6, -.1]] } },
  'pipe-organ': { make: k => k.group(organ(k)), hold: { how: 'sit', chair: false, at: [0, 0, -mm(SPOT - (SPOT + 1230 - 1500) / 2)], hands: [[-.2, .85, .5], [.2, .78, .42]] } },
  'glass-armonica': desk(armonica, { W: 910, deep: 300, y: 905, wood: M.walnut, hands: [[170, 910, 94], [170, 934, 72]] }),
  'accordion': { make: k => k.group(accordion(k)), hold: { how: 'sit', at: [.03, .57, .25], hands: [[-.22, .82, .335], [.285, .82, .28]], elbows: [[-1, -.5, -.1], [1, -.5, -.2]] } },
  'concertina': { make: concertina, hold: { how: 'stand', at: [0, 1.02, .3], hands: [[-.17, 1.1, .3], [.17, 1.1, .3]], elbows: [[-1, -.7, -.3], [1, -.7, -.3]] } },
  'bandoneon': { make: bandoneon, hold: { how: 'sit', at: [0, .487, .3], hands: [[-.365, .61, .33], [.365, .61, .33]], elbows: [[-1, -.5, -.3], [1, -.5, -.3]] } },
  'carillon': desk(carillon, { W: 2700, deep: 900, y: 905, reach: 60, apart: 260, wide: 900, wood: M.maple, seat: M.maple }),
  'celesta': desk(cabinet, { W: 1370, H: 1010, deep: 820, shelf: 300, arm: 250, bed: 610, y: 735, rear: 16, ...keyset(48, 108), wood: M.boxwood, more: celesta, reach: 110 }),
  'positive-organ': { make: k => k.group(k.at(chest(k, CHEST), 0, 0, mm(CHEST.deep / 2 - 60))), hold: { how: 'stand', turn: [0, Math.PI, 0], at: [0, 0, mm(CHEST.deep / 2 - 60 + 250)], hands: [[-.2, mm(CHEST.y + 42), .34], [.2, mm(CHEST.y + 42), .34]], elbows: [[-1, -.5, -.3], [1, -.5, -.3]] } },
  'prepared-piano': desk(prepared, { W: 1482, deep: 1800, path: BABY, y0: 620, top: 1000, y: 745, open: .95, ...keyset(21, 108), wood: M.black, seat: M.plastic }),
  'keyboard-glockenspiel': desk(bells, { W: 850, H: 960, deep: 590, shelf: 250, bed: 650, y: 745, w: 23.5, ...keyset(72, 115), wood: M.maple, seat: M.felt, wide: 440, reach: 80, apart: 130 }),
};
