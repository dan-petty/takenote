// Five string banjo with a resonator, the kind for bluegrass: string 667 mm (26.25 inches, en.wikipedia.org/wiki/Banjo), 22 frets, a head of 11 inches, a shell 3/4 inch thick, a cast tone ring with a flat head, 24 hooks and two rods (frets.com, Frank Ford).
// The place of the bridge, the width of the resonator and the shapes of hoop, hooks, flange, armrest, tailpiece, bridge, pegs and head follow the photos on these pages, with the string and the head as the scale. Heights inside the pot, the profile of the tone ring and the neck are estimated.
import { M } from '../core/materials.js';
import { head as swing, midi } from '../core/music.js';
import { flat, fretAt, hands, mm, neck as neckOf, playing, sideOf, strand, wires } from './build/plucked.js';
import { skin } from './build/shapes.js';

export const meta = {
  id: 'banjo', name: 'Banjo',
  caption: 'A five string banjo in its parts. Press a key or a letter: the finger stops a string, and the string shakes the bridge and the drum head.',
};
// The strings from left to right. The first one is the short fifth string, which begins at the fifth fret.
const OPEN = ['G4', 'D3', 'G3', 'B3', 'D4'].map(midi), S = 667, FRETS = 22, C = 146, BRIDGE = 188, NUT = BRIDGE - S, FACE = 106.2, SKIN = 95, HOOKS = 24;
// Half of the head of the neck: [half width, along].
const HEAD = [[16.2, 0], [17, 5], [22, 11], [27.5, 19], [30, 30], [28, 42], [22, 51], [18.6, 61], [20, 72], [25.5, 79], [28, 87], [25.5, 95], [19.5, 98], [20.5, 105], [18, 112], [10, 117], [6, 122], [0, 124]];

