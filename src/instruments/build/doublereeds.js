// The double reeds: tools for keywork on a tube, and the oboe and the English horn from one plan. bassoon.js uses the tools too.
// All measures in this file are millimeters; lay() turns them into meters. A tube lies along x: s is the place along it, from the reed to the bell.
// A point on a tube is [s, angle, height]: angle 0 is the front, where the finger holes are, and 90 degrees is the side of the right hand; height is measured from the wood.
import { M, shade } from '../../core/materials.js';
import { hz, pretty } from '../../core/music.js';
import { arc, long, pipe, skin } from './shapes.js';

const RAD = Math.PI / 180, clamp = v => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
/** A function from a table [[x, value], ...] with straight lines between its points. */
export const table = rows => x => { if (x <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) { const [a, p] = rows[i - 1], [b, q] = rows[i]; if (x <= b) return b - a < 1e-9 ? q : mix(p, q, (x - a) / (b - a)); } return rows.at(-1)[1]; };
/** A smooth curve through points with any number of coordinates: n steps for each piece. */
const flow = (p, n) => p.slice(1).flatMap((q, i) => Array.from({ length: n + (i === p.length - 2) }, (_, j) => { const t = j / n, a = p[Math.max(0, i - 1)], b = p[i], d = p[Math.min(p.length - 1, i + 2)]; return b.map((v, c) => { const m = (q[c] - a[c]) / 2, o = (d[c] - v) / 2; return (2 * t ** 3 - 3 * t * t + 1) * v + (t ** 3 - 2 * t * t + t) * m + (3 * t * t - 2 * t ** 3) * q[c] + (t ** 3 - t * t) * o; }); }));

