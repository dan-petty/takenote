// The seats with the true shapes. The tests in src/core/ use boxes, and a box does not know that an elbow stands out.
import test from 'node:test'; import assert from 'node:assert/strict';
import { crowd, ensembles, kit, pairs } from './crowd.mjs';
const { before } = await import('../src/core/leader.js'), { gnome } = await import('../src/instruments/build/gnome.js'); // after crowd.mjs, which tells node where three.js is

test('no player, instrument, music stand or step goes through another one', () => { for (const e of ensembles) assert.deepEqual(pairs(crowd(e).all).map(([a, b]) => `${a} and ${b}`), [], e.id); });
test('the measure finds a stand that somebody pushes into its player', () => { const { all } = crowd(ensembles.find(e => e.id === 'vienna-1781')), stand = all.find(u => u.name === 'stand 1'); stand.at = [...all[0].at.slice(0, 3), stand.at[3], 1]; assert.deepEqual(pairs(all).map(([a, b]) => `${a} and ${b}`), ['violin 1 and stand 1']); });
test('the MetroGnome points his baton at the players on each stage, and without a podium he touches nobody', () => {
  const man = gnome(kit, { box: true }), node = kit.group(man.node); man.put([-.5, 1.1]); const p = kit.paint(node).attributes.position.array; let tip = 0; for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i], p[i + 2]) > Math.hypot(p[tip], p[tip + 2])) tip = i;
  for (const e of ensembles) {
    const { all } = crowd(e), chief = e.podium && { position: new kit.T.Vector3() }, { position: { x, z }, rotation: { y: turn } } = before(kit.group(), chief), others = all.filter(o => o.name !== 'conductor'), players = others.filter(o => o.inst), [mx, mz] = [0, 2].map(k => players.reduce((n, o) => n + o.at[k], 0) / players.length), c = Math.cos(turn), s = Math.sin(turn);
    assert.ok((p[tip] * c + p[tip + 2] * s) * (mx - x) + (p[tip + 2] * c - p[tip] * s) * (mz - z) > 0, `${e.id}: he turns his back on them`);
    if (!chief) assert.deepEqual(pairs([...others, { name: 'MetroGnome', m: { p, own: p.length }, at: [x, 0, z, turn, .8] }]).filter(q => q.includes('MetroGnome')).map(([a, b]) => `${a} and ${b}`), [], e.id);
  }
});
