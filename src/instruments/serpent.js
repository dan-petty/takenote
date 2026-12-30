// Serpent of the French church type, without keys. Measures in millimeters.
// Tube of 2302 mm with the crook, 815 mm high, bore from 26.5 to 100 mm: serpent 500 in the Bate Collection, Oxford. The bends, the outer width and the places of the finger holes are traced from the front view of a Paris serpent of about 1820 in the Metropolitan Museum (2012.568). The wall is about 6 mm.
// It stands upright, as the player holds it between the knees. The finger holes look to the front, and the crook turns up and back to the mouth of the player.
import { M, shade } from '../core/materials.js';
import { hz, midi, partial, pretty } from '../core/music.js';
import { arc, pipe, skin, smooth } from './build/shapes.js';
import { ease, line, onTube, patch, shell, through, turned } from './build/bent-tubes.js';

export const meta = {
  id: 'serpent', name: 'Serpent',
  caption: 'A bass wind instrument of wood and leather, bent like a snake so that two hands can reach six holes. Press a key or a letter to play it.',
  view: { az: .52 },
};

// The holes that the fingers cover for each note from A1 to G4, for a keyless church serpent in C. From the chart of The Serpent Website, which warns that every serpent wants its own fingering. The method of the Paris Conservatoire (Roze, about 1812) has the same fingers for 22 of the 29 notes that both show. Half: a hole that is half covered.
const LOW = midi('A1'), CHART = '123456,123456,123456,123456,123456,12345,12346,1234,123,124,12,13,1,,123456,123456,12356,12345,12346,1234,123,12,123456,12456,1,,123456,12345,1235,12,14,123456,1456,1,123456'.split(','), HALF = midi('Db2'), C2 = midi('C2');
// The middle line of the body from the socket of the crook to the open end, as it stands in the photo, 2.1 points for each millimeter.
const TRACE = [[645, 312], [740, 325], [820, 350], [870, 400], [897, 470], [885, 545], [840, 600], [770, 622], [690, 617], [600, 602], [520, 607], [450, 640], [405, 690], [387, 755], [395, 830], [430, 890], [500, 930], [575, 947], [651, 955], [728, 975], [790, 1025], [828, 1115], [815, 1220], [760, 1290], [680, 1318], [600, 1310], [500, 1292], [400, 1280], [290, 1295], [212, 1348], [157, 1440], [137, 1540], [147, 1640], [182, 1735], [245, 1815], [330, 1872], [410, 1896], [495, 1905], [605, 1885], [695, 1832], [765, 1755], [810, 1665], [832, 1570], [839, 1480]];
const mm = v => v / 1000, SCALE = .4727;

