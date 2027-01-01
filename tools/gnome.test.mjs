// The hands and the hat of the MetroGnome with their true shapes, in all that he does: the very tip of the hat hangs and comes last, and nothing of it and nothing of his left hand goes where there is something already. tools/limbs.mjs does the same for his bones.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { kit } from './crowd.mjs';
const load = f => import(`../src/${f}.js`), { gnome } = await load('instruments/build/gnome'), { GRIP, left, grip } = await load('instruments/build/hands'), { hat } = await load('instruments/build/hat'), A = await load('core/acting'), B = await load('core/beat'), { BATON, BODY, HEEL } = await load('core/arm'), { hang } = await load('core/beard'), { offered, telling } = await load('scenes/practice/acts'), { BPM, SCENES, course, score } = await load('scenes/practice/tale'), { parse } = await load('core/score'), { placesOf } = await load('sound/places'); // after crowd.mjs, which tells node where three.js is
const { T } = kit, V = (...a) => new T.Vector3(...a), read = f => fs.readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'), still = p => A.fields(p, B.REST), mm = v => `${(1000 * v).toFixed(0)} mm`;

// ---- where his parts are ----
const man = gnome(kit, { box: false }), [, , cap, staff, , torso] = man.moves, trunk = torso.children[0], hand = trunk.children.at(-1), head = trunk.children.map(o => o.children[0]).find(o => o?.children.includes(cap)), cloth = cap.children[0].children[0] ?? cap.children[0], [felt, tip] = hat(), ROUND = felt.rows[0].length, FOLD = felt.rows.length;
/** The middle of ring i of the cloth, in the frame of the hat, and how wide it is. The first ring is inside, and the fold of the tip begins after FOLD of them. */
const middle = i => { const p = cloth.geometry.attributes.position, c = V(), v = V(), from = i * ROUND; for (let j = 0; j < ROUND; j++) c.add(v.fromBufferAttribute(p, from + j)); c.divideScalar(ROUND); let wide = 0; for (let j = 0; j < ROUND; j++) wide += v.fromBufferAttribute(p, from + j).distanceTo(c) / ROUND; return { c, wide }; };
const SEAM = FOLD, END = FOLD + tip.rows.length - 1, put = q => { man.pose(q); man.node.updateMatrixWorld(true); }, place = i => middle(i).c.applyMatrix4(cloth.matrixWorld);
/** How far a place is from a straight line from a to b, and how far along. */
const beside = (v, a, b) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, v.clone().sub(a).dot(d) / d.lengthSq())); return [v.distanceTo(d.multiplyScalar(t).add(a)), t]; };
const waist = y => { const i = BODY.findIndex((b, i) => i > 1 && b[1] >= y), [[a, p], [b, q]] = [BODY[i - 1], BODY[i]]; return a + (b - a) * (y - p) / (q - p) - .014; }; // his coat, as build/gnome.js cuts it

// ---- what he does ----
const room = (bpm, meter = '4/4', bars = 9) => { const n = B.meterOf(meter).beats.length, out = []; let t = 0; for (let i = 0; i < bars * n; i++) { const b = B.beatAt({ ...B.SETUP, meter, bpm }, Math.floor(i / n), i % n); out.push({ ...b, t, end: t += b.usual }); } return out; }, at = (beats, t, play = A.act) => { const p = B.pose(beats, t); return A.fields(play(p.beats ?? beats, p.i, p.f, p.at.slice(2)), p.at); };
const tale = () => { const way = course(), one = 60 / BPM; let bars = 0; for (const s of SCENES.slice(0, -1)) way.go(bars += s.bars.length); const beats = Array.from({ length: 4 * bars + 24 }, (_, i) => { const b = B.beatAt({ ...B.SETUP, bpm: BPM, score: (bar, k) => { const { scene, n } = way.at(bar); return score(scene, n, k); } }, i >> 2, i % 4); return { ...b, t: i * one, end: (i + 1) * one, n: i }; }), play = telling(way); return { end: beats.length - 1, at: x => at(beats, x * one, play) }; };
/** look(say, pose, stroke) for some thousand poses. stroke: his hand is in his beard. */
function each(look) {
  for (const e of JSON.parse(read('ensembles.json')).items.filter(e => e.piece?.score)) { const s = parse(read(`scores/${e.piece.score}.abc`)), of = placesOf(s.voices, e), beats = A.learn(B.follow(s), s.events, v => Math.max(-1, Math.min(1, of.of(v).pan / .62))); beats.forEach((b, i) => { for (const f of i % 2 ? [] : [0, .5]) look(`${e.piece.score}, beat ${i + 1}`, at(beats, b.t + f * (b.end - b.t))); }); }
  for (const bpm of [40, 100, 200]) { const beats = room(bpm); for (let t = -beats[0].usual; t < beats.at(-1).end; t += beats[0].usual / 5) look(`a metronome at ${bpm}, ${t.toFixed(1)} s`, at(beats, t)); }
  for (let t = 0; t < 30; t += .1) look(`waiting, ${t.toFixed(1)} s`, still(A.wait(t, false, Infinity)), t % 23 > 6 && t % 23 < 10); for (let t = 0; t < 12; t += .3) look(`after the tale, ${t.toFixed(1)} s`, A.fields(offered(t), B.REST));
  for (const turns of [false, true]) for (let t = 0; t < A.BOW(turns); t += .04) look(`the bow, ${t.toFixed(2)} s`, still(A.bow(t, turns)), t > .6 && t < 3); const { at: told, end } = tale(); for (let x = 0; x < end; x += .2) look(`the tale, beat ${x.toFixed(1)}`, told(x));
}

