// Alto recorder of the baroque type, in millimeters from the tip of the beak. Length, sounding length and bore: treble recorder by J. J. Schuchart,
// London, about 1730 (V&A 287-1882: 47 cm, 42 cm, 18.5 to 14.5 to 12.5 mm). Outline and hole positions: read from the museum's photograph with a ruler.
import { KIND } from '../core/kit.js';
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { TAU, air, along, around, bead, cm, fingertips, fork, hole, list, mm, nth, steps, thread, turned, whole } from './build/flutes.js';
import { skin } from './build/shapes.js';
export const meta = { id: 'recorder', name: 'Recorder', caption: 'An alto recorder of the baroque type. Take it apart: the head opens and shows how your breath meets the sharp edge.', view: {} };

// Holes closed by the thumb and the fingers 1 to 7. 1: closed, h: half closed, b: the knee closes the bell. Then the partial, and the open hole or the end (8) where the wave ends.
// Fingerings: The Woodwind Fingering Guide, English system, first choice. Partial and end: calculated, the pair whose half waves reach 7 to 10 cm beyond the hole.
const FINGERS = `11111111 1 8,1111111h 1 7,11111110 1 7,111111h0 1 6,11111100 1 6,11111011 1 5,11110110 1 4,11110000 1 4,111011h0 1 3,11100000 1 3,11011000 1 2,11000000 1 2,10100000 1 1,01100000 1 0,
00100000 1 0,00111110 2 7,h1111100 2 6,h1111010 2 5,h1110100 2 4,h1110000 2 4,h1101000 2 3,h1100000 2 3,h1101110 3 7,h1101100 3 6,h1001100 3 6,h1011010b 4 7,h1011010 4 7`.replace(/\n/g, '').split(',').map(r => { const [f, k, end] = r.split(' '); return { shut: [...f.slice(0, 8)].map(c => (c === 'h' ? .5 : +c)), bell: f.endsWith('b'), k: +k, end: +end }; });

const LOW = midi('F4'), LENGTH = 470, WINDOW = 50.5, EDGE = 54.5, RAMP = 75, NECK = 174.6, KNEE = 369, HOLES = [190, 199, 227, 262.6, 301, 331.8, 361, 389.4, LENGTH], half = 6; // half: half the width of the windway
const beakR = along([[0, 11.3], [3, 12.7], [8, 14.3], [16, 15.8], [26, 16.7], [34, 16.8], [38, 16.4]]), slant = along([[0, 7.5], [5, 3.6], [10, -1], [15, -6.4], [20, -12.4], [24, -16.55]]), CUT = 24;
const bodyR = along([[NECK, 14], [260, 13.1], [KNEE, 12]]), footR = along([[384, 15.2], [389, 15.8], [396, 15.8]]), arch = z => z * z / 40, floor = x => 8.1 + .8 * x / WINDOW, roof = x => 10.3 - .3 * x / WINDOW, HEAD = 16.2;

/** A flat face in the plane of the cut. */
const face = (k, pts, hint) => k.mesh(new k.T.ShapeGeometry(new k.T.Shape(pts.map(([x, y]) => new k.T.Vector2(mm(x), mm(y))))), { ...hint, kind: KIND.cut, tone: 0 });
/** A strip of a round wall. a(x): [from, to]. */
const wall = (xs, R, a, n, hint, inside) => skin(xs.map(x => { const [p, q] = a(x); return steps(p, q, n).map(v => around(x, v, R(x))); }), hint, { flip: !inside });
/** A sheet over x and z with the height y(x, z). */
const sheet = (xs, zs, y, hint, under) => skin(xs.map(x => zs(x).map(z => [x, y(x, z), z].map(mm))), hint, { flip: !under });