export default k => {
  const { group, ball, at } = k, foot = 1905 * SCALE + 43, l = line(smooth(TRACE.map(([x, y]) => [mm((x - 510) * SCALE), mm(foot - y * SCALE), 0]), 260)), L = l.length, FRONT = Math.PI / 2;
  const wide = through([[0, 18.9], [.105, 20.8], [.2, 23.4], [.3, 25.6], [.4, 28.4], [.5, 31], [.6, 34], [.7, 35.8], [.76, 38], [.84, 43], [.92, 49], [.98, 54.5], [1, 56.2]]), outer = s => mm(wide(s / L)), wood = s => outer(s) - .0012, bore = s => outer(s) - mm(6.1 - .5 * s / L), HOLES = [.365, .387, .409, .583, .605, .627].map(u => u * L);

  const round = (r0, r1, a, b, hint, rows, flip) => skin(Array.from({ length: rows + 1 }, (_, i) => { const s = a + (b - a) * i / rows; return Array.from({ length: 28 }, (_, j) => onTube(l, s, j / 28 * 2 * Math.PI, (flip ? r1 : r0)(s))); }), hint, { around: true, flip }), end = (r0, r1, s, hint, flip) => skin([r0, r1].map(r => Array.from({ length: 28 }, (_, j) => onTube(l, s, j / 28 * 2 * Math.PI, r(s)))), hint, { around: true, flip });
  /** A sleeve on the tube from a to b, between two radii. */
  const sleeve = (a, b, r0, r1, hint, rows = 8) => group(round(r0, r1, a, b, hint, rows, true), round(r0, r1, a, b, hint, rows, false), end(r0, r1, a, hint, false), end(r0, r1, b, hint, true));
  const hide = shade(M.black, .1), cover = sleeve(0, L, wood, outer, hide, 150);
  const half = (a, b) => shell(k, l, [0, L], wood, bore, [a, b], M.walnut, { rows: 130, across: 14, face: shade(M.walnut, .22) });
  const drilled = (on, ring) => HOLES.map(s => group(patch(l, s, FRONT, mm(6.6), on, M.hollow, { lift: .0005 }), ring && patch(l, s, FRONT, mm(8.3), on, shade(M.pear, .1), { hole: .78, lift: .0003, bulge: .0006 })));
  const tips = HOLES.map(s => { const tip = ball(mm(10.5), M.sound, 22), g = group(tip); tip.geometry.scale(1.05, 1.05, .5); g.userData.rest = onTube(l, s, FRONT, outer(s) + mm(1.5)); g.visible = false; return g; });
  const shut = (s, r, back) => turned(k, [[0, 0], [r, 0], [r, .0006], [0, .0006]], l.at(s).p.toArray(), l.at(s).t.multiplyScalar(back ? -1 : 1).toArray(), M.hollow, 28);
  const lung = s => bore(s) - .0015, from = .002, to = L - .03, air = group(round(lung, lung, from, to, M.white /* like a cast: the color of sound comes with a note */, 130, true), shut(from, lung(from), true), shut(to, lung(to)));

  // The crook: a brass tube that goes out to the side, turns up and back in a narrow bend and goes on in a wide one. It widens from the mouthpiece to the socket.
  const s0 = l.at(0), out = s0.t.clone().negate(), up = new k.T.Vector3(.16, .74, -.66).normalize(), axis = up.clone().addScaledVector(out, -up.dot(out)).normalize(), u = axis.clone().negate().toArray(), v = out.toArray(), SIDE = 240, BEND = 56, WIDE = 520, LEG = 178;
  const sweep = Math.acos(up.dot(out)), part1 = sweep - LEG / WIDE, along = d => s0.p.clone().addScaledVector(out, mm(d)), c1 = along(SIDE - BEND).addScaledVector(axis, mm(BEND)), c2 = c1.clone().addScaledVector(axis, mm(WIDE - BEND) * Math.cos(part1)).addScaledVector(out, -mm(WIDE - BEND) * Math.sin(part1));
  const crookLine = [along(-32), ...Array.from({ length: 6 }, (_, i) => along((SIDE - BEND) * i / 6))].map(q => q.toArray()).concat(arc(c1.toArray(), mm(BEND), 0, part1, 16, u, v), arc(c2.toArray(), mm(WIDE), part1, sweep, 10, u, v).slice(1)), tip = crookLine.at(-1);
  const crook = group(pipe(crookLine, t => mm(12.6 - 5.4 * t), M.brass, { wall: mm(.9), sides: 24 }), turned(k, [[.0108, 0], [.0136, 0], [.0136, .005], [.0108, .005]], along(35).toArray(), v, shade(M.brass, .08), 28));
  // The bowl is half a ball inside, and the throat begins with a sharp edge. Its stem ends in a turned neck above a collar of brass.
  const mouth = group(turned(k, [[4.3, -20], [6.2, -20], [6.6, 4], ...[5, 7.4, 9.8, 12.2].flatMap(y => [[7.3, y], [7.3, y + 1.1], [6.5, y + 1.5]]), [7.4, 14.8], [10.8, 16], [14.8, 19.6], [17.5, 25], [18.6, 31], [18.8, 36.6], [19.7, 38], [19.5, 40.4], [17.2, 41.4], [13.9, 40.4], [13.4, 37], [13, 32], [11.5, 26.4], [8.6, 22], [5, 19.8], [3.4, 19.4], [3.4, 15]].map(([r, y]) => [mm(r), mm(y)]), tip, up.toArray(), M.ivory, 48), turned(k, [[7.2, -9], [8.4, -8], [8.6, 0], [8.2, 3.2], [6.7, 3.2], [6.7, -9]].map(([r, y]) => [mm(r), mm(y)]), tip, up.toArray(), shade(M.brass, .08), 28));
  const collar = group(sleeve(-.0332, .03, s => mm(13.2), s => outer(Math.max(0, s)) + .0013, M.brass, 3), sleeve(-.034, -.029, s => mm(13.4), s => outer(0) + .0032, M.brass, 1), sleeve(.025, .03, outer, s => outer(s) + .0032, M.brass, 1));
  const rim = group(sleeve(L - .024, L + .0012, outer, s => outer(Math.min(s, L)) + .0011, M.brass, 3), sleeve(L - .003, L + .0022, s => bore(L) + .001, s => outer(L) + .0032, M.brass, 1), sleeve(L - .026, L - .022, outer, s => outer(s) + .0026, M.brass, 1));

  const D = .6, part = (name, note, node, explode, more) => ({ name, note, node, ...(explode ? { explode } : {}), ...more });
  const parts = [
    part('Mouthpiece', 'A round cup of ivory, as wide as that of a trombone. The lips swing in it.', mouth, [[-.02, .2, 0], [-.06, .26, -.06]]),
    part('Crook', 'A bent brass tube. It turns in its socket until the cup meets the lips.', crook, [-.02, .13, 0]),
    part('Brass socket', 'Holds the crook and keeps the end of the wood from splitting.', collar, [-.05, .02, 0]),
    part('Leather cover', 'Thin leather, shrunk tight around the wood. It keeps the seams from leaking.', cover, [[0, 0, D], [-D, 0, D]]),
    part('Finger holes', 'Three for each hand, where the fingers can reach them, and not where they would sound best.', group(drilled(outer, true), tips), null, { on: 'Leather cover' }),
    part('Front half', 'Walnut with the finger holes. Its half of the bore is carved by hand.', group(half(0, Math.PI), drilled(wood)), [[0, 0, D / 2], [-D / 2, 0, D / 2]]),
    part('Air column', 'What really sounds: a cone of air, 2.3 meters long with the crook.', air, [0, 0, 0]),
    part('Back half', 'The other half of the bore. Glue joins the two along the bends.', half(Math.PI, 2 * Math.PI), [[0, 0, -D / 2], [D / 2, 0, -D / 2]]),
    part('Bell ring', 'A band of brass around the open end.', rim, [[0, .05, 0], [.46, .05, -.46]]),
  ];

  const seam = l.cut(from, to, 180), breath = [...crookLine.slice(1)].reverse(), wavy = [{ on: 'Crook', pts: breath, dir: [0, 0, 1] }, { on: 'Air column', pts: [s0.p.toArray(), ...seam], dir: [0, 0, 1] }];
  const list = c => (c.length > 1 ? `${[...c].slice(0, -1).join(', ')} and ${c.at(-1)}` : c), covered = note => { const c = CHART[note - LOW]; return note === HALF ? 'Holes 1 to 5 are closed and hole 6 is half closed' : c.length === 6 ? 'All six holes are closed' : !c ? 'All holes are open' : `${c.length > 1 ? 'Holes' : 'Hole'} ${list(c)} ${c.length > 1 ? 'are' : 'is'} closed`; };
  const play = {
    low: LOW, high: LOW + CHART.length - 1, middle: midi('C3'),
    act(note, t = 0) { const c = note == null ? '' : CHART[note - LOW]; tips.forEach((g, i) => { const [x, y, z] = g.userData.rest; g.visible = c.includes(i + 1) || (note === HALF && i === 5); g.position.set(x + (note === HALF && i === 5 ? .009 : 0), y, z + .02 * (1 - ease(t, .09))); }); },
    wave(note) { return wavy.map(p => ({ ...p, kind: 'closed', k: partial(note, C2), size: .045 })); },
    say(note) {
      const n = partial(note, C2), near = C2 + Math.round(12 * Math.log2(n)), f = Math.round(hz(note));
      return `${covered(note)}. ${note === near ? `${f} Hz is a natural tone of the whole tube, partial ${n}, and it speaks well.` : note < C2 ? `The lips are slack and pull the lowest tone, ${pretty(C2)}, down to ${f} Hz.` : `The nearest natural tone of the tube is ${pretty(near)}, partial ${n}. ${CHART[note - LOW].length === 6 ? `The lips pull it ${note < near ? 'down' : 'up'} to ${f} Hz.` : `The small open holes help a little, and the lips have to hold ${f} Hz.`}`}`;
    },
  };
  return Object.assign(k.assembly({ id: 'serpent', name: meta.name, parts, dims: [.6, .95, .2] }), { play });
};
