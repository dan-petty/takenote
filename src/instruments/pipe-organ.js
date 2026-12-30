// A small church organ of today in the English form of about 1800. Measures in millimeters.
// Sources of the measures: compass, stops, the bass of the flute in wood and the pedal of 16 feet after the organ for Yonago of Goetze and Gwynn, the form of the front after their photos (three round towers, two flats).
// Heights of the keyboards (913 and 975), of the bench (666) and the reach of the pedalboard (768) are measured in the drawing of a practice organ of Noack. build/organs.js names the sources of the scales.
// Two channels for each key, one for each keyboard, with sliders that choose between them: the "Zwillingslade" for small organs of de.wikipedia.org, Windlade. Pallets, rollers, the stop action (rod, trundle, rod, lever) and the overhang of the keyboards follow the
// figures in G. A. Audsley, The Art of Organ-Building (1905). Estimated: the scales of the wooden pipes, the bellows, the pump handle, the thickness of the boards.
import { hz, isBlack, midi } from '../core/music.js';
import { M, shade } from '../core/materials.js';
import { body, foot, stopped, tall, wide } from './build/organs.js';
import { keyboard } from './build/old-keys.js';
import { arc, curve, pipe, skin } from './build/shapes.js';
const { PI, asin, cos, max, min, sin, sqrt } = Math, mm = v => v / 1000, at3 = (...p) => p.map(mm), mix = (a, b, t) => a + (b - a) * t;
export const meta = {
  id: 'pipe-organ', name: 'Pipe organ',
  caption: 'A small church organ with two keyboards for the hands and one for the feet. Most of its pipes stand inside, behind the shining front.',
  view: { az: .56, pol: 1.2 },
};

// The compass: the hands have C2 to G6, the feet C1 to F2 in sound. The front has the pipes from C3 to F#5.
const PEDAL = midi('C1'), LOW = midi('C2'), FRONT = midi('C3'), INNER = midi('G5'), HIGH = midi('G6'), KEYS = Array.from({ length: HIGH - LOW + 1 }, (_, i) => i);
// Half the width of the case, its depth, the top of the cornice under the front pipes, the top of the chest, its valve seat and its lower side, the top of the niche with the keyboards.
const HALF = 830, BACK = -745, IMPOST = 1510, TOE = 1480, SEAT = 1342, BOX = 1255, TOP = 1250;
// The pipes of a tower stand on an arc around z = ARC. x, radius of the arc, upper end of the opening, the notes from the middle outward.
const ARC = 10, TOWERS = [{ x: 0, r: 118, top: 2950, base: 182, notes: [48, 49, 50, 51, 52] }, { x: -660, r: 94, top: 2640, base: 146, notes: [53, 55, 57, 59, 61] }, { x: 660, r: 94, top: 2640, base: 146, notes: [54, 56, 58, 60, 62] }];
const FLAT = [205, 490], NARROW = 4, front = n => wide(n, NARROW), long = n => tall(n, front(n));
const oak = shade(M.boxwood, .06), dark = shade(M.boxwood, -.12), tin = M.silver, lead = shade(M.silver, -.2), pine = M.spruce, deal = shade(M.spruce, -.16), gilt = M.gold;
/** The sides of a stopped wooden pipe, measured inside, and how long it is from the mouth to the stopper. */
const square = (n, low, w, deep, half) => { const s = 2 ** (-(n - low) / half), a = w * s, b = deep * s, d = 2 * sqrt(a * b / PI); return { a, b, l: stopped(n, mm(d)) * 1000 }; };
const flute = n => square(n, LOW, 72, 95, 18), bourdon = n => square(n, PEDAL, 110, 145, 19);

