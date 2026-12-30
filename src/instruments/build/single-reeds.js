// Clarinets and saxophones: turned joints, key work that turns on its rods, the mouthpiece with its reed and ligature, and the fingering that decides where the tube ends.
// Measures are in millimeters. A straight tube lies along x, with the mouthpiece at the smaller x. A place on it is [u, a, h]: along the tube, the angle around it in degrees
// (0 is the front with the finger holes, positive toward the left hand of the player), and the height above the wood or metal.
import * as T from 'three';
import { M, shade } from '../../core/materials.js';
import { pipe, skin, smooth } from './shapes.js';

const mm = v => v / 1000, RAD = Math.PI / 180, ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** A hoop of sheet metal around a tube that need not be round. loop: u => points [z, y] around it. */
const band = ([a, b], loop, thick, hint) => {
  const out = (u, q) => loop(u).map(([z, y]) => { const l = Math.hypot(z, y); return [u, y * (1 + q / l), z * (1 + q / l)].map(mm); }), [A, B, C, D] = [out(a, thick), out(b, thick), out(b, 0), out(a, 0)], g = new T.Group();
  g.add(...[[A, B], [B, C], [C, D], [D, A]].map(rows => skin(rows, hint, { around: true }))); return g;
};

/** A value that changes smoothly along a length: points [[place, value], ...]. */
export function along(pts) {
  const slope = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  return s => { let i = 0; while (i < pts.length - 2 && s > pts[i + 1][0]) i++; const [a, p] = pts[i], [b, q] = pts[i + 1], d = b - a, t = Math.max(0, Math.min(1, (s - a) / d)), u = 1 - t; return p * (1 + 2 * t) * u * u + slope(i) * d * t * u * u + q * t * t * (3 - 2 * t) - slope(i + 1) * d * t * t * u; };
}
/** A bent tube of sheet metal. pts: [x, y, z] of its middle line, radii: [[distance from its start, outer radius], ...]. wall: 0 makes one skin only, for a tube whose ends lie in collars. Returns the node, the points of the middle line in meters, its length, and r(s). */
export function horn(k, pts, radii, hint, { steps = 40, sides = 32, wall = .8 } = {}) {
  const line = smooth(pts.map(p => p.map(mm)), steps), r = along(radii); let long = 0; for (let i = 1; i <= steps; i++) long += line[i].distanceTo(line[i - 1]) * 1000;
  return { node: pipe(line, t => mm(r(t * long)), hint, { sides, wall: mm(wall), ends: false }), line: line.map(p => p.toArray()), long, r };
}

