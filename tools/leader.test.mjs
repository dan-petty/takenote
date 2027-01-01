// The MetroGnome as the leader of players, with a clock that the test moves on.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ensembles, kit } from './crowd.mjs';
const { before, leader } = await import('../src/core/leader.js'), { BATON } = await import('../src/core/arm.js'), { parse } = await import('../src/core/score.js'); // after crowd.mjs, which tells node where three.js is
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
  let now = 5000; t.mock.method(performance, 'now', () => now); const V = (...q) => new kit.T.Vector3(...q), cam = new kit.T.Object3D(), eng = { style: { id: 'poster' }, root: {}, pxW: 50, ss: 2, dpr: 1, index() {}, touch() {}, stir() {}, cam }, boss = leader({ eng, kit }, { era: 4, people: 40, turns: true }); before(boss.node); let staff; boss.node.traverse(o => { if (o.userData.slim) staff = o; });
  const up = boss.lead(score), from = now; boss.follow({ time: () => (now - from) / 1000 - up }); for (let i = 0; i < 240; i++, now += 1000 / 30) {
    boss.tick(); boss.node.updateMatrixWorld(true); cam.position.setFromSphericalCoords(9, .95, Math.PI / 4).add(V(0, 1, .6)); cam.up.set(0, 1, 0); cam.lookAt(0, 1, .6); cam.rotateY(Math.PI); /* an object looks along +z and a camera along -z */ cam.updateMatrixWorld(true);
    const flat = p => [V(1, 0, 0), V(0, 1, 0)].map(a => a.applyQuaternion(cam.quaternion).dot(p)), holds = (q, p, name) => { const l = q.map(flat), at = flat(p); for (let k = 0; k < 4; k++) { const [a, b] = [l[k], l[(k + 1) % 4]]; assert.ok((b[0] - a[0]) * (at[1] - a[1]) - (b[1] - a[1]) * (at[0] - a[0]) > 0, `picture ${i}: ${name} is at ${at.map(v => v.toFixed(2))}, outside of ${l.map(q => q.map(v => v.toFixed(2)).join(' ')).join(', ')}`); } }, [his, its] = boss.room();
    holds(his, staff.localToWorld(V(0, BATON, 0)), 'the point'); for (const y of [.1, .6, 1.1]) holds(its, V(0, y, .6), `his tower at ${y} m`);
  }
});
