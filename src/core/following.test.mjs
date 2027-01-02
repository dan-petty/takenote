// node --test src/core/following.test.mjs   A hand leads the players through real scores: exact, trembling, too late, too often, or not at all. And a finger taps on glass, as people do: less evenly, and with bold changes.
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { FAST, Players, SLOW, leadOf, placeOf, secondOf, written } from './following.js';
const { parse } = await import('./score.js'), read = id => parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8')), ids = JSON.parse(fs.readFileSync(new URL('../../data/ensembles.json', import.meta.url), 'utf8')).items.map(e => e.piece?.score).filter(Boolean), dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647, near = (a, b, d) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`), rms = l => Math.sqrt(l.reduce((s, v) => s + v * v, 0) / l.length);
const startsOf = (s, beats) => [...new Set(s.events.map(e => placeOf(beats, e.start)))].sort((a, b) => a - b);
/**
 * Plays a score with a hand. tempo(i): of beat i, as a part of that of the score. shake: seconds by which a beat is early or late. bends: how much of what he hears the visitor follows, 0 to 1. late: seconds of the headphones. miss, twice: beats that do not come, or come twice. extra: { i: f }, one more beat when the part f of beat i has gone. pause: { i: seconds more }. ends: the beat that never comes.
 * The page knows a beat .05 s after it, and what sounds is final .33 s before its time: see sound/led.js.
 */
function lead(score, { tempo = () => 1, shake = 0, bends = 0, late = .02, miss = [], twice = [], extra = {}, pause = {}, ends = Infinity, seed = 5 } = {}) {
  const beats = written(score), who = new Players(beats, startsOf(score, beats)), r = dice(seed), KNOWN = .05, AHEAD = .25, PIECE = .08, due = [], off = [], log = []; let i = -who.lead, next = .5, done = 0, t = 0; who.far = late + AHEAD + PIECE + KNOWN;
  for (const most = Math.max(90, 1.3 * beats.at(-1).end); t < most && who.p < who.n; t += .01) {
    for (; done < t + AHEAD; done += PIECE) who.advance(done, done + PIECE);
    if (t >= next && i <= who.n && i < ends) { const at = next + shake * (r() + r() + r() - 1.5) * 2; if (!miss.includes(i)) due.push([at + KNOWN, at - late, i]); if (twice.includes(i)) due.push([at + .17, at + .12 - late, null]); if (extra[i]) { const e = at + extra[i] * who.usual(i) / tempo(i); due.push([e + KNOWN, e - late, null]); } const wrong = i > 0 ? (who.at(next - late) - i) * who.usual(i) / who.q : 0; next += who.usual(i) / tempo(i) - (Math.abs(wrong) < .3 ? bends * wrong : 0) + (pause[i] || 0); i++; }
    while (due.length && due[0][0] <= t) { const [, at, mine] = due.shift(), b = who.beat(at); log.push({ mine, is: b?.i ?? null, at, before: b?.before }); if (b?.i >= 0) off.push({ i: b.i, sec: b.early * who.usual(b.i) / who.q }); }
  } return { who, beats, off, log, t };
}
const late = o => o.off.map(x => x.sec);

