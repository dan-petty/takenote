// Small models of the electric instruments and their devices, for the stage, the field and the range. Each stands on y = 0 and shows its front to +z.
// All measures in this file are millimeters. real() turns the finished model into meters. A keyboard shows its keys to +z, so the hold turns it to the player.
import { at, ball, bar, box, cyl, extrude, group, many, revolve, slab, T, tube, turn, washer, weld } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { midi } from '../../core/music.js';
import { flow, oval, real } from '../build/electric.js';
import { plan } from '../build/old-keys.js';
import { arc, skin } from '../build/shapes.js';

const RIGHT = 0, LEFT = 1, TOP = 2, FRONT = 4, BACK = 5, HALF = Math.PI / 2, CORNERS = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
/** A box with only some of its faces, for the many small things in a row: nobody sees the others. */
const faces = (w, h, d, ...list) => { const g = new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), ix = [...g.index.array]; g.setIndex(list.flatMap(f => ix.slice(f * 6, f * 6 + 6))); return g; };
/** A side view [[z, y], ...] as a body of the width w. */
const side = (pts, w, hint) => { const m = extrude(pts.map(([z, y]) => [-z, y]), w, hint); m.geometry.rotateY(HALF); return m; };
const block = (w, h, d, hint, x, y, z) => at(box(w, h, d, hint), x, y, z);
/** Straight legs or rods from a to b. */
const rods = (list, r, hint, sides = 6) => weld(group(list.map(([a, b]) => bar(a, b, r, hint, sides))), hint);
const steps = (n, d, from = -(n - 1) * d / 2) => Array.from({ length: n }, (_, i) => from + i * d);
/** A round thing that looks to +z: a knob, a lamp or a speaker. */
const dial = (r, h, sides = 10) => cyl(r, r * .86, h, {}, sides).geometry.rotateX(HALF);
/** A keyboard. y: the top of the natural keys, z: their front edge, x: the middle. swap: black naturals and white sharps. */
function keys(low, high, { x = 0, y, z, long = 140, swap = false, w = 23.5 }) {
  const list = plan({ low: midi(low), high: midi(high), w, sharp: 11 }), row = (g, black) => many(g, list.filter(q => q.black === black).map(q => [x + q.x, y, z]), black === swap ? M.ivory : M.ebony);
  return group(row(faces(w - .5, 20, long, TOP, FRONT).translate(0, -20, -long / 2), false), row(faces(12, 11, long * .64, TOP, FRONT, LEFT, RIGHT).translate(0, 0, -long * .68), true));
}
/** A foot pedal: a block with a plate that goes down. */
const pedal = (x, z, w) => group(block(w, 22, 210, M.iron, x, 0, z), at(turn(box(w * .7, 9, 190, M.steel), .16, 0, 0), x, 34, z));

// ---- Before the war

/** One console for the player, and one piece of the machine in the basement: two of its eight shafts. The whole machine weighed about 200 tons: a frame of 18 m with 145 rotors. */
function telharmonium() {
  const g = group(), wood = M.walnut, X = -760, W = 1400;
  g.add(block(W - 50, 640, 60, wood, X, 0, -555), many(side([[-590, 0], [-150, 0], [-90, 60], [-90, 600], [70, 640], [70, 790], [-60, 960], [-590, 960]], 50, {}), [-1, 1].map(s => [X + s * W / 2, 0, 0]), wood), block(W - 50, 60, 600, wood, X, 640, -250), block(W - 50, 260, 270, wood, X, 700, -455), block(W + 90, 30, 330, shade(wood, -.08), X, 960, -430), at(turn(box(900, 230, 14, wood), -.3, 0, 0), X, 990, -390));
  // Two manuals with two rows each. Black and white keys take turns without a gap, because each octave had more than twelve notes.
  const row = [0, 1, 2, 3].flatMap(r => steps(30, 42).map((x, i) => [X + x, 716 + r * 30 + (r > 1 ? 34 : 0), 40 - r * 78, (i + r) % 2])), key = faces(41, 24, 78, TOP, FRONT); for (const c of [0, 1]) g.add(many(key, row.filter(q => q[3] === c).map(([x, y, z]) => [x, y, z]), c ? M.ebony : M.ivory));
  g.add(many(box(80, 20, 330, {}), steps(9, 118).map(x => [X + x, 20, -330]), M.maple));
  // The frame of steel girders on feet of brick.
  const steel = shade(M.iron, .12), L = 1460, x0 = 790; g.add(many(box(300, 420, 300, {}), [-1, 1].flatMap(s => [-1, 1].map(q => [x0 + s * 540, 0, q * 650])), shade(M.copper, -.05)));
  for (const s of [-1, 1]) g.add(weld(group(block(L, 28, 200, {}, x0, 420, s * 650), block(L, 160, 60, {}, x0, 448, s * 650), block(L, 28, 200, {}, x0, 608, s * 650)), steel));
  // The teeth of a rotor pass the coils and make the current for one tone. Rods from beam to beam carry the coils.
  const place = [x0 - 355, x0 + 355], n = 11, tooth = Array.from({ length: n * 4 }, (_, i) => { const a = (i + .5) / (n * 4) * 2 * Math.PI, r = i % 4 < 2 ? 330 : 285; return [r * Math.cos(a), r * Math.sin(a)]; }), y = 800, rim = [-400, 0, 400];
  g.add(many(cyl(140, 140, 1700, {}, 14).geometry.rotateX(HALF).translate(0, 0, -850), place.map(x => [x, y, 0]), M.steel), many(extrude(tooth, 150, {}), place.flatMap(x => rim.map(z => [x, y, z])), M.bronze), many(cyl(265, 265, 170, {}, 14).geometry.rotateX(HALF).translate(0, 0, -85), place.flatMap(x => [[x, y, 200], [x, y, -200]]), shade(M.bronze, -.12)));
  g.add(many(box(190, 100, 120, {}), place.flatMap(x => rim.map(z => [x, y + 338, z])), M.copper), many(box(L, 36, 60, {}), rim.map(z => [x0, y + 438, z]), steel), many(box(50, y + 438 - 636, 60, {}), [-1, 1].flatMap(s => [-1, 1].map(q => [x0 + s * (L / 2 - 25), 636, q * 620])), steel), many(box(50, 36, 1300, {}), [-1, 1].map(s => [x0 + s * (L / 2 - 25), y + 439, 0]), steel));
  g.add(many(box(60, 190, 200, {}), place.flatMap(x => [-650, 650].flatMap(z => [[x - 165, 636, z], [x + 165, 636, z]])), steel)); return g;
}

