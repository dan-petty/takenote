import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { answer, clean, FIRST, five, least, MENUS, more, small, terms } from './join.js';
const data = JSON.parse(readFileSync(new URL('../../data/ideas/take-part.json', import.meta.url), 'utf8')), { ways } = data, ids = l => l.map(x => x.way.id), of = said => ids(five(ways, said)), needs = MENUS.need.map(m => m[0]);
/** Every sentence that a visitor can say. For a small child there is no menu for the level and for the company. */
function* all() { for (const [age] of MENUS.age) for (const [level] of small(age) ? [['']] : MENUS.level) for (const [hours] of MENUS.hours) for (const [company] of small(age) ? [['']] : MENUS.company) for (const [quiet] of MENUS.quiet) for (const need of needs) yield { age, level, hours, company, quiet, need }; }

/** All sentences are asked once, because there are 15,000 of them. A fault is a line of text, and the first ones are shown. */
test('everybody gets at least three good ways, whatever else is chosen, and each answer is true', () => {
  let n = 0; const bad = [], advice = (w, f) => w.adapt.some(a => a.for?.includes(f));
  for (const s of all()) {
    n++; const { fit, near } = answer(ways, s), kid = small(s.age), say = (w, text) => bad.length < 9 && bad.push(`${Object.values(s).join('/')}: ${w} ${text}`); if (fit.length < 3) say(fit.length, 'ways fit'); if (fit.length + near.length < (s.age === 'baby' ? 4 : 5)) say('the row', 'is not full'); if (new Set([...ids(fit), ...ids(near)]).size !== fit.length + near.length) say('a way', 'is there twice');
    for (const { way: w, why } of fit) {
      if (!why.length || !why.every(x => x.text)) say(w.id, 'gives no reason'); if (w.only && !w.only.includes(s.need) && !(kid && w.only.includes('child'))) say(w.id, 'was made for somebody else'); if (s.age && !w.for.ages.includes(s.age) && !(s.need === 'child' && w.only?.includes('child'))) say(w.id, 'is for another age'); if (s.level && !kid && !w.for.levels.includes(s.level)) say(w.id, 'is for another level');
      if (s.hours && least(w) > +s.hours) say(w.id, 'takes more time'); if (s.quiet && w.at === 'home' && w.for.noise === 'loud' && !w.soft) say(w.id, 'is loud at home'); if (s.need === 'home' && w.at !== 'home' && !advice(w, 'home')) say(w.id, 'is not at home'); if (s.company === 'alone' && !kid && !w.for.alone) say(w.id, 'needs others'); if (s.need === 'ears' && w.id === 'listen') say(w.id, 'is no advice for the deaf');
    }
    for (const x of near) if (!/^(needs|is|works|costs) /.test(x.no)) say(x.way.id, x.no);
  }
  assert.deepEqual(bad, []); assert.ok(n > 15000, `${n}`);
});
test('eleven people get an answer that fits them', () => {
  assert.deepEqual(of({ age: 'baby' }), ['rhyme-time', 'lullaby', 'dance', 'listen']); assert.equal(of({ age: 'before-school' })[0], 'rhyme-time'); assert.equal(of({ age: 'school', level: 'never played', company: 'others' })[0], 'free-school');
  const deaf = of({ age: 'teens', level: 'a little', need: 'ears' }); assert.equal(deaf[0], 'touch-and-sign'); assert.ok(deaf.includes('body-music') && deaf.includes('drum-circle')); const shy = five(ways, { age: 'adults', level: 'never played', hours: '1', company: 'alone', need: 'shy' }); assert.ok(shy.every(x => x.way.for.alone && !x.no));
  assert.deepEqual(of({ age: 'adults', need: 'child' }).slice(0, 2), ['rhyme-time', 'lullaby']); assert.ok(of({ age: 'adults', level: 'professional', hours: '4' }).includes('bring-music')); assert.equal(of({ age: 'adults', level: 'used to play', need: 'hand' })[0], 'one-hand'); assert.equal(of({ age: 'eighty', level: 'never played', need: 'eyes' })[0], 'braille');
  assert.deepEqual(of({ age: 'sixty', level: 'used to play', hours: '1', quiet: 'walls' }).slice(0, 2), ['record', 'online'], 'headphones help with thin walls'); assert.ok(!of({ age: 'sixty', level: 'used to play', hours: '1', quiet: 'walls' }).includes('street')); for (const { way } of five(ways, { age: 'eighty', need: 'home' })) assert.ok(way.at === 'home' || way.adapt.some(a => a.for?.includes('home')), way.id); assert.ok(of({ age: 'adults', need: 'far' }).includes('lessons'), 'a teacher on a screen');
});
test('hands that shake are not a body that can hardly move', () => { const old = answer(ways, { age: 'eighty', need: 'strength' }), still = of({ age: 'eighty', need: 'little' }); assert.ok(!ids([...old.fit, ...old.near]).includes('eyes-and-breath')); assert.ok(of({ age: 'eighty', need: 'strength' }).includes('dance')); assert.equal(still[0], 'eyes-and-breath'); });
test('each need has a way with advice of its own, or one that suits it', () => { for (const need of needs.filter(Boolean)) { const first = answer(ways, { need }).fit[0]; assert.ok(first.why[0].ref != null || need === 'far' || need === 'child', need); } });
test('before the first word five ways of different kinds stand there, and no way that was made for an illness', () => { assert.deepEqual(of({}), FIRST); assert.deepEqual(of({ age: '', need: '' }), FIRST); assert.ok(FIRST.every(id => !ways.find(w => w.id === id).only)); });
test('a small child has no level, no company of its own and no pain from playing', () => { assert.deepEqual(clean({ age: 'baby', level: 'professional', company: 'alone', need: 'pain', hours: '1' }), { age: 'baby', hours: '1' }); assert.deepEqual(clean({ age: 'adults', level: 'a little', need: 'pain' }), { age: 'adults', level: 'a little', need: 'pain' }); });
test('with a little more time more ways fit, and the page can say how many', () => { const said = { age: 'eighty', hours: '0.5' }, m = more(ways, said); assert.equal(m.words, '1 hour a week'); assert.equal(m.count, answer(ways, { ...said, hours: '1' }).fit.length); assert.ok(m.count > 3); assert.equal(more(ways, { hours: '4' }), null); assert.equal(more(ways, {}), null); });
test('the words of the menus and of the data belong together', () => {
  const known = new Set([...needs, 'walls', 'back', 'time']), menu = k => new Set(MENUS[k].map(m => m[0])); assert.deepEqual([...menu('age')].slice(1), data.ages.map(a => a.id)); assert.equal(terms(ways.find(w => w.id === 'dance')), 'From half an hour a week, free');
  for (const w of ways) { for (const f of [...w.adapt.flatMap(a => a.for || []), ...(w.only || []), ...(w.suits || []), ...(w.not || [])]) assert.ok(known.has(f), `${w.id}: ${f}`); for (const l of w.for.levels) assert.ok(menu('level').has(l), `${w.id}: ${l}`); assert.ok(w.easy && [1, 2, 3].includes(w.ease) && ['home', 'room', 'out'].includes(w.at), w.id); }
  for (const s of data.stay) if (s.for) assert.ok(known.has(s.for), s.when);
});
test('with thin walls a loud way at home says first how to do it softly, whatever else was said', () => { for (const need of needs) for (const { way, why } of answer(ways, { quiet: 'walls', need }).fit) if (way.soft) { assert.equal(why[0].text, way.soft, `${way.id}, ${need}`); assert.ok(why.length <= 2); } assert.ok(ways.some(w => w.soft)); });
