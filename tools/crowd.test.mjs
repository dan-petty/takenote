// The seats with the true shapes. The tests in src/core/ use boxes, and a box does not know that an elbow stands out.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { crowd, ensembles, kit, pairs, sees } from './crowd.mjs';
const { before } = await import('../src/core/leader.js'), { gnome } = await import('../src/instruments/build/gnome.js'), { STEPS, TOWERS, tower } = await import('../src/instruments/build/tower.js'), { seatOf } = await import('../src/core/seating.js'), { calm } = await import('../src/core/calm.js'), { glow } = await import('../src/core/glow.js'), { parse } = await import('../src/core/score.js'), { people, whose } = await import('../src/scenes/stage.js'); // after crowd.mjs, which tells node where three.js is

test('no player, instrument, music stand or step goes through another one', () => { for (const e of ensembles) assert.deepEqual(pairs(crowd(e).all).map(([a, b]) => `${a} and ${b}`), [], e.id); });
test('the measure finds a stand that somebody pushes into its player', () => { const { all } = crowd(ensembles.find(e => e.id === 'vienna-1781')), stand = all.find(u => u.name === 'stand 1'); stand.at = [...all[0].at.slice(0, 3), stand.at[3], 1]; assert.deepEqual(pairs(all).map(([a, b]) => `${a} and ${b}`), ['violin 1 and stand 1']); });
/** He on his tower where n people play: the towers `ids` as one shape, and some points of his figure. */
const figure = (n, ids) => {
  const man = gnome(kit, { box: false }), eng = { touch() {} }, high = tower({ eng, kit }, man, 1, n); for (const id of ids) { eng.style = { id }; high.dress(); } man.put([-.5, 1.1]); high.node.updateMatrixWorld(true); const p = kit.paint(high.node).attributes.position.array, at = (o, ...v) => o.localToWorld(new kit.T.Vector3(...v)).toArray(), [, , , stick, body] = man.moves; return { m: { p, own: p.length }, face: at(body, 0, .35, .16), hand: at(stick, 0, 0, 0), tip: at(stick, 0, .455, 0) };
};
/** Where he stands on a stage, with all seven towers as one shape: { at, others: all but the conductor, who goes away with his podium, players, he: the shape, point: a point of his figure on the stage }. */
const shapes = {}, stage = e => {
  const { all } = crowd(e), others = all.filter(o => o.name !== 'conductor'), players = others.filter(o => o.inst && !/amplifier/.test(o.inst)), n = players.length, { position: { x, z }, rotation: { y: turn } } = before(kit.group(), e.podium), he = shapes[n > STEPS.from] ??= figure(n, Object.keys(TOWERS)), c = Math.cos(turn), s = Math.sin(turn), at = [x, 0, z, turn]; return { at, others, players, he, point: ([a, b, d]) => [x + a * c + d * s, b, z - a * s + d * c] };
};
test('the MetroGnome points his baton at the players on each stage, and he and his tower, in each style, touch nobody', () => {
  for (const e of ensembles) {
    const { at, others, players, he, point } = stage(e), [x, , z] = at, tip = point(he.tip), [mx, mz] = [0, 2].map(k => players.reduce((n, o) => n + o.at[k], 0) / players.length); assert.ok((tip[0] - x) * (mx - x) + (tip[2] - z) * (mz - z) > 0, `${e.id}: he turns his back on them`);
    const near = others.filter(o => !o.inst || Math.hypot(o.at[0] - x, o.at[2] - z) < 4); assert.deepEqual(pairs([...near, { name: 'MetroGnome', m: he.m, at }]).filter(q => q.includes('MetroGnome')).map(([a, b]) => `${a} and ${b}`), [], e.id);
  }
});
test('nearly all players see his face, his hand and the point of his baton, wherever he leads', () => {
  for (const e of ensembles.filter(e => e.piece?.score)) { const { others, players, he, point } = stage(e), l = players.filter((_, i, { length }) => length < 300 || i % 9 === 0) /* it takes long to ask a thousand */; for (const k of ['face', 'hand', 'tip']) { const n = l.filter(u => sees(others, u, point(he[k]))).length / l.length; assert.ok(n >= (k === 'hand' ? .9 : .95), `${e.id}: ${Math.round(100 * n)} of 100 see his ${k}`); } }
  const { others, players, he, point } = stage(ensembles.find(e => e.id === 'bayreuth-1876')), low = players.filter(u => sees(others, u, point(he.face).map((v, k) => v - (k === 1 && STEPS.high)))).length / players.length; assert.ok(low < .9, `${low}: does he need the steps?`);
});
test('he and his tower, in each style, hide about as few players from the audience as a conductor on his podium does', () => {
  const towers = Object.keys(TOWERS).map(id => [id, figure(50, [id]).m]), hall = [0, 3, 6, 9].flatMap(r => [-6, -4, -2, 0, 2, 4, 6].flatMap(x => [.2, 1.2].map(y => [x + r % 2, y, 3.4 + r]))); // the eyes of people who sit lower than the stage, or as high as the players
  for (const e of ensembles.filter(e => e.podium && e.piece?.score)) { const { at, players } = stage(e), l = players.filter((_, i, { length }) => i % Math.ceil(length / 60) === 0), hides = o => 100 * l.reduce((n, u) => n + hall.filter(eye => !sees([u, o], u, eye)).length, 0) / l.length / hall.length, man = hides(crowd(e).all.find(o => o.name === 'conductor')); for (const [id, m] of towers) assert.ok(hides({ m, at }) < man + 1.5, `${e.id}, ${id}: ${hides({ m, at }).toFixed(1)} of 100, and ${man.toFixed(1)} with a conductor`); }
});
test('a singer who stands alone in front of a band looks at the audience, and not from the place of the one who leads', () => {
  for (const e of ensembles.filter(e => !e.podium)) for (const p of e.players) { if (p.n > 1 || seatOf(p.inst).layer !== 6) continue; const { at: [x, , z, turn] } = crowd(e).all.find(o => o.inst === p.inst); assert.ok(Math.abs(turn) < .5, `${e.id}: ${p.inst} turns ${turn}`); if (e.piece?.score) assert.ok(Math.hypot(x, z - .5) > .9 && Math.abs(x) > .8, `${e.id}: ${p.inst} stands at ${x}, ${z}`); }
});
test('no piece flashes the picture: a large part of the players never changes its light three times to and fro in a second', () => {
  for (const on of [false, true]) for (const e of ensembles.filter(e => e.piece?.score)) {
    calm.on = on; let now = 0; const s = parse(fs.readFileSync(new URL(`../data/scores/${e.piece.score}.abc`, import.meta.url), 'utf8')), groups = e.players.map(p => ({ ...p })), of = whose(s.voices, groups), all = people(e), lit = glow(() => now), notes = s.events.flatMap(q => [[q.start, of[q.voice], 1], [q.start + Math.max(.09, q.dur || 0), of[q.voice], -1]]).sort((a, b) => a[0] - b[0] || a[2] - b[2]);
    let k = 0, n = 0, low = 0, high = 0, up = true; const turns = []; for (; k < notes.length; now += 1 / 60) { for (; k < notes.length && notes[k][0] <= now; k++) lit.turn(notes[k][1], notes[k][2]); lit.see(list => { n = list.reduce((m, g) => m + g.n, 0); if (up ? n < high - all / 4 : n > low + all / 4) { turns.push(now); up = !up; low = high = n; } low = Math.min(low, n); high = Math.max(high, n); }); }
    for (let i = 5; i < turns.length; i++) assert.ok(turns[i] - turns[i - 5] > 1, `${e.id}: ${on ? 'with' : 'without'} "No flashing", at ${turns[i - 5].toFixed(1)} s`); if (on) assert.ok(turns.length < 16, `${e.id}: ${turns.length} changes with "No flashing"`);
  } calm.on = false;
});
