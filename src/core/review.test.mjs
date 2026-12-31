// node --test src/core/review.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { written } from './following.js'; import { entries, gainOf, passed, review, shown, wish } from './review.js';
const { parse } = await import('./score.js'), read = id => parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8')), leipzig = read('leipzig-1730'), beats = written(leipzig), dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** The beats of a visitor: how fast beside the mark, how uneven, how loud beside the wish of the composer. */
const hand = ({ q = () => 1, shake = 0, level = w => w, skip = () => false, of = beats } = {}) => { const r = dice(9), l = []; let t = 0; for (let i = -3; i < of.length; i++) { if (!skip(i)) l.push({ i, t: t + shake * (r() + r() - 1), level: level(wish(of[Math.max(0, i)].loud), i) }); t += of[Math.max(0, i)].usual / q(i); } return l; }, part = (r, name) => r.lines.find(l => l.name === name).part;

test('trumpets and drums that have rested get a sign, and a score without rests has none', () => {
  const who = leipzig.voices.map(v => v.id), all = entries(leipzig.events, beats, e => who[e.voice]); assert.ok(all.length > 3); assert.ok(all.some(e => e.groups.includes('timpani'))); assert.ok(all.some(e => e.groups.includes('natural-trumpet')));
  for (const [i, e] of all.entries()) { if (i) assert.ok(e.p - all[i - 1].p >= 3); for (const g of e.groups) { const own = leipzig.events.filter(x => who[x.voice] === g), at = beats[Math.floor(e.p)].t; assert.ok(!own.some(x => x.start < at - .01 && x.start + x.dur > at - beats[0].usual * 2), `${g} at ${e.p}`); } }
  const london = read('london-1749'); assert.deepEqual(entries(london.events, written(london), e => e.voice), []);
});
test('the hand of the composer gets no faults, and each fault gets its own tip', () => {
  const asks = ['loud', 'entries'], best = review({ beats, hand: hand(), entries: 4, given: 4, asks }); assert.ok(passed(best)); assert.ok(best.lines.every(l => l.part > .9), JSON.stringify(best)); assert.match(best.tip, /nothing to correct/);
  const cases = [['Steadiness', { shake: .09 }, /small notes/], ['Tempo', { q: () => 1.4 }, /ran ahead/], ['Tempo', { q: () => .6 }, /Do not wait/], ['Loud and soft', { level: () => .1 }, /grow/], ['Loud and soft', { level: () => 1 }, /./]];
  for (const [name, how, tip] of cases) { const r = review({ beats, hand: hand(how), entries: 4, given: 4, asks }), low = r.lines.reduce((a, b) => (b.part < a.part ? b : a)); if (name !== 'Loud and soft' || how.level() < .5) { assert.equal(low.name, name); assert.match(r.tip, tip); } }
  const none = review({ beats, hand: hand(), entries: 4, given: 0, asks }); assert.equal(part(none, 'Entries'), 0); assert.match(none.tip, /next group/); assert.ok(!passed(none));
});
test('a tempo that slowly changes is steady, and holds and their new tempo are no fault', () => { assert.ok(part(review({ beats, hand: hand({ q: i => 1 - .003 * i }) }), 'Steadiness') > .9); const of = written(read('vienna-1781')); assert.ok(part(review({ beats: of, hand: hand({ of }) }), 'Steadiness') > .9); });
test('beats that are left out count, and some beats alone make no review', () => { assert.ok(part(review({ beats, hand: hand({ skip: i => i % 3 === 1 }) }), 'Steadiness') < .85); assert.equal(review({ beats, hand: hand().slice(0, 5) }), null); });
test('who shows what the composer wants hears the score as it is written', () => { for (const f of [.2, .5, .9]) assert.equal(gainOf(wish(f), wish(f)), 1); assert.ok(gainOf(1, 0) > 1.5 && gainOf(1, 0) < 2); assert.ok(gainOf(0, 1) > .3); assert.ok(shown(.1) < .1 && shown(.5) > .95); });
