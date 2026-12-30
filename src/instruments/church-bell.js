// A church bell hung for ringing, with crown loops, an oak headstock and a full wheel. Measures in millimeters.
// The bell has the width, the height and the partials of a bell that was measured in a laboratory: R. Perrin, T. Charnley and J. DePont, "Normal modes of the modern English church bell", Journal of Sound and Vibration 90 (1983): 702 x 566 mm, 214 kg.
// The curve of its wall is drawn after profiles of bells. With bronze of 8600 kg per cubic meter it weighs 209 kg. The hanging follows Plate 27 of H. B. Walters, "Church Bells" (1908), and the wheel photos of old towers.
import { M, shade } from '../core/materials.js';
import { arc, pipe, smooth } from './build/shapes.js';
import { clamp, mix, mm, polar } from './build/skins.js';
export const meta = { id: 'church-bell', name: 'Church bell', caption: 'A bell in its frame. Press a field: the clapper strikes, the bell turns, or one of its five main tones shows how the bronze bends. The bend is drawn much larger and slower than it is.', view: {} };

const R = mm(351), H = mm(566), DROP = mm(48), AXIS = mm(805), REACH = mm(34), PI = Math.PI;
// Half of the section, as shares of R and H, from the lip up. Outside, then inside and back to the lip.
const OUT = [[1, 0], [.997, .022], [.975, .066], [.938, .112], [.893, .152], [.835, .198], [.772, .262], [.715, .345], [.672, .44], [.641, .54], [.617, .64], [.6, .74], [.588, .82], [.576, .875], [.552, .922], [.506, .957], [.44, .978], [.36, .988], [.3, 1], [0, 1]];
const INN = [[0, .955], [.3, .95], [.42, .936], [.488, .908], [.524, .865], [.543, .8], [.558, .72], [.575, .62], [.597, .52], [.626, .42], [.664, .325], [.708, .245], [.752, .175], [.778, .12], [.79, .082], [.825, .05], [.885, .022], [.955, .004], [.985, 0]];
const WIRES = [.176, .19, .765, .78, .865]; // raised lines around the bell

// The five tones that a founder tunes. m: how many times the rim swings out and in around the bell, so 2m lines stand still. still: the height of the still circle as a share of H. The paper gives it along the wall: 16, 29, 10 and 29 cm from the rim (tables 1 and 2). low: it lies near the rim.
const TONES = [
  { note: 62, name: 'Hum', hz: 292.7, m: 2, say: 'an octave below the note that you hear. It lasts longest.' }, { note: 73.99, name: 'Prime', hz: 585.9, m: 2, low: true, still: .246, say: 'the same pitch as the note that you hear.' },
  { note: 77, name: 'Tierce', hz: 692.9, m: 3, still: .461, say: 'a minor third above the prime. It gives the bell its sad color.' }, { note: 81, name: 'Quint', hz: 882.5, m: 3, low: true, still: .159, say: 'a fifth above the prime.' },
  { note: 86, name: 'Nominal', hz: 1172, m: 4, still: .461, say: 'an octave above the prime. The ear makes the note of the bell from it and two higher tones.' },
];
/** How far the wall swings at a height from 0 at the rim to 1 at the head. The head stays still. */
const slope = ({ m, low, still }, h) => { const u = 1 - clamp(h / .97), c = 1 - still / .97; return !still ? u ** 1.7 : low ? -Math.sin(PI * u / c) * (u > c ? 1.25 : .8) : u < c ? -.3 * Math.sin(PI * u / c) : Math.sin(PI / 2 * (u - c) / (1 - c)); };
// The strike, the swing and the prime have the same pitch. A hundredth of a semitone keeps their numbers apart.
const STRIKE = 74, SWING = 74.01, SLOW = 1.6, STROKE = 2.25, HIT = .26; // 1600 changes in an hour are one stroke in 2.25 s; the clapper hits when the bell is a quarter of a second past its lowest point

