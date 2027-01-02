import test from 'node:test'; import assert from 'node:assert/strict'; import { solve, surplus, inkMap, faults, fit, below, through } from './labels.js';
const W = 1400, H = 790, cell = 5, cols = W / cell, rows = H / cell, bounds = { l: 14, t: 14, r: W - 14, b: H - 14 };
/** A picture on white paper: filled boxes [x, y, w, h] in black. */
const picture = (...shapes) => { const rgb = new Uint8Array(cols * rows * 4).fill(255); for (const [x, y, w, h] of shapes) for (let j = y / cell | 0; j < (y + h) / cell; j++) for (let i = x / cell | 0; i < (x + w) / cell; i++) rgb.fill(0, (j * cols + i) * 4, (j * cols + i) * 4 + 3); return inkMap({ cols, rows, cell, rgb, paper: [255, 255, 255] }); };
const label = (x, y, more) => ({ targets: [{ x, y }], w: 120, h: 34, ...more });

test('labels of a crowded part stand on empty paper and do not touch', () => {
  const ink = picture([400, 200, 600, 400]), items = Array.from({ length: 14 }, (_, i) => label(440 + i % 5 * 130, 230 + (i / 5 | 0) * 150)), got = solve({ items, ink, bounds }), f = faults(got, ink);
  assert.deepEqual([f.overlaps, f.crossings, f.struck, f.onInk], [0, 0, 0, 0]); for (const g of got) assert.ok(g.box.x >= bounds.l && g.box.x + g.box.w <= bounds.r && g.box.y >= bounds.t && g.box.y + g.box.h <= bounds.b);
});
test('a thin line counts as ink', () => { const g = solve({ items: [label(700, 400)], ink: picture([690, 390, 20, 20], [715, 300, 5, 200], [500, 420, 180, 5]), bounds })[0], ink = picture([715, 300, 5, 200], [500, 420, 180, 5]); assert.ok(ink.mean(g.box) < .01); });
test('a label stays near its part when there is room', () => { const [g] = solve({ items: [label(700, 400)], ink: picture([690, 390, 20, 20]), bounds }); assert.ok(Math.hypot(g.e.x - 700, g.e.y - 400) < 45); });
test('a label with a longest line stays within it', () => { const ink = picture([500, 200, 400, 400]), long = near => { const [g] = solve({ items: [label(700, 400, { near })], ink, bounds }); return Math.hypot(g.e.x - 700, g.e.y - 400); }; assert.ok(long() > 180); assert.ok(long(100) <= 100); });
test('the nearest visible point of a wide part is used', () => { const [g] = solve({ items: [{ targets: [{ x: 700, y: 400 }, { x: 320, y: 400 }], w: 90, h: 20 }], ink: picture([300, 300, 800, 200]), bounds }); assert.equal(g.t.x, 320); });
test('labels keep clear of the panels of the page', () => { const box = { x: 720, y: 100, w: 680, h: 600 }, [g] = solve({ items: [label(705, 400, { dir: 0 })], ink: picture(), bounds, avoid: [box] }); assert.ok(g.box.x + g.box.w <= box.x); });
test('a column of parts gets a column of labels with one edge', () => { const got = solve({ items: [0, 1, 2, 3, 4].map(i => label(600 + i * 3, 200 + i * 60, { dir: Math.PI })), ink: picture([595, 180, 400, 300]), bounds }); assert.equal(new Set(got.map(g => Math.round(g.s.x))).size, 1); });
test('a slanted row of parts gets one common offset', () => { const pts = Array.from({ length: 12 }, (_, i) => ({ x: 700 - i * 38, y: 150 + i * 23 })), got = solve({ items: pts.map(p => ({ targets: [p], w: 220, h: 20, row: 'a' })), ink: picture([705, 100, 400, 500]), bounds }); const off = new Set(got.map((g, i) => `${Math.round(g.e.x - pts[i].x)},${Math.round(g.e.y - pts[i].y)}`)), f = faults(got); assert.equal(off.size, 1); assert.deepEqual([f.overlaps, f.crossings, f.struck], [0, 0, 0]); });
test('a dense row spreads like a fan, in order and without a crossing', () => { const pts = Array.from({ length: 12 }, (_, i) => ({ x: 320 - i * 15, y: 120 + i * 8 })), got = solve({ items: pts.map(p => ({ targets: [p], w: 18, h: 14, row: 'a' })), ink: picture([324, 90, 300, 300]), bounds: { l: 10, t: 10, r: 380, b: 500 } }), ys = got.map(g => g.e.y), f = faults(got); assert.deepEqual([f.overlaps, f.crossings, f.struck], [0, 0, 0]); assert.ok(ys.every((y, i) => !i || y > ys[i - 1])); });
test('a line does not run across another named part when it can go around', () => { const rgb = new Uint8Array(cols * rows * 4).fill(255), id = new Uint16Array(cols * rows), put = (x, y, w, h, n) => { for (let j = y / cell; j < (y + h) / cell; j++) for (let i = x / cell; i < (x + w) / cell; i++) id[j * cols + i] = n; }; put(690, 390, 20, 20, 1); put(720, 300, 30, 200, 2); const ink = inkMap({ cols, rows, cell, rgb, paper: [255, 255, 255], id }); ink.named = { 1: true, 2: true }; const [g] = solve({ items: [label(700, 400, { dir: 0 })], ink, bounds }); assert.ok(g.e.x < 720); });
test('a thin line inside a cell counts, and an even plate counts as paper', () => {
  const n = cols * rows, rgb = new Uint8Array(n * 4).fill(255), id = new Uint16Array(n), at = (x, y) => (y / cell | 0) * cols + (x / cell | 0), busy = i => (i % cols === 60 ? 90 : 3);
  for (let y = 200; y < 500; y += cell) for (let x = 600; x < 1000; x += cell) { const i = at(x, y); id[i] = 7; rgb.fill(200, i * 4, i * 4 + 3); }
  const calm = new Uint8Array(65537); calm[7] = 1; const box = { x: 700, y: 300, w: 120, h: 20 }, plain = inkMap({ cols, rows, cell, rgb, paper: [255, 255, 255], id, busy }), even = inkMap({ cols, rows, cell, rgb, paper: [255, 255, 255], id, busy, calm });
  assert.ok(plain.mean(box) > .1); assert.equal(even.mean(box), 0); assert.ok(even.mean({ x: 290, y: 300, w: 30, h: 20 }) > .05); assert.equal(even.mean({ x: 100, y: 300, w: 60, h: 20 }), 0);
});
test('an empty shape is no free paper: a name does not lie on somebody who rests', () => {
  const n = cols * rows, rgb = new Uint8Array(n * 4).fill(255), id = new Uint16Array(n); for (let y = 200; y < 500; y += cell) for (let x = 600; x < 1000; x += cell) id[(y / cell | 0) * cols + (x / cell | 0)] = 7;
  const bare = new Uint8Array(65537); bare[7] = 1; const box = { x: 700, y: 300, w: 120, h: 20 }, map = { cols, rows, cell, rgb, paper: [255, 255, 255], id }; assert.equal(inkMap(map).mean(box), 0); assert.ok(inkMap({ ...map, bare }).mean(box) > .3); assert.equal(inkMap({ ...map, bare }).mean({ x: 100, y: 300, w: 60, h: 20 }), 0);
});
test('a line goes around a word of the drawing', () => {
  const n = cols * rows, rgb = new Uint8Array(n * 4).fill(255), word = new Uint8Array(n); for (let y = 330; y < 360; y += cell) for (let x = 560; x < 840; x += cell) word[(y / cell) * cols + x / cell] = 1;
  const ink = inkMap({ cols, rows, cell, rgb, paper: [255, 255, 255], word }); ink.word = word; const [g] = solve({ items: [label(700, 400)], ink, bounds }); assert.ok(!through(g.t, g.e, { x: 560, y: 330, w: 280, h: 30 })); assert.ok(!(g.box.y < 360 && g.box.y + g.box.h > 330 && g.box.x < 840 && g.box.x + g.box.w > 560));
});
test('a label that finds only names around it costs so much that the page leaves it out', () => {
  const n = cols * rows, names = rowsOf => { const word = new Uint8Array(n); for (let y = 0; y < rows; y += rowsOf) word.fill(1, y * cols, (y + 1) * cols); const ink = inkMap({ cols, rows, cell, rgb: new Uint8Array(n * 4).fill(255), paper: [255, 255, 255] }); ink.word = word; return solve({ items: [{ targets: [{ x: 700, y: 400 }], w: 60, h: 14 }], ink, bounds })[0].cost; };
  assert.ok(names(1) > 1200, 'names on the whole picture'); assert.ok(names(12) < 200, 'there is room between the lines');
});
test('a text finds a free place inside its own country, near the middle', () => {
  const n = cols * rows, id = new Uint16Array(n), shut = new Uint8Array(n), put = (m, x, y, w, h, v) => { for (let j = y / cell; j < (y + h) / cell; j++) for (let i = x / cell; i < (x + w) / cell; i++) m[j * cols + i] = v; }, ink = { cols, rows, cell, id }, on = (p, w, h, v) => { for (let y = p.y - h / 2; y <= p.y + h / 2; y += 2) for (let x = p.x - w / 2; x <= p.x + w / 2; x += 2) if (id[Math.floor(y / cell) * cols + Math.floor(x / cell)] !== v) return false; return true; };
  put(id, 300, 200, 400, 200, 7); put(id, 450, 250, 100, 100, 9); const p = fit(ink, 7, 90, 36, { x: 500, y: 300 }); assert.ok(on(p, 90, 36, 7), 'not on the country inside'); assert.ok(Math.hypot(p.x - 500, p.y - 300) < 110);
  assert.equal(fit(ink, 9, 120, 36, { x: 500, y: 300 }), null, 'too small'); assert.equal(fit(ink, 5, 10, 10, { x: 0, y: 0 }), null, 'not in the picture'); put(shut, 300, 200, 400, 200, 1); assert.equal(fit(ink, 7, 90, 36, { x: 500, y: 300 }, shut), null, 'behind a panel');
});
test('a name stands right under its figure when the place there is free, and the other labels go around it', () => {
  const at = { x: 700, y: 400 }, ink = picture([690, 300, 20, 100]), p = below(ink, at, 100, 14, bounds); assert.ok(p.x === 700 && p.y - 7 > at.y && p.y < at.y + 20);
  const aside = below(picture([720, 400, 60, 40]), at, 100, 14, bounds); assert.ok(aside.x < 700 && aside.x > 650, 'a player stands on one side');
  assert.equal(below(picture([500, 400, 400, 40]), at, 100, 14, bounds), null, 'players all around'); assert.equal(below(ink, { x: 700, y: H - 20 }, 100, 14, bounds), null, 'the edge of the picture'); assert.equal(below(ink, at, 100, 14, bounds, [{ x: 600, y: 410, w: 200, h: 30 }]), null, 'a button');
  const set = solve({ items: [label(700, 400, { w: 100, h: 14, spot: p, firm: true }), label(700, 380, { dir: Math.PI / 2 })], ink, bounds }); assert.ok(set[0].flat); assert.deepEqual([faults(set).overlaps, faults(set).struck], [0, 0]);
});
test('a text without a place on its country does not stand on another one', () => {
  const ink = picture(), land = { x: 500, y: 200, w: 400, h: 400 }, bar = q => q.x < land.x + land.w && q.x + q.w > land.x && q.y < land.y + land.h && q.y + q.h > land.y, [g] = solve({ items: [label(700, 400, { bar })], ink, bounds }); assert.ok(!bar(g.box)); assert.ok(g.cost < 1200);
  const [f] = solve({ items: [label(700, 400, { bar, spot: { x: 690, y: 380 } })], ink, bounds }); assert.ok(f.flat); assert.deepEqual([f.box.x, f.box.y], [630, 363]);
});
test('through finds a line across a box', () => { const q = { x: 10, y: 10, w: 10, h: 10 }; assert.ok(through({ x: 0, y: 0 }, { x: 30, y: 30 }, q)); assert.ok(!through({ x: 0, y: 0 }, { x: 30, y: 5 }, q)); assert.ok(through({ x: 0, y: 8 }, { x: 30, y: 8 }, q, 3)); });
test('no line goes through the words of another name: one of the two goes, and a main name stays', () => {
  const at = (t, e, x, cost) => ({ t, e, box: { x, y: e.y - 10, w: 80, h: 20 }, cost }), flutes = at({ x: 400, y: 104 }, { x: 110, y: 100 }, 20, 740), main = at({ x: 330, y: 150 }, { x: 260, y: 100 }, 170, 780), far = at({ x: 400, y: 300 }, { x: 420, y: 300 }, 430, 20), set = [flutes, main, far], left = keep => { const rest = [...set]; for (let out; (out = surplus(rest, j => rest[j] === keep)).length;) rest.splice(out[0].j, 1); return rest; };
  assert.deepEqual(left(main), [main, far]); assert.deepEqual(left(), [flutes, far]); // without a main name the dearer one goes
  const full = { ...far, cost: 1300 }; assert.equal(surplus([flutes, main, full])[0].j, 2, 'first the one that has no room'); assert.equal(surplus([flutes, main, full], j => j === 2)[0].j, 1, 'but not a main name');
});
test('twenty labels take far less than a second', () => { // about 60 ms on a quiet computer; the wide limit keeps a busy one from failing
  const ink = picture([300, 150, 800, 500]), items = Array.from({ length: 20 }, (_, i) => label(330 + i * 97 % 740, 180 + i * 61 % 440)), ms = [1, 2, 3].map(() => { const t = process.cpuUsage(); solve({ items, ink, bounds }); return process.cpuUsage(t).user / 1000; });
  assert.ok(Math.min(...ms) < 1000, `${ms.map(Math.round)} ms`);
});