/** The model of 1929. The rod for the pitch is at the right of the player, the loop for the volume at the left. */
function theremin() {
  const wood = M.walnut, W = 483, g = group(side([[152, 560], [152, 812], [-68, 1181], [-152, 1181], [-152, 560]], W, wood), many(cyl(9, 17, 560, {}, 8), CORNERS.map(([a, b]) => [a * 218, 0, b * 128]), shade(wood, -.08)), block(W + 24, 20, 326, shade(wood, -.08), 0, 552, 0));
  g.add(block(W - 90, 150, 4, shade(wood, .25), 0, 610, 153), many(dial(22, 26), [[-95, 690, 156], [95, 690, 156]], M.black), block(14, 30, 14, M.brass, 0, 675, 158), at(turn(box(W - 60, 16, 46, wood), .54, 0, 0), 0, 822, 166));
  g.add(bar([190, 1150, -112], [190, 1626, -112], 9, M.brass, 8), at(cyl(20, 16, 30, M.brass, 10), 190, 1181, -112), tube([[-236, 62], [-400, 62], [-505, 62], [-546, 40], [-558, 0], [-546, -40], [-505, -62], [-400, -62], [-236, -62]].map(([x, z]) => [x, 760, z]), 9, M.brass, 26, 6)); return g;
}

/** The table with the keys, the ribbon with its ring and the drawer for the left hand, and the loudspeaker in the shape of a leaf with strings on both sides. */
function ondes() {
  const wood = M.pear, X = -320, W = 1220, g = group(block(W, 90, 500, wood, X, 640, 0), block(W, 130, 170, wood, X, 730, -165), many(box(24, 130, 330, {}), [-1, 1].map(s => [X + s * (W / 2 - 12), 730, 85]), wood), many(cyl(13, 22, 640, {}, 8), CORNERS.map(([a, b]) => [X + a * 575, 0, b * 215]), shade(wood, -.1)));
  g.add(keys('C1', 'B7', { x: X, y: 762, z: 62, w: 23.6 }), block(W - 50, 14, 80, M.ebony, X, 730, 200), block(W - 60, 3, 14, M.white, X, 750, 200), at(turn(washer(19, 11, 12, M.silver, 14), HALF, 0, 0), X + 130, 772, 194));
  g.add(block(210, 60, 240, wood, X - 470, 655, 330), many(box(13, 14, 30, {}), steps(7, 24).map(x => [X - 470 + x, 715, 300]), M.black), at(slab(60, 22, 90, 10, M.ivory, 2), X - 440, 715, 385), pedal(X - 60, 60, 80), pedal(X + 70, 60, 80));
  // The leaf: a flat box of light wood on a foot, with an oval hole and a fan of strings on both faces that swing with the sound. It has 24 thin strings. Here are fewer and thicker ones, because thin ones break up in a small drawing.
  const P = 540, half = [[60, 760], [128, 660], [180, 555], [210, 450], [206, 345], [170, 245], [126, 165], [100, 60]], leaf = flow([[0, 833], ...half, ...half.map(([x, y]) => [-x, y]).reverse()], 70, true), pin = i => [i * 35, 762 - 3.4 * i * i - 34 * Math.abs(i)];
  g.add(at(extrude(leaf, 90, M.spruce), P, 0, 0), block(300, 60, 200, wood, P, 0, 0), at(extrude(arc([0, 0, 0], 1, 0, 2 * Math.PI, 14).slice(1).map(([x, y]) => [x * 42, 400 + y * 88]), 93, M.iron), P, 0, 0));
  g.add(rods([-1, 1].flatMap(s => steps(7, 1).map(i => [[P + i * 7, 150, s * 49], [P + i * 46, 762 - 4 * i * i - 40 * Math.abs(i), s * 49]])), 3.2, M.iron, 4), many(box(76, 16, 14, {}), [[P, 140, 50], [P, 140, -50]], M.ebony)); return g;
}

/** The home model of 1933 on a table: a wire over a rail, and tongues that mark the notes. */
function trautonium() {
  const wood = M.walnut, Y = 690, table = M.maple, g = group(block(800, 24, 360, table, 0, Y - 24, 0), many(box(28, Y - 24, 28, {}), CORNERS.map(([a, b]) => [a * 370, 0, b * 150]), shade(table, -.1)));
  g.add(at(side([[130, 0], [130, 78], [-22, 92], [-48, 235], [-130, 235], [-130, 0]], 690, wood), 0, Y, 0), many(side([[134, 0], [134, 96], [-10, 112], [-36, 240], [-134, 240], [-134, 0]], 20, {}), [-355, 355].map(x => [x, Y, 0]), shade(wood, -.12)));
  g.add(block(640, 16, 26, M.steel, 0, Y + 80, 92), bar([-335, Y + 104, 92], [335, Y + 104, 92], 3, M.black, 5), many(box(12, 22, 26, {}), [-330, 330].map(x => [x, Y + 84, 92]), M.brass), many(box(20, 6, 104, {}), [-262, -178, -118, -34, 50, 134, 194, 278].map(x => [x, Y + 116, 58]), M.cane), many(box(14, 26, 12, {}), [-262, -178, -118, -34, 50, 134, 194, 278].map(x => [x, Y + 92, 12]), M.brass));
  g.add(at(turn(group(block(650, 84, 5, shade(M.iron, .06), 0, -42, 2), many(dial(21, 24, 12), [-250, -150, 0, 150, 250].map(x => [x, 0, 5]), M.black)), -.18, 0, 0), 0, Y + 152, -34), pedal(170, 60, 100)); return g;
}

// ---- Organs and pianos with electricity

/** The model B-3: two manuals like stairs, drawbars, 25 pedals and a bench. The first octave of each manual has swapped colors, because its keys are switches. */
function hammond() {
  const wood = M.walnut, dark = shade(wood, -.12), W = 1238, g = group(), Z = -90, cheek = [[-540, 610], [130, 610], [130, 700], [60, 735], [30, 800], [-60, 830], [-170, 965], [-540, 965]].map(([z, y]) => [z + Z, y]);
  g.add(many(side(cheek, 45, {}), [-1, 1].map(s => [s * (W / 2 - 23), 0, 0]), wood), weld(group(block(W - 90, 95, 660, {}, 0, 610, Z - 205), block(W - 90, 240, 330, {}, 0, 700, Z - 372)), wood), block(W + 20, 22, 400, dark, 0, 965, Z - 350), at(turn(box(760, 190, 14, wood), -.2, 0, 0), 0, 987, Z - 330));
  g.add(many(revolve([[0, 0], [20, 0], [30, 60], [22, 90], [34, 420], [24, 450], [36, 480], [36, 612], [0, 612]], {}, {}, 7), [[-1, 85], [1, 85], [1, -500], [-1, -500]].map(([s, z]) => [s * 570, 40, Z + z]), dark), many(box(70, 45, 680, {}), [-1, 1].map(s => [s * 570, 0, Z - 205]), dark));
  for (const [y, z] of [[738, 122], [806, 2]]) g.add(keys('C3', 'C8', { x: 83, y, z: Z + z, long: 125 }), keys('C2', 'B2', { x: -428, y, z: Z + z, long: 125, swap: true }));
  g.add(many(box(38, 40, 128, {}), [-548, 548].flatMap(x => [[x, 710, Z + 58], [x, 778, Z - 62]]), M.black));
  // The drawbars: four groups of nine and two for the pedals.
  const bars = [...steps(9, 24, -500), ...steps(9, 24, -270), -28, 4, ...steps(9, 24, 60), ...steps(9, 24, 290)], pull = i => (i * 7) % 4 * 14, tip = faces(17, 15, 60, TOP, FRONT, LEFT, RIGHT), hue = i => [M.varnish, M.white, M.white, M.black][i * 5 % 4]; for (const h of [M.varnish, M.white, M.black]) g.add(many(tip, bars.map((x, i) => [x, 872 - pull(i) * .2, Z - 150 + pull(i)]).filter((_, i) => hue(i) === h), h)); g.add(block(W - 100, 34, 90, M.black, 0, 834, Z - 180));
  const step = steps(15, 62), black = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]; g.add(many(box(30, 24, 620, {}), step.map(x => [x, 34, 100, x * -.00012]), M.maple), many(box(26, 34, 330, {}), black.map(i => [step[i] + 31, 50, -40]), M.ebony), weld(group(block(980, 80, 50, {}, 0, 0, -230), block(980, 30, 40, {}, 0, 0, 400)), wood), at(turn(box(110, 14, 230, M.rubber), .5, 0, 0), 250, 130, Z - 180));
  g.add(block(1080, 32, 280, dark, 0, 428, 490), many(box(34, 428, 260, {}), [-500, 500].map(x => [x, 0, 490]), wood)); return g;
}

