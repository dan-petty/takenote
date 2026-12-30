// Bass clarinet in B-flat with the range to the low written C, French system.
// The proportions, the places of the pads and the curves of neck and bell are read from photographs of a current model, in units: the wood is 32.6 wide and 820 long. S is the size of one unit in millimeters.
// It follows from an owner who measured the wood of that model: 37 and 63 cm (musiktreff.info, topic 21349). A check: with this size each open pad lies at 91 to 98 percent of a quarter of its wave,
// as on the measured clarinet in B-flat. The bore is 23.5 mm, after the data of dealers.
// Fingerings: Woodwind Fingering Guide (wfg.woodwind.org), an octave below the clarinet. The lowest notes and the two register vents after Wikipedia, Bass clarinet.
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty, wave as waveOf } from '../core/music.js';
import { MOVES, any, boehm, fingering, firstOpen, horn, keywork, mouthpiece, works } from './build/single-reeds.js';

export const meta = {
  id: 'bass-clarinet', name: 'Bass clarinet',
  caption: 'The bass clarinet in its parts. Press a key or a letter: the pads move, and the air in the tube shows its wave.',
  view: { target: [0, .62, 0], height: 1.34 },
};
/** The four lowest notes, written C to E flat, close one more pad each. The other notes use the keys of the clarinet. For the highest ones the first finger only bares the small hole in its plate, which stays down (`half`). */
const LOWEST = fingering('34:T123456 lowC:1; 35:T123456 lowC#:1; 36:T123456 D:1; 37:T123456 Eb:1');
const PRESS = new Map(Array.from({ length: 41 }, (_, i) => { const f = LOWEST(34 + i) || boehm(46 + i); return [34 + i, f.partial === 5 ? { ...f, keys: new Set([...f.keys, 'half']) } : f]; })), press = note => PRESS.get(note);
const C_ = any('lowC'), CS = any('lowC', 'lowC#'), D_ = any('lowC', 'lowC#', 'D'), EB = any('lowC', 'lowC#', 'D', 'Eb'), E_ = keys => EB(keys) || MOVES.E(keys), F_ = keys => EB(keys) || MOVES.F(keys);
const LOWVENT = keys => keys.has('reg') && keys.has('6'), TOPVENT = keys => keys.has('reg') && !keys.has('6');
/** The pads from the neck to the bell, u: distance from the upper end of the wood. All holes have a pad, because no finger could cover them. */
const HOLES = [
  { u: 25, a: -70, cup: 6.6, opens: TOPVENT, vent: true }, { u: 61, a: -66, cup: 6.6, opens: LOWVENT, vent: true }, { u: 76, a: -122, cup: 6.4, opens: () => false }, { u: 88, a: 0, cup: 7.6, opens: MOVES.a }, { u: 108.5, a: -44, cup: 8, opens: MOVES.g }, { u: 135, a: -8, cup: 7.2, shuts: MOVES.thumb },
  { u: 150, a: -80, cup: 6.8, opens: () => false }, { u: 156, a: 180, cup: 8, finger: 'T' }, { u: 171, a: 0, cup: 7.6, finger: '1' }, { u: 184, a: 0, cup: 5.2, shuts: MOVES.two }, { u: 196, a: 0, cup: 7.4, finger: '2' }, { u: 207, a: -126, cup: 6.8, opens: () => false }, { u: 229, a: -80, cup: 6.8, opens: MOVES.s4 },
  { u: 266, a: -4, cup: 10.6, finger: '3' }, { u: 285.6, a: -4, cup: 6.8, opens: MOVES.C }, { u: 330, a: 0, cup: 9.6, shuts: MOVES.low }, { u: 363, a: 0, cup: 9.8, finger: '4' }, { u: 370, a: -100, cup: 9.4, opens: MOVES.B }, { u: 388, a: 0, cup: 8.6, finger: '5' }, { u: 413, a: 0, cup: 8.6, finger: '6' },
  { u: 484, a: 74, cup: 10.6, opens: MOVES.G }, { u: 526, a: -62, cup: 11.6, shuts: F_ }, { u: 563, a: -62, cup: 11.6, opens: MOVES.S }, { u: 623, a: -62, cup: 12.2, shuts: E_ }, { u: 677, a: -62, cup: 12.2, shuts: EB }, { u: 729, a: -62, cup: 12.2, shuts: D_ }, { u: 782, a: -62, cup: 12.2, shuts: CS }, { u: 843, a: -62, cup: 12.4, shuts: C_ },
];
const S = 1.22, UP = 300, END = 820, RW = 16.3, MOUTH = 90, BORE = 23.5 / 2 / S;

