// Cymbals, their stands and the small hardware that holds them: for the drum kit, the cymbals and the tam-tam.
// All measures here are millimeters. real() turns a finished part into meters.
import { M, shade } from '../../core/materials.js';
import { at, bar, box, cyl, extrude, group, mesh, revolve, T, weld } from '../../core/kit.js';
import { skin } from './shapes.js';

export const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t;
export const CHROME = M.nickel, CAST = shade(M.nickel, -.16), DARK = shade(M.iron, -.1);
/** A part in meters from pieces in millimeters. yaw: how far the whole instrument is turned. */
export const real = (yaw, ...pieces) => { const g = group(...pieces); g.scale.setScalar(.001); g.rotation.y = yaw; return g; };
const V = p => new T.Vector3(...p), UP = new T.Vector3(0, 1, 0);
/** Puts an object that was built along +y at a point, so that it stands along dir. */
export const stand = (o, p, dir) => { o.position.set(...p); o.quaternion.setFromUnitVectors(UP, V(dir).normalize()); return o; };
export const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
export const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** A flat strip of steel between two points. w: its width in the upright direction, thick: across. */
export function strip(a, b, w, thick) {
  const A = V(a), d = V(b).sub(A), z = d.clone().normalize(), x = UP.clone().cross(z).normalize(), y = z.clone().cross(x);
  return mesh(new T.BoxGeometry(thick, w, d.length()).translate(0, 0, d.length() / 2).applyMatrix4(new T.Matrix4().makeBasis(x, y, z)).translate(...a), {});
}
/** A wing nut on y = 0. s: 1 for a cymbal of a drum kit, with wings 36 mm wide. */
export function wingnut(s = 1, hint = CHROME) {
  const wing = [[7, 3], [12, 5], [17, 10], [18.5, 17], [15.5, 21], [11.5, 18.5], [8.5, 13.5], [5, 11]].map(([x, y]) => [x * s, y * s]);
  return weld(group(cyl(8 * s, 6.4 * s, 12.5 * s, {}, 14), extrude([...wing, ...wing.map(([x, y]) => [-x, y]).reverse()], 4.2 * s, {})), hint);
}
/** A bolt with wings that clamps a tube. p: the surface of the tube, dir: away from it. */
export const wingbolt = (p, dir, s = .8) => { const n = at(wingnut(s), 0, 9 * s, 0); return stand(group(bar([0, -2, 0], [0, 10 * s, 0], 3.4 * s, CHROME, 8), n), p, dir); };
/** The clamp where a thin tube slides into a thick one, with its bolt. r: the outer radius, a: where the bolt looks. */
export const clampAt = (y, r, a = 0, h = 30) => group(at(cyl(r, r, h, CAST, 24), 0, y, 0), at(box(12, h * .72, r + 9, CAST), Math.sin(a) * (r + 4) / 2, y + h * .14, Math.cos(a) * (r + 4) / 2).rotateY(a), wingbolt([Math.sin(a) * (r + 7), y + h / 2, Math.cos(a) * (r + 7)], [Math.sin(a), 0, Math.cos(a)]));

/**
 * Three double legs around a tube on the axis. high: where they turn, low: where the braces turn, reach: from the axis to a foot,
 * r: the radius of the tube, turn: the angle of the first leg, legs: the angles of all legs from the first one.
 */
export function tripod({ high, low, reach, r, turn = 0, legs = [0, 2 * PI / 3, 4 * PI / 3], brace = .52, wide = 9 }) {
  const steel = [], cast = [cyl(r + 8, r + 8, 24, {}, 24), cyl(r + 7, r + 7, 20, {}, 24)], feet = []; cast[0].position.y = high - 12; cast[1].position.y = low - 10;
  for (const q of legs) {
    const a = turn + q, u = [Math.sin(a), 0, Math.cos(a)], s = [Math.cos(a), 0, -Math.sin(a)], P = (d, y, side = 0) => [u[0] * d + s[0] * side, y, u[2] * d + s[2] * side], top = [r + 15, high], foot = [reach, 15], m = [mix(top[0], foot[0], brace), mix(top[1], foot[1], brace)];
    for (const e of [-1, 1]) steel.push(strip(P(...top, e * wide), P(...foot, e * wide * .8), 13, 2.6), strip(P(r + 14, low, e * (wide + 3.4)), P(...m, e * (wide + 3.2)), 11, 2.4));
    steel.push(bar(P(...m, -wide - 6), P(...m, wide + 6), 3.4, {}, 8), bar(P(...top, -wide - 5), P(...top, wide + 5), 3.6, {}, 8));
    for (const y of [high, low]) cast.push(at(box(14, 17, r + 16, {}), ...P((r + 16) / 2, y - 8.5)).rotateY(a));
    // A boot of rubber: it grips the leg, bends, and ends in a flat sole. [from the axis, height, half as wide as this, half as long as this, how far its section has turned from the leg to the floor]
    const d = unit([foot[0] - top[0], foot[1] - top[1], 0]);
    feet.push(skin([[-34, 9.5, 8.5, 0], [-12, 11.5, 11, .15], [2, 13, 14, .7], [0, 14.5, 17, 1], [0, 14.5, 17, 1]].map(([along, wide, deep, flat], i) => { const c = i < 3 ? [foot[0] + d[0] * along, foot[1] - 1 + d[1] * along] : [reach + 5, i < 4 ? 5 : .6], n = unit([mix(-d[1], 1, flat), mix(d[0], 0, flat), 0]); return line(9, t => { const w = t * 1.8 * PI, x = Math.cos(w) * deep; return P(c[0] + n[0] * x, c[1] + n[1] * x, Math.sin(w) * wide); }); }), {}, { around: true, ends: true }));
  }
  return group(weld(group(steel), CHROME), weld(group(cast), CAST), weld(group(feet), M.rubber));
}