test('each piece has beats without a gap, and a place in beats comes back to its second', () => {
  for (const id of ids) { const s = read(id), b = written(s); for (let i = 1; i < b.length; i++) near(b[i].t, b[i - 1].end, 1e-6); for (const x of b) { assert.ok(x.end > x.t && x.usual > 0 && x.loud > 0, id); if (!x.hold) near(x.usual, x.end - x.t, 1e-9); } for (const e of s.events) near(secondOf(b, placeOf(b, e.start)), e.start, 1e-3); assert.ok(leadOf(b) >= 3 && (leadOf(b) - b[0].k) % b[0].of === 0, id); }
});
test('a hold stands before the beat in which the hand moves on, and no note begins between them', () => {
  const s = read('vienna-1781'), b = written(s), holds = b.map((x, i) => (x.hold ? i : -1)).filter(i => i >= 0); assert.equal(holds.length, 2); for (const i of holds) { assert.ok(b[i + 1].lift); near(b[i + 1].usual, b[i + 2].usual, .01); assert.ok(!s.events.some(e => e.start > b[i].t + .01 && e.start < b[i + 1].t)); }
  assert.ok(written(read('mannheim-1758')).at(-1).hold);
});
test('an exact hand has exact players, from the first note to the last, with late headphones too', () => { for (const id of ids) for (const wait of [.02, .25]) { const o = lead(read(id), { late: wait }), l = late(o); if (id !== 'vienna-1781' || wait < .1) near(rms(l), 0, .012); assert.ok(o.log.every(x => x.mine === x.is), id); assert.ok(o.who.p >= o.who.n - .5, id); } });
test('a trembling hand is not copied: the players stay together with it and never jump', () => {
  for (const id of ['mantua-1607', 'leipzig-1730', 'london-1749', 'munich-1910']) for (const seed of [3, 8, 21]) { const o = lead(read(id), { shake: .02, seed, bends: .3 }); assert.ok(rms(late(o)) < .045, `${id}: ${rms(late(o))}`); assert.ok(o.log.every(x => x.mine === x.is)); const q = o.who.path.filter(s => s.p > 0 && s.rate).map(s => s.rate * o.who.usual(Math.floor(s.p + 1e-6))); for (let i = 1; i < q.length; i++) assert.ok(Math.abs(Math.log(q[i] / q[i - 1])) < .25, `${id}: from ${q[i - 1]} to ${q[i]}`); }
});
test('a new tempo is taken over in some beats, not at once', () => { for (const to of [.8, 1.25]) { const o = lead(read('mantua-1607'), { tempo: i => (i < 12 ? 1 : to) }), at = i => Math.abs(o.off.find(x => x.i === i).sec); assert.ok(at(13) > .1); assert.ok(at(18) < .06, `${at(18)}`); near(o.who.q, to, .02); } });
test('a new tempo is not swung past, and a tempo that comes and goes keeps the players near the hand', () => {
  for (const to of [.8, 1.25]) { const o = lead(read('mantua-1607'), { tempo: i => (i < 12 ? 1 : to) }), wrong = o.off.filter(x => x.i > 15 && x.i < 30).map(x => x.sec * Math.sign(1 - to)); assert.ok(Math.min(...wrong) > -.05, `${wrong.map(v => Math.round(v * 1000))}`); }
  for (const id of ['mantua-1607', 'london-1749', 'munich-1910']) assert.ok(rms(late(lead(read(id), { tempo: i => 1 + .15 * Math.sin(i / 4), shake: .01 }))) < .09, id);
});
test('a piece that slows down keeps its players, and who hears them does not get slower and slower', () => { const o = lead(read('munich-1910'), { tempo: i => 1 - .003 * Math.max(0, i) }); assert.ok(rms(late(o)) < .06); for (const id of ['mantua-1607', 'london-1749', 'munich-1910']) for (const wait of [.02, .25]) near(lead(read(id), { bends: .4, shake: .015, late: wait }).who.q, 1, .07); });
test('a beat that does not come changes nothing, and a second one counts once', () => { for (const id of ['mantua-1607', 'leipzig-1730', 'london-1749']) { const o = lead(read(id), { miss: [6, 13], twice: [9, 17] }); assert.ok(o.log.every(x => x.mine === x.is), id); near(rms(late(o).slice(0, 6)), 0, .02); near(o.who.q, 1, .02); near(late(o).at(-1), 0, .02); } });
test('a hand that is half a beat late still gives the beat that they have played, and a later one the beat after it', () => { for (const [late, is] of [[.5, 12], [.8, 13]]) { const s = read('mantua-1607'), beats = written(s), who = new Players(beats, startsOf(s, beats)), one = beats[0].usual; let done = 0; const until = t => { for (; done < t; done += .08) who.advance(done, done + .08); }; for (let i = -who.lead; i < 12; i++) { const t = 1 + (i + who.lead) * one; until(t + .3); assert.equal(who.beat(t).i, i); } const t = 1 + (12 + late + who.lead) * one; until(t + .3); assert.equal(who.beat(t).i, is, `${late}`); } });
test('one beat too many within a beat is a slip: the players go on with the hand, and nobody misses a beat', () => {
  for (const id of ['mantua-1607', 'leipzig-1730', 'london-1749', 'munich-1910']) for (const f of [.36, .6, .65, .7]) for (const late of [.02, .25]) {
    const o = lead(read(id), { extra: { 11: f }, late }), why = `${id}, ${f}`; assert.ok(o.log.every(x => x.mine === x.is && !x.before), why); near(o.who.q, 1, .02); for (const x of o.off) near(x.sec, 0, .03); for (const s of o.who.path) if (s.rate && s.p > 8 && s.p < o.who.n - 1) near(s.rate * o.who.usual(Math.floor(s.p + 1e-6)), 1, .1);
  }
});
test('who really beats much faster is believed with the next beats, and each of his beats counts', () => {
  for (const id of ['mantua-1607', 'london-1749', 'munich-1910']) for (const to of [1.5, 1.7, 2]) { const o = lead(read(id), { tempo: i => (i < 11 ? 1 : to), shake: .008 }), end = o.log.at(-1); near(o.who.q, to, .12); assert.ok(o.off.slice(-4).every(x => Math.abs(x.sec) < .06), `${id}, ${to}: ${o.off.slice(-4).map(x => x.sec.toFixed(2))}`); if (to < 1.8) assert.ok(o.log.every(x => x.mine === x.is || x.is === null), id); const hand = new Set(o.log.flatMap(x => [x.is, x.before?.i]).filter(i => i >= 0)); assert.ok(hand.size >= Math.min(o.who.n, end.mine) - (to < 1.8 ? 0 : 1), `${id}, ${to}: ${hand.size} of ${end.mine}`); }
});
test('without a hand they go on for a moment, hold, and come in again with it', () => {
  for (const id of ['mantua-1607', 'leipzig-1730']) { const still = lead(read(id), { ends: 9 }); assert.ok(still.who.p > 10 && still.who.p < 12, `${still.who.p}`); assert.equal(still.who.waits(), 'wait'); }
  const o = lead(read('mantua-1607'), { pause: { 10: 3 } }), wait = o.who.path.find(s => s.rate === 0 && s.p > 0); assert.ok(wait.p > 12 && wait.p < 13); near(o.who.q, 1, .02); near(late(o).at(-1), 0, .02); assert.equal(o.who.p, o.who.n); const go = o.who.path[o.who.path.indexOf(o.who.path.findLast(s => s.rate === 0 && s.p < o.who.n - .5)) + 1]; assert.equal(go.p, 13); // the beat that they all wait for, whole
});
test('in a hold the music stands still until the hand moves on, and then it goes on in the new tempo', () => { const o = lead(read('vienna-1781'), { pause: { 16: 2.5 } }), stood = o.who.path.filter(s => s.rate === 0 && Math.floor(s.p) === 16); assert.ok(stood.length > 20); assert.ok(o.off.filter(x => x.i > 17 && x.i < 25).every(x => Math.abs(x.sec) < .15), JSON.stringify(o.off.slice(14, 26))); });
test('strange hands do no harm: much too fast, much too slow, one beat only', () => {
  const s = read('london-1749'); for (const q of [.2, 3]) { const { who } = lead(s, { tempo: () => q }); assert.ok(who.q >= SLOW && who.q <= FAST); let p = 0; for (const x of who.path.slice(who.path.findIndex(x => x.p >= 0))) { assert.ok(x.p >= p - 1e-9, `${p} to ${x.p}`); p = x.p; } } const { who } = lead(s, { ends: 1 - leadOf(written(s)) }); assert.ok(who.p < 0);
});

