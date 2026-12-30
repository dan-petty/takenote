// Shared by the synthesizers: plastic keys on a hinge, knobs, switches, jacks, circuit boards, and the picture of a wave. Measures in millimeters.
import { T, box, cyl, extrude, group, many, mergeGeometries, mesh, revolve, tube } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';

const { sin, cos, PI, max, min, hypot } = Math, WHITE = [0, 2, 4, 5, 7, 9, 11], P = pts => pts.map(p => p.map(v => v / 1000));
export const mm = v => v / 1000, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { const q = clamp(t); return q * q * (3 - 2 * q); };
/** The styles have no red apart from the sound. This one is a red brown on small pieces. */
export const RED = { ...M.varnish, tone: .5 };
/** A box that stands on y with its middle at x, z. */
export const block = (w, h, d, hint, x = 0, y = 0, z = 0) => { const m = box(mm(w), mm(h), mm(d), hint); m.geometry.translate(mm(x), mm(y), mm(z)); return m; };
/** A profile [[z, y], ...] that goes from x0 to x1. */
export const across = (pts, x0, x1, hint, holes = []) => { const m = extrude(P(pts), mm(x1 - x0), hint, holes.map(P)); m.geometry.rotateY(-PI / 2).translate(mm((x0 + x1) / 2), 0, 0); return m; };
/** A plan [[x, z], ...] between two heights. */
export const level = (pts, y0, y1, hint, holes = []) => { const m = extrude(P(pts), mm(y1 - y0), hint, holes.map(P)); m.geometry.rotateX(PI / 2).translate(0, mm((y0 + y1) / 2), 0); return m; };
export const oblong = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** The corners of a plan cut off, for a round look with few points. */
export const eased = (pts, r) => pts.flatMap((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], to = (q, l) => { const d = hypot(q[0] - p[0], q[1] - p[1]); return p.map((v, k) => v + (q[k] - v) * l / d); }; return [to(a, r), to(a, r * .3).map((v, k) => (v + to(b, r * .3)[k]) / 2), to(b, r)]; });
export const wire = (pts, r, hint, seg, sides = 6) => tube(P(pts), mm(r), hint, seg, sides);
/** A turned piece that stands on y = 0. line: closed outline [[radius, height], ...]. */
export const turned = (line, hint, seg = 24) => revolve(P(line), {}, hint, seg);
const merged = (...list) => mergeGeometries(list.map(m => { const g = (m.geometry || m), q = g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv'); return q; }));
/** Copies of one piece at [[x, y, z, turn], ...]. */
export const copies = (piece, places, hint) => many(piece, places.map(([x, y, z, a = 0]) => [mm(x), mm(y), mm(z), a]), hint);

/**
 * Keys that turn on a hinge behind them. low, high: the first and the last note. w: the width of a white key. x0: the left edge of the first one. front, back: the ends of a white key.
 * head: the wide part of a white key. hinge: [y, z]. top: the height of the white keys. sharp: { wide, long, tall, drop } of the black ones, drop: how much lower they end at the back, arm: how deep the metal arm below a key reaches.
 * Returns { node, x(note): the middle of a key, press(note, dip): the front goes down by dip }.
 */
export function keys({ low, high, w, x0, front, back, head = 50, hinge, top, deep = 15, sharp = { wide: 10.4, long: 92, tall: 11.5 }, hints }) {
  const white = n => WHITE.indexOf(n % 12), left = n => Math.floor(n / 12) * 7 * w, base = x0 - left(low) - white(low) * w, mid = n => { const c = n % 12, o = base + left(n); return white(n) > -1 ? o + (white(n) + .5) * w : c < 5 ? o + (c + .5) * .6 * w : o + 3 * w + (c - 4.5) * 4 / 7 * w; };
  const rows = new Map(), where = new Map(), add = (n, key, hint, make) => { const r = rows.get(key) || rows.set(key, { piece: make(), hint, at: [] }).get(key); (where.get(n) || where.set(n, []).get(n)).push([key, r.at.length]); r.at.push([mid(n), 0, 0]); };
  const cut = sharp.wide / 2 + 1.3, [hy, hz] = hinge, bz = front - head;
  for (let n = low; n <= high; n++) {
    if (white(n) < 0) add(n, 'black', hints.black, () => { // narrower at the top, with a slope at the front
      const s = sharp.wide / 2, t = s - 1.1, y = top + sharp.tall, z1 = bz - 1.5, z0 = bz - sharp.long, side = [[s, top - 4, z1], [s, top - 4, z0], [t, y - (sharp.drop || 0), z0], [t, y, z1 - 9], [t, y - 2, z1 - 5]], p = [], quad = (a, b, c, d) => p.push(a, b, c, a, c, d), R = side, L = side.map(([x, ...q]) => [-x, ...q]);
      p.push(R[0], R[1], R[2], R[0], R[2], R[3], R[0], R[3], R[4], L[0], L[2], L[1], L[0], L[3], L[2], L[0], L[4], L[3]); quad(L[4], R[4], R[3], L[3]); quad(L[3], R[3], R[2], L[2]); quad(L[0], R[0], R[4], L[4]); quad(L[2], R[2], R[1], L[1]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flat().map(mm), 3)); g.computeVertexNormals(); return g; });
    else {
      const l = -w / 2 + .45, r = -l, a = n > low && white(n - 1) < 0 ? mid(n - 1) + cut - mid(n) : l, b = n < high && white(n + 1) < 0 ? mid(n + 1) - cut - mid(n) : r;
      const plan = (d, f) => [...eased([[l + d, f], [r - d, f]], 1.2).slice(1, 5), [r - d, bz + d], [b - d, bz + d], [b - d, back], [a + d, back], [a + d, bz + d], [l + d, bz + d]];
      add(n, `white ${a.toFixed(1)} ${b.toFixed(1)}`, hints.white, () => merged(level(plan(0, front), top - 3, top), level(plan(.8, front - 1.6), top - deep, top - 2.9)));
    }
    if (hints.arm) add(n, 'arm', hints.arm, () => merged(block(7, 3, back - hz + 6, {}, 0, top - deep + 1, (back + hz) / 2 - 3), block(1.4, 9, back - hz, {}, -3, top - deep - 5, (back + hz) / 2), block(1.4, 9, back - hz, {}, 3, top - deep - 5, (back + hz) / 2)));
  }
  const node = group(), made = new Map([...rows].map(([key, r]) => { const m = copies(r.piece, r.at, r.hint); node.add(m); return [key, m]; })), X = new T.Matrix4();
  const press = (n, dip) => { const a = Math.asin(dip / (front - hz)), c = cos(a), s = sin(a); for (const [key, i] of where.get(n) || []) { const m = made.get(key); X.makeRotationX(a).setPosition(mm(mid(n)), mm(hy - hy * c + hz * s), mm(hz - hy * s - hz * c)); m.setMatrixAt(i, X); m.instanceMatrix.needsUpdate = true; } };
  return { node, x: mid, press };
}
/** Moves the pressed key down and lets the last one up. dip: millimeters at the front. */
export function presser(board, dip) { let down = null; return (n, t) => { if (down != null && down !== n) board.press(down, 0); down = n; if (n != null) board.press(n, dip * soft((t + .02) / .07)); }; }

// Everything on a panel is drawn on y = 0 with the upper edge of the panel at -z. An angle goes clockwise from the upper edge.
const DEG = PI / 180;
/** Round knobs with a skirt and a metal cap. at: [[x, z, angle], ...], r: the radius of the skirt, h: the height. */
export function knobs(at, { r = 12, h = 16, cap = M.silver, body = M.black } = {}) {
  const g = r * .78, c = r * .62, place = at.map(([x, z, a = -40]) => [x, 0, z, -a * DEG]);
  return group(copies(turned([[0, 0], [r, 0], [r, 2.4], [g + 1, 4.6], [g, h], [0, h]], {}, 22), place, body), copies(turned([[0, h - .5], [c, h - .5], [c, h + .7], [c * .3, h + .5], [0, h + .5]], {}, 20), place, cap), copies(merged(block(1.1, .5, r * .3, {}, 0, 4, -r * .86), block(.9, .4, g * .3, {}, 0, h, -g * .88)), place, M.white));
}
/** The same knobs and sockets with few triangles, for a wall that has a hundred of them. */
export function dials(at, { r = 11, h = 15 } = {}) {
  const g = r * .78, c = r * .6, side = (a, b, y0, y1) => new T.CylinderGeometry(mm(b), mm(a), mm(y1 - y0), 12, 1, true).translate(0, mm((y0 + y1) / 2), 0), top = (a, y) => new T.CircleGeometry(mm(a), 12).rotateX(-PI / 2).translate(0, mm(y), 0), place = at.map(([x, z, a = -40]) => [x, 0, z, -a * DEG]);
  return group(copies(merged(side(r, r, 0, 2.6), side(r, g + .8, 2.6, 4.8), side(g, g, 4.8, h), top(g, h)), place, M.black), copies(merged(side(c, c, h, h + .8), top(c, h + .8)), place, M.silver), copies(new T.PlaneGeometry(mm(1.4), mm(r * .5)).rotateX(-1.2).translate(0, mm(4.2), mm(-r * .9)), place, M.white));
}
export function sockets(at, r = 6.2, hint = M.nickel) {
  const p = at.map(([x, z]) => [x, 0, z]), side = (a, y0, y1, n) => new T.CylinderGeometry(mm(a), mm(a), mm(y1 - y0), n, 1, true).translate(0, mm((y0 + y1) / 2), 0), top = (a, y, n) => new T.CircleGeometry(mm(a), n).rotateX(-PI / 2).translate(0, mm(y), 0);
  return group(copies(merged(side(r, 0, 1.8, 6), top(r, 1.8, 6)), p, hint), copies(top(r * .76, 2.4, 8), p, hint), copies(top(r * .5, 3, 8), p, M.hollow));
}
/** A knob in the form of a pointer, for a switch with steps. Turn it with set(angle). */
export function pointer(x, z, angle, r = 13.5) {
  const grip = [[-r * .42, r * .5], [-r * .2, r * .72], [r * .2, r * .72], [r * .42, r * .5], [r * .44, -r * .3], [r * .12, -r * 1.02], [-r * .12, -r * 1.02], [-r * .44, -r * .3]];
  const g = group(turned([[0, 0], [r, 0], [r, 2.5], [r * .93, 5], [0, 5]], M.black, 22), level(grip, 4, 15, shade(M.black, .04)), level(oblong(-.5, .5, -r * .98, -r * .5), 15, 15.4, M.white), turned([[0, 14.6], [r * .36, 14.6], [r * .36, 15.8], [0, 15.8]], M.silver, 16)); g.position.set(mm(x), 0, mm(z));
  const set = a => { g.rotation.y = -a * DEG; }; set(angle); return { node: g, set };
}
/** Marks around a knob. angles: a list, r: the distance from its middle. */
export const ticks = (x, z, r, angles, long = 2.6) => angles.map(a => [x + r * sin(a * DEG), 0, z - r * cos(a * DEG), -a * DEG, long]);
export const fan = (n, from = -150, to = 150) => Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1));
export const marks = (list, hint = M.white) => many(new T.PlaneGeometry(mm(.8), mm(1)).rotateX(-PI / 2), list.map(([x, , z, a, l]) => [mm(x), mm(.35), mm(z), a, 1, 1, l]), { ...hint, eachId: false });
/** Rocker switches. at: [[x, z, angle], ...]: the end that the angle points to is pressed. */
export const rockers = (at, hint, [long, wide] = [21, 9.4]) => copies(across([[-long / 2, 0], [long / 2, 0], [long / 2, 7.4], [long / 2 - 2, 7.6], [0, 3.6], [-long / 2, 3.2]], -wide / 2, wide / 2, {}), at.map(([x, z, a = 0]) => [x, 0, z, -a * DEG]), hint);
/** Sockets for a plug: a nut, a rim and a dark hole. */
export const jacks = (at, r = 6.4, hint = M.nickel) => { const p = at.map(([x, z]) => [x, 0, z]); return group(copies(turned([[r * .5, 0], [r, 0], [r, 1.6], [r * .74, 1.7], [r * .74, 2.8], [r * .5, 2.8]], {}, 6), p, hint), copies(turned([[0, .2], [r * .5, .2], [r * .5, .7], [0, .7]], {}, 14), p, M.hollow)); };

