// Baroque flute with one key and four joints, in millimeters from the middle of the mouth hole. Length and hole positions: ivory flute by Thomas Stanesby junior,
// London (Library of Congress, DCM 0269: 60.8 cm), read from its photograph. Boxwood with ivory rings, sockets and key: after the flutes on oldflutes.com. The bore is an estimate.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { TAU, air, along, around, bead, breath, cm, fingertips, fork, hole, list, mm, nth, steps, thread, turned } from './build/flutes.js';
import { skin } from './build/shapes.js';
export const meta = { id: 'baroque-flute', name: 'Baroque flute', caption: 'A flute from about 1730 with six open holes and one key. Take it apart, or play it: fingers close the holes, and the key opens one.', view: {} };

// Holes closed by the fingers 1 to 6, K: the little finger presses the key. Then the partial, and the open hole (7: under the key, 8: the open end) where the wave ends.
// Fingerings: Rick Wilson, chart for one-key flutes, oldflutes.com, the first or normal choice. Partial and end: calculated for A = 415 Hz; the half waves reach 9 to 14 cm beyond a hole and 7 cm beyond the end.
const FINGERS = '111111 1 8,111111K 1 7,111110 1 6,111101 1 5,111100K 1 5,111000 1 4,110111 1 3,110000 1 3,101110 1 2,100000 1 2,011000 1 1,000000 1 1,011111 2 8,111111K 2 7,111110 2 6,111101 2 5,111100K 2 5,111000 2 4,110101K 2 3,110000 2 3,110111K 2 3,100000 2 2,010111K 2 1,011101K 2 1,011000K 3 4,111011K 4 7,110011K 3 3,110100K 4 5,111100 4 5,101000 4 4'.split(',').map(r => { const [f, k, end] = r.split(' '); return { shut: [...f.slice(0, 6)].map(Number), key: f.endsWith('K'), k: +k, end: +end }; });

const LOW = midi('D4'), TOP = -58.5, ONE = 128, TWO = 318, THREE = 450, END = 549.5, HOLES = [0, 221.2, 258.1, 295.4, 356.5, 393, 430.3, 483.5, END], SIZE = [4.9, 3.5, 3.4, 2.8, 3.2, 3, 2.4, 3], CORK = -19;
const headR = along([[TOP, 13.9], [-30, 14.1], [0, 14.1], [50, 13.7], [94, 13.5]]), upperR = along([[ONE, 13.1], [TWO, 12.4]]), lowerR = along([[352, 12.3], [THREE, 11.5]]), footR = along([[475.5, 13], [541, 12]]), bore = along([[ONE, 9.3], [TWO, 8.3], [THREE, 7.3], [END, 6.7]]);
const TILT = .6, PIN = 469.5, AXLE = 14.2, SLOT = .5; // the key: its angle to the holes, its axle, and the width of its slot in the ring as an angle

/** The key from above, as an outline, and its height at x: a flat flap, a shank with a swelling, and a round touch. */
function lever(k) {
  const w = along([[446, 1.6], [452, 2], [456, 3], [460, 2], [466, 1.9], [477, 2.2]]), side = [...steps(446, 477, 20).map(x => [x, w(x)]), [477.2, 6.2], [489.8, 6.2]], disc = steps(Math.asin(1.6 / 5.4), Math.PI, 14).map(a => [441 + 5.4 * Math.cos(a), 5.4 * Math.sin(a)]).reverse();
  const half = [...disc, ...side], m = k.extrude([...half, ...half.slice(1).reverse().map(([x, z]) => [x, -z])].map(p => p.map(mm)), mm(1.5), M.silver), up = along([[436, 18], [441, 17.3], [447, 17.4], [456, 16.8], [466, 15.4], [477, 15.2], [490, 15.2]]), p = m.geometry.rotateX(Math.PI / 2).attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + mm(up(p.getX(i) * 1000))); return m;
}

