// The pickup of an electric guitar: a single coil, and a humbucker behind it, on a board with six short strings. Measures in millimeters.
// Sources: magnets 4.8 wide and 12 to 19 long, coil 12 wide, plates 2 thick, about 8350 turns of AWG 42 wire (0.06 thick), poles of a humbucker 19 apart, 4500 turns in each of its coils: Zollner, Physics of the Electric Guitar, 5.1 and 5.2.
// The strings lie 10.4 apart, which is 52 over all (Wikipedia, Pickup: 48 to 55). The other measures are read from photos and are estimates.
import { M, shade, sounding } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { oval, real, round, tools } from './build/electric.js';
import { skin } from './build/shapes.js';
export const meta = {
  id: 'pickup', name: 'The guitar pickup',
  caption: 'Magnets in a coil of thin wire. Press a key or a letter: the string swings over the magnets, and the colored lines show the current.',
  view: { target: [.03, .03, 0], height: .2 },
};

const X = [-26, -15.6, -5.2, 5.2, 15.6, 26], TUNING = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(midi), GAUGE = [.62, .54, .46, .4, .36, .32], SINGLE = 41, HUM = -36, GAP = 19 / 2, REST = 84, CUT = 10.4, WINDOW = .02;

export default k => {
  const { group, at, cyl, box, bar, many, tube, weld, revolve, turn } = k, { flat, face } = tools(k), base = 9, yString = base + 32;
  const copies = (g, z, y, hint) => many(g, X.map(x => [x, y, z]), hint), ring = (o, y) => o.map(([x, z]) => [x, y, z]);
  /** A winding: a wall with a fine wave, so that one sees turns of wire. The real turns are ten times finer. */
  const winding = (long, wide, z, y0, y1) => { const n = Math.round((y1 - y0) / .42); return group(skin(Array.from({ length: n + 1 }, (_, i) => ring(oval(long + (i % 2 ? .5 : 0), wide + (i % 2 ? .5 : 0), [0, z], 0, 9), y0 + (y1 - y0) * i / n)), {}, { around: true }), face(oval(long, wide, [0, z], 0, 9), y1, true, {}), face(oval(long, wide, [0, z], 0, 9), y0, false, {})); };
  /** A cover, open below, with holes for the poles. Its right end is cut off at x = CUT, so that one sees the coil. */
  const hood = (outer, inner, y0, y1, holes, hint) => { const clip = o => { const n = o.length, i = o.findIndex(([x], j) => x < CUT && o[(j + n - 1) % n][0] >= CUT), row = [...o.slice(i), ...o.slice(0, i)].filter(([x]) => x < CUT); return [[CUT, row[0][1]], ...row, [CUT, row.at(-1)[1]]]; }, out = clip(outer), rim = clip(inner); return weld(group(flat([...out, ...rim.reverse()], y0, y1 - 1.2 - y0, {}), flat(out, y1 - 1.21, 1.21, {}, holes.filter(([x]) => x < CUT).map(([x, z]) => oval(5.5, 5.4, [x, z], 0, 8)))), hint); };

  // The board with two rests and the strings.
  const rest = s => { const z = s * REST, m = k.extrude([[-4, 0], [4, 0], [2.4, yString - base - 1.6], [0, yString - base], [-2.4, yString - base - 1.6]], 66, M.bone); m.geometry.rotateY(Math.PI / 2).translate(0, base, z); return m; }, pins = s => many(cyl(1.9, 1.9, 5, {}, 12), X.map(x => [x, base, s * (REST + 9)]), M.nickel);
  const board = group(flat(round(-50, 64, -99, 99, 5), 0, base, M.pear), [1, -1].map(s => [rest(s), pins(s)]).flat());
  const strings = group(X.map((x, i) => { const r = GAUGE[i], hint = i < 3 ? M.nickel : M.steel; return group(bar([x, yString, -REST], [x, yString, REST], r, hint, 8), [1, -1].map(s => bar([x, yString, s * REST], [x, base + 3, s * (REST + 9)], r, hint, 6))); }));

  // The single coil: two plates on six magnets, and the wire around the magnets.
  const y = base + 4, coilTop = y + 14, small = z => [oval(70, 18.4, [0, z], 0, 12), oval(67.6, 16, [0, z], 0, 12)];
  const eyes = [-19, 19], lowPlate = group(flat(oval(84, 23, [0, SINGLE], 0, 12), y, 2, M.black, X.map(x => oval(4.7, 4.6, [x, SINGLE], 0, 6))), many(k.washer(1.8, .9, .8, {}, 14), eyes.map(x => [x, y + 2, SINGLE + 9.6]), M.brass), many(revolve([[0, 0], [2.7, 0], [2.4, 1.1], [0, 1.4]], {}, {}, 14), [[-38.5, y + 2, SINGLE], [38.5, y + 2, SINGLE]], M.nickel), many(cyl(1.4, 1.4, y - base, {}, 8), [[-38.5, base, SINGLE], [38.5, base, SINGLE]], M.nickel));
  const coil = weld(winding(64, 13, SINGLE, y + 2.1, coilTop - .1), M.copper), highPlate = flat(oval(66, 15.2, [0, SINGLE], 0, 12), coilTop, 1.8, M.black, X.map(x => oval(4.7, 4.6, [x, SINGLE], 0, 6)));
  const magnets = copies(cyl(2.38, 2.38, 18, {}, 20), SINGLE, y + .3, shade(M.iron, .22)), cover = hood(...small(SINGLE), y + 2.2, coilTop + 3.8, X.map(x => [x, SINGLE]), M.ivory);

  // The humbucker: a bar magnet below two coils. Its north pole feeds the slugs, its south pole the screws.
  const yb = base + 1.4, yc = yb + 5.6, bz = [HUM + GAP, HUM - GAP], ground = group(flat(round(-34.5, 34.5, HUM - 19, HUM + 19, 3), yb, 1, M.brass), [-1, 1].map(s => at(box(9, 1, 13, M.brass), s * 39, yb, HUM)), many(revolve([[0, 0], [2.7, 0], [2.4, 1.1], [0, 1.4]], {}, {}, 14), [[-40, yb + 1, HUM], [40, yb + 1, HUM]], M.nickel));
  const bed = group(at(box(63.5, 3.2, 12.6, M.iron), 0, yb + 1.1, HUM), at(box(63.5, 3.2, 5, M.steel), 0, yb + 1.1, HUM - GAP), at(box(63.5, 3.2, 5, M.maple), 0, yb + 1.1, HUM + GAP + 1.5));
  const bobbin = (z, poles) => group(flat(oval(67, 17.6, [0, z], 0, 12), yc, 1.2, M.black), weld(winding(65, 15.8, z, yc + 1.3, yc + 7.7), M.copper), flat(oval(67, 17.6, [0, z], 0, 12), yc + 7.8, 1.4, M.black), poles);
  const slugs = bobbin(bz[0], copies(cyl(2.4, 2.4, 13.8, {}, 20), bz[0], yb + 1.4, M.steel)), head = weld(group(revolve([[0, 0], [2.5, 0], [2.5, 1.2], [2, 1.9], [0, 2.1]], {}, {}, 18), at(cyl(1.5, 1.5, 17.5, {}, 12), 0, -17.4, 0))), screws = bobbin(bz[1], group(copies(head, bz[1], yc + 9.3, M.nickel), many(box(4.2, .3, .7, {}), X.map(x => [x, yc + 11.3, bz[1], .5]), M.black)));
  const lid = hood(round(-35.4, 35.4, HUM - 19.6, HUM + 19.6, 4), round(-34.4, 34.4, HUM - 18.6, HUM + 18.6, 3), yb + 1.3, yc + 11, X.map(x => [x, bz[1]]), M.nickel);

  // Two wires leave each pickup. The current in them is drawn as a line: 20 thousandths of a second from left to right.
  const edge = 58, wire = (pts, hint) => tube(pts, .8, hint, 48, 8), leads = group(eyes.map((x, i) => wire([[x, y + 2.6, SINGLE + 9.6], [x + 5, base + 3, SINGLE + 13.5 + i], [40, base + 1.6, SINGLE + 13 - i * 3], [50, base + 3.5, SINGLE + 5 - i * 4], [edge - 3, base + 8, SINGLE + 1.4 - i * 2.8]], i ? M.white : M.black)), [0, 1].map(i => wire([[34, yb + 3, HUM + 10 - i * 3], [42, base + 2, HUM + 11 - i * 3], [50, base + 4, HUM + 5 - i * 3], [edge - 3, base + 8, HUM + 1.4 - i * 2.8]], i ? M.white : M.black)), [SINGLE, HUM].map(z => group(at(box(9, 11, 11, M.black), edge, base + 2.4, z), at(turn(cyl(3.4, 3.4, 3, M.brass, 16), 0, 0, -Math.PI / 2), edge + 4.5, base + 8, z))), [SINGLE, HUM].map(z => at(box(8, 2.4, 9, M.pear), edge, base, z)));
  const N = 340, LONG = 116, trace = (z, size, hum) => { const m = tube([[0, 0, 0], [LONG / 2, 0, 0], [LONG, 0, 0]], .75, M.grey, N, 6); m.geometry.translate(edge + 7.4, base + 8, z); m.frustumCulled = false; return { m, size, hum }; }, traces = [trace(SINGLE, 6, 1.7), trace(HUM, 10.5, 0)], current = group(traces.map(q => q.m), [SINGLE, HUM].map(z => at(turn(cyl(1.6, 1.6, 1.6, M.brass, 12), 0, 0, -Math.PI / 2), edge + 7.4 + LONG, base + 8, z)));

  const part = (name, note, node, explode) => ({ name, note, node: real(node), explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(v => v / 1000)) });
  const parts = [
    part('Board', 'Holds the strings above the magnets, as the guitar does.', board, [0, 0, 0]),
    part('Lower plate', 'Stiff fiber. The ends of the wire leave the coil here.', lowPlate, [0, 26, 0]),
    part('Coil', 'About 8,000 turns of copper wire, only 0.06 mm thin.', coil, [0, 58, 0]),
    part('Upper plate', 'Together with the lower one it keeps the wire in its place.', highPlate, [0, 82, 0]),
    part('Magnets', 'One for each string. They turn the string itself into a magnet.', magnets, [0, 112, 0]),
    part('Cover', 'Plastic lets the magnetic field pass. It is cut open here to show the coil.', cover, [0, 150, 0]),
    part('Base plate', 'Carries the humbucker and shields it from below.', ground, [0, 26, -16]),
    part('Bar magnet', 'One magnet feeds both rows of poles: north to one, south to the other.', bed, [0, 54, -16]),
    part('Coil with slugs', 'The first coil. Its steel slugs carry the north pole up to the strings.', slugs, [0, 92, 4]),
    part('Coil with screws', 'The second coil, wound the other way. A screw sets the volume of its string.', screws, [0, 92, -44]),
    part('Metal cover', 'Keeps electric noise away. It is cut open here to show both coils.', lid, [0, 150, -20]),
    part('Leads', 'Two wires for each pickup. They end at the amplifier.', leads, [34, 0, 0]),
    part('Current', 'The weak current over time. The humbucker gives more, and no hum.', current, [62, 0, 0]),
    part('Strings', 'Steel, or nickel over steel. The magnets must be able to act on them.', strings, [0, 190, 0]),
  ];

  const rows = traces.map(({ m, size, hum }) => { const p = m.geometry.attributes.position; return { p, size, hum, y: Float32Array.from({ length: p.count }, (_, i) => p.getY(i)), s: Float32Array.from({ length: p.count }, (_, i) => (p.getX(i) * 1000 - edge - 7.4) / LONG) }; });
  /** The string for a note: the highest one that can sound it. */
  const pick = note => TUNING.reduce((s, open, i) => (note >= open ? i : s), 0);
  const play = {
    low: TUNING[0], high: midi('C#6'), middle: midi('E3'),
    act(note, t = 0) {
      const f = note == null ? 0 : hz(note), full = f ? Math.min(1, t / .06) * (.55 + .45 * Math.exp(-t * .8)) : 0;
      for (const { m } of traces) sounding(m, f > 0);
      for (const { p, y, s, size, hum } of rows) { for (let i = 0; i < p.count; i++) { const u = s[i], soft = Math.min(1, u * 12, (1 - u) * 12); p.setY(i, y[i] + full * soft * .001 * (size * Math.sin(2 * Math.PI * f * WINDOW * u - t * 5) + hum * Math.sin(2 * Math.PI * 60 * WINDOW * u - t * 1.4))); } p.needsUpdate = true; }
    },
    wave(note) { const x = X[pick(note)], at = z => [x, yString, z].map(v => v / 1000); return [{ on: 'Strings', kind: 'string', k: 1, pts: [at(-REST), at(REST)], dir: [0, 1, 0], size: .005 }]; },
    say(note) { const f = hz(note); return `The string comes close to the magnet ${Math.round(f)} times in a second. Each time the coil gives one wave of current. The colored lines show ${WINDOW * 1000} thousandths of a second, so you see ${(f * WINDOW).toFixed(1)} waves.`; },
  };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [.24, .05, .2] }), { play });
};