/** A thin wall of metal turned around the y axis. list: [radius, height] from the inside to the outside. flip: when one looks at it from above. */
export const turned = (list, hint, flip, seg = 64) => skin(list.map(([r, h]) => line(seg - 1, t => { const a = t * (seg - 1) / seg * 2 * PI; return [Math.sin(a) * r, h, Math.cos(a) * r]; })), hint, { around: true, flip });
/**
 * A cymbal with the hole of its bell at the origin and its edge below. d: the width, bell: the width of the bell, rise: the height of the bell, bow: the height of the rest.
 * The bell is a small dome that meets the bow in a soft crease, and the bow falls faster toward the edge: so it looks from the side on photos.
 * rings: borders between the bands that the lathe left, as shares of the radius. The last band is the edge. Returns { node, bell, bow, edge, bands, y(r), R, high }: the node has the three groups, and bands are the pieces of the upper face.
 */
export function cymbal({ d, bell, rise, bow, thick = 1.4, hole = 6, rings = [.42, .56, .7, .84, .95], hint = M.brass, seg = 64, step = .035 }) {
  const R = d / 2, b = bell / 2, high = rise + bow, y = r => { const s = r / R, q = r / b; return bow * (1 - s ** 2.15) + (q < 1.12 ? rise * (q < .9 ? 1 - .93 * q * q : (1 - .93 * .81) * ((1.12 - q) / .22) ** 2) : 0) - high; };
  const lathe = (list, m, flip) => turned(list, m, flip, seg), crease = b * 1.12 / R, borders = [hole / R, crease, ...rings.filter(q => q > crease + .04), 1], top = [], last = borders.at(-2);
  for (let i = 1; i < borders.length; i++) { const p = borders[i - 1], q = borders[i], n = i === 1 ? 6 : i === 2 ? 2 : 1; top.push(lathe(line(n, t => { const r = mix(p, q, i === 1 ? t ** .8 : t) * R; return [r, y(r)]; }), shade(hint, i === 1 ? .05 : i % 2 ? -step : step), true)); }
  const under = (...list) => lathe(list.map(r => [r, y(r) - thick]), shade(hint, -.08), false), rim = lathe([[R, y(R)], [R + .5, y(R) - thick / 2], [R, y(R) - thick]], shade(hint, .12), true), eye = lathe([[hole, y(hole)], [hole, y(hole) - thick]], shade(hint, -.3), false);
  const parts = { bell: group(top[0], under(hole, b * .6, b * 1.12), eye), bow: group(top.slice(1, -1), under(b * 1.12, R * .65, last * R)), edge: group(top.at(-1), under(last * R, R), rim) };
  return { node: group(Object.values(parts)), ...parts, bands: top, y, R, high: -y(R) };
}
/**
 * Beats marks of the hammer into the bands of a plate, in rings, as on photos of hammered cymbals: flat bumps in the same mesh, so that they catch the light and get no outline.
 * list: [[share of the radius, how many], ...], size: half the length of a mark. loose: how far the marks leave their ring, 1 for a hand that keeps no order.
 */
