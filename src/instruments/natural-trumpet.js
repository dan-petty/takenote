// Long trumpet in D without valves. Overall size after a silver trumpet by J. W. Haas, about 1700 (Metropolitan Museum 54.32.1): 708 mm without the mouthpiece, 127 mm across the folds, bell 117 mm.
// The places of the joints and the ball, the bell and the mouthpiece are read from a side view of a trumpet in D of 1790 (Metropolitan Museum 89.4.1097, bell 117 mm). The block is as long as on a brass trumpet by Haas (Metropolitan Museum 89.4.2375) and on modern copies: 11 to 16 cm. Tassels: after a photo of a copy.
// The drawn tube is 218 cm long. Mouthpiece and bell make it sound like a plain tube of 234 cm, which is one half wave of D2.
import { M, shade } from '../core/materials.js';
import { hz, midi, partial, pipeLength, pretty } from '../core/music.js';
import { skin, smooth } from './build/shapes.js';
import { duct, flare, mm, sleeve, turned } from './build/trumpets.js';

export const meta = {
  id: 'natural-trumpet', name: 'Natural trumpet',
  caption: 'A long tube with two bends and nothing to press. The lips alone choose the note.',
  view: {},
};
// x: distance from the rim of the bell, negative toward the player. y: from the axis of the bell. z: to the front.
const UP = 69.8, MID = 385, R = 5.7, Y1 = -6, Y2 = -62.8, C1 = -42, C2 = -653, HEAD = -771, OPEN = -708, BLOCK = -430, HALF = 57;
const P = (x, y, z) => [mm(x + MID), mm(y + UP), mm(z)];
// The first bow must pass beside the bell, so the yards run away from the bell pipe toward the front end.
const SPLAY = [(40 - 13.5) / (C1 - C2), 40 / (C1 - C2)], Z = [x => 40 + (x - C1) * SPLAY[0], x => 40 + (x - C1) * SPLAY[1]];
/** Half a turn between two yards. from, to: [y, z, slope of z along the way]. */
const turnAt = (c, sign, [y0, z0, m0], [y1, z1, m1], n = 22) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = Math.PI * t, r = Math.abs(y1 - y0) / 2, s = 1 - t; return P(c + sign * r * Math.sin(a), y0 + (y1 - y0) * (1 - Math.cos(a)) / 2, z0 * s * s * (1 + 2 * t) + z1 * t * t * (3 - 2 * t) + Math.PI * r * (m0 * t * s * s - m1 * t * t * s)); });
const FIRST = [P(OPEN + 25, Y1, Z[0](OPEN + 25)), P(C1, Y1, Z[0](C1))], SECOND = [P(C1, Y2, Z[1](C1)), P(C2, Y2, Z[1](C2))];
const BOW = [turnAt(C1, 1, [Y1, 40, SPLAY[0]], [Y2, 40, -SPLAY[1]]), turnAt(C2, -1, [Y2, 0, -SPLAY[1]], [0, 0, 0])];
const BELL = flare([[0, 58.5], [1.5, 55.5], [4, 50.5], [8, 45], [13, 40], [20, 35], [30, 30.5], [48, 26.4], [71, 22], [99, 18.6], [128, 15], [185, 9.6], [242, 7], [300, 5.9], [360, R], [700, R]]);
const HORN = [653, 560, 460, 360, 320, 280, 242, 212, 185, 160, 140, 120, 100, 84, 70, 58, 48, 40, 33, 27, 22, 18, 14.5, 11.5, 9, 7, 5, 3.5, 2.2, 1.2, .5, 0];
const BASE = midi('D2'), COLUMN = Math.round(pipeLength(hz(BASE)) * 100);

