// node --test src/scenes/practice/acts.test.mjs   How he plays the tale, whoever goes on and whenever.
import test from 'node:test'; import assert from 'node:assert/strict';
import { K, STILL, fields, wait } from '../../core/acting.js'; import { BATON, armAt, grounded, swung } from '../../core/arm.js'; import { REST, SETUP, beatAt, pose } from '../../core/beat.js'; import { mime } from '../../core/mime.js'; import { calm, less, long, rooms } from '../../../tools/limbs.mjs';
import { offered, still, telling } from './acts.js'; import { BPM, SCENES, course, score } from './tale.js';
const BEAT = 60 / BPM, LAST = SCENES.length - 1;
/** The tale as a list of beats for pose(). touches: the beats since the start at which the visitor says "Go on". Returns at(x): his pose x beats after the start. */
function played(touches, bars = 60) {
  const way = course(); for (const x of touches) way.go(Math.floor(x / 4 + .1) + 1); const beats = Array.from({ length: 4 * bars }, (_, i) => { const b = beatAt({ ...SETUP, bpm: BPM, score: (bar, k) => { const at = way.at(bar); return score(at.scene, at.n, k); } }, i >> 2, i % 4); return { ...b, t: i * BEAT, end: (i + 1) * BEAT, n: i }; }), play = telling(way, touches);
  const at = x => { const p = pose(beats, x * BEAT); return fields(play(p.beats, p.i, p.f, p.at.slice(2)), p.at); }; return { at, beats, play, way, end: 4 * Array.from({ length: bars }, (_, i) => i).findLast(i => way.at(i).scene <= LAST && !(way.at(i).scene === LAST && way.at(i).n >= SCENES[LAST].bars.length)) + 4 };
}
/** Somebody who goes on in each last bar, somebody who stays for a while, somebody who hurries, and some who touch whenever they like. */
let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647, VISITORS = { 'who waits': (() => { let n = 0; return SCENES.slice(0, -1).map(s => 4 * (n += s.bars.length) - 2.3); })(), 'who stays': (() => { let n = 0; return SCENES.slice(0, -1).map(s => 4 * (n += s.bars.length + 3) - 2.3); })(), 'who hurries': Array.from({ length: 9 }, (_, i) => .7 + 4.1 * i), ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => { let x = 0; return [`somebody, ${n}`, SCENES.map(() => (x += 1 + 11 * dice()))]; })) };

test('the same moment gives the same pose, in whatever order one asks', () => { const { at, end } = played(VISITORS['who waits']), times = Array.from({ length: 90 }, (_, i) => i * end / 90), one = times.map(at); assert.deepEqual(times.toReversed().map(played(VISITORS['who waits']).at).toReversed(), one); });
test('nothing of him jumps or hurries, and nothing goes through anything, whenever the visitor goes on', () => {
  const { look, check } = rooms(); for (const [who, touches] of Object.entries(VISITORS)) { const { at, end } = played(touches), f = t => at(t / BEAT); calm(who, f, 0, end * BEAT); for (let x = 0; x < end; x += .11) look(`${who}, beat ${x.toFixed(1)}`, at(x)); } for (let t = 0; t < 30; t += .2) look(`at the end, ${t.toFixed(1)} s`, fields(offered(t), REST)); SCENES.forEach((_, i) => look(`the picture ${i + 1}`, still(i))); check();
});
test('the staff meets each beat exactly, with the one end or with the other, and he stands on the ground then', () => {
  for (const [who, touches] of Object.entries(VISITORS)) { const { at, way, end } = played(touches); for (let x = 1; x < end; x++) { const q = at(x), { tip } = armAt(q.place, q.lead), now = way.at(x >> 2); assert.equal(q.hop, 0, `${who}, beat ${x}: he is in the air`); assert.equal(q.stand, 0); if (now.scene === LAST ? 4 * now.n + x % 4 > 20 /* he holds it out */ : !now.scene && !now.n /* he weighs it */) continue; assert.ok(q.flip === 0 || q.flip === 1, `${who}, beat ${x}: the staff is turned by ${q.flip}`); const s = swung(grounded(armAt(q.place, q.lead), 0), q.flip), front = q.flip ? s.hand.map((v, i) => v - (long(less(tip, s.hand))) * s.wood[i]) : s.tip; assert.ok(long(less(front, tip)) < 1e-9, `${who}, beat ${x}: beside the beat`); } }
});
test('he turns the staff round in his hand without a jump, and its two ends keep their distance', () => {
  for (const place of [[0, 0], [.1, .6], [-.4, .2], [.5, .3]]) { let was = null; for (let i = 0; i <= 100; i++) { const q = swung(grounded(armAt(place), 0), i / 100); assert.ok(Math.abs(long(q.wood) - 1) < 1e-9 && Math.abs(long(less(q.tip, q.hand)) - BATON) < 1e-9); if (was) for (const [k, most] of [['hand', .03], ['elbow', .03], ['wood', .09]]) assert.ok(long(less(q[k], was[k])) < most, `${place}, ${i / 100}: ${k}`); was = q; } }
});
test('who stays in the first scene sees him listen each time the hill knocks', () => {
  const { at, way } = played(VISITORS['who stays']), hand = x => Object.values(at(x).left).flat().slice(0, 3), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), ear = hand(14.4); let heard = 0;
  for (let bar = 4; way.at(bar).scene === 0; bar++, heard++) { assert.ok(far(hand(4 * bar + 2.4), ear) < .02, `bar ${bar}: his hand is at his ear`); assert.ok(far(hand(4 * bar + .2), ear) > .1, `bar ${bar}: and not when he knocks`); } assert.ok(heard > 1);
});
test('at the end he holds the staff out from his last pose on, and a picture that stands still has him with both feet on the ground', () => {
  const { at, end } = played(VISITORS['who waits']), a = at(end - .01), b = fields(offered(0), REST); for (const k of ['sink', 'turn', 'flip', 'stand']) assert.ok(Math.abs(a[k] - b[k]) < .03, `${k}: ${a[k]} and ${b[k]}`); assert.ok(offered(99).every((v, i) => Math.abs(v - wait(99, true)[i]) < 9) && offered(2)[K.flip] !== STILL[K.flip]);
  SCENES.forEach((_, i) => { const q = still(i); if (i !== 3 /* there he hops, and the picture shows it */) assert.equal(q.hop, 0); assert.ok(q.eyes[0] < .2 || i === 6, 'he looks at somebody'); });
});
test('he goes softly from scene to scene also when somebody begins one again, when the tale is over, and when the visitor takes the staff', () => {
  const { beats, play, end } = played(VISITORS['who waits']), real = performance.now; let ms = 0; performance.now = () => ms;
  try {
    let shown = null, t = 0; const he = mime({ eng: { stir() {} } }, { fine: 1, node: { matrixWorld: { getMaxScaleOnAxis: () => 1 } }, pose(p) { shown = { ...shown, ...p }; }, moves: [], feet: [] }), z = end * BEAT, parts = [[2, null, wait], [6, 0], [3, null, wait], [5, 20 * BEAT], [1.5, null, wait], [6, z - 6], [5, null, offered], [4, null, wait], [3, 0]];
    let k = 0, t0 = 0; calm('the whole visit', () => { ms += 40; t += .04; if (t > t0 + parts[k][0] && parts[k + 1]) { t0 = t; k++; } const [, from, rest] = parts[k]; he.tick(from === null ? null : pose(beats, from + t - t0), { play, rest }); return shown; }, 0, parts.reduce((a, [sec]) => a + sec, 0)); assert.equal(k, parts.length - 1);
  } finally { performance.now = real; }
});