/** Tools for one tube. R: its outer radius, or u => radius. metal: the material of the keys. fine: how many sides a lever has. */
export function works(k, R, metal = M.silver, fine = 10) {
  const { group, weld, revolve, bar, ball } = k, r = typeof R === 'function' ? R : () => R;
  const P = (u, a, h = 0) => { const q = mm(r(u) + h), b = a * RAD; return [mm(u), q * Math.cos(b), -q * Math.sin(b)]; }, V = (...p) => new T.Vector3(...P(...p));
  /** Moves a piece that stands on y = 0 to a place on the tube, so that its y points away from the tube. */
  const set = (m, u, a, h = 0) => { m.geometry.rotateX(-a * RAD).translate(...P(u, a, h)); return m; };
  /** A piece of the lathe: points [u, radius] of its closed outline. */
  const turned = (pts, hint, seg = 40) => { const m = revolve(pts.map(([u, q]) => [mm(q), mm(u)]), {}, hint, seg); m.geometry.rotateZ(-Math.PI / 2); return m; };
  const hoop = (u0, u1, r0, r1, hint = metal, seg = 40) => turned([[u0, r0], [u1, r0], [u1, r1], [u0, r1]], hint, seg);

  /** A bar that follows the tube: an arm, a lever or the spoon under a finger. pts: [u, a, h, width, thickness = 2, roll = 0]; roll turns its face about its own length, in degrees. round: which ends are round, first and last. */
  function lever(pts, { round = [true, true], sides = fine, steps = fine / 2, hint = metal } = {}) {
    const around = r(pts[0][0]) * RAD, c = new T.CatmullRomCurve3(pts.map(([u, a, h]) => new T.Vector3(u, a * around, h)), false, 'centripetal'), last = pts.length - 1, L = c.getLength(), at = s => {
      const t = c.getUtoTmapping(0, Math.max(0, Math.min(L, s))) * last, i = Math.min(last - 1, Math.floor(t)), f = ease(t - i), q = c.getPoint(t / last), mix = (j, d) => (pts[i][j] ?? d) + ((pts[i + 1][j] ?? d) - (pts[i][j] ?? d)) * f; return { p: V(q.x, q.y / around, q.z), a: (q.y / around + mix(5, 0)) * RAD, w: mix(3, 3), d: mix(4, 2) };
    };
    const w0 = Math.min(pts[0][3] / 2, L * .45), w1 = Math.min(pts[last][3] / 2, L * .45), n = Math.max(6, last * steps), a0 = round[0] ? w0 : 0, a1 = round[1] ? w1 : 0, stops = [...(round[0] ? [.03, .25, .6] : [0]).map(f => f * (a0 || 1)), ...Array.from({ length: n + 1 }, (_, i) => a0 + (L - a0 - a1) * i / n).slice(round[0] ? 0 : 1, round[1] ? undefined : -1), ...(round[1] ? [.6, .25, .03] : [0]).map(f => L - f * (a1 || 1))];
    let side; const rows = stops.map(s => { // side: across the bar. Where the bar points away from the tube it keeps the direction that it had
      const o = at(s), t = at(s + .4).p.sub(at(s - .4).p).normalize(), out = new T.Vector3(0, Math.cos(o.a), -Math.sin(o.a)), b = new T.Vector3().crossVectors(t, out); if (side) { if (b.dot(side) < 0) b.negate(); b.addScaledVector(side, .35); b.addScaledVector(t, -b.dot(t)); } side = b.normalize(); const up = new T.Vector3().crossVectors(b, t); let w = o.w / 2, d = o.d / 2;
      for (const [on, e, q] of [[round[0], s, w0], [round[1], L - s, w1]]) if (on && e < q) { const f = Math.sqrt(1 - (1 - e / q) ** 2); w *= f; d *= .35 + .65 * f; }
      return Array.from({ length: sides }, (_, j) => { const g = j / sides * 2 * Math.PI, x = Math.cos(g), y = Math.sin(g), p = o.p.clone().addScaledVector(b, mm(w) * Math.sign(x) * Math.abs(x) ** .8).addScaledVector(up, mm(d) * Math.sign(y) * Math.abs(y) ** .8); return [p.x, p.y, p.z]; });
    });
    return skin(rows, hint, { around: true, ends: true });
  }
  /** The tube of a key on its steel, and the post that carries it. */
  const rod = (u0, u1, a, h = 5, q = 1.6, hint = metal) => bar(P(u0, a, h), P(u1, a, h), mm(q), hint, 10);
  const post = (u, a, h = 5, q = 2.1) => group(bar(P(u, a, -1), P(u, a, h), mm(q * .62), metal, 8), bar(P(u, a, -1), P(u, a, .7), mm(q * 1.15), metal, 8), (() => { const b = ball(mm(q), metal, fine); b.geometry.translate(...P(u, a, h)); return b; })());
  /** A short axle across the tube between two posts. */
  const axle = (u, a, wide, h = 5, q = 1.5) => { const c = V(u, a, h), s = new T.Vector3(0, Math.sin(a * RAD), Math.cos(a * RAD)).multiplyScalar(mm(wide / 2)); return bar(c.clone().sub(s).toArray(), c.clone().add(s).toArray(), mm(q), metal, 10); };
  /** A pad cup, its pad, and the ring around an open finger hole. h: the seat on which the pad closes. */
  const cup = (u, a, q, h = .3, hint = metal) => set(revolve([[0, 4.1], [q * .35, 4], [q * .8, 3.5], [q * .97, 2.9], [q, 2.4], [q, .9], [q * .9, .9], [0, 1.2]].map(p => p.map(mm)), { crease: .6 }, hint, 2 * fine + 2), u, a, h);
  const pad = (u, a, q, h = .3, hint = M.skin) => set(revolve([[0, 0], [q * .8, 0], [q * .9, .35], [q * .9, 2], [0, 2]].map(p => p.map(mm)), { crease: .4 }, hint, 2 * fine), u, a, h);
  const eye = (u, a, ro, ri, h) => set(revolve([[ri, .1], [ri + .5, -.5], [ro - .4, -.5], [ro, .1], [ro - .3, 1], [ri + .5, 1.2]].map(p => p.map(mm)), { crease: .2 }, metal, 26), u, a, h);
  /** A tone hole: its raised seat in the material of the tube, and the dark opening. */
  const seat = (u, a, q, up, hint) => { const h = mm(q * .5 + 2), m = k.cyl(mm(q), mm(q), h + mm(up), hint, 2 * fine + 4); m.geometry.translate(0, -h, 0); return set(m, u, a, 0); };
  const hole = (u, a, q, up) => set(k.cyl(mm(q), mm(q), mm(.3), M.hollow, 2 * fine), u, a, up);
  const dot = (u, a, q, h) => { const b = ball(mm(q), M.sound, 12); b.geometry.scale(1, .45, 1); return set(b, u, a, h); };
  return { P, V, r, set, turned, hoop, lever, rod, post, axle, cup, pad, eye, seat, hole, dot, weld };
}