/** The cabinet with the open back in front, as sound engineers know it: the horns on top, the bass speaker that points down, and the drum. The slots are in the sides and in the closed side at the back. */
function leslie() {
  const wood = M.varnish, W = 743, H = 1045, D = 525, g = group(), dark = M.hollow; g.add(many(box(22, H - 50, D, {}), [-1, 1].map(s => [s * (W / 2 - 11), 25, 0]), wood), block(W - 44, H - 50, 18, shade(wood, -.2), 0, 25, -D / 2 + 9), block(W + 16, 28, D + 16, shade(wood, -.08), 0, H - 28, 0), block(W + 16, 40, D + 10, shade(wood, -.08), 0, 0, 0), many(box(W - 44, 24, D - 30, {}), [[0, 405, 5], [0, 700, 5]], shade(wood, .2)));
  const slots = [130, 164, 198, 232, 266, 790, 824, 858, 892, 926]; g.add(many(faces(3, 15, D - 110, LEFT, RIGHT), [-1, 1].flatMap(s => slots.map(y => [s * (W / 2 + .3), y, 0])), dark), many(faces(W - 110, 15, 3, BACK), slots.map(y => [0, y, -D / 2 + .7]), dark));
  const horn = revolve([[0, 0], [24, 0], [34, 110], [58, 190], [96, 240], [84, 240], [0, 150]], {}, {}, 12); g.add(at(turn(weld(group([-1, 1].map(s => at(turn(horn.clone(), 0, 0, -s * HALF), s * 28, 0, 0))), shade(M.black, .14)), 0, .5, 0), -10, 868, 20), at(cyl(26, 34, 130, M.steel, 10), -10, 724, 20), at(cyl(60, 60, 18, M.boxwood, 14), -10, 808, 20), at(cyl(38, 38, 80, M.iron, 10), 235, 724, 150));
  g.add(at(cyl(190, 80, 150, shade(M.iron, .1), 18), 0, 430, 30), at(cyl(76, 76, 70, M.steel, 14), 0, 580, 30), at(cyl(205, 205, 270, M.maple, 20), 0, 96, 30), at(turn(box(190, 170, 20, dark), 0, .25, 0), 49, 146, 222)); return g;
}

/** Three octaves on a metal stand, the tone switches under the keys, the lever for the knee, and the case with the amplifier and the loudspeaker. */
function clavioline() {
  const X = -210, W = 600, coat = M.plastic, g = group(at(side([[128, 0], [146, 74], [-145, 74], [-145, 0]], W, coat), X, 655, 0), block(W, 80, 130, shade(coat, .08), X, 729, -80), many(box(38, 62, 160, {}), [-1, 1].map(s => [X + s * (W / 2 - 19), 729, 65]), coat), keys('F3', 'E6', { x: X, y: 757, z: 138 }));
  g.add(many(box(20, 28, 16, {}), steps(18, 28).map(x => [X + x, 675, 137]), M.white), rods([[[X + 150, 655, 60], [X + 210, 500, 120]]], 7, M.nickel), block(16, 50, 40, M.nickel, X + 212, 470, 122));
  g.add(rods([-1, 1].flatMap(s => [[[X + s * 200, 655, -40], [X + s * 200, 12, -40]], [[X + s * 200, 12, 190], [X + s * 200, 12, -230]]]).concat([[[X - 200, 250, -40], [X + 200, 250, -40]]]), 12, M.nickel, 8));
  const A = 400; g.add(block(540, 400, 230, M.leather, A, 0, -60), at(extrude([...arc([140, 90, 0], 70, 0, HALF, 4), ...arc([-140, 90, 0], 70, HALF, Math.PI, 4), ...arc([-140, -90, 0], 70, Math.PI, 3 * HALF, 4), ...arc([140, -90, 0], 70, -HALF, 0, 4)], 6, M.cane), A, 198, 57), tube([[A - 70, 400, -60], [A - 55, 430, -60], [A + 55, 430, -60], [A + 70, 400, -60]], 8, M.black, 10, 6), tube([[X + 200, 700, -146], [X + 330, 400, -210], [X + 440, 60, -200], [A - 80, 60, -176]], 5, M.black, 16, 5)); return g;
}

