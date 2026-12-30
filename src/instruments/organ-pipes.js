// Two pipes of one key on a piece of windchest, cut open along the middle: a wide flute pipe and a trumpet pipe. Measures in millimeters.
// Flue pipe: build/organs.js names the sources of its scale. Chest, pallet, spring and sliders follow the section in C. E. Pykett, How the Flue Pipe Speaks (a slider chest),
// the reed parts the figure "The reed assembly" in his How the Reed Pipe Speaks. The pallet falls 6 of at most 9 mm, a tracker is 10 x 3 mm (Pykett, Touch Relief in Mechanical Actions).
// The cone of a trumpet pipe is between four fifths and seven eighths as long as a flue pipe of its note (de.wikipedia.org, Orgelpfeife). Estimated: heights of the chest, widths of the reed parts. The wall of the pipes and the windway are drawn wider than they are, so that one can see them.
import { C_AIR, hz, isBlack, midi } from '../core/music.js';
import { M, shade, sounding } from '../core/materials.js';
import { LEAF, UNDER, board, body, cutFace, foot, tall, wide as usual } from './build/organs.js';
import { arc, pipe, skin } from './build/shapes.js';
const { PI, cos, min, sin, sqrt } = Math, mm = v => v / 1000, at3 = (...p) => p.map(mm);
export const meta = {
  id: 'organ-pipes', name: 'Two organ pipes',
  caption: 'A flue pipe and a reed pipe of the same key, cut open. Each note shows the pipe of that note in its true length.',
  view: { az: .5, pol: 1.17 },
};

const LOW = midi('C4'), HIGH = midi('C7'), FLUE = 78, REED = -84, DEEP = 46;
// Heights from the floor up: lower side and upper side of each layer.
const KEY = 44, FLOOR = [164, 174], SEAT = 226, CHANNEL = [232, 270], TABLE = [270, 278], SLIDE = [278.3, 285.7], TOE = [286, 310], TIP = 304, FOOT = 172, LANGUID = TIP + FOOT, RIM = 466;
const HINGE = -92, PULL = 84, TAIL = -186, DIP = 10, FRONT = 262;
// An open flute: 6 keys wider than the usual scale, and its mouth is a third as high as it is wide.
const wide = note => usual(note, -6), MOUTH = PI / 12;
const metal = M.silver, lead = shade(M.silver, -.22), oak = M.spruce, wall = .002, D0 = wide(LOW) + 2 * wall, L0 = tall(LOW, wide(LOW)), CREST = MOUTH * D0 + LEAF * D0;

