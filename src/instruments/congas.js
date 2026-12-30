// Two congas on one stand: the conga, which comes apart, and the lower tumba. Height and widths of the skins after Wikipedia, "Conga". The line of the barrel, the steel bands, the hooks and the stand are drawn from photos.
import { M, shade } from '../core/materials.js';
import { at, bar, box, cyl, extrude, group, many, revolve, turn, washer, weld } from '../core/kit.js';
import { pipe, skin as loft, smooth } from './build/shapes.js';
import { around, mix, mm, polar, skinHead, soon, swing } from './build/skins.js';
export const meta = { id: 'congas', name: 'Congas', caption: 'Two congas, and one of them in its parts. Press a field: a hand hits the skin, and the skin swings. The swing is drawn much larger and slower than it is.', view: {} };
const PI = Math.PI, TALL = 762, LIFT = 200, STAVES = 18, HOOKS = 6, VIEW = PI / 4, APART = 226, MUFFLED = 62, OPEN = 63, LOW = 64;
// The barrel from the foot to the edge under the skin: [share of the height, share of the width at the top].
const LINE = [[0, .67], [.08, .77], [.18, .895], [.3, 1.025], [.42, 1.125], [.52, 1.18], [.62, 1.2], [.72, 1.18], [.82, 1.13], [.92, 1.055], [1, 1]];
const widthAt = u => { let i = 1; while (i < LINE.length - 1 && u > LINE[i][0]) i++; const [a, p] = LINE[i - 1], [b, q] = LINE[i]; return mix(p, q, (u - a) / (b - a)); };