export default k => {
  const { T, group, at, box, cyl, extrude, many, turn, weld } = k;
  const slot = (x, y, z, w, h, d, hint) => at(box(mm(w), mm(h), mm(d), hint), mm(x), mm(y), mm(z)), board = (x0, x1, y0, y1, z0, z1, hint) => slot((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, hint);
  const plate = (pts, z0, z1, hint, holes = []) => at(extrude(pts.map(p => p.map(mm)), mm(z1 - z0), hint, holes.map(h => h.map(p => p.map(mm)))), 0, 0, mm((z0 + z1) / 2));
  const side = (pts, x0, x1, hint) => at(turn(extrude(pts.map(([z, y]) => [-mm(z), mm(y)]), mm(x1 - x0), hint), 0, PI / 2), mm((x0 + x1) / 2)); // an outline [z, y]
  const M4 = new T.Matrix4(), N4 = new T.Matrix4(), O = new T.Object3D();
  /** Equal pieces that move one by one. list: as in many(). rest(i, matrix) gives a piece its place, move(i, x, y, z) shifts it from there, tilt(i, y, z, a) turns it about a line along x. */
  function copies(geometry, list, hint) {
    const m = many(geometry, list, hint), rest = list.map((_, i) => { const q = new T.Matrix4(); m.getMatrixAt(i, q); return q; }), put = (i, by) => { m.setMatrixAt(i, by.multiply(rest[i])); m.instanceMatrix.needsUpdate = true; };
    m.rest = (i, q) => { rest[i].copy(q); put(i, M4.identity()); }; m.move = (i, x, y, z) => put(i, M4.makeTranslation(mm(x), mm(y), mm(z))); m.tilt = (i, y, z, a) => put(i, M4.makeTranslation(0, mm(y), mm(z)).multiply(N4.makeRotationX(a)).multiply(N4.makeTranslation(0, -mm(y), -mm(z)))); return m;
  }
  /** Thin laths. list: [[a, b], ...], each from a to b. */
  const laths = (list, w, t, hint) => { const m = copies(sleeve, list.map(() => [0, 0, 0]), hint), up = new T.Vector3(0, 1, 0), d = new T.Vector3(); list.forEach(([a, b], i) => { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); O.scale.set(mm(w), mm(d.length()), mm(t)); O.quaternion.setFromUnitVectors(up, d.normalize()); O.position.set(...at3(...a.map((v, j) => (v + b[j]) / 2))); O.updateMatrix(); m.rest(i, O.matrix.clone()); }); return m; };

  // The front pipes. A tower has the longest pipe in the middle. The feet of the others are longer, and some bodies too, so that the shades hide all tops.
  const places = [];
  for (const { x, r, top, notes } of TOWERS) { const l0 = long(notes[0]) * 1000, step = PI * .238; notes.forEach((n, i) => { const a = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * step * (x > 0 ? -1 : 1), l = long(n) * 1000, f = 225 + .55 * (l0 - l); places.push({ n, x: x + r * sin(a), z: ARC + r * cos(a), a, y: IMPOST + f, f, l: max(l, top - 130 - IMPOST - f) }); }); }
  const share = x => (Math.abs(x) - FLAT[0]) / (FLAT[1] - FLAT[0]), wave = t => t * t * (3 - 2 * t), sill = x => mix(1700, 1910, wave(share(x))), rail = x => mix(2545, 2385, wave(share(x)));
  for (const s of [-1, 1]) { const notes = Array.from({ length: 8 }, (_, i) => 63 + 2 * i + (s > 0 ? 1 : 0)), w = notes.map(n => front(n) * 1000 + 2), gap = (FLAT[1] - FLAT[0] - w.reduce((a, b) => a + b)) / 9; let x = FLAT[0]; notes.forEach((n, i) => { x += gap + w[i] / 2; const f = 185 - 7 * i, y = sill(x) + 4 + f; places.push({ n, x: s * x, z: -4, a: 0, y, f, l: long(n) * 1000 }); x += w[i] / 2; }); }
  const stand = Object.fromEntries(places.map(p => [p.n, p]));
  const unit = new T.BoxGeometry(1, 1, 1), sleeve = unit.clone(), card = new T.PlaneGeometry(1, 1); sleeve.setIndex([...unit.index.array].filter((_, i) => i < 12 || i > 23)); // a box without its ends
  const fronts = group(places.flatMap(({ n, x, y, z, a, f, l }) => { const d = front(n) + mm(2), put = o => at(turn(o, 0, a - PI / 2), mm(x), mm(y), mm(z)); const more = n < 63 ? { cols: 13, rows: 4 } : { cols: 9, rows: 3 }; return [put(weld(body(d, mm(l), tin, more), tin)), put(weld(foot(d, mm(f), mm(12), tin, { ...more, rows: 3 }), tin))]; }), many(card, places.map(({ n, x, y, z, a }) => { const d = front(n) + mm(2); return [mm(x) + d * .3 * sin(a), mm(y) + d * .096, mm(z) + d * .3 * cos(a), a, d * .66, d * .19, 1]; }), M.hollow));

  // The case. Its front comes off in one piece.
  const PROFILE = [[0, 1436], [10, 1436], [10, 1452], [28, 1472], [28, 1488], [42, 1494], [42, IMPOST], [-60, IMPOST]];
  /** A molding along a path. path(off): the points [x, z] of the path, moved outward by off. Each step of the profile is its own strip, so its edges are sharp. */
  const molding = (path, profile, hint) => weld(group(profile.slice(1).map((p, i) => skin([profile[i], p].map(([off, y]) => path(off).map(([x, z]) => at3(x, y, z))), hint))), hint);
  const bow = (x, r, n = 16) => arc([x, 0, ARC], r, PI, 0, n, [1, 0, 0], [0, 0, 1]).map(([u, , v]) => [u, v]);
  const cornice = molding(off => { const out = [[-HALF - off, -45], [-HALF - off, off], [-HALF - off, off]]; for (const { x, base } of [TOWERS[1], TOWERS[0], TOWERS[2]]) { const b = bow(x, base + off - 42), z = [b[0][0], off], e = [b.at(-1)[0], off]; out.push(z, z, ...b, e, e); } return [...out, [HALF + off, off], [HALF + off, off], [HALF + off, -45]]; }, PROFILE, dark);
  const crown = ({ x, base, top }, high) => { const r = base - 14, prof = [[-r + .01, top - 6], [16, top - 6], [16, top + 12], [5, top + 22], [5, top + high * .45], [16, top + high * .5], [40, top + high * .78], [40, top + high * .88], [52, top + high * .92], [52, top + high], [-r + .01, top + high]], path = off => [[x - r - off, -45], ...bow(x, r + off), [x + r + off, -45]]; return molding(path, prof, dark); };
  /** The carved shade in front of the tops: leaves that hang down, with holes. */
  const drop = (x, y, w, h, n = 4) => Array.from({ length: n * 2 }, (_, i) => { const t = i / n * PI; return [x + w * sin(t) * (.55 + .45 * cos(t)) * .8, y + h / 2 * cos(t)]; }).reverse();
  const leaf = (w, h) => [[-w / 2, 0], [-w / 2, -h * .52], ...curve([-w / 2, -h * .52], [[[-w * .34, -h * .5], [-w * .3, -h * .78], [0, -h]]], 4).slice(1), ...curve([0, -h], [[[w * .3, -h * .78], [w * .34, -h * .5], [w / 2, -h * .52]]], 4).slice(1), [w / 2, 0]];
  const towerShade = ({ x, base, top }) => { const r = base - 7, n = 7, w = 2 * r * sin(PI / 2 / n) + 1; return group(Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * PI / n; return at(turn(plate(leaf(w, 175), -5, 5, gilt, [drop(0, -118, w * .3, 60), drop(-w * .24, -56, w * .2, 48), drop(w * .24, -56, w * .2, 48)]), 0, a), mm(x + r * sin(a)), mm(top), mm(ARC + r * cos(a))); })); };
  const line = (f, s, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const x = mix(...FLAT, i / n); return [s * x, f(x)]; }), low = (x, s) => { const p = places.filter(q => q.n > 62 && q.x * s > 0).map(q => [Math.abs(q.x), q.y + q.l]); let i = 1; while (i < p.length - 1 && p[i][0] < x) i++; const [a, b] = [p[i - 1], p[i]]; return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
  const ogee = s => {
    // Running scrolls: each one starts on the last one and turns the other way.
    const curls = [[272, 1588, 42], [362, 1632, 58], [446, 1752, 46]], spiral = (c, from, way) => Array.from({ length: 17 }, (_, i) => { const t = i / 16, a = from + way * 1.5 * 2 * PI * t, q = c[2] * (1 - .84 * t); return at3(s * (c[0] + q * cos(a)), c[1] + q * sin(a), 3); }), toward = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
    const stems = [[...spiral(curls[0], toward(curls[0], curls[1]), 1).reverse(), ...spiral(curls[1], toward(curls[1], curls[0]), -1)], spiral(curls[2], toward(curls[2], curls[1]), 1)];
    return group(plate([[s * FLAT[0], IMPOST - 4], [s * FLAT[1], IMPOST - 4], ...line(sill, s).reverse()], -34, -2, oak), skin([[6, -46], [6, 16], [-8, 16]].map(([y, z]) => line(sill, s).map(([x, h]) => at3(x, h + y, z))), dark, { flip: s < 0 }),
      plate([...line(rail, s), ...line(x => rail(x) + 56, s).reverse()], -45, 0, oak), skin([[0, 0], [8, 36], [30, 36], [42, 48], [60, 48], [60, -45]].map(([y, z]) => line(rail, s).map(([x, h]) => at3(x, h + y, z))), dark, { flip: s > 0 }),
      plate([...line(q => low(q, s) - 6, s), ...line(q => rail(q) + 20, s).reverse()], 14, 18, shade(gilt, -.3)), Array.from({ length: 6 }, (_, i) => { const w = (FLAT[1] - FLAT[0]) / 6, x = FLAT[0] + (i + .5) * w, top = rail(x) + 24, h = top - low(x, s) + 26; return at(plate(leaf(w, h), 22, 32, gilt, [drop(0, -h * .66, w * .3, h * .34), drop(0, -h * .3, w * .24, h * .22)]), mm(s * x), mm(top), mm(27)); }),
      stems.map(p => k.tube(p, mm(4.5), gilt, p.length, 4)), curls.map(([x, y]) => at(turn(cyl(mm(13), mm(9), mm(9), gilt, 10), PI / 2), mm(s * x), mm(y), 0)));
  };
  /** A panel with a frame around it. */
  const panel = (x0, x1, y0, y1, z) => group(weld(group([[x0, x1, y0, y0 + 16], [x0, x1, y1 - 16, y1], [x0, x0 + 16, y0 + 16, y1 - 16], [x1 - 16, x1, y0 + 16, y1 - 16]].map(([a, b, c, d]) => board(a, b, c, d, z - 1, z + 11, dark))), dark), board(x0 + 46, x1 - 46, y0 + 46, y1 - 46, z - 1, z + 7, oak));
  const corbel = ({ x, base }) => { const rows = 7; return skin(Array.from({ length: rows }, (_, i) => { const t = i / (rows - 1), r = mix(base - 34, 16, t ** 1.7), y = mix(1437, 1296, t); return Array.from({ length: 31 }, (_, j) => { const a = PI * (1 - j / 30), q = r * (1 - .1 * Math.abs(sin(a * 6)) * sin(PI * min(1, .2 + t))); return at3(x + q * cos(a), y, q * sin(a)); }); }), gilt); };
  const NICHE = 560, both = f => [-1, 1].map(s => f((a, b) => (s < 0 ? [-b, -a] : [a, b]), s));
  const caseFront = group(both((x, s) => group(board(...x(NICHE, HALF), 0, 1437, -22, 0, oak), panel(...x(NICHE + 40, HALF - 30), 130, 780, 0), panel(...x(NICHE + 40, HALF - 30), 830, 1390, 0), board(...x(NICHE - 14, HALF + 14), 0, 96, -24, 16, dark), panel(...x(170, NICHE - 20), 1276, 1412, 0),
    board(...x(165, 205), IMPOST, 2950, -45, 0, oak), board(...x(490, 530), IMPOST, 2645, -45, 0, oak), board(...x(790, 830), IMPOST, 2645, -45, 0, oak), ogee(s), board(...x(NICHE, NICHE + 18), 0, TOP, -76, -22, oak), board(...x(424, NICHE), 893, TOP, -76, -60, oak), board(...x(424, 434), 893, TOP, -194, -76, oak))),
  board(-NICHE, NICHE, TOP, 1437, -22, 0, oak), board(-434, 434, TOP, TOP + 14, -194, -22, oak), board(-434, 434, 985, TOP, -194, -181, oak), board(-778, 778, TOP + 16, 1430, -66, -54, deal), board(-NICHE, NICHE, 250, 866, -60, -42, oak), [-1, 0, 1].map(i => panel(i * 366 - 165, i * 366 + 165, 300, 820, -42)), board(-NICHE, NICHE, 866, 893, -194, 60, dark),
  at(turn(group(board(-330, 330, 0, 235, -7, 7, oak), board(-330, 330, -4, 12, 7, 40, dark), board(-300, 300, 30, 215, 7, 12, dark)), -.24), 0, mm(1010), mm(-112)), cornice, TOWERS.map(t => [crown(t, t.x ? 155 : 170), board(t.x - (t.x ? 170 : 205), t.x + (t.x ? 170 : 205), t.top - 8, t.top + (t.x ? 150 : 145), -45, -32, oak), towerShade(t), corbel(t), at(cyl(mm(t.base - 2), mm(t.base - 2), mm(3), dark, 24), mm(t.x), mm(IMPOST - 2.6), mm(ARC))]).flat());
  // The dark inside between the front pipes. It goes away when the case opens.
  const night = group(board(-165, 165, IMPOST, 2950, -44, -40, M.hollow), board(-NICHE - 18, NICHE + 18, 120, 866, -95, -91, M.hollow), board(-NICHE - 18, NICHE + 18, 20, 120, -114, -111, M.hollow), both((x, s) => group(board(...x(530, 790), IMPOST, 2640, -44, -40, M.hollow), plate([...line(sill, s), ...line(q => rail(q) + 20, s).reverse()], -44, -40, M.hollow))));
  const roof = [[HALF, 2790], [FLAT[1], 2790], [FLAT[1], 2440], [FLAT[0], 2440], [FLAT[0], 3100]], sky = [...roof.map(([x, y]) => [-x, y]), ...[...roof].reverse()], wood = 18, inset = [[HALF - wood, 2790 - wood], [FLAT[1] + wood, 2790 - wood], [FLAT[1] + wood, 2440 - wood], [FLAT[0] - wood, 2440 - wood], [FLAT[0] - wood, 3100 - wood]], hollow = [[HALF - wood, 20], ...inset, ...[...inset].reverse().map(([x, y]) => [-x, y]), [wood - HALF, 20]];
  const caseBack = group(plate([[-HALF, 0], ...sky, [HALF, 0], [HALF - wood, 0], ...hollow, [wood - HALF, 0]].reverse(), BACK, -46, oak), plate(hollow, BACK, BACK + 14, deal), both((x, s) => group(board(...x(HALF, HALF + 14), 0, 96, BACK, -46, dark), molding(off => [[s * (HALF + off), s < 0 ? BACK : -46], [s * (HALF + off), s < 0 ? -46 : BACK]], PROFILE.slice(0, -1).concat([[-2, IMPOST]]), dark),
    [[130, 780], [830, 1390], [1560, 2700]].map(([a, b]) => at(turn(panel(-322, 322, a, b, 0), 0, s * PI / 2), s * mm(HALF), 0, mm(-395))))), board(HALF - 2, HALF + 3, 560, 720, -400, -340, M.hollow), board(-HALF + wood, HALF - wood, 0, 20, BACK, -46, deal));

  // The chest. The pipe of the low C stands on the left. Each key has two channels side by side, one for each keyboard, and those of the bass are wider.
  const WIDE = 40.8, SLIM = 17.5, ratio = (SLIM / WIDE) ** (1 / 55), cells = (() => { const w = KEYS.map(i => WIDE * ratio ** i), all = w.reduce((a, b) => a + b); let x = -all / 2; return w.map(q => { x += q; return { x: x - q / 2, w: q }; }); })(), END = cells[55].x + 16;
  const RANKS = [-120, -235, -365, -480], SHIFT = 6, lane = (c, m) => c.x + (m - .5) * c.w / 2, zig = (i, by) => (i % 2 ? by : -by), dots = (y, list, r) => many(new T.CircleGeometry(1, 5).rotateX(-PI / 2), list.map(([x, z]) => [mm(x), mm(y), mm(z), 0, mm(r)]), M.hollow), holes = RANKS.map(z => cells.map(c => [c.x, z]));
  const chest = group(board(-END, END, SEAT, 1432, -560, -70, M.maple), board(-END, END, 1432, 1442, -562, -68, shade(M.maple, -.1)), dots(1442.4, holes.flat().flatMap(([x, z]) => [[x - SHIFT, z], [x + SHIFT, z]]), 2.9), many(card, cells.flatMap(c => [0, 1].map(m => [mm(lane(c, m)), mm(1385), mm(-69), 0, mm(c.w / 2 - 4), mm(74), 1])), M.hollow), board(-END, END, BOX, BOX + 14, -470, -70, M.maple), board(-END, END, BOX + 14, SEAT, -470, -456, M.maple), both(x => board(...x(END - 16, END), BOX + 14, SEAT, -456, -70, M.maple)));
  // A slider has a hole for each pipe. In the middle it is over the wood between the two channels, so the row is silent. A little to the left it is over the channel of the upper keyboard, a little to the right over that of the lower one.
  // Three stops are out: the flute of the upper keyboard, the principal of the lower one, and the row of the pedal.
  const DRAWN = [1, 0, 0, -1], sliders = RANKS.map((z, i) => at(group(board(-END - 24, END + 24, 1443, 1451, z - 26, z + 26, shade(M.rosewood, .3)), dots(1451.4, holes[i], 2.9)), mm(DRAWN[i] * SHIFT)));
  const toes = group(RANKS.map(z => board(-END, END, 1452, TOE, z - 52, z + 52, shade(M.maple, .05))));
  // Rack boards hold the feet of the pipes. Lead tubes bring the wind to the front pipes, and to the long wooden ones at the back.
  const rackAt = (z, x0, r) => group(board(x0, END, TOE + 76, TOE + 86, z - 52, z + 52, deal), many(sleeve, [0, .33, .67, 1].flatMap(t => [-44, 44].map(q => [mm(mix(x0 + 8, END - 8, t)), mm(TOE + 38), mm(z + q), 0, mm(7), mm(76), mm(7)])), deal), dots(TOE + 86.4, r, 1));
  // Two rows of pallets: the front one is for the upper keyboard, the back one for the lower keyboard. They hang on their outer ends and open toward the middle. pull: where the tracker takes hold. drop: how far it goes down when the front of the key goes down by DIP.
  const DIP = 10, UPPER = { front: -50, pin: -520 }, LOWER = { front: 55, pin: -640 }, fall = (key, pull) => DIP * (pull - key.pin) / (key.front - key.pin), ROWS = [{ hinge: -86, end: -250, pull: -218, rod: -245, drop: fall(UPPER, -218) }, { hinge: -455, end: -276, pull: -306, rod: -279, drop: fall(LOWER, -306) }];
  const pallets = ROWS.map(({ hinge, end }, r) => { const z = (hinge + end) / 2, l = Math.abs(hinge - end), row = (y, h, hint, m = 3.4) => copies(unit, cells.map(c => [mm(lane(c, r)), mm(y), mm(z), 0, mm(c.w / 2 - m), mm(h), mm(l)]), hint); return [row(SEAT - 10.4, 14, M.pear), row(SEAT - 1.9, 3, M.skin, 2.4)]; });
  const springs = laths(ROWS.flatMap(({ hinge, end }, r) => cells.flatMap(c => { const x = lane(c, r); const tip = [x, SEAT - 52, mix(hinge, end, .2)]; return [[tip, [x, SEAT - 18, mix(hinge, end, .72)]], [tip, [x, BOX + 15, mix(hinge, end, .72)]]]; })), 2, 2, M.brass);

  // Keyboards: the keys hang from the trackers and turn about their far ends.
  const HAND = { low: LOW, high: HIGH, w: 23.5, sharp: 11, head: 48, cover: 3, deep: 16, short: { long: 82, high: 11 }, hints: { natural: M.ivory, sharp: M.ebony, wood: pine } };
  const manuals = [keyboard(k, { ...HAND, ...UPPER, back: -180, end: -535, y: 975 }), keyboard(k, { ...HAND, ...LOWER, back: -75, end: -655, y: 913 })];
  const cheek = [[62, 894], [62, 922], [46, 934], [-28, 936], [-42, 950], [-44, 986], [-58, 996], [-176, 996], [-176, 894]], keys = group(manuals.map(q => q.node), both(x => side(cheek, ...x(389, 423), oak)), board(-423, 423, 868, 908, 60.5, 74, oak), board(-388, 388, 936, 953, -72, -62, oak));
  // The roller board. Its front carries the rollers of the upper keyboard, its back those of the lower one. Rollers that do not meet share one height.
  /** Gives each piece { from, to } the lowest free row q, so that no two pieces of a row meet. Returns the number of rows. */
  const stack = list => { const rows = []; for (const r of list) { let q = 0; while ((rows[q] ||= []).some(o => o.from < r.to && r.from < o.to)) q++; rows[q].push(r); r.q = q; } return rows.length; };
  const ARM = 27, rollers = [0, 1].map(m => { const all = KEYS.map(i => { const a = manuals[m].list[i].tail, b = lane(cells[i], m); return { i, a, b, from: min(a, b) - 9, to: max(a, b) + 9 }; }).filter(r => Math.abs(r.a - r.b) > 12), middle = all.findIndex(r => r.b > r.a); stack([...all.slice(0, middle), ...all.slice(middle).reverse()]); for (const r of all) r.y = 1230 - r.q * 10; return all; });
  const byKey = rollers.map(all => Object.fromEntries(all.map(r => [r.i, r])));
  const rods = ROWS.map(({ rod }, m) => many(new T.CylinderGeometry(mm(3.6), mm(3.6), 1, 5, 1, true).rotateZ(PI / 2), rollers[m].map(r => [mm((r.a + r.b) / 2), mm(r.y), mm(rod), 0, mm(r.to - r.from - 6), 1, 1]), M.varnish)), arms = ROWS.map(({ rod, pull }, m) => copies(sleeve.clone().rotateX(PI / 2), rollers[m].flatMap(r => [r.a, r.b].map(x => [mm(x), mm(r.y), mm((rod + pull) / 2), 0, mm(3), mm(5), mm(ARM + 4)])), M.steel));
  const studs = many(sleeve.clone().rotateX(PI / 2), ROWS.flatMap(({ rod }, m) => rollers[m].flatMap(r => [r.from + 1, r.to - 1].map(x => [mm(x), mm(r.y), mm(m ? rod + 4 : rod - 4), 0, mm(4), mm(8.6), mm(16)]))), M.maple);
  const rollerBoard = group(board(-END, END, 1014, 1242, -268, -256, deal), rods, arms, studs), links = ROWS.map(({ pull }, m) => laths(KEYS.flatMap(i => { const r = byKey[m][i], a = manuals[m].list[i].tail, b = lane(cells[i], m), y0 = m ? 906 : 968, y1 = SEAT - 17; return r ? [[[a, y0, pull], [a, r.y, pull]], [[b, r.y, pull], [b, y1, pull]]] : [[[a, y0, pull], [b, y1, pull]], [[a, y0, pull], [b, y1, pull]]]; }), 7, 2.4, m ? pine : M.maple));
  // The pedals: 30 keys, 18 of them long. The heel end is the hinge.
  const FEET = Array.from({ length: 30 }, (_, i) => i), STEP = 63.5, HEEL = 708, naturals = FEET.filter(i => !isBlack(i)), footX = i => (isBlack(i) ? (naturals.indexOf(i - 1) + 1) * STEP : (naturals.indexOf(i) + .5) * STEP) - naturals.length * STEP / 2;
  const whites = FEET.filter(i => !isBlack(i)), blacks = FEET.filter(isBlack), stick = (list, y, h, w, z0, z1, hint) => copies(unit, list.map(i => [mm(footX(i)), mm(y + h / 2), mm((z0 + z1) / 2), 0, mm(w), mm(h), mm(z1 - z0)]), hint);
  const pedals = [[whites, stick(whites, 100, 32, 24, -80, HEEL, M.maple)], [blacks, stick(blacks, 88, 30, 20, -80, HEEL, deal)], [blacks, stick(blacks, 118.5, 52, 22, 20, 190, M.ebony)]], REACH = naturals.length * STEP / 2 + 14;
  const pedalboard = group(pedals.map(p => p[1]), both(x => side([[18, 20], [18, 150], [HEEL + 34, 150], [HEEL + 34, 20]], ...x(REACH, REACH + 26), oak)), board(-REACH, REACH, 20, 146, HEEL + 4, HEEL + 34, oak), board(-REACH, REACH, 20, 74, 330, 370, oak), board(-552, 552, 20, 70, -60, -30, oak));
  // Squares turn the way down of a pedal into a pull to the back, toward the pedal chest.
  const footPulls = laths(FEET.map(i => [[footX(i), 101, -105], [footX(i), 101, -758]]), 7, 2.4, pine), squares = copies(side([[-109, 74], [-64, 78], [-64, 86], [-98, 88], [-101, 106], [-110, 106]], -2, 2, M.maple).children[0].geometry.clone().rotateY(PI / 2), FEET.map(i => [mm(footX(i)), 0, 0]), M.maple);
  const benchSide = [[340, 0], [340, 40], ...curve([352, 60], [[[400, 170], [402, 300], [366, 420]], [[340, 500], [340, 560], [344, 640]]], 8), ...curve([636, 640], [[[640, 560], [640, 500], [614, 420]], [[578, 300], [580, 170], [628, 60]]], 8), [640, 40], [640, 0]];
  const bench = group(both(x => side(benchSide, ...x(634, 660), oak)), board(-690, 690, 640, 666, 326, 654, oak), board(-634, 634, 230, 300, 478, 502, oak));

  // The stop action. Left knobs give a row of pipes to the upper keyboard, right knobs to the lower one, and the top knob on the left opens the row of the pedal.
  // A rod turns a trundle, the trundle pulls a second rod to the side, and a lever at the end of the chest pushes the slider. out: how far a knob comes forward.
  const JAMB = 492, KNOB = 1214, KNOBS = 56, CROSS = 1120, OUT_X = 797, AXLE = 1360, ways = [{ trundle: -159, rod: -129, lever: -120, side: 1 }, { trundle: -175, rod: -205, lever: -214, side: -1 }, { trundle: -326, rod: -356, lever: -365, side: -1 }, { trundle: -419, rod: -449, lever: -460, side: -1 }];
  const stops = [-1, 1].flatMap(s => ways.map((w, r) => { const shift = -SHIFT * DRAWN[r] * (AXLE - CROSS) / (1447 - AXLE), a = asin(shift / 30) * w.side; return { ...w, s, shift, a, y: KNOB - KNOBS * (r + 1), x: s * (JAMB - w.side * 48), out: -w.side * s * 48 * sin(a) }; })), PEDALROD = 26;
  const heads = [...stops, { s: -1, y: KNOB, out: PEDALROD, trundle: -100 }], where = heads.map(q => [mm(q.s * JAMB), mm(q.y), mm(q.out - 26)]);
  const knobs = group(many(cyl(mm(17), mm(20), mm(16), M.ebony, 16).geometry.clone().rotateX(PI / 2), where, M.ebony), many(cyl(mm(8), mm(8), mm(36), M.ebony, 8).geometry.clone().rotateX(PI / 2).translate(0, 0, mm(-36)), where, M.ebony), many(cyl(mm(16), mm(16), mm(1.6), M.ivory, 16).geometry.clone().rotateX(PI / 2).translate(0, 0, mm(16)), where, M.ivory),
    many(unit, heads.map(q => { const z1 = q.out - 56, z0 = q.trundle + q.out; return [mm(q.s * JAMB), mm(q.y), mm((z0 + z1) / 2), 0, mm(9), mm(9), mm(z1 - z0)]; }), deal));
  const trundles = weld(group(stops.map(({ s, x, y, a, side: g, trundle }) => at(turn(group(slot(0, min(y, CROSS) - 14, 0, 13, Math.abs(y - CROSS) + 28, 13, M.maple), slot(g * s * 24, y - 9, 0, 54, 4, 9, M.maple), slot(0, CROSS + 5, g * 15, 9, 4, 36, M.maple)), 0, a), mm(x), 0, mm(trundle))), at(turn(group(slot(0, 96, 0, 13, KNOB - 82, 13, M.maple), slot(54, KNOB - 9, 0, 116, 4, 9, M.maple), slot(-14, 114, 0, 36, 4, 9, M.maple)), 0, -asin(PEDALROD / 108)), mm(-600), 0, mm(-100))), M.maple);
  const pushers = weld(group(stops.map(({ s, x, rod, shift }) => board(...[x, s * OUT_X].sort((p, q) => p - q).map(v => v + shift), CROSS - 4, CROSS + 4, rod - 3, rod + 3, deal)), board(-632, -624, 106, 113, -760, -102, deal)), deal);
  const levers = weld(group(stops.map(({ s, lever, shift }) => group(at(turn(group(slot(0, CROSS - 12 - AXLE, 0, 12, 1457 - CROSS + 12, 6, M.pear)), 0, 0, Math.atan(shift / (AXLE - CROSS))), mm(s * OUT_X), mm(AXLE), mm(lever)), board(...[s * (END + 1), s * OUT_X].sort((p, q) => p - q), AXLE - 9, AXLE + 9, lever + 4, lever + 12, M.iron)))), M.pear);

  // Pipes inside: all pipes of a rank are copies of one pipe in other sizes. The mouth looks to the front.
  const cylinder = (...p) => new T.CylinderGeometry(...p), shapes = [7, 10].map(n => [cylinder(.5, .5, 1, n, 1, true).translate(0, .5, 0), new T.CircleGeometry(.5, n).rotateX(-PI / 2), cylinder(.5, .16, 1, n, 1, true).translate(0, -.5, 0)]), mouthOf = cylinder(.51, .51, 1, 3, 1, true, -.72, 1.44).translate(0, .5, 0);
  /** list: [[x, y of the mouth, z, width, length], ...], f: the height of the feet. Thin pipes have fewer faces. */
  const round = (list, f, hint) => { const p = list.map(q => q.map(mm)); return [...shapes.flatMap(([tubeOf, lidOf, coneOf], big) => { const own = p.filter(q => (q[3] > .034) === !!big); return own.length ? [many(tubeOf, own.map(([x, y, z, d, l]) => [x, y, z, 0, d, l, d]), hint), many(lidOf, own.map(([x, y, z, d, l]) => [x, y + l - .002, z, 0, d * .97, 1, d * .97]), M.hollow), many(coneOf, own.map(([x, y, z, d]) => [x, y, z, 0, d, mm(f), d]), shade(hint, -.08))] : []; }), many(mouthOf, p.map(([x, y, z, d]) => [x, y, z, 0, d, d * .24, d]), M.hollow)]; };
  const IN = 120, octave = i => ({ d: wide(LOW + i + 12, 5) * 1000 + 1, l: tall(LOW + i + 12, wide(LOW + i + 12, 5)) * 1000 }), fifteenth = i => ({ d: wide(LOW + i + 24, 2) * 1000 + 1, l: tall(LOW + i + 24, wide(LOW + i + 24, 2)) * 1000 }), rank = (size, z, off, list = KEYS) => list.map(i => { const { d, l } = size(i); return [cells[i].x, TOE + IN, z + zig(i, off(d)), d, l]; });
  const treble = n => ({ n, x: cells[n - LOW].x, y: TOE + IN, z: RANKS[0], l: long(n) * 1000 }), metal = group(round(rank(octave, RANKS[1], d => d * .4), IN, lead), round(rank(fifteenth, RANKS[2], d => d * .3), IN, tin), round(KEYS.slice(INNER - LOW).map(i => { const { n, x, y, z, l } = treble(LOW + i); return [x, y, z, front(n) * 1000 + 1, l]; }), IN, tin));
  /** Stopped wooden pipes. list: [{ x, y, z, a, b, l, t }]: y is the height of the mouth, t the thickness of the wall. */
  const timber = (list, f, hint) => { const p = list.map(q => ({ ...q, w: q.a + 2 * q.t, d: q.b + 2 * q.t })), put = (g, get, h) => many(g, p.map(q => { const [x, y, z, w, hh, d] = get(q); return [mm(x), mm(y), mm(z), 0, mm(w), mm(hh), mm(d)]; }), h); return [put(unit, q => [q.x, q.y + (q.l + 34) / 2 - q.b * .3, q.z, q.w, q.l + 34 + q.b * .6, q.d], hint), put(new T.PlaneGeometry(1, 1), q => [q.x, q.y + q.a * .16, q.z + q.d / 2 + 1, q.a, q.a * .32, 1], M.hollow), put(unit, q => [q.x, q.y - q.b * .3, q.z + q.d / 2 + 3, q.w, q.b * .6, 8], shade(hint, -.14)), put(new T.CylinderGeometry(.5, .5, 1, 8), q => [q.x, q.y + q.l + 34 + q.a * .45, q.z, q.a * .3 + 5, q.a * .9, q.a * .3 + 5], shade(hint, -.2)), put(new T.CylinderGeometry(.5, .36, 1, 8, 1, true), q => [q.x, q.y - q.b * .6 - (f - q.b * .6) / 2, q.z, q.a * .28 + 8, f - q.b * .6, q.a * .28 + 8], shade(hint, -.1))]; };
  // The twelve longest ones stand lower, on a step at the back wall.
  const STEPY = 1120, bass = (() => { let x = -HALF + 34; return KEYS.slice(0, 12).map(i => { const q = flute(LOW + i), w = q.a + 20; x += w + 8; return { ...q, x: x - w / 2 - 8, y: STEPY + 110, z: -668, t: 10 }; }); })();
  const wooden = group(timber([...bass, ...KEYS.slice(12).map(i => { const q = flute(LOW + i), t = mix(7, 3.5, (i - 12) / 43); return { ...q, x: cells[i].x, y: TOE + IN, z: RANKS[3] + zig(i, (q.b + 2 * t) * .52), t }; })], IN - 10, pine), board(-HALF + 24, 300, STEPY - 40, STEPY, -730, -566, M.maple));
  const racks = group([[RANKS[0], INNER - LOW, i => [0, front(LOW + i) * 1000]], [RANKS[1], 0, i => { const { d } = octave(i); return [zig(i, d * .4), d]; }], [RANKS[2], 0, i => { const { d } = fifteenth(i); return [zig(i, d * .3), d]; }], [RANKS[3], 12, i => { const q = flute(LOW + i), t = mix(7, 3.5, (i - 12) / 43); return [zig(i, (q.b + 2 * t) * .52), (q.a * .28 + 8) * 1.06]; }]].map(([z, from, foot], r) => rackAt(z, cells[from].x - (r ? 28 : 16), KEYS.slice(from).map(i => { const [dz, d] = foot(i); return [cells[i].x, z + dz, d * (r < 3 ? .42 : .5)]; }))));
  const feeds = places.map(p => ({ x0: cells[p.n - LOW].x, x1: p.x, r: mix(9, 5, (p.n - FRONT) / 30), y: p.n < 63 ? IMPOST - 12 : sill(p.x) - 14 })); for (const f of feeds) { f.from = min(f.x0, f.x1) - 11; f.to = max(f.x0, f.x1) + 11; } stack([...feeds].sort((a, b) => a.to - a.from - b.to + b.from));
  const tubes = weld(group(feeds.map(({ x0, x1, r, y, q }) => { const h = 1522 + q * 18, e = Math.sign(x1 - x0) * min(12, Math.abs(x1 - x0) / 3); return pipe([[x0, TOE - 1, -120], [x0, h - 14, -120], [x0 + e, h, -92], [x1 - e, h, -92], [x1, h + 10 * Math.sign(y - h), -62], [x1, y - 12 * Math.sign(y - h), -62], [x1, y, -46]].map(p => at3(...p)), mm(r), lead, { sides: 5, ends: false }); }), bass.map((q, i) => pipe([[cells[i].x, TOE - 1, -480], [cells[i].x, TOE + 24, -480], [cells[i].x, TOE + 40, -500], [cells[i].x, TOE + 40, -566], [cells[i].x, TOE + 24, -585], [cells[i].x, STEPY - 1, -585]].map(p => at3(...p)), mm(9), lead, { sides: 5, ends: false }))), lead);
  // The pedal pipes stand behind the case in two rows.
  const deep = [0, 1].flatMap(r => { let x = -HALF + 20; return FEET.filter(i => i % 2 === r).map(i => { const q = bourdon(PEDAL + i), t = mix(14, 8, i / 29), w = q.a + 2 * t; x += w + 14; return { i, ...q, x: x - w / 2 - 14, y: 300, z: r ? -1040 : -835, t }; }); }).sort((a, b) => a.i - b.i);
  const basses = group(timber(deep, 130, deal), board(-HALF, HALF, 0, 170, -1140, -760, M.maple));

  // Wind: a feeder below, a fixed frame in the middle, the reservoir with its weights above.
  const BAND = [330, 430], X0 = -560, X1 = 590, Z0 = -640, Z1 = -100, OPEN = 220, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  const fold = (rows, hint) => weld(group(rows.slice(1).map((r, i) => group([0, 1, 2, 3].map(j => { const [a, b] = [rows[i], r], e = (j + 1) % 4; return skin([[a[j], a[e]], [b[j], b[e]]].map(q => q.map(p => at3(...p))), hint, { flip: true }); })))), hint);
  const ringOf = (y, in_, slope = () => 0) => [[X0 + in_, Z1 - in_], [X1 - in_, Z1 - in_], [X1 - in_, Z0 + in_], [X0 + in_, Z0 + in_]].map(([x, z]) => [x, y + slope(x), z]);
  const cloth = fold([[0, 4], [55, 46], [110, 4], [165, 46], [220, 4]].map(([y, q]) => ringOf(y, q)), M.skin), lid = group(board(X0, X1, 0, 24, Z0, Z1, pine), [-330, 15, 360].map(x => board(x - 90, x + 90, 24, 74, cz - 80, cz + 80, M.iron))), reservoir = group(at(cloth, 0, mm(BAND[1]), 0), lid);
  const DEPTH = 170, wedge = fold([[0, 4], [.25, 40], [.5, 4], [.75, 40], [1, 4]].map(([t, q]) => ringOf(0, q, x => -t * DEPTH * (x - X0) / (X1 - X0))), M.skin), flap = group(board(X0, X1 + 80, -20, 0, cz - 40, cz + 40, dark), board(X0, X1, -18, 0, Z0, Z1, pine));
  const bellows = group(reservoir, board(X0, X1, ...BAND, Z0, Z1, dark), at(wedge, 0, mm(BAND[0]), 0), flap, both((x, s) => [Z0 + 40, Z1 - 40].map(z => board(...(s < 0 ? [X0 - 18, X0 + 10] : [X1 - 36, X1]), 0, BAND[0], z - 25, z + 25, dark))).flat());
  const PIN = [842, 640], INSIDE = 200, OUT = 640, pole = group(side([[-20, -16], [-20, 16], [20, 16], [20, -16]], -INSIDE, OUT - 150, oak), at(turn(cyl(mm(17), mm(15), mm(170), M.varnish, 20), 0, 0, -PI / 2), mm(OUT - 160)), slot(0, -30, 0, 26, 60, 48, M.iron)), rod = laths([[[0, 0, 0], [0, 370, 0]]], 14, 14, pine);
  pole.position.set(...at3(...PIN, cz)); const handle = group(pole, rod, board(HALF + 1, HALF + 34, 600, 624, cz - 50, cz + 50, M.iron));
  const trunk = group(board(640, 770, 30, SEAT - 3, -562, -470.5, pine), board(X1, 640, BAND[0] + 12, BAND[1] - 12, -556, -480, pine), board(645, 765, 40, 150, -760, -562, pine));

  const part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more }), off = (...p) => at3(...p);
  const parts = [
    part('Front pipes', 'Pipes of tin and lead. They look good, and they sound.', fronts, off(0, 0, 2550)),
    part('Case', 'Holds all the parts, and sends the sound out to the front.', caseFront, off(0, 0, 1750)),
    part('Case back', '', caseBack, off(0, 0, -1300), { call: false }),
    part('Metal pipes', 'Rows of smaller pipes. They add higher notes to the same key.', metal, off(0, 750, 0)),
    part('Wooden pipes', 'Square pipes with a stopper in the top. They sound soft and deep.', wooden, off(0, 1150, -300)),
    part('Pedal pipes', 'The deepest notes, for the feet.', basses, off(-1700, 0, -800)),
    part('Toe boards', '', group(toes, racks, tubes), off(0, 520, 0), { call: false }),
    part('Sliders', 'Strips with holes. One slider opens or shuts one whole row of pipes.', group(sliders), off(0, 330, 0)),
    part('Windchest', 'It has two channels for each key, one for each keyboard.', chest, [0, 0, 0]),
    part('Pallets', 'Long valves under the channels. Each key opens one.', group(pallets.flat(), springs), off(0, -230, 300)),
    part('Roller board', 'Its rods turn, and carry the pull sideways to the right pipe.', rollerBoard, off(0, -420, 0)),
    part('Trackers', 'Thin strips of wood from the keys to the valves.', group(links), off(0, -420, 330)),
    part('Keyboards', 'Two rows of keys for the hands. Each can play other rows of pipes.', keys, off(0, 0, 2500)),
    part('Stop knobs', 'Pull a knob, and its row of pipes joins in.', knobs, off(0, 0, 2200)),
    part('Stop action', 'Rods, rollers and levers. They turn the pull at a knob into a push on a slider.', group(trundles, pushers, levers), off(0, -1350, 280)),
    part('Pedalboard', 'A keyboard for the feet. Its trackers run back along the floor.', group(pedalboard, footPulls, squares), off(0, 0, 2300)),
    part('Bench', '', bench, off(1650, 0, 1500), { call: false }),
    part('Bellows', 'Store the wind. The weights on top keep its pressure even.', bellows, off(1500, 0, 0)),
    part('Pump handle', 'A helper moves it up and down to fill the bellows.', handle, off(1750, 0, 0)),
    part('Wind trunk', 'Leads the wind from the bellows to the chests.', trunk, off(150, 0, 0)),
  ];
  parts.filter(p => p.call !== false).forEach((p, i) => { p.n = i + 1; }); for (const [a, b] of [['Case back', 'Case'], ['Toe boards', 'Windchest'], ['Bench', 'Pedalboard']]) parts.find(p => p.name === a).n = parts.find(p => p.name === b).n; caseFront.add(night); parts[1].bend = t => { night.visible = t < .02; };

  /** Moves all that hangs on a key of the hands. on: from 0 to 1. */
  function hand(m, i, on) {
    const { pull, rod: turnAt, hinge, end, drop: way } = ROWS[m], y = -on * way, r = byKey[m][i], q = rollers[m].indexOf(r); manuals[m].press(LOW + i, on * DIP); links[m].move(2 * i, 0, y, 0); links[m].move(2 * i + 1, 0, y, 0);
    if (r) for (const j of [2 * q, 2 * q + 1]) arms[m].tilt(j, r.y, turnAt, (pull > turnAt ? 1 : -1) * on * way / ARM); for (const p of pallets[m]) p.tilt(i, SEAT, hinge, Math.sign(end - hinge) * on * way / Math.abs(pull - hinge));
  }
  function feet(i, on) { for (const [list, m] of pedals) { const j = list.indexOf(i); if (j > -1) m.tilt(j, 90, HEEL, -on * .02); } footPulls.move(i, 0, 0, on * 8); squares.tilt(i, 80, -104, on * .36); }
  /** The state of the wind. pump: the place of the handle from 0 (up) to 1 (down). full: the height of the reservoir. */
  function wind(pump, full) {
    const gap = mix(1, .18, pump), lift = OPEN * full; cloth.scale.y = lift / OPEN; lid.position.y = mm(BAND[1] + lift); wedge.scale.y = gap; const a = -Math.atan(DEPTH * gap / (X1 - X0)); flap.rotation.z = a; flap.position.set(mm(X0) * (1 - cos(a)), mm(BAND[0]) - mm(X0) * sin(a), 0);
    const x = PIN[0] - INSIDE, low = BAND[0] - DEPTH * gap * (x - X0) / (X1 - X0), high = low + 370, tilt = asin((PIN[1] - high) / INSIDE); pole.rotation.z = tilt; rod.position.set(...at3(x, low, cz));
  }
  let last = null; const move = (n, on) => (n < LOW ? feet(n - PEDAL, on) : hand(n < FRONT ? 0 : 1, n - LOW, on));
  const play = {
    low: PEDAL, high: HIGH, middle: midi('C4'),
    act(note, t = 0) {
      if (last != null && last !== note) move(last, 0); last = note; if (note != null) move(note, min(1, t / .09));
      const beat = note == null ? .25 : .5 - .5 * cos(2 * PI * (t / 3.2 + 1 / 6)); wind(beat, note == null ? .9 : .84 + .1 * sin(2 * PI * (t / 3.2 + .05)));
    },
    wave(n) {
      if (n < FRONT) { const q = n < LOW ? deep[n - PEDAL] : bass[n - LOW]; return [{ on: n < LOW ? 'Pedal pipes' : 'Wooden pipes', one: true, kind: 'closed', k: 1, pts: [at3(q.x, q.y + q.l, q.z), at3(q.x, q.y, q.z)], dir: [1, 0, 0], size: mm(q.a * .6) }]; }
      const q = n < INNER ? { ...stand[n], l: long(n) * 1000 } : treble(n), d = front(n); return [{ on: n < INNER ? 'Front pipes' : 'Metal pipes', one: true, kind: 'open', k: 1, pts: [at3(q.x, q.y, q.z), at3(q.x, q.y + q.l, q.z)], dir: [cos(q.a || 0), 0, -sin(q.a || 0)], size: d * .6 }];
    },
    say(n) {
      const size = v => (v >= 1000 ? `${(v / 1000).toFixed(1)} m` : v >= 100 ? `${Math.round(v / 10)} cm` : `${(v / 10).toFixed(1)} cm`), as = q => `Its stopper sends the wave back, so ${size(q.l)} of air sound as deep as an open pipe of twice the length.`;
      if (n < LOW) return `The foot plays this note on a wooden pipe behind the case. ${as(deep[n - PEDAL])}`; if (n < FRONT) return `This is a wooden pipe at the back of the case. ${as(bass[n - LOW])}`;
      const l = long(n) * 1000, over = n < INNER ? stand[n].l - l : 0; return `This pipe stands ${n >= INNER ? 'inside, on the windchest' : n < 53 ? 'in the middle tower' : n < 63 ? 'in a side tower' : 'in a flat field of the front'}. Its air is ${size(l)} long and swings ${Math.round(hz(n))} times in a second.${over > 5 ? ' The metal goes higher, only for the look.' : ''}`;
    },
  };
  play.act(null);
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: at3(2 * HALF + 90, 3120, 1910) }), { play });
};
