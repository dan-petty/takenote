// Treble cornett (Zink) for a right-handed player. Measures in millimeters, after an instrument of about 1600 in the Bate Collection, Oxford (x500): 582 mm over all, 588 mm along the bore, bore of 25 mm at the wide end, cup of 15.2 mm, throat of 4.25 mm.
// The bend, the outer width, the finger holes, the diamonds and the upper ferrule are read off the photo in the list of that collection. The lower ferrule is from a cornett in Edinburgh (3189): the one in Oxford has none.
// It lies on a table on its back, with the finger holes up. x: from the lips to the open end. The place of the thumb hole, the size of the holes and the taper of the bore are estimates.
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { skin, smooth } from './build/shapes.js';
import { ease, line, onTube, patch, through, turned } from './build/bent-tubes.js';

export const meta = {
  id: 'cornett', name: 'Cornett',
  caption: 'A curved wooden pipe with finger holes and a tiny cup for the lips. Press a key or a letter: the fingers close their holes.',
  view: { az: .95 },
};

// Which holes are closed for each note from A3 to C6: t is the thumb, 1 to 3 the upper hand, 4 to 6 the lower one. Two old charts agree: Speer 1697 and Majer 1732. Only Majer has B flat 3.
// After it: the partial, and the place where the air column ends: a hole, or 7 for the open end.
const LOW = midi('A3'), CHART = 't123456/1/7,123456/1/7,t12345/1/6,t1234/1/5,t1235/1/4,t123/1/4,t124/1/3,t12/1/3,t13/1/2,t1/1/2,t2/1/1,t/1/1,/1/t,123456/2/7,t12345/2/6,t1234/2/5,t1235/2/4,t123/2/4,t124/2/3,t12/2/3,t13/2/2,t1/2/2,t2/2/1,t235/3/4,t23/3/4,23/3/4,t12345/4/6,t12/3/3'.split(',').map(t => { const [closed, k, end] = t.split('/'); return { closed, k: +k, end }; });
const mm = v => v / 1000, P = (...v) => v.map(mm), DEG = Math.PI / 180;
const HOLES = { t: 247, 1: 266, 2: 305, 3: 342, 4: 405, 5: 448, 6: 484.5, 7: 588 }, FROM = 20, END = 588;

