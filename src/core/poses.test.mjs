import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { between, faults, low, places, spot, state } from './figure.js'; import { EXERCISES, mirror, playing } from './poses.js';
const body = JSON.parse(fs.readFileSync(new URL('../../data/play/body.json', import.meta.url)));

test('each exercise of the text has poses, and no poses are without a text', () => assert.deepEqual(Object.keys(EXERCISES).sort(), body.exercises.map(e => e.id).sort()));
for (const [id, { steps }] of Object.entries(EXERCISES)) test(`${id}: the joints stay inside their limits, nothing goes through the floor or another part, and also not on the way`, () => {
  const all = steps.map(([p]) => state(p)); all.forEach((s, i) => { assert.deepEqual(faults(s), [], `pose ${i + 1}`); const next = all[(i + 1) % all.length]; for (let k = 1; k < 10; k++) assert.deepEqual(faults(between(s, next, k / 10)), [], `from pose ${i + 1} to the next one, ${k} of 10`); });
});
test('the figure shows what the words say', () => {
  const at = (id, i, name) => spot(state(EXERCISES[id].steps[i][0]), name), of = (id, i, part) => places(state(EXERCISES[id].steps[i][0]))[part].p;
  const [chin, tall] = [0, 1].map(i => at('chin-back', i, 'mouth')); assert.ok(tall[2] < chin[2] - .03 && Math.abs(tall[1] - chin[1]) < .05, 'the chin slides back and does not go down');
  const [low, lift] = [0, 1].map(i => at('shoulder-rolls', i, 'shoulders')[1]); assert.ok(lift > low + .04);
  for (const n of ['left-arm', 'left-thigh', 'left-foot']) { const p = of('plank', 2, 'left-arm'), q = of('plank', 2, 'left-foot'), m = of('plank', 2, n), t = (m[2] - p[2]) / (q[2] - p[2]); assert.ok(Math.abs(m[1] - (p[1] + (q[1] - p[1]) * t)) < .03, `${n} is in one line from the shoulders to the heels`); }
  const bird = ['right-hand', 'chest', 'left-foot'].map(n => of('bird-dog', 2, n)[1]); assert.ok(Math.max(...bird) - Math.min(...bird) < .12, 'the arm and the leg are level with the back');
  assert.ok(of('bridge', 1, 'hips')[1] > of('bridge', 0, 'hips')[1] + .15); const [down, up] = [0, 1].map(i => of('side-raise', i, 'left-hand')), s = of('side-raise', 1, 'left-arm'); assert.ok(up[1] < s[1] + .02 && up[1] > s[1] - .06 && down[1] < s[1] - .4, 'the arms stop at the height of the shoulders');
});
test('who lies down lies on the floor, and nobody copies a head that hangs in the air', () => {
  const over = (id, i, part) => low(state(EXERCISES[id].steps[i][0]), n => n !== part); for (const id of ['neck-nod', 'low-breath', 'bridge']) for (const part of ['head', 'chest', 'hips']) assert.ok(over(id, 0, part) < .015, `${id}: the ${part}`);
  assert.ok(over('neck-nod', 1, 'head') < .015, 'a nod does not lift the head'); assert.ok(over('side-leg-lift', 0, 'right-forearm') < .015 && over('side-leg-lift', 0, 'hips') < .03);
});
test('no knee comes near the height of the hip in the easy march', () => { for (const [p] of EXERCISES.march.steps) { const now = places(state(p)); for (const k of ['left-shin', 'right-shin']) assert.ok(now[k].p[1] < now.hips.p[1] - .1); } });
test('the other side is a mirror picture', () => { const p = EXERCISES['side-bend'].steps[1][0], a = places(state(p)), b = places(state(mirror(p))); for (const n of ['hand', 'forearm', 'thigh', 'foot']) for (const [x, y] of [['left', 'right'], ['right', 'left']]) { const l = a[`${x}-${n}`].p, r = b[`${y}-${n}`].p; assert.ok(Math.hypot(l[0] + r[0], l[1] - r[1], l[2] - r[2]) < 1e-6, n); } });

const violin = { id: 'violin', group: 'bowed', section: 'strings' }, HOLD = { how: 'stand', at: [0, 1.4, .1], hands: [[-.3, 1.4, .3], [.25, 1.35, .35]], elbows: [[-1, -.7, .1], [.1, -1, .1]] }; // the form of `hold` in src/instruments/small/
test('the hands go to the instrument, also when the player sits', () => { for (const how of [undefined, 'sit']) { const { pose, by, seat } = playing(violin, HOLD, how), s = state(pose); assert.deepEqual(faults(s, { touch: .02 }), []); assert.equal(seat, how === 'sit'); for (const [i, n] of ['right-hand', 'left-hand'].entries()) { const p = spot(s, n), want = HOLD.hands[i].map((v, k) => v + by[k]); assert.ok(Math.hypot(...p.map((v, k) => v - want[k])) < .03, `${n} ${how}`); } } });
test('a hand never turns further than a person can', () => { const { pose } = playing(violin, { ...HOLD, elbows: [[-1, 1, -1], [1, 1, -1]] }); assert.deepEqual(faults(state(pose), { touch: .05, deep: .05 }), []); });
test('the legs of a player on the floor cross without a lift of the hips', () => { const s = state(playing({ id: 'sitar', section: 'strings', group: 'plucked' }, { how: 'sit', at: [0, .6, .2], hands: [[-.106, .807, .368], [.296, 1.1, .303]] }, 'floor').pose); assert.deepEqual(faults(s, { deep: .012, touch: .02 }), []); assert.ok(places(s).hips.p[1] < .13); });
test('an instrument without a player has a figure beside it that stands', () => { const { pose, seat } = playing({ id: 'church-bell', section: 'percussion' }, { how: 'none' }); assert.equal(seat, false); assert.deepEqual(faults(state(pose)), []); });