// Pieces on a circuit board. Each lies on y = 0, its long side along x.
const lying = (r, l, y, seg = 6) => new T.CylinderGeometry(mm(r), mm(r), mm(l), seg).rotateZ(PI / 2).translate(0, mm(y), 0);
const PIECES = {
  resistor: () => [[lying(1.35, 6.8, 1.6), [shade(M.boxwood, -.12), M.copper, shade(M.boxwood, .1)]], [new T.CylinderGeometry(mm(.35), mm(.35), mm(12.4), 3, 1, true).rotateZ(PI / 2).translate(0, mm(1.6), 0), M.steel]],
  transistor: () => [[(() => { const m = level([...Array.from({ length: 6 }, (_, i) => [2.5 * cos(PI * (i / 5 * 1.2 - .1)), 2.5 * sin(PI * (i / 5 * 1.2 - .1))])], 2, 6.6, {}); return m.geometry; })(), M.black], [new T.BoxGeometry(mm(3.4), mm(2), mm(.5)).translate(0, mm(1), 0), M.steel]],
  chip: () => [[new T.BoxGeometry(mm(19), mm(3.4), mm(6.4)).translate(0, mm(2.6), 0), M.black], [new T.BoxGeometry(mm(18), mm(1.8), mm(8.2)).translate(0, mm(.9), 0), M.steel]],
  small: () => [[new T.BoxGeometry(mm(9.6), mm(3.4), mm(6.4)).translate(0, mm(2.6), 0), M.black], [new T.BoxGeometry(mm(8.8), mm(1.8), mm(8.2)).translate(0, mm(.9), 0), M.steel]],
  trimmer: () => [[turned([[9, 0], [9, 6.4], [8.4, 7.2], [0, 7.2]], {}, 18), M.lightGrey], [turned([[3.8, 7], [3.8, 7.9], [0, 7.9]], {}, 12), M.white], [merged(block(4.2, .8, 1.1, {}, 0, 7.3, 0), block(1.1, .8, 4.2, {}, 0, 7.3, 0)), M.black]],
  can: () => [[lying(3.6, 17, 3.8, 14), [M.silver, M.iron]], [new T.BoxGeometry(mm(25), mm(.6), mm(.6)).translate(0, mm(3.8), 0), M.steel]],
  film: () => [[level(eased(oblong(-6.5, 6.5, -2.9, 2.9), 2.2), .4, 5.4, {}), [M.paint, shade(M.felt, .1)]]],
  rung: () => [[level(eased(oblong(-6.4, 6.4, -2.1, 2.1), 1.7), .4, 5.6, {}), M.paint]], // the capacitors of the ladder filter
};
/** The pieces of a circuit board: { resistor: [[x, z, angle], ...], ... } on y = 0. */
export const pieces = list => group(Object.entries(list).flatMap(([kind, at]) => PIECES[kind]().map(([g, hint]) => { const hints = [hint].flat(); return hints.map((h, i) => { const own = at.filter((_, j) => j % hints.length === i); return own.length ? copies(g, own.map(([x, z, a = 0]) => [x, 0, z, -a * DEG]), h) : null; }); })).flat());
/** A column or a row of places: n pieces from [x, z] to [x, z]. */
export const run = (n, [x, z], [u, v], a = 0) => Array.from({ length: n }, (_, i) => [mix(x, u, n > 1 ? i / (n - 1) : 0), mix(z, v, n > 1 ? i / (n - 1) : 0), a]);