export default k => {
  const { group, at, turn } = k, TURN = .5, c = Math.cos(TURN), s_ = Math.sin(TURN), way = (x, y, z) => P(c * x + s_ * z, y, c * z - s_ * x), place = o => turn(o, 0, TURN, 0), spot = ([x, y, z]) => [c * x + s_ * z, y, c * z - s_ * x];
  // Half the width over the flat sides, and the radius of the bore, along the middle line.
  const flat = through([[0, 8.6], [20, 8.6], [90, 8.9], [161, 9.6], [250, 11.1], [357, 13.1], [427, 14.4], [498, 15.8], [588, 17.4]]), bore = through([[20, 4.8], [32.5, 4.7], [34, 4], [150, 5.8], [350, 8.7], [588, 12.5]]);
  const bend = through([[0, 0], [.124, .32], [.244, .62], [.365, .85], [.486, .985], [.546, 1], [.606, .984], [.727, .82], [.848, .514], [.938, .208], [1, 0]]), l = line(smooth(Array.from({ length: 25 }, (_, i) => { const u = i / 24; return P(-291 + 582 * u, flat(u * 588) + 1.8, 21 - bend(u) * 42); }), 120));
  const on = v => v / END * l.length, F = (r, more = 0) => s => mm(r(s * END / l.length) + more);

  // Eight flat sides. In the upper third the edges run in zigzag and cut the sides into diamonds.
  const PITCH = 25, D0 = 54, D1 = D0 + 5.5 * PITCH, carved = v => (v <= D0 || v >= D1 ? 0 : Math.min(1, (v - D0) / PITCH * 2, (D1 - v) / PITCH * 2)), zig = v => 20.5 * carved(v) * (1 - Math.abs(((v - D0) / PITCH % 1) * 4 - 2)), edgeAt = (j, v) => 22.5 + 45 * j + (j & 1 ? -1 : 1) * zig(v);
  const PLACES = [...new Set([FROM, 32.5, 34, 44, ...Array.from({ length: 45 }, (_, i) => D0 + (D1 - D0) * i / 44), ...Array.from({ length: 27 }, (_, i) => D1 + (END - D1) * i / 26)])];
  /** The distance of the outside from the middle at an angle in degrees, 0 is up. A diamond bulges a little instead of being flat. */
  const wall = (v, a, more) => {
    let j = Math.floor((a - 22.5) / 45) - 1; while (edgeAt(j + 1, v) < a - 1e-9) j++; const p = edgeAt(j, v), q = edgeAt(j + 1, v), w = (q - p) / 2, x = (a - (p + q) / 2) / (w || 1), h = flat(v) + more, plain = h / Math.cos(22.5 * DEG) * Math.cos(w * DEG) / Math.cos(x * w * DEG), mid = h * (1.05 - .075 * w / 43);
    return plain + (mid + (h * 1.05 - mid) * x * x - plain) * carved(v);
  };
  const dot = (v, a, r) => onTube(l, on(v), a * DEG, mm(r));
  /** The flat sides from one angle to another. */
  const faces = (places, a0, a1, more, hint, flip = true) => {
    const strips = []; for (let j = Math.floor((a0 - 22.5) / 45); 22.5 + 45 * j < a1 - 1; j++) strips.push(skin(places.map(v => { const p = Math.max(a0, edgeAt(j, v)), q = Math.min(a1, edgeAt(j + 1, v)); return [0, .25, .5, .75, 1].map(x => p + (q - p) * x).map(a => dot(v, a, wall(v, a, more))); }), hint, { flip }));
    return strips;
  };
  const rim = (v, a0, a1, r, more, hint, flip) => skin([0, 1].map(o => Array.from({ length: 33 }, (_, i) => { const a = a0 + (a1 - a0) * i / 32; return dot(v, a, o ? wall(v, a, more) : r(v)); })), hint, { flip });
  const half = (a0, a1) => group(faces(PLACES, a0, a1, -.8, M.pear), skin(PLACES.map(v => Array.from({ length: 13 }, (_, i) => dot(v, a0 + (a1 - a0) * i / 12, bore(v)))), shade(M.pear, .1)), [a0, a1].map((a, i) => skin(PLACES.map(v => [dot(v, a, bore(v)), dot(v, a, wall(v, a, -.8))]), shade(M.pear, .16), { flip: !!i })), rim(FROM, a0, a1, bore, -.8, M.pear, false), rim(END, a0, a1, bore, -.8, M.pear, true));
  /** An eight-sided sleeve on the pipe. */
  const sleeve = (v0, v1, more, thick, hint) => { const places = [v0, ...PLACES.filter(v => v > v0 + .5 && v < v1 - .5), v1], inner = v => flat(v) + more - thick; return group(faces(places, -180, 180, more, hint), faces(places, -180, 180, more - thick, hint, false), ...[[v0, false], [v1, true]].map(([v, f]) => skin([0, 1].map(o => Array.from({ length: 65 }, (_, i) => { const a = -180 + 360 * i / 64; return dot(v, a, wall(v, a, more) - (o ? 0 : thick)); })), hint, { flip: f }))); };

  const dark = shade(M.black, .09), cover = sleeve(FROM, END, 0, .8, dark);
  const flatOn = s => mm(flat(s * END / l.length)), hole = (v, a, r, more = 0) => { const f = l.at(on(v)), up = [0, 1, 2].map(i => f.n.getComponent(i) * Math.cos(a) + f.b.getComponent(i) * Math.sin(a)), foot = up.map((u, i) => f.p.getComponent(i) + u * (flatOn(on(v)) + mm(more))); return group(turned(k, [[0, 0], [mm(r), 0], [mm(r), mm(.25)], [0, mm(.25)]], foot, up, M.hollow, 28), turned(k, [[mm(r), 0], [mm(r + .9), 0], [mm(r), mm(.35)]], foot, up, M.pear, 28)); };
  const tips = Object.fromEntries('t123456'.split('').map(n => { const tip = k.ball(mm(7.4), M.sound, 20); tip.geometry.scale(1.15, .5, 1); const a = n === 't' ? Math.PI : 0, p = onTube(l, on(HOLES[n]), a, flatOn(on(HOLES[n]))), g = at(group(tip), ...p); g.visible = false; g.userData.rest = p; return [n, g]; }));
  const holes = group([1, 2, 3, 4, 5, 6].map(n => hole(HOLES[n], 0, 3.7)), Object.values(tips)), under = hole(HOLES.t, Math.PI, 3.5);
  const thumb = patch(l, on(HOLES.t), Math.PI, mm(3.4), F(bore, -.5), M.hollow, { lift: 0 });

  // The mouthpiece: an acorn of ivory with a rim of 1.2 mm. Its shank has a winding of waxed thread and sits in the socket.
  const start = l.at(0), along = start.t.toArray(), from = start.p.toArray(), lathe = (outline, hint, seg = 40) => turned(k, outline.map(([r, y]) => [mm(r), mm(y)]), from, along, hint, seg);
  const mouthpiece = lathe([[7.6, .6], [8.2, 0], [8.8, .6], [8.9, 2.4], [8.6, 5], [7.6, 9], [5.9, 12.6], [4.3, 14.6], [3.9, 16], [3.6, 32], [3, 32], [2.13, 15], [2.2, 12.4], [4.4, 9.4], [6.6, 5], [7.5, 2]], M.ivory, 48);
  const turnsOf = Array.from({ length: 13 }, (_, i) => 16.4 + i * 1.05), thread = lathe([...turnsOf.flatMap(y => [[4.05, y], [4.55, y + .35], [4.55, y + .7]]), [4.05, 30.2], [3.8, 30.2], [3.8, 16.4]], shade(M.felt, .1), 28);
  const ferrule = group(sleeve(FROM - .3, 44, 1.1, 1.1, M.silver), sleeve(FROM - .3, 23, 1.7, .6, M.silver), sleeve(41, 44, 1.7, .6, M.silver)), tail = group(sleeve(562, END + .3, 1.1, 1.1, M.silver), sleeve(584, END + .3, 1.7, .6, M.silver));
  const breath = through([[2, 7], [5, 6.2], [9.4, 4.2], [12.4, 2.1], [15, 2], [32, 3], [34, bore(34) - .4], [150, 5.4], [350, 8.3], [588, 12.1]]), airPlaces = [2, 4, 6, 9, 12, 15, 24, 31, 34, ...Array.from({ length: 38 }, (_, i) => 48 + 537 * i / 37)], loops = airPlaces.map(v => Array.from({ length: 20 }, (_, i) => dot(v, i * 18, breath(v)))), lid = (v, back) => turned(k, [[0, 0], [mm(breath(v)), 0], [mm(breath(v)), mm(.4)], [0, mm(.4)]], l.at(on(v)).p.toArray(), l.at(on(v)).t.multiplyScalar(back ? -1 : 1).toArray(), M.hollow, 24), air = group(skin(loops, M.white /* like a cast: the color of sound comes with a note */, { around: true, flip: true }), lid(airPlaces[0], true), lid(airPlaces.at(-1)));

  const part = (name, note, node, explode, more) => ({ name, note, node: place(node), ...(explode ? { explode: way(...explode) } : {}), ...more });
  const parts = [
    part('Mouthpiece', 'A cup of ivory, no bigger than an acorn. The lips swing in it.', mouthpiece, [-105, 85, 0]),
    part('Thread', 'Makes the mouthpiece tight. More or fewer turns tune the cornett.', thread, [-58, 85, 0]),
    part('Upper ferrule', 'A silver ring. It keeps the thin socket from splitting.', ferrule, [-42, 250, 0]),
    part('Leather cover', 'Thin black leather, glued around the wood. It keeps the seams tight.', group(cover, under), [0, 250, 0]),
    part('Finger holes', 'Six on the front, three for each hand, and one for the thumb on the back. An open hole makes the air column shorter.', holes, null, { on: 'Leather cover' }),
    part('Front half', 'The wood with the finger holes. Half of the bore is carved into it.', half(-90, 90), [0, 165, 0]),
    part('Air column', 'What really sounds. The wood only gives the air its shape, a long narrow cone.', air, [0, 85, 0]),
    part('Back half', 'The other half of the bore, with the thumb hole. Glue joins both halves.', group(half(90, 270), thumb), [0, 0, 0]),
    part('Lower ferrule', 'Protects the open end.', tail, [48, 250, 0]),
  ];

  const nameOf = closed => { const f = [...closed.replace('t', '')], few = `${f.length > 1 ? `fingers ${f.slice(0, -1).join(', ')} and` : 'finger'} ${f.at(-1)}`; return !closed ? 'All holes are open' : closed === 't123456' ? 'All seven holes are closed' : f.length === 6 ? 'All finger holes are closed and the thumb hole is open' : !f.length ? 'Only the thumb hole is closed' : closed[0] === 't' ? `The thumb and ${few} close their holes` : `${few[0].toUpperCase()}${few.slice(1)} close their holes`; };
  const play = {
    low: LOW, high: LOW + CHART.length - 1, middle: midi('A4'),
    act(note, t = 0) { const closed = note == null ? '' : CHART[note - LOW].closed; for (const n in tips) { const g = tips[n], far = (1 - ease(t, .09)) * mm(n === 't' ? -13 : 13), p = g.userData.rest; g.visible = closed.includes(n); g.position.set(p[0], p[1] + far, p[2]); } },
    wave(note) { const { k: partial, end } = CHART[note - LOW]; return [{ on: 'Air column', kind: 'closed', k: partial, size: mm(17), pts: l.cut(on(3), on(HOLES[end]), 60).map(spot) }]; },
    say(note) { const { closed, k: partial, end } = CHART[note - LOW], cm = Math.round(HOLES[end] / 10), vent = partial > 1 && end !== 't' && (closed[0] !== 't' ? 't' : closed[1] !== '1' && end > 1 ? '1' : ''); return `${nameOf(closed)}. The air column runs ${end === '7' ? `through the whole bore, ${cm} cm` : `${cm} cm, to ${end === 't' ? 'the thumb hole' : `hole ${end}`}`}. The lips swing ${Math.round(hz(note))} times in a second${partial > 1 ? ` and pick partial ${partial}` : ''}.${vent ? ` The open ${vent === 't' ? 'thumb hole' : 'hole 1'} helps them to get up there.` : ''}`; },
  };
  return Object.assign(k.assembly({ id: 'cornett', name: meta.name, parts, dims: [.56, .045, .33] }), { play });
};
