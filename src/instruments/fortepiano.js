// Viennese piano of about 1790 with five octaves, F1 to F6. Measures in millimeters.
// Size: a copy of a Walter piano of 1790, 221 x 98 x 31 cm (P. McNulty), and pianos by Hofmann, 213 x 97 x 29 cm, four legs of 59 cm, and Schmidt, 214 x 102 x 84 cm (Met Museum 503677, 505526).
// The keys, the row of hammers and the pins follow the photos of the Schmidt piano, and the bridge and the bent side the plan view of a piano by Boehm (Met Museum 503202).
// String lengths of the Boehm piano: F1 1732 mm, hit at 166 mm, C5 270 mm, hit at 32 mm, F7 55 mm, hit at 5 mm. The other lengths are a curve through these. Heights inside the case are estimates.
import { hz } from '../core/music.js';
import { M, shade } from '../core/materials.js';
import { across, band, beside, chord, harp, keyboard, level, post, round, row, slab } from './build/pianos.js';
import { smooth } from './build/shapes.js';
const { sin, cos, asin, min, max, hypot, atan2, PI } = Math, LOW = 29, HIGH = 89, BRASS = 36;
export const meta = {
  id: 'fortepiano', name: 'Fortepiano',
  caption: 'A piano from Vienna of about 1790. Small hammers with leather lie on the keys and look toward the player. Press a key and watch one jump. The music desk is taken out here.',
  view: { az: .84, pol: 1.12 },
};

