// Clavichord with 51 notes from C2 to D6 on 37 pairs of strings, after instruments by Christian Gottlob Hubert, 18th century. In most places two keys share a pair.
// The strings are measured: Fletcher and Beebe, Acoustics of the Harpsichord and Clavichord, Fig. 8.11. The case is drawn after the photo in Fig. 8.9 around strings and keys of this size.
// It measures 1340 x 350 x 112 mm without the front of the keyboard. Copies of Hubert's clavichords by Horn and Bizzi measure 1310 x 360 x 120 and 1350 x 380 x 110 mm. Measures in millimeters.
// x: across, bass at -x. y: up from the table. z: the player sits at +z.
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty } from '../core/music.js';
import { skin } from './build/shapes.js';
import { ease, mm, naturalShape, plan, ridge, row, table, thin, through, wires } from './build/old-keys.js';

export const meta = {
  id: 'clavichord', name: 'Clavichord',
  caption: 'A small and very quiet keyboard. A brass blade on each key hits the string and stays on it, so the finger can still shape the note.',
  view: {},
};
const low = midi('C2'), high = midi('D6'), N = high - low + 1;
// Semitones above C2, and the length in millimeters: from the brass blade to the bridge, and the whole string from its hitch pin to the bridge.
const SOUNDS = [[0, 1097], [2, 1067], [5, 1028], [8, 982], [11, 916], [12, 895], [14, 838], [16, 768], [18, 695], [20, 632], [22, 555], [24, 505], [25, 477], [27, 413], [29, 370], [31, 335], [33, 299], [36, 257], [38, 228], [40, 200], [42, 180], [44, 161], [46, 142], [48, 126], [50, 114]], WHOLE = [[0, 1147], [5, 1135], [10, 1098], [12, 1050], [14, 992], [16, 922], [17.5, 877], [19.5, 833], [21, 790], [22.5, 752], [24.5, 716], [26, 670], [27.5, 640], [29.5, 608], [31.5, 575], [33, 540], [34.5, 513], [36.5, 485], [38, 450], [39.5, 424], [41.5, 396], [43.5, 370], [45, 345], [46.5, 313], [48.5, 291], [50, 275]];
// From F3 up two neighbors share a pair, but D and A have their own. So 51 keys need 37 pairs.
const PAIRS = []; for (let i = 0; i < N; i++) { const both = i >= 17 && ![2, 9].includes(i % 12) && i + 1 < N; PAIRS.push(both ? [i, i + 1] : [i]); if (both) i++; }

const LEFT = -580, W = 22.4, R = 670, BACK = -176, FACE = 176, FRONT = 214, RIM = 112, STRING = 80, DECK = 65, SLOPE = .045; // the left end of the keys, a natural key, half the length, the depth, the rim, heights, and how much the strings run toward the player

