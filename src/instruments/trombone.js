// Tenor trombone in B flat without an F attachment. Measures in millimeters.
// Bell of 204.4 mm and bore of 12.7 mm: the published data of a medium bore student model. The other lengths are read off a side view of such an instrument, scaled to that bell. The middle line of all tubes comes to 2.7 m.
// It lies on a table on its tuning slide, its mouthpiece and the bow of the slide. In the space of the model the slide runs along x, x = 0 is the joint between slide and bell, and the tube with the mouthpiece is at z = 78.
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { arc, pipe, skin, smooth } from './build/shapes.js';
import { ease, through, turned } from './build/bent-tubes.js';

export const meta = {
  id: 'trombone', name: 'Trombone',
  caption: 'A tenor trombone without a valve. Press a key or a letter: the slide goes to its position, and the air shows its wave.',
  view: { az: .97 },
};

// Position, partial and length of the slide in centimeters for each note from E2 to B flat 4. Position chart: Yamaha, tonalics.com and musictheoryprint.com. The centimeters are calculated for a tube of 2.743 m and agree with the printed ones to 0.2 cm.
const LOW = midi('E2'), CHART = '7/2/56.8,6/2/45.9,5/2/35.6,4/2/25.9,3/2/16.8,2/2/8.2,1/2/0,7/3/57,6/3/46.1,5/3/35.8,4/3/26.1,3/3/17,2/3/8.3,1/3/.2,5/4/35.6,4/4/25.9,3/4/16.8,2/4/8.2,1/4/0,4/5/24.7,3/5/15.6,2/5/7,1/5/0,3/6/17,2/6/8.3,1/6/.2,5/8/35.6,4/8/25.9,3/8/16.8,2/8/8.2,1/8/0'.split(',').map(t => t.split('/').map(Number));
const mm = v => v / 1000, P = (...v) => v.map(mm);

