// The hat of the MetroGnome: old soft cloth with a dent, a bend and a patch from the cloth of his coat. Above the last bend the cloth has no strength any more: the very tip falls over and hangs, and in the seam where it falls over there is a hole that his work has worn.
// Meters, in the frame of the hat: its lower edge is at y = 0, and he looks to +z. No three.js in here, so that node can test it: hat() gives its points at rest, hung() says where the tip hangs, and swinging() puts the points where they are.
import { looks, mix, row, sum } from './rings.js';
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** So many points go around it. */
const ROUND = 18;
/** The middle of each ring below the fold, and its radius. */
const LINE = [[0, 0, 0], [-.0018, .0339, -.0038], [-.0036, .0679, -.0077], [-.004, .1017, -.0123], [-.0036, .1354, -.018], [-.0018, .169, -.0243], [.0046, .202, -.0303], [.0161, .2337, -.0358], [.0314, .2638, -.0409], [.0512, .2913, -.0452], [.0792, .3104, -.0482], [.1099, .3254, -.0498], [.1312, .3511, -.0497], [.1401, .382, -.0474]], THICK = [.17, .17, .164, .153, .14, .125, .11, .096, .084, .073, .062, .053, .048, .045];
/** The tip falls to his left and a little to the front, so one sees it from before him and from behind: FALL says where, and the fold goes along ACROSS, which is level. HINGE: the middle of the fold, and FOLD: how far the cloth goes around it. */
const TO = 26 * RAD, FALL = [Math.cos(TO), 0, Math.sin(TO)], ACROSS = [-Math.sin(TO), 0, Math.cos(TO)], UP = [0, 1, 0], HINGE = [.157, .408, -.041], FOLD = .012;
/** The end that hangs, from the fold down: [the way to the ring before, how far it goes away from the hat there in degrees, half of its width, half of its depth, how far along the fold, how far it goes with a swing]. It is flat as cloth is that lies over an edge, its weight pulls it down, and nobody has pressed it even. */
const TAIL = [[.014, 38, .0475, .018, 0, 1], [.024, 33, .0445, .022, -.007, 1.08], [.027, 24, .038, .0225, -.019, 1.18], [.027, 15, .0295, .0195, -.035, 1.28], [.025, 7, .0195, .0145, -.0525, 1.36], [.017, 2, .0105, .0095, -.065, 1.4], [.007, 2, .002, .002, -.07, 1.4]];
/** A place on the cloth below the fold: the ring and the angle from the front to his left. off: above the cloth. */
const below = (i, a, off = 0, up = 0) => { const p = LINE[i], t = i / 16, dent = 1 - .26 * Math.exp(-(((a - .75) / .55) ** 2) - ((t - .34) / .13) ** 2), r = THICK[i] * dent + off; return [p[0] + r * Math.sin(a), p[1] + up + (i ? 0 : .012 * Math.sin(2 * a + 1)) - r * Math.cos(a) * .25 * t, p[2] + r * Math.cos(a)]; };
/** A ring of the fold and of the tip: c: its middle, w and d: half of its width and its depth, at: which way the cloth goes there, 0 is up and 180 degrees is down again. */
const around = (c, w, d, at) => a => { const k = sum(FALL.map(v => v * Math.cos(at)), UP, -Math.sin(at)); return sum(sum(c, ACROSS, w * Math.cos(a + TO)), k, d * Math.sin(a + TO)); };
const turn = (at, r = FOLD) => sum(sum(HINGE, FALL, -r * Math.cos(at)), UP, r * Math.sin(at)), END = (180 - TAIL[0][1]) * RAD;
const FANS = [[8, .0465, .017], [45, .0475, .0125], [85, .048, .0115], [115, .048, .0115], [END / RAD, .048, .012]].map(([deg, w, d]) => { const at = deg * RAD; return { c: turn(at), w, d, at, by: at / END }; }), TAILS = []; { let c = turn(END); for (const [step, lean, w, d, e, by] of TAIL) { const at = (180 - lean) * RAD; c = sum(sum(c, FALL, step * Math.sin(at)), UP, step * Math.cos(at)); TAILS.push({ c: sum(c, ACROSS, e), w, d, at, by }); } }
const UPPER = [...FANS, ...TAILS].map(r => ({ ...r, ring: around(r.c, r.w, r.d, r.at) }));
const RINGS = [...LINE.map((_, i) => ({ ring: a => below(i, a), by: 0 })), ...UPPER], SEAM = LINE.length + 3;
/** A place on the outside of the fold and of the tip: u: the ring in UPPER, v: along the fold in meters. off: above the cloth. */
const over = (u, v, off = 0) => { const i = Math.min(UPPER.length - 2, Math.floor(u)), f = u - i, [p, q] = [UPPER[i], UPPER[i + 1]].map(({ c, w, d, at }) => { const k = sum(FALL.map(v => v * Math.cos(at)), UP, -Math.sin(at)), x = clamp(v / w, -.98, .98); return sum(sum(c, ACROSS, x * w), k, -d * Math.sqrt(1 - x * x) - off); }); return mix(p, q, f); }, goes = u => { const i = Math.min(UPPER.length - 2, Math.floor(u)); return UPPER[i].by + (UPPER[i + 1].by - UPPER[i].by) * (u - i); };
/** The hole lies on the seam, and its edge is frayed: how far each point of the edge is from its middle, and HOLE: the middle, [u, v], and its size there. */
const THIN = .0015, FRAY = [1.04, .88, 1, .9, 1.14, .92, 1.04, .88, .98, .84, .94, .9, 1.1, .88, 1.08, .92], HOLE = [4.3, .01, 1.1, .025];
/** Its threads, which still hang in it, and one is a little longer: [[u, v, above the cloth], ...]. */
const THREADS = [[[2.9, .02, .002], [4.2, .0215, .004], [5.8, .019, .002]], [[2.8, .007, .002], [4.2, .0045, .0045], [5.7, .0085, .002]], [[3, -.0055, .002], [4.2, -.0045, .004], [5.3, -.007, .002]], [[4.9, .012, .003], [5.7, .015, .005], [6.5, .012, .0055], [7.2, .0145, .004]]];
/** Above LOW it swings, and at the fold it swings most. */
const LOW = .14, soft = y => clamp((y - LOW) / (HINGE[1] - LOW), 0, 1) ** 1.7;
/** Its parts for body() of rings.js, each with `of`, its name, and `by`: how far each row goes with the tip, from 0 to 1. */
export const hat = () => {
  const all = RINGS.map(({ ring }) => row(ROUND, j => ring(j / ROUND * 2 * Math.PI))), to = looks(all), part = (of, a, b) => ({ of, around: true, rows: all.slice(a, b), looks: to.slice(a, b), by: RINGS.slice(a, b).map(r => r.by) }), felt = part('felt', 0, SEAM + 1), patch = [2, 3, 4].map(i => [-.95, -.72, -.5, -.28].map(a => below(i, a + .05 * i - .08, .004)));
  const out = UP.map((v, i) => .7 * v + .7 * FALL[i]), black = rows => rows.map(r => r.map(() => out)), hole = { of: 'hole', around: true, rows: [0, .55, 1].map(k => FRAY.map((r, j) => { const a = j / FRAY.length * 2 * Math.PI; return over(HOLE[0] + HOLE[2] * k * r * Math.sin(a), HOLE[1] - HOLE[3] * k * r * Math.cos(a), .0012); })) }; hole.by = hole.rows.map(() => goes(HOLE[0])); hole.looks = black(hole.rows);
  const threads = THREADS.map(list => { const rows = list.map(([u, v, off], i) => row(3, j => { const a = j / 3 * 2 * Math.PI, r = THIN * (i === list.length - 1 ? .5 : 1); return over(u, v + r * Math.cos(a), off + r * Math.sin(a)); })); return { of: 'thread', around: true, rows, looks: black(rows), by: list.map(([u]) => goes(u)) }; });
  felt.rows.unshift(row(ROUND, j => below(0, j / ROUND * 2 * Math.PI, -.02, .012))); felt.looks.unshift(felt.looks[0]); felt.by.unshift(0);
  return [felt, part('tip', SEAM, RINGS.length), { of: 'patch', rows: patch, looks: patch.map(r => r.map(([x, , z]) => [x, .3, z])), by: [0, 0, 0] }, hole, ...threads];
};
/** LIES: where the tip lies on the hat, and WAY: so far it goes along the fold at most, both in radians. */
const LIES = -.1, WAY = .6, level = (x, z) => [x * FALL[0] + z * FALL[2], x * ACROSS[0] + z * ACROSS[2]];
/**
 * How far the tip swings from where it hangs at rest, [away from the hat, along the fold] in radians. down: where the ground is, seen from the hat. tip: as in pose() of gnome.js.
 * It hangs as cloth does, to the ground and a little late. It does not get up by itself, and where the point leans over to the other side it lies on the hat below and not in it.
 */
