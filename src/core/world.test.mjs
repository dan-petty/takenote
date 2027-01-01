import test from 'node:test'; import assert from 'node:assert/strict';
import { DEEP, REGIONS, family, shelves, spread, telling, travellers, way, ways } from './world.js';
const item = (id, from, region = 'west-asia') => ({ id, from, home: { region }, rel: { earlier: [], later: [], relatives: [] } }), grow = (a, b) => { a.rel.later.push(b); b.rel.earlier.push(a); };

test('no card stands on another one, wherever the homes are', () => {
  const some = (n, f) => Array.from({ length: n }, (_, i) => f(i)), rnd = i => (Math.sin(i * 127.1) * 43758.5453) % 1; // the same numbers in each run
  for (const points of [[[3, 4]], some(2, () => [1, 1]), some(9, () => [5, -2]), some(40, i => [rnd(i) * 6, rnd(i + 99) * 3]), some(75, i => (i % 3 ? [rnd(i), rnd(i + 7)] : [2, 2])), some(12, i => [i * 4, 0])]) {
    const { w, at } = spread(points); assert.equal(at.length, points.length); assert.ok(w > 0);
    at.forEach(([a, b], i) => at.slice(i + 1).forEach(([c, d]) => assert.ok(Math.abs(a - c) >= w - 1e-9 || Math.abs(b - d) >= w * DEEP - 1e-9, `${points.length}: two cards touch`)));
  }
});
test('a card stands near its home, and the ways of neighbors do not cross', () => {
  const homes = [[0, 0], [10, 0], [0, 7], [10, 7]], { at } = spread(homes); homes.forEach((h, i) => at.forEach((a, j) => { if (j !== i) assert.ok(Math.hypot(a[0] - h[0], a[1] - h[1]) > Math.hypot(at[i][0] - h[0], at[i][1] - h[1])); }));
});
test('things from one town stand in the order of the list, row by row', () => { const { at } = spread(Array(8).fill([2, 2])); for (let i = 1; i < 8; i++) assert.ok(at[i][1] > at[i - 1][1] || (at[i][1] === at[i - 1][1] && at[i][0] > at[i - 1][0])); });
test('no line ends below a card where many things come from one town', () => { const { w, at } = spread([...Array(10).fill([0, 0]), [3, 1], [-3, 2]]); assert.ok(!at.some(([x, z]) => Math.abs(x) < w / 2 && Math.abs(z) < w * DEEP / 2)); });

