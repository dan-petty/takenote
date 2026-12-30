// Drum kit, the usual five drums: bass drum 22 x 16 inches, toms 12 x 8, 13 x 9 and 16 x 16, snare drum 14 x 5.5. Hi-hats 14, crash 16 and ride 20 inches. Measures in millimeters.
// The drummer sits at -z and looks to the audience at +z, so the right hand is at -x. x = 0 is the middle of the bass drum.
import { M, shade } from '../core/materials.js';
import { at, bar, box, cyl, extrude, group, many, revolve, T, weld, washer } from '../core/kit.js';
import { CAST, CHROME, DARK, PI, add, aim, clampAt, cymbal, cymbalStand, drumstick, leanTo, line, mix, nod, real, rebound, stand, strip, stroke, tripod, unit, wingbolt } from './build/kit-and-metal.js';
import { pipe, skin, smooth } from './build/shapes.js';
import { clamp, skinHead, soon } from './build/skins.js';

export const meta = {
  id: 'drum-kit', name: 'Drum kit',
  caption: 'A percussion section for one player, in its parts. Press a field or a letter: the sticks and the two pedals show what makes the sound.',
  view: {},
};
const YAW = .1, SHELL = shade(M.varnish, -.12), WOOD = M.maple, FILM = M.white;
const away = (x, y, z) => [x * Math.cos(YAW) + z * Math.sin(YAW), y, z * Math.cos(YAW) - x * Math.sin(YAW)], polar = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

// ---- The drums. A drum stands on y = 0, its upper head at y = h.
/** The same piece upside down, for the lower head. */
const under = m => { const n = m.clone(); n.geometry = m.geometry.clone().rotateZ(PI); return n; };
/** A lug: a cast drop on the shell that holds the nut of a rod. Its top is at y = 0, the shell at z = 0. deep: how far it stands out. */
const lug = (deep, tall, wide = 12) => skin([[0, .78, .74], [-.07, 1, .97], [-.36, 1, 1], [-.66, .8, .74], [-.88, .5, .4], [-1, .16, .08]].map(([y, w, q]) => line(7, t => [Math.cos(PI * t) * w * wide, y * tall, Math.sin(PI * t) ** .6 * deep * q - 1])), {}, { ends: true });
/** A long lug in the middle of the shell of a snare drum. It serves both heads. */
const tubeLug = tall => skin([[0, .7, .75], [-3, 1, 1], [3 - tall, 1, 1], [-tall, .7, .75]].map(([y, w, q]) => line(6, t => [Math.cos(PI * t) * 7.6 * w, y, Math.sin(PI * t) ** .6 * 18 * q - 1])), {}, { ends: true });
/** The rod with its square head, which a drum key turns. The flange of the hoop is at y = 0. */
const rod = (long, r) => { const m = weld(group(bar([0, -long, 0], [0, 1, 0], 2.9, {}, 6), box(6.6, 9.5, 6.6, {}), cyl(6.6, 6.6, 1.8, {}, 8))); m.geometry.translate(0, 0, r); return m; };
/** A steel hoop with three flanges, for a head at y = 0. s: -1 for the lower head. */
const hoop = (R, s = 1) => revolve([[R + 4, -9], [R + 4, 10.5], [R + 10.6, 13], [R + 10.6, 11], [R + 6.4, 8.6], [R + 6.4, -6.8], [R + 18, -6.8], [R + 18, -9]].map(([r, y]) => [r, s * y]), { crease: .8 }, CHROME, 48);

/** d: width, h: height, n: rods for each head, first: the angle of the first one, free: how much of a rod one sees, tall: the length of a lug, one: long lugs for both heads, wall: the outline of the shell from below. */
function drum({ d, h, n, first, free, tall = 48, one, wall, hint = SHELL }) {
  const R = d / 2, ring = line(n - 1, t => first + t * (n - 1) / n * 2 * PI), screw = rod(free, R + 11.5), head = skinHead(R + 3.6, FILM, { rings: 8, seg: 48 }), spin = (m, y, more) => many(m, ring.map(a => [...polar(R, a, y), a]), { ...CAST, ...more }), rods = (m, y) => many(m, ring.map(a => [0, y, 0, a]), CHROME);
  head.node.position.y = h; const vent = first + PI / n;
  const body = group(revolve([...(wall || [[R, 1.4], [R, h - 1.4]]), [R - 6, h - 1.4], [R - 6, 1.4]], { crease: .9 }, hint, 48), stand(washer(6, 3, 1.6, CHROME, 12), polar(R - .4, vent, h * .5), [Math.sin(vent), 0, Math.cos(vent)]), at(hoop(R), 0, h, 0), hoop(R, -1), rods(screw, h - 6.8), rods(under(screw), 6.8), at(cyl(R + 3.6, R + 3.6, .8, FILM, 48), 0, -.4, 0));
  if (one) body.add(spin(tubeLug(one), (h + one) / 2)); else { const l = lug(21, tall); body.add(spin(l, h - 6.8 - free), spin(under(l), 6.8 + free)); }
  return { body, head, node: group(body, head.node), R, h };
}

