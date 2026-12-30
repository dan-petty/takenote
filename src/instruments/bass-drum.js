// An orchestral bass drum of 90 by 45 cm that hangs by straps in a ring. Width, depth, number of the screws, straps and beater after the Vienna Symphonic Library, "Bass drum". The claws, the handles and the stand on wheels are drawn from photos.
import { M, shade } from '../core/materials.js';
import { T, at, ball, bar, box, cyl, extrude, group, mesh, revolve, ring, turn, washer, weld } from '../core/kit.js';
import { SWING, around, mm, polar, skinHead, soon, stick, swing } from './build/skins.js';
export const meta = { id: 'bass-drum', name: 'Bass drum', caption: 'The bass drum of the orchestra in its parts. Press a field: the beater hits the skin, and both skins swing. The swing is drawn much larger and slower than it is.', view: {} };
const PI = Math.PI, R = 450, HALF = 225, RODS = 12, RING = 556, POST = 612, HIGH = 985, SOFT = 35, LOUD = 36;
// The drum is built upright, with the skin for the beater on top. Then it is turned until that skin looks at the player and a little up.
const LEAN = 75 * PI / 180, home = (...o) => at(turn(group(...o), LEAN, 0, 0), 0, mm(HIGH), 0), place = ([x, y, z]) => [x, y * Math.cos(LEAN) - z * Math.sin(LEAN) + mm(HIGH), y * Math.sin(LEAN) + z * Math.cos(LEAN)], along = (m, x = 0, y = 0) => [x, m * Math.cos(LEAN) + y, m * Math.sin(LEAN)];
const lathe = (list, hint, seg = 96) => revolve(list.map(([r, y]) => [mm(r), mm(y)]), { crease: .8 }, hint, seg);

/** Another mesh of the same shape. Its hints must be its own, because the engine writes the number of the mesh there. */
const same = m => mesh(m.geometry, { ...m.userData });

/** What closes one end of the shell: the skin, the wooden hoop and the screws with their claws. */
function end() {
  const skin = skinHead(mm(447), M.skin, { modes: ['0,1', '1,1'], dirs: [0, 2.2], collar: [[mm(451), -mm(1.5)], [mm(454), -mm(6)], [mm(455), -mm(12)]], rings: 14, seg: 64 }), flesh = washer(mm(463), mm(454), mm(9), M.steel, 96); flesh.position.y = -mm(22);
  const hoop = lathe([[453, -12], [464, -12], [465, -9], [465, 31], [463, 34], [455, 34], [453, 31]], M.darkVarnish);
  const T_ROD = weld(group(cyl(mm(3.6), mm(3.6), mm(128), {}, 10), at(cyl(mm(7), mm(4.6), mm(16), {}, 14), 0, mm(126), 0), (() => { const c = cyl(mm(5.4), mm(5.4), mm(58), {}, 12); c.geometry.translate(0, -mm(29), 0).rotateZ(PI / 2).scale(1, 1.25, .8); return at(c, 0, mm(146), 0); })(), [-1, 1].map(s => { const b = ball(mm(8), {}, 12); b.geometry.scale(.8, 1.1, .72); return at(b, s * mm(27), mm(147), 0); })), M.nickel);
  const claw = weld(group(at(extrude([[-28, 3], [6, 3], [9, -1], [9, -16], [5, -16], [5, -3], [-24, -3], [-24, -9], [-28, -9]].map(p => p.map(mm)), mm(24), {}), 0, 0, 0)), M.nickel); claw.geometry.rotateY(-PI / 2);
  const rods = group(around(RODS, a => turn(at(group(at(same(T_ROD), 0, -mm(86), 0), at(same(claw), 0, mm(37.5), 0)), 0, 0, mm(480)), 0, a, 0)));
  return { skin, head: group(skin.node, flesh), hoop, rods };
}