export default k => {
  const { group, at, box, cyl, bar, tube, extrude, many, turn, revolve, KIND } = k;
  const slot = (x, y, z, w, h, d, hint) => at(box(mm(w), mm(h), mm(d), hint), mm(x), mm(y), mm(z));

  // The flue pipe. Its parts keep their first shape, and each note gives them the size of its own pipe.
  const flueBody = group(body(D0, L0, metal, { half: true, t: wall, cut: MOUTH })), ear = slot(0, 0, 0, 13, 46, 1.4, metal); at(ear, D0 / 2 * .707 + mm(5), -mm(13), -D0 / 2 * .707 - mm(1)); flueBody.add(ear);
  const flueFoot = group(foot(D0, mm(FOOT), mm(13), lead, { half: true, t: wall }));
  const front = D0 / 2 * .707 - wall, gap = mm(2.2), sill = (x, y, r) => [...arc([0, y, 0], r, 0, PI, 26, [1, 0, 0], [0, 0, -1]).filter(p => p[0] < x), [x, y, 0], [x, y, -sqrt(r * r - x * x)]];
  const languid = (() => { const r = D0 / 2 - wall, plan = x => { const a = Math.acos(x / r); return [[x, 0], ...Array.from({ length: 24 }, (_, i) => { const t = a + (PI - a) * i / 23; return [r * cos(t), -r * sin(t)]; })]; }, low = plan(front - gap), top = plan(front - gap - mm(3)), y0 = -mm(3.4); return group(skin([low.map(([x, z]) => [x, y0, z]), top.map(([x, z]) => [x, 0, z])], lead, { around: true, ends: true }), skin([[[-r, y0, .0004], [-r, 0, .0004]], [[front - gap, y0, .0004], [front - gap - mm(3), 0, .0004]]], { ...lead, kind: KIND.cut, tone: 0 }, { flip: true })); })();
  const ROWS = 15, REACH = 2.5 * MOUTH * D0, sheet = skin(Array.from({ length: ROWS }, () => Array.from({ length: 4 }, () => [0, 0, 0])), M.sound, { around: true, ends: false }), air = group(sheet);
  /** The points of all faces of a group and a copy of their first places, for a part that changes its form with the note. */
  const points = g => { const all = []; g.traverse(m => { if (m.isMesh) { m.updateMatrix(); m.geometry.applyMatrix4(m.matrix); m.position.set(0, 0, 0); m.updateMatrix(); m.frustumCulled = false; all.push({ p: m.geometry.attributes.position, base: m.geometry.attributes.position.array.slice() }); } }); return all; };
  const flue = [flueBody, flueFoot, languid].flatMap(points);
  const LIPS = UNDER * D0, cone = (y, d) => mm(6.5) + (d / 2 - mm(6.5)) * (1 + y / mm(FOOT));
  let size = 0, length = 0;
  /** Gives the flue pipe the width and the length of a note. The foot keeps its height, so that the mouths of a rank stand in one line. */
  function shape(note) {
    const d = wide(note) + 2 * wall, l = tall(note, wide(note)), s = d / D0; if (size === s) return; size = s; length = l;
    for (const { p, base } of flue) { const a = p.array; for (let i = 0; i < a.length; i += 3) { const y = base[i + 1], to = y < -LIPS ? -mm(FOOT) + (y + mm(FOOT)) * (mm(FOOT) - LIPS * s) / (mm(FOOT) - LIPS) : y < CREST ? y * s : CREST * s + (y - CREST) * (l - CREST * s) / (L0 - CREST), q = y < 0 ? cone(to, d) / cone(y, D0) : s; a[i] = base[i] * q; a[i + 1] = to; a[i + 2] = base[i + 2] * q; } p.needsUpdate = true; }
  }
  /** The sheet of wind that leaves the windway and swings about the upper lip. phase: in turns. */
  function blow(phase, much) {
    const a = sheet.geometry.attributes.position.array, x0 = (front - gap * .5) * size, z = -D0 / 2 * .69 * size; for (let i = 0; i < ROWS; i++) { const h = i / (ROWS - 1), x = x0 + much * MOUTH * D0 * size * .95 * h ** 1.4 * sin(2 * PI * (phase - h * .42)), w = mm(.45 + 1.1 * h) * size ** .5, y = REACH * size * h; [[x - w, .0008], [x + w, .0008], [x + w, z], [x - w, z]].forEach(([p, q], j) => { a.set([p, y, q], (i * 4 + j) * 3); }); }
    sheet.geometry.attributes.position.needsUpdate = true;
  }
  shape(LOW); blow(.1, .8); sheet.geometry.computeVertexNormals(); sheet.frustumCulled = false;

  // The reed pipe: boot, block, shallot, tongue, wire and resonator. The origin is the axis at the floor.
  const HALF = { open: PI, start: -PI / 2 }, around = (outline, hint) => revolve(outline.map(p => p.map(mm)), HALF, hint, 48);
  const boot = around([[4.5, TIP], [6.5, TIP], [23, TIP + 64], [23, RIM], [21, RIM], [21, TIP + 65]], lead);
  const TOP = RIM + 13, BORE = 5.5, TONGUE = 7.2, HANG = RIM - 80, FREE = 50;
  const block = group(around([[BORE, RIM - 20], [21, RIM - 20], [21, RIM], [27, RIM], [27, TOP], [BORE, TOP]], lead), slot(TONGUE + 4.4, RIM - 27, -3, 5, 14, 9, M.maple));
  const shallot = (() => { const r = 7, half = (q, a, b, flip) => skin([a, b].map(y => Array.from({ length: 15 }, (_, j) => { const t = PI * j / 14; return at3(q * cos(t), y, -q * sin(t)); })), M.brass, { flip }), end = y => skin([arc(at3(0, y, 0), mm(r), 0, PI, 14, [1, 0, 0], [0, 0, -1]), arc(at3(0, y, 0), mm(.2), 0, PI, 14, [1, 0, 0], [0, 0, -1])], M.brass, { flip: true }); return group(half(r, HANG, RIM - 8, true), half(r - 1.6, HANG + 2, RIM - 8, false), end(HANG + 2), end(HANG), cutFace([mm(-r), mm(1.6 - r)], [mm(HANG), mm(RIM - 8)], M.brass), cutFace([mm(r - 1.6), mm(r)], [mm(HANG + 44), mm(RIM - 8)], M.brass), cutFace([mm(1.6 - r), mm(r)], [mm(HANG), mm(HANG + 2)], M.brass)); })();
  // On a real pipe half the free length gives the octave (Pykett). Here it shrinks less, so that one can still see it three octaves up.
  const LONG = 22, tongueMesh = skin(Array.from({ length: LONG }, () => Array.from({ length: 4 }, () => [0, 0, 0])), shade(M.brass, .12), { around: true }), tongue = group(tongueMesh); tongueMesh.frustumCulled = false;
  const wireAt = note => HANG + FREE * sqrt(hz(LOW) / hz(note));
  /** The tongue lies on the shallot above the wire. Below it, it is free and curls away, and the wind shuts it again and again. */
  function beat(note, phase) { const a = tongueMesh.geometry.attributes.position.array, y0 = HANG - 1, y1 = RIM - 9, w = wireAt(note), open = .5 + .5 * cos(2 * PI * phase), far = 7 * ((w - y0) / FREE) ** 1.2; for (let i = 0; i < LONG; i++) { const y = y0 + (y1 - y0) * i / (LONG - 1), u = y < w ? (w - y) / (w - y0) : 0, x = TONGUE + far * open * u ** 1.8; [[x, 5], [x + 1.1, 5], [x + 1.1, -5], [x, -5]].forEach(([p, z], j) => { a.set([mm(p), mm(y), mm(z)], (i * 4 + j) * 3); }); } tongueMesh.geometry.attributes.position.needsUpdate = true; }
  beat(LOW, 0); tongueMesh.geometry.computeVertexNormals();
  const X = TONGUE + 1.1, wire = group(tube([at3(X + 9.5, TOP + 40, 14), at3(X + 9.5, TOP + 45, 6), at3(X + 9.5, TOP + 46, 1), at3(X + 9.5, TOP + 40, 0), at3(X + 9.5, HANG + FREE - 2, 0), at3(X + 8, HANG + FREE - 7, 0), at3(X + 4, HANG + FREE - 6, 0), at3(X + 1.4, HANG + FREE, 0)], mm(1.3), M.steel, 70, 8), bar(at3(X + 1.4, HANG + FREE, -7), at3(X + 1.4, HANG + FREE, 7), mm(1.4), M.steel, 10));
  // The cone keeps its lower width, which fits the hole in the block. Its length and its upper width follow the note.
  const horn = .85 * L0, bell = (y, by) => mm(6.6 + 27.4 * y / horn * by), cup = pipe([[0, 0, 0], [0, horn / 3, 0], [0, horn * 2 / 3, 0], [0, horn, 0]], t => bell(t * horn, 1), metal, { sides: 32, wall: mm(1.2) }), socket = pipe([[0, 0, 0], [0, mm(26), 0]], mm(9), lead, { sides: 24 }), resonator = group(cup, socket), cups = points(cup);
  function shorten(by) { const w = sqrt(by); socket.scale.y = w; for (const { p, base } of cups) { const a = p.array; for (let i = 0; i < a.length; i += 3) { const y = base[i + 1], q = bell(y, w) / bell(y, 1); a[i] = base[i] * q; a[i + 1] = y * by; a[i + 2] = base[i + 2] * q; } p.needsUpdate = true; } }

  // The chest.
  const inner = 172, outer = 190, holes = r => [[mm(REED), mm(r)], [mm(FLUE), mm(r)]], long = [mm(-outer), mm(outer)];
  const slab = (x, y, deep, hint = oak) => board(x.map(mm), y.map(mm), mm(deep), [], hint);
  const chest = group(slab([-outer, outer], FLOOR, DEEP), slab([-outer, -inner], [FLOOR[1], SEAT], DEEP), slab([inner, outer], [FLOOR[1], SEAT], DEEP), slot(0, FLOOR[1], -DEEP + 4, 2 * inner, SEAT - FLOOR[1], 8, oak), slot(-130, 180, -DEEP + 8.4, 58, 40, 1, shade(oak, -.2)), slot(-130, 184, -DEEP + 8.9, 50, 32, 1, M.hollow), slot(-130, 180, -DEEP - 13, 58, 40, 26, shade(oak, -.06)), slot(PULL, FLOOR[0] - 2, -7, 26, 2, 14, M.brass));
  const stand = group(slot(20, 0, -14, 470, 14, 100, shade(oak, -.2)), slot(0, 14, -DEEP + 4, 2 * outer, FLOOR[0] - 14, 8, shade(oak, -.12)));
  const channel = group(slab([-outer, HINGE + 8], [SEAT, CHANNEL[0]], DEEP), slab([PULL + 4, outer], [SEAT, CHANNEL[0]], DEEP), slab([-outer, -inner + 12], CHANNEL, DEEP), slab([inner - 12, outer], CHANNEL, DEEP), slot(0, CHANNEL[0], -DEEP / 2 - 4.5, 2 * inner - 24, CHANNEL[1] - CHANNEL[0], DEEP - 9, oak), slot((PULL + HINGE) / 2 + 6, SEAT, -DEEP / 2 - 5, PULL - HINGE - 4, 6, DEEP - 10, oak), board(long, TABLE.map(mm), mm(DEEP), holes(5), oak));
  const sliders = group([REED, FLUE].map(x => group(board([x - 30, x + 30].map(mm), SLIDE.map(mm), mm(DEEP + 34), [[mm(x), mm(5)]], shade(M.pear, .1)))));
  const toe = group(board(long, TOE.map(mm), mm(DEEP), holes(6.8), shade(oak, .06)), [[-outer, REED - 31], [REED + 31, FLUE - 31], [FLUE + 31, outer]].map(x => slab(x, [TABLE[1], TOE[0]], DEEP, shade(oak, -.15))));
  // The pallet turns about its left end, and the spring presses it up.
  const EYE = SEAT - 21.6, palletWood = extrude([[HINGE, SEAT - 18], [HINGE, SEAT - 2.6], [PULL + 10, SEAT - 2.6], [PULL + 4, SEAT - 18]].map(p => p.map(mm)), mm(15), M.pear), hide = extrude([[HINGE - 14, SEAT - 2.6], [HINGE - 14, SEAT], [PULL + 10, SEAT], [PULL + 10, SEAT - 2.6]].map(p => p.map(mm)), mm(15), M.felt), eye = turn(k.ring(mm(3.4), mm(.8), M.brass, 20), PI / 2); at(eye, mm(PULL), mm(EYE), 0);
  const lever = group(palletWood, hide, eye), hinge = [mm(HINGE), mm(SEAT - 1)], about = (g, [x, y], a) => { g.rotation.z = a; g.position.set(x - x * cos(a) + y * sin(a), y - x * sin(a) - y * cos(a), 0); };
  const COIL = at3(-34, SEAT - 32, 0), coil = arc(COIL, mm(9), PI * .5, PI * 4.5, 40).map(([x, y], i) => [x, y, mm(-2.4 + i * .12)]), arm = group(tube([[COIL[0], COIL[1] + mm(9), mm(2.4)], at3(0, SEAT - 24.6, 2.4), at3(34, SEAT - 19.4, 2.4), at3(40, SEAT - 18, 2.4)], mm(1), M.brass, 24, 8)), spring = group(tube(coil, mm(1), M.brass, 90, 8), tube([[COIL[0], COIL[1] + mm(9), mm(-2.4)], at3(-44, SEAT - 27, -2.4), at3(-42, SEAT - 41, -2.4), at3(-10, SEAT - 49, -2.4), at3(34, SEAT - 50.6, -2.4)], mm(1), M.brass, 30, 8), arm);
  const TIE = KEY + 26, pull = group(bar(at3(PULL, FLOOR[0] - 18, 0), at3(PULL, EYE, 0), mm(.9), M.brass, 8), slot(PULL, TIE + 6, 0, 10, FLOOR[0] - TIE - 20, 3, M.maple), bar(at3(PULL, KEY - 4, 0), at3(PULL, TIE + 12, 0), mm(1.1), M.brass, 8), at(cyl(mm(5), mm(5), mm(5), M.leather, 16), mm(PULL), mm(KEY - 5), 0));
  // The key hangs on the tracker. It turns about a pin at its far end.
  const lath = extrude([[TAIL - 12, KEY], [FRONT, KEY], [FRONT, KEY + 22], [TAIL - 12, KEY + 22]].map(p => p.map(mm)), mm(22), M.spruce), key = group(lath, slot(FRONT - 68, KEY + 22, 0, 138, 2.6, 23, M.ivory), slot(FRONT + 1.2, KEY - 1, 0, 2.4, 25, 23, M.ivory)), post = group(slot(TAIL, 14, 0, 26, KEY - 15, 30, shade(oak, -.1)), bar(at3(TAIL, KEY - 2, 0), at3(TAIL, KEY + 34, 0), mm(2), M.steel, 10)), pivot = at3(TAIL, KEY, 0);

  // The rule: a line for each key at the height of the top of its pipe. A copper pointer goes from the pipe to its line.
  const lineY = n => LANGUID + tall(n, wide(n)) * 1000, notes = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i), RULE = 150, high = lineY(LOW) + 14 - TOE[1];
  const rule = group(slot(RULE, TOE[1], -7, 44, high, 6, M.boxwood), many(new k.T.BoxGeometry(1, 1, 1), notes.map(n => { const w = n % 12 ? (isBlack(n) ? 13 : 24) : 40, h = n % 12 ? .9 : 2.2; return [mm(RULE - 21 + w / 2), mm(lineY(n)), mm(-3.8), 0, mm(w), mm(h), mm(.8)]; }), M.black));
  const pointer = group(at(box(1, mm(1.8), mm(2), M.copper), .5)); rule.add(pointer);

  const part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more }), F = [mm(FLUE), mm(LANGUID), 0], R = [mm(REED), 0, 0], up = (...p) => at3(...p);
  const parts = [
    part('Pipe body', 'The air in it swings between the mouth and the open top. Its length sets the note.', flueBody, up(70, 300, 0), { at: F }),
    part('Air sheet', 'A thin sheet of wind. It swings into the pipe and out of it, past the upper lip.', air, up(116, 262, 0), { at: F }),
    part('Languid', 'A flat plate that shuts the pipe below, all but a narrow slit at the front.', languid, up(70, 240, 0), { at: F }),
    part('Pipe foot', 'Leads the wind up to the slit. Its length does not change the note.', flueFoot, up(70, 190, 0), { at: F }),
    part('Resonator', 'Makes the buzz of the tongue louder and rounder.', resonator, up(-60, 362, 0), { at: at3(REED, TOP, 0) }),
    part('Block', 'A piece of lead that holds the shallot, the tongue and the wire.', block, up(-60, 322, 0), { at: R }),
    part('Shallot', 'A brass tube with one open side. The tongue shuts it and opens it.', shallot, up(-60, 290, 0), { at: R }),
    part('Tongue', 'A curved strip of brass. The wind beats it against the shallot.', tongue, up(-14, 290, 0), { at: R }),
    part('Tuning wire', 'Presses on the tongue. The part below it is free, and a short free end beats fast.', wire, up(26, 290, 0), { at: R }),
    part('Boot', 'Closes the reed in and leads the wind to it.', boot, up(-60, 190, 0), { at: R }),
    part('Length rule', 'One line for each key, at the height where its pipe ends.', rule, up(165, 125, 0)),
    part('Toe board', 'The feet of the pipes stand in its holes.', toe, up(0, 125, 0)),
    part('Sliders', 'A stop knob moves the slider. If its holes are not in line, the pipes of this stop stay silent.', sliders, up(0, 88, 60)),
    part('Key channel', 'All pipes of one key stand on one channel, one pipe for each stop.', channel, up(0, 48, 0)),
    part('Pallet', 'A long valve with soft leather. A spring holds it shut.', group(lever, spring), up(0, 0, 130)),
    part('Wind box', 'Always full of wind while the organ is on.', group(chest, stand), [0, 0, 0]),
    part('Tracker', 'A thin strip of wood. It pulls the pallet open.', pull, up(0, -18, 130)),
    part('Key', 'It hangs on the tracker, so the finger feels the pallet.', group(key, post), up(0, 0, 70)),
  ];

  const play = {
    low: LOW, high: HIGH, middle: midi('C5'),
    act(note, t = 0) {
      const n = note ?? LOW, on = note == null ? 0 : min(1, t / .09), turnKey = -on * mm(DIP) / mm(FRONT - TAIL), down = turnKey * mm(PULL - TAIL), blowing = note == null ? 0 : min(1, t / .25);
      sounding(sheet, note != null); shape(n); blow(note == null ? .1 : t / 1.2, note == null ? .8 : blowing); beat(n, note == null ? 0 : blowing * t / .9);
      wire.position.y = mm(wireAt(n) - wireAt(LOW)); shorten(length / L0); const edge = mm(FLUE) + D0 / 2 * size; pointer.position.set(edge, mm(LANGUID - 1) + length, mm(-2)); pointer.scale.x = mm(RULE - 17) - edge;
      about(key, pivot, turnKey); pull.position.y = down; for (const [g, p] of [[lever, hinge], [arm, COIL]]) about(g, p, down / mm(PULL - HINGE));
    },
    wave(note) { const d = wide(note), l = tall(note, d); return [{ on: 'Pipe body', kind: 'open', k: 1, pts: [[mm(FLUE), mm(LANGUID) + MOUTH * d / 2, 0], [mm(FLUE), mm(LANGUID) + l, 0]], dir: [1, 0, 0], size: d * .5 }]; },
    say(note) { const d = wide(note), l = tall(note, d), cm = v => (v * 100 >= 10 ? Math.round(v * 100) : (v * 100).toFixed(1)); return `The pipe is ${cm(l)} cm long and ${Math.round(d * 1000)} mm wide. Its air also swings a little past both ends, so it acts like ${cm(C_AIR / hz(note) / 2)} cm. That is half a wave.`; },
  };
  play.act(null);
  return Object.assign(k.assembly({ id: 'organ-pipes', name: meta.name, parts, dims: at3(2 * outer, lineY(LOW), 100) }), { play });
};