/**
 * A line that changes while the page runs, for the picture of a wave. It lies on y = 0 from x0 to x1 around z, and a high value goes to -z.
 * draw(f): f(u) gives the value, about -1 to 1, at u from 0 to 1. flat(): the line rests.
 */
export function trace({ x0, x1, z, high, width = 2.4, n = 300, hint = M.sound }) {
  const g = new T.BufferGeometry(), A = new Float32Array(n * 12), N = new Float32Array(n * 12), idx = [], v = new Float32Array(n + 1), step = (x1 - x0) / n, w = width / 2; for (let i = 0; i < n; i++) { idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); for (let c = 0; c < 4; c++) N[i * 12 + c * 3 + 1] = 1; }
  g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setIndex(idx); const node = mesh(g, { ...hint, cast: false }); node.frustumCulled = false;
  const draw = f => {
    for (let i = 0; i <= n; i++) v[i] = z - high * f(i / n);
    for (let i = 0; i < n; i++) { const x = x0 + i * step, dz = v[i + 1] - v[i], l = hypot(step, dz), a = step / l * w * .5, b = dz / l * w * .5, p = -b * 2, q = a * 2; let o = i * 12; for (const [s, e] of ENDS) { A[o] = mm((e ? x + step + a : x - a) + s * p); A[o + 2] = mm((e ? v[i + 1] + b : v[i] - b) + s * q); o += 3; } }
    g.attributes.position.needsUpdate = true;
  };
  const flat = () => draw(() => 0); flat(); return { node, draw, flat };
}
const ENDS = [[-1, 0], [1, 0], [-1, 1], [1, 1]];