export const METAL = M.silver, STEEL = shade(M.silver, -.12);
/** detail: less than 1 makes small round pieces with fewer sides, for a big model with many of them. */
export function reeds(k, detail = 1) {
  const { group, revolve, bar, ball } = k, facets = n => Math.round(n * detail);
  /** The surface of a tube. radius: a number or s => mm. y, z: where its axis runs. */
  const surface = (wide, y = 0, z = 0) => {
    const radius = typeof wide === 'function' ? wide : () => wide, normal = a => [0, Math.cos(a * RAD), Math.sin(a * RAD)];
    const F = { radius, normal, at: (s, a, h = 0) => { const n = normal(a), r = radius(s) + h; return [s, y + n[1] * r, z + n[2] * r]; } };
    /** The angle at which a point of this height stands so far to the side of the middle, as seen from the front. */
    F.side = (s, across, h = 3.6) => Math.asin(Math.max(-1, Math.min(1, across / (radius(s) + h)))) / RAD;
    /** Puts a piece that stands on y = 0 on the tube. */
    F.put = (m, s, a, h = 0) => { m.geometry.rotateX(a * RAD).translate(...F.at(s, a, h)); return m; };
    return F;
  };
  /** A body turned on a lathe, along x. outer and bore: [[s, radius], ...]. */
  const lathe = (outer, bore, hint, seg = 40) => { const m = revolve([...outer.map(([s, r]) => [r, s]), ...[...bore].reverse().map(([s, r]) => [r, s])], { crease: .72 }, hint, seg); m.geometry.rotateZ(-Math.PI / 2); return m; };
  /** A metal strip or a touch piece: an oval cross section of changing width along points with their normals. round: the far end is a half circle. */
  const strip = (pts, normals, width, thick, hint = METAL, { sides = 8, round } = {}) => {
    const of = v => pts.map((_, i) => (typeof v === 'function' ? v(i / (pts.length - 1)) : v)), w = of(width), d = of(thick);
    if (round) { const [a, b] = pts.slice(-2), f = b.map((v, c) => v - a[c]), l = Math.hypot(...f), r = w.at(-1) / 2, h = d.at(-1); pts = [...pts]; normals = [...normals]; for (const q of [30, 58, 82]) { pts.push(b.map((v, c) => v + f[c] / l * r * Math.sin(q * RAD))); normals.push(normals.at(-1)); w.push(2 * r * Math.cos(q * RAD)); d.push(h * Math.cos(q * RAD) ** .4); } }
    const last = pts.length - 1;
    const rows = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(last, i + 1)], f = b.map((v, c) => v - a[c]), l = Math.hypot(...f) || 1; f.forEach((v, c) => { f[c] = v / l; });
      let n = normals[i]; const q = n[0] * f[0] + n[1] * f[1] + n[2] * f[2]; n = n.map((v, c) => v - f[c] * q); const m = Math.hypot(...n) || 1; n = n.map(v => v / m); const e = [f[1] * n[2] - f[2] * n[1], f[2] * n[0] - f[0] * n[2], f[0] * n[1] - f[1] * n[0]];
      return Array.from({ length: sides }, (_, j) => { const u = (j + .5) / sides * 2 * Math.PI, c = Math.cos(u), s = Math.sin(u), x = Math.sign(c) * Math.abs(c) ** .7 * w[i] / 2, y = Math.sign(s) * Math.abs(s) ** .7 * d[i] / 2; return p.map((v, g) => v + e[g] * x + n[g] * y); });
    });
    return skin(rows, hint, { around: true, ends: true });
  };
  /** The same over the surface of a tube: path [[s, angle, height], ...]. */
  const arm = (F, path, width = 2.2, thick = 1.3, hint = METAL, n = 4, more) => { const p = flow(path, n); return strip(p.map(q => F.at(...q)), p.map(q => F.normal(q[1])), width, thick, hint, more); };
  /** Width of a touch piece that is a spoon: thin at its root, wide near its end. */
  const spoon = (thin, wide, from = .45) => t => { const u = clamp((t - from) / (1 - from)); return mix(thin, wide, u < .72 ? .5 - .5 * Math.cos(u / .72 * Math.PI) : 1 - .22 * ((u - .72) / .28) ** 2); };
  /** Width of a leaf. peak: where it is widest. */
  const leaf = (thin, wide, peak = .5) => t => thin + (wide - thin) * Math.max(0, Math.sin(Math.PI * t ** (Math.log(.5) / Math.log(peak)))) ** .8;

  const PAD = 1.4, SEAT = .6;
  /** The rim of a tone hole with the hole in it. */
  const hole = (F, s, a, r, wood) => { const m = r * .72; return group(F.put(revolve([[0, -1.6], [m + 1, -1.6], [m + 1, SEAT - .1], [m, SEAT - .1], [m, SEAT - .6], [0, SEAT - .6]], { crease: .9 }, wood, facets(18)), s, a), F.put(revolve([[0, SEAT - .5], [m - .05, SEAT - .5], [m - .05, SEAT - .35], [0, SEAT - .35]], { crease: .9 }, M.hollow, facets(16)), s, a)); };
  const pad = (F, s, a, r, hint = M.cork) => F.put(revolve([[0, SEAT], [r * .9, SEAT], [r * .93, SEAT + PAD], [0, SEAT + PAD]], { crease: .9 }, hint, facets(16)), s, a);
  /** A key cup over its pad. flat: a plate for a finger. vent: a small hole in its middle. */
  const cup = (F, s, a, r, { flat, vent, hint = METAL } = {}) => {
    const h = SEAT + PAD, top = flat ? [[r, h + 1.5], [r * .86, h + 2.1], [r * .6, h + 1.95], [0, h + 1.8]] : [[r, h + 1.3], [r * .82, h + 2.1], [r * .45, h + 2.6], [0, h + 2.75]], m = F.put(revolve([[0, h], [r, h], ...top], { crease: .8 }, hint, facets(22)), s, a);
    return vent ? group(m, F.put(revolve([[0, h + 1.9], [vent, h + 1.9], [vent, h + 2.15], [0, h + 2.15]], { crease: .9 }, M.hollow, 12), s, a)) : m;
  };
  /** A ring for a finger around an open hole. */
  const ringKey = (F, s, a, r, inner, hint = METAL) => { const h = SEAT + PAD * .6; return F.put(revolve([[inner, h], [r, h], [r, h + 1.6], [r * .86, h + 2.2], [inner * 1.08, h + 2.2], [inner, h + 1.8]], { crease: .8 }, hint, 24), s, a); };
  const post = (F, [s, a, h], r = 1.75) => F.put(revolve([[0, -1], [r * .95, -1], [r * .95, .5], [r * .55, 1.1], [r * .5, h - r * .8], [r * .87, h - r * .5], [r, h], [r * .87, h + r * .5], [r * .5, h + r * .87], [0, h + r]], { crease: .3 }, M.nickel, facets(9)), s, a);
  /** Posts at the ends of a rod, and more of them between: at: places along it. */
  const rod = (F, from, to, a, h, { r = 1.15, at = [], ball: b = 1.75 } = {}) => group(bar(F.at(from, a, h), F.at(to, a, h), r, STEEL, 8), ...[from, ...at, to].map(s => post(F, [s, a, h], b)));
  /** A hinge tube on a rod: it belongs to the key that turns. */
  const hinge = (F, from, to, a, h, r = 1.75, hint = METAL) => bar(F.at(from, a, h), F.at(to, a, h), r, hint, 9);
  const dot = (F, s, a, h, r = 4.6) => { const b = ball(r, M.sound, facets(14)); b.geometry.translate(...F.at(s, a, h + r * .7)); b.visible = false; return b; };

  /** Keys that turn. Each has its state in now[]: 1 when the pad stands open, or when a touch piece is up. */
  const works = () => {
    const list = [], dots = [];
    return {
      list,
      /**
       * F: the tube. name: for the table of notes. hinge: a point [s, angle, height] of the axis on which it turns; across: that axis lies across the tube.
       * cup: [s, angle] of the pad, on another tube with seat. Or tip: [s, angle, height] of a touch piece that goes down, against the direction up. lift: how far that place moves. rest: its state when nobody plays.
       * nodes: the metal, drawn in the closed state. pad: what goes with it in the part "Pads". finger: { name: [s, angle, height] } where the fingers press.
       */
      key({ F, name, hinge: q, across, cup: c, seat = F, tip, up: high = [0, 1, 0], lift = 2.4, rest = 0, nodes, pad: soft, finger = {} }) {
        const o = F.at(...q), n = F.normal(q[1]), axis = across ? [0, -n[2], n[1]] : [1, 0, 0], aim = c ? [...c, 2] : tip, d = seat.at(...aim).map((v, i) => v - o[i]), v = [axis[1] * d[2] - axis[2] * d[1], axis[2] * d[0] - axis[0] * d[2], axis[0] * d[1] - axis[1] * d[0]], m = c ? seat.normal(aim[1]) : high, out = v[0] * m[0] + v[1] * m[1] + v[2] * m[2], up = c ? out : Math.hypot(...v) * Math.sign(out || 1);
        const hang = list_ => { const inner = k.at(group(list_), -o[0], -o[1], -o[2]); return k.at(group(inner), ...o); }, marks = Object.entries(finger).map(([f, p]) => { const b = dot(F, ...p); dots.push([f, b]); return b; });
        const node = hang([...nodes, ...marks]), under = soft ? hang([soft].flat()) : null; list.push({ name, turns: [node, under].filter(Boolean), axis: new k.T.Vector3(...axis), full: lift / up, rest }); return { node, pad: under };
      },
      /** A finger that presses the wood itself, or a second name for a place. */
      mark(f, b) { dots.push([f, b]); return b; },
      show(fingers) { for (const [f, b] of dots) b.visible = !!fingers && fingers.includes(f); },
      turn(i, v) { const q = list[i]; for (const t of q.turns) t.quaternion.setFromAxisAngle(q.axis, q.full * v); },
      set(state) { for (let i = 0; i < list.length; i++) this.turn(i, state[i]); },
    };
  };
  /** Moves the keys from where they are to the state of a note. target: note => { state: [...], fingers: [...] }. */
  const player = (w, target) => {
    const rest = w.list.map(q => q.rest), from = [...rest], now = [...rest]; let last = null; w.set(rest); w.show(null);
    return (note, t = 0) => {
      if (note !== last) { now.forEach((v, i) => { from[i] = v; }); last = note; w.show(note == null ? null : target(note).fingers); }
      const to = note == null ? rest : target(note).state, q = note == null || t <= 0 ? 1 : 1 - (1 - clamp(t / .09)) ** 2; // t = 0 is a picture that stands still: it shows the keys where they go
      for (let i = 0; i < now.length; i++) now[i] = mix(from[i], to[i], q); w.set(now);
    };
  };
  /** The two cane blades with their bark and the thread. from: the tip; the reed goes to +s. All along the middle of the tube. */
  const reed = ({ tip, scrape, throat, end, wide, waist, gap, thick, tilt = 0 }) => {
    const rows = (a, b, side, n) => Array.from({ length: n + 1 }, (_, i) => {
      const s = mix(a, b, i / n), u = clamp((s - tip) / (throat - tip)), w = mix(wide, waist, u ** .8) / 2, t = mix(.12, thick, clamp((s - tip) / (scrape - tip)) ** 1.4) + (s > scrape ? thick * .35 : 0), high = mix(gap, waist / 2 - t, u ** 1.1), m = 8, out = [], inn = [];
      for (let j = 0; j <= m; j++) { const c = Math.cos(Math.PI * j / m), y = Math.sin(Math.PI * j / m) ** mix(.8, 1, u); out.push([s, side * (y * high + t * y), c * w]); inn.push([s, side * Math.max(.02, y * high), c * (w - .15)]); } return [...out, ...inn.reverse()];
    });
    const blade = side => { const g = group(skin(rows(tip, scrape, side, 8), shade(M.cane, .06), { around: true, ends: true, flip: side < 0 }), skin(rows(scrape, end, side, 7), shade(M.cane, -.12), { around: true, ends: true, flip: side < 0 })); return g; };
    const upper = blade(1), lower = blade(-1), all = group(upper, lower); all.rotation.x = tilt; return { all, upper, lower };
  };
  /** Thread in close turns. */
  const thread = (from, to, r0, r1, turns, hint) => { const n = turns * 2, row = Array.from({ length: n + 1 }, (_, i) => [mix(from, to, i / n), mix(r0, r1, i / n) + (i % 2 ? .28 : 0)]); return lathe([[from, r0 - .6], ...row, [to, r1 - .6]], [], hint, 20); };
  return { surface, lathe, strip, arm, spoon, leaf, hole, pad, cup, ringKey, post, rod, hinge, dot, works, player, reed, thread };
}

