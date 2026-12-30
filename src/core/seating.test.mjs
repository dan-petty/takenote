import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { seating, seatOf } from './seating.js';
const size = id => (/piano|organ|harpsichord/.test(id) ? { wide: 1.7, front: 1.9, back: .5 } : /timpani|drum-kit/.test(id) ? { wide: 2.2, front: 1.1, back: .5 } : /bass|harp|cello/.test(id) ? { wide: .95, front: .8, back: .35 } : /choir/.test(id) ? { wide: .5, front: .2, back: .2 } : { wide: .75, front: .7, back: .35 });
const list = JSON.parse(fs.readFileSync(new URL('../../data/ensembles.json', import.meta.url))).items, room = e => seating(e.players, size);

test('each player of each ensemble gets one seat', () => { for (const e of list) { const { seats } = room(e); e.players.forEach((p, i) => assert.equal(seats[i].length, p.n, `${e.id}: ${p.inst}`)); } });
test('nobody sits on the lap of somebody else', () => {
  for (const e of list) { const all = room(e).seats.flatMap((l, i) => l.map(s => ({ ...s, who: e.players[i].inst, w: size(e.players[i].inst).wide }))); for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const a = all[i], b = all[j], d = Math.hypot(a.x - b.x, a.z - b.z); assert.ok(d > Math.min(a.w, b.w) * .85, `${e.id}: ${a.who} and ${b.who} are ${d.toFixed(2)} m apart`); } }
});
test('all sit in the half circle in front of the conductor and look at him', () => { for (const e of list) for (const s of room(e).seats.flat()) { assert.ok(s.z < .5, `${e.id} ${s.z}`); assert.ok(Math.abs(s.x + Math.sin(s.turn) * s.r) < 1e-6 && Math.abs(s.z + Math.cos(s.turn) * s.r) < 1e-6); } });
test('violins left, cellos right, brass behind the woodwinds, the choir last', () => {
  const e = list.find(x => x.players.some(p => p.inst === 'choir') && x.players.some(p => p.inst === 'trombone')), { seats } = room(e), mean = (id, k) => { const l = seats[e.players.findIndex(p => p.inst === id)]; return l.reduce((s, q) => s + q[k], 0) / l.length; };
  assert.ok(mean('violin', 'x') < -1 && mean('cello', 'x') > 1); assert.ok(mean('trombone', 'r') > mean('oboe', 'r')); for (const p of e.players) if (p.inst !== 'choir') assert.ok(mean('choir', 'r') > mean(p.inst, 'r'), p.inst);
});
test('unknown things that are struck go to the back', () => assert.equal(seatOf('anvil').layer, 5));