/** A piano for the stage: a case, keys, a cover with a side view of its own [[z, y], ...], four legs that stand apart, and a pedal. */
function stagePiano({ wide, deep, low, high, y = 735, base = 100, cover, legs = 60, coat, trim, ends = coat, leg = M.nickel, thick = 13, more }) {
  const D = deep / 2, bed = y - 22 - base, g = group(block(wide, base, deep, coat, 0, bed, 0), side(cover, wide, trim || coat));
  const w = 23.5 * [...Array(midi(high) - midi(low) + 1).keys()].filter(i => ![1, 3, 6, 8, 10].includes((midi(low) + i) % 12)).length, rest = (wide - w) / 2, front = D - 12; g.add(keys(low, high, { y, z: front }), many(box(rest - 1, 44, 160, {}), [-1, 1].map(s => [s * (w + rest) / 2, y - 22, front - 70]), ends));
  g.add(rods(CORNERS.map(([a, b]) => [[a * (wide / 2 - 90), bed, b * (D - 80)], [a * (wide / 2 - 90 + legs), 12, b * (D - 80 + legs * .6)]]), thick, leg, 8), many(cyl(thick + 4, thick + 2, 16, {}, 8), CORNERS.map(([a, b]) => [a * (wide / 2 - 90 + legs), 0, b * (D - 80 + legs * .6)]), M.rubber)); more?.(g, { D, bed, y, front }); return g;
}
const rhodes = () => stagePiano({
  wide: 1149, deep: 578, low: 'E1', high: 'E7', coat: M.plastic, trim: shade(M.plastic, .14), cover: [[-289, 713], [108, 713], [108, 790], [96, 818], [62, 836], [20, 842], [-250, 842], [-280, 830], [-289, 800]], legs: 90, thick: 15,
  more(g, { D, bed }) {
    g.add(block(1100, 26, 6, M.silver, 0, 757, 108), many(dial(11, 18), [[-470, 770, 112], [-425, 770, 112]], M.black), many(box(48, 48, 48, {}), [-1, 1].flatMap(a => [-1, 1].map(b => [a * 553, bed - 3, b * (D - 21)])), M.nickel));
    g.add(rods([[[-470, bed, -215], [350, 150, -250]], [[470, bed, -215], [-350, 150, -250]]], 7, M.nickel), pedal(60, 60, 80), bar([60, 40, 10], [60, bed, 0], 5, M.steel, 5));
  },
});
const wurlitzer = () => stagePiano({
  wide: 1010, deep: 470, low: 'A1', high: 'C7', coat: shade(M.cane, -.16), cover: [[-230, 713], [76, 713], [76, 752], [40, 792], [-10, 842], [-60, 866], [-150, 872], [-205, 862], [-228, 830]], legs: 30, thick: 12, base: 90,
  more(g, { bed }) {
    // Two small loudspeakers look at the player from the slope of the cover.
    const slope = at(turn(group([-1, 1].map(s => at(extrude(oval(230, 74, [0, 0], 0, 5), 6, M.lightGrey), s * 300, 0, 0)), many(faces(180, 6, 3, FRONT), [-1, 1].flatMap(s => [-22, -8, 6, 20].map(y => [s * 300, y - 3, 4.4])), M.hollow), block(230, 44, 5, M.silver, 0, -22, 1), many(dial(13, 18), [[-60, 0, 3], [0, 0, 3]], M.black)), -.8, 0, 0), 0, 815, 20);
    g.add(slope, block(1004, 5, 4, M.silver, 0, bed + 72, 236), pedal(40, 40, 80), bar([40, 40, -20], [40, bed, -40], 5, M.black, 5));
  },
});
/** The case is 119 cm wide but only 38 cm deep and 15 cm high, on thin legs that stand far apart. */
const clavinet = () => stagePiano({
  wide: 1190, deep: 380, low: 'F1', high: 'E6', coat: M.plastic, ends: M.walnut, cover: [[-190, 713], [26, 713], [26, 752], [-190, 752]], legs: 120, leg: M.black, thick: 11, base: 118,
  more(g) {
    g.add(block(1186, 9, 212, M.walnut, 0, 752, -84), at(turn(box(620, 170, 8, shade(M.walnut, .12)), -.3, 0, 0), 0, 761, -70));
    g.add(many(box(18, 10, 26, {}), steps(6, 21, -500).map(x => [x, 757, 140]), M.white), at(cyl(16, 13, 18, M.black, 12), -545, 757, 140), block(60, 3, 12, M.black, 500, 757, 130), block(12, 14, 22, M.white, 505, 757, 130));
  },
});

/** The white cabinet of 1970, 86 cm wide and high, without its lid: under each of the 35 keys runs a tape of its own. The sides step down to the keys. */
function mellotron() {
  const white = M.white, W = 860, w = 23.5 * 21, Y = 735, g = group(many(side([[205, 20], [205, 655], [278, 672], [280, Y - 14], [150, Y - 8], [96, 860], [-280, 860], [-280, 20]], 22, {}), [-1, 1].map(s => [s * (W / 2 - 11), 0, 0]), white), block(W - 44, 640, 20, shade(white, -.05), 0, 20, 180), block(W - 44, 838, 20, white, 0, 20, -266), block(W - 60, 20, 420, M.black, 0, 0, -40));
  g.add(keys('G3', 'F6', { x: W / 2 - 30 - w / 2, y: Y, z: 272 }), block(W - 44, 54, 154, white, 0, Y - 80, 196), at(turn(box(W - 44, 78, 14, white), -.36, 0, 0), 0, Y - 6, 130));
  g.add(block(226, 8, 130, M.silver, -W / 2 + 143, Y - 18, 204), many(cyl(19, 15, 26, {}, 10), [[-360, Y - 10, 230], [-290, Y - 10, 230], [-220, Y - 10, 230]], M.black));
  // The tapes run over the pads to the long shaft, which turns all the time and pulls each tape whose key is down.
  g.add(at(turn(many(faces(15, 6, 300, TOP), steps(35, 22.6).map(x => [x, 0, 0]), M.cane), .16, 0, 0), 0, 800, -64), block(W - 44, 4, 330, shade(M.iron, -.12), 0, 760, -70), at(turn(cyl(11, 11, W - 44, M.steel, 10), 0, 0, HALF), W / 2 - 22, 836, 40), block(W - 44, 16, 30, M.steel, 0, 838, -236)); return g;
}

