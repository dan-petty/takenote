// One key of a harpsichord: a slice through the action in its real size, and beside it the head of the jack, seven times larger.
// Plan of the slice: Fletcher and Beebe, Acoustics of the Harpsichord and Clavichord, Fig. 8.2. Measures in millimeters.
// The key lies along x with the player at -x. The string runs along x, in front of the jack. y = 0 is the underside of the bottom board.
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { arc, pipe, skin } from './build/shapes.js';
import { clamp, ease, mm, naturalShape } from './build/old-keys.js';

export const meta = {
  id: 'harpsichord-jack', name: 'One key of a harpsichord',
  caption: 'Left: the action in its real size. Right: the head of the jack, seven times larger. Hold a key: after the first pluck it goes on in slow motion.',
  view: {},
};
// The strings from C5 to C6 of a harpsichord by Andreas Ruckers, 1644: the sounding length, and how far from the nut the quill plucks. Source: Scholl, Stringing the Harpsichord, table 3.
const LENGTH = [359, 339, 320, 302, 285, 269, 254, 239, 225, 212, 200, 189, 178], PLUCK = [83, 81, 80, 79, 78, 77, 76, 75, 74, 73, 72, 71, 70], first = midi('C5'), last = midi('C6'), len = n => LENGTH[n - first], pluck = n => PLUCK[n - first];
// The way of the jack: it rises 7 mm. The quill meets the string at MEET, bends, and slips off at PLUCKS.
const RISE = 7, MEET = 1.4, PLUCKS = 4.4, SIDE = 5.2, REST = 1.5;

/** A jack in the scale s. Its own zero: the middle of its width and thickness, at the height of the quill. tall: how far the body goes down. */
function jack({ at, bar, box, extrude, group }, s, tall, cut = []) {
  const v = q => mm(q * s), side = (pts, wide, hint) => { const m = extrude(pts.map(([z, y]) => [v(z), v(y)]), v(wide), hint); m.geometry.rotateY(-Math.PI / 2); return m; };
  const body = extrude([[-6.3, -tall], ...cut, [6.3, -tall], [6.3, 10], [2.7, 10], [2.7, -17], [-2.7, -17], [-2.7, 10], [-6.3, 10]].map(p => p.map(v)), v(4), M.pear), dark = (x, y, z, w, h) => at(box(v(w), v(h), v(.1), M.hollow), v(x), v(y), v(z));
  const wood = side([[-1.3, 8.2], [1.9, 9], [1.9, -13], [.6, -16.4], [-1.3, -16.4]], 4.7, shade(M.boxwood, .14)), pin = bar([-v(6.6), v(-11), 0], [v(6.6), v(-11), 0], v(.45), M.brass, 12);
  const rows = Array.from({ length: 15 }, (_, i) => { const z = -2 + 8.6 * i / 14, t = clamp((z - 1.9) / 4.7), w = 1.15 - .5 * t, up = .45 * t, h = .42 - .24 * t; return [[-w, h * .3], [-w * .55, h], [w * .55, h], [w, h * .3], [w, -h], [-w, -h]].map(([x, y]) => [v(x), v(y + up), v(z)]); });
  const quill = skin(rows, M.ivory, { around: true, ends: true, flip: true }), P = quill.geometry.attributes.position, rest = P.array.slice(), bend = down => { for (let i = 0; i < P.count; i++) { const t = clamp((rest[3 * i + 2] / v(1) - 1.9) / 4.7); P.array[3 * i + 1] = rest[3 * i + 1] - v(down * t * t); } P.needsUpdate = true; };
  const spring = pipe([[0, -24, -1.4], [0, -21, -2.7], [0, -14, -2.9], [0, -6, -2.3], [0, -1, -1.7]].map(p => p.map(v)), v(.26), M.black, { sides: 8 });
  const cloth = side([[-1.6, 10.8], [7.4, 10.8], [7.4, REST + .1], [2.05, REST + .1], [2.05, 4], [-1.6, 4]], 1.7, M.felt); cloth.geometry.translate(v(-4.5), 0, 0);
  /** Turns a piece about the pin of the tongue. */
  const swing = (o, a) => { o.rotation.x = -a; o.position.set(0, v(-11) * (1 - Math.cos(a)), v(-11) * Math.sin(a)); };
  return { v, body: group(body, dark(-4.5, 4.1, 2.03, 1.7, 5.7)), wood: group(wood, dark(0, -.5, 1.93, 2.6, 1)), pin, quill, bend, spring, cloth, swing };
}

