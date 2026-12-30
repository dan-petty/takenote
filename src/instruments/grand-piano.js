// Concert grand of today, 274 cm long and 156 cm wide (Steinway model D, maker's page). The longest key is 62 cm long there. Measures in millimeters.
// The outline, the frame and the bridges follow the plan view in Conklin, Piano design factors, fig. 16 (KTH). The string lengths are the table in build/pianos.js,
// and the hammer hits a string at about 1/8 of its length, at less in the treble (Conklin, fig. 11). One string is drawn for each note, because three would lie closer than a line.
// The levers of the action stand as in piano-action.js, in a plain shape: its x is z + 407.6 here, and its y is y - 670.2.
import { hz } from '../core/music.js';
import { M, shade } from '../core/materials.js';
import { across, band, beside, chord, disc, harp, keyboard, level, post, round, row, slab, speaking } from './build/pianos.js';
import { smooth } from './build/shapes.js';
const { sin, cos, asin, min, max, hypot, PI } = Math, LOW = 21, HIGH = 108, BREAK = 40, LAST = 89; // E2 is the last string that crosses over, F6 the last one with a damper
export const meta = {
  id: 'grand-piano', name: 'Grand piano',
  caption: 'A concert grand of 2.74 meters. Press a key: its hammer rises, its damper leaves the string, and the string swings. The music desk is taken out here.',
  view: { az: .84, pol: 1.15 },
};

// Heights above the floor, and places along the piano: z = 0 is its front, and the tail is at -2742.
const STRING = 874, BOARD = 828, RIM = 985, UNDER = 600, BED = 676, KEYS = 740, STRIKE = -620, REACH = 130, HIGH_UP = 47, PIN = [STRING - HIGH_UP, STRIKE + REACH], BALANCE = [709.5, -354], FRONT = -19, RAD = PI / 180, REST = 19.45 * RAD, CHECK = 6.1 * RAD, OPEN = 38 * RAD;
const WIPPEN = [757, -582.3], JACK = [759.6, -482.7], LEVER = [788.1, -535.4], LIFTER = [732.5, -700.6], LET = .82; // the pins of the wippen, the jack, the repetition lever and the damper lever, as [y, z]. LET: the share of the way at which the jack slips out
const bend = [[-778, -240], [-778, -1000], [-778, -2000], [-778, -2560], [-732, -2679], [-590, -2731], [-354, -2742], [-118, -2702], [47, -2620], [130, -2490], [152, -2300], [180, -2030], [224, -1751], [283, -1492], [378, -1281], [543, -1093], [684, -987], [755, -905], [778, -780], [778, -600], [778, -240]];
const outer = smooth(bend.map(([x, z]) => [x, 0, z]), 150).map(p => [p.x, p.z]), inner = d => beside(outer, -d), belly = [[-696, -725], [350, -725], [520, -655], [696, -640]];
const lean = n => (n <= BREAK ? .158 + .054 * (n - LOW) / (BREAK - LOW) : n < 75 ? -.118 * (75 - n) / 34 : .05 * (n - 75) / 33), share = n => (n < 69 ? .121 - .006 * (n - LOW) / 48 : .115 - .035 * ((n - 69) / 39) ** 1.4); // how far a string leans to the side, and where the hammer hits it
const apart = n => (n <= BREAK ? -14 * max(0, 1 - (BREAK - n) / 10) : 14 * max(0, 1 - (n - BREAK - 1) / 10)); // the last bass string and the first plain one keep a gap for the bar of the frame, and so that they can cross