export default k => {
  const { T, group, at, turn, bar, box, cyl, ball, extrude, revolve, washer, weld, slab } = k, iron = shade(M.iron, -.12), oak = shade(M.pear, .16), dark = shade(M.pear, .06), stout = shade(M.pear, -.04), TOP = -DROP, LIP = TOP - H;

  // The bell. When it opens, a quarter of it comes off as a piece of its own.
  const long = smooth(OUT.slice(0, -2).map(([r, h]) => [r * R, h * H, 0]), 38).map(p => [p.x, p.y]), wall = y => { const i = Math.max(1, long.findIndex(p => p[1] >= y)), [a, p] = long[i - 1], [b, q] = long[i]; return mix(a, b, (y - p) / (q - p)); };
  const side = [...long.filter(([, y]) => WIRES.every(w => Math.abs(w * H - y) > mm(4))), ...WIRES.flatMap(w => [[-3.4, 0], [-2.2, 4], [1.4, 4], [3.4, 0]].map(([y, out]) => [wall(w * H + mm(y)) + mm(out), w * H + mm(y)]))].sort((a, b) => a[1] - b[1]);
  const inside = smooth(INN.slice(1).map(([r, h]) => [r * R, h * H, 0]), 30).map(p => [p.x, p.y]), section = [...side, [OUT.at(-2)[0] * R, H], [0, H], [0, INN[0][1] * H], ...inside].map(([r, y]) => [r, y + LIP]);
  const GAP = 1.35, FROM = PI / 4 - GAP / 2, whole = revolve(section, { crease: .7 }, M.bronze, 72), open = revolve(section, { open: GAP, start: FROM, crease: .7 }, M.bronze, 72), piece = revolve(section, { open: 2 * PI - GAP, start: FROM + GAP, crease: .7 }, M.bronze, 72);
  // Each point knows its place in the five shapes: the wall goes out and in, and a little sideways, because the rim does not stretch.
  const skins = [whole, open, piece].map(o => { const list = []; o.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position, rest = Float32Array.from(p.array); list.push({ p, rest, ways: TONES.map(q => { const w = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = rest[i * 3], z = rest[i * 3 + 2], r = Math.hypot(x, z); if (r < 1e-6) continue; const a = Math.atan2(x, z), s = slope(q, (rest[i * 3 + 1] - LIP) / H), c = s * Math.cos(q.m * a), t = -s * Math.sin(q.m * a) / q.m; w[i * 2] = (c * x + t * z) / r; w[i * 2 + 1] = (c * z - t * x) / r; } return w; }) }); }); return { o, list }; });
  let calm = true; const flex = a => { const rest = a.every(v => !v); if (rest && calm) return; calm = rest; for (const { o, list } of skins) if (o.visible || rest) for (const { p, rest: r, ways } of list) { const v = p.array, n = p.count; v.set(r); for (let q = 0; q < 5; q++) { const w = ways[q], h = a[q]; if (h) for (let i = 0; i < n; i++) { v[i * 3] += h * w[i * 2]; v[i * 3 + 2] += h * w[i * 2 + 1]; } } p.needsUpdate = true; } };
  const crown = weld(group(cyl(mm(30), mm(24), mm(70), {}, 20), at(revolve([[0, 0], [mm(24), 0], [mm(38), mm(24)], [mm(38), mm(38)], [mm(30), mm(44)], [0, mm(44)]], { crease: .6 }, {}, 20), 0, mm(68), 0), [1, 3, 5, 7, 9, 11].map(q => { const a = q * PI / 6 + (q % 6 === 3 ? 0 : (q % 6 === 1 ? .05 : -.05)), P = (r, y) => polar(mm(r), a, mm(y)); return pipe(smooth([P(82, -2), P(86, 16), P(108, 50), P(112, 76), P(100, 92), P(70, 94), P(30, 88)], 20), t => mm(14.5 + 3 * Math.cos(PI * Math.min(1, t * 1.6))), {}, { sides: 12 }); })), shade(M.bronze, -.05)); crown.geometry.translate(0, TOP, 0);

  // The clapper hangs from a staple under the head, a little below the axis.
  const HANG = TOP - mm(62), LONG = mm(494), LEAN = Math.asin((.786 * R - mm(43)) / LONG), clapper = group(revolve([[0, -LONG - mm(100)], [mm(17), -LONG - mm(100)], [mm(20), -LONG - mm(92)], [mm(16), -LONG - mm(48)], [mm(26), -LONG - mm(36)], [mm(39), -LONG - mm(20)], [mm(43), -LONG], [mm(39), -LONG + mm(20)], [mm(27), -LONG + mm(36)], [mm(15), -LONG + mm(52)], [mm(11), -LONG * .55], [mm(12), -mm(34)], [0, -mm(34)]], { crease: .4 }, iron, 28), weld(group(turn(at(washer(mm(24), mm(9), mm(16), {}, 24), 0, -mm(8), 0), 0, 0, PI / 2), at(cyl(mm(12), mm(13), mm(20), {}, 16), 0, -mm(40), 0)), iron));
  const hinge = at(clapper, 0, HANG, 0), staple = group(weld(group([-1, 1].map(s => at(box(mm(7), mm(74), mm(30), {}), s * mm(15), HANG - mm(16), 0)), at(box(mm(37), mm(8), mm(30), {}), 0, HANG + mm(50), 0), at(cyl(mm(9), mm(9), mm(36), {}, 14), 0, HANG + mm(54), 0)), iron), bar([-mm(26), HANG, 0], [mm(26), HANG, 0], mm(8), M.steel, 14), at(turn(cyl(mm(13), mm(13), mm(7), iron, 6), 0, 0, PI / 2), mm(29), HANG, 0));

  // The headstock with its iron: straps that hold the crown, plates and nuts on top, and the pins on which it turns.
  const S0 = -mm(392), S1 = mm(432), THICK = mm(86), RISE = mm(278), stock = extrude([[S0, -mm(34)], [-mm(140), -mm(34)], [-mm(132), mm(76)], [-mm(112), mm(92)], [mm(112), mm(92)], [mm(132), mm(76)], [mm(140), -mm(34)], [S1, -mm(34)], [S1, RISE - mm(30)], [S1 - mm(60), RISE], [S0 + mm(60), RISE], [S0, RISE - mm(30)]], 2 * THICK, stout);
  const strap = (s, e) => { const a = [s * mm(58), mm(20), e * mm(102)], b = [s * mm(128), RISE - mm(6), e * mm(102)], flat = pipe([a, a.map((v, i) => mix(v, b[i], .5)), b], mm(7), {}, { sides: 10 }); return group(flat, pipe(arc([s * mm(55), mm(8), e * mm(88)], mm(19), -PI * .1, PI * 1.1, 12, [0, 0, e], [0, -1, 0]), mm(7), {}, { sides: 10 }), bar(b, [b[0], RISE + mm(34), b[2]], mm(7), {}, 10), at(cyl(mm(14), mm(14), mm(12), {}, 6), b[0], RISE + mm(11), b[2])); };
  const straps = group(weld(group([-1, 1].flatMap(s => [-1, 1].map(e => strap(s, e)))), iron), [-1, 1].map(s => at(slab(mm(44), mm(10), mm(250), mm(6), shade(iron, .08)), s * mm(128), RISE + mm(.5), 0)));
  const gudgeons = group([[S0, -1, -mm(560)], [S1, 1, mm(572)]].map(([x, s, end]) => group(bar([x - s * mm(20), 0, 0], [end, 0, 0], mm(19), M.steel, 24), weld(group(at(box(mm(150), mm(10), 2 * THICK + mm(4), {}), x - s * mm(77), -mm(44.5), 0), [-1, 1].flatMap(e => [40, 118].map(q => at(cyl(mm(10), mm(10), mm(9), {}, 6), x - s * mm(q), -mm(53), e * mm(56))))), iron), s > 0 && bar([S1, 0, 0], [S1 + mm(6), 0, 0], mm(32), iron, 28))));

  // The wheel: a rim with a groove for the rope. Two uprights and a block hold it on the end of the headstock, short spokes stiffen it, and two iron rods keep it from leaning.
  const WX = -mm(424), W = mm(520), round = outline => { const m = revolve(outline, { crease: .8 }, stout, 88); m.geometry.rotateZ(PI / 2); return m; }, q = mm(23), rim = round([[mm(452), -q], [W, -q], [W, -q + mm(8)], [mm(496), -q + mm(12)], [mm(496), q - mm(12)], [W, q - mm(8)], [W, q], [mm(452), q]]);
  const board = (z, y0, y1, w, thick, a = 0) => { const m = box(mm(thick), mm(y1 - y0), mm(w), dark); m.geometry.translate(0, mm(y0), mm(z)).rotateX(a); return m; }, UP = 62;
  const spokes = group([-1, 1].map(e => board(e * UP, -455, 455, 46, 24)), [0, PI].flatMap(a => [-45, 0, 45].map(d => board(0, d ? 118 : 84, 458, d ? 36 : 44, d ? 17 : 20, a + PI / 2 + d * PI / 180))), board(0, -80, 80, 2 * UP + 60, 32));
  const rods = [-1, 1].map(e => { const a = [mm(210), mm(150), e * mm(93)], b = [WX + mm(14), -mm(286), e * mm(286)]; return weld(group(bar(a, b, mm(6), {}, 10), bar([a[0], a[1], e * (THICK - mm(6))], [a[0], a[1], e * mm(104)], mm(11), {}, 6), bar([WX + mm(6), b[1], b[2]], [WX + mm(24), b[1], b[2]], mm(11), {}, 6)), iron); });
  const wheel = group(at(group(rim, spokes), WX, 0, 0), rods);

  // The rope is tied to the rim. It lies in the groove as far as the wheel has turned, and goes down to its pulley.
  const GROOVE = mm(505), PULL = { z: GROOVE, y: mm(74) - AXIS }, TIE = .6, N = 52, SIDES = 8, cord = mm(9), ropeSkin = k.mesh(new T.BufferGeometry(), M.gut), dots = new Float32Array((N + 1) * SIDES * 3), nor = new Float32Array(dots.length), idx = [], path = new Float32Array((N + 1) * 2);
  for (let i = 0; i < N; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES; idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); } ropeSkin.geometry.setIndex(idx); ropeSkin.geometry.setAttribute('position', new T.BufferAttribute(dots, 3)); ropeSkin.geometry.setAttribute('normal', new T.BufferAttribute(nor, 3)); ropeSkin.frustumCulled = false;
  const under = -2 * Math.atan(-PULL.y / GROOVE), draw = phi => { // angles from the front (+z) up. Between 0 and `under` the rope does not touch the wheel
    const tie = TIE + phi, leave = tie > 0 ? 0 : Math.max(tie, under), arcs = N - 14; for (let i = 0; i <= arcs; i++) { const a = mix(tie, leave, i / arcs); path[i * 2] = GROOVE * Math.cos(a); path[i * 2 + 1] = GROOVE * Math.sin(a); }
    const z0 = path[arcs * 2], y0 = path[arcs * 2 + 1]; for (let i = arcs + 1; i <= N; i++) { const t = (i - arcs) / 14; path[i * 2] = mix(z0, PULL.z, t); path[i * 2 + 1] = mix(y0, PULL.y - mm(60), t); }
    for (let i = 0; i <= N; i++) { const p = Math.max(0, i - 1), n = Math.min(N, i + 1); let dz = path[n * 2] - path[p * 2], dy = path[n * 2 + 1] - path[p * 2 + 1]; const l = Math.hypot(dz, dy) || 1; dz /= l; dy /= l; for (let j = 0; j < SIDES; j++) { const b = j / SIDES * 2 * PI, c = Math.cos(b), s = Math.sin(b), o = (i * SIDES + j) * 3; nor[o] = s; nor[o + 1] = dz * c; nor[o + 2] = -dy * c; dots[o] = WX + cord * s; dots[o + 1] = path[i * 2 + 1] + cord * dz * c; dots[o + 2] = path[i * 2] - cord * dy * c; } }
    ropeSkin.geometry.attributes.position.needsUpdate = ropeSkin.geometry.attributes.normal.needsUpdate = true; };
  // The end of the rope is wound around the uprights. From there it goes to the hole in the rim.
  const HOLE = [WX + mm(3), Math.sin(TIE) * mm(458), Math.cos(TIE) * mm(458)], loop = y => pipe(Array.from({ length: 29 }, (_, i) => { const a = i / 28 * 2 * PI, c = Math.cos(a), n = Math.sin(a); return [WX + Math.sign(c) * Math.abs(c) ** .5 * mm(21), y, Math.sign(n) * Math.abs(n) ** .3 * mm(UP + 33)]; }), mm(8), {}, { sides: 7 });
  const lash = weld(group([0, 1, 2, 3].map(i => loop(mm(300) + i * mm(16.5))), pipe(smooth([[WX + mm(21), mm(308), mm(70)], [WX + mm(25), mm(290), mm(170)], [WX + mm(26), mm(276), mm(270)], HOLE], 16), mm(8), {}, { sides: 8 })), M.gut);
  draw(0); const sheave = cyl(mm(34), mm(34), mm(22), iron, 28); sheave.geometry.translate(0, -mm(11), 0).rotateZ(PI / 2); const pulley = group(at(sheave, WX, PULL.y, PULL.z - mm(43)), [-1, 1].map(s => at(box(mm(12), mm(118), mm(96), dark), WX + s * mm(20), -AXIS, PULL.z - mm(36))), bar([WX - mm(30), PULL.y, PULL.z - mm(43)], [WX + mm(30), PULL.y, PULL.z - mm(43)], mm(7), M.steel, 12)), rope = group(ropeSkin, lash, pulley);

  // The stay on the other end stops the bell when it stands on its head. The slider gives way a little, so that this can happen on both sides.
  const SX = S1 + mm(20), stay = group(extrude([[-mm(22), mm(52)], [mm(22), mm(52)], [mm(22), mm(560)], [mm(12), mm(632)], [-mm(12), mm(632)], [-mm(22), mm(560)]], mm(34), shade(oak, .12)), [90, 200].map(y => at(turn(cyl(mm(11), mm(11), mm(9), iron, 6), 0, 0, -PI / 2), mm(17.5), mm(y), 0))); stay.children[0].geometry.rotateY(PI / 2); for (const m of stay.children) m.position.x += SX;
  const END = mm(212), slide = group(pipe(smooth([[-mm(520), mm(150), 0], [-mm(430), mm(138), 0], [-mm(260), mm(72), 0], [0, mm(46), 0], [mm(230), mm(60), 0], [mm(330), mm(108), 0], [mm(420), END, 0], [mm(560), END + mm(4), 0]], 44), mm(15), shade(oak, .12), { sides: 8 })), slider = group(slide); slide.children[0].geometry.translate(mm(520), 0, 0); slide.position.x = -mm(520);

  // The frame of oak: two sides with braces, two long beams between them, and a bearing of brass on each side.
  const FX = mm(530), FZ = mm(640), HEAD = AXIS - mm(34), beam = (a, b, w, d, hint = oak) => { const A = new T.Vector3(...a), v = new T.Vector3(...b).sub(A), m = box(w, v.length(), d, hint); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); m.position.copy(A); return m; };
  const truss = s => group(at(box(mm(92), mm(100), 2 * FZ, oak), s * FX, 0, 0), at(box(mm(92), mm(96), mm(820), oak), s * FX, HEAD - mm(96), 0), [-1, 1].flatMap(e => [beam([s * FX, mm(99), e * mm(560)], [s * FX, HEAD - mm(95), e * mm(340)], mm(70), mm(84), dark), beam([s * FX, mm(99), e * mm(190)], [s * FX, HEAD - mm(95), e * mm(95)], mm(62), mm(70), dark)]));
  const frame = group(truss(1), truss(-1), [-1, 1].map(e => at(box(2 * FX - mm(92.4), mm(84), mm(84), dark), 0, mm(8), e * (FZ - mm(70)))), at(box(mm(70), mm(94), mm(250), dark), mm(545), mm(99.6), 0), [-1, 1].map(e => at(box(mm(70), mm(62), mm(26), dark), mm(545), mm(193.6), e * mm(112))), at(box(mm(60), mm(60), mm(90), dark), -mm(520), mm(99), 0));
  const bearings = group([-1, 1].map(s => { const half = extrude([[-mm(74), -mm(33)], [mm(74), -mm(33)], [mm(74), -mm(14)], [mm(46), -mm(10)], [mm(40), mm(22)], ...arc([0, 0, 0], mm(20), 0, -PI, 14).map(p => [p[0], p[1]]), [-mm(40), mm(22)], [-mm(46), -mm(10)], [-mm(74), -mm(14)]], mm(58), M.brass); half.geometry.rotateY(PI / 2); return at(group(half, [-1, 1].map(e => at(cyl(mm(8), mm(8), mm(10), M.steel, 6), 0, -mm(14), e * mm(60)))), s * FX, AXIS, 0); }));

  const up = [0, AXIS, 0], part = (n, name, note, node, explode, more) => ({ n, name, note, node, explode, ...more }), hung = (...a) => { const p = part(...a); p.at = up; p.node = group(p.node); return p; }, LIFT = [0, .86, 0];
  const parts = [
    hung(1, 'Bell', 'A cup of bronze. It rings loudest at the rim and stays still at the head.', group(whole, open), LIFT), hung(2, 'Cut piece', 'It shows the wall: thin in the waist, thickest just above the rim.', piece, [1.08, .56, 0]),
    hung(3, 'Crown', 'Six loops, cast in one piece with the bell. The straps hold it here.', crown, null, { on: 'Bell' }), hung(4, 'Headstock', 'A block of oak. The bell hangs from it and turns with it.', stock, [0, 1.16, 0]),
    hung(5, 'Straps', 'Iron rods that pull the crown up into the headstock.', straps, [0, 1.42, 0]), hung(6, 'Gudgeons', 'The two pins on which everything turns.', gudgeons, [0, 1.02, 0]),
    part(7, 'Bearings', 'Cups of brass. The pins turn in them.', bearings, [0, .1, 0]), hung(8, 'Wheel', 'A full wheel for the rope. It turns the bell all the way round.', wheel, [-.62, .5, 0]),
    { ...part(9, 'Rope', 'It is tied to the spokes, comes out through the rim, and goes over a pulley down to the ringer.', rope, [-.62, .1, .3]), at: up }, hung(10, 'Stay', 'A bar of ash. It holds the bell when it stands on its head.', stay, [.3, 1.0, 0]),
    part(11, 'Slider', 'A loose bar under the bell. The stay leans against it.', slider, [0, -.06, .95]), hung(12, 'Staple', 'The hinge of the clapper, bolted to the head of the bell.', staple, [0, .62, 0]),
    hung(13, 'Clapper', 'A rod of iron with a ball. The ball hits the thickest place of the wall.', hinge, [0, .34, 0]), part(14, 'Frame', 'Oak beams that carry the bell and its push to the sides.', frame, [0, -.3, 0]),
  ];
  parts[0].bend = t => { const apart = t > 1e-3; whole.visible = !apart; open.visible = piece.visible = apart; piece.rotation.y = PI * .92 * clamp(t * 1.4); }; parts[0].bend(0);

  const turning = [1, 2, 3, 4, 5, 6, 8, 10, 12, 13].map(n => parts.find(p => p.n === n).node); let angle = 0;
  const set = (phi, lean, slid) => { if (phi !== angle) { angle = phi; for (const o of turning) o.rotation.x = -phi; lash.rotation.x = -phi; draw(phi); } hinge.rotation.x = -lean; slide.rotation.y = -slid; };
  /** Where the slider lies, as an angle: on one side until the stay comes down and pushes it to the other. There its guide stops it, and the stay leans on it a little past the highest point. */
  const push = phi => Math.max(-mm(73), phi > PI / 2 ? mm(32) - mm(632) * Math.sin(phi) : -1) / mm(972);
  const amps = [0, 0, 0, 0, 0], FADE = [6, 2.2, 1.8, .9, .7], SHARE = [.8, .25, .35, .15, .25], speed = 4.2, toEnd = 2 * Math.atan(Math.sinh(speed * STROKE / 2));
  const play = {
    low: 62, high: 86, middle: STRIKE, pads: [{ note: STRIKE, name: 'Strike' }, { note: SWING, name: 'Swing' }, ...TONES.map(({ note, name }) => ({ note, name }))],
    act(note, t = 0) {
      amps.fill(0); if (note == null) { set(0, 0, 0); flex(amps); return; } const tone = TONES.findIndex(q => q.note === note); if (tone >= 0) { amps[tone] = REACH * Math.cos(t * SLOW * 2 * PI); set(0, 0, 0); flex(amps); return; }
      let since = t; if (note === SWING) { // from mouth up to mouth up, as a pendulum that is pushed almost to its top
        const all = t + STROKE / 2 + HIT, n = Math.floor(all / STROKE), s = all - n * STROKE - STROKE / 2, e = n % 2 ? -1 : 1, phi = 2 * Math.atan(Math.sinh(speed * s)) * (PI * 1.02 / toEnd), swept = clamp((s + .34) / (.34 + HIT)), lean = LEAN * (2 * swept * swept * (1.6 - .6 * swept) - 1) * e; since = s >= HIT ? s - HIT : s + STROKE - HIT;
        set(phi * e, lean, e * push(s > 0 ? phi : 0));
      } else set(0, LEAN * Math.exp(-t / .5) * Math.cos(t * 2 * PI / 1.4), 0);
      for (let i = 0; i < 5; i++) amps[i] = REACH * SHARE[i] * Math.exp(-since / FADE[i]) * Math.cos(since * SLOW * 2 * PI * TONES[i].hz / TONES[0].hz); flex(amps);
    },
    /** A line around the rim. It crosses its rest circle at the places that stand still. */
    wave(note) { if (note === SWING) return []; const q = TONES.find(o => o.note === note) || TONES[0], from = PI / 2 / q.m; return [{ on: 'Bell', kind: 'string', k: 2 * q.m, pts: Array.from({ length: 97 }, (_, i) => { const [x, , z] = polar(R + mm(2), i / 96 * 2 * PI - from); return [x, AXIS + LIP + mm(4), z]; }), size: REACH * slope(q, 0) * (note === STRIKE ? SHARE[0] : 1) }]; },
    say(note) {
      if (note === STRIKE) return `The ball hits the thickest place, and the whole bell bends. ${TONES.slice(0, 4).map(q => Math.round(q.hz)).join(', ')} and ${TONES[4].hz} swings in a second start at once, and many higher ones. You hear a D of about 586.`;
      if (note === SWING) return `The bell turns from mouth up to mouth up, a full circle in ${STROKE} seconds. The clapper overtakes it and hits on the way up.`;
      const q = TONES.find(o => o.note === note); return `${Math.round(q.hz)} swings in a second, ${q.say} ${2 * q.m} lines from the head to the rim stand still${q.low ? ', and a circle near the rim' : q.m > 2 ? ', and a circle in the waist' : ''}.`;
    },
  };
  return Object.assign(k.assembly({ id: 'church-bell', name: meta.name, parts, dims: [1.2, 1.4, 1.3] }), { play });
};
