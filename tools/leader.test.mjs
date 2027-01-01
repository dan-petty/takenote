// The MetroGnome as the leader of players, with a clock that the test moves on.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ensembles, kit } from './crowd.mjs';
const { leader } = await import('../src/core/leader.js'), { parse } = await import('../src/core/score.js'); // after crowd.mjs, which tells node where three.js is
const score = parse(fs.readFileSync(new URL(`../data/scores/${ensembles.find(e => e.id === 'vienna-1781').piece.score}.abc`, import.meta.url), 'utf8'));
/** He leads two bars and the piece ends. shape: what one sees of him and his tower. */
const part = (t, still) => {
  let now = 5000, drawn = 0; t.mock.method(performance, 'now', () => now); const eng = { style: { id: 'poster' }, root: {}, pxW: 50, ss: 2, dpr: 1, index() {}, touch() {}, stir() { drawn++; }, cam: new kit.T.Object3D() }, boss = leader({ eng, kit, still }, { era: 4, people: 4, turns: true }), shape = () => { boss.tick(); boss.node.updateMatrixWorld(true); const l = []; boss.node.traverse(o => o.isMesh && l.push(...o.matrixWorld.elements)); return l; };
  const up = boss.lead(score), from = now, play = { time: () => (now - from) / 1000 - up }, first = shape(); boss.follow(play); const poses = Array.from({ length: 120 }, () => { now += 1000 / 30; return shape(); }); boss.follow(null, true); const bows = boss.busy; now += 20000; shape(); shape(); return { up, first, poses, bows, busy: boss.busy, drawn };
};
const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
test('he gives an upbeat, moves, bows at the end and then can leave', t => { const { up, first, poses, bows, busy } = part(t, false); assert.ok(up > .2); assert.ok(poses.filter(p => !same(p, first)).length > 100); assert.ok(bows); assert.ok(!busy); });
test('for a visitor who wants less motion he stands on his tower and does nothing, and he can leave at once', t => { const { up, first, poses, bows, drawn } = part(t, true); assert.equal(up, 0); assert.ok(first.length >= 16 * 10, 'he and his tower are there'); assert.ok(poses.every(p => same(p, first))); assert.ok(!bows); assert.equal(drawn, 0); });