// Heights above the floor. z = 0 is the front, and the tail is at -2211. The case is wider on the left of the keys.
const UNDER = 590, TOP = 880, LEFT = -505, RIGHT = 485, KEYS = 706, STRING = 792, BOARD = 776, FRONT = -24, BALANCE = [684, -232], REACH = FRONT - BALANCE[1], OPEN = 50 / 180 * PI;
// The hammer turns about PIN, a pin in a brass fork on the key. Its tail, the beak, is BEAK long. At the string its head has gone up by UP, and it stands upright there.
const PIN = [722, -476], ARM = 92, BEAK = 15, DIP = 6, SLIP = .7, LET = 5 / DIP, HIT = LET + .12, RISE = s => (BALANCE[1] - PIN[1]) * s * DIP / REACH, STRIKE = PIN[1] + ARM, FAR = hypot(ARM, STRING - .5 - PIN[0] - RISE(HIT)), UP = atan2(STRING - .5 - PIN[0] - RISE(HIT), ARM) - asin(24 / FAR), HOPPER = [677, -495.5];
const speaking = n => { const o = (72 - n) / 12; return 270 * 2 ** (.95 * o - .184 * max(0, o - 1.6) ** 2); }, share = n => (n < 72 ? .096 + .023 * (n - LOW) / 43 : .119 - .029 * (n - 72) / 29);
const side = smooth([[-560, -2211], [-505, -2211], [-440, -2208], [-375, -2188], [-298, -2140], [-228, -2050], [-172, -1920], [-118, -1737], [-40, -1490], [43, -1247], [105, -1050], [183, -850], [270, -715], [370, -608], [485, -520], [600, -438]].map(([x, z]) => [x, 0, z]), 110).map(p => [p.x, p.z]);
const end = (x, d) => { const p = beside(side, -d), i = p.findIndex((q, j) => p[j + 1][0] >= x), [a, b] = [p[i], p[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }; // where the bent side is at x, d millimeters inside
const around = (d, z) => { const [a, b] = [LEFT + d, RIGHT - d]; return [[a, z], [a, end(a, d)], ...beside(side, -d).filter(([x]) => x > a + 1 && x < b - 1), [b, end(b, d)], [b, z]]; }; // the outline of the case, d millimeters inside, open at the front
const edge = (z, d) => { const p = beside(side, -d), i = p.findIndex((q, j) => p[j + 1][1] >= z), [a, b] = [p[i], p[i + 1]]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); }; // how far the bent side is to the right at z, d millimeters inside
/** The field from x = a to b and from z0 to z1, as far as it lies d millimeters inside the bent side. */
const field = (a, b, z0, z1, d) => { const [p, q] = [z0, z1].map(z => (z > side.at(-1)[1] - d ? b : min(b, edge(z, d)))); return [[a, z1], ...(p > a ? [[a, z0], [p, z0]] : [[a, end(a, d)]]), ...beside(side, -d).filter(([x, z]) => x > max(a, p) + 1 && x < b - 1 && z > z0 && z < z1), ...(q < b || p === b ? [] : [[b, end(b, d)]]), [q, z1]]; };

export default k => {
  const { bar, at, turn } = k, group = (...c) => k.group(...c.flat(3)), mm = v => v / 1000, wood = M.walnut, plain = shade(M.spruce, -.12), rod = (a, b, r, hint, sides = 8) => bar(a.map(mm), b.map(mm), mm(r), hint, sides);
  const deck = keyboard({ low: LOW, high: HIGH, width: 22.7, front: FRONT, head: 41, long: 142, sharp: 99, tall: 10, pin: BALANCE, tail: [[-486, 703], [-486, 684]], top: KEYS, naturals: M.ebony, sharps: M.bone, wood: M.spruce });
  const lines = Array.from({ length: HIGH - LOW + 1 }, (_, i) => { const n = LOW + i, long = speaking(n), before = long * share(n), x = deck.x(n); return { n, x, long, before, from: STRIKE + before, to: STRIKE + before - long }; }), of = n => lines[n - LOW], each = f => lines.map(f);

  // Case, legs and knee levers.
  const arm = x => across([[-159.5, UNDER], [-5, UNDER], [-5, 726], [-12, 738], [-159.5, TOP]], x, x + 16, wood), molding = group(level([...around(-3, -4.6), ...around(.3, -4.6).reverse()], UNDER + .5, UNDER + 14, wood), slab(LEFT - 3, RIGHT + 3, UNDER + .5, UNDER + 14, -4.6, -2, wood)), cased = group(molding, level([...around(0, -160), ...around(16, -160).reverse()], UNDER, TOP, wood), arm(LEFT), arm(RIGHT - 16), slab(LEFT + 16.5, RIGHT - 16.5, UNDER, 694, -18, -6, wood), level(around(16.5, -18.5), UNDER, UNDER + 14, plain), [[LEFT + 16.5, -414], [414, RIGHT - 16.5]].map(([a, b]) => slab(a, b, UNDER + 14.5, 714, -166, -19, wood)));
  const legs = group([[-458, -72], [438, -72], [438, -466], [-420, -2110]].map(([x, z]) => [slab(x - 37, x + 37, 505, UNDER - .5, z - 37, z + 37, wood), post(x, z, 60, 33, 45, 504.5, wood), post(x, z, 41, 36, 0, 44.5, wood)]));
  const lever = s => [level(round([[s * 12, -58], [s * 132, -58], [s * 132, -185], [s * 462, -185], [s * 462, -426], [s * 442, -426], [s * 442, -205, 8], [s * 132, -205], [s * 12, -205, 8]]), 560, 572, wood), slab(min(s * 12, s * 132), max(s * 12, s * 132), 572.5, UNDER - .5, -76, -58, wood)];
  const knees = group(lever(-1), lever(1), rod([-452, 572, -419], [-452, 814, -419], 5, M.pear), rod([446, 572, -398], [446, 773, -398], 5, M.pear));

  // The wooden frame and the soundboard.
  const beam = (a, b, y0, y1) => level(band([a, b], 42), y0, y1, plain);
  const frame = group(level(around(17, -443), 745, BOARD - 3.5, plain, [around(50, -530)]), level(field(LEFT + 17, RIGHT - 17, -556, -531, 17.5), UNDER + 14.5, 744.5, plain), [-900, -1270, -1650].map(z => beam([LEFT + 17, z], [edge(z, 17.5) - 9, z], UNDER + 14.5, 650)), beam([-330, -556.5], [-330, -2120], 650.5, 706), beam([200, -556.5], [-150, -1560], 650.5, 706), beam([-60, -556.5], [-240, -1960], 650.5, 706), [[LEFT + 17, -416, -462], [416, RIGHT - 17, 452]].map(([a, b, c]) => [slab(a, b, UNDER + 14.5, 747.5, -364, -172, plain), level(c < 0 ? [[a, -530.5], [c, -530.5], [c, -364.5], [a, -364.5]] : field(c, b, -530.5, -364.5, 17.5), UNDER + 14.5, 744.5, plain)]));
  const sheet = around(17, -441), board = level(sheet, BOARD - 3, BOARD, M.spruce), inside = around(56, -540), ribs = [0, 1, 2, 3, 4, 5, 6].map(i => chord(inside, [-300, -640 - 220 * i], [.95, .31])).filter(Boolean).map(c => level(band(c, 14), BOARD - 14, BOARD - 3.3, plain));
  const spine = [[lines[0].x - 45, lines[0].to - 105], ...lines.filter((_, i) => i % 5 === 0).map(l => [l.x, l.to]), [lines.at(-1).x + 22, lines.at(-1).to + 7]], bridge = level(band(smooth(spine.map(([x, z]) => [x, 0, z]), 70).map(p => [p.x, p.z]), 13), BOARD + .3, STRING - .8, M.walnut);
  const rail = level([...around(16.5, 0).slice(1, -1), ...around(48, 0).slice(1, -1).reverse()], BOARD + .3, BOARD + 13, M.maple), hitch = l => end(l.x, 34) + 2, pin = (r, y, hint) => rod([0, -y, 0], [0, 6, 0], r, hint, 6), hitched = row(pin(1, 6, M.steel), lines.map(l => [l.x, BOARD + 16, hitch(l)]));

  // The pin block with its nut, the pins and the strings, two for each note.
  const pair = l => [-1.7, 1.7].map((d, j) => ({ ...l, x: l.x + d, j: 2 * (l.n - LOW) + j })), peg = s => [s.x, STRING + 2, -178 - 10.5 * (s.j % 3)], block = group(across([[-168, 748], [-168, 780], [-374.3, 780], [-360, 748]], LEFT + 17, RIGHT - 17, M.maple), level(band(smooth(lines.filter((_, i) => i % 5 === 0).map(l => [l.x + (l.n === LOW ? -8 : l.n === HIGH ? 8 : 0), 0, l.from]), 50).map(p => [p.x, p.z]), 4), 780.3, STRING - .8, M.walnut));
  const strung = lines.flatMap(pair), thread = s => [peg(s), [s.x, STRING, s.from], [s.x, STRING, s.to], [s.x, BOARD + 17, hitch(s)]], isBrass = s => s.n <= BRASS, strings = group(harp(strung.filter(isBrass).map(thread), .55, M.brass), harp(strung.filter(s => !isBrass(s)).map(thread), .45, M.steel)), tuning = row(rod([0, -28, 0], [0, 18, 0], 2.4, M.iron, 8), strung.map(peg));

  // On each key: the brass fork for the hammer, a post on which the hammer rests, and a pad for the damper. They are drawn around the balance pin and move with the key.
  const onKey = (p, ...x) => row(across(p.map(([z, y]) => [z - BALANCE[1], y - BALANCE[0]]), ...x), each(l => [l.x, ...BALANCE])), fork = [[-480, 703.2], [-472, 703.2], [-472, 721], [-476, 725.5], [-480, 721]];
  const riders = [onKey(fork, -4.4, -2.9, M.brass), onKey(fork, 2.9, 4.4, M.brass), onKey([[-394, 703.2], [-387, 703.2], [-387, 719.4], [-394, 719.4]], -2.4, 2.4, M.felt), onKey([[-425, 703.2], [-413, 703.2], [-413, 705], [-425, 705]], 2.9, 4.8, M.felt)];
  const bed = [slab(-413, 413, UNDER + 14.5, 676, -60, -34, plain), slab(-413, 413, UNDER + 14.5, 683.5, -246, -218, plain), slab(-413, 413, UNDER + 14.5, 680, -470, -444, plain), slab(-413, 413, 680.2, 683.7, -470, -444, M.felt)], keys = group(deck.node, riders, bed);
  // A hammer around its pin. The head leans forward by UP at rest, so that it stands straight under the string.
  const tip = [sin(UP), cos(UP)], place = (u, v) => [FAR * cos(asin(24 / FAR)) + tip[0] * v + tip[1] * u, 24 + tip[1] * v - tip[0] * u], stick = across([[-BEAK, 1.5], [-BEAK, -1.5], [-4, -2.5], [100, -2.1], [100, 2.1], [-4, 2.5]], -2.3, 2.3, M.pear);
  const sizes = [[LOW, 48, 5, 4.6], [49, 68, 4.5, 4.2], [69, HIGH, 4, 3.8]].map(([a, b, r, w]) => { const spots = lines.filter(l => l.n >= a && l.n <= b).map(l => [l.x, ...PIN]); return { a, b, rows: [row(across([place(-r * .8, -28), place(r * .8, -28), place(r, -9), place(-r, -9)], -w, w, M.pear), spots), row(across([place(-r - .4, -13), place(r + .4, -13), ...Array.from({ length: 9 }, (_, i) => place((r + .4) * cos(i / 8 * PI), -5 + 5 * sin(i / 8 * PI)))], -w, w, shade(M.leather, .15)), spots), row(stick, spots)] }; });
  const hammers = group(sizes.map(s => s.rows)), swing = (n, up, rise) => { const s = sizes.find(q => n <= q.b); for (const r of s.rows) r.set(n - s.a, -up, rise); };
  // The escapement: a small sprung block for each key. Its nose holds the beak down until the hammer has gone up far enough.
  const nose = PIN[0] + 1.5 + SLIP - HOPPER[0], hoppers = row(across([[-3.2, 0], [3.2, 0], [3.2, nose], [6, nose], [6, nose + 3], [3.2, nose + 10], [-3.2, nose + 10]], -4, 4, M.pear), each(l => [l.x, ...HOPPER])), escape = group(hoppers, slab(-413, 413, UNDER + 14.5, HOPPER[0] - .4, -514, -489, M.maple), row(rod([0, -2, 0], [0, 40, 7], .7, M.brass, 5), each(l => [l.x, HOPPER[0], -508.5])));
  // Dampers: thin sticks that stand on the keys and reach up between the strings. They slide in a rack that the left knee lever lifts.
  const stops = [across([[-5, KEYS - .8 - STRING], [5, KEYS - .8 - STRING], [5, 36], [-5, 36]], 3, 5.8, M.pear), across([[-6, 4.3], [6, 4.3], [6, 13], [-6, 13]], -5, 2.9, M.pear), across([[-5.5, .7], [5.5, .7], [5.5, 4.2], [-5.5, 4.2]], -4.6, 2.6, M.leather)].map(p => row(p, each(l => [l.x, STRING, -419])));
  const dampers = group(stops, [-435, -412.4].map(z => slab(LEFT + 17, RIGHT - 17, 800, 824, z, z + 9.4, wood)), [LEFT + 17, RIGHT - 37].map(x => slab(x, x + 20, 800, 824, -425.4, -412.6, wood)));
  const cloth = group(slab(LEFT + 17, 456, 774, 781.8, -403, -393, M.pear), slab(-413, 413, 782, 783.6, -403, -390.4, M.felt));

  const name = group(slab(LEFT + 17, RIGHT - 17, 716, 872, -168, -158, wood), [738, 850].map(y => slab(-440, 420, y, y + 3, -157.8, -157, M.boxwood)), [-440, 417].map(x => slab(x, x + 3, 741.2, 849.8, -157.8, -157, M.boxwood)));
  // The lid turns about its left edge. It has a frame with three panels below, and its front part lies folded back on it.
  const hinge = [LEFT - .6, TOP - .4], cover = [[hinge[0], -404], [hinge[0], -2215], ...beside(side, 4).filter(([x]) => x > hinge[0] + 1 && x < RIGHT + 3), [RIGHT + 4, end(RIGHT, 0) - 3], [RIGHT + 4, -404]], panels = [[-2110, -1580], [-1525, -1010], [-955, -462]].map(([a, b]) => field(LEFT + 58, RIGHT - 54, a, b, 58)), leaf = group(level(cover, hinge[1], hinge[1] + 2.7, wood, panels), level(cover, hinge[1] + 3, hinge[1] + 10, wood), slab(hinge[0], RIGHT + 4, hinge[1] + 10.5, hinge[1] + 20.5, -648, -406, wood), [-560, -1250, -1940].map(z => rod([LEFT - 4.2, TOP, z], [LEFT - 4.2, TOP, z - 70], 3.5, M.brass))), lid = at(turn(at(leaf, -mm(hinge[0]), -mm(hinge[1]), 0), 0, 0, OPEN), mm(hinge[0]), mm(hinge[1]), 0);
  const prop = group(rod([RIGHT - 24, TOP - 58, -480], [hinge[0] + 850 * cos(OPEN) + 6, hinge[1] + 850 * sin(OPEN) - 6, -480], 7, M.maple, 4), slab(RIGHT - 30, RIGHT - 17, TOP - 80, TOP - 50, -492, -468, wood));

  const spot = [0, 0, 1.105], part = (label, note, node, explode, more) => ({ name: label, note, node, explode: explode.map(mm), at: spot, ...more });
  const parts = [
    part('Case', 'Thin walls of walnut. The whole piano weighs about 90 kg.', cased, [0, 0, 0]),
    part('Legs', 'Four square legs that get thinner toward the floor.', legs, [0, -260, 0]),
    part('Knee levers', 'Pedals for the knees. The left one lifts all dampers, the right one moves the cloth.', knees, [0, -330, 300]),
    part('Wooden frame', 'Beams of wood hold the pull of the strings. There is no iron frame.', frame, [0, 330, 0]),
    part('Soundboard', 'A thin plate of spruce with ribs below. It gives the sound to the air.', group(board, ribs), [0, 600, 0]),
    part('Bridge', 'It carries the swinging of the strings into the soundboard.', bridge, [0, 790, 0]),
    part('Hitch rail', 'The far ends of the strings hang on its pins.', group(rail, hitched), [0, 980, 0]),
    part('Pin block', 'Hard wood that holds the tuning pins. The strings start at its thin rail.', block, [0, 760, 420]),
    part('Tuning pins', 'Turn one, and its string gets tighter and higher.', tuning, [0, 1010, 420]),
    part('Strings', 'Two thin ones for each note. They all run straight away from the player.', strings, [0, 1260, 0]),
    part('Keys', 'Dark long keys and light short ones, 61 in all.', keys, [0, -40, 960]),
    part('Hammers', 'Thin sticks with small heads in leather. They look toward the player.', hammers, [0, 190, 960]),
    part('Escapement', 'A small sprung block for each key. It lets the hammer go just before the string.', escape, [0, -30, 640]),
    part('Dampers', 'They fall on the strings when you let the keys go.', dampers, [0, 430, 960]),
    part('Moderator', 'A strip of cloth that can slide between hammers and strings.', cloth, [0, 590, 960]),
    part('Nameboard', 'The board behind the keys. It hides the hammers.', name, [0, 420, 1370]),
    part('Lid', 'Open, it sends the sound to the listeners.', lid, [-1150, 900, 0]),
    part('Lid prop', 'A plain stick that holds the lid open.', prop, [650, 420, 0]),
  ];

  let held = null; const put = (note, down, up, lean) => { const a = asin(DIP * down / REACH), rise = RISE(down); deck.set(note, a); for (const r of riders) r.set(note - LOW, a); swing(note, up, rise); hoppers.set(note - LOW, -lean); for (const r of stops) r.set(note - LOW, 0, max(0, rise * (BALANCE[1] + 419) / (BALANCE[1] - PIN[1]) - .2)); }, tilt = down => max(-asin(DIP * down / REACH), asin(max(0, RISE(down) - SLIP) / BEAK));
  const play = {
    low: LOW, high: HIGH, middle: 60,
    /** The key goes down in 80 thousandths of a second. The block holds the beak, so the hammer swings up. It is let go at 5 of the 6 mm, flies on alone, and falls back on its post. */
    act(note, t = 0) {
      if (held != null && held !== note) put(held, 0, 0, 0); held = note; if (note == null) return;
      const down = min(1, t / .08), free = max(0, t / .08 - LET), fly = min(1, free / (HIT - LET)), back = min(1, max(0, t / .08 - HIT) / .9), low = tilt(0) - asin(DIP * down / REACH);
      put(note, down, free ? (back ? UP + (low - UP) * back ** 1.4 : tilt(LET) + (UP - tilt(LET)) * fly) : tilt(down), .045 * min(1, back * 3));
    },
    wave(note) { const l = of(note); return [{ on: 'Strings', kind: 'string', k: 1, pts: [l.from, l.to].map(z => [mm(l.x), mm(STRING), mm(z) + spot[2]]), dir: [0, 1, 0], size: max(.012, min(.06, mm(l.long) * .045)) }]; },
    say(note) { const l = of(note), cm = v => (v < 95 ? (v / 10).toFixed(1).replace('.0', '') : Math.round(v / 10)); return `Two thin strings, about ${cm(l.long)} cm long, swing ${Math.round(hz(note))} times in a second. The hammer hits them about ${cm(l.before)} cm from their near end.`; },
  };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [.998, 1.63, 2.215] }), { play });
};