// ---- Guitars. The outlines run from the bridge at [0, 0] to the head at -z, as in electric-guitar.js, and turn upright here.
const STRAT = {
  body: [[-29, -238], [-58, -244], [-81, -264], [-88, -297], [-106, -311], [-126, -283], [-133, -236], [-117, -162], [-114, -119], [-127, -74], [-151, -16], [-160, 34], [-138, 96], [-92, 130], [-22, 143.5], [62, 142], [128, 121], [161, 81], [165, 31], [149, -24], [125, -79], [116, -126], [130, -173], [138.5, -222], [127, -254], [106, -251], [96, -226], [73, -200], [29, -193]],
  head: [[-20.8, 3], [-26, -13], [-38.5, -31], [-29, -76], [-12, -135], [9, -177], [24, -184], [39, -179], [47, -166], [35, -141], [32, -116], [43, -70], [44.5, -47], [31, -17], [20.8, 3]],
  guard: [[-28.6, -205], [-48, -211], [-51, -188], [-51, -132], [-69, -82], [-76, -33], [-61, -6], [-44, -15.5], [43, -15.5], [75, 1], [105, 27], [130, 48], [151, 34], [148, 0], [127, -53], [107.5, -105], [111, -149], [127, -200], [125, -238], [109, -240], [96, -205], [60, -184], [-28.6, -183.5]],
};
// The bass has a longer upper horn, so that it hangs level, and a longer body. The numbers come from the plan in electric-bass.js.
const PBASS = {
  body: [[-32, -327], [-58, -333], [-81, -358], [-92, -394], [-104, -426], [-117, -432], [-129, -425], [-140, -384], [-140, -330], [-130, -272], [-119, -218], [-122, -176], [-141, -117], [-163, -54], [-165, 4], [-143, 44], [-95, 73], [-18, 82], [70, 77], [128, 50], [157, 3], [158, -50], [136, -119], [116.5, -184], [119, -232], [127.5, -284], [118, -326], [107, -333], [88, -321], [74, -296], [46, -286], [32, -285]],
  head: [[-21.3, 3], [-29, -16], [-50, -42], [-50, -58], [-38, -107], [-15, -188], [-3, -207], [14, -215], [31, -210], [42, -195], [28, -146], [36, -108], [44, -65], [31, -32], [21.3, 3]],
  guard: [[-32, -313], [-48, -324], [-54, -296], [-54, -240], [-73, -166], [-78, -138], [-67, -92], [-50, -83], [56, -80], [76, -70], [93, -22], [85, 28], [84, 52], [100, 50], [137, 14], [147, -18], [136, -87], [103, -190], [115, -276], [108, -318], [98, -319], [74, -279], [32, -271], [32, -266], [-32, -266]],
};
/** A guitar with a solid body. scale: the length of the strings. tail: from the bridge to the end. shape: the outlines. posts: the first and the last tuning peg. pickups: [x, y, width, turn]. arm: the steel arm at the bridge. */
function solid({ shape, scale, tail, thick = 44, strings = 6, nut = 42, spread = 52, wire = 1.6, finish, plate = M.white, coil = M.ivory, frets = 21, pickups, knobs, posts: [A, B], button, arm }) {
  const g = group(), S = scale, d = thick / 2, put = ([x, z]) => [x, tail - z], top = tail + S, high = v => tail + S * 2 ** (-v / 12), half = y => nut / 2 + (top - y) / S * 11, board = high(frets + .6);
  g.add(at(extrude(flow(shape.body, 26, true).map(put), thick, finish), 0, 0, 0), at(extrude(shape.guard.map(put), 3, plate), 0, 0, d + 1.5), at(extrude(shape.head.map(([x, z]) => [x, top - z]), 15, M.maple), 0, 0, d - 4));
  g.add(at(extrude([[-half(board), board], [half(board), board], [nut / 2, top], [-nut / 2, top]], 24, M.maple), 0, 0, d), at(extrude([[-half(board), board], [half(board), board], [nut / 2, top], [-nut / 2, top]], 5, M.rosewood), 0, 0, d + 14), many(faces(1, 2, 3, FRONT, TOP), Array.from({ length: frets }, (_, i) => high(i + 1)).map(y => [0, y, d + 17, 0, half(y) * 2, 1, 1]), M.nickel), block(nut, 5, 9, M.bone, 0, top - 2, d + 15), many(dial(4, 2, 8), [3, 5, 7, 9, 12, 15, 17].map(f => [0, (high(f) + high(f - 1)) / 2, d + 17]), M.pearl));
  for (const [x, y, w, a = 0] of pickups) g.add(at(turn(extrude(oval(w, 22, [0, 0], 0, 5), 10, coil), 0, 0, a), x, tail + y, d + 5));
  g.add(block(spread + 26, 46, 8, M.nickel, 0, tail - 32, d + 1), many(dial(knobs.r, 14, 12), knobs.at.map(q => { const [x, y] = put(q); return [x, y, d + 3]; }), knobs.hint));
  if (arm) g.add(tube(arm.map(([x, y, z]) => [x, tail + y, d + z]), 3, M.steel, 10, 5));
  const across = i => i / (strings - 1) - .5, post = i => { const t = i / (strings - 1); return [A[0] + (B[0] - A[0]) * t, top + A[1] + (B[1] - A[1]) * t]; }, stem = button[0] + 9; g.add(rods(Array.from({ length: strings }, (_, i) => [[[across(i) * spread, tail - 8, d + 14], [across(i) * (nut - 8), top, d + 21]], [[across(i) * (nut - 8), top, d + 21], [...post(i), d + 14]]]).flat(), wire, M.steel, 3));
  g.add(many(dial(5, 14, 8), Array.from({ length: strings }, (_, i) => [...post(i), d + 3]), M.nickel), rods(Array.from({ length: strings }, (_, i) => { const [x, y] = post(i); return [[x, y, d - 16], [x - stem, y, d - 16]]; }), 2.5, M.nickel, 4), many(extrude(oval(...button, [0, 0], 0, 4), 6, {}), Array.from({ length: strings }, (_, i) => { const [x, y] = post(i); return [x - stem, y, d - 16]; }), M.nickel));
  // The strap: from the end of the body behind the back of the player and over the left shoulder to the upper horn. It fits the figure in the hold below, and it lies in a loop when nobody plays.
  const way = [[-6, 14, -d - 2], [-24, 36, -90], [-55, 107, -220], [-148, 283, -300], [-235, 445, -285], [-300, 540, -180], [-294, 541, -100], [-226, 500, -20], [...put(shape.body[4]), 0]], line = new T.CatmullRomCurve3(way.map(p => new T.Vector3(...p))).getSpacedPoints(22), mid = new T.Vector3(-90, 280, -100);
  g.add(skin(line.map((p, i) => { const n = line[Math.min(22, i + 1)].clone().sub(line[Math.max(0, i - 1)]).cross(p.clone().sub(mid)).setLength(24); return [p.clone().add(n).toArray(), p.clone().sub(n).toArray()]; }), M.leather)); return group(at(g, 50, 0, 60));
}
const guitar = () => solid({ shape: STRAT, scale: 648, tail: 144, posts: [[-20, 38], [8, 160]], finish: M.paint, pickups: [[0, 162, 78], [0, 98, 78], [0, 40, 78, .19]], knobs: { r: 12, hint: M.white, at: [[54, -34], [94, -9], [128, 18]] }, button: [17, 14], arm: [[32, -12, 6], [38, -12, 24], [62, 20, 32], [84, 118, 34]] });
const bass = () => solid({ shape: PBASS, scale: 864, tail: 82, posts: [[-28, 44], [8, 179]], strings: 4, nut: 43, spread: 57, wire: 2.6, frets: 20, finish: M.varnish, plate: shade(M.rosewood, .1), coil: M.black, pickups: [[-18, 142, 57], [18, 114, 57]], knobs: { r: 13, hint: M.nickel, at: [[118, -52], [121, -13]] }, button: [31, 26] });

