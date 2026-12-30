// A tenor pan with 28 notes in the order of fourths and fifths, on a stand with wheels. Measures in millimeters.
// The pan, the notes, their places and the sticks follow the tables and drawings of U. Kronman, "Steel Pan Tuning" (Stockholm), appendix A and C. The stand is drawn after photos, and its sizes are estimates.
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty } from '../core/music.js';
import { pipe, smooth } from './build/shapes.js';
import { PI, mix, mm, soon, swing } from './build/skins.js';
export const meta = { id: 'steelpan', name: 'Steelpan', caption: 'The end of an oil drum, hammered to a bowl with 28 notes. It is one sheet of steel. The drawing takes it apart only to show what is where.', view: {} };

const R = mm(283.5), DEEP = mm(200), BALL = (R * R + DEEP * DEEP) / (2 * DEEP), EDGE = Math.asin(R / BALL), LONG = BALL * EDGE, SIDE = mm(140);
// Outer notes clockwise from the far side: how long along the rim, how far down from the rim, how wide in the middle. Then the note an octave higher that lies next to it: down the bowl, across.
const RIM = 1775, BASE = mm(104) /* where the straight grooves end. The handbook says 130, but on photos of finished pans the inner borders are rounder */, OUTER = [['F#4', 155, 142, 133, 86, 65], ['B4', 125, 140, 106, 65, 50], ['E4', 165, 145, 144, 91, 67], ['A4', 140, 140, 120, 77, 57], ['D4', 180, 150, 155, 100, 70], ['G4', 150, 143, 128, 82, 63], ['C5', 120, 135, 101, 60, 47], ['F4', 160, 145, 135, 85, 65], ['Bb4', 135, 138, 115, 69, 52], ['D#4', 175, 150, 153, 100, 70], ['G#4', 150, 138, 128, 76, 58], ['C#5', 120, 135, 98, 59, 48]];
// The four notes in the middle: down the bowl, across, and the place: the angle from the player to the right, the way from the center.
const INNER = [['D6', 60, 45, 1.3, 60], ['D#6', 58, 48, -2.17, 66], ['E6', 55, 41, 2.92, 60], ['F6', 55, 41, -.85, 54]];
// The pan hangs from two holes 22 mm behind its middle. Its weight lies about 75 mm below them, and this pulls the near side down.
const HOLE = [mm(289), -mm(16), -mm(22)], TILT = Math.atan2(22, 75), HIGH = mm(935), C = Math.cos(TILT), D = Math.sin(TILT);
const world = ([x, y, z]) => [x, HIGH + (y - HOLE[1]) * C - (z - HOLE[2]) * D, (y - HOLE[1]) * D + (z - HOLE[2]) * C], lean = ([x, y, z]) => [x, y * C - z * D, y * D + z * C];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, plus = (a, b, s = 1) => a.map((v, i) => v + b[i] * s);
/** The bowl is a part of a ball. A point on it: the way s from the center along the steel, the angle a, and how far it is lifted into the bowl. */
const ray = (s, a) => { const q = s / BALL; return [Math.sin(q) * Math.sin(a), -Math.cos(q), Math.sin(q) * Math.cos(a)]; }, spot = (dir, lift = 0) => [dir[0] * (BALL - lift), BALL - DEEP + dir[1] * (BALL - lift), dir[2] * (BALL - lift)];
/** A dent is flat along the note, as if a round rod were pressed into the ball from below, with a slight arch on top. q: 0 in the middle, 1 at the border. */
const dent = q => Math.max(0, 1 - q * q) ** 1.3;