// ---- Foot boards and chains.
const LONG = 263, UP = .366, HEELY = 22, TIP = LONG - 6; // TIP: where the chain holds the board
/** A foot board on its hinge, with the toe at +z. */
function board() {
  const side = [[-39, 0], [-41, 60], [-43, 110], [-40, 160], [-28, 205], [-19, 232], [-17, LONG]], plate = extrude([...side, ...side.map(([x, y]) => [-x, y]).reverse()], 7, M.steel); plate.geometry.rotateX(PI / 2);
  return group(plate, weld(group(line(6, t => at(box(mix(66, 46, t ** 2), 3.4, 11, {}), 0, 3.6, mix(18, 182, t)))), M.rubber), bar([-15, 1, TIP], [15, 1, TIP], 5.4, CAST, 10), bar([-41, -1, 0], [41, -1, 0], 4.6, CAST, 10));
}
/** The plate behind the hinge, for the heel. */
const heel = z => group(at(box(80, 13, 66, M.steel), 0, 6, z - 37), at(box(54, 3, 44, M.rubber), 0, 19.2, z - 37));
/** One link of the double chain, 8 mm long, hanging from y = 0. */
const link = () => weld(group([-4.8, 4.8].map(x => at(box(8, 6.6, 5.4, {}), x, -7.3, 0))));

/** The pedal of the bass drum. The origin is on the floor below the axle, and the head of the drum is 55 mm in front of it. set(a): the angle of the beater, from REST to HIT. */
const AXLE = 225, HEEL = -211, CAM = 31, ARM = 165, REST = -.72, HIT = .19;
function bassPedal() {
  const frame = group(weld(group(at(box(76, 5, 298, {}), 0, 0, -129), at(box(150, 7, 46, {}), 0, 0, -4), at(box(70, 5, 44, {}), 0, 0, 40), at(box(52, 7, 34, {}), 0, 18.4, 30), at(box(28, 20, 10, {}), 0, 4, 14)), DARK), weld(group([-1, 1].map(s => group(bar([s * 60, 5, 0], [s * 60, AXLE - 8, 0], 9.5, {}, 14), bar([s * 47, AXLE, 0], [s * 73, AXLE, 0], 18, {}, 22), at(box(30, 26, 40, {}), s * 60, 4, 0))), at(box(30, 9, 42, {}), 80, 22, -30), bar([92, 28, -34], [92, 50, -34], 3, {}, 8)), shade(DARK, .12)), heel(HEEL), wingbolt([22, 25, 28], [0, 1, 0], .8));
  const felt = revolve([[0, -23], [20, -23], [25, -18], [25, 14], [21, 20], [12, 23.4], [0, 24]], { crease: .3 }, shade(M.felt, .34), 28); felt.geometry.rotateX(PI / 2).translate(0, ARM, 0);
  const beater = group(bar([-95, 0, 0], [92, 0, 0], 5.6, CHROME, 6), bar([-9, 0, 0], [9, 0, 0], CAM, CAST, 28), bar([-10.4, 0, 0], [10.4, 0, 0], CAM - 9, CHROME, 24), at(box(24, 30, 24, DARK), 28, -6, 0), bar([28, 20, 0], [28, 40, 0], 6, DARK, 10), bar([28, 34, 0], [2, 80, 0], 4.2, CHROME, 12), bar([2, 79, 0], [0, ARM + 38, 0], 4.2, CHROME, 12), wingbolt([40, 8, 0], [1, 0, 0], .5), felt, bar([0, ARM, -22], [0, ARM, -27], 8, CHROME, 14), strip([92, 0, 0], [92, -8, -34], 12, 5));
  Object.assign(beater.children.at(-1).userData, CAST); beater.add(weld(group(line(9, t => { const a = REST + t * 2.3, o = group(at(box(8, 6.6, 5.4, {}), -4.8, -3.3, 0), at(box(8, 6.6, 5.4, {}), 4.8, -3.3, 0)); o.position.set(0, Math.sin(a) * CAM, Math.cos(a) * CAM); o.rotation.x = -a; return o; })), CAST)); beater.position.y = AXLE;
  const foot = board(), pull = many(link(), line(12, t => [0, -t * 96, 0]), CAST); foot.position.set(0, HEELY, HEEL); pull.position.set(0, AXLE, CAM);
  const coil = pipe(line(84, t => { const w = 9 * Math.min(1, 14 * t, 14 * (1 - t)); return [Math.cos(t * 21 * PI) * w, t * 160, Math.sin(t * 21 * PI) * w]; }), 1.8, M.steel, { sides: 4 }); coil.position.set(92, 46, -34);
  // The chain ties the toe to the wheel: when the toe goes down, the wheel turns, and the beater swings to the head. The spring brings it back.
  const set = a => {
    const sin = clamp(Math.sin(UP) - (a - REST) * CAM / TIP), dy = AXLE - HEELY - sin * TIP, dz = HEEL + Math.sqrt(1 - sin * sin) * TIP - CAM, c = Math.cos(a), s = Math.sin(a), y = AXLE - 8 * c + 34 * s - 46, z = 34 - 34 * c - 8 * s;
    beater.rotation.x = a; foot.rotation.x = -Math.asin(sin); pull.rotation.x = -Math.atan2(dz, dy); pull.scale.y = Math.hypot(dy, dz) / 104; coil.rotation.x = Math.atan2(z, y); coil.scale.y = Math.hypot(y, z) / 160;
  };
  set(REST); return { node: group(frame, beater, foot, pull, coil), set };
}