export default k => {
  const front = end(), back = end(), top = o => at(group(o), 0, mm(HALF), 0), low = o => at(turn(o, PI, 0, 0), 0, -mm(HALF), 0);
  // Three layers of wood, with a dark varnish outside.
  const shell = group(lathe([[446, HALF - .5], [R, HALF - 3], [R, 3 - HALF], [446, .5 - HALF]], M.varnish), lathe([[438, HALF - 8], [445.9, HALF - .6], [445.9, .6 - HALF], [438, 8 - HALF]], M.maple)), LUG = (() => {
    // A foot on the shell, a post on it, and a tube with a thread that takes the screw.
    const oval = (w, h, from, to) => at(extrude(Array.from({ length: 24 }, (_, i) => [mm(w) * Math.sin(i / 12 * PI), mm(h) * Math.cos(i / 12 * PI)]), mm(to - from), {}), 0, 0, mm((from + to) / 2));
    return weld(group(oval(15, 33, -1, 5), oval(9, 24, 5, 27), at(lathe([[3.8, 0], [8.6, 0], [8.6, 7], [7, 9], [7, 65], [8.6, 67], [8.6, 74], [3.8, 74]], {}, 18), 0, -mm(37), mm(29.7))), M.nickel);
  })();
  const lugs = group([-1, 1].flatMap(s => around(RODS, a => turn(at(same(LUG), 0, s * mm(118), mm(R + .3)), 0, a, 0))));
  const eyeAt = [45, 135, 225, 315].map(d => d * PI / 180), eyes = weld(group(eyeAt.flatMap(a => [-1, 1].map(s => turn(at(group(box(mm(26), mm(26), mm(4), {}), at(turn(ring(mm(9), mm(2.6), {}, 18), PI / 2, 0, 0), s * mm(11), mm(13), mm(13))), 0, s * mm(150) - mm(13), mm(R + .3)), 0, a, 0)))), M.nickel);

  // The ring of steel tube, and eight straps of leather that carry the drum. Nothing hard touches the shell.
  const pin = s => weld(group(bar([s * mm(RING - 6), 0, 0], [s * mm(POST + 26), 0, 0], mm(11), {}, 16), bar([s * mm(RING + 12), 0, 0], [s * mm(RING + 20), 0, 0], mm(24), {}, 20)), M.steel), hanger = group(ring(mm(RING), mm(14), M.steel, 96), pin(1), pin(-1));
  const strap = side => { const a = [RING, 0], b = [R + 13, side * 150], l = Math.hypot(b[0] - a[0], b[1]), n = [-b[1] / l * 1.7, (b[0] - a[0]) / l * 1.7], m = extrude([[1, 1], [1, -1]].flatMap(([, q]) => (q > 0 ? [a, b] : [b, a]).map(c => [mm(c[0] + q * n[0]), mm(c[1] + q * n[1])])), mm(20), {}); m.geometry.rotateY(-PI / 2); const loop = r => { const c = cyl(mm(r), mm(r), mm(20), {}, 20); c.geometry.translate(0, -mm(10), 0).rotateZ(PI / 2); return c; }; return at(group(m, at(loop(17.5), 0, 0, mm(RING)), at(loop(7), 0, mm(b[1]), mm(b[0]))), side * mm(11), 0, 0); };
  const straps = weld(group(eyeAt.flatMap(a => [-1, 1].map(s => turn(strap(s), 0, a, 0)))), M.leather);

  // The stand: two posts on rails with wheels. The ring turns between the posts, and a screw on each side holds it.
  const iron = shade(M.iron, -.1), rail = s => group(at(box(mm(58), mm(46), mm(760), {}), s * mm(POST), mm(104), 0), bar([s * mm(POST), mm(150), 0], [s * mm(POST), mm(HIGH - 30), 0], mm(21), {}, 20), at(box(mm(50), mm(66), mm(54), {}), s * mm(POST), mm(HIGH - 33), 0), at(cyl(mm(34), mm(27), mm(26), {}, 24), s * mm(POST), mm(150), 0));
  const frame = group(weld(group(rail(1), rail(-1), [-1, 1].map(z => bar([-mm(POST), mm(127), z * mm(330)], [mm(POST), mm(127), z * mm(330)], mm(17), {}, 18))), iron), weld(group([-1, 1].map(s => group(bar([s * mm(POST + 25), mm(HIGH), 0], [s * mm(POST + 45), mm(HIGH), 0], mm(17), {}, 18), around(4, a => bar([s * mm(POST + 40), mm(HIGH), 0], [s * mm(POST + 40), mm(HIGH) + Math.sin(a) * mm(33), Math.cos(a) * mm(33)], mm(6.5), {}, 8), PI / 4)))), M.plastic));
  const wheel = weld(group((() => { const c = cyl(mm(45), mm(45), mm(26), {}, 28); c.geometry.translate(0, -mm(13), 0).rotateZ(PI / 2); return at(c, 0, mm(45), 0); })()), M.rubber), fork = weld(group([-1, 1].map(s => at(box(mm(4), mm(52), mm(30), {}), s * mm(17), mm(44), 0)), at(box(mm(40), mm(7), mm(44), {}), 0, mm(94), 0), bar([-mm(22), mm(45), 0], [mm(22), mm(45), 0], mm(7), {}, 10)), M.steel);
  const wheels = group([-1, 1].flatMap(s => [-1, 1].map(z => at(group(...[wheel, fork].map(same)), s * mm(POST), 0, z * mm(345)))));

  // The beater hangs in a small ring on the right post until a note comes.
  const HANG = [mm(POST), mm(690), mm(74)], holder = weld(group(at(washer(mm(23), mm(17), mm(6), {}, 28), ...HANG), bar([HANG[0], HANG[1] + mm(3), mm(15)], [HANG[0], HANG[1] + mm(3), mm(54)], mm(5), {}, 8)), M.steel); frame.add(holder);
  const beater = stick({ long: 340, thick: 19, tip: 'felt', ball: 76 }), hand = group(beater), hang = new T.Quaternion().setFromEuler(new T.Euler(PI / 2, 0, 0)), whole = new T.Quaternion().setFromEuler(new T.Euler(LEAN, 0, 0)), grip = new T.Euler(0, 0, 0, 'YXZ'), quat = new T.Quaternion();
  const lay = () => { beater.position.set(HANG[0], HANG[1] + mm(34), HANG[2]); beater.quaternion.copy(hang); }; lay();
  /** The beater at a place on the skin, seen from above it: x to the right, z down, y away from the skin. */
  const hold = (x, y, z, yaw, tilt) => { const [a, b, c] = place([mm(x), mm(HALF) + y, mm(z)]); beater.position.set(a, b, c); grip.set(tilt, yaw, 0); beater.quaternion.copy(whole).multiply(quat.setFromEuler(grip)); };

  const part = (n, name, note, node, explode, more) => ({ n, name, note, node, explode, ...more });
  const parts = [
    part(1, 'Beater', 'A wooden handle with a large ball of soft felt.', hand, [.18, .12, .25]),
    part(2, 'T-handle screws', 'Twelve on each side. A claw at each one pulls the hoop toward the shell.', home(top(front.rods)), along(1.22)), part(2, 'T-handle screws', 'The same on the other side.', home(low(back.rods)), along(-1.3), { call: false }),
    part(3, 'Hoop', 'A ring of wood that presses the skin over the edge.', home(top(front.hoop)), along(.98)), part(3, 'Hoop', 'The same on the other side.', home(low(back.hoop)), along(-1.08), { call: false }),
    part(4, 'Batter head', 'The skin for the beater. It is 90 cm wide.', home(top(front.head)), along(.66)),
    part(5, 'Shell', 'A wide ring of wood. It holds the air between the skins.', home(shell, eyes), along(.2)),
    part(6, 'Lugs', 'Nuts on the shell for the screws.', home(lugs), along(.2)),
    part(7, 'Straps', 'Eight bands of leather. The drum hangs in them and touches nothing hard.', home(straps), along(-.12)),
    part(8, 'Ring', 'A steel tube around the drum. It turns, so the player can tip the drum.', home(hanger), along(-.34)),
    part(9, 'Second head', 'It is tuned about a half step lower than the first one.', home(low(back.head)), along(-.82)),
    part(10, 'Stand', 'Two posts on wheels. They carry the ring.', frame, [0, -.3, 0]), part(10, 'Stand', 'Its four wheels.', wheels, [0, -.42, 0], { call: false }),
  ];

  const HIT = [118, 52];
  const play = {
    low: SOFT, high: LOUD, pads: [{ note: SOFT, name: 'Soft stroke' }, { note: LOUD, name: 'Loud stroke' }],
    act(note, t = 0) {
      if (note == null) { front.skin.move(0, 0, 0); back.skin.move(0, 0, 0); lay(); return; }
      const h = mm(note === LOUD ? 62 : 26), side = .22 * h, up = soon(t || 1e-9, note === LOUD ? .28 : .45), y = -h * swing(t);
      // The beater lands beside the middle, so the skin also rocks a little. That swing is 1.59 times as fast.
      front.skin.move(0, y, -side * Math.cos(2 * PI * SWING * 1.59 * t)); back.skin.move(0, .7 * h * swing(t - .07), 0);
      const go = note === LOUD ? 1 : .5; hold(HIT[0] + 150 * go * up, mm(40) - (up ? 0 : .9 * h) + mm(260) * go * up, HIT[1] - 60 * go * up, 1.9, -.3 - .45 * go * up);
    },
    rings: () => ['Batter head', 'Second head'],
    /** A line across the skin. The rim rests, and the middle moves most. */
    wave(note) { return [{ on: 'Batter head', kind: 'string', k: 1, pts: [place([-mm(447), mm(HALF + 4), 0]), place([mm(447), mm(HALF + 4), 0])], dir: along(-1), size: mm(note === LOUD ? 62 : 26) }]; },
    say(note) { return note === LOUD ? 'The beater lands about a hand from the middle. The skin of 90 cm swings slowly and pushes a lot of air. The sound lasts three to four seconds.' : 'A small stroke on the same place. The second skin has almost the same pitch as the first, so the two blur, and the ear finds no clear note.'; },
  };
  return Object.assign(k.assembly({ id: 'bass-drum', name: meta.name, parts, dims: [1.3, 1.6, .8] }), { play });
};