/**
 * The keys of an instrument, sorted by the parts that carry them. A key turns about its axis when a finger presses it.
 * put(part, { w, axis: [from, to] in points, up: [u, a] where it lifts by `lift` mm, open: stands open at rest, metal: [meshes], pads: [meshes], padsIn, tip: mesh, id: the finger that touches it, when: pressed keys => whether it moves })
 */
export function keywork(k) {
  const { group, weld } = k, list = [], homes = new Map(), home = n => homes.get(n) || homes.set(n, group()).get(n), q = new T.Quaternion();
  const turner = (p, meshes, name) => { const g = new T.Group(), inner = new T.Group(); g.position.copy(p); inner.position.copy(p).negate(); inner.add(...meshes); g.add(inner); home(name).add(g); return g; };
  return {
    list, home,
    put(part, { w, axis, up, lift = 2.6, open = false, metal, pads = [], padsIn, tip, id, when = keys => keys.has(id) }) {
      const a = new T.Vector3(...axis[0]), dir = new T.Vector3(...axis[1]).sub(a).normalize(), c = w.V(...up), out = new T.Vector3(0, Math.cos(up[1] * RAD), -Math.sin(up[1] * RAD)), arm = new T.Vector3().crossVectors(dir, c.sub(a)).dot(out), angle = mm(lift) / arm;
      const key = { dir, open: open ? angle : 0, shut: open ? 0 : angle, now: 0, from: 0, to: 0, when, id, tip, turn: [turner(a, [weld(group(metal), metal[0].userData), ...(tip ? [tip] : [])], part)] }; if (pads.length) key.turn.push(turner(a, pads, padsIn)); if (tip) tip.visible = false; key.now = key.from = key.to = key.open; list.push(key); return key;
    },
    /** keys: a Set of what the fingers press, or null at rest. t: seconds since then. fresh: it is another press than in the last frame. */
    move(keys, t, fresh) {
      const f = ease(t / .07);
      for (const key of list) {
        if (fresh) { key.from = key.now; key.to = keys && key.when(keys) ? key.shut : key.open; if (key.tip) key.tip.visible = !!keys?.has(key.id); }
        key.now = key.from + (key.to - key.from) * f; q.setFromAxisAngle(key.dir, key.now); for (const g of key.turn) g.quaternion.copy(q);
      }
    },
  };
}

/** Reads a table of fingerings: "50:T123456 lE:1", the note, the closed finger holes and the keys, the partial. Returns note => { holes, keys: Set, partial }. */
export function fingering(text) {
  const all = new Map(text.trim().split(/\s*[\n;]\s*/).map(line => { const [note, press, k] = line.split(':'), [holes, ...keys] = press.split(' '); return [+note, { holes: holes === '-' ? '' : holes, keys: new Set([...(holes === '-' ? [] : holes), ...keys]), partial: +k || null }]; })); return note => all.get(note);
}

/**
 * A mouthpiece with its reed and its ligature. Its tip is at u = 0, x runs toward the tube, y is up on the side of the beak, and the reed lies below.
 * L: visible length, end: the piece that goes into the socket, or the hole for the cork of a neck, r0 and r1: the radius at the tip and at the lower end, beak: length of the slope, table: distance of the reed from the axis at the lower end.
 */