export default k => {
  const { group, at, bar, box, cyl } = k, W = M.boxwood, I = M.ivory, both = (x0, x1) => [[x0, bore(x0)], [x1, bore(x1)]];
  const cap = turned(k, [[-67.4, 0], [-67.2, 4], [-66, 9], [-64, 12.4], [-62.4, 13.8], ...bead(-62, 2.6, 14, .8), [TOP - .2, 14], [TOP - .1, 9.1], [-50, 8.9], [-49.8, 0]], [[-67.4, 0], [-49.8, 0]], I), cork = turned(k, [[CORK - 15, 0], [CORK - 15, 8.6], [CORK - 14, 9.2], [CORK - 1, 9.2], [CORK, 8.7], [CORK, 0]], [[CORK - 15, 0], [CORK, 0]], M.cork);
  const head = group(turned(k, [[TOP, 13.7], ...steps(TOP + .5, 90, 12).map(x => [x, headR(x)]), ...bead(90.5, 1.8, 13.5, .7), ...bead(92.4, 2.4, 13.5, 1.2), ...bead(94.9, 1.8, 13.5, .7), [97, 13.6], [102, 14.4], [108, 15.5], [113, 16], [115.8, 16], [116, 14.6], [ONE, 14.6]], [[TOP, 9.3], [101.6, 9.3], [101.8, 12.3], [ONE, 12.3]], W), hole(0, 0, SIZE[0], headR)), jet = breath(k, 15.6, 9, 3.6); head.add(jet.node);
  const ringA = turned(k, [[116.2, 15.4], [116.4, 16.3], ...bead(117, 2.4, 16.2, .7), [120, 16.6], [124, 16.7], ...bead(124.8, 2.4, 16.2, .8), [ONE - .2, 15.6]], 14.7, I);
  const upper = group(turned(k, [[102.4, 11.5], [103, 11.9], [ONE, 11.9], [ONE, 12.7], [ONE + .6, 13.1], [TWO - .6, 12.4], [TWO, 12], [TWO, 10.9], [341, 10.9], [341.6, 10.5]], both(102.4, 341.6), W), [1, 2, 3].map(i => hole(HOLES[i], 0, SIZE[i], upperR)));
  const ringB = turned(k, [[TWO + .2, 14.4], [TWO + .6, 15.4], ...bead(TWO + 1.2, 2.4, 15.3, .7), [322, 15.6], [326, 15.6], ...bead(326.4, 2.2, 15.2, .8), [329, 14.6]], 13.9, I);
  const lower = group(turned(k, [[TWO + .2, 13.8], [329.2, 13.8], [329.4, 15], [334, 15.3], [339, 15], [344, 13.8], [347, 12.8], ...bead(347.4, 1.6, 12.4, .6), ...bead(349.1, 2.2, 12.4, 1), [351.6, 12.4], [THREE - .6, 11.5], [THREE, 11.1], [THREE, 9.7], [469, 9.7], [469.6, 9.4]], [[TWO + .2, 11.3], [342, 11.3], [342.2, bore(342)], [469.6, bore(469)]], W), [4, 5, 6].map(i => hole(HOLES[i], 0, SIZE[i], lowerR)), thread(k, 451.6, 467.8, 9.72));
  const ringC = turned(k, [[THREE + .2, 12.6], [THREE + .5, 13.7], ...bead(451, 2.2, 13.7, .7), [453.6, 13.9], [456.6, 13.8], [457.8, 13.2]], 12.3, I), ringD = turned(k, [[541.2, 12], [541.5, 13], ...bead(542, 2.2, 12.8, .7), [544.6, 13], [548, 12.8], [END, 12]], [[541.2, 11.3], [548.9, 11.3], [549, bore(END)], [END, bore(END)]], I);
  // The turned ring that carries the key has a slot: the body of the ring without the slot, and the two sides of the slot.
  const block = [[463.6, 12.9], [464, 14.8], [465, 15.5], [469.5, 15.9], [474, 15.5], [475, 14.8], [475.4, 12.9]], ring = k.revolve([...block, [475.4, 12.4], [463.6, 12.4]].map(([x, r]) => [mm(r), mm(x)]), { open: SLOT, start: TILT - SLOT / 2 - Math.PI / 2, crease: .8 }, W, 40).children[0]; ring.geometry.rotateZ(-Math.PI / 2);
  const cheeks = [-1, 1].map(s => skin(block.map(([x, r]) => [around(x, TILT + s * SLOT / 2, r), around(x, TILT + s * SLOT / 2, 12.6)]), shade(W, -.15), { flip: s < 0 }));
  // The seat of the flap around its hole, and the two ends of the pin in the ring.
  const seat = skin(steps(476.9, 490.4, 6).map(x => steps(-6.6, 6.6, 10).map(s => around(x, TILT + s / 12.9, footR(x) + .3))), shade(W, -.12), { flip: true }), ends = [-1, 1].map(s => hole(PIN, TILT + s * .47, .8, () => 15.9));
  const foot = group(turned(k, [[THREE + .2, 12.2], [458, 12.2], [458.2, 12.9], ...bead(459, 1.8, 12.9, .9), ...bead(461, 1.8, 12.9, .6), [463, 12.9], [476, 13], [541, 12], [541.1, 11.2], [548.8, 11.2]], [[THREE + .2, 10.1], [470, 10.1], [470.2, bore(470)], [548.8, bore(END)]], W), ring, cheeks, seat, ends, hole(HOLES[7], TILT, SIZE[7], footR, M.hollow, .6));

  /** A node in the frame of the key: y points away from the wood, and the axle is the pivot. */
  const onKey = (...o) => { const g = group(...o); g.position.set(-mm(PIN), -mm(AXLE), 0); const p = at(group(g), mm(PIN), mm(AXLE), 0), r = group(p); r.rotation.x = TILT; return { node: r, pivot: p }; };
  const key = onKey(lever(k)), pad = onKey(at(box(mm(10), mm(1.5), mm(10), M.leather), mm(HOLES[7]), mm(12.9), 0)), pin = onKey(bar([mm(PIN), mm(AXLE), -mm(4.6)], [mm(PIN), mm(AXLE), mm(4.6)], mm(.7), M.steel, 12));
  const leaf = steps(0, 1, 10).map(t => [464 - 16 * t, 14.4 - 1.6 * t * t]), spring = onKey(group(skin([...leaf.map(([x, y]) => [-1.6, 1.6].map(z => [x, y, z].map(mm)))], M.steel), skin(leaf.map(([x, y]) => [-1.6, 1.6].map(z => [x, y - .5, z].map(mm))), M.steel, { flip: true }), at(cyl(mm(.9), mm(.9), mm(1.3), M.steel, 12), mm(462.8), mm(14.1), 0)));
  const tips = i => fingertips(k, [0, 1, 2].map(j => ({ x: HOLES[i + j], a: 0, R: (i > 3 ? lowerR : upperR)(HOLES[i + j]) }))), left = tips(1), right = tips(4), little = fingertips(k, [{ x: 441, a: 0, R: 17.2, size: 6 }]);
  upper.add(left.node); lower.add(right.node); key.pivot.children[0].add(little.node);

  const x0 = -mm((END + TOP) / 2), y0 = mm(16.9), part = (name, note, node, explode, more) => ({ name, note, node: at(group(node), x0, y0, 0), explode: explode && explode.map(p => p.map(mm)), ...more }), A = 36, B = 70, C = 102, side = [0, -Math.sin(TILT), Math.cos(TILT)];
  const parts = [
    part('End cap', 'Closes the head joint and hides the cork.', cap, [[-38, 0, 0]]),
    part('Cork', 'The closed end of the air column. Its place tunes the octaves.', cork, [[-46, 0, 0]]),
    part('Head joint', 'A straight tube with the mouth hole. The sound begins here.', head),
    part('Head ring', 'Ivory around the socket.', ringA, [[20, 0, 0], [20, 42, 0]]),
    part('Upper middle joint', 'Three holes for the left hand. Players had spare ones of other lengths.', upper, [[A, 0, 0]]),
    part('Tenon thread', 'Waxed thread that makes the joints fit.', group(thread(k, 104, 126, 11.9), thread(k, 320, 340, 10.9)), null, { on: 'Upper middle joint' }),
    part('Middle ring', 'Ivory around the next socket.', ringB, [[B - 14, 0, 0], [B - 14, 40, 0]]),
    part('Lower middle joint', 'Three holes for the right hand.', lower, [[B, 0, 0]]),
    part('Foot joint', 'The tube is at its narrowest here. The key sits on it.', group(foot, ringC), [[C, 0, 0]]),
    part('Key', 'The right little finger presses it, and the flap opens the hole for D sharp.', key.node, [[0, 82, 0]], { on: 'Foot joint' }),
    part('Spring', 'Keeps the key closed when nobody presses it.', spring.node, [[0, 56, 0]], { on: 'Foot joint' }),
    part('Pad', 'Leather that seals the hole.', pad.node, [[0, 40, 0]], { on: 'Foot joint' }),
    part('Pin', 'The axle of the key.', pin.node, [side.map(v => v * 34)], { on: 'Foot joint' }),
    part('End ring', 'Ivory around the open end.', ringD, [[C + 16, 0, 0]]),
  ];

  const JOINTS = [['Head joint', ONE], ['Upper middle joint', TWO], ['Lower middle joint', THREE], ['Foot joint', END]], row = note => FINGERS[note - LOW];
  const play = {
    low: LOW, high: midi('G6'), middle: midi('D5'),
    act(note, t = 0) {
      const r = note == null ? null : row(note), down = r?.key ? .15 * Math.min(1, t / .09) : 0; left.press(r?.shut, t); right.press(r?.shut.slice(3), t); little.press(r?.key ? [1] : null, t); jet.play(r ? t : null);
      key.pivot.rotation.z = down; pad.pivot.rotation.z = down; spring.pivot.rotation.z = down / 2;
    },
    wave(note) { const { k: n, end } = row(note); return air(JOINTS, 0, HOLES[end], n, 16).map(p => ({ ...p, pts: p.pts.map(([x, y, z]) => [x + x0, y + y0, z]) })); },
    say(note) {
      const { shut, key: pressed, k: n, end } = row(note), on = shut.flatMap((s, i) => (s ? [i + 1] : [])), far = cm(HOLES[end]), to = end === 8 ? 'the open end' : end === 7 ? 'the hole under the key' : `hole ${end}`;
      return `${on.length === 6 ? 'All six holes are closed' : on.length ? `${on.length > 1 ? 'Fingers' : 'Finger'} ${list(on)} ${on.length > 1 ? 'close their holes' : 'closes its hole'}` : 'All six holes are open'}${pressed ? ', and the key is pressed' : ''}. ${n === 1 ? `The air swings over ${far}, from the mouth hole to ${to}.` : `The air swings in its ${nth(n)} partial over ${far}, to ${to}.`}${n < 3 ? fork(shut.slice(end).filter(Boolean).length) : ''}`;
    },
  };
  return Object.assign(k.assembly({ id: 'baroque-flute', name: meta.name, parts, dims: [mm(617), mm(34), mm(34)] }), { play });
};