export default k => {
  const { group, at, turn, box, cyl, ball, bar, extrude, many, revolve } = k, yF = mm(FACE), nut = mm(NUT), zC = mm(C), zB = mm(BRIDGE), fretZ = n => nut + mm(fretAt(S, n)), five = fretZ(5);
  const mms = pts => pts.map(p => p.map(mm)), pol = (a, r, y) => [mm(r) * Math.cos(a), mm(y), zC + mm(r) * Math.sin(a)], sweep = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));
  // A ring around the middle of the pot. gap: half of the angle that is open for the neck.
  const around = (pts, hint, gap = 0) => { const o = revolve(mms(pts), { open: 2 * gap, start: Math.PI - gap }, hint, 96); if (gap) o.children[1].userData = { ...hint }; return at(o, 0, 0, zC); };

  // The pot, from below: resonator, flange, shell, tone ring, head, hoop, hooks.
  const wood = M.varnish, cut = .09, backY = r => 9 * (r / 171) ** 2.6, inlay = r => around([[r, backY(r) - .5], [r + 3, backY(r + 3) - .5], [r + 3, backY(r + 3) + 1], [r, backY(r) + 1]], M.ivory);
  const step = 2 * Math.PI / HOOKS, front = -Math.PI / 2, wallTop = [[front - cut, 36], [front - cut, 54], ...sweep(front - cut, front + cut - 2 * Math.PI, 96, a => [a, 54]), [front + cut - 2 * Math.PI, 36], [front - cut - 2 * Math.PI, 36]], wall = skin(wallTop.map(([a, y]) => [[164.5, 13], [171, 13], [171, y], [164.5, y]].flatMap(([r, h]) => [pol(a, r, h), pol(a, r, h)])), wood, { around: true });
  const resonator = group(around([...sweep(0, 1, 9, t => [171 * t, backY(171 * t)]), [171, 13], [164.5, 13], ...sweep(1, 0, 6, t => [158 * t, backY(158 * t) + 4.6])], wood), wall, around([[170.5, 49], [172.2, 49], [172.2, 54.5], [167, 54.5], [167, 53.8], [170.5, 53.8]], M.ivory, cut), around([[170, 8.6], [172.2, 10], [172.2, 14.5], [170, 14.5]], M.ivory), [118, 150].map(inlay));
  const edge = r => Math.asin(17.5 / r), arcOf = (r, a, b, n) => sweep(a, b, n, t => pol(t, r, 0)).map(([x, , z]) => [x, z]), screws = [3, 9, 15, 21], slots = Array.from({ length: HOOKS - 1 }, (_, j) => j + 1).filter(j => !screws.includes(j));
  const flange = group(flat(k, [...arcOf(169, front + edge(169), front + 2 * Math.PI - edge(169), 96), ...arcOf(140, front + 2 * Math.PI - edge(140), front + edge(140), 96)], mm(2.5), mm(54.2), M.nickel, slots.map(j => { const a = front + j * step; return [...arcOf(163, a - .098, a + .098, 6), ...arcOf(152.5, a + .09, a - .09, 6)]; })), screws.map(j => { const [x, , z] = pol(front + j * step, 157, 0); return group(at(cyl(mm(6), mm(6), mm(4.5), M.nickel, 14), x, mm(56.7), z), at(cyl(mm(2), mm(2), mm(18), M.steel, 8), x, mm(43), z)); }));
  const shell = around([[120.5, 22], [139.5, 22], [139.5, 69.4], [135.4, 69.4], [135.4, 76], [120.5, 76]], M.maple), tone = around([[139.6, 69.6], [139.6, 91.5], [138.6, 93.8], [136.4, 94.6], [133.5, 93.6], [126, 89.6], [119.6, 87.4], [118.8, 85.4], [120.2, 83.8], [127, 85], [133.4, 85.6], [133.8, 76.2], [135.6, 76.2], [135.6, 69.6]], M.bronze);
  // The film goes over the tone ring and down to a ring of metal, on which the hoop presses.
  const RADII = [.01, 16, 32, 48, 64, 80, 96, 112, 124, 135], film = skin([...RADII.map(r => [r, SKIN]), [138.6, 94.7], [140.4, 93.4], [141.4, 91], [141.7, 86], [141.7, 77]].map(([r, y]) => sweep(0, 2 * Math.PI, 72, a => pol(a, r, y)).slice(0, -1)), M.white, { around: true }), head = group(film, around([[140.6, 73.6], [144.6, 73.6], [144.6, 78], [140.6, 78]], M.nickel));
  const hoop = around([[142.2, 78.2], [146.4, 78.2], [146.4, 97], [144.6, 97], [142.2, 95.4]], M.nickel), where = Array.from({ length: HOOKS }, (_, j) => [0, 0, zC, -(front + (j + .5) * step)]), hook = [[148.6, 44], [148.6, 97], [147.9, 98.4], [146, 99], [144.2, 98.6], [143.6, 97.2]].map(([r, y]) => [mm(r), mm(y), 0]);
  const nutOf = cyl(mm(4), mm(4), mm(13), {}, 6); nutOf.geometry.translate(mm(148.6), mm(40.5), 0); const hooks = group(many(strand(k, hook, mm(1.7), {}, 8), where, M.steel), many(nutOf, where, M.nickel));
  const rod = (x, y) => group(bar([mm(x), mm(y), mm(25.8)], [mm(x), mm(y), mm(266)], mm(4), M.steel, 14), [[27.5, 35.5], [50, 57], [256.5, 264.5]].map(([a, b]) => bar([mm(x), mm(y), mm(a)], [mm(x), mm(y), mm(b)], mm(6.8), M.nickel, 6)), y < 50 && bar([mm(x), mm(y), mm(286)], [mm(x), mm(y), mm(293)], mm(6.8), M.nickel, 6)), rods = group(rod(0, 62), rod(0, 34));

  // Neck: it is wider from the fifth fret on, where the short string begins. L and R: how far it goes to the left and to the right.
  const ease = t => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q); }, along = z => (z - nut) / -nut, L = z => mm(16.2 + .9 * Math.min(1, along(z) * 2.5) + 8.7 * ease((z - five + mm(48)) / mm(32)) + .8 * along(z)), R = z => mm(16.2 + 8 * along(z)), thick = mm(5), yN = yF - thick, tilt = .24, start = nut - mm(4.8);
  const lean = (...o) => at(turn(group(...o), -tilt, 0, 0), 0, yN + mm(2), start), H = (x, u, v) => [x, yN + mm(2) - u * Math.sin(tilt) + v * Math.cos(tilt), start - u * Math.cos(tilt) - v * Math.sin(tilt)], crownSide = sideOf(HEAD, 56).map(([x, u]) => [x, -u]), crown = [...crownSide, ...crownSide.map(([x, z]) => [-x, z]).reverse()];
  const neck = group(neckOf(k, 48, t => { const z = start + (-mm(.4) - start) * t ** .8, heel = ease((z + mm(118)) / mm(88)), w = (L(z) + R(z)) / 2; return [w, mm(17 + 5 * along(z) + 36 * heel), yN, z, mm(13), (R(z) - L(z)) / 2, heel]; }, wood, 20), at(box(mm(24), mm(29), mm(10), wood), 0, mm(44), mm(2.6)), lean(flat(k, crown, mm(15), -mm(15), wood), flat(k, crown, mm(1.2), 0, M.ebony)));
  const rows = sweep(0, 1, 60, t => nut + (mm(4) - nut) * t), board = flat(k, [...rows.map(z => [R(z), z]), ...[...rows].reverse().map(z => [-L(z), z])], thick, yN, M.ebony), middle = z => (R(z) - L(z)) / 2, dots = many(cyl(mm(4), mm(4), mm(.4), {}, 4), [3, 5, 7, 10, 12, 15, 17, 19].map(n => { const z = (fretZ(n) + fretZ(n - 1)) / 2; return [n > 5 ? middle(z) : 0, yF, z, 0, n === 12 ? 1.5 : 1, 1, n === 12 ? 2.4 : 1.6]; }), M.pearl);
  const frets = wires(k, Array.from({ length: FRETS }, (_, i) => { const z = fretZ(i + 1), l = L(z - mm(1.2)); return [z, (l + R(z)) / 2, 0, (R(z) - l) / 2]; }), yF, M.nickel, mm(1.9), mm(.9));

  // Strings: place(i, t) goes from the nut, or from the fifth fret, to the bridge.
  const top = mm(SKIN + 16.9), place = (i, t) => { const z0 = i ? nut : five, x0 = i ? mm((i - 2.5) * 8.6) : -mm(20.8), z = z0 + (zB - z0) * t, y0 = yF + mm(1.3); return [x0 + (mm((i - 2) * 10.5) - x0) * t, y0 + (top - y0) * (z - nut) / (zB - nut), z]; };
  const nutPart = group(at(box(mm(32.4), mm(6.4), mm(4.6), M.ivory), 0, yN, nut - mm(2.4)), at(cyl(mm(2.2), mm(1.8), mm(2.1), M.ivory, 12), -mm(20.8), yF, five - mm(4)));
  // Pegs: they stand straight back from the head. Inside each one, small wheels turn around a middle wheel.
  const PEGS = [[-19.5, 30], [-17.5, 86], [17.5, 86], [19.5, 30]], peg = ([x, u], j) => { const knob = ball(mm(10.5), M.pearl, 20); knob.geometry.scale(1, .82, .42).rotateY(j * .9 + .4); return [[2.8, -15, 14, M.nickel, 14], [6.6, 1.2, 3.4, M.nickel, 20], [8, -29, -15, M.nickel, 24], [6.4, -31.5, -29, M.nickel, 20], [2.6, -38, -31, M.steel, 10]].map(([r, a, b, hint, seg]) => at(cyl(mm(r), mm(r), mm(b - a), hint, seg), mm(x), mm(a), -mm(u))).concat(at(knob, mm(x), -mm(42), -mm(u))); }, pegs = lean(PEGS.flatMap(peg));
  const side = five - mm(12), yP = yF - mm(4.6), out = -L(side), knob5 = ball(mm(10), M.pearl, 20); knob5.geometry.scale(.85, .42, 1); const fifth = group([[2.6, -8, 10, M.nickel, 14], [4.6, 8, 10, M.nickel, 18], [7.4, 10, 22, M.nickel, 24], [2.6, 22, 30, M.steel, 10]].map(([r, a, b, hint, seg]) => bar([out - mm(a), yP, side], [out - mm(b), yP, side], mm(r), hint, seg)), at(knob5, out - mm(35), yP, side));

  const PATH = [[237, 98.8, 17.5], [239, 101, 17.8], [262, 102.8, 16.5], [287, 104.4, 13], [293, 102.8, 9], [296, 98, 7.5], [296, 62, 7.5]], strip = skin(PATH.map(([z, y, w], i) => { const [a, b] = [PATH[Math.max(0, i - 1)], PATH[Math.min(PATH.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * 1.7, -(b[0] - a[0]) / l * 1.7]; return [[-w, 0], [w, 0], [w, 1], [-w, 1]].map(([x, s]) => [mm(x), mm(y + n[1] * s), mm(z + n[0] * s)]); }), M.nickel, { around: true, ends: true });
  const grip = i => [mm((i - 2) * 4.8), mm(105.4), mm(283)], tailpiece = group(strip, OPEN.map((_, i) => at(ball(mm(1.9), M.nickel, 12), ...grip(i))), bar([0, mm(66), mm(285)], [0, mm(66), mm(300)], mm(4.2), M.nickel, 6));
  const gauge = [.3, .56, .42, .34, .3], posts = [null, 0, 1, 2, 3], string = i => { const r = mm(gauge[i]), hint = i === 1 ? M.silver : M.steel, c = place(i, 1), lip = [c[0] * .78, mm(101.3) + r, mm(239)], tail = [c, lip, grip(i)]; if (!i) return group(strand(k, [[out - mm(4.5), yP + mm(2.7), side], [out + mm(.6), yF + mm(.8), five - mm(9.5)], [-mm(20.8), yF + mm(2.4), five - mm(4)], place(0, 0), ...tail], r, hint), bar([out - mm(3.4), yP, side], [out - mm(6.4), yP, side], mm(3.3), hint, 12)); const [x, u] = PEGS[posts[i]].map(mm), a = place(i, 0); return group(strand(k, [H(x - Math.sign(x) * mm(3), u, mm(9.4)), [a[0], a[1] - mm(.7), nut - mm(4.8)], a, ...tail], r, hint), lean(at(cyl(mm(3.5), mm(3.5), mm(3.4), hint, 12), x, mm(7.8), -u))); }, strings = group(OPEN.map((_, i) => string(i)));
  const LEGS = [[-38, 0], [-31, 0], [-27, 5], [-18, 7.6], [-9, 5], [-5, 0], [5, 0], [9, 5], [18, 7.6], [27, 5], [31, 0], [38, 0], [37, 6], [31, 9], [27, 15], [-27, 15], [-31, 9], [-37, 6]], bridge = group(at(extrude(mms(LEGS), mm(4), M.maple), 0, mm(SKIN), zB), at(box(mm(54), mm(1.6), mm(2.4), M.ebony), 0, mm(SKIN + 15), zB));
  const REST = [[153.4, 91], [153, 98], [150, 103], [143, 106], [135, 107.2], [126.5, 106.8]], armrest = group(skin(sweep(1.82, 2.86, 24, a => { const w = Math.sin((a - 1.82) / 1.04 * Math.PI) ** .5; return [...REST.map(([r, y]) => [r, y]), ...[...REST].reverse().map(([r, y]) => [r - .6, y - 1.6])].map(([r, y]) => pol(a, r > 149 ? r : 149 - (149 - r) * (.25 + .75 * w), y)); }), M.nickel, { around: true, ends: true, flip: true }), [2.08, 2.6].map(a => strand(k, [pol(a, 152.6, 94), pol(a, 151.4, 80), pol(a, 151.2, 60)], mm(2), M.nickel, 8)));

  const h = hands(k, mm(5)), up = mm(52), away = -mm(80), part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more });
  const parts = [
    part('Head', 'A drum skin, 11 inches wide. Today it is a plastic film.', head, [0, up * 4.9, 0]),
    part('Tension hoop', 'A ring of brass that pulls the head down on all sides.', hoop, [0, up * 5.8, 0]),
    part('Hooks', `${HOOKS} hooks with nuts pull the hoop down.`, hooks, [0, up * 6.9, 0]),
    part('Tone ring', 'A heavy ring of cast metal under the edge of the head.', tone, [0, up * 3.9, 0]),
    part('Shell', 'The wooden ring of the drum.', shell, [0, up * 2.8, 0]),
    part('Flange', 'A metal plate that the hooks go through.', flange, [0, up * 1.6, 0]),
    part('Rods', 'Two rods hold the neck to the shell and set its angle.', rods, [0, up * 2.1, 0]),
    part('Resonator', 'A wooden bowl that sends the sound to the front.', resonator, [0, 0, 0]),
    part('Neck', 'It is wider from the fifth fret on, where the short string begins.', neck, [0, 0, away]),
    part('Fingerboard', 'Ebony with marks of pearl.', group(board, dots), [0, up * 1.2, away]),
    part('Frets', `${FRETS} bars of metal.`, frets, [0, up * 2.2, away]),
    part('Nut', 'Four strings begin here. The short string has its own small nut.', nutPart, [0, up * 3, away]),
    part('Pegs', 'They stand straight back from the head, with small wheels inside.', pegs, [0, -mm(20), away * 2.3]),
    part('Fifth peg', 'It sits in the side of the neck and tunes the short string.', fifth, [-mm(50), up * 3.4, away]),
    part('Bridge', 'Three thin feet of maple stand loose on the head.', bridge, [0, up * 7.6, 0]),
    part('Tailpiece', 'It holds the ends of the strings and presses them down.', tailpiece, [0, up * 6.3, mm(90)]),
    part('Armrest', 'It keeps the arm of the player off the head and the hoop.', armrest, [-mm(70), up * 6.4, mm(40)]),
    part('Strings', 'Steel. Four are long, and the fifth one is short.', group(strings, h.node), [0, up * 8.8, 0]),
  ];
  const P = film.geometry.attributes.position, form = RADII.flatMap(r => Array.from({ length: 72 }, () => swing(0, 1, r / 135, 0))), lift = swing(0, 1, (BRIDGE - C) / 135, 0), name = ['5th', '4th', '3rd', '2nd', '1st'];
  const base = playing({ open: OPEN, S, frets: FRETS, first: i => (i ? 0 : 5), order: [1, 2, 3, 4], choose: note => (note === OPEN[0] ? 0 : undefined), on: place, h, size: mm(17), lift: mm(4.4), at: .87, call: i => `${name[i]} string` });
  const act = (note, t = 0) => { base.act(note, t); const y = note == null ? 0 : -mm(3) * Math.sin(2 * Math.PI * 7 * t) * Math.exp(-t * 3); form.forEach((f, i) => P.setY(i, mm(SKIN) + y * f)); P.needsUpdate = true; bridge.position.y = y * lift; };
  const play = { ...base, act, low: midi('D3'), high: midi('C6'), middle: midi('G3'), say: note => (note === OPEN[0] ? `The short 5th string, open: its ${Math.round(S * 2 ** (-5 / 12))} mm swing 392 times in a second. The thumb plays it again and again.` : base.say(note)) };
  return Object.assign(k.assembly({ id: 'banjo', name: meta.name, parts, dims: [mm(344), top, mm(C + 171) - nut + mm(124)] }), { play });
};
