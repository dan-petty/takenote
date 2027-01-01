// The seven towers with their true shapes: all have one frame, so that one sees the same of him in each style, and he touches none of them, whatever he does.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ensembles, kit } from './crowd.mjs';
const load = f => import(`../src/${f}.js`), { TOWER, TOWERS, tower, towerOf } = await load('instruments/build/tower'), { gnome } = await load('instruments/build/gnome'), { AGES } = await load('core/ages'), A = await load('core/acting'), B = await load('core/beat'), { parse } = await load('core/score'), { placesOf } = await load('sound/places'); // after crowd.mjs, which tells node where three.js is
const { T } = kit, CELL = .01, N = 110, mm = v => `${(1000 * v).toFixed(0)} mm`, cell = v => Math.floor(v / CELL) + N / 2, middle = i => [i % N, Math.floor(i / N)].map(v => (v + .5 - N / 2) * CELL);
/** All corners in the drawing, three for each triangle: f(x, y, z). */
const corners = (o, f) => { const v = new T.Vector3(); o.traverse(({ isMesh, geometry: g, matrixWorld }) => { if (!isMesh) return; const p = g.attributes.position, n = g.index?.count ?? p.count; for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, g.index ? g.index.getX(i) : i).applyMatrix4(matrixWorld); f(v.x, v.y, v.z); } }); };
/** A tower: its corners, and the map of its heights from above. */
const shapes = Object.entries(TOWERS).map(([id, make]) => {
  const o = make(kit), p = [], high = new Float32Array(N * N).fill(-1); o.updateMatrixWorld(true); corners(o, (...q) => p.push(q)); for (let i = 0; i < p.length; i += 3) { const [a, b, c] = p.slice(i, i + 3), m = Math.max(1, Math.ceil(Math.max(...[[a, b], [b, c], [c, a]].map(([q, r]) => Math.hypot(q[0] - r[0], q[2] - r[2]))) / CELL * 1.5)); for (let j = 0; j <= m; j++) for (let k = 0; k <= m - j; k++) { const [x, y, z] = a.map((v, l) => v + (b[l] - v) * j / m + (c[l] - v) * k / m), q = cell(z) * N + cell(x); if (y > high[q]) high[q] = y; } }
  return { id, o, p, high };
});

test('each tower is three feet high, has a level place for his feet, and stays in the frame', () => {
  for (const { id, o, p, high } of shapes) {
    const far = (list, f = Math.max) => list.reduce((m, [x, , z]) => f(m, Math.hypot(x, z)), f === Math.max ? 0 : 9), above = p.filter(q => q[1] > TOWER.high + .002); assert.ok(o.isMesh, `${id}: more than one draw call`);
    assert.ok(Math.min(...p.map(q => q[1])) > -.04, `${id} goes deep into the ground`); assert.ok(far(p) <= TOWER.foot, `${id}: ${mm(far(p))} at the foot`); assert.ok(far(p.filter(q => q[1] > .2)) <= TOWER.wide, `${id}: ${mm(far(p.filter(q => q[1] > .2)))} above the foot`);
    assert.ok(far(above, Math.min) >= TOWER.free, `${id}: something stands ${mm(far(above, Math.min))} from the middle`); for (const [x, , z] of above) assert.ok(Math.abs(x) < TOWER.wide && z < TOWER.wide, id); for (const [, y, z] of above) assert.ok(y - TOWER.high <= (z > 0 ? TOWER.ahead : TOWER.over), `${id}: ${mm(y - TOWER.high)} above the floor at z ${mm(z)}`);
    high.forEach((y, i) => { if (Math.hypot(...middle(i)) < TOWER.free - CELL) assert.ok(Math.abs(y - TOWER.high) < .008, `${id}: his floor is at ${mm(y)}`); });
  }
});

