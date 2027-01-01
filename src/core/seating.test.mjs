import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { meets, seating, seatOf, stood } from './seating.js';
const box = (wide, front, back, high) => [-wide / 2, wide / 2].flatMap(x => [-back, front].flatMap(z => [0, high].map(y => [x, y, z]))), kinds = [[/piano|organ|harpsichord/, box(1.7, 1.9, .5, 1.3)], [/timpani|drum-kit/, box(2.2, 1.1, .5, 1.2)], [/bass|harp|cello/, box(.95, .8, .35, 1.8)], [/choir/, box(.5, .2, .2, 1.7)], [/./, box(.75, .7, .35, 1.5)]].map(([re, tool]) => [re, { tool, body: [] }]), room = id => kinds.find(([re]) => re.test(id))[1];
const list = JSON.parse(fs.readFileSync(new URL('../../data/ensembles.json', import.meta.url))).items.map(e => ({ ...e, ...seating(e.players, room, { podium: e.podium && room('conductor') }) })), mean = (e, id, k) => { const l = e.seats[e.players.findIndex(p => p.inst === id)]; return l.reduce((s, q) => s + q[k], 0) / l.length; };

test('each player of each ensemble gets one seat', () => { for (const e of list) e.players.forEach((p, i) => assert.equal(e.seats[i].length, p.n, `${e.id}: ${p.inst}`)); });
test('nobody sits on the lap of somebody else', () => { for (const e of list) { const all = e.players.flatMap((p, i) => e.seats[i].map(at => ({ who: p.inst, ...stood(room(p.inst), at, 0) }))); all.forEach((a, i) => all.slice(i + 1).forEach(b => assert.ok(!meets(a, b), `${e.id}: ${a.who} and ${b.who}`))); } });
test('all sit in the half circle in front of the conductor and look at him, but for a singer who has no conductor', () => { for (const e of list) for (const s of e.seats.filter((_, i) => e.podium || e.players[i].n > 1 || seatOf(e.players[i].inst).layer !== 6).flat()) { assert.ok(s.z < .5, `${e.id} ${s.z}`); assert.ok(Math.abs(s.x + Math.sin(s.turn) * s.r) < 1e-6 && Math.abs(s.z + Math.cos(s.turn) * s.r) < 1e-6); } });
test('violins left, cellos right, brass behind the woodwinds, the choir last', () => {
  const e = list.find(x => x.players.some(p => p.inst === 'choir') && x.players.some(p => p.inst === 'trombone')); assert.ok(mean(e, 'violin', 'x') < -1 && mean(e, 'cello', 'x') > 1); assert.ok(mean(e, 'trombone', 'r') > mean(e, 'oboe', 'r')); for (const p of e.players) if (p.inst !== 'choir') assert.ok(mean(e, 'choir', 'r') > mean(e, p.inst, 'r'), p.inst);
});
test('one who sits behind others sits higher, on a step that is under all of him', () => {
  for (const e of list) for (const [i, l] of e.seats.entries()) for (const s of l.filter(s => s.y)) { const { foot } = stood(room(e.players[i].inst), s, 0), far = foot.o.p.map(([x, z]) => Math.hypot(x + foot.x, z + foot.y)); assert.ok(e.steps.some(t => t.y === s.y && t.r1 >= Math.max(...far) - 1e-9 && t.r0 <= s.r), `${e.id}: ${e.players[i].inst}`); }
  const e = list.find(x => x.id === 'amsterdam-2026'); assert.ok(mean(e, 'trombone', 'y') > mean(e, 'oboe', 'y') && mean(e, 'oboe', 'y') > mean(e, 'violin', 'y'));
});
test('without a conductor the singer stands in front of the players, beside the middle, and looks at the audience', () => { const { seats: [[a], players] } = seating([{ inst: 'soprano', n: 1 }, { inst: 'violin', n: 4 }], room); for (const s of players) assert.ok(s.z < a.z, `${s.z}`); assert.equal(a.turn, 0); assert.ok(Math.abs(a.x) >= 1, `${a.x}`); });
test('nobody stands on the podium of the conductor', () => { const podium = room('timpani'), him = stood(podium, { x: 0, y: 0, z: 0, turn: 0 }, 0), l = [{ inst: 'grand-piano', n: 1 }, { inst: 'drum-kit', n: 2 }, { inst: 'harp', n: 5 }]; seating(l, room, { podium }).seats.forEach((q, i) => q.forEach(at => assert.ok(!meets(him, stood(room(l[i].inst), at, 0)), l[i].inst))); });
test('unknown things that are struck go to the back', () => assert.equal(seatOf('anvil').layer, 5));
