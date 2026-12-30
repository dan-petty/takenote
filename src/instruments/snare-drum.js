// A concert snare drum of 14 by 5 1/2 inches, as it stands on a table. Width, depth, number of the wires and length of the sticks after the Vienna Symphonic Library, "Snare drum". The flanged hoops, the lugs and the strainer are drawn from photos.
import { M, shade } from '../core/materials.js';
import { head } from '../core/music.js';
import { T, at, ball, box, cyl, extrude, group, mesh, revolve, slab, turn, washer, weld } from '../core/kit.js';
import { SWING, around, mm, mix, skinHead, soon, stick, swing } from './build/skins.js';
export const meta = { id: 'snare-drum', name: 'Snare drum', caption: 'The snare drum in its parts. Press a field: the skins swing, and the wires below slap against the lower one. All swings are drawn much larger and slower than they are.', view: {} };
const PI = Math.PI, R = 177.8, DEEP = 140, LOW = 10, TOP = LOW + DEEP, RODS = 10, WIRES = 16, ROD = 193, LONG = 296;
// The strainer is at the left hand of the player, and the player has the viewer's place.
const LEVER = -25 * PI / 180, PLAYER = LEVER + PI / 2, SNARES_ON = 38, SNARES_OFF = 40, RIM = 37, ROLL = 39;
const turnTo = (o, a) => turn(o, 0, a, 0), out = (o, a, r) => [Math.sin(a) * mm(r), mm(o), Math.cos(a) * mm(r)];

/** A steel hoop with three flanges, at the height 0 of the skin, for the upper head. gates: two openings for the straps of the snares. */
function hoop(gates) {
  const p = list => list.map(([r, y]) => [mm(r), mm(y)]), seg = 80, low = p([[185, -14], [196, -14], [196, -12], [187, -12], [187, -4], [184.9, -4]]), high = p([[180.7, -5.6], [187, -5.6], [187, -3.6], [182.8, -3.6], [182.8, 7], [186.5, 8], [186.5, 9.6], [180.7, 9]]);
  const gap = .3, walls = gates ? [LEVER, LEVER + PI].map(a => revolve(high, { open: PI + gap, start: a - gap / 2, crease: .8 }, {}, seg)) : [revolve(high, { crease: .8 }, {}, seg)];
  return weld(group(revolve(low, { crease: .8 }, {}, seg), walls, around(RODS, a => at(cyl(mm(9), mm(9), mm(2.6), {}, 14), ...out(-14.3, a, ROD)), LEVER + PI / RODS)), M.nickel);
}
/** The wires: thin spirals side by side along z. move(f): f(i, x) is how far wire i goes down at x, 0 to 1 along it. */
function wires() {
  const rows = 74, sides = 5, pos = [], idx = [], home = []; for (let i = 0; i < WIRES; i++) for (let q = 0; q <= rows; q++) for (let s = 0; s < sides; s++) {
    const a = s / sides * 2 * PI, r = q % 2 ? 1.35 : .85, n = pos.length / 3; pos.push(mm((i - (WIRES - 1) / 2) * 2.7 + r * Math.cos(a)), mm(r * Math.sin(a)), mm((q / rows - .5) * LONG)); home.push(mm(r * Math.sin(a)));
    if (q < rows) { const m = n - s + (s + 1) % sides; idx.push(n, m, n + sides, m, m + sides, n + sides); } }
  const g = new T.BufferGeometry(), p = new T.Float32BufferAttribute(pos, 3); g.setAttribute('position', p); g.setIndex(idx); g.computeVertexNormals();
  return { node: mesh(g, M.steel), move(f) { for (let v = 0; v < home.length; v += sides) { const down = f(Math.floor(v / sides / (rows + 1)), v / sides % (rows + 1) / rows); for (let s = v; s < v + sides; s++) p.setY(s, home[s] - down); } p.needsUpdate = true; } };
}
/** A band of the same thickness along a line of [radius, height], so many mm wide. */
function strip(line, thick, wide, hint = {}) {
  const side = s => line.map(([r, y], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [mm(r - s * (b[1] - a[1]) / l * thick / 2), mm(y + s * (b[0] - a[0]) / l * thick / 2)]; });
  const m = extrude([...side(1), ...side(-1).reverse()], mm(wide), hint); m.geometry.rotateY(-PI / 2); return m;
}
/** The band of plastic goes from the end of the wires through the gate and up to its clamp. */
const strap = () => strip([[150, 8], [172, 7.4], [186, 7.8], [194, 10.5], [198.4, 17], [199, 27], [199, 62]], 1, 26);