/** The ivory beak with the windway under its roof. open: only the half behind the axis. */
function beak(k, open) {
  const I = M.ivory, xs = steps(0, CUT, 14), top = x => Math.acos(Math.max(-1, slant(x) / beakR(x))), inner = x => (slant(x) > -9.5 ? Math.sqrt(9.5 ** 2 - slant(x) ** 2) : 0), rim = x => beakR(x) * Math.sin(top(x)), sides = open ? [-1] : [-1, 1];
  const ring = [...bead(38, 2, 16.4, .7), ...bead(40, 4.5, 16.8, 2), [44.6, 17], [46.5, 17.6], [WINDOW - .5, 17.2]], outer = [...steps(CUT, 38, 7).map(x => [x, beakR(x)]), ...ring];
  const outside = [wall([...xs, CUT + .8], x => beakR(x) - (x > CUT) * .15, x => [-top(x), open ? 0 : top(x)], 24, I), sides.map(s => sheet(xs, x => steps(s * rim(x), s * inner(x), 4), x => slant(x), I, s < 0)), turned(k, outer, open ? 10.4 : 9.5, I, { half: open })];
  const tip = steps(0, 1, 16).map(t => (top(0) * (2 * t - 1))).filter(a => !open || a <= 0).map(a => around(0, a, beakR(0))), chord = tip.map(([, , z]) => [0, mm(slant(0)), z]); outside.push(skin([tip, chord], I, { flip: true }));
  if (!open) return k.group(whole(k, I, ...outside), ...[[-.3, 0], [WINDOW + .1, WINDOW]].map(([x, u], i) => skin([roof(u), floor(u)].map(y => steps(-half, half, 10).map(z => [x, y - arch(z), z].map(mm))), M.hollow, { flip: !i })));
  const line = steps(0, WINDOW - .5, 20), low = xs.filter(x => slant(x) < -9.5);
  return whole(k, I, ...outside, face(k, [...xs.map(x => [x, beakR(x)]), ...[...xs].reverse().map(x => [x, Math.min(10.4, roof(x) + .1)])], I), face(k, [[low[0] - 1, -9.5], ...low.map(x => [x, slant(x)]), [CUT, -10.4], [WINDOW - .5, -10.4], [WINDOW - .5, -9.5]], I),
    wall(steps(0, WINDOW - .5, 24), () => 9.5, x => [-Math.PI + (slant(x) > -9.5 && x < CUT ? Math.PI - Math.acos(slant(x) / 9.5) : 0), -.68], 14, I, true), skin(line.map(x => [[x, roof(x) - .9, -half].map(mm), [x, 7.2, -half].map(mm)]), I, { flip: true }));
}
/** The block: a round plug with the floor of the windway on top. Its lower end follows the slant of the beak. */
function block(k) {
  const W = M.cane, r = 9.4, xs = steps(0, WINDOW, 34), wide = x => (slant(x) > 0 ? Math.sqrt(r * r - slant(x) ** 2) : r), across = x => steps(0, Math.PI, 20).map(t => wide(x) * Math.cos(t)), up = (x, z) => Math.min(Math.sqrt(Math.max(0, r * r - z * z)), floor(x) - arch(z)), down = (x, z) => Math.min(up(x, z), Math.max(-Math.sqrt(Math.max(0, r * r - z * z)), slant(x) - .2 * (slant(x) > -r)));
  const end = [...across(WINDOW).map(z => [WINDOW, up(WINDOW, z), z]), ...across(WINDOW).reverse().map(z => [WINDOW, down(WINDOW, z), z])].map(p => p.map(mm)); const edge = x => Math.min(half, wide(x)), sides = [1, -1].map(s => sheet(xs, x => (s > 0 ? steps(wide(x), edge(x), 6) : steps(-edge(x), -wide(x), 6)), (x, z) => Math.sqrt(Math.max(0, r * r - z * z)), W, true));
  return k.group(k.weld(k.group(sides, sheet(xs, across, down, W), skin([end, end.map(() => [mm(WINDOW), 0, 0])], W, { around: true })), W), sheet(xs, x => steps(edge(x), -edge(x), 10), up, shade(W, .1), true));
}
const SOCKET = [[132, 14.6], [133, 14.7], ...bead(133.5, 2.2, 14.8, .9), ...bead(135.9, 3, 14.8, 1.5), ...bead(139.1, 2.2, 14.8, .9), [141.6, 14.7], [142, 14.4], [NECK, 14.2]];
/** The head joint without its labium: a pipe with a window. */
function head(k, open) {
  const W = M.boxwood, w = Math.asin(half / HEAD), v = Math.asin(half / 9.5), xs = steps(WINDOW - .5, RAMP, 8), body = [[RAMP, HEAD], [90, 15.5], [110, 14.7], [124, 14.5], ...SOCKET], bore = [[RAMP, 9.5], [152, 9.45], [152.1, 11.6], [NECK, 11.6]], to = x => (x < EDGE ? floor(x) - 1 : ramp(x, half));
  const tube = [turned(k, body, bore, W, { half: open }), wall([...xs, RAMP + 1], x => HEAD - (x > RAMP) * .2, () => (open ? [-Math.PI, -w] : [w, TAU - w]), 34, W), wall([...xs, RAMP + 1], x => 9.5 + (x > RAMP) * .1, () => (open ? [-Math.PI, -v] : [v, TAU - v]), 30, W, true), (open ? [-1] : [-1, 1]).map(s => skin(steps(WINDOW - .5, RAMP, 12).map(x => [[x, HEAD * Math.cos(w), s * half].map(mm), [x, Math.min(to(x), HEAD * Math.cos(w)), s * half].map(mm)]), W, { flip: s < 0 }))];
  if (open) return whole(k, W, ...tube, face(k, [[WINDOW - .5, -9.5], [WINDOW - .5, -HEAD], [RAMP, -HEAD], [RAMP, -9.5]], W));
  return k.group(whole(k, W, ...tube), k.at(k.box(mm(EDGE - WINDOW + 6), mm(.4), mm(half * 2), M.hollow), mm(EDGE + .4), mm(5), 0));
}
const ramp = (x, z) => { const t = (x - EDGE) / (RAMP - EDGE); return (9.5 - arch(z)) * (1 - t) + Math.sqrt(HEAD ** 2 - z * z) * t; };
/** The labium: a ramp that ends in the sharp edge. */
const labium = (k, open) => k.group(sheet(steps(EDGE, RAMP, 8), () => steps(-half, open ? 0 : half, 10), ramp, shade(M.boxwood, .08)), open && face(k, [[EDGE, 9.4], ...steps(EDGE, RAMP, 4).map(x => [x, ramp(x, 0)]), [RAMP, 9.5]], M.boxwood));