/** From a fingering as text, "L1 L2 L3 R4:C" with "L1/" for a half hole, to a function that tells if a key is pressed. */
export const pressed = text => { const all = text.split(' ').filter(Boolean), half = all.some(f => f.endsWith('/')), set = new Set(all.map(f => f.replace('/', ''))); const p = f => set.has(f); p.half = half; p.list = [...set]; return p; };
/** The place of a model on the table: millimeters along its own axes to meters. lean: how much the bell end stands higher. */
export const lay = (k, { mid, high, lean = 0 }) => {
  const c = Math.cos(lean), s = Math.sin(lean), turn = (x, y) => [x * c - y * s, x * s + y * c];
  const point = ([x, y, z]) => { const [a, b] = turn(x - mid, y); return [a / 1000, (b + high) / 1000, z / 1000]; }, way = ([x, y, z]) => { const [a, b] = turn(x, y); return [a / 1000, b / 1000, z / 1000]; };
  return { point, way: e => (Array.isArray(e[0]) ? e.map(way) : way(e)), node: (...c) => { const g = k.group(...c); g.scale.setScalar(.001); g.rotation.z = lean; g.position.set(...point([0, 0, 0])); return k.group(g); } };
};
export { flow, mix, RAD };

// The first choice of fingers for each written note, after the Woodwind Fingering Guide (wfg.woodwind.org/oboe). F sharp 6 and G6 are two of several choices there. LT, RT: thumbs. L1 to L4, R1 to R4: index to little finger. "R4:C": that finger on that key. "L1/": half of the hole stays open.
const SIX = 'L1 L2 L3 R1 R2 R3', HALF = 'L1/ L2 L3 R1 R2 R3', OCT = 'LT:oct1 L1', SIDE = 'L1s:oct2 L1';
const OBOE = [[58, `${SIX} R4:C L4:Bb`], [59, `${SIX} R4:C L4:B`], [60, `${SIX} R4:C`], [61, `${SIX} R4:C#`], [62, SIX], [63, `${SIX} R4:Eb`], [64, 'L1 L2 L3 R1 R2'], [65, 'L1 L2 L3 R1 R2 R3:F'], [66, 'L1 L2 L3 R1'], [67, 'L1 L2 L3'], [68, 'L1 L2 L3 L4:G#'], [69, 'L1 L2'], [70, 'L1 L2 R1'], [71, 'L1'], [72, 'L1 R1'],
  [73, `${HALF} R4:C#`], [74, HALF], [75, `${HALF} R4:Eb`], [76, `${OCT} L2 L3 R1 R2`], [77, `${OCT} L2 L3 R1 R2 R3:F`], [78, `${OCT} L2 L3 R1`], [79, `${OCT} L2 L3`], [80, `${OCT} L2 L3 L4:G#`], [81, `${SIDE} L2`], [82, `${SIDE} L2 R1`], [83, SIDE], [84, `${SIDE} R1`],
  [85, 'L2 L3 R1 R4:C'], [86, 'L1/ L2 L3 R4:C'], [87, 'L1/ L2 L3 L4:B R2 R3'], [88, 'LT:oct1 L1/ L2 L3 L4:G# L4:Eb R2 R3'], [89, 'LT:oct1 L1/ L2 L4:G# L4:Eb R2 R3'], [90, 'LT:oct1 L1/ L2 R1 R4:C'], [91, 'LT:oct1 L1/ L4:G# L4:Eb R1 R4:C']];
/** Which pads stand open for these fingers, from the top of the tube to its end. p: see pressed(). */
const open = {
  oct2: p => p('L1s:oct2'), oct1: p => p('LT:oct1'), L1: p => (p('L1') ? (p.half ? .35 : 0) : 1), c5: p => p('R1') && !p('L2'), L2: p => !p('L2'), b4: p => p('R1') && !p('L3'), L3: p => !p('L3'), g4: p => p('L4:G#'),
  R1: p => !p('R1'), f4: p => !p('R2') && !p('R3'), R2: p => !p('R2'), f: p => p('R3:F'), R3: p => !p('R3'), eb: p => p('R4:Eb') || p('L4:Eb'), c: p => !['R4:C', 'R4:C#', 'L4:B', 'L4:Bb'].some(p), cis: p => p('R4:C#'), b: p => !p('L4:B') && !p('L4:Bb'), bes: p => !p('L4:Bb'),
};

/**
 * The oboe and the English horn. p: the measures, see oboe.js. holes: where each hole lies along the wood; joints: where the top and the lower joint end.
 * Returns the parts for kit.assembly() and the way to play it.
 */