export default k => {
  // ---- Bass drum: it lies on its side, and the head that the beater strikes is at z = 0.
  const RB = 279, DB = 406, CY = 302, turnB = m => { m.rotation.x = PI / 2; m.position.y += CY; return m; }, eighth = line(7, t => PI / 8 + t * 7 / 4 * PI);
  const claw = extrude([[7, -26.4], [7, -30], [21, -30], [35, -19], [35, -11], [17.6, -11], [17.6, -26.4]].map(([r, y]) => [RB + r, y]), 24, {}); claw.geometry.rotateY(-PI / 2);
  const tee = weld(group(bar([0, -34, RB + 27], [0, 66, RB + 27], 3, {}, 6), bar([-20, -35, RB + 27], [20, -35, RB + 27], 3.6, {}, 8))), ends = many(claw, eighth.map(a => [0, 0, 0, a]), CAST), tees = many(tee, eighth.map(a => [0, 0, 0, a]), CHROME);
  const side = () => { const skin_ = skinHead(RB + 5, FILM, { rings: 9, seg: 56 }); return { skin: skin_, node: group(skin_.node, revolve([[RB + 5, -26], [RB + 17, -26], [RB + 17, 14], [RB + 5, 14]], {}, WOOD, 56), ends.clone(), tees.clone()) }; }, batter = side(), front = side();
  const bigLug = lug(32, 66, 14), spur = s => { const top = [s * 296, CY - 40, 296], foot = [s * 404, 12, 392], d = unit(add(foot, top, -1)); return group(bar(add(top, d, -46), add(foot, d, -24), 6.4, CHROME, 14), bar(add(foot, d, -28), foot, 10.5, M.rubber, 14), stand(at(cyl(17, 17, 24, CAST, 20)), add(top, [s, 0, 0], -20), [s, 0, 0]), wingbolt(add(top, [s, 0, 0], 4), [s, 0, 0], .85)); };
  const shell = group(turnB(group(revolve([[RB - 8, 2], [RB, 2], [RB, DB - 2], [RB - 8, DB - 2]], {}, SHELL, 56), many(under(bigLug), eighth.map(a => [...polar(RB, a, 50), a]), CAST), many(bigLug, eighth.map(a => [...polar(RB, a, DB - 50), a]), CAST))), spur(1), spur(-1), at(box(64, 7, 78, CAST), 0, CY + RB - 2, 265), at(cyl(22, 19, 34, CAST, 24), 0, CY + RB + 4, 265), wingbolt([0, CY + RB + 22, 286], [0, 0, 1], .8));
  const batterNode = turnB(batter.node), frontNode = front.node; frontNode.rotation.x = -PI / 2; frontNode.position.set(0, CY, DB);
  const pedal = bassPedal(); pedal.node.position.z = -55;

  // ---- Toms. Their middle and the axis on which they lean to the player.
  const POST = [0, 0, 265], tom = (d, h, c, n) => { const to = Math.atan2(POST[0] - c[0], POST[2] - c[2]), q = drum({ d, h, n: 6, first: to + PI / 6, free: 30, tall: 46 }), o = stand(q.node, add(c, n, -h / 2), n), r = q.R + 27, p = new T.Vector3(...polar(r, to, h * .5)).applyQuaternion(o.quaternion).add(o.position).toArray(); q.body.add(at(turnY(box(46, 54, 8, CAST), to), ...polar(q.R + 3, to, h * .5 - 27)), at(cyl(11, 11, 46, CAST, 18), ...polar(r, to, h * .5 - 23)), wingbolt(polar(r + 10, to, h * .5), [Math.sin(to), 0, Math.cos(to)], .7)); return { ...q, o, c, n, p }; }, turnY = (o, a) => { o.rotation.y = a; return o; };
  const high = tom(305, 203, [201, 772, 128], unit([-.06, .955, -.28])), middle = tom(330, 229, [-207, 782, 128], unit([.09, .955, -.27]));
  const ARM = 710, arm = (s, { p, n }) => { const from = [s * 34, ARM, 262]; return group(pipe(smooth([add(p, n, 62), add(p, n, 0), add(p, n, -34), add(p, n, -52), add([mix(p[0], from[0], .4), 0, mix(p[2], from[2], .4)], [0, 1, 0], mix(p[1] - 62, ARM, .5)), from], 24, .35), 5.6, CHROME, { sides: 8 }), stand(cyl(17, 17, 26, CAST, 22), [s * 34, ARM, 249], [0, 0, 1]), wingbolt([s * 34, ARM, 275], [0, 0, 1], .85)); };
  const holder = group(bar([0, CY + RB + 8, 265], [0, ARM + 12, 265], 12.6, CHROME, 22), at(box(84, 24, 22, CAST), 0, ARM - 12, 262), arm(1, high), arm(-1, middle));

  // ---- Floor tom on three legs.
  const FT = [-428, 214, -330], low = drum({ d: 406, h: 406, n: 8, first: PI / 8, free: 44, tall: 50 }), legAt = [0, 2.36, 3.93], FR = 203;
  const legs = legAt.map(a => { const P = (r, y) => polar(FR + r, a, y - FT[1]), u = [Math.sin(a), 0, Math.cos(a)]; return group(pipe(smooth([P(24, 474), P(24, 320), P(24, 120), P(27, 92), P(44, 52), P(52, 30)], 16, .3), 5.4, CHROME, { sides: 8 }), bar(P(50, 36), P(60, 1.5), 11, M.rubber, 14), at(turnY(box(34, 52, 28, CAST), a), ...P(14, 376)), wingbolt(P(29, 402), u, .75)); });
  const floor = at(group(low.node, legs), ...FT);

  // ---- Snare drum, its wires and its stand.
  const SN = [218, 505, -405], SH = 140, SR = 178, snare = drum({ d: 356, h: SH, n: 10, first: 0, free: 28, one: 70, hint: M.steel, wall: [[SR, 1.4], [SR, 60], [SR + 3.4, 64], [SR + 3.4, 76], [SR, 80], [SR, SH - 1.4]] }), THROW = PI / 10 + PI * .4;
  /** A piece on the shell from its outline [away from the shell, height], looked at from the side. */
  const fit = (a, pts, wide, m, side = 0) => { const o = extrude(pts, wide, m); o.geometry.translate(SR, 0, side).rotateY(a - PI / 2); return o; };
  const throwOff = group(fit(THROW, [[-1, 14], [9, 14], [13, 18], [13, 62], [9, 67], [-1, 67]], 26, CAST), fit(THROW, [[12, 26], [24, 26], [29, 32], [34, 84], [31, 92], [28, 85], [23, 42], [12, 42]], 15, CHROME), fit(THROW, [[12, 6], [20, 6], [20, 17], [12, 17]], 34, CHROME), [-10, 10].map(q => stand(cyl(3.6, 3.6, 3, CAST, 8), add(polar(SR + 20, THROW, 11.5), [Math.cos(THROW), 0, -Math.sin(THROW)], q), [Math.sin(THROW), 0, Math.cos(THROW)])), at(cyl(3, 3, 8, CHROME, 8), ...polar(SR + 8, THROW, 66)), at(cyl(6.6, 6.6, 12, CHROME, 12), ...polar(SR + 8, THROW, 72))), butt = group(fit(THROW + PI, [[-1, 8], [12, 8], [15, 12], [15, 34], [11, 40], [-1, 40]], 34, CAST));
  snare.body.add(throwOff, butt);
  const wires = group(many(pipe(line(32, t => [Math.cos(t * 16 * PI) * 1.7, -2.6 + Math.sin(t * 16 * PI) * 1.4, mix(-142, 142, t)]), .9, {}, { sides: 3 }), line(9, t => [mix(-24, 24, t), 0, 0]), shade(M.steel, -.2)), [-1, 1].map(s => group(at(box(56, 1.6, 20, CHROME), 0, -3.2, s * 150), at(box(32, .8, 24, M.white), 0, -2.6, s * 171)))); const wireNode = at(turnY(wires, THROW), SN[0], SN[1] - 1.4, SN[2]);
  const snareNode = at(snare.node, ...SN), basket = line(2, t => .35 + t * 4 * PI / 3), stay = weld(group(basket.flatMap(a => [strip(polar(20, a, 446), polar(150, a, 480), 15, 3.4), strip(polar(20, a, 412), polar(74, a, 454), 11, 3)])), CHROME), claws = weld(group(basket.map(a => group(strip(polar(140, a, 477), polar(SR + 20, a, 482), 13, 15), strip(polar(SR + 20, a, 490), polar(SR + 26, a, 490), 30, 15)))), M.rubber);
  const snareStand = at(group(tripod({ high: 250, low: 106, reach: 212, r: 12.7, turn: .26, wide: 8 }), bar([0, 74, 0], [0, 300, 0], 12.7, CHROME, 20), clampAt(276, 18, 2.2), bar([0, 290, 0], [0, 372, 0], 9.6, CHROME, 18), stand(cyl(15, 15, 26, CAST, 22), [-13, 384, 0], [1, 0, 0]), wingbolt([13, 384, 0], [1, 0, 0], .8), bar([0, 384, 0], [0, 462, 0], 8, CHROME, 14), at(cyl(20, 20, 20, CAST, 20), 0, 436, 0), at(cyl(18, 18, 16, CAST, 20), 0, 404, 0), stay, claws), SN[0], 0, SN[2]);

  // ---- Hi-hat. Its own axis is y, and its foot board points to the player at -z.
  const HAT = [588, 0, -392], TOE = .32, SEAT = 792, GAP = 28, hat = { d: 356, bell: 108, rise: 19, bow: 15, thick: 1.3, seg: 52, rings: [.5, .66, .82, .95] }, top = cymbal(hat), bottom = cymbal(hat), SHUT = SEAT + 2 * top.high + 3;
  const clutch = group(at(cyl(11, 11, 6, CHROME, 18), 0, -17, 0), at(cyl(13, 13, 9, M.felt, 20), 0, -11, 0), at(cyl(13, 12, 8, M.felt, 20), 0, .4, 0), at(cyl(12, 12, 3, CHROME, 20), 0, 9, 0), at(cyl(12, 12, 3, CHROME, 20), 0, 13.4, 0), at(cyl(6.6, 6.6, 26, CHROME, 14), 0, 12, 0), at(cyl(11, 11, 24, CAST, 20), 0, 34, 0), wingbolt([0, 46, 11], [0, 0, 1], .75)), topTilt = group(top.node), upper = group(topTilt, clutch);
  const lower = group(bottom.node); bottom.node.rotation.x = PI; lower.position.y = SEAT;
  const uprights = weld(group(extrude([[-46, 6], [-46, 196], [-34, 214], [34, 214], [46, 196], [46, 6], [33, 6], [33, 186], [26, 199], [-26, 199], [-33, 186], [-33, 6]], 24, {}), at(box(92, 8, 40, {}), 0, 0, 0)), DARK), hatFoot = board(); hatFoot.position.set(0, HEELY, -246);
  const drawn = group(bar([0, 180, 0], [0, 1052, 0], 3, CHROME, 10), at(cyl(9, 9, 16, CAST, 14), 0, 178, 0), many(link(), line(8, t => [0, 190 - t * 64, 0]), CAST)), HATLEGS = [PI / 3, PI, 5 * PI / 3].map(a => a + PI);
  const hatStand = at(turnY(group(uprights, weld(group([-1, 1].map(s => bar([s * 38, 4, -10], [s * 34, 4, -290], 3.6, {}, 8))), CHROME), heel(-246), hatFoot, drawn, tripod({ high: 372, low: 236, reach: 242, r: 14.3, turn: 0, legs: HATLEGS, brace: .5 }), bar([0, 208, 0], [0, 566, 0], 14.3, CHROME, 20), clampAt(540, 20, PI * .8), bar([0, 550, 0], [0, SEAT - 40, 0], 11, CHROME, 18), at(cyl(13, 19, 22, CAST, 20), 0, SEAT - 44, 0), at(cyl(23, 23, 5, CHROME, 22), 0, SEAT - 22, 0), at(cyl(19, 17, 15, M.felt, 22), 0, SEAT - 17, 0), wingbolt([19, SEAT - 33, 0], [1, 0, 0], .5)), TOE), ...HAT);
  /** The foot: 0 is up, and the two cymbals are open. 1 is down. */
  const press = q => { const dip = GAP * q; upper.position.y = SHUT + GAP - dip; drawn.position.y = -dip; hatFoot.rotation.x = -Math.asin(Math.sin(UP) - dip / LONG); };

  // ---- Crash on a straight stand, ride on a stand with an arm. Both lean to the player.
  const crash = { ...cymbal({ d: 406, bell: 118, rise: 20, bow: 20, thick: 1.2, seg: 52 }), hold: [566, 1252, 36], n: unit([-.18, .93, -.32]) }, ride = { ...cymbal({ d: 508, bell: 138, rise: 23, bow: 25, thick: 1.8, seg: 56 }), hold: [-586, 1040, -12], n: unit([.2, .955, -.22]) };
  for (const c of [crash, ride]) { c.tilt = group(c.node); c.o = stand(group(c.tilt), c.hold, c.n); }
  const stands = group(cymbalStand({ base: add(crash.hold, crash.n, -70).filter((_, i) => i !== 1), joints: [560, 890], hold: crash.hold, n: crash.n, reach: 290, turn: .05 }), cymbalStand({ base: [-756, 176], joints: [480], hold: ride.hold, n: ride.n, boom: 812, reach: 290, turn: 0 }));

  // ---- Stool and sticks.
  const stool = at(group(revolve([[0, 428], [150, 428], [163, 436], [167, 456], [165, 486], [154, 502], [128, 508], [0, 510]], { crease: .3 }, shade(M.leather, -.28), 40), pipe(line(40, t => polar(166, t * 2 * PI, 462)), 3, shade(M.leather, -.1), { sides: 6 }), at(cyl(46, 60, 12, CAST, 28), 0, 416, 0), bar([0, 70, 0], [0, 330, 0], 15.5, CHROME, 22), clampAt(296, 21, 1.4, 34), bar([0, 310, 0], [0, 420, 0], 12, M.steel, 20), tripod({ high: 246, low: 104, reach: 238, r: 15.5, turn: PI / 3 })), 150, 0, -838);
  const sticks = [group(drumstick()), group(drumstick())], Z = new T.Vector3(0, 0, 1), D = new T.Vector3();

  // ---- What each stroke does. The hands are near these points: 0 the right one, 1 the left one.
  const HANDS = [[-60, 800, -700], [360, 800, -720]], by = (hand, ...rest) => ({ hand, ...stroke(HANDS[hand], ...rest) });
  const mid = q => add(q.c, q.n, q.h / 2), UPW = [0, 1, 0], headOf = [SN[0], SN[1] + SH, SN[2]], floorHead = [FT[0], FT[1] + 406, FT[2]], onCymbal = (c, r) => add(c.hold, c.n, c.y(r));
  const HIT_ON = {
    37: by(1, headOf, UPW, [-86, 60], .066), 38: by(1, headOf, UPW, [6, 14], .15), 50: by(1, mid(high), high.n, [-10, -20], .2), 47: by(0, mid(middle), middle.n, [16, -20], .2), 43: by(0, floorHead, UPW, [30, -10], .16),
    49: { hand: 1, ...stroke([330, 1110, -640], onCymbal(crash, crash.R), crash.n, [-72, -190], -.2, 92, 7) }, 51: by(0, onCymbal(ride, 165), ride.n, [70, -148], .24, 0, 4.5), 53: by(0, onCymbal(ride, 40), ride.n, [16, -34], .3, 0, 4.5),
  };
  const hatTop = (q, r) => [HAT[0], SHUT + GAP * (1 - q) + top.y(r), HAT[2]]; HIT_ON[42] = by(0, hatTop(1, 130), UPW, [-88, -96], .2, 0, 4.5); HIT_ON[46] = by(0, hatTop(0, top.R), UPW, [-120, -131], -.16, 70, 7);
  const READY = [by(0, headOf, UPW, [-46, 8], .12), by(1, headOf, UPW, [46, 8], .12)], still = [[[-22, 1], [-.07, -1]], [[22, 1], [.1, -1]]].map(([[x], [dx]]) => ({ p: [SN[0] + x - dx * 200, SN[1] + SH + 20.5, SN[2] + 196], u: unit([dx, 0, -1]) }));
  const heads = { 38: snare.head, 37: snare.head, 50: high.head, 47: middle.head, 43: low.head }, wide = { 38: 11, 37: 4, 50: 13, 47: 14, 43: 17 };
  /** A head after the stroke: it goes in, and swings until the shell and the air have taken its energy. */
  const beat = (t, a, rate = 2.6, rest = .55) => a * Math.cos(t * rate * 2 * PI) * Math.exp(-t / rest);
  const ALL = [snare.head, high.head, middle.head, low.head, batter.skin, front.skin], CROSS = HIT_ON[37];
  const act = (note, t = 0) => {
    for (const h of ALL) if (h.busy) { h.move(0, 0); h.busy = false; }
    leanTo(crash.tilt, 0, 1, 1); leanTo(ride.tilt, 0, 1, 1); leanTo(topTilt, 0, 1, 1); wireNode.position.y = SN[1] - 1.4; pedal.set(REST); press(note === 42 ? 1 : note === 44 ? soon(t, .07) : 0);
    if (note == null) { for (let i = 0; i < 2; i++) aim(sticks[i], still[i].p, still[i].u, UPW); return; }
    const up = rebound(t), hit = HIT_ON[note]; for (let i = 0; i < 2; i++) if (hit?.hand !== i) aim(sticks[i], READY[i].p, READY[i].u, UPW, .26, 46);
    if (hit && hit !== CROSS) aim(sticks[hit.hand], hit.p, hit.u, hit.n, .52 * up, 52 * up);
    // The side stick: the tip stays on the skin, and the shaft goes up and down on the hoop.
    if (hit === CROSS) { D.set(hit.u[0], hit.u[1] + .3 * up, hit.u[2]).normalize(); sticks[1].quaternion.setFromUnitVectors(Z, D); sticks[1].position.set(hit.p[0], hit.p[1], hit.p[2]); }
    if (heads[note]) { heads[note].move(0, -beat(t, wide[note])); heads[note].busy = true; if (heads[note] === snare.head) wireNode.position.y -= 9 * Math.abs(Math.sin(t * 5.2 * PI)) * Math.exp(-t / .4); }
    if (note === 36) { pedal.set(mix(HIT, REST * .62, up ** 1.5)); batter.skin.move(0, beat(t, 26, 1.9)); front.skin.move(0, -beat(Math.max(0, t - .05), 20, 1.9)); batter.skin.busy = front.skin.busy = true; }
    if (note === 49) leanTo(crash.tilt, nod(t, .4, 1.3, 1.6), -70, -178); if (note === 51) leanTo(ride.tilt, nod(t, .1, 1, 1.4), 70, -148); if (note === 53) leanTo(ride.tilt, nod(t, .05, 1, 1.2), 16, -34); if (note === 46) leanTo(topTilt, nod(t, .11, 1.7, .9), -108, -118);
  };
  act(null);

  const part = (name, note, explode, ...pieces) => ({ name, note, node: real(YAW, ...pieces), explode: Array.isArray(explode[0]) ? explode.map(e => away(...e)) : away(...explode) });
  const parts = [
    part('Bass drum', 'The deep heartbeat of the kit. It lies on its side, so that a foot can play it.', [0, 0, 0], shell),
    part('Front head', 'The second skin of the bass drum. The air inside pushes it, and it sends the sound to the audience.', [0, 0, .42], frontNode),
    part('Batter head', 'The skin that the beater strikes.', [0, 0, -.3], batterNode),
    part('Bass pedal', 'The foot pulls a chain, the chain turns an axle, and the beater swings to the skin.', [0, 0, -.7], pedal.node),
    part('Tom holder', 'One post on the bass drum carries both toms. Each arm can turn.', [0, .16, 0], holder),
    part('High tom', 'The smallest drum of the kit, 30 cm wide.', [.12, .42, 0], high.o),
    part('Middle tom', 'A little wider and deeper than the high tom, so it sounds lower.', [-.12, .42, 0], middle.o),
    part('Floor tom', 'The lowest drum for the sticks. It stands on its own three legs.', [-.6, 0, -.8], floor),
    part('Snare drum', 'A shallow drum with a sharp crack. It marks the beats two and four.', [0, .3, -1.03], snareNode),
    part('Snares', 'Thin steel wires below the lower skin. They jump and rattle at each stroke.', [0, .14, -1.03], wireNode),
    part('Snare stand', 'Three arms hold the drum by its lower hoop.', [0, 0, -1.03], snareStand),
    part('Upper hi-hat', 'It hangs on a thin rod and goes down with the foot.', [.58, .22, -.12], at(turnY(group(upper), TOE), ...HAT)),
    part('Lower hi-hat', 'It lies on its back on a felt ring and does not move.', [.58, .08, -.12], at(turnY(group(lower), TOE), ...HAT)),
    part('Hi-hat stand', 'A pedal, a chain and a rod in a tube bring the two cymbals together.', [.58, 0, -.12], hatStand),
    part('Crash cymbal', 'Thin and quick, for the loud accents.', [0, .26, 0], crash.o),
    part('Ride cymbal', 'Wide and heavy. The stick keeps the time on it.', [-.16, .24, 0], ride.o),
    part('Cymbal stands', 'Tubes that slide into each other, three legs, and a joint that lets the cymbal lean.', [0, 0, 0], stands),
    part('Stool', 'Its height decides how free the legs are for the two pedals.', [-.85, 0, -.72], stool),
    { ...part('Sticks', 'Hickory or maple, with a small tip that makes a clear sound on the cymbals.', [0, .5, -1.03], sticks), aim: sticks[0] },
  ];
  const HATS = ['Upper hi-hat', 'Lower hi-hat'], RINGS = { 36: ['Batter head', 'Front head'], 38: ['Snare drum', 'Snares'], 37: ['Snare drum'], 42: HATS, 44: HATS, 46: HATS, 50: ['High tom'], 47: ['Middle tom'], 43: ['Floor tom'], 49: ['Crash cymbal'], 51: ['Ride cymbal'], 53: ['Ride cymbal'] };
  const cm = d => Math.round(d / 10), play = {
    rings: note => RINGS[note],
    low: 36, high: 53, middle: 38,
    pads: [[36, 'Bass drum'], [38, 'Snare drum'], [42, 'Closed hi-hat'], [46, 'Open hi-hat'], [44, 'Pedal hi-hat'], [37, 'Side stick'], [50, 'High tom'], [47, 'Middle tom'], [43, 'Floor tom'], [49, 'Crash cymbal'], [51, 'Ride cymbal'], [53, 'Ride bell']].map(([note, name]) => ({ note, name })),
    act,
    say: n => ({
      36: `The foot pulls the chain, and the felt beater swings to the skin. Air carries the push through the drum, so both skins of ${cm(558)} cm move together.`,
      38: `The stick strikes the upper skin of ${cm(356)} cm. The wires below jump off the lower skin and slap back many times.`,
      37: 'The tip rests on the skin and the shaft falls on the steel hoop. You hear wood on metal, a dry click.',
      42: 'The foot is down and presses the two cymbals together. The stick makes only a short tick.',
      46: 'The foot is up. The upper cymbal hangs free, so it rings and brushes against the lower one.',
      44: 'No stick at all. The foot pulls the rod down, and the two cymbals meet with a soft chick.',
      50: `The skin is 30 cm wide. It is the smallest of the three toms, so it swings the fastest.`,
      47: `The skin is ${cm(330)} cm wide, a bit more than on the high tom. The wider skin swings slower, so the pitch is lower.`,
      43: `The skin is ${cm(406)} cm wide, and the shell is as deep as it is wide. It is the lowest drum for the sticks.`,
      49: `The shaft of the stick strikes the edge. All ${cm(406)} cm of thin bronze bend at once, and the cymbal swings on its felt.`,
      51: `The tip strikes the bow, between bell and edge. The heavy cymbal of ${cm(508)} cm gives a clear ping over a soft wash.`,
      53: 'The stick strikes the thick bell in the middle. The edge moves less, so you hear a bright ding.',
    })[n],
  };
  return Object.assign(k.assembly({ id: 'drum-kit', name: meta.name, parts, dims: [1.85, 1.29, 1.67] }), { play });
};
