// Diatonic harmonica with ten holes in C, in the classic form with a wooden comb and nails. Millimeters. Length 102.5 and height 17 to 19: measures of
// the old model that Pat Missin gives. The rest is read from photos of makers with this length as the ruler, the reeds from photos of the plates.
// It lies on its back: the draw reeds sit on the bottom of a harmonica, and the blow reeds hang inside. This way all of them can be seen.
import * as T from 'three';
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty } from '../core/music.js';
import { faces } from './build/free-reeds.js';
import { skin, smooth } from './build/shapes.js';
export const meta = {
  id: 'harmonica', name: 'Harmonica',
  caption: 'A blues harp in C. It lies on its back so that the reeds show, with hole 1 on the right.',
  view: {},
};
const mm = v => v / 1000, W = 102.5, DEEP = 26.5, COMB = 6.3, PLATE = .95, PITCH = 7.65, MID = 9.7, HOLES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
// x of a hole, and z from the distance to the front, where the mouth is.
const xOf = i => 4.5 * PITCH - i * PITCH, zOf = s => DEEP / 2 - s;
const BLOW = ['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].map(midi), DRAW = ['D4', 'G4', 'B4', 'D5', 'F5', 'A5', 'B5', 'D6', 'F6', 'A6'].map(midi);
// Each reed from its rivet to its tip, as distances from the front. Blow reeds are fixed near the mouth, draw reeds at the back.
const REED = { blow: i => ({ rivet: 2.9, tip: 19.8 - .98 * i }), draw: i => ({ rivet: 20.4 - .95 * i, tip: 3.1 }) }, PAD = 1.65;
/** The section of a cover from the lips to the back: [distance from the front, height over the plate]. */
const SECTION = smooth([[1.5, 0], [2.3, 1.7], [3.4, 3.15], [5, 4.15], [8, 4.7], [11.5, 4.68], [16, 4.3], [20.5, 4.08], [23.2, 4.3], [24.8, 5], [25.9, 5.45], [26.6, 5.2]].map(([s, h]) => [s, h, 0]), 44).map(p => [p.x, p.y]);

/** Where a note is: { hole, way }, or nothing. Hole 3 blow and hole 2 draw are the same note. */
const find = note => { const b = BLOW.indexOf(note); if (b > -1) return { hole: b, way: 'blow' }; const d = DRAW.indexOf(note); return d > -1 ? { hole: d, way: 'draw' } : null; };

export default k => {
  const { group, extrude, mesh, revolve, weld, many, at } = k, chrome = shade(M.nickel, .03), hole = BLOW.map((_, i) => i);
  /** A flat piece from its outline in x and distance from the front, with its lower face at y. */
  const flat = (pts, thick, y, hint, holes = []) => { const map = ([x, s]) => [mm(x), mm(zOf(s))], g = extrude(pts.map(map), mm(thick), hint, holes.map(h => h.map(map))); g.geometry.rotateX(Math.PI / 2).translate(0, mm(y + thick / 2), 0); return g; };
  const rect = (x0, x1, s0, s1, r) => [[x1 - r, s0 + r, -90], [x1 - r, s1 - r, 0], [x0 + r, s1 - r, 90], [x0 + r, s0 + r, 180]].flatMap(([x, s, a]) => [0, 30, 60, 90].map(b => { const q = (a + b) * Math.PI / 180; return [x + r * Math.cos(q), s + r * Math.sin(q)]; }));

  // Covers: a bent sheet with round shoulders, an end wall with a window, and a foot for the nails.
  const normal = SECTION.map((_, i) => { const a = SECTION[Math.max(0, i - 1)], b = SECTION[Math.min(SECTION.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const off = by => SECTION.map(([s, h], i) => [s + normal[i][0] * by, Math.max(0, h + normal[i][1] * by)]), P = (x, [s, h]) => [mm(x), mm(h), mm(zOf(s))];
  const ends = [[-42.2, -1.5], [-42.1, -1], [-41.8, -.5], [-41.3, -.14], [-40.6, 0]], rows = [...ends, ...ends.map(([x, i]) => [-x, i]).reverse()];
  function cover() {
    const sheet = (by, flip) => skin(rows.map(([x, i]) => off(i + by).map(p => P(x, p))), {}, { flip }), rim = i => { const a = rows.map(([x, q]) => P(x, off(q)[i])), b = rows.map(([x, q]) => P(x, off(q - .35)[i])); return faces(a.slice(1).map((_, j) => (i ? [a[j], a[j + 1], b[j + 1], b[j]] : [b[j], b[j + 1], a[j + 1], a[j]])), {}); };
    const roof = off(-1.4).filter(([s, h]) => s > 3.2 && s < 25.6 && h > .4), basis = s => new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0)).setPosition(mm(s * 42), 0, mm(DEEP / 2)), wall = s => { const g = extrude([[roof[0][0], .1], ...roof, [roof.at(-1)[0], .1]].reverse().map(p => p.map(mm)), mm(.35), {}, [[[8.2, .5], [16.6, .5], [16.4, 2.1], [15.6, 2.5], [9.2, 2.9], [8.3, 2.5]].map(p => p.map(mm))]); g.geometry.applyMatrix4(basis(s)); return g; };
    const foot = s => flat(rect(s > 0 ? 41.9 : -49, s > 0 ? 49 : -41.9, 3, 23.2, 1.4), .4, .05, {});
    return weld(group(sheet(0), sheet(-.35, true), rim(0), rim(SECTION.length - 1), [1, -1].flatMap(s => [wall(s), foot(s)])), chrome);
  }
  const over = (node, y) => at(node, 0, mm(MID + y), 0), under = (node, y) => at(k.turn(node, 0, 0, Math.PI), 0, mm(MID - y), 0), top = COMB / 2 + PLATE;

  // Plates with one slot for each reed. A slot is a hair wider than its tongue.
  const slot = (x, { rivet, tip }) => { const d = Math.sign(tip - rivet), a = rivet + d * (PAD - .2), b = tip + d * .2; return rect(x - 1.25, x + 1.25, Math.min(a, b), Math.max(a, b), .1); };
  const corner = [1, -1].flatMap(s => [[s * 45.2, 7], [s * 45.2, 19.4]]), line = [[39, 4.4], [-39, 4.4], [2 * PITCH, 5.4], [-2 * PITCH, 5.4], [39, 23.6], [0, 23.6], [-39, 23.6]];
  const bores = [...corner.map(p => [p, .55]), ...line.map(p => [p, .45])].map(([[x, s], r]) => Array.from({ length: 10 }, (_, i) => [x + r * Math.cos(i * Math.PI / 5), s + r * Math.sin(i * Math.PI / 5)]));
  const brass = way => { const y = way === 'draw' ? COMB / 2 : -top; return group(flat(rect(-51, 51, .2, 25.6, 1.6), PLATE, MID + y, M.brass, [...hole.map(i => slot(xOf(i), REED[way](i))), ...bores]), flat([[-50.4, .85], [50.4, .85], [50.4, 1.3], [-50.4, 1.3]].reverse(), .16, MID + (way === 'draw' ? top - .04 : -top - .12), shade(M.brass, -.3))); };
  /** Ten reeds on the upper face of a plate at height y. Each tongue turns around the edge of its pad. */
  function reeds(way, y) {
    const metal = shade(M.brass, .2), tongues = hole.map(i => { const { rivet, tip } = REED[way](i), d = Math.sign(tip - rivet), l = Math.abs(tip - rivet) - PAD, g = mesh(new T.BoxGeometry(mm(2.2), mm(.24), mm(l)).translate(0, mm(.16), -d * mm(l / 2)), metal); g.userData.d = d; g.userData.l = l; return at(g, mm(xOf(i)), mm(y + .1), mm(zOf(rivet + d * PAD))); });
    const pads = many(new T.BoxGeometry(mm(3.3), mm(.5), mm(PAD * 2)), hole.map(i => [mm(xOf(i)), mm(y + .25), mm(zOf(REED[way](i).rivet))]), metal), rivets = many(revolve([[0, 0], [mm(.85), 0], [mm(.8), mm(.3)], [mm(.5), mm(.55)], [0, mm(.62)]], {}, {}, 14), hole.map(i => [mm(xOf(i)), mm(y + .5), mm(zOf(REED[way](i).rivet))]), shade(M.brass, -.12));
    return { tongues, node: group(tongues, pads, rivets) };
  }
  const draw = reeds('draw', MID + top), blow = reeds('blow', MID - COMB / 2);

  // The comb: ten rooms, open to the lips.
  const teeth = hole.slice().reverse().flatMap(i => { const x = xOf(i), w = 2.15, e = 21; return [[x - w, 0], [x - w, e - .6], [x - w + .6, e], [x + w - .6, e], [x + w, e - .6], [x + w, 0]]; });
  const comb = flat([[-W / 2 + .4, 0], ...teeth, [W / 2 - .4, 0], [W / 2, .4], [W / 2, DEEP - .4], [W / 2 - .4, DEEP], [.4 - W / 2, DEEP], [-W / 2, DEEP - .4], [-W / 2, .4]].reverse(), COMB, MID - COMB / 2, M.pear, bores);

  const pin = (head, r, long) => revolve([[0, -mm(long)], [mm(r), mm(.4 - long)], [mm(r), 0], [mm(head), 0], [mm(head * .9), mm(.3)], [mm(head * .5), mm(.55)], [0, mm(.6)]], {}, {}, 14), nails = (g, spots, y, up) => { const m = many(g, spots.map(([x, s]) => [mm(x), 0, mm(zOf(s))]), shade(M.brass, -.05)); return up ? over(m, y) : under(m, y); };
  const part = (name, note, node, y, more) => ({ name, note, node, explode: [0, mm(y), 0], ...more });
  const parts = [
    part('Cover nails', 'They hold the covers. Newer models have screws.', nails(pin(1.05, .5, 4.5), corner, top + .45, true), 80),
    part('Draw cover', 'Covers the draw reeds. When you play, it is at the bottom.', over(cover(), top), 63),
    part('Draw reeds', 'Ten tongues on the outside of the plate. They sing when you breathe in.', draw.node, 37),
    part('Draw plate', 'A brass plate with one slot for each reed.', brass('draw'), 21),
    part('Plate nails', 'Seven thin nails press each plate on the wood.', nails(pin(.8, .4, 3.2), line, top, true), 51),
    part('Comb', 'Ten small rooms that open to the lips.', comb, 0),
    part('Blow reeds', 'Ten tongues inside the rooms. They sing when you breathe out.', blow.node, -17),
    part('Blow plate', 'The other plate. Its reeds look into the comb.', brass('blow'), -33),
    part('Blow cover', 'The upper cover. It sends the sound to the back.', under(cover(), top), -60),
    part('Plate nails below', '', nails(pin(.8, .4, 3.2), line, top, false), -46, { n: 5, call: false }),
    part('Cover nails below', '', nails(pin(1.05, .5, 4.5), corner, top + .45, false), -75, { n: 1, call: false }),
  ];

  let was = null; const swing = (q, a) => { const g = (q.way === 'blow' ? blow : draw).tongues[q.hole]; g.rotation.x = a * g.userData.d; };
  // An overblow or an overdraw sounds the silent reed of a hole, about a semitone above its own note.
  const beyond = note => { const i = hole.find(i => (i < 6 ? DRAW : BLOW)[i] + 1 === note), [word, reed, way] = i < 6 ? ['overblow', 'draw', 'out'] : ['overdraw', 'blow', 'in']; return `It takes an ${word} in hole ${i + 1}: the ${reed} reed sounds while you breathe ${way}.`; };
  const other = q => (q.way === 'blow' ? DRAW : BLOW)[q.hole], WORD = { blow: 'Breathe out', draw: 'Breathe in' };
  const play = {
    low: BLOW[0], high: BLOW[9], middle: midi('C5'),
    act(note, t = 0) { if (was) swing(was, 0); was = note == null ? null : find(note); if (was) swing(was, .11 * Math.min(1, t / .1) * Math.cos(t * 1.6 * 2 * Math.PI)); },
    wave(note) { const q = find(note); if (!q) return []; const { rivet, tip } = REED[q.way](q.hole), a = rivet + Math.sign(tip - rivet) * PAD, y = mm(MID + (q.way === 'draw' ? top : -COMB / 2) + .26), x = mm(xOf(q.hole)); return [{ on: q.way === 'draw' ? 'Draw reeds' : 'Blow reeds', one: true, kind: 'closed', k: 1, pts: [[x, y, mm(zOf(a))], [x, y, mm(zOf(tip))]], dir: [0, 1, 0], size: mm(3) }]; },
    say(note) {
      const q = find(note);
      if (!q) { const i = BLOW.findIndex((b, j) => note > Math.min(b, DRAW[j]) && note < Math.max(b, DRAW[j])); return `This harmonica does not have this note without a bend. ${i < 0 ? beyond(note) : `A player can bend the ${DRAW[i] > BLOW[i] ? 'draw' : 'blow'} note of hole ${i + 1} down to it.`}`; }
      return `${WORD[q.way]} through hole ${q.hole + 1}: the ${q.way} reed swings ${Math.round(hz(note))} times in a second. ${note === DRAW[1] ? 'Hole 2 has the same note when you breathe in.' : `Breathe the other way, and this hole gives ${pretty(other(q))}.`}`;
    },
  };
  return Object.assign(k.assembly({ id: 'harmonica', name: meta.name, parts, dims: [mm(W), mm(19.3), mm(DEEP + .3)] }), { play });
};