export function oboes(k, p) {
  const R = reeds(k), { group, bar, ball } = k, { arm, strip, cup, pad, hole, hinge, rod, post, spoon, leaf, lathe } = R, H = p.holes, [J1, J2] = p.joints, F = R.surface(table(p.outer)), wood = M.grenadilla, rim = shade(wood, .16), w = R.works(), up = [0, 1, 0];
  const { point, way, node } = lay(k, p.lies), left = s => F.side(s, p.rods.left), low = s => F.side(s, p.rods.low), right = s => F.side(s, -p.rods.right, 5.2);
  /** A free piece of metal away from the tube: points [s, y, z]. */
  const free = (pts, width, thick = 1.5) => { const q = flow(pts, 4); return strip(q, q.map(() => up), width, thick, METAL, { round: true }); };

  // The wood: three joints with their tenons, and the holes in them.
  const cut = (a, b) => (rows => [[a, table(rows)(a)], ...rows.filter(([s]) => s > a && s < b), [b, table(rows)(b)]]), side = (a, b) => cut(a, b)(p.outer), inside = (a, b) => cut(a, b)(p.bore);
  const tenon = (s, r) => group(lathe([[s - .5, r], [s + 19, r]], inside(s - .5, s + 19), wood), lathe([[s + 3, r], [s + 3.6, r + .7], [s + 15.4, r + .7], [s + 16, r]], [], M.cork)), band = s => lathe([[s - 2.6, F.radius(s) + .1], [s - 2.2, F.radius(s) + .75], [s + 2.2, F.radius(s) + .75], [s + 2.6, F.radius(s) + .1]], [], METAL);
  const joints = { top: [], low: [], bell: [] }, home = s => (s < J1 ? 'top' : s < J2 ? 'low' : 'bell'), soft = { top: [], low: [], bell: [] }, frame = { top: [], low: [], bell: [] };
  joints.top.push(lathe(side(p.from, J1), inside(p.from, J1), wood), tenon(J1, p.tenons[0]), band(J1 - 2.7)); joints.low.push(lathe(side(J1, J2), inside(J1, J2), wood), tenon(J2, p.tenons[1])); joints.bell.push(lathe(flow(side(J2, p.long), 3), inside(J2, p.long), wood, 48), band(J2 + 2.7), ...(p.bellRing ? [lathe(p.bellRing, [], METAL, 48)] : []));

  // Keys. Each bucket becomes one part.
  const LH = [], RH = [], L4 = [], R4 = [], OCTAVE = [], TRILL = [], BELL = [];
  const add = (bucket, q) => { const { node: n, pad: under } = w.key({ F, ...q }); bucket.push(n); if (under) soft[home(q.cup[0])].push(under); };
  /** A cup in the front row on an arm to a rod at its side. */
  const front = (bucket, name, s, r, a, turn, { flat, vent, lift = 2.6, more = [], pads = [], finger, sleeve = 4, wide = 2.2, holeAt } = {}) => {
    const dir = Math.sign(turn - a), edge = a + dir * Math.atan(r * .8 / (F.radius(s) + 3)) / RAD; joints[home(s)].push(hole(F, s, a, r, rim), ...(holeAt || []));
    add(bucket, { name, hinge: [s, turn, 3.6], cup: [s, a], lift, rest: +open[name](pressed('')), finger, pad: [pad(F, s, a, r * .94, r > 4.6 ? M.skin : M.cork), ...pads],
      nodes: [cup(F, s, a, r, { flat, vent }), arm(F, flat ? [[s, edge, 3.1], [s, mix(edge, turn, .5), 3.9], [s, turn, 3.6]] : [[s, a - dir * 4, 4.9], [s, a + dir * 6, 5], [s, mix(edge, turn, .55), 4.4], [s, turn, 3.6]], flat ? t => mix(r * 1.15, 2.2, t ** .6) : wide, 1.4), hinge(F, s - sleeve, s + sleeve, turn, 3.6), ...more] });
  };
  const deg = (s, z, h = 3) => F.side(s, z, h);
  // Left hand: a plate with a lobe for the half hole, a plate for each other finger, and two cups that the right index finger lets go.
  const lobe = H.L1f ?? H.L1, lobeAt = lobe + 9;
  front(LH, 'L1', H.L1, 5.7, 0, left(H.L1), { flat: true, vent: H.L1f ? 0 : .9, finger: { L1: [lobe, 0, 5], 'L1/': [lobeAt, 0, 4] }, more: [cup(F, lobeAt, 0, 3.3, { flat: true }), ...(H.L1f ? [cup(F, H.L1f, 0, 5.7, { flat: true }), arm(F, [[H.L1 + 3, -9, 2.8], [mix(H.L1, H.L1f, .5), -13, 3], [H.L1f - 3, -9, 2.8]], 7, 1.6)] : [])] });
  front(LH, 'c5', H.c5, 4.1, H.L1f ? 34 : 0, left(H.c5)); // on the English horn it stands beside the long plate of the first finger
  front(LH, 'L2', H.L2, 5.7, 0, left(H.L2), { flat: true, vent: 1.7, finger: { L2: [H.L2, 0, 5] } }); front(LH, 'b4', H.b4, 4.1, 0, left(H.b4));
  front(LH, 'L3', H.L3, H.L3f ? 4.6 : 5.7, 0, left(H.L3), { flat: !H.L3f, vent: H.L3f ? 0 : 1.7, finger: { L3: H.L3f ? [H.L3f, -14, 5] : [H.L3, 0, 5] }, more: H.L3f ? [cup(F, H.L3f, -14, 6, { flat: true }), arm(F, [[H.L3f, 4, 3.6], [H.L3f, 30, 4.2], [H.L3f, left(H.L3f), 3.6]], t => mix(5, 2.2, t)), hinge(F, H.L3f - 4, H.L3 - 4, left(H.L3), 3.6)] : [] });
  // Right hand: three fingers, the small cup for F sharp, and the key for F between the last two.
  const reach = H.R1f ? [cup(F, H.R1f, 0, 6, { flat: true }), arm(F, [[H.R1f, 14, 3], [H.R1f, 40, 3.9], [H.R1f, low(H.R1f), 3.6]], t => mix(6, 2.2, t)), hinge(F, H.R1 + 4, H.R1f + 4, low(H.R1), 3.6)] : [cup(F, H.R1 + 11.6, 0, 4.6, { flat: true })];
  front(RH, 'R1', H.R1, H.R1f ? 5 : 6.2, 0, low(H.R1), { flat: !H.R1f, finger: { R1: [H.R1f ?? H.R1, 0, 5] }, more: reach }); front(RH, 'f4', H.f4, 4.2, 0, low(H.f4)); front(RH, 'R2', H.R2, 6, 0, low(H.R2), { flat: true, vent: 1.1, finger: { R2: [H.R2, 0, 5] } });
  joints.low.push(hole(F, H.R3, 0, 5.2, rim));
  add(RH, { name: 'R3', hinge: [H.R3, low(H.R3), 3.6], cup: [H.R3, 0], lift: 1.8, rest: 1, finger: { R3: [H.R3, 0, 4] }, nodes: [R.ringKey(F, H.R3, 0, 6.2, 3.5), ...[-4, 4].map(d => arm(F, [[H.R3 + d * .7, 22, 3], [H.R3 + d, 38, 3.8], [H.R3 + d, low(H.R3), 3.6]], 2)), hinge(F, H.R3 - 6, H.R3 + 6, low(H.R3), 3.6)] });
  { const s = H.f, t = deg(s, 9); joints.low.push(hole(F, s, 0, 4, rim)); add(RH, { name: 'f', hinge: [s, t, 4], cup: [s, 0], lift: 2.4, finger: { 'R3:F': [s, -12, 5] }, pad: pad(F, s, 0, 3.8), nodes: [cup(F, s, 0, 4), arm(F, [[s, t, 4], [s, 14, 5.2], [s - .6, -14, 5.4], [s - 2.4, -34, 4.6]], x => 2.4 + 5.4 * Math.sin(Math.PI * clamp(x * 1.05)) ** .7, 1.6), hinge(F, s - 6, s + 6, t, 4)] }); }
  // The bridge from the upper cup of G sharp to the lower joint, the bar across the front and the curved lever at the left.
  const cross = (H.f4 + H.R2) / 2 - 2; RH.push(arm(F, [[cross, low(cross), 3.8], [cross, 20, 5], [cross, -20, 5], [cross, right(cross) + 4, 5]], 2.1), arm(F, [[H.R3 - 5, -58, 4.5], [H.R3 + 3, -50, 6], [H.R3 + 14, -48, 5], [H.R3 + 22, -53, 5.4], [H.R3 + 28, -52, 4.6]], leaf(2, 3.2), 1.5));
  const fork = H.eb + 3; joints.low.push(hole(F, fork, 74, 4.4, rim)); RH.push(cup(F, fork, 74, 4.8), arm(F, [[fork, 74, 4.8], [fork - 8, 75, 5.6], [H.R3 + 11, F.side(H.R3 + 11, p.rods.low + 5.6, 6.8), 6.8]], 2.2)); soft.low.push(pad(F, fork, 74, 4.5));

  // Left little finger: G sharp with its own short rod, and the levers for B, B flat and E flat on the long rod at the left side of the player.
  const G = H.g4 - 15, r0 = F.radius(G); joints.top.push(hole(F, H.g4, 0, 4.4, rim));
  add(L4, { name: 'g4', hinge: [G, 4, 4], cup: [H.g4, 0], lift: 2.6, pad: pad(F, H.g4, 0, 4.1), nodes: [cup(F, H.g4, 0, 4.3), arm(F, [[H.g4, 0, 4.9], [H.g4 + 1.5, 24, 4.8], [H.g4 + 3, left(H.g4), 4]], 2.2), arm(F, [[H.g4 + 1, 14, 4.6], [H.g4 + 9, 20, 5.2], [H.g4 + 14, 44, 4.6], [H.g4 + 20, low(H.g4 + 20), 4]], 2.2)] });
  const z = p.rods.right, y0 = r0 - 11.6, E = H.g4 + 33;
  const lever = (f, tip, nodes) => w.key({ F, name: `L4:${f}`, hinge: [E, right(E), 5.2], tip, lift: -3.4, finger: { [`L4:${f}`]: tip }, nodes }), touch = (pts, wide) => { const q = pts.map(([s, y, x]) => [s, y + y0, x]); return { m: free(q, spoon(2.8, wide, .55), 1.7), at: q.at(-2) }; }, polar = ([s, y, x]) => [s, Math.atan2(x, y) / RAD, Math.hypot(x, y) - F.radius(s)];
  { const g = G, a = touch([[g, r0 + 4.6, 1], [g - 1, r0 + 4.6, -6], [g - 4, r0 + 3.4, -14], [g - 8, r0 + 2, -22], [g - 10, r0 + 1.4, -29]], 8); L4.push(lever('G#', polar(a.at), [a.m]).node);
    const b = touch([[E, 5, -z], [E - 12, 7.5, -z - 1.5], [E - 34, 8.5, -z - 2], [E - 44, 9, -z - 4], [E - 49, 9.4, -z - 11], [E - 52, 10, -z - 17]], 7.6); L4.push(lever('B', polar(b.at), [b.m, hinge(F, E - 6, E + 6, right(E), 5.2)]).node);
    const c = touch([[E, 2, -z - 1], [E - 12, 4, -z - 4], [E - 30, 5.4, -z - 5.5], [E - 38, 6, -z - 8], [E - 43, 6.6, -z - 16], [E - 46, 7.4, -z - 22]], 7.6); if (H.bes) L4.push(lever('Bb', polar(c.at), [c.m]).node);
    const e = [E - 46, r0 + 1, -z + 3.4]; L4.push(lever('Eb', polar(e), [free([[E - 30, r0 - 2, -z + 1], [E - 38, r0, -z + 2], e], spoon(2.4, 7, .2), 1.6)]).node); }
  // Right little finger: three spoons, and the cups that they open or close.
  const N = H.R3 + 24, r1 = F.radius(N), mid = -1, off = 14, spoonOf = pts => { const q = pts.map(([s, y, x]) => [s, y + r1 - 13, x]); return { m: free(q, spoon(3, 10.4, .38), 2), at: q.at(-2) }; };
  const S = { C: spoonOf([[N - 9, 17.6, 2], [N - 10, 16.6, 9], [N - 12, 14.6, 16], [N - 13, 13.4, 23], [N - 13, 12.8, 30]]), 'C#': spoonOf([[N + 9, 17.8, 1], [N + 8, 16.6, 10], [N + 5, 14.6, 18], [N + 1, 13.2, 25], [N - 1, 12.6, 32]]), Eb: spoonOf([[N, 17.9, 4], [N - 1.6, 16.8, 9], [N - 3, 15.4, 14], [N - 4, 14.6, 20]]) };
  const spoonKey = (f, a, more) => R4.push(w.key({ F, name: `R4:${f}`, hinge: [N, a, 4], tip: polar(S[f].at), lift: -3, finger: { [`R4:${f}`]: polar(S[f].at) }, nodes: [S[f].m, ...more] }).node);
  const swing = (name, s, r, a, h) => { // a cup on a lever that rocks on a cross rod
    joints[home(s)].push(hole(F, s, a, r, rim)); frame.low.push(group(bar(F.at(s + 19, a - 17, 4), F.at(s + 19, a + 17, 4), 1.1, STEEL, 8), post(F, [s + 19, a - 17, 4]), post(F, [s + 19, a + 17, 4])));
    add(R4, { name, hinge: [s + 19, a, 4], across: true, cup: [s, a], lift: 3, pad: pad(F, s, a, r * .94, M.skin), nodes: [cup(F, s, a, r), arm(F, [[s - r * .5, a, 4.9], [s + 6, a, 5], [s + 14, a - 3, 4.6], [s + 19, a - 2, 5.4], [s + h, a + 1, 4.8]], t => 2.4 + .9 * Math.sin(t * Math.PI), 1.6)] }); };
  spoonKey('C', off, []); spoonKey('C#', mid, [arm(F, [[H.cis + 33, mid, 4], [H.cis + 33, -18, 5.6], [H.cis + 33, -33, 6]], 2)]); spoonKey('Eb', off, [arm(F, [[H.c + 8, off, 4], [H.c + 8, -10, 5.8], [H.c + 8, -38, 6]], 2), hinge(F, H.c + 4.6, H.c + 11, off, 4), hinge(F, N - 5, N + 7, off, 4)]);
  swing('eb', H.eb, 6, deg(H.eb, -10), H.c + 9 - H.eb); swing('cis', H.cis, 6.2, deg(H.cis, -9), 33);
  const big = (bucket, name, s, r, turn, sleeve) => { const a = deg(s, p.rods.big); joints[home(s)].push(hole(F, s, a, r, rim)); add(bucket, { name, hinge: [s, turn, 4], cup: [s, a], lift: 3.4, rest: 1, pad: pad(F, s, a, r * .94, M.skin), nodes: [cup(F, s, a, r), arm(F, [[s, a + 6, 4.9], [s, a - 6, 5], [s, mix(a, turn, .5), 5.4], [s, turn, 4]], 2.3, 1.5), hinge(F, ...sleeve, turn, 4)] }); };
  big(R4, 'c', H.c, 7, off, [N + 7.6, H.c + 4]); big(L4, 'b', H.b, 7.4, mid, [H.b - 26, H.b + 5]);
  // The long way of the left little finger to the lowest holes.
  L4.push(hinge(F, E + 12, J2 - 12, right(H.eb), 5.2, 1.6), arm(F, [[H.b - 58, right(H.b - 58), 5.2], [H.b - 58, -50, 6], [H.b - 58, mid, 5]], 2.1));
  if (H.bes) {
    L4.push(arm(F, [[J2 - 13, right(J2 - 13), 5.2], [J2 - 13, -44, 6], [J2 - 13, -28, 5.6], [J2 - 8, -24, 5.4], [J2 - 1, -24, 5.4]], 2.4)); big(BELL, 'bes', H.bes, 8, mid, [J2 + 8, H.bes + 5]);
    const s = H.bes + 23, a = deg(s, -12); joints.bell.push(hole(F, s, a, 4.6, rim)); soft.bell.push(pad(F, s, a, 4.5)); BELL.push(cup(F, s, a, 4.8), arm(F, [[s, a - 5, 4.9], [s, a + 5, 5], [s, a / 2, 5.2], [s, mid, 4]], 2.2), hinge(F, s - 4, s + 4, mid, 4), arm(F, [[J2 - 4, -23, 7.4], [J2 + 4, -23, 7], [J2 + 12, -22, 5.6], [J2 + 13, -10, 5], [J2 + 13, mid, 4]], 2.4)); frame.bell.push(rod(F, J2 + 4, s + 8, mid, 4));
  }

  // Octave keys: the thumb plate at the back, and the side key for the left index finger with its rocking lever.
  const o1 = deg(H.oct1, 10.4, 2); joints.top.push(hole(F, H.oct1, o1, 3.2, rim), hole(F, H.oct2, 0, 3.2, rim)); const T = H.L1 + 6, A = left(H.oct1) + 9;
  add(OCTAVE, { name: 'oct1', hinge: [H.oct1, A, 3.8], cup: [H.oct1, o1], lift: 2, pad: pad(F, H.oct1, o1, 3), finger: { 'LT:oct1': [T, 176, 5] }, nodes: [cup(F, H.oct1, o1, 3.3), arm(F, [[H.oct1, o1 - 4, 4.8], [H.oct1, A, 3.8]], 2), hinge(F, H.oct1 - 8, H.L1 - 10, A, 3.8), arm(F, [[H.L1 - 13, A, 3.8], [H.L1 - 11, 110, 5], [H.L1 - 7, 140, 5], [H.L1, 168, 5], [T, 178, 5], [T + 9, 180, 4.6], [T + 17, 180, 4]], spoon(2.6, 10, .4), 1.6, METAL, 4, { round: true })] });
  const v = H.oct2 - 17, B = F.side(v, -p.rods.octave, 3.6), away = p.away; add(OCTAVE, { name: 'oct2', hinge: [v, 0, 4], across: true, cup: [H.oct2, 0], lift: 2, pad: pad(F, H.oct2, 0, 3), nodes: [cup(F, H.oct2, 0, 3.3), arm(F, [[H.oct2 + 1.5, 0, 4.9], [H.oct2 - 8, 0, 5], [v, 0, 5.4], [v - 19, 0, 4.8]], 2.1)] });
  if (H.oct3) { joints.top.push(hole(F, H.oct3, 0, 3.2, rim)); soft.top.push(pad(F, H.oct3, 0, 3)); OCTAVE.push(cup(F, H.oct3, 0, 3.3), arm(F, [[H.oct3 - 1.5, 0, 4.9], [H.oct3 + 7, 4, 5], [v - 8, 11, 5], [v, 11, 5.4], [H.oct2 - 4, 13, 5], [H.oct2 + 8, 10, 4.6]], 2), arm(F, [[H.oct2 + 8, A, 3.8], [H.oct2 + 8, 44, 5.4], [H.oct2 + 8, 8, 6.2]], 2), ...(H.oct1 - H.oct2 > 20 ? [hinge(F, H.oct2 + 6, H.oct1 - 9, A, 3.8)] : [])); }
  { const q = [[H.oct2 + 7, 8, -p.rods.octave], [H.oct2 + 6, 9, -p.rods.octave - 6], [H.oct2 + 9, 8.6, -p.rods.octave - 9.5], [H.oct2 + 27, 7.6, -p.rods.octave - 9.4], [H.oct2 + 40, 7, -p.rods.octave - 8.6], [H.oct2 + 50, 6.6, -p.rods.octave - 7.6]].map(([s, ...r]) => [s + away, ...r]), s = polar(q[3]); OCTAVE.push(w.key({ F, name: 'L1s:oct2', hinge: [v, B, 3.6], tip: s, lift: -2.6, finger: { 'L1s:oct2': s }, nodes: [free(q, t => 2 + 5.4 * Math.sin(Math.PI * clamp((t - .3) / .7)) ** .8), hinge(F, v - 21, H.oct2 + 9 + away, B, 3.6), arm(F, [[v - 19, B, 3.6], [v - 19, B / 2, 5.4], [v - 19, 2, 6.4]], 2)] }).node); }
  // Trill keys: two small cups near the top, with a long rod to their touch pieces, and the side keys of the right hand.
  TRILL.push(hinge(F, H.tr1 - 7, H.c5 + 2, right(H.tr2), 5.2), hinge(F, H.c5 + 2.6, H.b4 - 1, right(H.tr2), 5.2)); const c0 = H.tr1 - 19, C = F.side(H.tr1, -5.6, 4); [H.tr1, H.tr2].forEach((s, i) => { const a = deg(s, 4.6); joints.top.push(hole(F, s, a, 3.3, rim)); soft.top.push(pad(F, s, a, 3.2)); TRILL.push(cup(F, s, a, 3.5), arm(F, [[s, a + 4, 4.8], [s - 3, a - 10, 5.6], [s - 5, C, 5], [s - 5, C - 20, 5.6], [s - 5, right(s), 5.2]], 2.1)); const q = i ? H.b4 - 4 : H.c5 - 1; TRILL.push(arm(F, [[q, right(q) - 4, 6], [q, right(q) + 8, 6.4], [q, right(q) + 24, 5.4], [q, right(q) + 34, 4.6]], leaf(1.6, 4.4), 1.8)); });
  { const s = G - 6, q = p.rods.left; TRILL.push(free([[s, 5.4, q], [s + 6, 6, q + 5], [s + 14, 4.6, q + 9], [s + 26, 3.6, q + 9.6], [s + p.trill, 3, q + 8]], leaf(2.6, 7.8, .66), 1.7), free([[s + 4, 5, q], [s + 10, 1.4, q + 9], [s + 15, .4, q + 14]], 2.4, 1.6)); const b = ball(2.5, METAL, 12); b.geometry.translate(s + 15.6, .3, q + 15); TRILL.push(b); }

  // Rods in their posts.
  const rods = (s0, s1, a, h, o) => { const j = frame[home((s0 + s1) / 2)]; j.push(rod(F, s0, s1, a, h, o)); };
  rods(Math.min(H.oct1 - 10, H.oct2 + 4), H.L1 - 13, A, 3.8); rods(v - 24, H.oct2 + 12 + away, B, 3.6); rods(c0, H.tr2 + 2, C, 5); frame.top.push(group(bar(F.at(v, -36, 4), F.at(v, 36, 4), 1.1, STEEL, 8), post(F, [v, -36, 4]), post(F, [v, 36, 4])));
  rods(H.L1 - 9, J1 - 6, left(H.L2), 3.6, { at: [(H.c5 + H.L2) / 2, (H.b4 + H.L3) / 2] }); rods(H.tr1 - 8, J1 - 5, right(H.L2), 5.2, { at: [(H.L2 + H.b4) / 2] }); rods(G - 6, G + 6, 4, 4);
  rods(J1 + 7, H.R3 + 9, low(H.R2), 3.6, { at: [(H.R1 + H.f4) / 2 + 3, H.R2 - 6] }); rods(H.f - 8, H.f + 8, deg(H.f, 9), 4); rods(E + 7, J2 - 9, right(H.eb), 5.2, { at: [H.R2, H.eb + 12, H.c + 28] }); rods(H.f4 - 2, H.f, -50, 4);
  rods(N - 14, J2 - 8, mid, 4, { at: [H.c + 10] }); rods(N - 6, H.c + 34, off, 4); { const s = H.R2 + 4, h = 6.8; frame.low.push(rod(F, s, H.R3 + 11, F.side(s, p.rods.low + 5.6, h), h, { ball: 1.6 })); }

  // The thumb rest at the back.
  const under = H.R2 + 15, back = F.radius(under), rest = group(arm(F, [[under - 13, 180, .9], [under, 180, .9], [under + 9, 180, .9]], 9.6, 1.8), strip(flow([[under, -back - 1, 0], [under + .6, -back - 6, 0], [under + 3, -back - 10.4, 0], [under + 8, -back - 12, 0]], 5), Array.from({ length: 16 }, (_, i) => (i < 9 ? [1, 0, 0] : [.5, .9, 0])), t => 12 + 3 * t, 2), F.put(k.cyl(2.4, 2.1, 2, STEEL, 12), under - 8, 180, 1.6));

  // What the player blows: a reed on a staple with cork, or on a bent crook.
  const thin = p.reed, cane = R.reed(thin), bound = R.thread(thin.throat - .5, thin.foot, thin.waist / 2 + .2, thin.waist / 2 + .5, 14, M.felt), mouth = (() => {
    if (!p.crook) return { reed: group(cane.all, bound), name: 'Staple', note: 'A small brass tube in cork. It carries the reed and plugs into the top of the oboe.', path: [['Reed', [[thin.tip, 0, 0], [thin.foot, 0, 0]]], ['Staple', [[thin.foot, 0, 0], [0, 0, 0]]]],
      foot: group(lathe([[thin.throat + 4, 1.5], [thin.foot, 2.3], [-5, 2.6], [21, 3.1], [21.6, 3.1]], [[thin.throat + 4, 1.1], [21.6, 2.4]], M.brass, 24), lathe([[-5.5, 3], [-5, 3.5], [19.5, 3.7], [20, 3.3]], [], M.cork, 28)) };
    const { straight: a, bend: b, round: q, last: c, foot } = p.crook, line = [[foot, 0, 0], [foot / 2, 0, 0], [0, 0, 0], [-a, 0, 0], ...arc([-a, -q, 0], q, Math.PI / 2, Math.PI / 2 + b, 10).slice(1)], e = line.at(-1), d = [-Math.cos(b), -Math.sin(b)], end = [e[0] + d[0] * c, e[1] + d[1] * c, 0], over = 8, on = n => [end[0] + d[0] * n, end[1] + d[1] * n, 0]; line.push(end);
    // The reed is drawn along x with the end of its staple at 0, and then set over the end of the crook.
    const wire = thin.throat - 5, seat = group(cane.all, bound, lathe([[thin.foot - 1, 1.9], [0, 2.7]], [[thin.foot - 1, 1.5], [0, 2.3]], M.brass, 20), lathe([[wire - .5, 2.7], [wire - .3, 3.15], [wire + .3, 3.15], [wire + .5, 2.7]], [], M.brass, 20)), hung = k.at(k.turn(seat, 0, 0, b), ...on(-over)), tip = on(-thin.tip - over);
    return { reed: hung, name: 'Crook', note: 'A bent silver tube. It carries the reed. A longer one makes the whole instrument sound lower.', path: [['Reed', [tip, on(-over)]], ['Crook', [on(-over), ...line.slice(2, -1).reverse()]]], foot: group(pipe(line, t => mix(3.6, 2, t), METAL, { sides: 18, wall: .5 }), lathe([[1, 3.6], [1.5, 4.7], [foot - 1.5, 4.9], [foot - 1, 3.7]], [], M.cork, 24), lathe([[-9, 3.4], [-8.6, 4.3], [-3, 4.4], [-2.6, 5.4], [-.2, 5.4], [0, 3.7]], [], METAL, 24)) };
  })(), before = long(mouth.path.flatMap(([, q]) => q)), u = p.spread, key = 76 * u, high = 120 * u, x = { top: -34 * u, low: 0, bell: 44 * u };

  const part = (name, note, nodes, explode, more) => ({ name, note, node: node(nodes), explode: way(explode), ...more }), three = (name, note, bucket, y) => ['low', 'top', 'bell'].filter(j => bucket[j].length).map((j, i) => part(name, note, bucket[j], [x[j], y * u, 0], i ? { call: false } : {}));
  const parts = [
    part('Reed', 'Two blades of cane, tied together. They beat against each other and chop the breath into pulses.', [mouth.reed], p.out.reed), part(mouth.name, mouth.note, [mouth.foot], p.out.foot),
    part('Top joint', 'Holds the holes of the left hand and the octave holes.', joints.top, [x.top, 0, 0]), part('Lower joint', 'Holds the holes of the right hand.', joints.low, [x.low, 0, 0]), part('Bell', p.bellNote, joints.bell, [x.bell, 0, 0]),
    part('Octave keys', 'Open a tiny hole near the reed, and the note jumps up an octave.', OCTAVE, [x.top - 16 * u, key, 0]), part('Trill keys', 'Extra touch pieces for quick changes between two notes.', TRILL, [x.top, high, -18 * u]),
    part('Left hand keys', 'Plates for three fingers. The first one has a lobe that opens half of its hole.', LH, [x.top, key, 0]), part('Left little finger keys', p.littleNote, L4, [x.low + 6 * u, high, -30 * u]),
    part('Right hand keys', 'Plates for two fingers and a ring for the third.', RH, [x.low, key, 0]), part('Right little finger keys', 'Three spoons for C, C sharp and E flat, with the cups that they move.', R4, [x.low + 10 * u, key, 26 * u]),
    ...(BELL.length ? [part('Bell key', 'Closes the lowest hole for B flat, the last note of the oboe.', BELL, [x.bell, key, 0])] : []),
    ...three('Pads', 'Cork and skin under the cups. They must close each hole without a leak.', soft, 34), ...three('Rods and posts', 'Steel rods in small posts. The keys turn on them.', frame, 56),
    part('Lower joint', 'The right thumb carries the instrument on this hook.', [rest], [0, -30 * u, 0], { call: false }),
  ];
  const numbers = new Map(); for (const q of parts) { if (!numbers.has(q.name)) numbers.set(q.name, numbers.size + 1); q.n = numbers.get(q.name); }
  const act = R.player(w, note => at(note));
  // For each note: the state of the keys, the first hole that is open, and the number of the partial.
  const ORDER = ['L1', 'c5', 'L2', 'b4', 'L3', 'g4', 'R1', 'f4', 'R2', 'f', 'R3', 'eb', 'c', 'cis', 'b', 'bes'].filter(n => H[n]), notes = new Map();
  for (const [written, text] of OBOE) {
    const on = pressed(text), state = w.list.map(q => +(open[q.name] ? open[q.name](on) : on(q.name))), vent = on.half || (written > 84 && !on('L1')), first = ORDER.find(n => !(vent && n === 'L1') && open[n](on)), k_ = written < 73 ? 1 : written < 85 ? 2 : 3;
    notes.set(written + p.shift, { state, k: k_, end: first ? H[first] : p.long, fingers: on.list.map(f => (f === 'L1' && on.half ? 'L1/' : f)), how: on('L1s:oct2') ? 'side' : on('LT:oct1') ? 'thumb' : on.half ? 'half' : on('L1') ? '' : 'open', on, written });
  }
  const at = note => notes.get(note), size = p.wave;
  const play = {
    low: 58 + p.shift + (H.bes ? 0 : 1), high: 91 + p.shift, middle: 72 + p.shift,
    act(note, t = 0) { act(note, t); const beat = note == null || t <= 0 ? 0 : .5 - .5 * Math.cos(t * 28); cane.upper.position.y = -beat * thin.gap * .8; cane.lower.position.y = beat * thin.gap * .8; },
    wave(note) { const { k: n, end } = at(note); return [...mouth.path.map(([on, q]) => ({ on, pts: q.map(point) })), ...[['Top joint', 0, J1], ['Lower joint', J1, J2], ['Bell', J2, p.long]].filter(([, a]) => a < end).map(([on, a, b]) => ({ on, pts: [point([a, 0, 0]), point([Math.min(b, end), 0, 0])] }))].map(q => ({ kind: 'closed', k: n, dir: way([0, 1000, 0]), size, ...q })); },
    say(note) {
      const { k: n, end, how, written } = at(note), cm = Math.round((end + before) / 10), all = Math.round((p.long + before) / 10), name = p.shift ? `Written ${pretty(written)}, with the fingers of the oboe. ` : '', where = end >= p.long ? `All holes are closed. The air swings in the whole tube, ${all} cm` : `The first open hole is ${cm} cm from the tip of the reed, in a tube of ${all} cm. The air swings down to it`;
      if (n === 1) return `${name}${where}, ${Math.round(hz(note))} times in a second.`;
      if (n === 2) return `${name}The fingers of ${pretty(note - 12)}, and ${{ half: 'the half open hole under the left index finger', thumb: 'the thumb opens the first octave hole', side: 'the index finger opens the second octave hole' }[how]}: the air swings in two parts, an octave higher.`;
      return `${name}A cross fingering: ${how === 'open' ? 'the open top hole' : 'the half open top hole'} makes the air swing in three parts${written > 86 ? ' or more' : ''}. The first open hole below it is ${cm} cm from the tip of the reed.`;
    },
  };
  return { parts, play, dims: p.dims };
}