export default k => {
  const { group, at } = k, I = M.ivory, W = M.boxwood, both = make => { const shut = make(k, false), open = make(k, true); open.visible = false; return { node: group(shut, open), bend: t => { shut.visible = t < .03; open.visible = !shut.visible; } }; };
  const bk = both(beak), hd = both(head), lb = both(labium);
  // The breath leaves the windway as a thin sheet and flips to both sides of the edge.
  const sheetOfAir = skin(steps(0, 9, 6).map(x => steps(-half + .6, half - .6, 8).map(z => [x, -arch(z), z].map(mm))), M.sound), jet = at(group(sheetOfAir), mm(WINDOW), mm(9.5), 0); jet.visible = false; hd.node.add(jet);
  const headRing = turned(k, [[142.2, 14.9], [142.4, 16], ...bead(143, 3, 16.2, 1), [146.4, 17], ...steps(147, 164, 10).map(x => [x, 17 + 1.75 * Math.sin((x - 147) / 17 * Math.PI) ** .8]), [164.6, 16.9], [165.6, 16.7], ...bead(166, 5.5, 17, 1.8), [172, 17], [173.4, 16.6], [NECK - .2, 15.6]], 14.4, I);
  const bore = along([[152.6, 9.25], [387, 7.25]]), middle = group(turned(k, [[152.6, 10.6], [153, 10.9], [NECK, 10.9], [NECK, 13.4], [NECK + .8, 14], [260, 13.1], [KNEE - .8, 12], [KNEE, 11.6], [KNEE, 9.6], [386.6, 9.6], [387, 9.3]], [[152.6, bore(152.6)], [387, bore(387)]], W), HOLES.slice(1, 6).map((x, i) => hole(x, 0, [3, 3.05, 3.15, 3.15, 3.1][i], bodyR)));
  // A pair: the larger hole is on the player's right, and it alone stays covered for the semitone (Yamaha, Musical Instrument Guide).
  const twins = (x, a, R) => [hole(x, a + 2.9 / R(x), 2.15, R), hole(x + .6, a - 2.7 / R(x), 1.75, R)]; middle.add(hole(HOLES[0], Math.PI, 2.6, bodyR), ...twins(HOLES[6], 0, bodyR));
  const LITTLE = .34, foot = group(turned(k, [[KNEE + .2, 12.7], [384.4, 12.8], [384.6, 14.6], [386, 15.5], [389, 15.8], [395.5, 15.8], ...bead(396, 2.4, 15.4, 1), ...bead(398.6, 3, 15.4, 1.6), ...bead(401.8, 2, 15.2, .8), [404, 14.6], [405.5, 13], ...bead(406.5, 2.6, 12.2, 1.2), ...bead(409.4, 2.2, 12, .8), [412.2, 11.9], [418, 11.9], [428, 12.4], [437, 13.6], [443, 15], [446.6, 16.4], [446.8, 13.4], [469.5, 13.2]], [[KNEE + .2, 9.9], [387.2, 9.9], [387.4, 7.2], [469.5, 6.25]], W), twins(HOLES[7], LITTLE, footR));
  const footRing = turned(k, [[KNEE + .4, 13.2], [370.4, 14.4], ...bead(371, 2.6, 14.2, .7), [374, 14.7], [380, 15], [383.4, 14.8], [384.2, 14]], 12.9, I), bell = turned(k, [[447, 15.6], [447.6, 17], ...bead(448.2, 4, 17.2, 1.6), [453, 17.9], [454.5, 19.6], ...bead(455, 8.6, 19.8, 2), [464.4, 19.8], [466, 19.4], [469, 17.6], [LENGTH, 16.4]], [[447, 13.5], [469.4, 13.3], [469.6, 6.25], [LENGTH, 6.25]], I);
  const bushing = at(k.turn(turned(k, [[-2.2, 2.7], [-2.2, 4.2], [2.2, 4.2], [2.7, 3.9], [2.8, 3.3], [2.6, 2.7]], 2.6, I, { seg: 24 }), 0, 0, -Math.PI / 2), mm(HOLES[0]), -mm(bodyR(HOLES[0]) - 2.4), 0);

  const rest = [{ x: HOLES[0], a: Math.PI, R: bodyR(HOLES[0]) + 1, size: 8, half: [0, .41] }, ...HOLES.slice(1, 6).map(x => ({ x, a: 0, R: bodyR(x) })), { x: HOLES[6], a: 0, R: bodyR(HOLES[6]), half: [0, .5] }], tips = fingertips(k, rest), little = fingertips(k, [{ x: HOLES[7], a: LITTLE, R: 15.8, size: 6.4, half: [0, .36] }]), knee = at(k.ball(mm(20), M.sound, 24), mm(LENGTH - 12), 0, 0); knee.scale.set(.6, 1, 1); knee.visible = false;
  middle.add(tips.node); foot.add(little.node); bell.add(knee);

  const x0 = -mm(LENGTH / 2), y0 = mm(21.8), part = (name, note, node, explode, more) => ({ name, note, node: at(group(node), x0, y0, 0), explode: explode && explode.map(p => p.map(mm)), ...more }), MID = 50, END = 86;
  const parts = [
    part('Beak', 'You hold it between your lips. The windway runs under its roof.', bk.node, null, { bend: bk.bend }),
    part('Block', 'A soft plug that closes the end of the tube. Its flat top is the floor of the windway.', block(k), [[-66, 0, 0]]),
    part('Head joint', 'Holds the windway and the window. All the sound begins here.', hd.node, null, { bend: hd.bend }),
    part('Labium', 'The sharp edge that splits your breath.', lb.node, null, { bend: lb.bend }),
    part('Head ring', 'Ivory around the socket.', headRing, [[52, 0, 0], [52, 52, 0]]),
    part('Middle joint', 'Six finger holes on top and one thumb hole below.', middle, [[MID, 0, 0]]),
    part('Tenon thread', 'Waxed thread that makes the joints airtight.', group(thread(k, 155, 173, 10.9), thread(k, 371, 385, 9.6)), null, { on: 'Middle joint' }),
    part('Thumb hole', 'The hole for the left thumb, at the back, with a hard ring around it.', bushing, [[0, -48, 0]], { on: 'Middle joint' }),
    part('Foot ring', 'Ivory around the lower socket.', footRing, [[END - 20, 0, 0], [END - 20, 48, 0]]),
    part('Foot joint', 'Turns, so that the last hole meets your little finger.', foot, [[END, 0, 0]]),
    part('Bell ring', 'Protects the open end.', bell, [[END + 30, 0, 0]]),
  ];

  const JOINTS = [['Head joint', NECK], ['Middle joint', KNEE], ['Foot joint', LENGTH]], row = note => FINGERS[note - LOW];
  const play = {
    low: LOW, high: midi('G6'), middle: midi('G5'),
    act(note, t = 0) {
      const r = note == null ? null : row(note); tips.press(r?.shut, t); little.press(r && [r.shut[7]], t); knee.visible = !!r?.bell; knee.position.x = mm(LENGTH + (r?.bell ? 14 : -12)); jet.visible = !!r;
      if (r) jet.rotation.z = .16 * Math.sin(t * 1.6 * TAU) + .06;
    },
    wave(note) { const { k: n, end } = row(note); return air(JOINTS, EDGE, HOLES[end], n, 17).map(p => ({ ...p, pts: p.pts.map(([x, y, z]) => [x + x0, y + y0, z]) })); },
    say(note) {
      const { shut, k: n, end, bell: b } = row(note), on = shut.slice(1).flatMap((s, i) => (s === 1 ? [i + 1] : s ? [`the larger hole of pair ${i + 1}`] : [])), thumb = shut[0] === 1, below = shut.slice(end + 1).filter(Boolean).length, far = cm(HOLES[end] - WINDOW);
      const hand = shut[0] === .5 ? `The thumb opens a crack, and fingers ${list(on)} are down.` : shut.every(s => s === 1) ? 'All holes are closed.' : `Closed: ${thumb || on.length > 1 ? list([...(thumb ? ['the thumb hole'] : []), ...on]) : `only hole ${on[0]}`}.`, to = end === 8 ? 'the open end' : end ? `hole ${end}` : 'the open thumb hole';
      return `${hand} ${n === 1 ? `The air swings over ${far}, from the window to ${to}.` : `The air swings in its ${nth(n)} partial over ${far}, to ${to}.`}${b ? ' The knee closes the bell.' : fork(below)}`;
    },
  };
  return Object.assign(k.assembly({ id: 'recorder', name: meta.name, parts, dims: [mm(LENGTH), mm(43.6), mm(43.6)] }), { play });
};