test('he touches no tower with a hand, the baton, the beard or his tails: in all pieces, meters and bows, and while he waits', () => {
  const low = new Float32Array(N * N).fill(9), what = [], man = gnome(kit, { box: false }), high = kit.group(kit.at(man.node, 0, TOWER.high, 0)); man.node.scale.setScalar(TOWER.size); let n = 0, feet = 0, now = '';
  const see = (x, y, z) => { if (y > TOWER.high + .15 || Math.max(Math.abs(x), Math.abs(z)) >= N / 2 * CELL) return; const i = cell(z) * N + cell(x); if (y < low[i]) { low[i] = y; what[i] = now; } }, a = new T.Vector3(), b = new T.Vector3(), stick = man.moves[3], body = [man.moves[1], stick, man.moves[4]];
  const look = (name, pose) => { now = name; n++; man.pose(pose); high.updateMatrixWorld(true); for (const o of body) corners(o, see); corners(man.feet, (x, y, z) => { feet = Math.max(feet, Math.hypot(x, z)); }); stick.localToWorld(a.set(0, .05, 0)); stick.localToWorld(b.set(0, .46, 0)); for (let i = 0; i <= 40; i++) see(...a.clone().lerp(b, i / 40).toArray()); /* it is long and has few corners */ };
  const lead = (name, beats, steps, most) => { for (let i = -2; i < Math.min(beats.length, most) * steps; i++) { const k = Math.max(0, Math.floor(i / steps)), q = beats[k], t = q.t + (i / steps - k) * (i < 0 ? q.usual : q.end - q.t), p = B.pose(beats, t); look(name, A.fields(A.act(beats, p.i, p.f, p.at.slice(2)), p.at)); } };
  for (const turns of [false, true]) for (let t = 0; t < A.BOW(turns); t += .15) look(turns ? 'his bow to the visitor' : 'his bow', A.fields(A.bow(t, turns), B.REST)); for (let t = 0; t < 36; t += .9) look('he waits', A.fields(A.wait(t), B.REST));
  for (const { id, beats: l } of B.METERS) for (const bpm of [40, 160]) { let t = 0; lead(`${id} at ${bpm}`, Array.from({ length: 2 * l.length }, (_, i) => { const q = B.beatAt({ ...B.SETUP, meter: id, bpm }, Math.floor(i / l.length), i % l.length); return { ...q, t, end: t += q.usual }; }), 4, 12); }
  for (const e of ensembles.filter(e => e.piece?.score)) { const s = parse(fs.readFileSync(new URL(`../data/scores/${e.piece.score}.abc`, import.meta.url), 'utf8')), place = placesOf(s.voices, e); lead(e.id, A.learn(B.follow(s), s.events, v => Math.max(-1, Math.min(1, -place.of(v).pan / .62))), 2, 48); }
  assert.ok(n > 900, `${n} poses`); assert.ok(feet < TOWER.free, `his feet reach ${mm(feet)}`);
  for (const { id, high: tower } of shapes) low.forEach((y, i) => { const at = middle(i), least = Math.hypot(...at) < TOWER.free ? -.0065 * TOWER.size /* here is only the floor, and in his deepest bow the point of a tail lies on it */ : .015; assert.ok(tower[i] < 0 || y - tower[i] > least, `${id}: ${mm(y - tower[i])} of room in ${what[i]}, at x ${mm(at[0])}, z ${mm(at[1])}`); });
});

test('each style has a tower of its own, and "Of its time" takes the one of the period', () => {
  for (const { era, style } of AGES) { assert.equal(towerOf('ages', era), style); for (const id in TOWERS) assert.equal(towerOf(id, era), id); }
  const eng = { style: { id: 'copper' }, root: {}, n: 0, index() { this.n++; }, touch() {} }, high = tower({ eng, kit }, gnome(kit, { box: false }), 4), shows = () => high.node.children.slice(1).filter(o => o.visible).length;
  for (const id of ['copper', 'studio', 'ages', 'poster', 'copper']) { eng.style = { id }; high.dress(); high.dress(); assert.equal(shows(), 1, `${id}: ${shows()} towers`); } assert.equal(eng.n, 3); assert.equal(high.node.children.length, 4); // a tower that he had before is not made again
});