export default k => {
  const { group, ball, bar, box, at, turn } = k, X = [1, 0, 0], gap = 78, end = 725, R = gap / 2;
  /** The table: a plane through the lowest points of the tuning slide, the bow of the slide and the rim of the mouthpiece. The whole instrument is turned a little, so that its long side is in front of the viewer. */
  const V = (...v) => new k.T.Vector3(...P(...v)), foot = [V(-315, -20.3, 0), V(738, -7.4, 0), V(-39, -19.4, gap)], level = foot[1].clone().sub(foot[0]).cross(foot[2].clone().sub(foot[0])).normalize(); if (level.y < 0) level.negate();
  const lie = new k.T.Quaternion().setFromAxisAngle(new k.T.Vector3(0, 1, 0), .73).multiply(new k.T.Quaternion().setFromUnitVectors(level, new k.T.Vector3(0, 1, 0))), lift = -foot[0].clone().applyQuaternion(lie).y;
  const place = o => { const g = at(group(o), 0, lift, 0); g.quaternion.copy(lie); return g; }, way = (...v) => V(...v).applyQuaternion(lie).toArray(), spot = v => { const q = new k.T.Vector3(...v).applyQuaternion(lie); q.y += lift; return q.toArray(); };
  const tube = (pts, r, hint, wall = .35, sides = 22) => pipe(pts, typeof r === 'function' ? t => mm(r(t)) : mm(r), hint, { wall: mm(wall), sides }), rod = (a, b, r, hint) => bar(P(...a), P(...b), mm(r), hint, 14);
  /** A turned piece on the x axis. outline: [[radius, x], ...] in millimeters. */
  const lathe = (outline, y, z, hint, seg = 44) => turned(k, outline.map(([r, x]) => [mm(r), mm(x)]), P(0, y, z), X, hint, seg), sleeve = (a, b, r0, r1, y, z, hint) => lathe([[r0, a], [r1, a], [r1, b], [r0, b]], y, z, hint, 28);
  /** A brace: a rod between two tubes, with a thicker foot on each. */
  const brace = (a, b, r = 3.1) => { const u = b.map((v, i) => v - a[i]), l = Math.hypot(...u), q = d => a.map((v, i) => v + u[i] * d / l); return group(rod(q(20), q(l - 20), r, M.brass), rod(q(4), q(21), r + 1.3, M.nickel), rod(q(l - 21), q(l - 4), r + 1.3, M.nickel)); };

  // The slide: two thin tubes that stay, and two wider ones with the bow, which move.
  const cup = [[11.6, -43], [13.2, -44.2], [17.6, -44.2], [19.2, -43], [19.4, -41], [19.4, -35.6], [18.6, -34.6], [15.6, -34], [15.1, -28], [13.4, -21.5], [10.4, -16.6], [7.4, -13.8], [6.2, -11.5], [6.2, -7], [7, -5.6], [7, -3], [5.8, -1], [5.6, 9], [5.1, 35], [3.9, 35], [3.6, 10], [3.2, -10], [4.6, -18], [8.8, -27], [11.4, -35]];
  const mouthpiece = lathe(cup, 0, gap, M.silver, 56);
  const leadpipe = lathe([[5.9, 12], [5.4, 40], [5.1, 80], [5.7, 160], [6.05, 215], [6.25, 215], [6.25, 12]], 0, gap, shade(M.brass, -.12), 28);
  const barrel = (z, bead) => lathe([[6.7, 38], [8.8, 38], [9.4, 40], [9.4, 45], [9, 46.5], ...bead, [8.2, 47], [6.7, 47]], 0, z, M.nickel), plain = [[9, 70.6], [8.2, 70.6]], beaded = [[9, 71], [10.4, 72.5], [10.4, 77.5], [9.6, 79], [8.2, 79]];
  const inner = group([0, gap].map(z => sleeve(24, 716, 6.35, 6.65, 0, z, shade(M.nickel, .04))), barrel(0, beaded), barrel(gap, plain),
    lathe([[6, 7], [8.4, 7], [8.8, 8.5], [8.8, 12], [7.9, 13.5], [7.9, 38], [6, 38]], 0, gap, M.nickel), lathe([[7.2, 1], [8.8, 1], [8.8, 6], [8, 8], [8, 38], [7.2, 38]], 0, 0, M.nickel), brace([28, 0, 0], [28, 0, gap], 4.2));
  const socks = group([0, gap].map(z => sleeve(612, 717.5, 6.66, 6.83, 0, z, M.steel)));
  // The lock is a milled ring on the end of the barrel. Its hook reaches over the outer slide and holds a pin there. In use the ring is turned, and the hook lets the pin go.
  const PIN = 88, dull = shade(M.nickel, -.1), collar = lathe([[8.4, 71], [10.2, 71], [10.9, 72], [10.9, 77.8], [10.2, 78.8], [8.4, 78.8]], 0, 0, dull, 14), hook = (a, b, z, w) => at(box(mm(b - a), mm(1.7), mm(w), dull), mm((a + b) / 2), mm(8.6), mm(z)), ring = group(collar, hook(77, 94, -4.6, 3), hook(90.6, 94, -1.4, 5)), lock = at(group(ring), 0, 0, mm(gap)), pin = rod([PIN, 7.4, gap], [PIN, 11.2, gap], 1.5, M.steel);
  const bow = [P(end - 6, 0, 0), P(end - 3, 0, 0), ...arc(P(end, 0, R), mm(R), -Math.PI / 2, Math.PI / 2, 28, [1, 0, 0], [0, 0, 1]), P(end - 3, 0, gap), P(end - 6, 0, gap)];
  const outer = group([0, gap].map(z => sleeve(80.5, end - 12, 6.85, 7.15, 0, z, M.brass)), [0, gap].map(z => sleeve(80, 103, 7.2, 7.9, 0, z, M.nickel)), [0, gap].map(z => sleeve(end - 34, end, 7.2, 7.9, 0, z, M.nickel)), tube(bow, 7.4, M.nickel), pin);
  const handle = brace([94, 0, 0], [94, 0, gap], 3.4);
  // The water key: a lever on a saddle. A spring holds its cork on a small nipple in the lowest place of the bow.
  const w = -.95, key = P(end + R * Math.cos(w), 0, R + R * Math.sin(w)), out = [Math.cos(w), 0, Math.sin(w)], off = (d, u, y) => key.map((v, i) => v + mm(d) * out[i] + mm(u) * [-out[2], 0, out[0]][i] + (i === 1 ? mm(y) : 0));
  const water = group(bar(off(6.5, 0, 0), off(11, 0, 0), mm(3.4), M.brass, 16), bar(off(11.2, 0, 0), off(13.2, 0, 0), mm(4.3), M.cork, 16), bar(off(13.4, 0, 0), off(15, 0, 0), mm(4.9), M.nickel, 16), k.tube([off(15.2, 0, 0), off(15.6, -6, 0), off(13.6, -14, 0), off(13.2, -24, 0), off(17, -36, 0)], mm(1.7), M.nickel, 24, 8), bar(off(16.4, -34, 0), off(20.4, -45, 0), mm(2.7), M.nickel, 14), bar(off(12.5, -15, -5.5), off(12.5, -15, 5.5), mm(2.3), M.brass, 12), bar(off(6.5, -13.5, -3.6), off(12.5, -15, -3.6), mm(1.4), M.brass, 8), bar(off(6.5, -13.5, 3.6), off(12.5, -15, 3.6), mm(1.4), M.brass, 8));
  const bumper = (() => { const b = ball(mm(5.6), M.rubber, 20); b.geometry.scale(1.15, 1, 1); return group(at(b, mm(end + R + 12), 0, mm(R)), rod([end + R + 6, 0, R], [end + R + 9, 0, R], 4, M.nickel)); })();

  // The bell section. It stands over the inner tube of the slide and leans up by 3.35 degrees, so that the left hand has room.
  const LEAN = 3.35 * Math.PI / 180, lc = Math.cos(LEAN), ls = Math.sin(LEAN), up = o => turn(o, 0, 0, LEAN), upright = ([x, y, z]) => [lc * x - ls * y, ls * x + lc * y, z], top = 112.4, low = 7.6, back = -315, r2 = (top - low) / 2;
  const goose = smooth([P(1, .1, 0), P(-30, 1.7, 0), P(-80, 4.3, 0), P(-140, 6.7, 0), P(-205, low, 0)], 40), curveBack = arc(P(back, (top + low) / 2, 0), mm(r2), -Math.PI / 2, -Math.PI * 1.5, 26);
  const neck = up(group(tube(goose, t => 7.3 + .5 * t, M.brass), pipe(goose.slice(0, 10), mm(8.4), M.nickel, { wall: mm(.8) }), tube([P(-206, low, 0), P(-260, low, 0), P(-307, low, 0)], 8.9, M.nickel, .9)));
  const nut = lathe([[7.4, -4.5], [10.9, -4.5], [11.6, -3.4], [11.6, 3.4], [10.9, 4.5], [7.4, 4.5]], 0, 0, shade(M.nickel, -.1), 14);
  const legs = [low, top].map(y => tube([P(back, y, 0), P(-260, y, 0), P(-222, y, 0)], 7.9, shade(M.brass, -.1))), tuning = up(group(tube(curveBack, t => 8.3 + .5 * t, M.brass), legs, [low, top].map(y => tube([P(back, y, 0), P(-310, y, 0), P(-307.5, y, 0)], 9.1, M.nickel, 1))));
  const wide = through([[-206, 9.3], [-100, 10.3], [-19, 11.6], [60, 14.4], [120, 17.8], [165, 21.8], [203, 26.6], [229, 32.4], [254, 42], [276, 57], [290, 73], [299, 88], [304, 98], [306, 102.2]]), PL = Array.from({ length: 58 }, (_, i) => -206 + 512 * Math.sin(i / 57 * Math.PI / 2)), profile = [...PL.map(x => [wide(x), x]), ...[...PL].reverse().map(x => [wide(x) - .8, x + .3 * (x > 250)])];
  const bell = up(group(lathe(profile, top, 0, M.brass, 72), k.weld((() => { const g = k.ring(mm(102), mm(1.5), M.brass, 72); g.geometry.rotateZ(Math.PI / 2).translate(mm(306), mm(top), 0); return group(g); })(), shade(M.brass, .06)), sleeve(-307, -205, 9, 9.9, top, 0, M.nickel)));
  const saddle = skin(Array.from({ length: 13 }, (_, i) => { const x = -46 + 5 * i, w = 1.5 * (1 - Math.abs(i / 6 - 1)) ** .8 + .06, r = wide(x) + .5; return Array.from({ length: 13 }, (_, j) => { const a = (j / 6 - 1) * w; return P(x, top - r * Math.cos(a), r * Math.sin(a)); }); }), M.nickel, { flip: true });
  const braces = up(group(brace([-219, low + 5, 0], [-219, top - 5, 0]), brace([-22, 6, 0], [-20, top - 7, 0], 3.4), saddle));
  const weight = up(group((() => { const d = turned(k, [[0, -7], [15.5, -7], [17, -5.5], [17, 5.5], [15.5, 7], [0, 7]].map(([r, h]) => [mm(r), mm(h)]), P(-297, (top + low) / 2, 0), [0, 0, 1], shade(M.brass, .05), 40); return d; })(), rod([-297, low + 9, 0], [-297, (top + low) / 2 - 15, 0], 3.1, M.brass), rod([-297, (top + low) / 2 + 15, 0], [-297, top - 9, 0], 3.1, M.brass)));

  const part = (name, note, node, explode, more) => ({ name, note, node: place(node), explode: way(...explode), ...more });
  const parts = [
    part('Bell', 'Lets the sound out and gives it its color.', bell, [0, 215, 0]),
    part('Tuning slide', 'Moves by hand to tune the whole instrument.', tuning, [-150, 215, 0]),
    part('Counterweight', 'Sits behind the shoulder and balances the long slide.', weight, [-150, 95, 0]),
    part('Bell braces', 'Hold the bell and the neckpipe apart. The left hand holds the front one.', braces, [0, 95, 0]),
    part('Neckpipe', 'Leads the air from the slide to the tuning slide.', neck, [0, 40, 0]),
    part('Bell lock nut', 'Screws the bell and the slide together.', nut, [24, 40, 0]),
    part('Mouthpiece', 'The lips swing in its cup.', mouthpiece, [-285, 0, 60]),
    part('Leadpipe', 'A thin tapered tube inside the inner slide, right behind the mouthpiece.', leadpipe, [-228, 0, 60]),
    part('Inner slide', 'Two thin tubes that stay where they are. The left hand holds their brace.', inner, [0, 0, 60]),
    part('Stockings', 'The thicker ends of the inner tubes. Only they touch the outer slide.', socks, [175, 0, 60]),
    part('Slide lock', 'A ring with a hook. It holds a pin on the outer slide, so that the slide cannot fall out.', lock, [0, 0, 128]),
    part('Outer slide', 'Runs on the inner tubes. Each centimeter that it moves adds two centimeters of tube.', outer, [70, 0, 290]),
    part('Slide brace', 'The right hand moves the slide here.', handle, [-20, 0, 290]),
    part('Water key', 'Lets out the water from the breath.', water, [135, 0, 240]),
    part('Bumper', 'A rubber foot on the bow.', bumper, [115, 0, 290], { n: 12, call: false }),
  ], moving = [outer, handle, water, bumper];

  /** Position, partial and slide in centimeters. */
  const chart = note => CHART[note - LOW]; let now = null, last = 0, here = 0, from = 0, open = 0;
  const show = x => { here = x; for (const o of moving) o.position.x = x; }, free = x => { open = x; ring.rotation.x = -.62 * x; };
  const away = way(0, 0, -1000), lips = P(-22, 0, gap), stay = 715, z = mm(gap), half = arc([0, 0, 0], 1, Math.PI / 2, -Math.PI / 2, 24, [1, 0, 0], [0, 0, 1]);
  const air = { goose: goose.map(p => spot(upright(p.toArray()))), bow: [P(-206, low, 0), P(back, low, 0), ...curveBack, P(-206, top, 0)].map(p => spot(upright(p))), bell: [P(-206, top, 0), P(306, top, 0)].map(p => spot(upright(p))) };
  const play = {
    low: LOW, high: midi('Bb4'), middle: midi('Bb3'),
    act(note, t = 0) {
      if (note == null) { now = null; last = 0; show(0); free(0); return; }
      if (note !== now || t < last) { from = here; now = note; } last = t;
      free(Math.max(open, ease(t, .06))); const to = chart(note)[2] / 100; show(from + (to - from) * ease(t, .1 + .1 * Math.abs(to - from) / .57));
    },
    wave(note) {
      const [, partial, cm] = chart(note), e = cm / 100, q = { kind: 'closed', k: partial, size: mm(17) }, bowNow = half.map(([x, , y]) => spot([mm(end) + e + x * mm(R), 0, mm(R) + y * mm(R)]));
      return [{ on: 'Inner slide', pts: [spot(lips), spot([mm(stay), 0, z])] }, { on: 'Outer slide', pts: [spot([mm(stay), 0, z]), ...bowNow, spot([mm(stay), 0, 0])] }, { on: 'Inner slide', pts: [spot([mm(stay), 0, 0]), spot([0, 0, 0])] }, { on: 'Neckpipe', pts: air.goose, dir: away }, { on: 'Tuning slide', pts: air.bow, dir: away }, { on: 'Bell', pts: air.bell, dir: away }].map(p => ({ ...q, ...p }));
    },
    say(note) {
      const [position, partial, cm] = chart(note);
      return `Position ${position}: the slide is ${cm < 1 ? 'closed, and the tube is about 270 cm long' : `${cm.toFixed(1)} cm out, so the tube is ${Math.round(2 * cm)} cm longer`}. The lips swing ${Math.round(hz(note))} times in a second and pick partial ${partial} of the tube.`;
    },
  };
  return Object.assign(k.assembly({ id: 'trombone', name: meta.name, parts, dims: [1.05, .26, .7] }), { play });
};