export default k => {
  const skins = [skinHead(mm(176), M.skin, { collar: [[mm(178.4), -mm(1)], [mm(180), -mm(3.6)], [mm(180.4), -mm(8)]] }), skinHead(mm(176), shade(M.skin, .04), { collar: [[mm(178.4), -mm(1)], [mm(180), -mm(3.6)], [mm(180.4), -mm(8)]] })];
  const flesh = () => at(washer(mm(184), mm(179.6), mm(7.6), M.steel, 72), 0, -mm(13.6), 0), upper = at(group(skins[0].node, flesh()), 0, mm(TOP), 0), lower = at(turn(group(skins[1].node, flesh()), PI, 0, 0), 0, mm(LOW), 0), below = turn(hoop(true), PI, 0, 0);
  // Turned over, the angles run the other way, so the lower hoop goes back to its place by a turn about y.
  const hoopLow = at(turnTo(below, 2 * LEVER + PI), 0, mm(LOW), 0), hoopTop = at(hoop(false), 0, mm(TOP), 0);

  // Maple with a dark varnish outside. The two edges are cut to a ridge, and the skin lies on it.
  const ridge = [[171.5, 6], [175.6, .4], [R, 2.4]], wall = (list, hint) => revolve(list.map(([r, y]) => [mm(r), mm(LOW + y)]), { crease: .8 }, hint, 88), outside = wall([[175.6, .4], [R, 2.4], [R, DEEP - 2.4], [175.6, DEEP - .4]], M.varnish), inside = wall([ridge[0], [175.5, .5], [175.5, DEEP - .5], [171.5, DEEP - 6]], M.maple);
  const vent = PLAYER - 18 * PI / 180, hole = d => { const o = revolve([[mm(5.5), 0], [mm(10), 0], [mm(9.2), mm(1.8)], [mm(5.5), mm(2.4)]], {}, M.brass, 24), h = cyl(mm(5.6), mm(5.6), mm(.9), M.hollow, 20); for (const m of [o, h]) m.geometry.rotateX(d * PI / 2); return group(o, h); };
  const grommet = turnTo(group(at(hole(1), 0, mm(LOW + DEEP / 2), mm(R - .6)), at(hole(-1), 0, mm(LOW + DEEP / 2), mm(171.8))), vent);

  // A lug is a long nut in the form of a tube. One round post in the middle holds it on the shell, and a rod screws into each end.
  const AXIS = ROD - R - .2, nut = weld(group(at(revolve([[2.9, 0], [6.4, 0], [6.4, 5], [5, 7], [5, 40], [6.6, 42], [6.6, 52], [5, 54], [5, 87], [6.4, 89], [6.4, 94], [2.9, 94]].map(p => p.map(mm)), { crease: .8 }, {}, 20), 0, -mm(47), mm(AXIS)), (() => { const m = revolve([[0, 0], [12, 0], [12, 1.6], [8, 4], [6.6, 8], [6.8, AXIS], [0, AXIS]].map(p => p.map(mm)), { crease: .6 }, {}, 24); m.geometry.rotateX(PI / 2); return m; })(), at(ball(mm(8.4), {}, 18), 0, 0, mm(AXIS))), M.nickel);
  const lug = a => turnTo(at(mesh(nut.geometry, M.nickel), 0, mm(LOW + DEEP / 2), mm(R + .2)), a);
  const rods = up => { const y = up ? TOP - 11.6 : LOW + 11.6, s = up ? 1 : -1, piece = (r, a, b, hint, seg) => at(cyl(mm(r), mm(r), mm(b - a), hint, seg), 0, mm(Math.min(y + s * a, y + s * b)), 0); return weld(group(around(RODS, a => at(group(piece(2.7, -48, 1, {}, 10), piece(6.2, .2, 2, {}, 16), piece(4.4, 2, 4.2, {}, 14), piece(3.3, 4.2, 11, {}, 4)), ...out(0, a, ROD)), LEVER + PI / RODS)), shade(M.steel, -.08)); };

  // The strainer: a clamp for the strap on a slide, a screw for the pull, and the lever that lets the slide go. z points away from the shell, and a tile has round corners.
  const tile = (w, h, d, q, z, y, hint = {}) => { const m = slab(mm(w), mm(d), mm(h), mm(q), hint, 4); m.geometry.rotateX(PI / 2); return at(m, 0, mm(y), mm(z)); }, lying = (r, long, x, y, z, hint, seg = 14) => { const m = cyl(mm(r), mm(r), mm(long), hint, seg); m.geometry.rotateX(PI / 2); return at(m, mm(x), mm(y), mm(z)); };
  const clamp = () => [weld(group(tile(34, 16, 5, 3, 15.5, -28.5), tile(34, 16, 3, 3, 21.6, -28.5)), shade(M.nickel, -.08)), weld(group([-10, 10].map(x => group(lying(3.6, 1.6, x, -28.5, 24.6, {}), lying(2.4, 5, x, -28.5, 26, {}, 4)))), M.steel)];
  const slide = group(clamp(), tile(15, 26, 4, 2, 17.5, -14, M.steel)), lever = weld(group(strip([[1, 0], [5, 12], [6, 24], [8, 35], [13, 44], [20, 49]], 3, 17), (() => { const m = cyl(mm(6.5), mm(6.5), mm(18), {}, 24); m.geometry.rotateZ(PI / 2); return at(m, mm(9), 0, 0); })()), M.nickel); lever.position.set(0, mm(4), mm(27));
  const ear = s => { const m = extrude([[14, -8], [27, -4], ...Array.from({ length: 9 }, (_, i) => [27 + 8 * Math.sin(i / 8 * PI), 4 - 8 * Math.cos(i / 8 * PI)]), [14, 14]].map(p => p.map(mm)), mm(3), {}); m.geometry.rotateY(-PI / 2); return at(m, s * mm(11.5), 0, 0); };
  const body = weld(group(tile(36, 74, 2.6, 9, 0, 0), tile(26, 44, 14.5, 5, 2.6, 2), ear(1), ear(-1), (() => { const m = cyl(mm(3), mm(3), mm(29), {}, 16); m.geometry.rotateZ(PI / 2); return at(m, mm(14.5), mm(4), mm(27)); })(), [-1, 1].map(s => lying(3.4, 1.6, 0, s * 31, 2.6, {}))), M.nickel);
  const knurl = extrude(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 2 * PI, r = mm(i % 2 ? 7 : 7.8); return [r * Math.cos(a), r * Math.sin(a)]; }), mm(10), {}); knurl.geometry.rotateX(PI / 2);
  const knob = weld(group(at(cyl(mm(3), mm(3), mm(10), {}, 14), 0, mm(23), mm(9.6)), at(knurl, 0, mm(36), mm(9.6)), at(cyl(mm(6.4), mm(5), mm(2), {}, 24), 0, mm(41), mm(9.6))), shade(M.steel, -.12));
  const mount = (o, a) => turnTo(at(o, 0, mm(LOW + DEEP / 2), mm(R + .2)), a), strainer = mount(group(body, knob, slide, lever), LEVER), butt = mount(group(weld(group(tile(36, 50, 2.6, 9, 0, -14), tile(26, 26, 13, 5, 2.6, -22), lying(3.4, 1.6, 0, 3, 2.6, {})), M.nickel), clamp()), LEVER + PI);
  const coils = wires(); coils.node.position.y = mm(LOW - 1.7); const comb = s => at(box(mm(WIRES * 2.7 + 2), mm(1.1), mm(13), M.copper), 0, mm(LOW - 2.4), s * mm(LONG / 2 + 1.5)), band = group(weld(group(strap(), turnTo(strap(), PI)), M.white)), snares = group(coils.node, comb(1), comb(-1), band), snaresIn = turnTo(snares, LEVER);

  // The sticks: 36 cm of maple. A place is given from the player's side: x to the right hand, z toward the player.
  const sticks = [0, 1].map(() => stick({ long: 360, thick: 14, tip: 'wood', ball: 12 })), pair = turnTo(group(sticks), PLAYER), put = (o, x, y, z, yaw, tilt) => { o.position.set(mm(x), mm(y), mm(z)); o.rotation.set(tilt, yaw, 0, 'YXZ'); };
  const lay = () => { put(sticks[0], 35, TOP + 17, -172, .07, 0); put(sticks[1], -20, TOP + 17, -160, -.09, 0); };

  const part = (n, name, note, node, explode, more) => ({ n, name, note, node, explode: explode.map(mm), ...more }), away = (a, r, y = 0) => out(y, a, r).map(v => v * 1000), near = 3;
  const parts = [
    part(1, 'Sticks', 'Hard wood with a small tip.', pair, [0, 385, 0], { aim: sticks[0] }),
    part(2, 'Tension rods', 'Ten long screws above and ten below. They pull the hoops together.', rods(true), [0, 320, 0]), part(2, 'Tension rods', 'The same below.', rods(false), [0, -370, 0], { call: false }),
    part(3, 'Batter hoop', 'It presses the skin over the edge of the shell. Some strokes hit it too.', hoopTop, [0, 240, 0]),
    part(4, 'Batter head', 'The upper skin, which takes the strokes.', upper, [0, 140, 0]),
    ...around(RODS, (a, i) => part(5, 'Lugs', 'Long nuts on the shell. The rods screw into them.', lug(a), away(a, 50), i === near ? {} : { call: false }), LEVER + PI / RODS),
    part(6, 'Shell', 'A ring of maple with a sharp edge above and below.', group(outside, inside), [0, 0, 0]),
    part(7, 'Air vent', 'A small hole that lets air in and out.', grommet, away(vent, 95)),
    part(8, 'Strainer', 'A lever that lifts the wires to the skin or lets them drop.', strainer, away(LEVER, 130, 20)),
    part(9, 'Butt plate', 'It holds the other end of the wires. Nothing moves here.', butt, away(LEVER + PI, 130)),
    part(10, 'Snare head', 'The lower skin. It is thinner than the upper one.', lower, [0, -135, 0]),
    part(11, 'Snares', 'Sixteen thin spirals of wire. They lie on the lower skin and buzz.', snaresIn, [0, -255, 0]),
    part(12, 'Snare hoop', 'It holds the lower skin. Two gates let the bands of the snares through.', hoopLow, [0, -325, 0]),
  ];

  const DROP = mm(4.5), OPEN = 1.75, off = q => { lever.rotation.x = OPEN * q; slide.position.y = -DROP * q; snares.position.y = -DROP * q; }; let was = 0, now = null, loose = 0;
  /** One hand of a roll: the stick falls and bounces three times, each time lower. u: how many turns it had. */
  const bounce = u => { const v = u - Math.floor(u); return Math.abs(Math.sin(3 * PI * v)) * (1 - .8 * v); };
  const play = {
    low: RIM, high: SNARES_OFF, pads: [{ note: SNARES_ON, name: 'Snares on' }, { note: SNARES_OFF, name: 'Snares off' }, { note: RIM, name: 'Rim click' }, { note: ROLL, name: 'Roll' }],
    act(note, t = 0) {
      if (note == null) { now = null; was = loose = 0; off(0); skins[0].move(0, 0); skins[1].move(0, 0); coils.move(() => 0); lay(); return; }
      if (note !== now) { was = loose; now = note; } loose = mix(was, note === SNARES_OFF ? 1 : 0, soon(t, .14)); off(loose);
      const h = mm(note === RIM ? 2.5 : 16), y = -h * swing(t), y2 = -.75 * h * swing(t - .05), buzz = note === SNARES_OFF ? 0 : note === RIM ? mm(2) : mm(13), up = soon(t || 1e-9, .2); skins[0].move(0, y); skins[1].move(0, -y2);
      // The skin pushes the wires down, and each one leaves it and slaps back at its own time. Their ends are fixed.
      coils.move((i, x) => (1 - loose) * -Math.min(0, y2 * head(0, 1, Math.abs(x - .5) * LONG / 352, 0)) * Math.min(1, 9 * x * (1 - x)) + buzz * Math.sin(PI * x) * Math.abs(Math.sin(2 * PI * SWING * 1.5 * t + i * 2.4)));
      const top = TOP + 1000 * y + 7; if (note === ROLL) { put(sticks[0], 14, top + 60 * bounce(t * SWING), 8, .5, -.16 - .1 * bounce(t * SWING)); put(sticks[1], -14, top + 60 * bounce(t * SWING + .5), 8, -.5, -.16 - .1 * bounce(t * SWING + .5)); }
      else if (note === RIM) { put(sticks[1], 62, TOP + 7, -92, -.72, -.035 - .2 * up); put(sticks[0], 60, TOP + 95, 30, .5, -.3); }
      else { put(sticks[0], 8, top + 75 * up, 4, .5, -.13 - .25 * up); put(sticks[1], -30, TOP + 92, 20, -.5, -.36); }
    },
    rings: note => (note === RIM ? ['Batter hoop'] : ['Batter head', 'Snare head', ...(note === SNARES_OFF ? [] : ['Snares'])]),
    /** A line over the upper skin. The rim rests, and the middle moves most. */
    wave(note) { return note === RIM ? [] : [{ on: 'Batter head', kind: 'string', k: 1, pts: [out(TOP + 2, LEVER, 176), out(TOP + 2, LEVER + PI, 176)], dir: [0, -1, 0], size: mm(16) }]; },
    say(note) { return { [SNARES_ON]: `The upper skin pushes the air, and the air pushes the lower skin ${DEEP / 10} cm below. ${WIRES} wires jump off and slap back.`, [SNARES_OFF]: 'The lever drops the wires a few millimeters. The two skins swing without them, and the drum sounds dark and dry.', [RIM]: 'The tip stays on the skin, and the wood of the stick knocks on the hoop. The skin hardly moves.', [ROLL]: 'Each stick falls and bounces a few times, one hand after the other. The wires join the strokes to one long sound.' }[note]; },
  };
  lay(); return Object.assign(k.assembly({ id: 'snare-drum', name: meta.name, parts, dims: [.45, .19, .45] }), { play });
};