export default k => {
  const { group, at, turn, weld, box, ring, ball, bar, cyl, washer } = k, mm = v => v / 1000, Y = 976, wood = M.grenadilla, silver = M.silver;
  /** The instrument stands on its peg. The front with the plates looks to +x, the player is at -x. */
  const stand = (...o) => at(turn(group(o), 0, 0, -Math.PI / 2), 0, mm(Y), 0), world = u => [0, mm(Y - u), 0].map(v => v * S), big = o => { const g = group(o); g.scale.setScalar(S); return g; };
  const w = works(k, RW, silver, 8), { turned, hoop, rod, post, axle, cup, pad, seat, hole, dot, set, P } = w, keys = keywork(k), lever = pts => w.lever(pts, { steps: 3 }), put = (part, o) => keys.put(part, { w, lift: 3.2, ...o });
  const HI = 'upper pads', LO = 'lower pads', find = u => HOLES.find(o => o.u === u), cap = u => cup(u, find(u).a, find(u).cup), pads = (...us) => ({ padsIn: us[0] < UP ? HI : LO, pads: us.map(u => pad(u, find(u).a, find(u).cup)) }), line = (a, h = 7) => [P(0, a, h), P(900, a, h)];
  const cork = (u0, u1, q) => turned([[u0, q - .6], [u0 + .5, q], [u1 - .5, q], [u1, q - .6], [u1, q - 1], [u0, q - 1]], M.cork, 28), posts = list => weld(group(list.map(p => post(p[0], p[1], p[2] ?? 7, 2.2))), silver);
  const drill = (a, b) => { const o = HOLES.filter(q => q.u > a && q.u < b); return [weld(group(o.map(q => seat(q.u, q.a, q.cup * .84, .25, wood))), shade(wood, .05)), weld(group(o.map(q => hole(q.u, q.a, q.cup * .62, .27))), M.hollow)]; };

  const upper = group(turned([[0, 14.6], [0, RW], [UP, RW], [UP, 14], [322, 14], [322, BORE], [24, BORE], [24, 14.6]], wood, 32), hoop(-1, 9, 14.6, 17.6, silver, 28), hoop(UP - 7, UP - .2, 14, 17.4, silver, 28), cork(303, 319, 14.5), drill(0, UP),
    posts([[14, -131, 8], [128, -131, 8], [48.6, -118, 8], [70, -118, 8], [158, -118, 8], [121, 22], [121, -16], [108, 52, 6], [152, 52, 6], [126.8, -44], [143.4, -44], [160, -44], [207.6, -44], [278, -44], [234, 32, 6], [291, 32, 6]]), weld(group([-92, -100, -108, -116].flatMap((a, i) => [post([68, 142, 199, 221][i], a, 9, 1.9), post(296, a, 9, 1.9)])), silver));
  const lower = group(turned([[UP, 14.6], [UP, RW], [END, RW], [END, 14], [838, 14], [838, BORE], [324, BORE], [324, 14.6]], wood, 32), hoop(UP + .2, UP + 7, 14.6, 17.4, silver, 28), hoop(END - 8, END - .2, 14, 17.6, silver, 28), cork(823, 835, 14.5), drill(UP, END),
    posts([[316, -44], [349.6, -44], [424, -44], ...[-18, 4, 15, 26, 37, 48].map(a => [426, a, 8]), [426, -29, 8], [467, -40, 8], [553, -18, 8], [571.4, -7, 8], [630.6, 4, 8], [684.6, 15, 8], [736.6, 26, 8], [533.6, 37, 8], [491.6, 48, 8], [789.6, -29, 8], [814, -40, 8], [640, -40, 8], [362, -72, 6], [403.4, -72, 6], [392, -104], [431.6, -104], [475.4, -104]]), weld(group([52, 64, 76, 90].map(a => set(box(mm(9), mm(9.4), mm(2.4)), 318, a + 6, -1))), silver));

  // Keys for the left hand. Plates lie under the fingers; what a finger cannot reach hangs on the same rods.
  const plate = (id, u, extra = []) => put('Finger plates', { id, when: any(id, id === '1' ? 'half' : id), axis: line(-44), up: [u, 0], open: true, ...pads(u), tip: dot(u, 0, 4.6, 5), metal: [cap(u), rod(u - 9.5, u + 9.5, -44, 7), lever([[u, -44, 7.2, 4], [u, -24, 6.6, 3], [u, -3, 4.9, 1.6]]), ...extra] });
  plate('1', 171, [w.eye(171, 3, 2.7, 1.1, 5)]); plate('2', 196);
  // The third finger has only a touch. Its hole would be too far down for the hand.
  put('Finger plates', { id: '3', axis: line(-44), up: [219, 0], open: true, ...pads(266), tip: dot(219, 0, 4.6, 5), metal: [cup(219, 0, 7.4), cap(266), rod(209.5, 276, -44, 7), lever([[219, -44, 7.2, 4], [219, -24, 6.6, 3], [219, -3, 4.9, 1.6]]), lever([[266, -44, 7.2, 4.4], [266, -28, 6.8, 3.4], [266, -7, 4.9, 1.8]])] });
  put('Finger plates', { when: MOVES.two, axis: line(-44), up: [184, 0], open: true, ...pads(184), metal: [cap(184), rod(181.4, 185.8, -44, 7), lever([[183.6, -44, 7.2, 3], [184, -22, 6.4, 2.6], [184, -3, 4.9, 1.6]])] });
  put('Finger plates', { when: MOVES.thumb, axis: line(-44), up: [135, -8], open: true, ...pads(135), metal: [cap(135), rod(128.4, 141.8, -44, 7), lever([[135, -44, 7.2, 3.6], [135, -28, 6.6, 3], [135, -11, 4.9, 1.6]]), lever([[139, -44, 7.2, 3.2], [142, -66, 5.4, 2.8], [145, -90, 5, 2.8], [147, -112, 5, 2.8], [148, -132, 5.4, 3]])] });
  put('Thumb keys', { id: 'T', axis: [P(100, -154, 6), P(300, -154, 6)], up: [156, 180], open: true, ...pads(156), tip: dot(156, 180, 4.4, 5), metal: [cap(156), rod(145, 168, -148, 6), lever([[156, -148, 6.2, 3.4], [156, -164, 6, 2.8], [156, -179, 4.9, 1.6]])] });
  put('Throat keys', { id: 'a', when: MOVES.a, axis: [P(121, 20, 7), P(121, -20, 7)], up: [88, 0], ...pads(88), tip: dot(150, 12, 4, 11.4), metal: [cap(88), axle(121, 3, 13, 7), lever([[86, 0, 5, 1.6], [94, 0, 7.4, 3], [108, 1, 9.4, 3.6], [121, 3, 9.2, 4.2], [133, 9, 10.2, 4.6], [143, 12, 10, 9.4], [151, 12, 9.4, 10], [160, 12, 8.4, 6.6]])] });
  put('Throat keys', { id: 'g', when: MOVES.g, axis: line(52, 6), up: [108.5, -44], lift: 3, ...pads(108.5), tip: dot(174, 56, 4, 11), metal: [rod(109.6, 150.4, 52, 6), cap(108.5), lever([[113, 52, 6.2, 3.4], [113, 26, 4.8, 2.8, 1.6], [112, -2, 4.4, 2.8, 1.6], [109.6, -28, 5, 2.2, 1.8], [108.5, -42, 5, 1.6]]), lever([[146, 52, 6.4, 3.8], [156, 54, 8, 4, 2, -8], [166, 56, 9.4, 8, 2, -24], [174, 56, 9.6, 9.6, 2, -28], [185, 55, 8.4, 7, 2, -28]])] });
  const vent = (u, when, v, a, b) => put('Register keys', { id: u === 61 ? 'reg' : null, when, axis: line(v, 8), up: [u, find(u).a], lift: 2.6, ...pads(u), metal: [cap(u), rod(a, b, v, 8), lever([[u, v, 8.2, 3.6], [u, -98, 8, 3], [u, find(u).a - 2, 4.9, 1.6]])] });
  vent(25, TOPVENT, -131, 15.5, 126.4); vent(61, LOWVENT, -118, 50, 68.6); put('Register keys', { id: 'reg', when: MOVES.reg, axis: line(-118, 8), up: [140, -150], lift: -2.6, tip: dot(138, -166, 4, 10), metal: [rod(71.5, 156.5, -118, 8), lever([[132, -118, 8.4, 4], [133, -131, 11, 4.4], [135.4, -148, 10.2, 7], [138, -166, 8.4, 9.6], [140, -186, 7, 7]])] });
  const side = (id, u, a, tu) => { const b = find(u).a, to = f => a - 5 + (f * (-135 - a)); put('Side keys', { id, axis: line(a, 9), up: [u, b], lift: 3, ...pads(u), tip: dot(tu, to(.72), 3.8, 15.4), metal: [cap(u), rod(u - 6.4, 294.5, a, 9, 1.4), rod(297.5, tu, a, 9, 1.4), lever([[u, a, 9.2, 3.2], [u, (a + b) / 2, 7, 2.8], [u, b, 4.9, 1.6]]), lever([[tu, a, 9.6, 3.4], [tu, to(0), 12.4, 4.4], [tu, to(.4), 13, 7], [tu, to(.72), 12.8, 7.2], [tu, to(1), 12, 5.4]])] }); };
  side('s1', 76, -92, 314); side('s2', 150, -100, 323); side('s3', 207, -108, 332); side('s4', 229, -116, 341);
  put('Left hand keys', { id: 'C#', when: MOVES.C, axis: line(32, 6), up: [285.6, -4], lift: 3, ...pads(285.6), tip: dot(240, 46, 4.2, 12), metal: [cap(285.6), rod(235.6, 289.4, 32, 6), lever([[285.6, 32, 6.2, 3.4], [285.6, 14, 5.8, 2.8], [285.6, -2, 4.9, 1.6]]), lever([[258, 32, 6.4, 3.8], [250, 38, 8.4, 5, 2, -8], [241, 45, 9.8, 9.4, 2, -20], [231, 48, 9.6, 7, 2, -24]])] });
  // The left little finger: four rockers. Each touch goes down, and the far end lifts a plate of the key for the right hand.
  const lean = (id, when, a, u, h, to, end) => put('Left hand levers', { id, when, axis: [P(318, a - 12, 9.4), P(318, a + 12, 9.4)], up: [430, a], lift: 2.6, tip: dot(u + 8, a, 4.2, h + 2.4), metal: [axle(318, a + 3, 6, 9.4), lever([[u - 6, a, h, 7.4, 2, -24], [u + 5, a, h - .4, 10.4, 2, -22], [u + 20, a, h - 4, 6, 2, -10], [u + 36, a, 10.6, 3.6], [318, a, 9.6, 3.4], [380, (a + end) / 2, 9.2, 2.8], [to + 1.6, end, 10.2, 2.8]])] });
  lean('lE', MOVES.E, 52, 254, 15.4, 429.6, 57); lean('lF', keys => MOVES.F(keys) && !MOVES.E(keys) && !MOVES.S(keys), 64, 243, 17.6, 433, 64); lean('lF#', MOVES.S, 76, 256, 20, 436.4, 71); lean('lG#', MOVES.G, 90, 266, 21.4, 439.8, 78);

  // Keys for the right hand and the long rods to the lowest pads.
  plate('4', 363); plate('5', 388); plate('6', 413); put('Finger plates', { when: MOVES.low, axis: line(-44), up: [330, 0], open: true, ...pads(330), metal: [cap(330), rod(317.5, 347.8, -44, 7), lever([[330, -44, 7.2, 4.2], [330, -24, 6.8, 3.2], [330, -3, 4.9, 1.8]])] });
  put('Finger plates', { id: 'B', when: MOVES.B, axis: line(-72, 6), up: [370, -100], ...pads(370), tip: dot(400.5, -20, 3, 8.6), metal: [cap(370), rod(363.6, 401.8, -72, 6), lever([[370, -72, 6.2, 3.6], [370, -84, 6, 3], [370, -98, 4.9, 1.6]]), lever([[400, -72, 6.4, 3.4], [400.6, -52, 9.6, 3.2], [400.6, -30, 8.4, 3.2], [400.6, -8, 6.6, 2.4]])] });
  // The six touches of the right little finger, in three rows: outside F sharp, E and E flat, inside G sharp, F and D. The rods lie side by side.
  const touch = (row, outer, a) => { const u = [432, 444, 456][row]; return [lever(outer ? [[u + 6, a, 9, 4], [u + 4, Math.min(a - 8, -20), 11.4, 4], [u, -38, 12.8, 7], [u - 2, -52, 14.4, 8.6, 2, 14], [u - 3.6, -67, 15, 7, 2, 20]] : [[u + 6, a, 9, 4], [u + 4, a - 11, 12.4, 4], [u + 1.4, -4, 15.6, 5], [u - 2, -26, 16.2, 8.8, 2, 8], [u - 3.6, -43, 15.4, 7, 2, 12]]), dot(u - 2, outer ? -54 : -28, 4, outer ? 17.4 : 18.4)]; };
  const reach = (u, a, over = -20) => lever(a > over ? [[u, a, 8.4, 4.2], [u, a - 9, 11.6, 3.4], [u, -30, 11.4, 3.2], [u, -59, 4.9, 1.8]] : [[u, a, 8.4, 4.2], [u, a - 8, 7.8, 3.2], [u, -59, 4.9, 1.8]]), plateOf = (u, a, to) => lever([[u, a, 8.4, 3], [u, a + 7, 12, 2.8], [u, to + 3, 13.2, 3]]);
  const low = (id, when, a, [spoon, tip], u, more = []) => put('Low keys', { id, when, axis: line(a, 8), up: [u, -62], lift: 3.6, open: true, ...pads(u), tip, metal: [cap(u), rod(427.4, u + 6, a, 8, 1.7), reach(u, a), spoon, ...more] });
  low('F', F_, 37, touch(1, false, 37), 526, [plateOf(433, 37, 64)]); low('E', E_, 4, touch(1, true, 4), 623, [plateOf(429.6, 4, 57)]); low('Eb', EB, 15, touch(2, true, 15), 677); low('D', D_, 26, touch(2, false, 26), 729);
  const [sharp, sharpTip] = touch(0, true, -18), [flat, flatTip] = touch(0, false, 48);
  put('Low keys', { id: 'G#', when: MOVES.G, axis: line(48, 8), up: [484, 74], lift: 3.4, ...pads(484), tip: flatTip, metal: [cap(484), flat, rod(427.4, 490, 48, 8, 1.7), plateOf(439.8, 48, 78), lever([[484, 48, 8.4, 4], [484, 60, 7.6, 3.2], [484, 72, 4.9, 1.8]])] });
  // F sharp opens a pad on the same side: a second rod turns the other way.
  put('Low keys', { id: 'F#', when: MOVES.S, axis: line(-18, 8), up: [430, -40], lift: -2.4, tip: sharpTip, metal: [sharp, rod(427.4, 551.6, -18, 8, 1.7), plateOf(436.4, -18, 71), lever([[549, -18, 8, 3], [549, -14, 6.4, 3], [549, -10, 5.2, 2.6]])] });
  put('Low keys', { when: MOVES.S, axis: line(-7, 8), up: [563, -62], lift: 3.6, ...pads(563), metal: [cap(563), rod(546, 570, -7, 8, 1.7), reach(563, -7, -4), lever([[549, -7, 8, 3], [549, -11, 8.2, 2.8], [549, -15, 8.6, 2.6]])] });
  // The right thumb turns a short rod at the back. Its arm goes below the long rod at the front and lifts it on the far side, so the pad on this side closes.
  const thumb = (id, when, u, us, a, from, link) => {
    put('Low keys', { when, axis: line(a, 8), up: [us, -62], lift: 3.6, open: true, ...pads(us), metal: [cap(us), rod(from, us + 6, a, 8, 1.7), reach(us, a), lever([[link, a, 8, 3], [link, a + 4, 6.6, 3], [link, a + 8, 5.8, 2.6]])] });
    put('Thumb keys', { id, when: any(id), axis: line(-104), up: [u, -140], lift: -3, tip: dot(u, -136, 4.4, 13), metal: [rod(u - 14.6, link + 2.6, -104, 7), lever([[u - 15, -128, 9, 8.4], [u - 6, -132, 10.6, 14], [u + 6, -132, 10.6, 14], [u + 15, -128, 9, 8.4]]), lever([[u, -104, 7.4, 6], [u, -118, 8.6, 6], [u, -130, 9.4, 6]]), lever([[link, -104, 7.4, 3.4], [link, -82, 5, 2.8], [link, a - 14, 2.8, 2.8], [link, a + 9, 3.4, 2.6]])] });
  };
  thumb('lowC#', CS, 408, 782, -29, 427.4, 428.8); thumb('lowC', C_, 448, 843, -40, 468.4, 471);
  const rest = weld(group(set(box(mm(18), mm(2), mm(12)), 372, 180, -.4), lever([[366, 180, 1.6, 9], [372, 180, 4, 10.6], [376, 180, 9, 13], [377, 180, 15, 15, 2.6], [375, 180, 22, 13, 2.4]]), at(ring(mm(8), mm(1.6), {}, 24).rotateX(Math.PI / 2), mm(268), -mm(RW + 9), 0)), silver);

  // Neck, mouthpiece and bell in the plane x, y of the room.
  const lean0 = 38 * Math.PI / 180, elbow = [-112, -23], tipAt = [elbow[0] - MOUTH / S * Math.cos(lean0), elbow[1] + MOUTH / S * Math.sin(lean0)], up = ([x, y]) => [x, Y + y, 0];
  const neckLine = [[0, -22], [0, 0], [0, 15], [-6, 31], [-22, 39], [-38, 31], [-46, 13], [-52, -7], [-62, -27], [-79, -38], [-97, -34], elbow].map(up), neck = horn(k, neckLine, [[0, 13.8], [21, 13.8], [24, 12.6], [180, 12.2], [250, 12.4]], silver, { steps: 64, sides: 18, wall: 0 });
  const face = (o, [x, y], a) => at(turn(group(o), 0, 0, a), mm(x), mm(Y + y), 0), sleeve = face([hoop(-13, 8, 11.8, 14.8, silver, 28), hoop(-14, -10.6, 12, 15.7, silver, 28), hoop(4.4, 8.4, 12, 15.7, silver, 28)], elbow, -lean0 + Math.PI), collar = stand(hoop(-9, -1.2, 12.4, 18, silver, 28), cork(3, 19, 14.5));
  const neckNode = group(neck.node, sleeve, collar, face([hoop(-1.6, 1.6, 12, 13.8, silver, 24)], [-49, 3], 1.36));
  const mouth = mouthpiece(k, { L: 80, r0: 11.8, r1: 15.2, beak: 37, table: 12.6, drop: 2.6, reed: { L: 76, w: 16.4, t: 3.2, cut: 32 }, ligature: { from: 42, to: 68, wide: 6.5 }, body: M.black, end: group(turned([[78, 10], [78, 13], [101, 13], [101, 10]], M.black, 28), turned([[82, 12.4], [82, 14], [97, 14], [97, 12.4]], M.cork, 28)) });
  const strip = group(mouth.reed), head = o => at(turn(group(o), 0, 0, -lean0), mm(tipAt[0]) * S, mm(Y + tipAt[1]) * S, 0); strip.position.set(mouth.pivot, 0, 0); mouth.reed.position.set(-mouth.pivot, 0, 0);
  const bow = horn(k, [[0, 158], [0, 138], [0, 119], [6, 102], [24, 93], [42, 102], [48, 119]].map(([x, y]) => [x, y, 0]), [[0, 16.4], [40, 16.4], [70, 16.6], [120, 18.4]], silver, { steps: 32, sides: 22, wall: 0 });
  const flare = horn(k, [[48, 117], [48.6, 145], [52, 176], [60, 210], [74, 243], [83, 258]].map(([x, y]) => [x, y, 0]), [[0, 18.6], [30, 20], [60, 23.6], [90, 29], [115, 36], [133, 44.5], [144, 53], [150, 59]], silver, { steps: 30, sides: 30, wall: 0 });
  const [near, far] = flare.line.slice(-2), rim = at(turn(ring(mm(flare.r(flare.long) - .6), mm(1.7), silver, 32), 0, 0, -Math.atan2(far[0] - near[0], far[1] - near[1])), ...far), bellNode = group(bow.node, flare.node, rim, stand(hoop(END, END + 12, 14.4, 18, silver, 28)), at(washer(mm(20.4), mm(17.4), mm(6), silver, 28), mm(48), mm(115), 0), stand(set(cyl(mm(9.6), mm(9.6), mm(3), shade(silver, -.1), 24), 843, -62, -2.6), hole(843, -62, 7.4, .42)), bar([mm(16), mm(214), 0], [mm(33), mm(196), 0], mm(1.8), silver, 8));
  const peg = group(at(box(mm(12), mm(34), mm(15), silver), -mm(RW + 5), mm(Y - 806), 0), bar([-mm(RW + 7), mm(236), 0], [-mm(RW + 7), mm(24), 0], mm(3.1), silver, 12), bar([-mm(RW + 7), mm(196), mm(4)], [-mm(RW + 7), mm(196), mm(17)], mm(1.8), silver, 8), at(cyl(mm(5), mm(5), mm(4), silver, 18).rotateX(Math.PI / 2), -mm(RW + 7), mm(196), mm(16)), at(cyl(mm(5.4), mm(5.4), mm(13), silver, 18), -mm(RW + 7), mm(23), 0), at(ball(mm(13), M.rubber, 18), -mm(RW + 7), mm(13), 0));

  const part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more }), home = n => big(stand(keys.home(n))), R1 = [.075, 0, -.075], R2 = [.15, 0, -.15], L1 = [-.075, 0, .075], L2 = [-.13, 0, .13], lift = (v, y, more = 1) => [v[0] * more, y, v[2] * more], U = .05;
  const parts = [
    part('Mouthpiece', 'Like that of a clarinet, but wider.', head(mouth.piece), [-.13, .15, 0]),
    part('Reed', 'A broad strip of cane. It beats against the mouthpiece.', head(strip), [-.21, .09, 0]),
    part('Ligature', 'A metal band with two screws. It holds the reed.', head(mouth.ligature), [-.05, .21, 0]),
    part('Neck', 'A bent metal tube. It brings the mouthpiece to the player.', big(neckNode), [0, .11, 0]),
    part('Upper joint', 'Grenadilla. It holds the pads for the left hand.', big(stand(upper)), [0, U, 0]),
    part('Lower joint', 'Grenadilla. The pads on its lower half serve only the lowest notes.', big(stand(lower)), [0, 0, 0]),
    part('Bell', 'Metal, and bent upward, so that it does not hit the floor.', big(bellNode), [.19, 0, -.13]),
    part('Floor peg', 'Carries the weight on the floor. Its length is adjustable.', big(peg), [.1, 0, -.06]),
    part('Register keys', 'One thumb key opens one of two vents, high or low.', home('Register keys'), lift(L2, U)),
    part('Throat keys', 'Two keys for the left index finger: written A and G sharp.', home('Throat keys'), lift(R2, U + .02)),
    part('Finger plates', 'The holes are too large for fingers. The first plate has a small vent.', home('Finger plates'), lift(R2, .03)),
    part('Thumb keys', 'The left thumb has one plate, the right one two for the lowest notes.', home('Thumb keys'), lift(L2, 0, 1.35)),
    part('Side keys', 'Four long rods for the right index finger, mostly for trills.', home('Side keys'), lift(L2, .02)),
    part('Left hand keys', 'One key for the left little finger: the written C sharp.', home('Left hand keys'), lift(L1, .06, .8)),
    part('Left hand levers', 'Four levers for the left little finger. They work the low pads too.', home('Left hand levers'), lift(R2, .0, 1.5)),
    part('Low keys', 'Six keys for the right little finger, with long rods to the lowest pads.', home('Low keys'), lift(L2, 0)),
    part('Pads', 'Soft discs. The largest ones are about 3 cm wide.', home(HI), lift(R1, U)),
    { ...part('Pads', 'Soft discs. The largest ones are about 3 cm wide.', home(LO), lift(L1, 0, .9)), call: false },
    part('Thumb rest', 'It guides the right hand. Peg or strap carries the weight.', big(stand(rest)), lift(L1, .04, 1.2)),
  ]; parts[17].n = 17; parts[18].n = 18;

  const grow = pts => pts.map(p => p.map(v => v * S)), pieces = [['Mouthpiece', grow([up(tipAt), up(elbow)].map(p => p.map(mm)))], ['Neck', grow([...neck.line].reverse().filter(p => p[1] > mm(Y) - 1e-6 || p[0] < -.005).concat([[0, mm(Y), 0]]))], ['Upper joint', 0, UP], ['Lower joint', UP, END], ['Bell', grow([[0, mm(Y - END), 0], ...bow.line.filter(p => p[1] < mm(Y - END) || p[0] > .005), ...flare.line.slice(1)])]], run = pts => pts.reduce((l, p, i) => (i ? l + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0), TOPS = run(pieces[0][1]) + run(pieces[1][1]);
  let last = null, then = 0;
  const play = {
    low: midi('Bb1'), high: midi('D5'), middle: midi('Bb2'),
    act(note, t = 0) {
      const f = note == null ? null : press(note), fresh = note !== last || t < then; last = note; then = t; keys.move(f?.keys, f ? t : 1, fresh); strip.rotation.z = f ? .012 * Math.sin(t * 50) - .006 : 0;
    },
    wave(note) { const { partial } = press(note), end = firstOpen(HOLES, press(note))?.u ?? 1e4; return pieces.filter(([, a]) => Array.isArray(a) ? true : a < end).filter(([on]) => on !== 'Bell' || end > END).map(([on, a, b]) => ({ on, kind: 'closed', k: (partial + 1) / 2, pts: Array.isArray(a) ? (on === 'Bell' && end < 1e4 ? [world(END), world(end)] : a) : [world(a), world(Math.min(b, end))], dir: [.7071, 0, -.7071], size: .036 })); },
    say(note) {
      const { keys, partial } = press(note), hole = firstOpen(HOLES, press(note));
      if (partial === 1) return !hole ? 'All pads are closed. The air swings along the whole tube, from the reed to the bell.' : keys.has('reg') ? 'The A key and the upper register vent are open. The small vent works as a tone hole here.' : `The first open pad lies about ${Math.round((TOPS + mm(hole.u) * S) * 100)} cm from the tip of the reed. With the air just outside it, that makes a quarter of the wave of ${Math.round(waveOf(hz(note)) * 100)} cm.`;
      return partial === 3 ? `The ${LOWVENT(keys) ? 'lower' : 'upper'} register vent is open. The tube of ${pretty(note - 19)} sounds its 3rd partial, a twelfth higher.` : `The register vent and the small hole in the first plate are open. The tube of ${pretty(note - 28)} sounds its 5th partial.`;
    },
  };
  play.act(null, 0);
  return Object.assign(k.assembly({ id: 'bass-clarinet', name: meta.name, parts, dims: [mm(313), mm(1027), mm(115)].map(v => v * S) }), { play });
};
