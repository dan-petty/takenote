// What the seven towers of the MetroGnome have in common, so that one sees the same hands in each: how high they are, his doors, windows with light behind them, ladders, stones, moss, and the toadstool that stands by each house. Nothing is quite even, and always in the same way.
// The numbers of each tower are meters for somebody of .7 m with his hat, and TOWER.scale makes both larger. A tower looks to +z as he does, and its middle on the ground is 0, 0, 0. Angles are in degrees, from the front to his left side, +x.
import { M, shade, soft } from '../../../core/materials.js';
import { longAxis } from '../../../core/engine.js';
import { skin } from '../shapes.js';
/** The frame of all towers. scale: so much larger both stand on the page, and then his hat ends about 1.96 m above the floor: nearly all players see him over the heads in front of them. tools/crowd.test.mjs measures it. All other numbers here and in the towers are without it. high: where he stands above the ground. size: how much larger he is than build/gnome.js, so he is .7 m tall with his hat. free: the radius of the level place for his feet and, in his bow, for the tails of his coat. wide: how far a tower goes from its middle; its steps, roots, stones and toadstools, up to .2 high, may go to foot. over: how much may rise above his floor, beside him or behind him. ahead: the same in front of him. */
export const TOWER = { scale: 1.225, high: .91, size: .66, free: .205, wide: .43, foot: .5, over: .12, ahead: .04 };
/** He paints his doors in the color of his hat. */
export const DOOR = shade(M.paint, -.1), LIGHT = M.cane, IRON = M.lacquer;
const DEG = Math.PI / 180;
export const row = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / (n - 1))), polar = (deg, r, y) => [r * Math.sin(deg * DEG), y, r * Math.cos(deg * DEG)];
/** Always the same number from 0 to 1 for the same n. */
export const dice = n => (Math.imul(n + 7, 2654435761) >>> 0) / 2 ** 32;
// An opening w wide and h high in all: with a round top, or with a point as in a park of that time. Nothing that a gnome builds is quite upright: skew says how much it leans.
const round = (w, h) => x => h - w / 2 + Math.sqrt(Math.max(0, w * w / 4 - x * x)), pointed = (w, h) => x => h - .866 * w + Math.sqrt(Math.max(0, w * w - (Math.abs(x) + w / 2) ** 2));
const lean = (l, skew) => l.map(([x, y]) => [x + skew * y, y]), under = (top, a, b, n) => [[a, 0], [b, 0], ...row(n, (_, f) => { const x = b + (a - b) * (1 - Math.cos(f * Math.PI)) / 2; return [x, top(x)]; })];