test('the very tip of his hat hangs down, lies never in the cloth below it, and keeps away from his face, his staff and the ground, whatever he does', () => {
  const { min, max } = cloth.geometry.boundingBox, lowest = min.toArray(), highest = max.toArray(); let count = 0; each((say, q) => {
    put(q); count++; const line = Array.from({ length: FOLD - 3 }, (_, i) => middle(i + 1)), seam = place(SEAM), end = place(END), lean = end.clone().sub(seam).angleTo(V(0, -1, 0)) * 180 / Math.PI; assert.ok(lean < 80, `${say}: the tip stands ${lean.toFixed(0)} degrees away from the ground`);
    for (let i = SEAM + 3; i <= END; i++) { const { c } = middle(i); line.slice(1).forEach((b, k) => { const a = line[k], [far, t] = beside(c, a.c, b.c); assert.ok(far > a.wide + t * (b.wide - a.wide) - .004, `${say}: the tip is in the hat, ${mm(far - a.wide)}`); }); }
    assert.ok(beside(end, staff.localToWorld(V(0, -HEEL, GRIP)), staff.localToWorld(V(0, BATON, 0)))[0] > .3, `${say}: the tip at the staff`); assert.ok(end.y > .1, `${say}: the tip on the ground`);
    cloth.geometry.attributes.position.array.forEach((v, i) => assert.ok(v > lowest[i % 3] && v < highest[i % 3], `${say}: the cloth leaves the place that is drawn again`));
    if (!q.hat) { const { y } = head.worldToLocal(end.clone()); assert.ok(y > .72, `${say}: the tip before his face, ${mm(y)}`); }
  }); assert.ok(count > 2300, `${count} poses`);
});
test('his head leads, the point of the hat follows, and the tip that hangs there comes last, to the side and to the front, slow and fast', () => {
  for (const bpm of [60, 90, 120, 160]) {
    const beats = room(bpm), N = 400, bars = 8 * beats[0].usual, way = Array.from({ length: N }, (_, i) => { put(at(beats, bars / 2 + i * bars / N)); return [head.localToWorld(V(0, .69, 0)), place(SEAM), place(END)]; });
    /** So many milliseconds after his head this part is where the head was. */
    const late = (part, axis) => { const list = k => { const l = way.map(w => w[k][axis]), m = l.reduce((a, b) => a + b) / N; return l.map(v => v - m); }, a = list(0), b = list(part); let best = [0, -9]; for (let k = -80; k < 80; k++) { const fit = a.reduce((s, v, i) => s + v * b[(i + k + N) % N], 0); if (fit > best[1]) best = [k, fit]; } return 1000 * best[0] * bars / N; };
    for (const axis of ['x', 'z']) { const [point, end] = [late(1, axis), late(2, axis)]; assert.ok(point > 5 && end > point + 10 && end < 200, `${bpm}, ${axis}: the point comes ${point.toFixed(0)} ms after his head, and the tip ${end.toFixed(0)} ms`); }
  }
});
test('the tip never jumps: it goes at most as fast as his hand with the hat', () => {
  const { at: told, end } = tale(), one = 60 / BPM, beats = room(200); for (const [say, f, to] of [['he waits', t => still(A.wait(t, false, Infinity)), 30], ['he bows', t => still(A.bow(t)), A.BOW()], ['he turns and bows', t => still(A.bow(t, true)), A.BOW(true)], ['the tale', t => told(t / one), end * one], ['at 200', t => at(beats, t), beats.at(-1).end]]) { let was = null, fast = null; for (let t = 0; t < to; t += .04) { put(f(t)); const now = place(END); if (was) { const v = now.clone().sub(was).divideScalar(.04); assert.ok(v.length() < 2.9, `${say}, ${t.toFixed(1)} s: ${v.length().toFixed(1)} m/s`); if (fast) assert.ok(v.distanceTo(fast) / .04 < 60, `${say}, ${t.toFixed(1)} s: it jerks`); fast = v; } was = now; } }
});
test('when his hat jumps for joy, the tip lifts while the hat falls, and all lies as before in the end', () => {
  put(still(A.STILL)); const rest = [place(SEAM), place(END)], hang = () => place(SEAM).y - place(END).y; let least = 9, high = 0, goes = true; for (let t = 0; goes; t += .02) { goes = man.jump(t); man.node.updateMatrixWorld(true); if (place(SEAM).y - rest[0].y > high) high = place(SEAM).y - rest[0].y; least = Math.min(least, hang()); assert.ok(t < 1.2, 'it comes to an end'); }
  assert.ok(high > .15 && least < .75 * (rest[0].y - rest[1].y) && least > .02, `${mm(high)} high, and the tip hangs ${mm(least)}`); assert.ok(place(SEAM).distanceTo(rest[0]) < 1e-3 && place(END).distanceTo(rest[1]) < 2e-3);
});
test('his left hand goes through nothing: not through his coat, his head or his beard', () => {
  each((say, q, stroke) => {
    put(q); const to = trunk.matrixWorld.clone().invert(), p = hand.geometry.attributes.position, at = V(), skull = trunk.worldToLocal(head.localToWorld(V(0, .55, .006))), chin = trunk.worldToLocal(head.localToWorld(V(0, .47, .12))), locks = stroke ? [] : hang(q.beard, [chin.x, chin.y - .47, chin.z - .12]).flat(); to.multiply(hand.matrixWorld);
    for (let i = 0; i < p.count; i += 3) { at.fromBufferAttribute(p, i).applyMatrix4(to); if (at.y > .13 && at.y < .44) assert.ok(Math.hypot(at.x, at.z) > waist(at.y) - .003, `${say}: in the coat, ${mm(Math.hypot(at.x, at.z) - waist(at.y))}`); assert.ok(at.distanceTo(skull) > .142, `${say}: in the head`); for (const [x, y, z, half] of locks) assert.ok(Math.hypot(at.x - x, at.y - y, at.z - z) > .5 * half, `${say}: in the beard`); }
  });
});
test('each hand is one body whose skin looks out, with a thumb on the right side, and his fist closes around the wood', () => {
  for (const [say, parts] of [['the fist', grip()], ...[[1, 1], [0, 0], [0, 1], [0, -1], [.6, -.7]].map(a => [`open ${a}`, left(...a)])]) { assert.equal(parts.length, 6, `${say}: a palm, four fingers and a thumb`); for (const rings of parts.slice(1)) { let out = 0, all = 0; for (const r of rings.slice(0, -2)) { const c = [0, 1, 2].map(k => r.reduce((s, [p]) => s + p[k], 0) / r.length); for (const [p, n] of r) { all++; if (n.reduce((s, v, k) => s + v * (p[k] - c[k]), 0) > 0) out++; assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6 && p.every(Number.isFinite), say); } } assert.ok(out === all, `${say}: ${all - out} of ${all} look in`); } }
  const tipOf = rings => rings.at(-1)[0][0], open = left(1, 1).slice(1).map(tipOf), shut = left(0, 0).slice(1).map(tipOf); assert.ok(open.slice(0, 4).every(([, y]) => y > .075) && shut.slice(0, 4).every(([, y, z]) => y < .01 && z > 0), 'the fingers open and close to the palm'); assert.ok(open[4][0] < -.06, 'with the palm to the front and the fingers up, the thumb of a left hand is at his right'); assert.ok(left(0, 1).slice(1).map(tipOf)[0][1] > .08 && left(0, 1).slice(1).map(tipOf)[1][1] < .01, 'the first finger points alone');
  for (const q of ['hip', 'open', 'loud']) { put(still(A.pose({}, A.HANDS[q]))); for (const o of [hand, man.moves[4], cloth]) { const { position: p, normal: n } = o.geometry.attributes, { array: ix } = o.geometry.index; let out = 0, all = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => V().fromBufferAttribute(p, ix[i + k])), face = b.sub(a).cross(c.sub(a)); if (face.length() < 1e-9) continue; all++; if (face.dot(V().fromBufferAttribute(n, ix[i])) > 0) out++; } assert.ok(out > .9 * all, `${q}: ${all - out} of ${all} faces look in, and the engine would draw them in the dark`); } }
  for (const rings of grip().slice(1, 5)) { let around = 0, was = null; for (const r of rings.slice(0, -2)) { const c = [0, 2].map(k => r.reduce((s, [p]) => s + p[k], 0) / r.length), a = Math.atan2(c[0], c[1] - GRIP); assert.ok(Math.abs(Math.hypot(c[0], c[1] - GRIP) - .026) < .003); if (was !== null) around += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))); was = a; } assert.ok(around > 3.6, `a finger goes ${(around * 180 / Math.PI).toFixed(0)} degrees around the wood`); }
});