test('a family goes back to the first one and on to the last one, but not to the cousins of the parents', () => {
  const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'].map((id, i) => item(id, 1000 + i)); grow(a, b); grow(b, c); grow(c, d); grow(a, e); // a > b > c > d, and e is a sister of b
  const f = family(c); assert.deepEqual(f.all.map(x => x.id).sort(), ['a', 'b', 'c', 'd']); assert.deepEqual(f.links.map(l => l.map(x => x.id).join('>')).sort(), ['a>b', 'b>c', 'c>d']);
  const near = family(c, 3); assert.equal(near.all[0], c); assert.equal(near.more, 1); assert.ok(near.links.every(l => l.every(x => near.all.includes(x))));
});
test('a map with few places shows each region that the family reached, and the way to it', () => {
  const at = (id, from, region) => Object.assign(item(id, from), { home: { region } }), [oud, lute, theorbo, archlute, vihuela, charango] = [at('oud', 1, 'west'), at('lute', 2, 'south'), at('theorbo', 3, 'south'), at('archlute', 4, 'south'), at('vihuela', 5, 'south'), at('charango', 6, 'america')]; grow(oud, lute); for (const x of [theorbo, archlute, vihuela]) grow(lute, x); grow(vihuela, charango);
  assert.deepEqual(family(oud, 4).all.map(x => x.id), ['oud', 'lute', 'vihuela', 'charango']); assert.equal(family(oud, 5).all[2].id, 'theorbo');
});
test('two that grew out of each other do not hang the page', () => { const [a, b] = [item('a', 1), item('b', 2)]; grow(a, b); grow(b, a); assert.equal(family(a).all.length, 2); });
test('the list of far families names each family once', () => {
  const [a, b, c, d] = [item('a', 1), item('b', 2, 'south-asia'), item('c', 3, 'east-asia'), item('d', 4, 'oceania')]; grow(a, b); grow(b, c); grow(c, d);
  const l = travellers([a, b, c, d]); assert.deepEqual(l.map(f => [f.x.id, f.n, f.regions]), [['a', 3, 4]]);
});
test('a region shows the pieces that stand for it, and only those of the year', () => {
  const r = REGIONS.find(r => r.id === 'west-asia'), oud = item('oud', 800), ney = item('ney', -2500), other = item('other', 1000), kin = item('kin', 1900); grow(other, kin);
  assert.deepEqual(telling(r, [other, ney, oud], 2).map(x => x.id), ['oud', 'ney']); assert.deepEqual(telling(r, [other, ney, oud], 2, x => x.from <= 500).map(x => x.id), ['ney']); assert.equal(telling(r, [item('z', 5), kin, other], 1)[0].from, 1000);
});
test('the signs of the regions do not stand on each other', () => { for (const [i, a] of REGIONS.entries()) for (const b of REGIONS.slice(i + 1)) assert.ok(Math.abs(a.stand[0] - b.stand[0]) >= ((a.wide || 5) + (b.wide || 5)) / 2 + .1 || Math.abs(a.stand[1] - b.stand[1]) >= 4, `${a.id} and ${b.id}`); });
test('the cards of a family stand in two rows beside the map, and none touches another one', () => {
  for (const homes of [[[0, 0]], [[0, 0], [1, 0]], Array(9).fill([2, 2]), [[0, 0], [.1, .2], [.2, 0], [.3, .1], [20, 5], [-15, 3], [.1, .1], [36, 1]]]) {
    for (const rows of [1, 2]) { const { w, at } = shelves(homes, { rows }); assert.equal(at.length, homes.length); at.forEach(([a, b], i) => { for (const [, z] of homes) assert.ok(Math.abs(b - z) > w * DEEP / 2, 'a card covers a home'); at.slice(i + 1).forEach(([c, d]) => assert.ok(Math.abs(a - c) >= w || Math.abs(b - d) >= w * DEEP, 'two cards touch')); }); if (rows < 2) assert.ok(at.every(([, z]) => z > Math.max(...homes.map(h => h[1])))); }
  }
  const homes = [[0, 0], [30, 0], [1, 9], [29, 9]], { at } = shelves(homes); homes.forEach(([x], i) => assert.ok(Math.abs(at[i][0] - x) < 5, 'a card stands far from its home'));
});
test('the great ways of a family: one from region to region, the first one, and none between neighbors', () => {
  const [oud, lute, theorbo, charango] = [item('oud', 1), item('lute', 1200, 'south'), item('theorbo', 1100, 'south'), item('charango', 1700, 'america')], homes = new Map([[oud, [4, 0]], [lute, [0, 0]], [theorbo, [.1, 0]], [charango, [-10, 5]]]), at = x => homes.get(x);
  assert.deepEqual(ways([[oud, lute], [lute, theorbo], [oud, theorbo], [lute, charango]], at).map(l => l.map(x => x.id).join('>')), ['oud>theorbo', 'lute>charango']); homes.set(oud, [.5, 0]); assert.deepEqual(ways([[oud, lute], [lute, charango]], at).map(([, x]) => x.id), ['charango']); assert.deepEqual(ways([], at), []);
});
test('a way starts and ends beside its two homes, and its arrow points to the second one', () => {
  const q = way([0, 0], [10, 3], 1); for (const [x, z] of q.path) assert.ok(Math.hypot(x, z) > .6 && Math.hypot(x - 10, z - 3) > .6);
  const [tip, end] = q.head[0]; assert.deepEqual(tip, q.path.at(-1)); assert.ok(Math.hypot(tip[0] - 10, tip[1] - 3) < 1.2 && Math.hypot(end[0] - 10, end[1] - 3) > Math.hypot(tip[0] - 10, tip[1] - 3)); assert.equal(way([0, 0], [1, 0], 1), null);
});