export function parts(kit) {
  const { T, at, ball, bar, box, cyl, extrude, group, mesh, revolve, turn } = kit;
  /** Puts an object against a round wall. It looks outward, and its foot is at the height y, r from the middle. back: how far it leans back. */
  const onto = (o, deg, r, y, tilt = 0, back = 0) => turn(at(turn(turn(o, 0, 0, tilt), -back), 0, y, r), 0, deg * DEG, 0), place = (o, deg, r, y = 0) => at(o, ...polar(deg, r, y));
  /** What stands out of a wall is of the wall, and only its face is a frame: so one sees no plank from behind. */
  const framed = (arch, w, h, off, skew, deep, frame, wall) => { const hole = more => lean(under(arch(w + 2 * more, h + more), -w / 2 - more, w / 2 + more, 13), skew); return group(at(extrude(hole(off), deep, wall, [hole(0)]), 0, 0, -.006), at(extrude(hole(off + .001), .012, frame, [hole(0)]), 0, 0, deep / 2)); };
  const taper = (a, b, r1, r2, hint, sides = 8) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), g = new T.CylinderGeometry(r2, r1, d.length(), sides).translate(0, d.length() / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate(...a); return mesh(g, hint); };
  const disc = (r, h, hint, seg = 24) => turn(cyl(r, r, h, hint, seg), Math.PI / 2, 0, 0), hoop = (R, r, h, hint, seg = 24) => turn(revolve([[r, 0], [R, 0], [R, h], [r, h]], {}, hint, seg), Math.PI / 2, 0, 0); // both look to +z, from z = 0 to h
  return {
    onto, place, taper, disc, hoop,
    /** A door of three boards with two hinges, in a frame. wall: what the wall is made of. tip: its top has a point. */
    door(w, h, { frame = M.spruce, wall = frame, skew = .05, deep = .08, rim = .024, leaf = DOOR, knob = M.brass, tip } = {}) {
      const arch = tip ? pointed : round, top = arch(w, h), a = i => (i / 3 - .5) * w, iron = y => at(box(w * .66, .018, .01, IRON), -w * .15 + skew * y, y, .013), boards = [0, 1, 2].map(i => extrude(lean(under(top, a(i), a(i + 1), 7), skew), .02, shade(leaf, [0, .08, -.05][i])));
      return group(framed(arch, w, h, rim, skew, deep, frame, wall), at(group(boards, iron(h * .17), iron(h * .6), at(ball(.0135, knob, 10), w * .34, h * .42, .02)), 0, 0, deep / 2 - .026));
    },
    /** A small window. bars: how many panes it has, [across, up], or 'lead' for the slanting lead between old panes. shutters: they stand open at both sides. */
    pane(w, h, { frame = M.spruce, wall = frame, bars = [2, 2], shutters, deep = .05, skew = .04, rim = .018, light = LIGHT, lead = IRON, tip } = {}) {
      const arch = tip ? pointed : round, top = arch(w, h), z = deep / 2 - .012;
      const line = (x, y, dx, dy) => { const l = row(81, (_, f) => [x + (f - .5) * dx * 2 * h, y + (f - .5) * dy * 2 * h]).filter(([a, b]) => Math.abs(a) <= w / 2 && b >= 0 && b <= top(a)); return l.length > 4 && bar(...lean([l[0], l.at(-1)], skew).map(q => [...q, z]), .0042, lead, 4); };
      const lines = bars === 'lead' ? [-1, 1].flatMap(s => row(4, i => line(0, h * (.46 + .42 * (i - 1.5)), .6, s * .8))) : [...row(bars[0] - 1, i => line(w * ((i + 1) / bars[0] - .5), h / 2, 0, 1)), ...row(bars[1] - 1, i => line(0, h * (i + 1) / bars[1] * .92, 1, 0))];
      const wing = s => at(turn(extrude([[0, 0], [w / 2, 0], ...row(6, (_, f) => [w / 2 * (1 - f), top(w / 2 * f)])].map(([x, y]) => [s * x, y]), .012, DOOR), 0, -s * .5, 0), s * (w / 2 + rim), 0, z + .012);
      return group(framed(arch, w, h, rim, skew, deep, frame, wall), at(extrude(lean(under(arch(w + .006, h + .003), -w / 2 - .003, w / 2 + .003, 13), skew), .01, light), 0, 0, z - .012), lines.filter(Boolean), shutters && [wing(-1), wing(1)]);
    },
    /** A round window with a cross. Its middle is at y = 0. */
    eye: ({ r = .06, wide = .018, frame = M.spruce, tilt = .06, deep = .024 } = {}) => turn(group(disc(r, .008, LIGHT, 20), hoop(r + wide, r - .002, deep, frame, 20), [0, Math.PI / 2].map(a => turn(at(box(.009, 2 * r, .009, frame), 0, -r, .011), 0, 0, a))), 0, 0, tilt),
    /** The flat stone before a door. */
    doorstone: (r = .1, hint = M.lightGrey) => mesh(new T.ExtrudeGeometry(new T.Shape(row(9, (_, f) => new T.Vector2(r * Math.cos(f * Math.PI) * (1 + .06 * Math.sin(9 * f)), -r * .75 * Math.sin(f * Math.PI)))), { depth: .022, bevelEnabled: false }).rotateX(-Math.PI / 2), hint),
    /** A ladder from a to b. Its rungs are level, and one hangs. */
    ladder({ a, b, w = .11, n = 5, hint = M.spruce, r = .0095 }) { const side = s => (p, k) => [p[0] + s * w / 2 * k, p[1], p[2]], L = side(-1), R = side(1), mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t); return group(bar(L(a, 1.12), L(b, .94), r, hint), bar(R(a, 1.12), R(b, .94), r, hint), row(n, i => { const t = (i + .7) / (n + .25), p = L(mix(a, b, t), 1.2), q = R(mix(a, b, t), 1.2); q[1] += i === 1 ? -.012 : .003; return bar(p, q, r * .8, hint, 5); })); },
    /** A cushion of moss, r wide and h high. */
    moss(r, h, seed = 0) { const o = ball(1, soft(shade(M.felt, [.03, -.04, 0][seed % 3]), 'wool'), 10); o.geometry.scale(r, h, r * (.8 + .3 * dice(seed))).rotateY(seed * 1.3); return o; },
    /** The toadstool that stands by each house: h high, with a cap of the radius r. */
    toadstool: (h = .11, r = .055, tilt = .12, cap = M.red) => turn(group(cyl(r * .42, r * .28, h, M.white, 10), at(revolve([[0, 0], [r * .8, -.004], [r, .012], [r * .82, r * .55], [r * .4, r * .85], [0, r * .92]], { crease: .3 }, cap, 16), 0, h - .01, 0)), tilt, 0, -tilt),
    /** A stone of a field: round, with flat sides. It stands on y = 0. */
    stone(w, h, d, seed, tone = .55) { const g = new T.SphereGeometry(1, 12, 7), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** .72; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 + .1 * Math.sin(3.1 * x + seed) * Math.cos(2.7 * z + 2 * seed); p.setXYZ(i, f(x) * k * w / 2, (f(y) * k + .9) * h / 2, f(z) * k * d / 2); } g.computeVertexNormals(); return mesh(g, shade(M.grey, tone - .5)); },
    /** A leaf of a tree on y = 0: its stalk is at 0, 0 and its point at z = long. lobes: how deep its edge goes in and out, as on an oak. */
    foliage(long, wide, hint, lobes = .2) { const side = s => row(12, (_, t) => new T.Vector2(s * wide / 2 * Math.sin(Math.PI * t ** .75) ** .8 * (1 - lobes + lobes * Math.cos(t * 19)), long * t)); return mesh(new T.ExtrudeGeometry(new T.Shape([...side(1), ...side(-1).reverse().slice(1, -1)]), { depth: .005, bevelEnabled: false }).rotateX(Math.PI / 2), { ...hint, grain: [1, 0, 0] /* strokes go along a leaf */ }); },
    skin,
    /** The whole tower as one mesh, so it costs one draw call. Each piece keeps its color, its own line around it, and its own grain; userData.grain of a piece, in its own space, chooses another one. No piece may have a kind of its own, such as ground. */
    whole(...list) {
      const g = group(...list.flat(9)), own = []; g.updateMatrixWorld(true);
      g.traverse(m => { if (!m.isMesh) return; const d = m.userData; for (let i = 0; i < (m.isInstancedMesh ? m.count : 1); i++) own.push(d.grain && new T.Vector3(...d.grain).transformDirection(m.matrixWorld).toArray()); Object.assign(d, { tone: Math.min(1, d.tone) + 2 * (d.accent ?? 0), accent: 0 }); });
      const one = kit.pack(g).children[1], { position: { array: p }, aId: { array: id } } = one.geometry.attributes, grain = new Int8Array(id.length * 4);
      for (let a = 0, b = 0; a < id.length; a = b) { while (b < id.length && id[b] === id[a]) b++; const l = own[id[a]] ?? longAxis(p.subarray(3 * a, 3 * b)); for (let i = 4 * a; i < 4 * b; i++) grain[i] = Math.round(127 * (l[i & 3] ?? 0)); }
      one.geometry.setAttribute('aGrain', new T.BufferAttribute(grain, 4, true)); return one;
    },
  };
}