/**
 * What a synthesizer with a filter of four equal steps does with its waves. The numbers are those of the sound on the page (src/sound/electric.js).
 * waves: [{ cents, size, pulse }], pulse: the width of a pulse wave; without it the wave is a sawtooth. cut, follow, back, sweep: the filter. bright, loud: the two envelopes, as { a, d, s }.
 * set(f, t) goes to a moment of a note of f hertz. After q turns, one(i, q) is a wave alone, sum(q) is their sum, and out(q) is the sum after the filter. gain(t): the amplifier. cutoff(f, t): in hertz.
 */
export function voice({ waves, cut, follow, back, sweep, bright, loud }) {
  const N = 96, H = 32, S = Float32Array.from({ length: N }, (_, i) => sin(2 * PI * i / N)), phase = waves.map(() => 0), table = new Float32Array(N + 1), frac = v => v - Math.floor(v), all = waves.reduce((s, w) => s + w.size, 0);
  const rise = ({ a, d, s }, t) => (t < a ? t / a : s + (1 - s) * Math.exp(-(t - a) * 3 / d)), cutoff = (f, t) => cut * (f / 261.6) ** follow * 2 ** (sweep * rise(bright, t) / 1200), one = (i, q) => { const u = frac(q + phase[i]); return waves[i].pulse ? (u < waves[i].pulse ? 1 : -1) : 2 * u - 1; };
  return {
    cutoff, one, gain: t => rise(loud, t), sum(q) { let v = 0; for (let i = 0; i < waves.length; i++) v += waves[i].size * one(i, q); return v / all; }, out(q) { const u = frac(q) * N, j = u | 0; return mix(table[j], table[j + 1], u - j) / all; },
    set(f, t) { // each partial goes through 1 / ((1 + jx)^4 + back), x: its pitch as a share of the cutoff
      waves.forEach((w, i) => { phase[i] = frac(f * (2 ** (w.cents / 1200) - 1) * t + [.2, 0, .6][i]); }); table.fill(0); const fc = cutoff(f, t);
      for (let n = 1; n <= H && n * f < 12 * fc; n++) {
        let a = 0, b = 0; for (let i = 0; i < waves.length; i++) { const { size, pulse } = waves[i], w = 2 * PI * n * phase[i], A = pulse ? 2 / (n * PI) * sin(2 * PI * n * pulse) : 0, B = pulse ? 2 / (n * PI) * (1 - cos(2 * PI * n * pulse)) : -2 / (n * PI), c0 = cos(w), s0 = sin(w); a += size * (A * c0 + B * s0); b += size * (B * c0 - A * s0); }
        const x = n * f / fc, re = 1 - 6 * x * x + x ** 4 + back, im = 4 * x - 4 * x ** 3, d = (re * re + im * im) / (1 + back), p = (a * re - b * im) / d, q = (b * re + a * im) / d; // a cos + b sin through a complex gain
        for (let i = 0; i < N; i++) { const j = n * i % N; table[i] += p * S[(j + N / 4) % N] + q * S[j]; }
      } table[N] = table[0];
    },
  };
}