// ---- a finger on glass ----
/**
 * Somebody taps on a page whose sound is final `ahead` seconds before one hears it: .25 with a sound card, .38 in Firefox on Android and more on a busy phone. speed(k): of tap k as a part of the tempo of the score; the first tap of the count-in is 0. err: how much the length of a beat changes, one half in the head and one half in the finger. miss: taps that do not come. more: { k: part }, one more tap when so much of beat k has gone. rest: { k: seconds more }. late: so many seconds later than the page thinks he hears the music, and known: so many of them the page allows for.
 * Returns { who, u, taps: [{ k, t: when the head wants it, at: when the finger comes, p: the place of the music then, rate: its tempo }] }.
 */
function finger(id, { speed = () => 1, err = 0, ahead = .38, seed = 5, miss = [], more = {}, rest = {}, tap = true, late = 0, known = 0 } = {}) {
  const s = read(id), beats = written(s), who = new Players(beats, startsOf(s, beats)), u = beats[0].usual, r = dice(seed), bell = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r()), PIECE = .04, KNOWN = .03, due = [], taps = []; let k = 0, head = .5, till = 0; who.tap = tap; who.far = ahead + PIECE + known;
  for (let t = 0; t < 70 && who.p < who.n; t += 1 / 60) {
    if (t >= head) { const one = u / speed(k); const at = head + err / 2 * one * bell(); if (!miss.includes(k)) due.push(at); if (more[k]) due.push(head + more[k] * one); taps.push({ k, t: head, at }); head += one * (1 + err * Math.SQRT1_2 * bell()) + (rest[k] || 0); k++; due.sort((a, b) => a - b); }
    while (due[0] <= t - KNOWN) { if (!who.last) till = t + ahead; who.beat(due.shift() - known); } if (who.last) for (; till < t + ahead; till += PIECE) who.advance(till, till + PIECE);
  } for (const h of taps) { h.p = who.at(h.t - late); h.rate = (who.at(h.t - late + .05) - h.p) / .05 * u; } return { who, u, taps: taps.filter(h => h.p < who.n - 2) };
}
/** How many taps after tap k until the music is with the hand, within 60 ms, three times one after the other and in its tempo. */
const joined = ({ who, u, taps }, k, speed) => { const good = taps.map(h => Math.abs(h.p - Math.round(h.p / who.part) * who.part) * u / speed < .06 && Math.abs(h.rate / who.part / speed - 1) < .1); for (let i = k + 1; i + 3 <= good.length; i++) if (good[i] && good[i + 1] && good[i + 2]) return i - k; return Infinity; };
const BOTH = ['mantua-1607', 'london-1749'], WAYS = [.25, .38, .6];
test('a finger that jumps to a new tempo has the players with it as soon as the sound allows: the answer is heard `ahead` later, and then they need one beat', () => { for (const id of BOTH) for (const ahead of WAYS) for (const to of [.5, .67, 1.5, 2, 2.6]) { const o = finger(id, { speed: k => (k < 13 ? 1 : to), ahead }), n = joined(o, 13, to), most = 2 + Math.ceil((ahead + .11) * to / o.u) + (o.u / to < .22) /* so soon it can be a second tap by mistake: they wait for the next one */; assert.ok(n <= most, `${id}, ${ahead} s, ${to}: ${n} taps, not ${most}`); } });
test('on a device that is late the music comes with the finger when the page knows the delay, and after a jump too', () => {
  /** How far the music that he hears is beside a place `off` seconds before each tap. */
  const beside = (o, off) => { const l = o.taps.slice(4).map(h => { const p = h.p + off / o.u; return (p - Math.round(p)) * o.u; }); return l.reduce((a, b) => a + b, 0) / l.length; };
  for (const id of BOTH) for (const ahead of WAYS) for (const late of [.06, .15, .3]) { near(beside(finger(id, { ahead, late, known: late }), 0), 0, .01); near(beside(finger(id, { ahead, late }), late), 0, .02); const o = finger(id, { speed: k => (k < 13 ? 1 : 1.5), ahead, late, known: late }), n = joined(o, 13, 1.5), most = 2 + Math.ceil((ahead + late + .11) * 1.5 / o.u); assert.ok(n <= most, `${id}, ${ahead} s, ${late}: ${n} taps, not ${most}`); }
});
test('a drawn beat that becomes much slower has the players with it too: a long beat can be one that nobody saw, so they need one more', () => { for (const id of BOTH) for (const ahead of WAYS) for (const [from, to] of [[1, .5], [1, .67], [1.6, .7]]) { const o = finger(id, { speed: k => (k < 13 ? from : to), ahead, tap: false }), n = joined(o, 13, to); assert.ok(n <= 5, `${id}, ${ahead} s, from ${from} to ${to}: ${n} beats`); } });
test('players do not tremble more than the finger, how uneven it may be', () => {
  const uneven = l => { const d = l.slice(1).map((v, i) => Math.log(v - l[i])); return Math.sqrt(d.slice(1).reduce((s, v, i) => s + (v - d[i]) ** 2, 0) / 2 / (d.length - 1)); };
  for (const id of BOTH) for (const ahead of WAYS) for (const err of [.03, .06, .1]) { let hand = 0, music = 0; for (const seed of [3, 8, 21, 34, 55]) { const { who, taps } = finger(id, { err, ahead, seed }), at = []; for (let i = 4; i < who.n - 2; i++) { const s = who.path.findLast(s => s.p <= i); at.push(s.t + (i - s.p) / s.rate); } hand += uneven(taps.map(h => h.at)); music += uneven(at); } assert.ok(music < hand, `${id}, ${ahead} s, ${err}: ${music / 5}, and the finger has ${hand / 5}`); }
});
test('one tap that is missing or that comes twice leaves each beat of the music in its place, and after a pause they are there soon', () => {
  for (const id of BOTH) for (const ahead of WAYS) { for (const o of [{ miss: [13] }, { more: { 13: .25 } }]) for (const h of finger(id, { ...o, ahead }).taps.slice(6)) assert.ok(Math.abs(h.p - Math.round(h.p)) < .03, `${id}, ${ahead} s, ${JSON.stringify(o)}, tap ${h.k}: ${h.p}`); const o = finger(id, { rest: { 12: 2.5 }, ahead }); assert.ok(joined(o, 12, 1) <= 4, `${id}, ${ahead} s: ${joined(o, 12, 1)}`); near(o.who.q, 1, .03); }
});
test('who begins with two taps for a beat hears the tempo of the page, and can hurry and slow down with half beats too', () => { for (const id of BOTH) for (const to of [1, 1.5, .7]) { const { who, taps } = finger(id, { speed: k => (k < 20 ? 2 : 2 * to) }); assert.equal(who.part, .5); near(who.q, to, .02); for (const h of taps.slice(-6)) near(h.p * 2, Math.round(h.p * 2), .05); } });
test('a hurried first tap does not make half beats of all the others', () => { for (const id of BOTH) for (const [first, ...all] of [[[2.1], .9, 1, 1.3], [[2.1, 1.45, 1.4], .9, 1, 1.3], [[2, 2.1, 2, 1.9, 2], .9, 1]]) for (const to of all) { const { who, taps } = finger(id, { speed: k => first[k] ?? to }), why = `${id}, ${first}, ${to}`; assert.equal(who.part, 1, why); near(who.q, to, .02); for (const h of taps.slice(-6)) near(h.p, Math.round(h.p), .05); } });
test('nobody is too fast: beyond their fastest tempo two taps are one beat, and slower taps are whole beats again', () => { for (const n of [21, 22]) { const o = finger('mantua-1607', { speed: k => (k < 9 ? 1 : k < n ? 3.6 : 1) }), at = k => o.taps.find(h => h.k === k); near(at(20).rate, 1.8, .05); near(at(20).p * 2, Math.round(at(20).p * 2), .12); assert.equal(o.who.part, 1); near(o.who.q, 1, .02); for (const h of o.taps.slice(-6)) near(h.p, Math.round(h.p), .05); /* on the beats, and not between them */ } });
test('a wild hand and a phone that is far behind do not stop the music, and it never goes back', () => {
  const r = dice(11); for (let n = 0; n < 24; n++) { const id = BOTH[n % 2], to = [.3, 1, 2, 4], at = Array.from({ length: 200 }, () => to[Math.floor(r() * 4)]), { who } = finger(id, { speed: k => at[k >> 3], err: .3, ahead: [.25, 1.2][n >> 1 & 1], tap: n % 3 > 0, seed: n + 1, more: { 9: .2, 17: .4 }, rest: { 24: 3 } }); let p = 0; for (const s of who.path) { if (s.p > 0) { assert.ok(s.p >= p - 1e-6, `${n}: from ${p} to ${s.p}`); p = s.p; } assert.ok(Number.isFinite(s.rate)); } }
});
