// The MetroGnome as the leader of players, with a clock that the test moves on.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ensembles, kit } from './crowd.mjs';
const { ABOVE, LARGE, NEAR, before, leader } = await import('../src/core/leader.js'), { BATON } = await import('../src/core/arm.js'), { parse } = await import('../src/core/score.js'), { follow } = await import('../src/core/beat.js'), { countIn } = await import('../src/core/timing.js'); // after crowd.mjs, which tells node where three.js is
const score = parse(fs.readFileSync(new URL(`../data/scores/${ensembles.find(e => e.id === 'vienna-1781').piece.score}.abc`, import.meta.url), 'utf8'));
/** He leads two bars and the piece ends. shape: what one sees of him and his tower. */
const part = (t, still) => {
  let now = 5000, drawn = 0; t.mock.method(performance, 'now', () => now); const eng = { style: { id: 'poster' }, root: {}, pxW: 50, ss: 2, dpr: 1, index() {}, touch() {}, stir() { drawn++; }, cam: new kit.T.Object3D() }, boss = leader({ eng, kit, still }, { era: 4, people: 4, turns: true }), shape = () => { boss.tick(); boss.node.updateMatrixWorld(true); const l = []; boss.node.traverse(o => o.isMesh && l.push(...o.matrixWorld.elements)); return l; };
  const up = boss.lead(score), from = now, play = { time: () => (now - from) / 1000 - up }, first = shape(); boss.follow(play); const poses = Array.from({ length: 120 }, () => { now += 1000 / 30; return shape(); }); boss.follow(null, true); const bows = boss.busy; now += 20000; shape(); shape(); return { up, first, poses, bows, busy: boss.busy, drawn };
};
const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
test('he gives an upbeat, moves, bows at the end and then can leave', t => { const { up, first, poses, bows, busy } = part(t, false); assert.ok(up > .2); assert.ok(poses.filter(p => !same(p, first)).length > 100); assert.ok(bows); assert.ok(!busy); });
test('for a visitor who wants less motion he stands on his tower and does nothing, and he can leave at once', t => { const { up, first, poses, bows, drawn } = part(t, true); assert.equal(up, 0); assert.ok(first.length >= 16 * 10, 'he and his tower are there'); assert.ok(poses.every(p => same(p, first))); assert.ok(!bows); assert.equal(drawn, 0); });
test('no line of a label crosses the way of his staff or his tower, as one sees a stage first', t => {
  let now = 5000; t.mock.method(performance, 'now', () => now); const V = (...q) => new kit.T.Vector3(...q), cam = new kit.T.Object3D(), eng = { style: { id: 'poster' }, root: {}, pxW: 50, ss: 2, dpr: 1, index() {}, touch() {}, stir() {}, cam }, boss = leader({ eng, kit }, { era: 4, people: 40, turns: true, size: LARGE }); before(boss.node); let staff; boss.node.traverse(o => { if (o.userData.slim) staff = o; });
  const up = boss.lead(score), from = now; boss.follow({ time: () => (now - from) / 1000 - up }); for (let i = 0; i < 240; i++, now += 1000 / 30) {
    boss.tick(); boss.node.updateMatrixWorld(true); cam.position.setFromSphericalCoords(9, .95, Math.PI / 4).add(V(0, 1, .6)); cam.up.set(0, 1, 0); cam.lookAt(0, 1, .6); cam.rotateY(Math.PI); /* an object looks along +z and a camera along -z */ cam.updateMatrixWorld(true);
    const flat = p => [V(1, 0, 0), V(0, 1, 0)].map(a => a.applyQuaternion(cam.quaternion).dot(p)), holds = (q, p, name) => { const l = q.map(flat), at = flat(p); for (let k = 0; k < 4; k++) { const [a, b] = [l[k], l[(k + 1) % 4]]; assert.ok((b[0] - a[0]) * (at[1] - a[1]) - (b[1] - a[1]) * (at[0] - a[0]) > 0, `picture ${i}: ${name} is at ${at.map(v => v.toFixed(2))}, outside of ${l.map(q => q.map(v => v.toFixed(2)).join(' ')).join(', ')}`); } }, [his, its] = boss.room();
    holds(his, staff.localToWorld(V(0, BATON, 0)), 'the point'); for (const y of [.1, .6, 1.1, 1.4]) holds(its, V(0, y, .6), `his tower at ${y} m`);
  }
});
test('on the Stage he and his tower are larger together, and his label says how high the tower is', () => {
  const eng = { style: { id: 'poster' }, root: {}, pxW: 50, ss: 2, dpr: 1, index() {}, touch() {}, stir() {}, cam: new kit.T.Object3D() }, [one, large] = [1, LARGE].map(size => leader({ eng, kit, still: true }, { era: 4, people: 4, size })), high = ({ node }) => { node.updateMatrixWorld(true); return new kit.T.Box3().setFromObject(node, true).max.y; };
  assert.ok(Math.abs(high(large) / high(one) - LARGE) < 1e-6); assert.match(one.node.userData.label.note, / 0\.9 m \(3\.0 feet\) high/); assert.match(large.node.userData.label.note, / 1\.1 m \(3\.6 feet\) high/);
});
test('where he stands on the page, all of him and the whole way of his staff stay in the place that the page gives him, and they fill it', t => {
  let now = 5000; t.mock.method(performance, 'now', () => now); const V = (...q) => new kit.T.Vector3(...q), eng = { style: { id: 'poster' }, root: {}, pxW: 50, ss: 2, dpr: 1, scale: () => 1, cam: new kit.T.Object3D(), unproject: (x, y, z) => V(x, -y, z), index() {}, touch() {}, stir() {} }, read = id => parse(fs.readFileSync(new URL(`../data/${id}.abc`, import.meta.url), 'utf8')), band = JSON.parse(fs.readFileSync(new URL('../data/band/pieces.json', import.meta.url), 'utf8')).pieces;
  const counted = ({ id, tempo }) => { const s = read(`band/${id}`), all = follow(s), c = countIn(all, 0, all.at(-1).end, tempo.calm / tempo.usual); return { beats: c.beats, events: s.events.filter(e => e.voice === 2).map(e => ({ ...e, start: c.at(e.start) })) }; }, v = V();
  for (const [say, seen, pieces] of [['beside the notes', NEAR, band.map(counted)], ['beside a score', ABOVE, [score]]]) {
    const boss = leader({ eng, kit }, seen), lo = [1, 1], hi = [0, 0], high = 100; boss.stand(20, 30, high);
    for (const piece of pieces) { const up = boss.lead(piece), from = now; boss.follow({ time: () => (now - from) / 1000 - up }); for (let i = 0; i < 150; i++) { now += 1000 * (i % 7 ? .13 : .9); boss.tick(); boss.node.updateMatrixWorld(true); boss.node.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let k = 0; k < a.count; k += 5) { v.fromBufferAttribute(a, k).applyMatrix4(o.matrixWorld); [(v.x - 20) / high / boss.wide, (-v.y - 30) / high].forEach((q, j) => { lo[j] = Math.min(lo[j], q); hi[j] = Math.max(hi[j], q); }); } }); } boss.follow(null); }
    assert.ok(lo.every(q => q > -.01) && hi.every(q => q < 1.01), `${say}: from ${lo.map(q => q.toFixed(3))} to ${hi.map(q => q.toFixed(3))}`); if (seen === NEAR) assert.ok(hi.every((q, j) => q - lo[j] > .92), `${say}: there is empty room, from ${lo.map(q => q.toFixed(3))} to ${hi.map(q => q.toFixed(3))}`);
  }
});