export function hammer(bands, { y, R }, list, size, loose = 0) {
  for (const { geometry: g } of bands) {
    const pos = [...g.attributes.position.array], idx = [...g.index.array], radii = []; for (let i = 0; i < pos.length; i += 3) radii.push(Math.hypot(pos[i], pos[i + 2])); const low = Math.min(...radii), high = Math.max(...radii);
    for (const [q, n] of list) for (let i = 0; i < n; i++) {
      const off = k => loose * Math.sin((i * 7.3 + q * 97) * k), a = (i + q * 7 % 1 + .4 * off(1)) / n * 2 * PI, r = q * R + size * off(1.7), slope = (y(r + 2) - y(r - 2)) / 4, first = pos.length / 3, put = (dr, da, up) => { const e = r + dr, w = a + da / r; pos.push(Math.sin(w) * e, y(r) + slope * dr + up, Math.cos(w) * e); };
      if (r < low || r >= high) continue;
      put(0, 0, .25 + .1 * size); for (let j = 0; j < 8; j++) { put(Math.cos(j / 4 * PI) * size * .6, Math.sin(j / 4 * PI) * size, .25); idx.push(first, first + 1 + j, first + 1 + (j + 1) % 8); }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  }
}
/**
 * Lets a plate bend, greatly exaggerated. objects: groups with meshes in the frame of the plate, R: its radius. waves: [how many times the plate goes up and down on the way around, how much more the outside moves than the inside, how many still circles there are, hold: 1 if the rim itself stays in its place].
 * The function that it returns takes the height of each wave.
 */
export function flexer(objects, R, waves = [[2, 2.4], [5, 4]]) {
  const list = []; for (const o of objects) o.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position, n = p.count; list.push({ g: m.geometry, p, y: Float32Array.from({ length: n }, (_, i) => p.getY(i)), w: waves.map(([k, e, m = 0, hold = 0]) => Float32Array.from({ length: n }, (_, i) => { const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x, z) / R; return q ** e * (1 - hold * q * q) * Math.cos(k * Math.atan2(x, z) + k * .3) * Math.cos(m * PI * q); })) }); });
  let still = true;
  return (...h) => { const rest = h.every(v => Math.abs(v) < .02); if (rest && still) return; still = rest; for (const { g, p, y, w } of list) { for (let i = 0; i < y.length; i++) { let v = y[i]; for (let q = 0; q < h.length; q++) v += h[q] * w[q][i]; p.setY(i, v); } p.needsUpdate = true; if (g.index) g.computeVertexNormals(); } };
}

/** What holds a cymbal on its post: cup and felt below, felt and wing nut above. The hole of the bell is at the origin. up: the length of the thread above it. */
export function seat(up = 38, r = 5.6) {
  return group(at(cyl(17, 20, 5, CHROME, 24), 0, -23, 0), at(cyl(16, 16, 16, M.felt, 24), 0, -18, 0), at(cyl(16.5, 15, 12, M.felt, 24), 0, .8, 0), at(cyl(11, 11, 1.8, CHROME, 20), 0, 12.8, 0), at(wingnut(1), 0, 14.6, 0), at(cyl(4.4, 4.4, up + 24, CHROME, 12), 0, -24, 0), at(cyl(r + 3.4, r + 3.4, 18, CAST, 18), 0, -40, 0));
}
/** The tilter: two toothed discs that a wing bolt presses together. The mast ends at p. The post goes along n, away from it. Returns the piece; the hole of the bell is `reach` along n above p. */
export function tilter(p, n, reach) {
  const side = unit([n[2], 0, -n[0]].map(v => v + 1e-6)), disc = (s, w, r) => stand(cyl(r, r, w, CAST, 24), add(p, side, s), side);
  return group(disc(-9, 8, 14.5), disc(0, 8, 14.5), disc(-10.5, 1.4, 9), wingbolt(add(p, side, 8), side, .85), bar(add(p, n, 8), add(p, n, reach - 38), 6.2, CHROME, 14), stand(seat(), add(p, n, reach), n));
}
/**
 * A stand for one cymbal. base: [x, z] on the floor, joints: the heights where thinner tubes begin, hold: the hole of the bell, n: the axis of the cymbal.
 * boom: the height of the mast, when an arm goes from there to the cymbal. Without it the mast goes straight up.
 */