/** The first electric guitar in series, of 1932: a disc with a long neck in one piece of aluminum. */
function lapSteel() {
  const gold = M.gold, R = 90.5, S = 559, bridge = 62, top = bridge + S, d = 41, g = group(at(turn(cyl(R, R, d, gold, 30), HALF, 0, 0), 0, R, -d / 2), at(turn(cyl(R - 14, R - 14, 3, shade(gold, -.12), 30), HALF, 0, 0), 0, R, d / 2)), y0 = 2 * R - 14;
  g.add(at(extrude([[-27, y0], [27, y0], [23, top], [-23, top]], 44, gold), 0, 0, 2), many(box(1, 2.5, 3, {}), Array.from({ length: 21 }, (_, i) => [0, bridge + S * 2 ** (-(i + 1) / 12), 24]).filter(([, y]) => y > y0 + 4).map(([x, y, z]) => [x, y, z, 0, 46, 1, 1]), M.black), many(dial(4, 3, 8), [3, 5, 7, 9, 12, 15, 17].map(f => [0, bridge + S * (2 ** (-f / 12) + 2 ** (-(f - 1) / 12)) / 2, 23.6]), M.varnish));
  g.add(extrude([[-24, top], [24, top], [30, 737], [-30, 737]], 24, gold, [[[-17, top + 18], [-8, top + 18], [-8, 724], [-17, 724]], [[8, top + 18], [17, top + 18], [17, 724], [8, 724]]]), block(46, 6, 14, M.steel, 0, top - 3, 24), many(cyl(3, 3, 24, {}, 6).geometry.rotateZ(HALF), [-1, 1].flatMap(s => [30, 62, 94].map(y => [s * 27 + 12, top + y, -2])), M.nickel), many(slab(18, 6, 15, 5, {}, 2).geometry, [-1, 1].flatMap(s => [30, 62, 94].map(y => [s * 47, top + y - 3, -2])), M.ivory));
  // Two magnets like horseshoes stand over the strings.
  g.add(weld(group(block(81, 38, 9, {}, 0, 102, d / 2 + 29), block(9, 38, 26, {}, -36, 102, d / 2 + 12), block(9, 38, 26, {}, 36, 102, d / 2 + 12)), M.steel), block(56, 9, 14, M.steel, 0, bridge - 4, d / 2 + 6));
  g.add(at(turn(at(cyl(9.5, 9.5, 76, M.silver, 10), 0, -38, 0), 0, 0, HALF), 0, 455, 44), rods(steps(6, 1).map(i => [[i * 8.6, bridge, d / 2 + 13], [i * 6.4, top, 32]]), 1.4, M.steel, 3), at(turn(cyl(13, 11, 14, M.black, 12), HALF, 0, 0), 58, 46, d / 2 + 2)); return g;
}

/** Two necks with ten strings on four legs. The front is the side of the audience. The player sits behind it, and the pedals and the levers for the knees pull the strings through rods. */
function pedalSteel() {
  const L = 860, D = 340, Y = 640, wood = M.varnish, g = group(block(L, 78, D, wood, 0, Y, 0), block(L - 40, 50, 4, shade(wood, .22), 0, Y + 14, D / 2)), necks = [80, -80], top = Y + 122;
  g.add(many(box(L - 90, 42, 100, {}), necks.map(z => [0, Y + 78, z]), M.silver), many(box(560, 4, 84, {}), necks.map(z => [30, Y + 118, z]), M.black), many(faces(4, 1, 84, TOP), necks.flatMap(z => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 19].map(f => [310 - 616 * (1 - 2 ** (-f / 12)), top, z])), M.white));
  // The ten strings lie 8.5 mm apart. Only four of them are here, because ten so close together become a gray band in a small drawing. The steel bar of the left hand lies on them.
  g.add(many(faces(616, 1, 2, TOP), necks.flatMap(z => [-38, -13, 13, 38].map(q => [2, top + 13, z + q])), M.steel), at(turn(cyl(9.5, 9.5, 86, M.silver, 10), HALF, 0, 0), 120, top + 23, -123));
  g.add(many(box(120, 18, 100, {}), necks.map(z => [370, Y + 120, z]), M.nickel), many(box(66, 18, 100, {}), necks.map(z => [-339, Y + 120, z]), M.nickel), many(box(40, 13, 90, {}), necks.map(z => [-272, Y + 118, z]), M.plastic), many(cyl(6, 6, 26, {}, 6), necks.flatMap(z => steps(5, 21).flatMap(x => [[372 + x, Y + 138, z - 28], [372 + x, Y + 138, z + 28]])), M.steel));
  g.add(rods(CORNERS.map(([a, b]) => [[a * 395, Y, b * 145], [a * 430, 8, b * 175]]), 13, M.nickel, 8), many(cyl(22, 16, 24, {}, 8), CORNERS.map(([a, b]) => [a * 430, 0, b * 175]), M.rubber));
  const X = steps(8, 52, -40); g.add(block(830, 34, 40, M.silver, 0, 66, 166), at(turn(many(box(30, 8, 130, {}), X.map(x => [x, 0, -65]), M.silver), -.1, 0, 0), 0, 78, 148), rods(X.map(x => [[x, 84, 120], [x, Y, 110]]), 3, M.steel, 4), many(box(8, 130, 50, {}), [-190, -60, 210].map(x => [x, Y - 130, -60]), M.nickel), pedal(-150, 60, 80)); return g;
}

// ---- Boxes that make it loud, and boxes for the foot

/** The stack of the sixties: an amplifier on two boxes with four loudspeakers each. The cloth hides them, but the drawing shows where they are. */
function amplifier() {
  const coat = M.plastic, cloth = shade(M.grey, -.2), g = group(block(760, 830, 360, coat, 0, 0, 0), side([[180, 830], [180, 1210], [128, 1585], [-180, 1585], [-180, 830]], 760, coat), block(750, 300, 220, coat, 0, 1605, -50)), cone = new T.CircleGeometry(150, 22), cap = new T.CircleGeometry(44, 12);
  const front = (h, n) => group(block(700, h, 6, cloth, 0, 0, 0), many(cone, n, shade(cloth, -.14)), many(cap, n.map(([x, y, z]) => [x, y, z + 1]), shade(cloth, .1)), weld(group(block(9, h + 9, 9, {}, -354, 0, 0), block(9, h + 9, 9, {}, 354, 0, 0), block(717, 9, 9, {}, 0, 0, 0), block(717, 9, 9, {}, 0, h, 0)), M.white)), row = y => [[-170, y, 4], [170, y, 4]];
  g.add(at(front(770, [...row(205), ...row(565)]), 0, 28, 181), at(front(345, row(172)), 0, 860, 181), at(turn(front(335, row(165)), -.138, 0, 0), 0, 1222, 179));
  g.add(block(700, 120, 5, cloth, 0, 1765, 61), block(700, 74, 5, M.gold, 0, 1655, 61), many(dial(15, 18), steps(6, 62, -90).map(x => [x, 1692, 64]), M.black), many(box(16, 26, 12, {}), [[250, 1679, 66], [290, 1679, 66]], M.white), at(ball(11, M.felt, 8), -230, 1692, 68), tube([[-130, 1905, -50], [-110, 1925, -50], [110, 1925, -50], [130, 1905, -50]], 11, M.black, 12, 6)); return g;
}

/** The round box of the sixties looks like a face: two knobs are the eyes, the switch for the foot is the nose, the curved label is the smile, and a rubber mat for the shoe is the beard. */
function fuzz() {
  const g = group(revolve([[0, 0], [92, 0], [92, 9], [86, 26], [76, 35], [0, 37]], {}, M.felt, 30), many(cyl(17, 14, 22, {}, 12), [[-44, 36, -46], [44, 36, -46]], M.black), many(box(3, 2, 14, {}), [[-44, 58, -52], [44, 58, -52]], M.white), at(cyl(11, 11, 16, M.nickel, 12), 0, 40, 24));
  // The mat is narrow at the nose and wide at the chin. Its ribs run toward the player.
  const R = 74, chin = arc([0, 0, 0], R, -2.2, 2.2 - Math.PI, 8).map(p => p.slice(0, 2)), mat = extrude([[-13, 16], [13, 16], ...chin.reverse()], 5, M.rubber), end = x => Math.sqrt(R * R - x * x) - 3, start = x => -14 + Math.max(0, Math.abs(x) - 12) * 2.4; mat.geometry.rotateX(-HALF);
  g.add(at(mat, 0, 38, 0), many(faces(2.4, 1.6, 1, TOP, LEFT, RIGHT), steps(9, 8.4).map(x => [x, 40.5, (start(x) + end(x)) / 2, 0, 1, 1, end(x) - start(x)]), shade(M.rubber, .3)), tube(arc([0, 42, 14], 42, .75, Math.PI - .75, 8, [1, 0, 0], [0, 0, 1]), 3.4, M.white, 12, 4));
  for (const s of [-1, 1]) g.add(bar([s * 24, 18, -86], [s * 26, 18, -122], 7, M.nickel, 8), tube([[s * 26, 18, -120], [s * 32, 16, -146], [s * 70, 6, -168], [s * 140, 5, -150]], 4, M.black, 12, 5)); return g;
}