/** One drum around x = z = 0. d: the width of the skin in mm. */
function conga(d) {
  const R = d / 2, top = LIFT + TALL, wood = shade(M.maple, -.04), wall = 11, out = LINE.map(([u, w]) => [mm(w * R), mm(LIFT + u * (TALL - 6))]), inn = LINE.map(([u, w]) => [mm(w * R - wall), mm(LIFT + u * (TALL - 6))]).reverse();
  // The staves are boards with a bend, wide in the middle and narrow at the ends, like those of a wine barrel.
  const step = 2 * PI / STAVES, board = weld(revolve([...out.slice(0, -1), [mm(R - 2.5), mm(top - 6)], [mm(R - 6), mm(top - 1)], ...inn], { open: 2 * PI - step, start: step / 2, crease: .55 }, {}, 72), {}), staves = list => many(board, list.map(i => [0, 0, 0, i * step]), wood);
  const front = Math.round(VIEW / step), pulled = [-1, 0, 1].map(i => (front + i + STAVES) % STAVES), rest = Array.from({ length: STAVES }, (_, i) => i).filter(i => !pulled.includes(i));
  const band = (u, w = 22) => { const p = [-1, 1].map(s => u + s * w / 2 / TALL), r = p.map(v => widthAt(v) * R); return revolve([[r[0] + .4, p[0]], [r[0] + 2, p[0]], [r[1] + 2, p[1]], [r[1] + .4, p[1]]].map(([a, v]) => [mm(a), mm(LIFT + v * (TALL - 6))]), { crease: .8 }, M.nickel, 84); };
  const bands = group([.2, .4, .65, .915].map(u => band(u))), foot = group(revolve([[-12, -3], [3, -3], [R * .034 + 3, 26], [R * .034 + .6, 26], [.6, 0], [-12, 0]].map(([q, y]) => [mm(R * LINE[0][1] + q), mm(LIFT + y)]), { crease: .8 }, M.nickel, 72));

  // The skin goes around the edge and far down the side, so the rim does not touch the hands.
  const S = skinHead(mm(R - 7), shade(M.skin, -.09), { modes: ['0,1', '1,1'], dirs: [0, VIEW], collar: [[R - 3, -.8], [R + 1, -4], [R + 4, -11], [R + 7, -28], [R + 10, -48], [R + 18, -53]].map(p => p.map(mm)), rings: 12, seg: 60 }), skin = at(group(S.node, at(washer(mm(R + 20), mm(R + 9), mm(9), shade(M.skin, -.2), 72), 0, -mm(62), 0)), 0, mm(top), 0);
  const side = VIEW, plateY = top - 196, plateU = (plateY - LIFT) / TALL, shellR = widthAt(plateU) * R, lugR = shellR + 17, hook = R + 31;
  const rim = at(group(revolve([[R + 13, -53], [R + 20, -48], [R + 27, -51], [R + 30, -58], [R + 28, -74], [R + 25, -74], [R + 26, -60], [R + 22, -55], [R + 14, -56]].map(p => p.map(mm)), { crease: .35 }, M.nickel, 96), weld(group(around(HOOKS, a => turn(at(extrude([[-21, 0], [21, 0], [11, -20], [6, -26], [-6, -26], [-11, -20]].map(p => p.map(mm)), mm(3.2), {}), 0, -mm(70), mm(R + 27)), 0, a, 0), side)), M.nickel)), 0, mm(top), 0);
  const line = smooth([[R + 20, -86], [R + 21, -78], [R + 27, -72], [hook + 2, -76], [hook + 3, -90], [hook + 3, -112], [lugR, -158], [lugR, -236]].map(([r, y]) => [0, mm(top + y), mm(r)]), 34), hooks = weld(group(around(HOOKS, a => turn(group(pipe(line, mm(4.2), {}, { sides: 10 }), at(cyl(mm(7.6), mm(7.6), mm(11), {}, 6), 0, mm(top - 231), mm(lugR))), 0, a, 0), side)), shade(M.steel, -.05));
  const plate = () => { const m = extrude([[-38, 40], [38, 40], [40, 34], [6, -52], [0, -56], [-6, -52], [-40, 34]].map(p => p.map(mm)), mm(3.4), {}), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 / (2 * mm(shellR))); m.geometry.computeVertexNormals(); return m; };
  const plates = weld(group(around(HOOKS, a => turn(group(at(plate(), 0, mm(plateY), mm(shellR + 2.6)), at(cyl(mm(8.6), mm(8.6), mm(30), {}, 18), 0, mm(plateY - 22), mm(lugR)), at(box(mm(9), mm(24), mm(12), {}), 0, mm(plateY - 19), mm(shellR + 6)), [-1, 1].map(s => { const c = cyl(mm(4.4), mm(3.6), mm(3), {}, 14); c.geometry.rotateX(PI / 2); return at(c, s * mm(26), mm(plateY + 28), mm(shellR + 2)); })), 0, a, 0), side)), M.nickel);
  return { R, top, S, skin, rim, hooks, plates, bands, foot, shell: staves(rest), front: staves(pulled) };
}
/** A plain wooden right hand, palm down, as the figure of the Stage has it. The knuckles are over the origin, and the fingers point to -z. */
function hand() {
  const oval = (z, w, h, y) => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 2 * PI, c = Math.cos(a), s = Math.sin(a), e = v => Math.sign(v) * Math.abs(v) ** .75; return [mm(e(c) * w / 2), mm(y + e(s) * h / 2), mm(z)]; }), wood = shade(M.boxwood, .06);
  const palm = loft([oval(-6, 80, 17, 9), oval(8, 86, 22, 11.5), oval(40, 88, 27, 14), oval(74, 78, 30, 16), oval(98, 60, 32, 18), oval(122, 54, 36, 20), oval(170, 58, 44, 24)], wood, { around: true, ends: true }), finger = (x, long, r) => pipe(smooth([[x, 10, 2], [x * 1.05, 11.5, -long * .4], [x * 1.08, 9, -long * .8], [x * 1.09, 7.5, -long]].map(p => p.map(mm)), 12), t => mm(r) * (t > .93 ? .72 : 1 - .16 * t), wood, { sides: 12 });
  return group(palm, [[-31, 72], [-10.5, 82], [10.5, 77], [31, 60]].map(([x, l], i) => finger(x, l, i === 3 ? 7.6 : 8.8)), pipe(smooth([[-30, 14, 70], [-50, 13, 46], [-60, 11, 18], [-62, 9, 0]].map(p => p.map(mm)), 12), t => mm(12) * (t > .93 ? .72 : 1 - .2 * t), wood, { sides: 12 }));
}