export const hung = ([x, y, z], [side, ahead, late = 0, later = 0, lift = 0]) => {
  const [f, a] = level(x, z), [w, b] = level(late, later), lies = LIES + 5.5 * Math.max(0, -level(side, ahead)[0]), d = Math.atan2(f, -y) + w + lift - lies, along = Math.atan2(a, Math.hypot(f, y)) + b; return [lies + (d + Math.hypot(d, .12)) / 2, WAY * Math.tanh(along / WAY)];
};
/** Gives swing(p, q, tip, hung), which puts all points of these parts where they are while the hat swings. p and q: the numbers of body(), which has them at rest. tip: the point has stayed back [to his left, to the front] in meters. hung: the two angles of the tip, from hung(). It runs for each picture. */
export const swinging = parts => {
  const at = Float32Array.from(parts.flatMap(c => c.rows.flat(2))), to = Float32Array.from(parts.flatMap(c => c.looks.flat(2))), rows = parts.flatMap(c => c.rows.map((r, i) => [c.by[i], r.length])), goes = at.map((_, i) => soft(at[i - i % 3 + 1])), [F, , f] = FALL, [A, , a] = ACROSS, [X, Y, Z] = HINGE;
  return (p, q, [side, ahead], [out, along]) => {
    const low = .35 * Math.hypot(side, ahead); let n = 0; for (const [b, many] of rows) {
      const end = n + 3 * many; if (!b) { for (; n < end; n += 3) { const k = goes[n]; p[n] = at[n] + side * k; p[n + 1] = at[n + 1] - low * k; p[n + 2] = at[n + 2] + ahead * k; } continue; }
      const more = Math.max(0, b - 1), turns = v => (b - more) * v + more * .5 * Math.tanh(2 * v) /* the end goes a little farther than the fold */, c = Math.cos(turns(out)), s = Math.sin(turns(out)), e = Math.cos(turns(along)), h = Math.sin(turns(along)), g = c * F - s * h * A, k = c * f - s * h * a, l = c * h * A + s * F, m = c * h * a + s * f;
      const xx = F * g + A * e * A, xy = -F * s * e - A * h, xz = F * k + A * e * a, yy = c * e, zx = f * g + a * e * A, zy = -f * s * e - a * h, zz = f * k + a * e * a; // along the fold first, and then away from the hat
      for (; n < end; n += 3) { const x = at[n] - X, y = at[n + 1] - Y, z = at[n + 2] - Z, u = to[n], v = to[n + 1], w = to[n + 2]; p[n] = X + side + xx * x + xy * y + xz * z; p[n + 1] = Y - low + l * x + yy * y + m * z; p[n + 2] = Z + ahead + zx * x + zy * y + zz * z; q[n] = xx * u + xy * v + xz * w; q[n + 1] = l * u + yy * v + m * w; q[n + 2] = zx * u + zy * v + zz * w; }
    }
  };
};