/** A pedal like that of a car. The heel is at the front and holds the hinge. At rest the toe is up, so one sees the switch and the toothed bar between the plate and the box. */
function wah() {
  const coat = shade(M.plastic, .1), g = group(at(slab(100, 40, 252, 14, coat, 3), 0, 6, 0), many(cyl(8, 9, 7, {}, 8), CORNERS.map(([a, b]) => [a * 36, 0, b * 106]), M.rubber), block(56, 1, 120, M.hollow, 0, 46, -40));
  const plate = group(slab(92, 9, 250, 14, M.nickel, 3), at(slab(80, 5, 236, 10, M.rubber, 3), 0, 9, 0), many(faces(4, 3, 226, TOP, LEFT, RIGHT), steps(7, 10.5).map(x => [x, 14, 0]), shade(M.rubber, .26)));
  g.add(at(turn(plate, .17, 0, 0), 0, 71, -2), at(cyl(12, 12, 20, M.silver, 12), 0, 46, -98), at(turn(box(9, 50, 4, M.ivory), -.1, 0, 0), 14, 38, -46), many(box(9, 24, 22, {}), [[-30, 44, 72], [30, 44, 72]], M.iron));
  for (const s of [-1, 1]) g.add(bar([s * 48, 24, -30], [s * 90, 24, -30], 8, M.nickel, 8), tube([[s * 88, 24, -30], [s * 122, 22, -34], [s * 145, 8, -70], [s * 148, 6, -140]], 4, M.black, 12, 5)); return g;
}

/** A box with a strong small loudspeaker on the floor. A clear hose of 2.4 m brings the sound of the guitar into the mouth of the player, and the microphone picks it up there. The front is the side of the player. */
function talkBox() {
  const X = 270, Z = 20, top = [0, 1000, 0], tip = [0, 1190, 470], back = [0, 942, -132], on = t => top.map((v, i) => v + (tip[i] - v) * t), g = group(cyl(120, 112, 18, M.iron, 24), bar([0, 18, 0], top, 9, M.nickel, 8), bar(back, on(.86), 7, M.nickel, 8), at(cyl(15, 15, 40, M.black, 8), 0, 980, 0), bar(back, [0, 925, -170], 17, M.black, 8));
  g.add(bar(on(.72), on(.96), 14, M.plastic, 10), at(ball(27, M.steel, 12), ...on(1.02)));
  // Seen from the side, the back half of the box is flat, and the front with the switch for the foot slopes down.
  g.add(at(side([[100, 0], [100, 34], [14, 88], [-100, 88], [-100, 0]], 172, M.plastic), X, 0, Z), at(cyl(27, 21, 34, M.black, 12), X, 88, Z - 46), at(turn(cyl(14, 12, 20, M.steel, 10), .56, 0, 0), X, 58, Z + 58));
  g.add(tube([[X, 112, Z - 46], [X, 250, Z - 46], [X + 70, 370, Z - 40], [X + 190, 330, Z - 30], [X + 220, 130, Z - 60], [X + 120, 26, Z - 180], [X - 80, 24, Z - 210], [70, 70, -100], [28, 330, -6], [26, 700, 6], [26, 985, 20], [34, 1080, 180], [40, 1176, 390], [36, 1204, 480], [0, 1215, 543]], 11, M.white, 60, 6)); return group(at(g, -120, 0, -150));
}

/** The organ of 1962 with black long keys and white short ones, a thin case and two chrome legs in the shape of the letter Z. */
function combo() {
  const W = 914, Y = 760, orange = shade(M.copper, .42), low = shade(M.black, .1), X = 392, g = group(block(W - 4, 56, 549, low, 0, Y, 0), side([[118, Y + 56], [118, Y + 98], [70, Y + 140], [-272, Y + 140], [-272, Y + 56]], W - 60, low));
  g.add(many(side([[276, 56], [276, 92], [262, 100], [118, 106], [70, 152], [-276, 152], [-276, 56]], 32, {}), [-1, 1].map(s => [s * (W / 2 - 16), Y, 0]), orange), block(W - 2, 13, 350, orange, 0, Y + 140, -100), block(W, 14, 14, M.silver, 0, Y + 48, 272), many(box(84, 40, 146, {}), [-1, 1].map(s => [s * 383, Y + 56, 192]), low));
  g.add(keys('C2', 'C6', { y: Y + 82, z: 264, swap: true }));
  // The panel leans back. Four sliders for the octaves are at its left, and two for the flute and the reed tone at its right.
  const left = [22, 40, 16, 34].map((y, i) => [-318 + i * 46, y, 0]), right = [38, 20].map((y, i) => [250 + i * 46, y, 0]), bar6 = box(30, 17, 34, {});
  g.add(at(turn(group(at(box(W - 66, 62, 3, M.black), 0, 1, 0), many(box(8, 52, 5, {}), [...left, ...right].map(([x]) => [x, 6, 0]), M.steel), many(bar6, left.map(([x, y]) => [x, y - 6, 16]), M.white), many(bar6, right.map(([x, y]) => [x, y - 6, 16]), shade(M.felt, -.15)), many(box(120, 3, 5, {}), [[-60, 30, 0], [80, 30, 0]], M.silver)), -.85, 0, 0), 0, Y + 98, 118));
  g.add(weld(group([-1, 1].map(s => tube([[-215, 0], [0, 0], [180, 0], [212, -14], [206, -48], [150, -140], [0, -376], [-150, -612], [-206, -680], [-206, -710], [-176, -725], [0, -725], [250, -725]].map(([z, y]) => [s * X, Y - 13 + y, z]), 13, {}, 34, 6))), M.chrome || M.steel), rods([-1, 1].map(s => [[s * X, 104, -178], [s * 6, Y + 4, -262]]), 8, M.steel));
  g.add(pedal(170, 150, 90), tube([[170, 20, 50], [170, 14, -10], [220, 22, -120], [300, 210, -240], [330, Y + 20, -274]], 4, M.black, 16, 4)); return g;
}