export function cymbalStand({ base, joints, hold, n, boom, reach, turn = 0, legs }) {
  const [x, z] = base, low = add(hold, n, -70), g = group(tripod({ high: 330, low: 150, reach, r: 14.3, turn, legs })), end = boom || low[1] - 14, radii = [14.3, 11.2, 8.4], cuts = [95, ...joints, end];
  for (let i = 1; i < cuts.length; i++) { g.add(bar([0, cuts[i - 1] - (i > 1 ? 40 : 0), 0], [0, cuts[i], 0], radii[i - 1], CHROME, 20)); if (i < cuts.length - 1) g.add(clampAt(cuts[i] - 26, radii[i - 1] + 5.5, turn + .7 + i)); }
  g.position.set(x, 0, z); if (!boom) return group(g, tilter(low, n, 70));
  // The arm slides through a clamp on the mast, and its short end balances the cymbal.
  const p = [x, boom + 16, z], d = unit(add(low, p, -1)), side = unit([d[2], 0, -d[0]]), tail = add(p, d, -130);
  return group(g, bar(tail, low, 7.4, CHROME, 16), stand(cyl(20, 20, 13, CAST, 28), add(p, side, -13.6), side), stand(cyl(20, 20, 13, CAST, 28), add(p, side, .6), side), wingbolt(add(p, side, 13.6), side, 1), bar(add(p, d, -17), add(p, d, 17), 11.5, CAST, 16), at(cyl(11, 9.5, 24, CAST, 18), x, boom - 20, z), bar(tail, add(tail, d, 6), 9.4, M.rubber, 14), tilter(low, n, 70));
}

/** A cymbal, or a rack of anything, that nods and comes to rest: the angle after t seconds. */
export const nod = (t, a, rate = 1.25, rest = 1.5) => (t <= 0 ? 0 : a * Math.exp(-t / rest) * Math.sin(2 * PI * rate * t));
/** A stick that lies along +z, with its tip at the origin and its butt away from it. An oval tip, a slim neck, a straight shaft. */
export function drumstick(long = 406, thick = 14.4) {
  const r = thick / 2, m = revolve([[0, -.2], [2.6, .6], [4.4, 3], [5, 7], [4.4, 11], [3.4, 14.5], [3.1, 17], [r * .62, 32], [r * .86, 62], [r, 88], [r, long - 6], [r * .82, long - 1.6], [r * .4, long], [0, long]], { crease: .3 }, M.maple, 12); m.geometry.rotateX(PI / 2); return m;
}
/** A mallet with a head of felt or yarn around a core. It lies along +z, and the middle of its head is the origin. d: the width of the head, deep: its length. */
export function mallet({ long, thick, d, deep, hint, shaft = M.maple }) {
  const r = d / 2, h = deep / 2, head = revolve([[0, -h], [r * .5, -h * .93], [r * .84, -h * .62], [r, -h * .1], [r * .97, h * .35], [r * .74, h * .8], [r * .42, h], [0, h]], { crease: .2 }, hint, 28), stick = revolve([[0, h - 4], [thick * .5, h - 4], [thick * .5, long * .5], [thick * .58, long - 6], [thick * .4, long], [0, long]], { crease: .3 }, shaft, 12);
  head.geometry.rotateX(PI / 2); stick.geometry.rotateX(PI / 2); return group(head, stick);
}

const Z = new T.Vector3(0, 0, 1), D = new T.Vector3();
/** Puts a stick with its tip at p. u: the way from the tip to the hand, n: away from the thing it strikes, lift: the angle by which the hand has turned the tip away, raise: how far the hand is up, hold: from the tip to the hand. */
export function aim(o, p, u, n, lift = 0, raise = 0, hold = 296) {
  const c = Math.cos(lift), s = Math.sin(lift); D.set(u[0] * c - n[0] * s, u[1] * c - n[1] * s, u[2] * c - n[2] * s).normalize();
  o.position.set(p[0] + hold * (u[0] - D.x) + n[0] * raise, p[1] + hold * (u[1] - D.y) + n[1] * raise, p[2] + hold * (u[2] - D.z) + n[2] * raise); o.quaternion.setFromUnitVectors(Z, D);
}
/**
 * A stroke from a hand to the point [x, z] beside the middle c of a round thing with the axis n. slope: how steep the stick is. over: how far the tip goes past the point, for a stroke with the shoulder of the stick.
 * off: from the face to the origin of the stick. Returns { p, u, n } for aim().
 */
export function stroke(hand, c, n, [x, z], slope, over = 0, off = 1) {
  const p = [c[0] + x, c[1] - (x * n[0] + z * n[2]) / n[1], c[2] + z], h = add(hand, p, -1), d = h.reduce((s, v, i) => s + v * n[i], 0), u = unit(add(unit(add(h, n, -d)), n, slope)); return { p: add(add(p, n, off), u, -over), u, n };
}
/** After the stroke the stick goes up in 0.13 seconds and waits there: 0 on the face, 1 at the highest point. */
export const rebound = t => (t <= 0 ? 0 : t < .13 ? Math.sin(t / .13 * PI / 2) : .5 + .5 * Math.exp((.13 - t) / .16));
/** Leans a plate by the angle a toward the side [x, z]. */
export const leanTo = (o, a, x, z) => { const l = Math.hypot(x, z); o.rotation.set(a * z / l, 0, -a * x / l); };