const field = (text, ring, long, wide, s, a, more) => {
  const n = midi(text), q = s / BALL, A = mm(long) / 2, B = mm(wide) / 2, c = ray(s, a), u = [Math.cos(q) * Math.sin(a), Math.sin(q), Math.cos(q) * Math.cos(a)], v = [Math.cos(a), 0, -Math.sin(a)], high = Math.max(A, B) ** 2 / (2 * BALL) + .03 * Math.min(A, B);
  return { n, ring, a, s, A, B, c, u, v, high, at: (x, y) => unit(plus(plus(c.map(t => t * BALL), u, x), v, y)), of: d => { const w = BALL / dot(d, c); return [w * dot(d, u) / A, w * dot(d, v) / B]; }, ...more };
};
let sum = -OUTER[0][1] / 2;
const outer = OUTER.map(([text, along, down, wide]) => { const a = PI - (sum + along / 2) / RIM * 2 * PI, w = along / RIM * PI, s = LONG - mm(down) / 2; sum += along; return field(text, 0, down, wide, s, a, { w, down: mm(down), size: [down, wide] }); });
const middle = OUTER.map(([text, , down, , long, wide], i) => field(text, 1, long, wide, LONG - mm(down + 11 + long / 2), outer[i].a, { n: outer[i].n + 12, size: [long, wide] })), inner = INNER.map(([text, long, wide, a, s]) => field(text, 2, long, wide, mm(s), a, { size: [long, wide] })), notes = [...outer, ...middle, ...inner];
/** The round inner border of an outer note, as the way down from the rim. e: -1 to 1 from one side of the note to the other. */
const border = (o, e) => BASE + (o.down - BASE) * Math.sqrt(Math.max(0, 1 - e * e));