export default k => {
  const { bar, at, turn, cyl } = k, group = (...c) => k.group(...c.flat(3)), mm = v => v / 1000, black = M.black, rod = (a, b, r, hint, sides = 10) => bar(a.map(mm), b.map(mm), mm(r), hint, sides);
  const deck = keyboard({ low: LOW, high: HIGH, width: 23.55, front: FRONT, head: 50, long: 150, sharp: 95, tall: 12, pin: BALANCE, tail: [[-521, 727], [-556, 725], [-566, 713], [-641, 709], [-641, 697], [-566, 701], [-354, 709.5]], bend: apart, top: KEYS, naturals: M.ivory, sharps: M.ebony, wood: M.spruce });

  // Where each string lies: go(d) is its point d millimeters behind the hammer.
  const lines = Array.from({ length: HIGH - LOW + 1 }, (_, i) => { const n = LOW + i, s = lean(n), l = hypot(s, 1), long = speaking(n), before = long * share(n), x = deck.x(n) + apart(n), go = d => [x + s / l * d, STRIKE - d / l]; return { n, x, go, long, before, after: long - before, turn: -asin(s / l), from: go(-before), to: go(long - before) }; }), bass = lines.slice(0, BREAK - LOW + 1), plain = lines.slice(BREAK - LOW + 1), of = n => lines[n - LOW], over = l => (l.n <= BREAK ? 40 : 0), rise = (l, d) => STRING + over(l) * d / l.after; // the bass strings rise toward their bridge. At the hammer all have the same height
  // Behind its bridge a string goes down to the frame. Where it crosses the bridge at a small angle, it leaves the wood later.
  lines.forEach((l, i) => { const near = [lines[i - 1], lines[i + 1]].map(q => (q && over(q) === over(l) ? q : l)), t = near[1].to.map((v, c) => v - near[0].to[c]), u = l.to.map((v, c) => v - l.from[c]); l.leaves = 10 + 17 * hypot(...t) * hypot(...u) / Math.abs(t[0] * u[1] - t[1] * u[0]); l.ends = l.leaves + 48; });
  const point = ([x, z], y) => [x, y, z], pins = lines.map(l => point(l.go(-l.before - 40 - 18 * (l.n % 4)), STRING - 3)), path = l => [pins[l.n - LOW], point(l.from, rise(l, -l.before)), point(l.to, STRING + over(l)), point(l.go(l.after + l.leaves), STRING + over(l)), point(l.go(l.after + l.ends), over(l) ? 892 : 861)];

  // Case, legs and pedals.
  const arm = x => across(round([[-241, UNDER], [-2, UNDER], [-2, 770, 16], [-40, 812, 40], [-120, 836, 50], [-168, 975, 60], [-241, RIM]]), x, x + 82, black), beam = (a, b) => level(band([a, b], 70), UNDER + 20, BOARD - 40, shade(M.spruce, -.12));
  const cased = group(level([...outer, ...inner(60).reverse()], UNDER, RIM, black), level([...inner(60.5), ...inner(84).reverse()], UNDER + 10, BOARD, M.maple), arm(-778), arm(696), slab(-696, 696, UNDER + 2, BED, -729, -16, shade(M.spruce, -.2)), slab(-696, 696, UNDER + 10, 803.5, -760, -730, M.maple), level(band(belly, 30), 804, BOARD, M.maple), slab(-696, 696, RIM - 100, RIM - 4, -268, -242, black), slab(-696, 696, UNDER, KEYS - 20, -15, -3, black), beam([-560, -761], [-330, -2600]), beam([-120, -761], [-330, -2600]), beam([330, -761], [-60, -1900]), beam([-694, -1500], [120, -1900]), [-696, 614].map(x => slab(x, x + 82, BED + .5, 766, -170, -4, black)));
  const legs = group([[-620, -330], [620, -330], [-320, -2400]].map(([x, z]) => [slab(x - 85, x + 85, UNDER - 40, UNDER - .5, z - 85, z + 85, black), post(x, z, 124, 80, 106, UNDER - 40, black), post(x, z, 62, 62, 84, 106, black), at(turn(at(cyl(mm(38), mm(38), mm(26), M.brass, 24), 0, mm(-13), 0), 0, 0, PI / 2), mm(x), mm(38), mm(z)), [-20, 15].map(d => slab(x + d, x + d + 5, 38, 84, z - 14, z + 14, M.brass))]));
  const lyre = group(slab(-150, 150, UNDER - 34, UNDER + 1.5, -330, -210, black), [-1, 1].map(s => k.tube([[70, UNDER - 33], [98, 500], [114, 400], [84, 290], [58, 215], [66, 140]].map(([x, y]) => [x * s, y, -270].map(mm)), mm(17), black, 24, 10)), [-26, 0, 26].map(x => rod([x, 140, -270], [x, UNDER - 33, -270], 4, M.brass)), slab(-170, 170, 62, 142, -325, -215, black), [-1, 1].map(s => rod([s * 110, 110, -326], [s * 110, UNDER + 1, -600], 7, M.brass)), [-82, 0, 82].map(x => level(round([[x - 15, -214], [x - 13, -170, 20], [x - 27, -120, 20], [x - 24, -76, 22], [x + 24, -76, 22], [x + 27, -120, 20], [x + 13, -170, 20], [x + 15, -214]]), 76, 86, M.brass)));
  const fall = group(across(round([[-174, KEYS + 3], [-174, 842, 6], [-190, 872, 14], [-241, 886], [-241, 874], [-200, 860, 10], [-188, 840, 6], [-188, KEYS + 3]]), -695, 695, black), slab(-612, 612, KEYS + .5, KEYS + 3, -186, -172, M.felt));

  // The soundboard with its ribs and bridges. The ribs go across the grain.
  const hollow = [...inner(80).filter(([x, z]) => z < (x < 0 ? -725 : -640)), ...[...belly].reverse()], under = hollow.map(([x, z]) => [x, belly.some(b => b[0] === x) ? z - 40 : z]), board = level(hollow, BOARD, BOARD + 8, M.spruce), grain = [.416, -.909], rib = i => { const c = chord(under, [grain[0] * i * 140 - 640, grain[1] * i * 140 - 700], [grain[1], -grain[0]]); if (!c) return null; const [a, b] = c, l = hypot(b[0] - a[0], b[1] - a[1]), e = 40 / l, on = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return l > 240 && level(band([on(e), on(1 - e)], 26), BOARD - 24, BOARD - .5, shade(M.spruce, -.1)); };
  const ribs = group(Array.from({ length: 17 }, (_, i) => rib(i)).filter(Boolean)), far = (u, v, d) => { const l = hypot(u[0] - v[0], u[1] - v[1]); return [u[0] + (u[0] - v[0]) / l * d, u[1] + (u[1] - v[1]) / l * d]; }, spine = list => { const p = list.map(l => l.go(l.after + 10)); return smooth([far(p[0], p[3], 34), ...p.filter((_, i) => i % 5 === 0), p.at(-1), far(p.at(-1), p.at(-3), 20)].map(q => [q[0], 0, q[1]]), 64).map(q => [q.x, q.z]); }, long = spine(plain), short = spine(bass), bridges = group(level(band(long, 32), BOARD + 8.3, STRING - 1.2, M.maple), level(band(short, 32), BOARD + 8.3, STRING + 37, M.maple));

  // The iron frame: the front with the tuning pins, the plate at the tail and at the bent side, and the bars over the strings.
  const edge = lines.map(l => [l.from[0], max(l.from[1] - 14, STRIKE + 12)]).reverse(), web = [[-690, -274], [690, -274], [690, edge[0][1]], ...edge, [-690, edge.at(-1)[1]]];
  const main = [[-662, -290], [-662, -2380], [-640, -2450], [-590, -2440], ...beside(long, 22), [672, beside(long, 22).at(-1)[1]], [672, -290]], bay = [...beside(short, 22).reverse(), [-395, -2425], [-450, -2400], ...beside(long, 48).slice(4, 20), ...beside([short.at(-3), far(short.at(-1), short.at(-3), 10)], -24).slice(1), ...beside([short.at(-3), far(short.at(-1), short.at(-3), 10)], 22).slice(1)], eyes = [[-94, -2425, 40], [-28, -2239, 48], [2, -2051, 48], [36, -1767, 48], [66, -1544, 48], [102, -1332, 40], [252, -1062, 36], [366, -944, 34]];
  const strut = (pts, i, feet = 3) => { const p = smooth(pts.map(([x, z]) => [x, 0, z]), 24).map(q => [q.x, q.z]); return [level(band(p, 15), 908 - i, 945 + i, M.gold), feet & 1 && level(band(p.slice(0, 3), 15), 867.3, 907.5 - i, M.gold), feet & 2 && level(band(p.slice(-3), 15), 860.5, 907.5 - i, M.gold)]; }; // feet: 1 stands at the front, 2 at the back
  const frame = group(level([...inner(72).filter(([, z]) => z < -276), [706, -276], [-706, -276]], 848, 860, M.gold, [main, bay, ...eyes.map(([x, z, r]) => disc(x, z, r, 28))]), level(web, 860.4, 867, M.gold), eyes.map(([x, z, r]) => at(k.washer(mm(r + 9), mm(r), mm(8), M.gold, 32), mm(x), mm(860), mm(z))), strut([[-672, -285], [-660, -540], [-500, -1774], [-349, -2560]], 2), strut([[-334, -525], [-500, -1774], [-575, -2380], [-660, -2520]], 3, 2), strut([[-334, -285], [-334, -560], [-153, -1469], [-71, -1774], [120, -1998]], 4), strut([[-420, -285], [-345, -535]], 5, 1), strut([[153, -285], [153, -560], [165, -1210], [222, -1390]], 2), strut([[425, -285], [425, -560], [446, -1000]], 2),
    level(band([[-689, -528], [689, -602]], 20), 900.4, 943, M.gold), level(band([[-338, -535], [166, -1030]], 13), 910, 942, M.gold), slab(-689, -674, 860.4, 900, -540, -518, M.gold), slab(674, 689, 867.4, 900, -613, -592, M.gold), level(band(smooth(bass.map(l => l.go(l.after + l.ends)).filter((_, i) => i % 4 === 0 || i === bass.length - 1).map(([x, z]) => [x, 0, z]), 24).map(q => [q.x, q.z]), 20), 860.4, 890, M.gold),
    level(band(lines.filter(l => l.n > 71).map(l => l.from), 13), STRING + .8, 900, M.gold), row(at(k.box(mm(8), mm(14), mm(9), M.brass), 0, mm(-6.5), 0), lines.filter(l => l.n < 72).map(l => [l.from[0], rise(l, -l.before), l.from[1], l.turn])));
  const block = level([[-660, -292], [670, -292], [670, edge[0][1] + 24], ...edge.map(([x, z]) => [x, z + 24]), [-660, edge.at(-1)[1] + 24]], 838, 859.6, shade(M.maple, -.15)), tuning = row(cyl(mm(3.5), mm(3.2), mm(38), M.steel, 10), pins.map(([x, , z]) => [x, 867, z]));
  const steel = harp(plain.map(path), .9, M.steel), copper = harp(bass.map(path), i => 2.6 - i * .06, M.copper, 6);

  // Hammers, levers and dampers, each drawn around its own pin. Hammers are larger in the bass. The bump below the shank is the knuckle.
  const each = (piece, pin, last = HIGH) => row(piece, lines.filter(l => l.n <= last).map(l => [l.x, ...pin]));
  const sizes = [[LOW, 52, 13, 5.2], [53, 80, 11.4, 5], [81, HIGH, 9, 4.4]].map(([a, b, w, x]) => { const egg = (r, y0, y1, y2) => [...Array.from({ length: 11 }, (_, i) => [-REACH + r * cos(i / 10 * PI), y1 + (y2 - y1) * sin(i / 10 * PI)]), [-REACH - r * .42, y0], [-REACH + r * .42, y0]], where = lines.filter(l => l.n >= a && l.n <= b).map(l => [l.x, ...PIN]), piece = m => row(Object.assign(m, { rest: -REST }), where); return { a, b, rows: [piece(across(egg(w, 9, 31, HIGH_UP), -x, x, M.hair)), piece(across([[-REACH - 2, 40], [-REACH + 2, 40], [-REACH + 4.5, 4], [-REACH + 1, -26], [-REACH - 6, -26], [-REACH - 5, 4]], -x - .4, x + .4, M.pear)), piece(across([[3, -4], [3, 4], [-REACH + 4, 2.6], [-REACH + 4, -2.6], [-22, -3.6], [-20.5, -13], [-16.7, -14.7], [-13, -13], [-11.5, -4]], -2.8, 2.8, M.maple))] }; });
  const hammers = group(sizes.map(s => s.rows), slab(-640, 640, 810, 825.6, -473, -458, M.silver), slab(-640, 640, 826, 832.5, -486, -457, shade(M.maple, -.12))), swing = (n, a) => { const s = sizes.find(q => n <= q.b); for (const r of s.rows) r.set(n - s.a, a); };
  const bodies = each(across([[-4.8, 4.8], [32.7, 3.4], [41.7, 8.2], [42.3, 35.7], [51.5, 35.7], [52.3, 11.2], [62.7, 7.2], [104.3, 7.4], [104.3, -2.2], [77.7, -2.4], [73.7, -16.5], [48.7, -16.5], [44.7, -5.2], [-4.8, -4.8]], -4.6, 4.6, M.maple), WIPPEN), jacks = each(across([[-19.3, 47.4], [-13.6, 49.8], [4.5, 5.8], [27.7, 6.2], [27.3, 2.2], [4.7, -4.4], [-4.1, -4.4]], -2.2, 2.2, M.pear), JACK), levers = each(across([[-39, -12.9], [54.3, 28.1], [56.2, 23.7], [27.1, 10.5], [10.5, -1.5], [-3.1, -8], [-15.7, -9.1], [-37.1, -17.5]], -3.4, 3.4, M.pear), LEVER);
  const action = group(bodies, levers, jacks, slab(-640, 640, 731, 746, -576, -562.6, M.silver), slab(-640, 640, 787, 803, -464.6, -451.6, M.maple), slab(-640, 640, 775.5, 786.6, -461.5, -454.7, M.felt));
  const beds = lines.filter(l => l.n <= LAST).map(l => [...point(l.go(46), rise(l, 46) + (over(l) ? 1.4 : 0)), l.turn]), stops = [across([[-24, 6.2], [24, 6.2], [24, 13], [9, 21], [-9, 21], [-24, 13]], -4.6, 4.6, M.ebony), across([[-23, 1], [23, 1], [23, 6], [-23, 6]], -4.2, 4.2, M.felt), rod([0, -152, 0], [0, 7, 0], 1, M.brass, 5)].map(p => row(p, beds)), lifters = each(across([[-4.6, 4.7], [-4.6, -4.7], [8, -15.5], [68, -20.6], [68, -8.3], [7, -2.7]], -3, 3, M.maple), LIFTER, LAST);
  const dampers = group(stops, lifters, slab(-640, 362, 712, 740, -722, -706, M.walnut));
  // On each key: the screw that lifts the wippen, and the check that catches the hammer. They are drawn around the balance pin and move with the key.
  const onKey = (p, w, hint) => each(across(p.map(([z, y]) => [z - BALANCE[1], y - BALANCE[0]]), -w, w, hint), BALANCE), riders = [onKey([[-525, 726], [-517, 726], [-517, 738.5], [-521, 740.4], [-525, 738.5]], 4, M.brass), onKey([[-611, 709], [-608, 709], [-620, 757], [-623, 757]], 1.2, M.brass), onKey([[-622, 752], [-634, 755], [-642, 788], [-637, 793], [-629.5, 791]], 4.4, M.maple)];
  const keys = group(deck.node, riders, slab(-616, 616, BED + .5, 700, -60, -24, M.spruce), slab(-616, 616, BED + .5, 709, -372, -336, M.maple), slab(-616, 616, BED + .5, 696.5, -641, -603, M.felt));

  // The lid turns about its left edge. Its front part lies folded back on it.
  const side = -778.6, cover = beside(outer, 8).filter(([, z]) => z < -575).map(([x, z]) => [max(x, side), z]), hinge = [side, RIM - .4], leaf = group(level([[side, -575], ...cover, [786, -575]], hinge[1], hinge[1] + 20, black), level(round([[side, -577], [side, -925], [770, -925, 30], [786, -577]]), hinge[1] + 20.5, hinge[1] + 40, black), [-760, -1450, -2200].map(z => rod([side - 6.2, RIM, z], [side - 6.2, RIM, z - 90], 5, M.brass, 10))), lid = at(turn(at(leaf, -mm(hinge[0]), -mm(hinge[1]), 0), 0, 0, OPEN), mm(hinge[0]), mm(hinge[1]), 0);
  const prop = group(rod([742, RIM - 40, -815], [hinge[0] + 1470 * cos(OPEN) + 10, hinge[1] + 1470 * sin(OPEN) - 6, -815], 9, black, 14), slab(728, 750, RIM - 60, RIM - 20, -830, -800, M.brass));

  const place = [0, 0, 1.37], part = (name, note, node, explode, more) => ({ name, note, node, explode: explode.map(p => (Array.isArray(p) ? p.map(mm) : mm(p))), at: place, ...more });
  const parts = [
    part('Case', 'A strong frame of glued wood. It holds the soundboard at its edge.', cased, [0, 0, 0]),
    part('Legs', 'Three legs with brass wheels.', legs, [0, -280, 0]),
    part('Pedals', 'The right one lifts all dampers. The left one moves the hammers to the side.', lyre, [0, -280, 280]),
    part('Ribs', 'They make the thin soundboard stiff across its grain.', ribs, [0, 330, 0]),
    part('Soundboard', 'A thin plate of spruce. It gives the sound to the air.', board, [0, 600, 0]),
    part('Bridges', 'They carry the swinging of the strings into the soundboard.', bridges, [0, 800, 0]),
    part('Pin block', 'Hard wood that holds the tuning pins by friction.', block, [0, 600, 430]),
    part('Iron frame', 'Cast iron. It takes the pull of all strings.', frame, [0, 1160, 0]),
    part('Tuning pins', 'Turn one, and its string gets tighter and higher.', tuning, [0, 1330, 120]),
    part('Steel strings', 'Plain steel wire. The shortest one is 5 cm long.', steel, [0, 1600, 0]),
    part('Bass strings', 'Steel with copper around it. They cross over the others.', copper, [0, 1920, 0]),
    part('Keys', '52 white and 36 black ones. Each is a long seesaw of wood.', keys, [0, -60, 1000]),
    part('Wippens', 'Levers between the keys and the hammers, one for each key.', action, [0, 130, 1000]),
    part('Hammers', 'One for each key. They hit the strings from below.', hammers, [0, 300, 1000]),
    part('Dampers', 'Felt that keeps the strings still. The highest strings have none.', dampers, [0, 540, 1000]),
    part('Fallboard', 'Covers the keys when nobody plays.', fall, [0, 420, 1450]),
    part('Lid', 'Open, it sends the sound to the audience.', lid, [-1500, 1000, 0]),
    part('Lid prop', 'A stick that holds the lid open.', prop, [760, 400, 0]),
  ];

  // The way of the key, 0 to 1, moves all that belongs to it. The angles at the end of the way are those of the linkage in piano-action.js.
  let held = null; const put = (note, way, hammer) => {
    const i = note - LOW, a = asin(10 * way / (FRONT - BALANCE[1])), w = 4.36 * RAD * way, off = max(0, way - LET) / (1 - LET), up = pin => sin(w) * (pin[1] - WIPPEN[1]), d = 4.8 * RAD * max(0, way - .42) / .58;
    deck.set(note, a); for (const r of riders) r.set(i, a); bodies.set(i, -w); jacks.set(i, 6.5 * RAD * off - w, up(JACK)); levers.set(i, 4.28 * RAD * off - w, up(LEVER)); swing(note, hammer); if (note <= LAST) { lifters.set(i, -d); for (const r of stops) r.set(i, 0, 39 * sin(d)); }
  };
  const play = {
    low: LOW, high: HIGH, middle: 60,
    /** The key goes down in a tenth of a second. The jack slips out at the end, and the hammer flies to the string and falls back to its check. The damper stays up as long as the key is down. */
    act(note, t = 0) {
      if (held != null && held !== note) put(held, 0, -REST); held = note; if (note == null) return;
      const way = min(1, t / .09), fall = min(1, max(0, t - .09) / .14); put(note, way, fall ? -CHECK * fall : -REST * max(0, 1 - way));
    },
    wave(note) { const l = of(note); return [{ on: note <= BREAK ? 'Bass strings' : 'Steel strings', kind: 'string', k: 1, pts: [[l.from, rise(l, -l.before)], [l.to, STRING + over(l)]].map(([p, y]) => point(p, y).map((v, i) => mm(v) + place[i])), dir: [0, 1, 0], size: max(.014, min(.06, mm(l.long) * .045)) }]; },
    say(note) { const l = of(note), cm = v => (v < 95 ? (v / 10).toFixed(1).replace('.0', '') : Math.round(v / 10)); return `The string is about ${cm(l.long)} cm long and swings ${Math.round(hz(note))} times in a second. The hammer hits it about ${cm(l.before)} cm from its end.${note <= BREAK ? ' Copper wire makes it heavy, so it needs less length.' : note > LAST ? ' It is so short that it needs no damper.' : ''}`; },
  };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [1.572, 1.95, 2.742] }), { play });
};