export default k => {
  const { at, group, ring, tube, turn } = k, dark = shade(M.brass, -.3), old = shade(M.brass, -.1), red = M.felt, gold = M.gut;
  /** A turned piece on a yard, with x = 0 at the place x. The yards are not quite parallel to the x axis. */
  const on = (yard, x, node) => at(turn(node, 0, -Math.atan(SPLAY[yard]), 0), ...P(x, [Y1, Y2][yard], Z[yard](x)));
  /** A garnish: the sleeve that covers a joint, with rings and engraved lines near both ends. */
  const garnish = (w, r = 6.3) => { const end = [[0, r - .5], [0, r + .3], [.5, r + .7], [1.8, r + .7], [2.4, r], [3.4, r], [3.8, r + .4], [4.8, r + .4], [5.2, r], [7.4, r], [7.7, r - .25], [8, r]]; return turned(k, [...end, ...end.map(([x, q]) => [w - x, q]).reverse()], [[0, 5.2], [w, 5.2]], [0, 0, 0], M.brass, 24); };
  const straight = (a, b, r, more) => duct([a, [0, 1, 2].map(i => (a[i] + b[i]) / 2), b], mm(r), M.brass, { sides: 18, wall: mm(.5), inner: dark, ...more }), yard = (i, a, b) => straight(P(a, [Y1, Y2][i], Z[i](a)), P(b, [Y1, Y2][i], Z[i](b)), R);

  const mouth = turned(k, [[0, 12.4], [.7, 13.4], [1.8, 13.8], [3, 13.6], [3.6, 12.9], [8, 12.2], [12, 10.4], [15.5, 7.6], [17.6, 5.2], [19, 5.2], [19.4, 6.2], [21, 6.2], [21.4, 5], [23, 4.6], [24, 5.8], [26, 7.2], [27.6, 7.4], [29.2, 7.2], [31.2, 5.8], [32.2, 4.6], [33.6, 5], [34, 6], [35.4, 6], [35.8, 5.1], [37.4, 5.1], [37.8, 5.7], [38.8, 5.7], [39.2, 5], [64, 4.8], [88, 4.5]], [[0, 11.6], [.8, 9.8], [2.4, 9.3], [5, 8.6], [7.6, 7.1], [9.8, 4.6], [11, 2], [15, 1.9], [50, 3], [88, 4]], P(HEAD, Y1, Z[0](OPEN)), M.silver, 40);
  const receiver = group(on(0, OPEN, garnish(66)), on(0, OPEN, turned(k, [[0, 5.3], [66, 5.3]], [[0, 4.9], [66, 4.9]], [0, 0, 0], dark, 24)));
  const first = group(yard(0, OPEN + 30, -56), on(0, -106, garnish(53))), second = group(yard(1, -132, -615), on(1, -137, garnish(74)), on(1, -652, garnish(46)));
  // The bows go into the garnishes with thin ends. Each has a band with a ring, where a banner can hang.
  const elbow = (i, tails, way) => { const line = [tails[0], tails[1], ...BOW[i].slice(1, -1), tails[2], tails[3]], n = line.length, mid = BOW[i].slice(9, 14); return group(duct(line, j => mm(j < 2 || j > n - 3 ? 5.1 : R), M.brass, { sides: 22, wall: mm(.4), inner: dark }), duct(mid, j => mm([6.1, 6.7, 6.4, 6.7, 6.1][j]), old, { sides: 22 }), at(turn(ring(mm(4), mm(.75), M.brass, 20), Math.PI / 2), BOW[i][11][0] + way * mm(10), BOW[i][11][1], BOW[i][11][2])); };
  // A wire goes from the ring of the first bow, around the outside of the bow, through a small hole near the edge of the bell.
  const lap = (y, turns) => turns.map(a => [-13.6 + 7.6 * Math.cos(a * Math.PI / 4), y, 40 + 7.6 * Math.sin(a * Math.PI / 4)]), wire = tube([...lap(-38, [4, 3, 2, 1]), [-3.6, -33, 39.4], ...lap(-30, [1, 2, 3, 4]), [-23.4, -34, 37], [-21.2, -38, 40]].map(p => P(...p)), mm(.55), M.steel, 70, 6);
  const inside = (i, x) => P(x, [Y1, Y2][i], Z[i](x)), bows = [group(elbow(0, [inside(0, -76), inside(0, C1 - 6), inside(1, C1 - 6), inside(1, -86)], -1), wire), elbow(1, [inside(1, C2 + 24), inside(1, C2 + 2), P(C2 + 2, 0, 0), P(C2 + 14, 0, 0)], -1)];

  const horn = HORN.map(d => P(-d, 0, 0)), tail = HORN.length - 18, cuff = (x, w, r, hint = M.brass) => sleeve(k, x + MID, w, r, [mm(UP), 0], hint, .7);
  const bell = group(duct(horn, i => mm(BELL(HORN[i])), M.brass, { sides: 40, ends: false }), duct(horn.slice(tail), i => mm(BELL(HORN[tail + i]) - .45), dark, { sides: 40, ends: false }), turned(k, [[0, 5.8], [0, 6.5], [.6, 6.9], [2, 6.9], [2.6, 6.3], [18, 6.3], [18.6, 6.7], [20, 6.7], [20, 5.8]], [[0, 5.2], [20, 5.2]], P(-661, 0, 0), M.brass, 24));
  const globe = Array.from({ length: 19 }, (_, i) => { const a = -1.03 + 2.06 * i / 18; return [13.6 * Math.sin(a), 13.6 * Math.cos(a) * (Math.abs(i - 9) === 1 ? 1.04 : 1)]; });
  const knob = group(turned(k, globe, [[globe[0][0], 6.2], [globe.at(-1)[0], 6.2]], P(-325, 0, 0), M.brass, 36), cuff(-366, 29.5, 6.9), cuff(-313.5, 30, 7), cuff(-366, 4, 7.5, old), cuff(-287.5, 4, 7.6, old));
  // The garland: a sheet with a wavy edge around the end of the bell. Its front edge is folded over the rim. It has its rows where the bell has them, so the two never cross.
  const SLANT = Math.atan((BELL(8) - BELL(18)) / 10), wavy = a => 25 + 6 * Math.abs(Math.cos(4 * a)), rows = [...HORN.filter(d => d < 24).reverse(), wavy], sheet = lift => rows.map(row => Array.from({ length: 64 }, (_, j) => { const a = j / 32 * Math.PI, d = row === wavy ? wavy(a) : row, r = BELL(d) + lift; return P(-d, r * Math.cos(a), r * Math.sin(a)); })), out = sheet(.9), low = sheet(.1);
  const boss = a => { const o = k.revolve([[3.6, 0], [3.3, .8], [2.3, 1.6], [1.3, 1.8], [1.1, 2.5], [0, 2.9]].map(([q, h]) => [mm(q), mm(h)]), {}, M.brass, 14), r = BELL(13) + .5; o.geometry.rotateZ(SLANT); return at(turn(o, a, 0, 0), ...P(-13, r * Math.cos(a), r * Math.sin(a))); };
  const garland = group(skin(out, old, { around: true }), skin(low, dark, { around: true, flip: true }), skin([low.at(-1), out.at(-1)], old, { around: true }), at(turn(ring(mm(58.6), mm(1.3), M.brass, 60), 0, 0, Math.PI / 2), ...P(0, 0, 0)), at(turn(ring(mm(BELL(4) + 1.1), mm(.4), M.brass, 60), 0, 0, Math.PI / 2), ...P(-4, 0, 0)), Array.from({ length: 8 }, (_, i) => boss(i * Math.PI / 4)));

  // The block sits between the bell pipe (a) and the first yard (b). d points from one to the other, n is across.
  const zb = Z[0], dir = x => { const l = Math.hypot(zb(x), Y1); return [zb(x) / l, Y1 / l]; }, hollow = (x, z, y, s) => { const [dz, dy] = dir(x), round = Array.from({ length: 11 }, (_, i) => { const f = s * (i / 5 - 1) * 1.15, c = 5.9 * Math.cos(f) * s, q = 5.9 * Math.sin(f); return P(x, y + c * dy + q * dz, z + c * dz - q * dy); }); return [round[0], ...round, round.at(-1)]; };
  const block = skin([-HALF, 0, HALF].map(d => BLOCK + d).map(x => [...hollow(x, 0, 0, 1), ...hollow(x, zb(x), Y1, -1)]), M.pear, { around: true, ends: true });
  // The cord goes around both tubes. It begins in front and ends behind, and a tassel hangs at each end.
  const Q = 8.9, TURNS = 21, wound = Array.from({ length: TURNS * 16 + 9 }, (_, i) => { const x = BLOCK - HALF + 2.5 + i * (2 * HALF - 5) / (TURNS * 16 + 8), [u, v] = dir(x), j = (i + 4) % 16, f = (j % 8) / 7 * Math.PI - Math.PI / 2, s = j < 8 ? 1 : -1, c = Q * Math.cos(f) * s, q = Q * Math.sin(f) * s; return P(x, (s > 0 ? Y1 : 0) + c * v + q * u, (s > 0 ? zb(x) : 0) + c * u - q * v); });
  const ends = [[BLOCK - HALF, zb(BLOCK - HALF)], [BLOCK + HALF, 0]], cord = tube([P(ends[0][0], -34, ends[0][1] + 13), P(ends[0][0] + 1, -20, ends[0][1] + 10), ...wound, P(ends[1][0], -18, -9.6), P(ends[1][0] + 1, -34, -13)], mm(2.5), red, 760, 8);
  /** A tassel that hangs from a and lies on the table: s is its side, 1 in front and -1 behind. */
  const tassel = (x, z, s) => {
    const line = [[-34, 0], [-52, 9]].map(([y, w]) => P(x, y, z + s * w)), prof = [2.6, 5, 6, 5.6, 4.4, 4.9, 6, 6.6, 6.7, 6.2, 5.4];
    const head = duct(smooth(line, 10), i => mm(prof[i]), shade(red, -.12), { sides: 16 }), strand = j => { const rim = j < 17, a = j / (rim ? 17 : 9) * 2 * Math.PI, w = rim ? 1 : .45, c = Math.cos(a) * w, q = Math.sin(a) * w, up = Math.max(0, q), far = 47 + 4 * Math.sin(j * 2.4); return tube([P(x + 4.6 * c, -50 + 2 * q, z + s * (8.6 + 3.8 * q)), P(x + 6.6 * c, -58.5 + 3.4 * q, z + s * (17 + 3 * q)), P(x + 8 * c, -65.5 + 3.4 * up, z + s * (28 + 2 * q)), P(x + 10 * c, -UP + 1.4 + 3 * up, z + s * far)], mm(1.45), j % 3 ? red : gold, 9, 5); };
    return group(head, Array.from({ length: 26 }, (_, j) => strand(j)));
  };
  const tassels = group(tassel(ends[0][0], ends[0][1] + 13, 1), tassel(ends[1][0] + 1, -13, -1));

  const part = (name, note, node, explode, more) => ({ name, note, node, explode: explode.map(v => (Array.isArray(v) ? v.map(mm) : mm(v))), ...more });
  const parts = [
    part('Mouthpiece', 'A big round cup with a flat rim. The lips buzz against it.', mouth, [-62, 0, 0], { on: 'Receiver' }),
    part('Receiver', 'The strong sleeve that holds the mouthpiece.', receiver, [-46, 0, 0], { on: 'First yard' }),
    part('First yard', 'The first straight tube. It leads the air away from the player.', first, [0, 0, 60]),
    part('First bow', 'Turns the air around, back toward the player. A wire ties it to the bell.', bows[0], [58, 0, 60]),
    part('Second yard', 'The second straight tube, below the others.', second, [0, -40, 60]),
    part('Second bow', 'Turns the air around again, into the bell pipe.', bows[1], [-60, -40, 60]),
    part('Bell', 'A narrow pipe that opens into the flare. Pipe and flare are one part.', bell, [0, 60, -110]),
    part('Ball', 'A hollow ball around the bell pipe. It is there to look good.', knob, [-90, 0, 0], { on: 'Bell' }),
    part('Garland', 'A decorated band of metal around the thin edge of the bell.', garland, [70, 0, 0], { on: 'Bell' }),
    part('Wood block', 'Keeps the bell pipe and the first yard apart.', block, [0, 46, 0]),
    part('Cord', 'Ties the bell pipe and the first yard to the wood block.', cord, [0, 92, 0]),
    part('Tassels', 'They decorate the two ends of the cord.', tassels, [0, 0, 110]),
  ];

  const way = [['Mouthpiece', [P(HEAD + 3, Y1, Z[0](OPEN)), P(OPEN, Y1, Z[0](OPEN))]], ['Receiver', [P(OPEN, Y1, Z[0](OPEN)), P(OPEN + 25, Y1, Z[0](OPEN + 25))]], ['First yard', FIRST], ['First bow', BOW[0]], ['Second yard', SECOND], ['Second bow', BOW[1]], ['Bell', horn]];
  // The table of this trumpet is the harmonic series. The lips can bend the 11th and 13th partial by about a quarter tone, so each of them serves two keys.
  const cents = (n, note) => 1200 * Math.log2(n * hz(BASE) / hz(note)), nth = note => { const n = partial(note, BASE); return Math.abs(cents(n, note)) < 60 ? n : 0; }, order = n => `${n}${{ 2: 'nd', 3: 'rd' }[n] || 'th'}`;
  const waves = Array.from({ length: 17 }, (_, n) => (n ? way.map(([name, pts]) => ({ on: name, kind: 'closed', k: n, pts, dir: [0, 0, 1], size: mm(8) })) : []));
  const play = {
    low: midi('A3'), high: midi('D6'), middle: midi('D5'),
    wave: note => waves[nth(note)],
    say(note) {
      const n = nth(note);
      if (!n) { let a = note, b = note; while (!nth(a)) a--; while (!nth(b)) b++; return `This trumpet has no ${pretty(note)}. Its tube only gives whole partials: the ${order(nth(a))} is ${pretty(a)} and the ${order(nth(b))} is ${pretty(b)}, with nothing between them.`; }
      const off = Math.round(cents(n, note)); return `Nothing to press: the air column is always ${COLUMN} cm long. The lips pick its ${order(n)} partial${Math.abs(off) < 15 ? '.' : `, which is ${Math.abs(off)} hundredths of a half step too ${off < 0 ? 'low, so they must push it up' : 'high, so they must pull it down'}.`}`;
    },
  };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [mm(772), mm(130), mm(153)] }), { play });
};