export default k => {
  const { T, group, at, turn, bar, box, cyl, ring, revolve, weld } = k, groove = shade(M.steel, -.46), black = shade(M.iron, -.1), post = shade(M.steel, -.24), place = o => { o.rotation.x = TILT; return at(group(o), ...world([0, 0, 0])); };

  /** Sheets that can move. grid gives points as [direction, how far it swings as a whole, how far when two halves along the note swing against each other]. */
  const sheet = (fields, grid) => {
    const pos = [], idx = [], ids = [] /* each field has its own number, so that one alone can take the color of sound */, ways = [[], []], range = new Map();
    for (const [i, o] of fields.entries()) { const from = pos.length / 3; for (const [d, f, half] of grid(o, idx, from)) { pos.push(...spot(d, o.high * f)); ids.push(i); for (const v of d) { ways[0].push(v * f); ways[1].push(v * half); } } range.set(o.n, [from * 3, pos.length]); }
    const g = new T.BufferGeometry(), p = new T.Float32BufferAttribute(pos, 3), rest = Float32Array.from(pos), [one, two] = ways.map(w => Float32Array.from(w)); g.setAttribute('position', p); g.setAttribute('aId', new T.Float32BufferAttribute(ids, 1)); g.setIndex(idx); g.computeVertexNormals();
    return { node: k.mesh(g, { ...M.steel, idSpan: fields.length }), move(n, a, b) { const [from, to] = range.get(n); for (let i = from; i < to; i++) p.array[i] = rest[i] + a * one[i] + b * two[i]; p.needsUpdate = true; g.computeVertexNormals(); } };
  };
  const quads = (idx, from, rows, cols, around) => { for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = from + i * (cols + !around) + j, b = around && j === cols - 1 ? a - j : a + 1, c = a + cols + !around, d = b + cols + !around; idx.push(a, c, b, b, c, d); } };
  const across = 20, down = 18, slice = Array.from({ length: across + 1 }, (_, j) => Math.sin(-PI / 2 + PI * j / across)), rimRing = sheet(outer, (o, idx, from) => { quads(idx, from, down, across); return Array.from({ length: down + 1 }, (_, i) => slice.map(e => { const x = 1 - 2 * i / down; return [ray(LONG - border(o, e) * i / down, o.a - o.w * e), dent(x) * dent(e), Math.sin(PI * x) * dent(e)]; })).flat(); });
  const oval = (o, idx, from) => { quads(idx, from, 7, 32, true); return Array.from({ length: 8 }, (_, i) => Array.from({ length: 32 }, (_, j) => { const t = -j / 32 * 2 * PI, q = i / 7, x = q * Math.cos(t); return [o.at(o.A * x, o.B * q * Math.sin(t)), dent(q), Math.sin(PI * x) * dent(q)]; })).flat(); };
  const sheets = [rimRing, sheet(middle, oval), sheet(inner, oval)];

  // What is left between the notes. A grid over the bowl is cut along the borders of the notes.
  const outside = d => {
    const s = BALL * Math.acos(-d[1]); let f = Infinity; if (s > LONG - mm(151)) { const a = Math.atan2(d[0], d[2]); for (const o of outer) { let e = o.a - a; e -= Math.round(e / (2 * PI)) * 2 * PI; if (Math.abs(e) <= o.w * 1.0001) f = (LONG - border(o, e / o.w) - s) * 20; } }
    for (let i = outer.length; i < notes.length; i++) if (dot(d, notes[i].c) > .98) { const [x, y] = notes[i].of(d); f = Math.min(f, Math.sqrt(x * x + y * y) - 1); } return f; // no note is wider than the cone of .98
  };
  const web = (() => {
    const rows = 32, cols = 108, grid = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols }, (_, j) => { const d = ray((LONG - BASE) * i / rows, j / cols * 2 * PI); return { d, f: outside(d) }; })), pos = [], nor = [], put = d => { pos.push(...spot(d)); nor.push(-d[0], -d[1], -d[2]); };
    const cross = (p, q) => { let [a, b] = p.f > 0 ? [p.d, q.d] : [q.d, p.d]; for (let i = 0; i < 12; i++) { const c = unit(plus(a, b)); if (outside(c) > 0) a = c; else b = c; } return a; };
    const cut = (...t) => { const keep = t.filter(p => p.f > 0); if (!keep.length) return; if (keep.length === 3) return t.forEach(p => put(p.d)); const out = []; t.forEach((p, i) => { const q = t[(i + 1) % 3]; if (p.f > 0) out.push(p.d); if (p.f > 0 !== q.f > 0) out.push(cross(p, q)); }); for (let i = 2; i < out.length; i++) [out[0], out[i - 1], out[i]].forEach(put); };
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const [a, b, c, d] = [grid[i][j], grid[i][(j + 1) % cols], grid[i + 1][j], grid[i + 1][(j + 1) % cols]]; cut(a, c, b); cut(b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return k.mesh(g, shade(M.steel, -.1));
  })();

  // The groove: a row of punch marks, 5 mm wide.
  const line = (dirs, closed) => { const n = dirs.length, half = mm(2.4) / BALL, pos = [], nor = [], idx = []; dirs.forEach((d, i) => { const p = dirs[closed ? (i + n - 1) % n : Math.max(0, i - 1)], q = dirs[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = unit(plus(q, p, -1)), side = [d[1] * t[2] - d[2] * t[1], d[2] * t[0] - d[0] * t[2], d[0] * t[1] - d[1] * t[0]]; for (const s of [-1, 1]) { pos.push(...spot(unit(plus(d, side, s * half)), mm(.7))); nor.push(-d[0], -d[1], -d[2]); } if (closed || i < n - 1) { const a = i * 2, b = (i + 1) % n * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return k.mesh(g); };
  const inBowl = weld(group(outer.map(o => line(Array.from({ length: 25 }, (_, j) => { const e = Math.sin(-PI / 2 + PI * j / 24); return ray(LONG - border(o, e), o.a - o.w * e); }))), [...middle, ...inner].map(o => line(Array.from({ length: 36 }, (_, j) => o.at(o.A * Math.cos(j / 18 * PI), o.B * Math.sin(j / 18 * PI))), true))), groove);
  const between = weld(group(outer.map(o => line(Array.from({ length: 8 }, (_, j) => ray(LONG - mix(mm(40), BASE, j / 7), o.a + o.w))))), groove);

  // The rim is the seam that joined the end of the drum to its side. The weld of the side faces the player.
  const seam = revolve([[mm(283), -mm(3)], [mm(283), mm(5)], [mm(286), mm(8)], [mm(294), mm(8)], [mm(297.5), mm(4.5)], [mm(297.5), -mm(6)], [mm(294), -mm(9.5)], [mm(286.8), -mm(9.5)], [mm(286.8), -mm(3)]], { crease: .6 }, M.steel, 112);
  const hole = s => { const o = cyl(mm(5), mm(5), mm(1), M.hollow, 14); o.geometry.rotateZ(-PI / 2); o.position.set(s * mm(286.5), HOLE[1], HOLE[2]); return s > 0 ? o : at(o, -mm(287.5), HOLE[1], HOLE[2]); };
  const skirt = group(revolve([[mm(284.4), -SIDE], [mm(286.8), -SIDE], [mm(286.8), -mm(9.8)], [mm(284.4), -mm(9.8)]], {}, M.steel, 112), at(box(mm(2.4), SIDE - mm(11), mm(1), shade(M.steel, -.3)), 0, -SIDE + mm(.6), mm(287)), hole(1), hole(-1));

  // Cords and stand. The loop goes through the hole, around the rim and through the ring on the arm.
  const TOP = mm(76), HANG = mm(316), ARM = mm(346), cord = s => { const p = [[288, -16], [299, -13], [302, 2], [306, 24]].map(([x, y]) => world([s * mm(x), mm(y), HOLE[2]])), q = [[279, 14], [277, -4], [280, -15]].map(([x, y]) => world([s * mm(x), mm(y), HOLE[2]])), high = HIGH + TOP; return pipe(smooth([p[0], p[1], p[2], p[3], [s * (HANG + mm(5)), high - mm(16), 0], [s * HANG, high - mm(6.5), 0], [s * (HANG - mm(6)), high - mm(16), 0], ...q, p[0]], 64), mm(2.1), M.gut, { sides: 7 }); };
  const knob = (x, y, z, dir) => { const g = group(bar([0, 0, 0], [0, mm(22), 0], mm(4), M.steel, 10), at(cyl(mm(8), mm(9), mm(12), black, 14), 0, mm(16), 0), [0, 1, 2].map(i => { const o = cyl(mm(6.5), mm(6.5), mm(11), black, 12); o.position.set(Math.sin(i * PI * 2 / 3) * mm(13), mm(16.5), Math.cos(i * PI * 2 / 3) * mm(13)); return o; })); return at(turn(g, ...(dir === 'up' ? [0, 0, 0] : dir === 'front' ? [PI / 2, 0, 0] : [0, 0, -dir * PI / 2])), x, y, z); };
  const eye = s => { const o = ring(mm(9), mm(2), M.steel, 24); o.geometry.rotateZ(PI / 2); return group(at(o, s * HANG, HIGH + TOP, 0), bar([s * (HANG + mm(1)), HIGH + TOP + mm(9), 0], [s * ARM, HIGH + TOP + mm(9), 0], mm(2.6), M.steel, 10)); };
  const FOOT = mm(74), arm = s => group(at(box(mm(26), mm(450), mm(26), post), s * ARM, FOOT + mm(26.4), 0), at(box(mm(20), HIGH + TOP + mm(26) - mm(520), mm(20), shade(post, .12)), s * ARM, mm(520), 0), eye(s), knob(s * (ARM + mm(12)), mm(520), 0, s), knob(s * ARM, FOOT + mm(62), mm(12), 'front'));
  const base = group([-1, 1].map(s => at(box(mm(26), mm(26), mm(600), post), s * ARM, FOOT, 0)), at(box(2 * ARM - mm(26.6), mm(26), mm(26), post), 0, FOOT, 0), [-1, 1].map(s => knob(s * mm(290), FOOT + mm(26), 0, 'up')));
  const wheel = () => { const o = cyl(mm(24), mm(24), mm(18), M.rubber, 28), hub = cyl(mm(9), mm(9), mm(25), M.steel, 16); for (const [m, w] of [[o, 9], [hub, 12.5]]) m.geometry.translate(0, -mm(w), 0).rotateZ(PI / 2); return group(at(group(o, hub), 0, mm(24), -mm(12)), weld(group([-1, 1].map(q => bar([q * mm(12.8), mm(24), -mm(12)], [q * mm(12.8), mm(54), mm(2)], mm(3.4), {}, 8)), at(box(mm(29), mm(5), mm(30), {}), 0, mm(54), 0), at(cyl(mm(7), mm(7), mm(14), {}, 14), 0, mm(59.6), 0)), M.steel)); };
  const wheels = group([-1, 1].flatMap(s => [-1, 1].map(e => { const o = wheel(); o.rotation.y = s * e * .5 + .3; return at(o, s * ARM, 0, e * mm(272)); })));

  // Sticks: 165 mm long, 12 mm thick, wound with rubber to 16 mm at the tip. The tip is the origin and the stick goes up.
  const THIN = mm(6), TIP = mm(8), LEN = mm(165), wood = () => revolve([[0, mm(2)], [THIN, mm(2)], [THIN, LEN - mm(3)], [THIN - mm(3), LEN], [0, LEN]], { crease: .8 }, M.maple, 20), rubber = () => revolve([[0, 0], [TIP - mm(1.5), 0], [TIP, mm(1.5)], [TIP, mm(9)], [TIP - mm(.7), mm(9.4)], [TIP - mm(.5), mm(14.5)], [TIP - mm(1.2), mm(15)], [THIN + mm(.8), mm(19.5)], [THIN, mm(19.5)]], { crease: .8 }, M.rubber, 20);
  const sticks = [wood(), wood()], tips = [rubber(), rubber()], UP = new T.Vector3(0, 1, 0), turned = h => new T.Quaternion().setFromUnitVectors(UP, new T.Vector3(...h));
  // At rest they lie in the bowl. In play each hand takes the notes of its side. The handle points to the player and stays clear of the rim.
  const lie = [1, -1].map(s => { const deep = unit([s * .055, -C, D + .02]), half = LEN / 2 / (BALL - TIP), e = [s * .12, 0, 1], q = unit(plus(e, deep, -dot(e, deep))), a = world(spot(unit(plus(deep, q, -Math.tan(half))), TIP + mm(4.5))), b = world(spot(unit(plus(deep, q, Math.tan(half))), THIN + mm(4.5))); return { p: new T.Vector3(...a), q: turned(unit(plus(b, a, -1))) }; });
  const poses = new Map(notes.map(o => { const n = lean(o.c.map(v => -v)), hand = Math.sin(o.a) > -.02 ? 0 : 1, base = [hand ? -.28 : .28, .62, .8]; let h = unit(base); for (let l = 0; dot(h, n) < .55; l += .05) h = unit(plus(base, n, l)); const slant = unit(plus(n, h, -dot(n, h))); return [o.n, { hand, n: new T.Vector3(...n), q: turned(h), p: new T.Vector3(...plus(plus(world(spot(o.c)), n, o.high + mm(.4)), slant, TIP)), away: new T.Vector3(...n).multiplyScalar(mm(42)).add(new T.Vector3(...h).multiplyScalar(mm(26))) }]; }));
  const set = (i, q, p) => { for (const o of [sticks[i], tips[i]]) { o.quaternion.copy(q); o.position.copy(p); } }, rest = () => lie.forEach((l, i) => set(i, l.q, l.p)), idle = [midi('A5'), midi('D#5')], hand = new T.Vector3(); rest();

  const up = v => [0, v * C, v * D], pan = (name, note, node, lift) => ({ name, note, node: place(node), explode: lift ? up(lift) : null });
  const parts = [
    pan('Outer notes', 'Twelve large fields, D4 to C♯5. Step by step around the ring they go up a fourth or down a fifth.', group(sheets[0].node), .57), pan('Middle notes', 'Twelve ovals. Each one sounds an octave above the outer note next to it.', group(sheets[1].node), .86),
    pan('Inner notes', 'Four small fields for the highest notes, D6 to F6.', group(sheets[2].node), 1.07), { ...pan('Grooves', 'Lines of punch marks. They keep each note apart from the rest.', group(inBowl)), on: 'Bowl' }, { ...pan('Straight grooves', 'They part the outer notes.', group(between)), on: 'Outer notes', call: false },
    pan('Bowl', 'The steel between the notes. It stays stiff and quiet.', group(web), .21), pan('Rim', 'The seam of the oil drum. It holds the bowl like a hoop.', group(seam), .1),
    pan('Skirt', 'What is left of the side of the drum.', skirt), { name: 'Cords', note: 'Two loops. The pan hangs in them and can ring.', node: group(cord(1), cord(-1)), explode: [0, .1, 0] },
    { name: 'Arms', note: 'Two posts that slide up and down for the height of the player.', node: group(arm(1), arm(-1)), explode: null }, { name: 'Base', note: 'Two feet and a bar between them.', node: base, explode: [0, -.08, 0] }, { name: 'Wheels', note: 'Small wheels that turn to all sides.', node: wheels, explode: [0, -.16, 0] },
    { name: 'Sticks', note: 'Two short sticks of wood, one for each hand.', node: group(...sticks), aim: sticks[0], explode: [.5, .36, -.18] }, { name: 'Rubber tips', note: 'Strips of rubber, wound around the end.', node: group(...tips), aim: tips[0], explode: [.5, .38, -.26] },
  ];
  parts.reduce((n, p) => (p.n = p.call === false ? n : n + 1), 0); // the two groups of grooves have one number

  const REACH = [mm(9), mm(6), mm(4)], RINGS = ['Outer notes', 'Middle notes', 'Inner notes'], find = n => notes.find(o => o.n === n); let last = null;
  const play = {
    low: midi('D4'), high: midi('F6'), middle: midi('D5'),
    act(note, t = 0) {
      if (last && last.n !== note) sheets[last.ring].move(last.n, 0, 0); last = note == null ? null : find(note); if (!last) return rest();
      const { ring: r, n } = last, a = REACH[r] * swing(t) * Math.exp(-t / 3), b = REACH[r] * .45 * swing(2 * t) * Math.exp(-t / 1.5); sheets[r].move(n, a, b);
      const pose = poses.get(n), other = poses.get(idle[1 - pose.hand]); set(pose.hand, pose.q, hand.copy(pose.p).addScaledVector(pose.away, t === 0 ? 0 : soon(t, .22)).addScaledVector(pose.n, t === 0 ? -REACH[r] : 0)); set(1 - pose.hand, other.q, hand.copy(other.p).addScaledVector(other.away, 1.5));
    },
    wave(note) { const o = find(note); return [{ on: RINGS[o.ring], one: true, kind: 'string', k: 1, pts: Array.from({ length: 25 }, (_, i) => { const x = i / 12 - 1; return world(spot(o.at(o.A * x, 0), o.high * dent(x) + mm(1))); }), dir: lean(o.c), size: REACH[o.ring] }]; },
    say(note) {
      const o = find(note), [long, wide] = o.size, f = hz(note), low = o.ring && find(note - 12);
      return `A field of ${long} by ${wide} mm swings as a whole, ${Math.round(f)} times in a second. Its two halves also swing against each other, ${Math.round(2 * f)} times: the octave. ${low ? `Next to it lies ${pretty(low.n)}, an octave lower.` : `The octave ${pretty(note + 12)} lies next to it.`}`;
    },
  };
  return Object.assign(k.assembly({ id: 'steelpan', name: meta.name, parts, dims: [.75, 1.05, .65] }), { play });
};