export function mouthpiece(k, p) {
  const { group, weld, bar } = k, { L, r0, r1, beak, table, drop = 2.2, reed: d, body = M.black, metal = M.silver } = p, lerp = (a, b, t) => a + (b - a) * t, clamp = t => Math.max(0, Math.min(1, t));
  const rad = u => lerp(r0, r1, clamp(u / (beak * 1.6)) ** .8), low = u => -lerp(table - drop, table, clamp(u / d.L)), high = u => { const t = clamp(u / beak), y = low(0) + 1.1 + (rad(beak) - 1.1 - low(0)) * (t * .93 + .07 * t * t) ** .92; return t === 1 ? rad(u) : Math.min(y, rad(u)); }, half = (u, y) => Math.sqrt(Math.max(0, rad(u) ** 2 - y * y));
  const us = Array.from({ length: 21 }, (_, i) => beak * (1 - Math.cos(Math.PI * i / 20)) / 2).concat(Array.from({ length: 8 }, (_, i) => beak + (L - beak) * (i + 1) / 8));
  // The tip is rounded like the tip of the reed.
  const bow = (u, z) => (u < 9 ? 1.6 * (1 - Math.sqrt(1 - Math.min(.98, (2 * z / d.w) ** 2))) * (1 - u / 9) ** 1.5 : 0), pt = (u, y, z) => [mm(u + bow(u, z)), mm(y), mm(z)];
  const arcOf = (u, s, q = rad(u)) => { const a = Math.asin(Math.max(-1, low(u) / q)), b = Math.asin(Math.min(1, high(u) / q)); return Array.from({ length: 11 }, (_, i) => { const t = lerp(a, b, i / 10); return pt(u, q * Math.sin(t), s * q * Math.cos(t)); }); };
  const flat = (y, u) => Array.from({ length: 9 }, (_, i) => pt(u, y(u), half(u, y(u)) * (i / 4 - 1))), wall = [1, -1].map(s => skin(us.map(u => arcOf(u, s)), body, { flip: s < 0 }));
  const ends = [0, us.length - 1].map(i => { const u = us[i], loop = [...arcOf(u, 1), ...arcOf(u, -1).reverse()], c = [u, (low(u) + high(u)) / 2, 0].map(mm); return skin([loop.map(() => c), loop], body, { around: true, flip: !i }); });
  const slope = skin(us.filter(u => u <= beak).map(u => flat(high, u)), body, { flip: true }), bed = skin(us.map(u => flat(low, u)), body);
  const slot = skin([.05, .3, .6, .92, 1].map(t => { const u = lerp(d.L * .02, d.L * .55, t), w = lerp(d.w * .43, d.w * .33, t) * (t === 1 ? .55 : 1); return Array.from({ length: 5 }, (_, i) => [u, low(u) - .35, w * (i / 2 - 1)].map(mm)); }), M.hollow);
  const piece = group(weld(group(wall, ends, bed), body), slope, slot, p.end || null);

  // The reed: flat below the player's lip side, cut thin toward the tip. The bark of the cane begins at a U.
  const w = u => lerp(d.w, d.w * .88, u / d.L) / 2, cut = z => d.cut + 6 * (1 - (z / w(d.cut)) ** 2) * d.w / 13, thick = (u, z) => { const e = z / w(u), full = d.t * (1 - .42 * e * e), c = d.cut + 6 * d.w / 13; return u >= cut(z) ? full : Math.min(full, .18 + (d.t * .92) * (u / c) ** 1.35 * (1 - .3 * e * e)); };
  const zs = Array.from({ length: 13 }, (_, i) => Math.sin((i / 12 - .5) * Math.PI)), tip = z => 1.6 * (1 - Math.sqrt(1 - Math.min(.98, z * z))), face = (from, to, n, y) => Array.from({ length: n + 1 }, (_, i) => zs.map(s => { const a = from(s), u = a + (to(s) - a) * i / n, z = s * w(u); return [u, low(u) - .3 - y(u, z), z].map(mm); }));
  const edge = s => cut(s * w(d.cut)), heel = () => d.L, outer = [face(tip, edge, 12, thick), face(edge, heel, 4, thick)], inner = face(tip, heel, 14, () => 0), rim = [...inner.map(q => q[0]), ...inner.at(-1).slice(1, -1), ...[...inner].reverse().map(q => q.at(-1)), ...[...inner[0]].reverse().slice(1, -1)], lower = rim.map(([x, , z]) => [x, mm(low(x * 1000) - .3 - thick(x * 1000, z * 1000)), z]);
  const reed = group(skin(outer[0], M.cane), skin(outer[1], shade(M.cane, -.24)), weld(group(skin(inner, M.cane, { flip: true }), skin([rim, lower], M.cane, { around: true })), shade(M.cane, -.06)));

  // The ligature: two bands that press the reed on its bed, with two screws.
  const loop = u => { const q = rad(u) + .25, y0 = low(u) - .35 - d.t, wide = w(u) + .4, n = 34; return Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI + Math.PI / 2, x = Math.cos(a) * q, y = Math.sin(a) * q; return y < y0 + 1.2 ? [Math.sign(x || 1) * Math.min(Math.abs(x) * 1.15, wide), y0] : [x, y]; }); };
  const { from, to, wide: bw = 6 } = p.ligature, bands = [[from, from + bw], [to - bw, to]].map(([a, b]) => band([a, b], loop, .5, metal)), strut = i => skin([from + bw - .2, to - bw + .2].map(u => { const at = (j, q) => { const [z, y] = loop(u)[(j + 34) % 34], l = Math.hypot(z, y); return [u, y * (1 + q / l), z * (1 + q / l)].map(mm); }; return [at(i, .4), at(i + 1, .4), at(i + 2, .4), at(i + 2, 0), at(i + 1, 0), at(i, 0)]; }), metal, { around: true });
  const by = low((from + to) / 2) - d.t - 3.1, screw = u => group(bar([u, by, -6].map(mm), [u, by, 6].map(mm), mm(2.3), metal, 12), bar([u, by, 5].map(mm), [u, by, 15].map(mm), mm(1.1), metal, 8), (() => { const b = k.ball(mm(4.6), metal, 14); b.geometry.scale(1.15, .4, .8).translate(mm(u), mm(by), mm(17.5)); return b; })());
  const ligature = group(bands, weld(group([3, 8, 24, 29].map(strut)), metal), weld(group(screw(from + bw / 2), screw(to - bw / 2)), metal));
  return { piece, reed, ligature, low, rad, pivot: mm(d.L * .55) };
}