/** A box with a loop of tape. Its lid is open, and one sees the loose tape like noodles, the heads and the wheel that pulls. */
function tapeEcho() {
  const W = 420, black = shade(M.black, .06), tape = shade(M.walnut, -.12), top = z => 118 + (112 - z) * .15, g = group(side([[145, 0], [145, 22], [112, 118], [-145, top(-145)], [-145, 0]], W - 24, black), many(side([[149, 0], [149, 24], [115, 138], [-149, 176], [-149, 0]], 13, {}), [-1, 1].map(s => [s * (W / 2 - 6.5), 0, 0]), black));
  g.add(at(turn(group(box(W, 236, 16, black), at(box(W - 40, 204, 3, shade(M.black, .24)), 0, 16, 8)), -.32, 0, 0), 0, 160, -143));
  // The room of the tape: 8 waves of a loose loop, and in front of them the straight way past the heads.
  const lean = (x, h, z) => [x, top(z) + h, z], n = 8, wave = Array.from({ length: n * 6 + 1 }, (_, i) => { const a = i / 6 * 2 * Math.PI; return lean(-152 + 304 * i / (n * 6) + 11 * Math.sin(2 * a), 8, -62 + 56 * Math.cos(a)); });
  g.add(at(turn(box(W - 28, 3, 254, M.lightGrey), .149, 0, 0), 0, top(-16) - 1, -16), tube([lean(172, 8, 20), lean(176, 8, 46), lean(150, 8, 66), lean(0, 8, 66), lean(-150, 8, 66), lean(-176, 8, 46), lean(-172, 8, 10), ...wave, lean(168, 8, 0), lean(172, 8, 20)], 3, tape, 150, 3));
  g.add(many(box(26, 24, 26, {}), [86, 40, -6, -52].map(x => lean(x, 0, 48)), M.steel), many(cyl(14, 14, 24, {}, 12), [lean(-118, 0, 52), lean(148, 0, 48)], M.black), many(cyl(5, 5, 30, {}, 6), [lean(-118, 0, 74), lean(148, 0, 48)], M.brass));
  // The front: a meter, small knobs, the big switch for the kind of echo with its ring of marks, and the sockets.
  const small = [[-84, 68], [-46, 68], [-8, 68], [30, 68], [168, 76], [168, 38]], ring = Array.from({ length: 11 }, (_, i) => { const a = -.6 + i / 10 * 4.34; return [104 + Math.cos(a) * 39, 52 + Math.sin(a) * 39, 4]; }), look = (r, h, s) => dial(r, h, s);
  g.add(at(turn(group(at(box(W - 32, 96, 4, M.silver), 0, 3, 0), at(box(74, 54, 7, M.black), -150, 30, 3), at(box(62, 40, 2, M.ivory), -150, 38, 7), bar([-150, 40, 10], [-134, 72, 10], 1.6, M.felt, 4), many(look(12, 19, 10), small.map(([x, y]) => [x, y, 3]), M.black), many(box(3, 10, 2, {}), small.map(([x, y]) => [x, y, 22]), M.white), many(look(4, 2, 6), ring, M.black), many(look(27, 24, 16), [[104, 52, 3]], M.black), at(turn(box(5, 24, 3, M.white), 0, 0, .7), 98, 57, 26), many(look(10, 7, 10), [-84, -46, -8, 30].map(x => [x, 28, 3]), M.nickel), many(look(5, 9, 8), [[-84, 28, 3], [-46, 28, 3], [-8, 28, 3], [30, 28, 3]], M.black)), -.331, 0, 0), 0, 21, 146));
  g.add(tube([[-84, 47, 140], [-86, 58, 186], [-96, 40, 212], [-110, 6, 226], [-60, 5, 262], [60, 5, 250], [190, 5, 262]], 5, M.black, 22, 5)); return g;
}

const make = f => () => real(f()), keyboard = (z, y, x = .2, zh = .47) => ({ how: 'sit', turn: [0, Math.PI, 0], at: [0, 0, z], hands: [[-x, y, zh], [x, y, zh]] });
/** at, turn: the place in the hands of the figure of build/player.js. */
export default {
  telharmonium: { make: make(telharmonium), hold: { ...keyboard(.45, .8), at: [-.76, 0, .45] } },
  theremin: { make: make(theremin), hold: { how: 'stand', turn: [0, Math.PI, 0], at: [0, 0, .42], hands: [[-.33, 1.4, .36], [.43, .97, .36]], elbows: [[-1, -.6, -.1], [1, -.3, -.3]] } },
  'ondes-martenot': { make: make(ondes), hold: { ...keyboard(.62, .8), at: [-.32, 0, .62], hands: [[-.08, .79, .44], [.4, .75, .3]] } },
  trautonium: { make: make(trautonium), hold: { ...keyboard(.52, .82, .16, .42) } },
  'hammond-organ': { make: make(hammond), hold: { ...keyboard(.49, .78), chair: false } },
  'leslie-speaker': { make: make(leslie), hold: { how: 'none' } },
  clavioline: { make: make(clavioline), hold: { ...keyboard(.55, .79), at: [-.21, 0, .55], hands: [[-.1, .79, .46], [.12, .68, .385]] } },
  'electric-guitar': { make: make(guitar), hold: { how: 'stand', turn: [0, 0, -1.2], at: [-.288, .997, .09], hands: [[-.03, 1.06, .2], [.33, 1.18, .19]], elbows: [[-1, -.2, .5], [.6, -1, .1]] } },
  'electric-bass': { make: make(bass), hold: { how: 'stand', turn: [0, 0, -1.2], at: [-.288, .997, .09], hands: [[-.03, 1.05, .2], [.42, 1.2, .19]], elbows: [[-1, -.2, .5], [.6, -1, .1]] } },
  'lap-steel': { make: make(lapSteel), hold: { how: 'sit', turn: [-HALF, 0, -HALF], at: [-.27, .584, .27], hands: [[-.15, .665, .27], [.185, .675, .27]] } },
  'pedal-steel': { make: make(pedalSteel), hold: { how: 'sit', at: [0, 0, .5], hands: [[-.2, .82, .4], [.12, .82, .4]] } },
  'guitar-amplifier': { make: make(amplifier), hold: { how: 'none' } },
  'fuzz-pedal': { make: make(fuzz), hold: { how: 'none' } },
  'wah-pedal': { make: make(wah), hold: { how: 'none' } },
  'rhodes-piano': { make: make(rhodes), hold: keyboard(.65, .77) },
  'wurlitzer-piano': { make: make(wurlitzer), hold: keyboard(.6, .77) },
  clavinet: { make: make(clavinet), hold: keyboard(.6, .77) },
  mellotron: { make: make(mellotron), hold: { ...keyboard(.66, .8), hands: [[-.28, .77, .47], [.03, .77, .47]] } },
  'talk-box': { make: make(talkBox), hold: { how: 'sit', turn: [0, Math.PI, 0], at: [-.12, 0, .52], hands: [null, [.01, 1.1, .35]] } },
  'tape-echo': { make: make(tapeEcho), hold: { how: 'none' } },
  'combo-organ': { make: make(combo), hold: { how: 'stand', turn: [0, Math.PI, 0], at: [0, 0, .56], hands: [[-.17, .865, .36], [.17, .865, .36]], tilt: .2 } },
};