export default k => {
  const { group, at, box, cyl, extrude, bar, many, assembly } = k, slab = (x0, x1, y0, y1, z0, z1, hint) => at(box(mm(x1 - x0), mm(y1 - y0), mm(z1 - z0), hint), mm((x0 + x1) / 2), mm(y0), mm((z0 + z1) / 2)), wood = M.varnish, inside = shade(M.varnish, .1);
  const flat = (pts, h, top, hint) => { const m = extrude(pts.map(p => p.map(mm)), mm(h), hint); m.geometry.rotateX(Math.PI / 2).translate(0, mm(top - h / 2), 0); return m; };

  // Where everything is. The blade of a key stands under its string, at the measured distance from the bridge. So some keys bend sideways.
  const keys = plan({ low, high, w: W, sharp: 11 }).map(q => { const d = LEFT + 15 * W; return { ...q, x: q.x + d, tail: q.tail + d, left: q.left + d, right: q.right + d, cutL: q.cutL + d, cutR: q.cutR + d }; }), RIGHT = LEFT + 30 * W;
  // Two keys on one pair are as far apart as the pitch demands, up to 36 mm, so their neighbors must bend out of the way. The bridge goes where the levers bend least and still stay 8.4 mm apart: steps gives the room that each pair needs, and pairs that would crowd get one common shift.
  const steps = PAIRS.map((own, c) => (c ? 8.4 + table(SOUNDS, own[0]) - table(SOUNDS, own[0] - 1) : 0)).map((_, c, a) => a.slice(0, c + 1).reduce((s, v) => s + v)), blocks = [];
  PAIRS.forEach((own, c) => { blocks.push({ sum: own.reduce((s, i) => s + keys[i].tail + table(SOUNDS, i) - steps[c], 0), keys: own.length, pairs: 1 }); for (let a, b; (b = blocks.at(-1), a = blocks.at(-2)) && a.sum / a.keys > b.sum / b.keys; blocks.pop()) { a.sum += b.sum; a.keys += b.keys; a.pairs += b.pairs; } });
  const shifts = blocks.flatMap(b => Array(b.pairs).fill(b.sum / b.keys));
  const courses = PAIRS.map((own, c) => { const bridge = steps[c] + shifts[c], mid = own.reduce((s, i) => s + i, 0) / own.length, z0 = 22 - 152 * c / (PAIRS.length - 1), x0 = keys[own[0]].tail, z = x => z0 + (x - x0) * SLOPE; return { own, bridge, z, hitch: bridge - table(WHOLE, mid), pins: [0, 1].map(j => [584 - 4.05 * c + 28 * (c % 2) + 14 * j, 77 - 6.2 * c + 2 * j]) }; });
  const blades = keys.map((q, i) => { const c = courses.findIndex(p => p.own.includes(i)), p = courses[c], x = p.bridge - table(SOUNDS, i); return { c, x, z: p.z(x), rail: 82 - 34 * i / (N - 1) }; });

  // The case: a flat box. The keys stick out a little in front. At the left is a small place for the tuning tool.
  const DOWN = 12, L = -R + 10, HINGE = BACK + 4;
  const shell = group(flat([[-R - 10, BACK - 4], [R + 10, BACK - 4], [R + 10, FACE + 10], [RIGHT + 22, FACE + 10], [RIGHT + 22, FRONT + 14], [LEFT - 22, FRONT + 14], [LEFT - 22, FACE + 10], [-R - 10, FACE + 10]], DOWN, DOWN, shade(wood, -.12)), slab(-R, R, DOWN + .3, RIM, BACK, BACK + 10, wood), slab(-R, L, DOWN + .3, RIM, BACK + 10.2, FACE - 10.2, wood), slab(R - 10, R, DOWN + .3, RIM, BACK + 10.2, FACE - 10.2, wood),
    slab(-R, LEFT - 12, DOWN + .3, RIM, FACE - 10, FACE, wood), slab(RIGHT + 12, R, DOWN + .3, RIM, FACE - 10, FACE, wood), [LEFT - 12, RIGHT + 2].map(x => slab(x, x + 10, DOWN + .3, RIM, 86, FRONT, wood)), slab(LEFT - 2, RIGHT + 2, DOWN + .3, 46, FRONT - 8, FRONT, wood), slab(L + .2, LEFT - 12.2, DOWN + .3, 96, 86, 94, inside), slab(L + 2, LEFT - 14, 96.3, 102, 95, FACE - 12, inside), at(k.ball(mm(5), M.brass, 14), mm((L + LEFT) / 2 - 6), mm(105), mm(134)));
  const name = group(slab(LEFT - 1.6, RIGHT + 1.6, 64, 104, 86, 95, inside), slab(LEFT - 1.6, RIGHT + 1.6, 104.3, 108, 83, 98, wood));
  const lid = (() => { const g = group(slab(-R - 8, R + 8, 0, 372, -9, 0, wood), slab(-R - 8, R + 8, 372.2, 376, -10, 4, shade(wood, -.12)), [-.72, 0, .72].map(t => group(slab(R * t - 14, R * t + 14, 3, 46, .3, 1.5, M.brass), bar([mm(R * t - 14), 0, mm(2)], [mm(R * t + 14), 0, mm(2)], mm(2.6), M.brass, 10)))); g.rotation.x = -.2; return group(at(g, 0, mm(RIM + 2), mm(HINGE)), bar([mm(-R + 40), mm(RIM + 2 + 250 * Math.cos(.2)), mm(HINGE - 250 * Math.sin(.2))], [mm(L + 4), mm(RIM - 6), mm(70)], mm(1.1), M.gut, 6)); })();

  // Keys: a cover in front, then a slim lever that runs back to its string. Each one turns on a pin of the balance rail.
  const LEVER = 50, COVER = 53, BASE = 40, HEAD = 34, END = 98, levers = keys.map((q, i) => {
    const b = blades[i], w = q.black ? 5.2 : 5.6, end = Math.min(3.7, ...[i - 1, i + 1].filter(j => blades[j]).map(j => Math.abs(blades[j].x - b.x) / 2 - .3)), tail = [[q.tail + w, b.rail], [b.x + end, b.z - 9], [b.x - end, b.z - 9], [q.tail - w, b.rail]], front = q.black ? [[q.right - .8, END + 78], [q.right - .8, END], ...tail, [q.left + .8, END], [q.left + .8, END + 78]] : (() => { const p = naturalShape(q, FRONT - 13, HEAD, END).map(([x, z]) => [x * 1000 + q.x, z * 1000]); return [...p.slice(0, 5), ...tail, ...p.slice(5)]; })();
    const g = group(flat(front, LEVER - BASE, LEVER, M.maple));
    if (q.black) { const m = extrude([[END + 78, LEVER - 1], [END + 75, 62.5], [END, 62.5], [END, LEVER - 1]].map(p => p.map(mm)), mm(9.4), M.walnut); m.geometry.rotateY(-Math.PI / 2).translate(mm(q.x), 0, 0); g.add(m); } else g.add(flat(naturalShape(q, FRONT - 12.4, HEAD, END).map(([x, z]) => [x * 1000 + q.x, z * 1000]), COVER - LEVER - .1, COVER, M.boxwood));
    return g;
  });
  const rail = group(ridge(keys.filter((_, i) => i % 10 === 0).map((q, j) => [q.tail, blades[j * 10].rail]), 18, 14, DOWN + .3, BASE - 1.2, M.maple), ridge(keys.filter((_, i) => i % 10 === 0).map((q, j) => [q.tail, blades[j * 10].rail]), 12, 12, BASE - 1.1, BASE - .2, M.felt), many(cyl(mm(.9), mm(.9), mm(LEVER + 7 - BASE), {}, 8).geometry, keys.map((q, i) => [mm(q.tail), mm(BASE - .5), mm(blades[i].rail)]), M.brass), slab(LEFT, RIGHT, DOWN + .3, 30, FRONT - 36, FRONT - 22, M.maple), slab(LEFT, RIGHT, 30.2, 34, FRONT - 36, FRONT - 22, M.felt));
  // The tangent: a brass blade whose upper edge crosses both strings of a pair.
  const GAP = 2.6, PUSH = 1.4, bladeShape = extrude([[-2.2, -7], [2.2, -7], [2.2, 4], [5.4, 14], [5.4, STRING - GAP - LEVER], [-5.4, STRING - GAP - LEVER], [-5.4, 14], [-2.2, 4]].map(p => p.map(mm)), mm(1.5)).geometry.rotateY(-Math.PI / 2), tangents = row(bladeShape, blades.map(b => [mm(b.x), mm(LEVER), mm(b.z)]), thin(M.brass));

  // Strings and what they run over.
  const list = courses.flatMap(p => [-1.5, 1.5].flatMap((d, j) => { const q = [[p.hitch, 77.5], [p.bridge, STRING]].map(([x, y]) => [x, y, p.z(x) + d]).concat([[p.pins[j][0], DECK + 9, p.pins[j][1]]]); return [[q[0], q[1]], [q[1], q[2]]]; })), path = f => through(courses.filter((_, i) => i % 4 === 0).map(p => [f(p), p.z(f(p))]), 16, 16, 60);
  const strings = wires(list, .5, M.brass), hitchEdge = path(p => p.hitch + 5).filter(([x]) => x > L + 2), hitchRail = group(flat([...hitchEdge, [hitchEdge.at(-1)[0], BACK + 10.3], [L + .3, BACK + 10.3], [L + .3, hitchEdge[0][1]]], 22, 74, inside), many(cyl(mm(.9), mm(.9), mm(7), {}, 8).geometry, courses.flatMap(p => [-1.5, 1.5].map(d => [mm(p.hitch - .8), mm(73), mm(p.z(p.hitch) + d)])), M.steel));
  const pegs = many(cyl(mm(1.9), mm(1.8), mm(26), {}, 8).geometry, courses.flatMap(p => p.pins.map(([x, z], j) => [mm(x), mm(DECK), mm(z + (j ? 2.1 : -2.1))])), thin(M.steel)), bridge = ridge(path(p => p.bridge), 12, 4.5, DECK + .1, STRING - .5, M.pear);
  // Four strips of cloth go over one pair and under the next, between the blades and the hitch pins.
  const cloth = group([.13, .33, .53, .73].map((share, s) => {
    const rows = courses.map((p, c) => { const near = Math.min(...p.own.map(i => blades[i].x)) - 4, D = near - p.hitch, x = near - D * share, y = (c + s) % 2 ? 1.6 : -1.6; return [-1, 1].map(d => { const u = x + d * D * .09; return [u, y, p.z(u)]; }); }), full = rows.flatMap((r, c) => (c ? [r.map((q, j) => [(q[0] + rows[c - 1][j][0]) / 2, 0, (q[2] + rows[c - 1][j][2]) / 2]), r] : [r])), over = (r, dy, dz) => r.map(([x, y, z]) => [x, dy, z + dz]);
    return skin([over(full[0], -14, 13), over(full[0], -4, 6), ...full, over(full.at(-1), -3, -5), over(full.at(-1), -11, -10)].map(r => r.map(([x, y, z]) => [mm(x), mm(STRING + y), mm(z)])), shade(M.felt, .06 * s));
  }));

  // The soundboard lies over the right part. The board below its edge has a hole to the air under it.
  const BELLY = RIGHT + 14, board = slab(BELLY, R - 10.2, DECK - 3, DECK, BACK + 10.2, FACE - 10.2, M.spruce), belly = (() => { const m = extrude([[BACK + 10.4, DOWN + .3], [84, DOWN + .3], [84, DECK - 3.2], [BACK + 10.4, DECK - 3.2]].map(p => p.map(mm)), mm(8), M.maple, [[[-90, 26], [-20, 26], [-20, 48], [-90, 48]].map(p => p.map(mm))]); m.geometry.rotateY(-Math.PI / 2).translate(mm(BELLY + 5), 0, 0); return m; })(), plank = flat([[R - 10.4, 112], [562, 112], [416, BACK + 10.4], [R - 10.4, BACK + 10.4]], 30, DECK - 3.2, M.maple);

  const part = (title, note, node, explode, more) => ({ name: title, note, node, explode, ...more });
  const parts = [
    part('Case', 'A flat box that stands on a table. At the left is a small place for the tuning tool.', shell, [0, 0, 0]),
    part('Lid', 'Covers the whole box. A cord holds it open.', lid, [[0, .12, 0], [0, .12, -.3]]),
    part('Nameboard', 'A strip of wood that hides the levers behind the keys.', name, [[0, .5, 0], [0, .5, .06]]),
    part('Balance rail', 'Each key rocks on a brass pin in this rail.', rail, [0, .1, .02]),
    part('Keys', 'Wooden levers. The far end goes up when the finger goes down.', group(levers), [0, .2, .02]),
    part('Tangents', 'Brass blades on the far ends of the keys. They hit the strings and stay there.', tangents, [0, .29, .02]),
    part('Hitch-pin rail', 'A plank at the left with a small pin for the end of each string.', hitchRail, [[0, .44, 0], [-.1, .44, 0]]),
    part('Listing cloth', 'Strips of wool between the strings. They keep the left part of each string silent.', cloth, [0, .4, 0]),
    part('Strings', 'Brass wire in 37 pairs for 51 keys.', strings, [0, .54, 0]),
    part('Belly rail', 'Carries the edge of the soundboard. Its hole lets the air below the board breathe.', belly, [0, .13, 0]),
    part('Pin block', 'A thick plank under the right end of the soundboard. It holds the tuning pins.', plank, [[.17, 0, 0], [.17, .1, 0]]),
    part('Soundboard', 'A small, thin plate of spruce. It is the only part that makes the string loud enough to hear.', board, [[0, .22, 0], [.17, .22, 0]]),
    part('Bridge', 'A curved strip that brings the shaking of the strings to the soundboard.', bridge, [[0, .32, 0], [.17, .32, 0]]),
    part('Tuning pins', 'A turn of the pin tunes the string. There are 74.', pegs, [[0, .42, 0], [.17, .42, 0]]),
  ];
  /** Lifts the blade of a key by up millimeters and turns the lever on its pin. */
  const put = (i, up) => { const b = blades[i], arm = b.rail - b.z, a = Math.asin(up / arm), y = mm(BASE), z = mm(b.rail), g = levers[i], c = Math.cos(a), s = Math.sin(a); g.rotation.x = a; g.position.set(0, y - (y * c - z * s), z - (y * s + z * c)); tangents.move(i, mm(up)); }; let last = null;
  const wave = { on: 'Strings', kind: 'string', k: 1, pts: [], dir: [0, 0, 1], size: 0 }, play = {
    low, high, middle: midi('C4'), bends: true,
    // After a second the finger rocks the key. The blade pulls the string a little tighter, and the pitch wavers.
    act(n, t = 0) { if (last != null && last !== n - low) put(last, 0); last = n == null ? null : n - low; if (n != null) put(last, (GAP + PUSH) * ease(0, .07, t) + (t > 1 ? .7 * Math.sin((t - 1) * 13) * ease(1, 1.6, t) : 0)); },
    wave(n) { const i = n - low, b = blades[i], p = courses[b.c]; wave.pts = [[b.x, b.z], [p.bridge, p.z(p.bridge)]].map(([x, z]) => [mm(x), mm(STRING), mm(z)]); wave.size = mm(8 + .03 * table(SOUNDS, i)); return [wave]; },
    say(n) { const i = n - low, own = courses[blades[i].c].own, other = own.find(j => j !== i), L = Math.round(table(SOUNDS, i)); return `The blade hits a pair of strings ${L} mm before the bridge, and this piece swings ${Math.round(hz(n))} times in a second. ${other == null ? 'This key has the pair for itself.' : `The key for ${pretty(low + other)} uses the same pair, so the two cannot sound together.`}`; },
  };
  return Object.assign(assembly({ id: meta.id, name: meta.name, parts, dims: [1.36, .48, .41] }), { play });
};