/**
 * The Boehm clarinet: which tone holes stand open. After the fingerings of the Woodwind Fingering Guide (wfg.woodwind.org), written E3 to G6, first choices. The 7th partial of the last one: UNSW, clarinet acoustics, page of G6.
 * T, 1 to 6: the holes or rings under the left thumb and the six fingers. A small l before a name: the lever of the left little finger.
 */
export const boehm = fingering(`
50:T123456 lE:1; 51:T123456 F:1; 52:T123456 lF#:1; 53:T123456:1; 54:T123456 G#:1; 55:T12345:1; 56:T1234:1; 57:T1235:1; 58:T123:1; 59:T123 C#:1; 60:T12:1; 61:T12 s4:1; 62:T1:1; 63:T:1; 64:1:1; 65:-:1; 66:- g:1; 67:- a:1; 68:- reg a:1
69:T123456 reg lE:3; 70:T123456 reg F:3; 71:T123456 reg lF#:3; 72:T123456 reg:3; 73:T123456 reg G#:3; 74:T12345 reg:3; 75:T1234 reg:3; 76:T1235 reg:3; 77:T123 reg:3; 78:T123 reg C#:3; 79:T12 reg:3; 80:T12 reg s4:3; 81:T1 reg:3; 82:T reg:3
83:T2345 reg:5; 84:T234 reg G#:5; 85:T234 reg B G#:5; 86:T23 reg G#:5; 87:T23 reg C# G#:5; 88:T2 reg G#:5; 89:T245 reg G#:7`);
export const any = (...ids) => keys => ids.some(i => keys.has(i));
/** When the pads and rings of the Boehm system move. The first group stands open and closes, the second one stands closed and opens. */
export const MOVES = {
  thumb: any('T', '1'), two: any('2', '4', '5', '6'), low: any('4', '5', '6'), F: any('F', 'lF', 'E', 'lE', 'F#', 'lF#'), E: any('E', 'lE'),
  reg: any('reg'), a: any('a'), g: any('g'), s4: any('s4'), C: any('C#'), B: any('B'), G: any('G#', 'lG#'), S: any('F#', 'lF#'),
};
/** Whether a hole is open. o: { finger } for a hole under a finger, { shuts } or { opens } for a pad with its rule. */
export const isOpen = (o, keys) => (o.finger ? !keys.has(o.finger) : o.shuts ? !o.shuts(keys) : o.opens(keys));
/** The hole where the sounding part of the tube ends. The vents that only help an upper partial do not count: the register hole, and high up the first finger hole and then the third one. */
export const firstOpen = (holes, { keys, partial }) => holes.find(o => isOpen(o, keys) && !(o.vent && partial !== 1) && !(partial >= 5 && o.finger === '1') && !(partial === 7 && o.finger === '3'));