/** Where the action is at the time t: the height h of the jack, the way it goes, and the time since the last pluck. */
function phase(t) {
  if (t < .14) { const h = RISE * ease(0, .14, t); return { h, up: true, since: h > PLUCKS ? t - .08 : -1 }; } if (t < 1.8) return { h: RISE, up: true, since: t - .08 };
  const q = (t - 1.8) % 6.4, first = t < 1.8 + 6.4, from = first ? t - .08 : q + 1.4;
  if (q < 1) return { h: RISE - (RISE - 2.3) * ease(0, 1, q), since: from }; if (q < 2.7) return { h: 2.3 - 1.95 * (q - 1) / 1.7, since: from }; if (q < 2.9) return { h: .35 * (1 - (q - 2.7) / .2), since: q < 2.8 ? from : -1 };
  if (q < 3.4) return { h: 0, since: -1 }; if (q < 5) return { h: PLUCKS * (q - 3.4) / 1.6, up: true, since: -1 }; return { h: PLUCKS + (RISE - PLUCKS) * ease(5, 5.15, q), up: true, since: q - 5 };
}

export default k => {
  const { group, at, box, cyl, extrude, bar, assembly } = k, slab = (x0, x1, y0, y1, hint, z0 = -14, z1 = 14) => at(box(mm(x1 - x0), mm(y1 - y0), mm(z1 - z0), hint), mm((x0 + x1) / 2), mm(y0), mm((z0 + z1) / 2));
  const Q = 168.5, STRING = Q + REST, DECK = STRING - 16;

  // The slice of the case, with the parts that carry the key.
  const wall = extrude([[-163, 0], [333, 0], [333, 192], [40, 192], [32, 212], [-32, 212], [-40, 192], [-163, 192]].map(p => p.map(mm)), mm(5), shade(M.varnish, .16)); wall.position.z = mm(-16.7);
  const shell = group(wall, slab(-278, 333, 0, 9, M.varnish), slab(319, 333, 9.3, 192, shade(M.varnish, .1)), slab(-163, -152, 50, 205, shade(M.varnish, .08)), slab(18, 34, 82, 150.6, M.maple), slab(46, 62, 9.3, 74, M.maple), slab(303, 318.6, 122, 150.6, M.maple));
  const frame = group(slab(-140, -118, 9.3, 23, M.maple), slab(-262, -246, 9.3, 14, M.maple), slab(-262, -246, 14, 16.4, M.felt), slab(12, 30, 9.3, 20.5, M.maple), slab(12, 30, 20.5, 23.8, M.felt), at(cyl(mm(1.1), mm(1.1), mm(27), M.brass, 12), mm(-129), mm(23), 0));

  // The key of a C: its head is wide, and its tail leaves room for the short key beside it. It turns on the pin of the balance rail.
  const plan = { x: 0, left: -11.1, right: 11.1, cutL: -11.1, cutR: 3.4 }, along = (pts, h, y, hint, holes) => { const m = extrude(pts.map(([x, z]) => [z * -1, x]), mm(h), hint, holes); m.geometry.rotateX(Math.PI / 2).translate(0, mm(y - h / 2), 0); return m; }, wood = naturalShape(plan, 259, 36, -26);
  wood[3] = [mm(9), mm(223)]; wood[4] = [mm(9), mm(-26)]; wood[5] = [mm(-9), mm(-26)]; wood[6] = [mm(-9), mm(223)];
  const arcade = [8.4, 5.4].map(r => { const g = pipe(arc([mm(-259.3), mm(26.2), 0], mm(r), 0, Math.PI, 14, [0, 0, 1]), mm(.55), M.boxwood, { sides: 8 }); return g; }), keyBody = group(along(wood, 15, 39, M.spruce), along(naturalShape(plan, 260, 36, 152), 3, 42, M.ebony), [-256.5, -227].map(x => slab(x, x + .8, 42, 42.35, M.grey, -11, x < -240 ? 11 : 3.4)), arcade, slab(-9, 9, 39.05, 40.4, M.felt, -6, 6)), key = group(keyBody);
  const PIN = [mm(-129), mm(24)], tilt = h => { const a = Math.asin(h / 129); keyBody.rotation.z = a; keyBody.position.set(PIN[0] - (PIN[0] * Math.cos(a) - PIN[1] * Math.sin(a)), PIN[1] - (PIN[0] * Math.sin(a) + PIN[1] * Math.cos(a)), 0); };

  // The jack, its guides and its rail.
  const slot = (hole, x0, x1, y, h, hint) => { const m = extrude([[x0, -14], [x1, -14], [x1, 14], [x0, 14]].map(p => p.map(mm)), mm(h), hint, [[[-hole[0], -hole[1]], [hole[0], -hole[1]], [hole[0], hole[1]], [-hole[0], hole[1]]].map(p => p.map(mm))]); m.geometry.rotateX(Math.PI / 2).translate(0, mm(y + h / 2), 0); return m; };
  const small = jack(k, 1, Q - 40.5), tongue = group(small.wood, small.quill), runner = group(small.body, small.pin, small.spring, small.cloth, tongue), rail = group(slab(-24, 24, 189, 208, shade(M.varnish, -.08)), slab(-24, -17, 180, 189, shade(M.varnish, -.08)), slab(17, 24, 180, 189, shade(M.varnish, -.08)), slab(-14, 14, 186.3, 189, M.felt, -13.5, 13.5));

  // What the string runs over: the tuning pin and the nut on the wrestplank, the bridge and the hitch pin on the soundboard.
  const wedge = hint => { const m = extrude([[-7, 0], [7, 0], [2.4, 15.6], [-.8, 15.6]].map(p => p.map(mm)), mm(26), hint); return group(at(m, 0, mm(DECK), 0), at(cyl(mm(.55), mm(.55), mm(5), M.brass, 8), mm(.8), mm(DECK + 14), mm(SIDE - 1.1))); }, nut = wedge(M.pear), bridge = wedge(M.pear);
  const tuner = at(cyl(mm(2.3), mm(2.3), mm(46), M.steel, 16), mm(-134), mm(DECK - 14), mm(SIDE + 2.6)), flatTop = at(box(mm(2.6), mm(11), mm(5.6), M.steel), mm(-134), mm(DECK + 32), mm(SIDE + 2.6)), plank = group(slab(-150, -14, DECK - 30, DECK, M.maple), tuner, flatTop, nut), board = group(slab(18.3, 318.6, DECK - 3, DECK, M.spruce), slab(303, 318.6, DECK + .3, DECK + 7, M.pear), at(cyl(mm(.9), mm(.9), mm(13), M.brass, 10), mm(309), mm(DECK), mm(SIDE + 1)), bridge);

  // The string: from the tuning pin over the nut to the quill, to the bridge and to the hitch pin. Each piece is a bar of the length 1.
  const wire = () => { const g = cyl(mm(.42), mm(.42), 1, M.steel, 8); g.geometry.rotateZ(-Math.PI / 2); return g; }, lines = [wire(), wire(), wire(), wire()], lay = (o, x0, y0, x1, y1) => { o.position.set(mm(x0), mm(y0), mm(SIDE)); o.rotation.z = Math.atan2(y1 - y0, x1 - x0); o.scale.x = mm(Math.hypot(x1 - x0, y1 - y0)); };
  const string = (n, up) => { const a = -pluck(n), b = a + len(n); nut.position.x = mm(a); bridge.position.x = mm(b); lay(lines[0], -134, DECK + 9, a, STRING); lay(lines[1], a, STRING, 0, STRING + up); lay(lines[2], 0, STRING + up, b, STRING); lay(lines[3], b, STRING, 309, DECK + 9); };

  // The head of the same jack, seven times larger, with a piece of the string.
  const S = 7, X = .06, Z = -.26, big = jack(k, S, 32, [[-3.4, -30.6], [-1.6, -33.4], [1.4, -29.8], [3.6, -32.8]]), HIGH = mm(33.4 * S), spot = [X, HIGH, Z], cord = at(bar([-big.v(13), 0, 0], [big.v(13), 0, 0], big.v(.3), M.steel, 14), 0, big.v(REST), big.v(SIDE)), cordBox = group(cord), bigQuill = group(big.quill), bigTongue = group(big.wood), bigCloth = group(big.cloth), bigSpring = group(big.spring), bigPin = group(big.pin), bigBody = group(big.body), bigAll = [bigBody, bigCloth, bigSpring, bigPin];

  const wave = { on: 'String', kind: 'string', k: 1, pts: [[0, mm(STRING), mm(SIDE)], [0, mm(STRING), mm(SIDE)]], dir: [0, 1, 0], size: 0 };
  /** Puts all parts where they are when the jack stands h millimeters high. */
  const pose = (n, { h, up, since }, t) => {
    const pull = up && h > MEET && h < PLUCKS ? h - MEET : 0, lift = pull * .65, back = up ? 0 : .16 * (h > 1.2 ? 1 - ease(1.2, 2.3, h) : ease(.1, .35, h)), ring = since >= 0 ? Math.exp(-since / 1.6) : 0;
    tilt(h); runner.position.y = mm(Q + h); small.swing(tongue, back); small.bend(pull * .75); string(n, lift);
    const y = big.v(h); for (const o of bigAll) o.position.y = y; big.swing(bigTongue, back); big.swing(bigQuill, back); bigTongue.position.y += y; bigQuill.position.y += y; big.bend(pull * .75); cordBox.position.y = big.v(lift) + mm(7) * ring * Math.cos(t * 3.2 * Math.PI);
    wave.pts[0][0] = mm(-pluck(n)); wave.pts[1][0] = mm(len(n) - pluck(n)); wave.size = mm(15) * ring;
  };
  pose(first, { h: 0, up: true, since: -1 }, 0);

  const parts = [
    { name: 'Case', note: 'A slice of the wooden box that carries all parts.', node: shell, explode: [0, 0, 0] },
    { name: 'Key frame', note: 'The key turns on the pin of the middle rail.', node: frame, explode: [0, .03, .075] },
    { name: 'Key', note: 'A lever. The finger pushes the front down, and the far end goes up.', node: key, explode: [0, .06, .115] },
    { name: 'Jack', note: 'A thin slip of pear wood. It stands loose on the far end of the key.', node: runner, explode: [0, .085, .06] },
    { name: 'Lower guide', note: 'Holds the foot of the jack in its place.', node: slot([6.7, 2.4], -13, 17.7, 100, 6, M.boxwood), explode: [0, .0, .06] },
    { name: 'Register', note: 'A slotted strip that can slide sideways and turn this row of jacks on or off.', node: slot([6.7, 2.4], -12, 16, DECK - 6, 6, M.boxwood), explode: [0, .06, .06] },
    { name: 'Jack rail', note: 'Stops the jack from below with soft cloth. Without it the jack would jump out.', node: rail, explode: [0, .2, .06] },
    { name: 'Pin block', note: 'A thick hardwood block that holds the tuning pin and the nut.', node: plank, explode: [-.05, .12, .06] },
    { name: 'Soundboard', note: 'Thin spruce. The bridge brings the shaking of the string to it.', node: board, explode: [.05, .06, .06] },
    { name: 'String', note: 'Brass or steel wire. Only the piece between nut and bridge sounds.', node: group(lines), explode: [0, .16, .06] },
    { name: 'Jack head', note: 'The top of the jack with a slot for the tongue.', node: bigBody, at: spot, explode: [0, 0, 0] },
    { name: 'Tongue', note: 'It can swing back, but not forward.', node: bigTongue, at: spot, explode: [[0, 0, .12], [0, .03, .12]] },
    { name: 'Tongue pin', note: 'The axle of the tongue.', node: bigPin, at: spot, explode: [.11, 0, 0] },
    { name: 'Quill', note: 'A pick cut from a feather or from plastic. It bends, and then the string slips off.', node: bigQuill, at: spot, explode: [[0, 0, .22], [0, .02, .22]] },
    { name: 'Spring', note: 'A stiff bristle that pushes the tongue back to its place.', node: bigSpring, at: spot, explode: [[0, 0, -.05], [.09, 0, -.05], [.09, .09, -.05]] },
    { name: 'Damper', note: 'A flag of felt that rests on the string and keeps it quiet.', node: bigCloth, at: spot, explode: [[0, .02, .05], [-.05, .02, .05]] },
    { name: 'String, enlarged', n: 10, call: false, node: cordBox, at: spot, explode: [0, .045, .22] },
  ];
  const play = {
    low: first, high: last, middle: first,
    act(n, t = 0) { if (n == null) pose(first, { h: 0, up: true, since: -1 }, 0); else pose(n, phase(t), t); },
    wave: () => [wave],
    say: n => `On a harpsichord of 1644 this string is ${len(n)} mm long, and the quill plucks it ${pluck(n)} mm from its end. It swings ${Math.round(hz(n))} times in a second.`,
  };
  return Object.assign(assembly({ id: meta.id, name: meta.name, parts, dims: [mm(610), mm(230), mm(260)] }), { play });
};