export default k => {
  // Side by side as the player has them: the tumba is at the right hand.
  const across = s => [Math.cos(VIEW) * mm(APART) * s, 0, -Math.sin(VIEW) * mm(APART) * s], home = (s, ...o) => at(group(...o), ...across(s)), A = conga(298), B = conga(318), hands = [hand(), hand()], arms = hands.map(h => { const g = group(h); g.rotation.order = 'YXZ'; g.visible = false; return g; });
  // The stand: a post between the drums, two arms that hold the shells, a cradle with rubber pads, and three legs.
  const lay = o => turn(o, 0, VIEW, 0), iron = M.nickel, post = weld(group(at(cyl(mm(19), mm(19), mm(400), {}, 24), 0, mm(110), 0), at(cyl(mm(13), mm(13), mm(320), {}, 20), 0, mm(505), 0), at(cyl(mm(25), mm(25), mm(34), {}, 24), 0, mm(490), 0), bar([0, mm(507), 0], [0, mm(507), mm(52)], mm(5), {}, 10), bar([-mm(18), mm(507), mm(52)], [mm(18), mm(507), mm(52)], mm(5), {}, 10), at(cyl(mm(28), mm(28), mm(30), {}, 24), 0, mm(284), 0), at(cyl(mm(26), mm(26), mm(26), {}, 24), 0, mm(128), 0)), iron);
  const reach = (R, y) => APART - widthAt((y - LIFT) / TALL) * R, high = 800, cradle = 440, arm = (s, R) => group(at(box(mm(reach(R, high) + 2), mm(7), mm(46), {}), s * mm(reach(R, high) + 2) / 2, mm(high), 0), at(box(mm(5), mm(64), mm(46), {}), s * mm(reach(R, high) - 2), mm(high - 26), 0), at(box(mm(reach(R, cradle) - 8), mm(9), mm(30), {}), s * mm(reach(R, cradle) - 8) / 2, mm(cradle), 0));
  const pad = (s, R) => { const r = widthAt((cradle - LIFT) / TALL) * R + 2, o = Array.from({ length: 9 }, (_, i) => (i / 8 - .5) * .62), m = extrude([...o.map(a => [r * Math.cos(a), r * Math.sin(a)]), ...[...o].reverse().map(a => [(r + 11) * Math.cos(a), (r + 11) * Math.sin(a)])].map(p => p.map(mm)), mm(34), {}); m.geometry.rotateX(PI / 2); return at(turn(m, 0, s > 0 ? PI : 0, 0), s * mm(APART), mm(cradle + 4), 0); };
  const legs = [0, 1, 2].map(i => VIEW + PI + i * 2 * PI / 3), strut = a => group(bar(polar(mm(24), a, mm(300)), polar(mm(400), a, mm(14)), mm(9), {}, 12), bar(polar(mm(22), a, mm(141)), polar(mm(222), a, mm(171)), mm(6), {}, 10));
  const stand = group(lay(post), lay(weld(group(arm(-1, A.R), arm(1, B.R)), iron)), weld(group(legs.map(strut)), iron), lay(weld(group(pad(-1, A.R), pad(1, B.R)), M.rubber)), weld(group(legs.map(a => at(cyl(mm(17), mm(13), mm(30), {}, 18), ...polar(mm(400), a)))), M.rubber));

  const part = (name, note, node, explode) => ({ name, note, node, explode }), up = y => [0, y, 0], toward = (m, y = 0) => [Math.sin(VIEW) * m, y, Math.cos(VIEW) * m];
  const parts = [
    part('Tuning hooks', 'Six bent rods. A nut at the end of each one pulls the rim down.', home(-1, A.hooks), up(.5)),
    part('Rim', 'A round steel ring far below the edge, so that no hand hits it.', home(-1, A.rim), up(.36)),
    part('Skin', 'Thick rawhide. The player hits it with bare hands.', home(-1, A.skin, arms[0]), up(.2)),
    part('Staves', 'Three of the eighteen bent boards.', home(-1, A.front), [toward(.16), [toward(.16)[0] - .24, -.02, toward(.16)[2] + .24]]),
    part('Shell', 'A barrel that is open at the foot. The air in it swings with the skin.', home(-1, A.shell), up(0)),
    part('Bands', 'Steel around the boards, as on a wine barrel.', home(-1, A.bands), up(0)),
    part('Side plates', 'They hold the hooks and spread the pull over the wood.', home(-1, A.plates), up(0)),
    part('Foot ring', 'It protects the edge when the drum stands on the floor.', home(-1, A.foot), up(-.13)),
    part('Tumba', 'The larger drum with the lower tone.', home(1, B.shell, B.front, B.bands, B.plates, B.foot, B.skin, B.rim, B.hooks, arms[1]), up(0)),
    part('Stand', 'It lifts both drums off the floor, so that the sound can leave at the foot.', stand, up(0)),
  ];

  /** Fingers on the skin near the rim. lift: how far the hand has gone back up, 0 to 1. */
  const put = (i, D, y, lift) => { arms[i].visible = true; const [x, , z] = polar(mm(D.R - 12), VIEW + .16); arms[i].position.set(x, mm(D.top) + y + mm(4) + mm(105) * lift, z); arms[i].rotation.set(.1 - .5 * lift, VIEW + .1, 0); };
  const play = {
    low: MUFFLED, high: LOW, pads: [{ note: OPEN, name: 'Open tone' }, { note: MUFFLED, name: 'Muffled tone' }, { note: LOW, name: 'Low drum' }],
    act(note, t = 0) {
      arms[0].visible = arms[1].visible = false; if (note == null) { A.S.move(0, 0, 0); B.S.move(0, 0, 0); return; }
      const i = note === LOW ? 1 : 0, D = i ? B : A, h = mm(15) * (note === MUFFLED ? Math.exp(-5 * t) : 1), y = -h * swing(t); (i ? A : B).S.move(0, 0, 0); D.S.move(0, y, .35 * y);
      put(i, D, note === MUFFLED ? .45 * y : -.45 * mm(15), note === MUFFLED ? 0 : soon(t || 1e-9, .2));
    },
    /** A line over the skin, across the view. The edge rests, and the middle moves most. */
    rings: note => note === MUFFLED && ['Skin'],
    wave(note) { if (note === MUFFLED) return []; const i = note === LOW ? 1 : 0, D = i ? B : A, [cx, , cz] = across(i ? 1 : -1), e = [Math.cos(VIEW), -Math.sin(VIEW)], r = mm(D.R - 7); return [{ on: i ? 'Tumba' : 'Skin', kind: 'string', k: 1, pts: [-1, 1].map(s => [cx + s * r * e[0], mm(D.top + 2), cz + s * r * e[1]]), dir: [0, -1, 0], size: mm(15) }]; },
    // The two numbers are measured in the recordings that the page plays.
    say(note) { return { [OPEN]: 'Four fingers hit near the edge and leave at once, so the skin can ring. In this recording it swings about 165 times in a second.', [MUFFLED]: 'The fingers hit the same place and stay there. They stop the skin, and the tone is short and dull.', [LOW]: 'The same open stroke on the tumba. Its skin is wider, and it swings about 139 times in a second.' }[note]; },
  };
  return Object.assign(k.assembly({ id: 'congas', name: meta.name, parts, dims: [.9, .97, .9] }), { play });
};
