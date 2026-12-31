// Take part: which ways to make music fit a person, why, and what is in the way of the others. No DOM and no three.js, so a test can ask it for everybody. Text: data/ideas/take-part.json.
/** The menus of the sentence: [value, words], and for a small child a third entry with the words of the grown-up who asks. An empty value says nothing. */
export const MENUS = {
  age: [['', 'I am any age'], ['baby', 'My child is 0 to 2 years old'], ['before-school', 'My child is 3 to 5 years old'], ['school', 'I am 6 to 12 years old'], ['teens', 'I am 13 to 19 years old'], ['adults', 'I am 20 to 59 years old'], ['sixty', 'I am 60 to 79 years old'], ['eighty', 'I am 80 or older']],
  level: [['', 'at any level'], ['never played', 'I never played'], ['a little', 'I play a little'], ['used to play', 'I used to play'], ['plays well', 'I play well'], ['professional', 'I am a professional']],
  hours: [['', 'enough time'], ['0.5', 'a few minutes a day'], ['1', '1 hour a week'], ['2', '2 hours a week'], ['4', '4 hours a week']],
  company: [['', 'alone or with others'], ['alone', 'alone'], ['others', 'with others']],
  quiet: [['', 'sound is no problem'], ['walls', 'the neighbors hear everything']],
  need: [['', 'Nothing stands in my way', 'Nothing stands in our way'], ['eyes', 'I see little or nothing', 'One of us sees little or nothing'], ['ears', 'I hear little or nothing', 'One of us hears little or nothing'], ['hand', 'One hand or arm does not work well', 'One of us can use only one hand'], ['strength', 'My hands shake, I am weak, or I sit', 'One of us has little strength, or sits'], ['little', 'I can move only a little', 'One of us can move only a little'], ['breath', 'Breathing is hard for me', 'Breathing is hard for one of us'], ['stroke', 'Speaking is hard, for example after a stroke', 'Speaking is hard for one of us'], ['memory', 'I have dementia, or somebody near me', 'Somebody near us has dementia'], ['home', 'I cannot leave home', 'We cannot leave home'], ['money', 'I have no money for it', 'We have no money for it'], ['child', 'A small child is with me'], ['pain', 'It hurts when I play'], ['shy', 'I am afraid to play for others', 'One of us is shy'], ['far', 'Nobody plays near me', 'Nobody plays near us']],
};
/** The five of the first visit, before anybody said a word: with others, with the body, with an instrument, with a machine, and without playing. */
export const FIRST = ['open-choir', 'dance', 'borrow', 'record', 'help'];
/** The line beside each way that has to do with an illness. */
export const HEALTH = 'This does not replace a doctor or a therapist.';
/** A grown-up is always with a child of this age. So nobody asks about its level, and nobody sends it anywhere alone. */
export const small = age => age === 'baby' || age === 'before-school';
/** The least hours a week. */
export const least = way => parseFloat(way.for.hours);
const hours = n => (n === .5 ? 'half an hour' : n === 1 ? '1 hour' : `${n} hours`), COST = { free: 'free', low: 'costs little', some: 'costs some money' };
/** The two numbers that everybody asks for first. */
export const terms = way => `From ${hours(least(way))} a week, ${COST[way.for.cost]}`;
/** For whom a way is, in words. ages: the list of the data. */
export function whom(way, ages) {
  const f = way.for, on = ages.filter(a => f.ages.includes(a.id)), [a, z] = [on[0], on.at(-1)], one = ages.indexOf(z) - ages.indexOf(a) === on.length - 1, all = z === ages.at(-1);
  const age = on.length === ages.length ? 'Every age' : one && all ? `From ${a.from} years on` : one ? (a.from ? `From ${a.from} to ${z.to} years` : `Up to ${z.to} years`) : 'Small children, and everybody from 13 years on', level = f.levels.length === 5 ? 'every level' : f.levels.includes('professional') ? 'for those who play a little or more' : 'for beginners, and for those who begin again';
  return `${age}, ${level}. ${f.alone ? (way.together ? 'Alone or with others' : 'Alone') : 'With others'}, ${f.noise}. ${terms(way)}.`;
}
/** Without the choices that mean nothing: a small child has no level, no company of its own and no pain from playing. */
export const clean = said => Object.fromEntries(Object.entries(said).filter(([k, v]) => v && !(small(said.age) && (k === 'level' || k === 'company' || (k === 'need' && !MENUS.need.find(([id]) => id === v)?.[2])))));

/** What suits a need without advice for it: a test beside the list `suits` of the way, and the reason in words. */
const at = place => w => w.at === place, SUITS = {
  shy: [w => w.for.alone, 'You can do it alone, and nobody has to hear you.'], money: [w => w.for.cost === 'free', 'It is free.'], home: [at('home'), 'You can do it at home.'], far: [w => w.at === 'home' && w.for.alone, 'You need nobody near you.'], child: [w => w.at === 'home' && w.for.noise !== 'loud', 'You can do it at home, with the child beside you.'],
  pain: [null, 'You need no instrument, so what hurts can rest.'], little: [null, 'It asks for hardly any movement.'], breath: [null, 'It asks little of your breath.'], stroke: [null, 'You can do it without words.'], memory: [null, 'You can do it side by side.'],
}, suits = (w, need) => (w.suits?.includes(need) ? 2 : SUITS[need]?.[0]?.(w) ? 1 : 0);
/** Why a way fits: how to do it softly, if it is loud and the walls are thin, then the advice for what was said, or the first reason that counts for this person and the line that belongs to the way itself. */
function reasons(w, s, advice) {
  const soft = s.quiet && w.soft ? [{ text: w.soft }] : []; if (advice.length) return [...soft, ...advice.map(a => ({ who: a.who, text: a.how, ref: a.ref }))].slice(0, 2);
  const why = suits(w, s.need) ? SUITS[s.need][1] : s.quiet ? !w.soft && (w.at === 'home' ? `It is ${w.for.noise}, so it goes well with thin walls.` : 'It is away from your home, so your neighbors do not hear it.') : s.hours && +s.hours <= 1 ? (least(w) < 1 ? 'A few minutes a day are enough.' : 'One hour a week is enough.') : s.company ? (s.company === 'alone' ? 'You can do it alone.' : 'You do it together with others.') : null;
  return [...soft, ...[why, w.easy].filter(Boolean).map(text => ({ text }))].slice(0, 2);
}
/**
 * The answer for one person: { fit: [{ way, why: [{ text, ref }] }], near: [{ way, no }] }. All choices can be missing.
 * near: only one thing is in the way, and it is one that can change: the time, the noise, the company, the money or the place. `no` says it after the word "It".
 */
export function answer(ways, choices = {}) {
  const s = clean(choices), kid = small(s.age), wants = new Set([s.need, s.quiet, s.level === 'used to play' && 'back'].filter(Boolean)), fit = [], near = [];
  ways.forEach((w, i) => {
    const own = !!s.need && !!w.only?.includes(s.need), child = !!w.only?.includes('child') && (kid || s.need === 'child'), advice = w.adapt.filter(a => a.for?.some(f => wants.has(f))), has = f => advice.some(a => a.for.includes(f)), never = [], no = [];
    if (s.age && !w.for.ages.includes(s.age) && !(child && !kid)) never.push('age'); if (s.level && !w.for.levels.includes(s.level)) never.push('level');
    if (w.only && !own && !child) never.push('only'); if (w.not?.includes(s.need)) never.push('not');
    if (s.need === 'home' && w.at !== 'home' && !has('home')) never.push('home');
    if (s.hours && least(w) > +s.hours) no.push(`needs ${hours(least(w))} a week`); if (s.quiet && w.at === 'home' && w.for.noise === 'loud' && !w.soft) no.push('is loud at home');
    if (s.company === 'alone' && !w.for.alone) no.push('works only with others'); if (s.company === 'others' && w.for.alone && !w.together) no.push('works only alone');
    if (s.need === 'money' && w.for.cost === 'some') no.push('costs some money'); if (s.need === 'far' && w.at === 'room' && !has('far')) no.push('needs people near you');
    // First what was made for this need, then what has advice for it, then advice for the rest that was said, then what suits it. Among equals first where one can come as one is, but not for somebody who plays well. Then what is made for fewer people.
    const rank = own ? 0 : has(s.need) ? 1 : advice.length ? 2 : 5 - suits(w, s.need), far = no[0]?.startsWith('needs ') ? least(w) : 0, easy = /plays well|professional/.test(s.level) ? 0 : w.ease, few = (s.age ? w.for.ages.length : 0) + (s.level ? w.for.levels.length : 0), x = { way: w, order: [far, rank, easy, few, i] };
    if (never.length) return; if (!no.length) fit.push({ ...x, why: reasons(w, s, advice.sort((a, b) => b.for.includes(s.need) - a.for.includes(s.need))) }); else if (no.length === 1) near.push({ ...x, no: no[0] });
  });
  const by = (a, b) => { const k = a.order.findIndex((v, i) => v !== b.order[i]); return k < 0 ? 0 : a.order[k] - b.order[k]; }, bare = ({ order, ...x }) => x; return { fit: fit.sort(by).map(bare), near: near.sort(by).map(bare) };
}
/** The five that stand on the page: the best that fit, and then the nearest ones with what is in their way. Before the first word it is a choice by hand. */
export function five(ways, choices = {}) {
  const { fit, near } = answer(ways, choices); if (!Object.keys(clean(choices)).length) return FIRST.map(id => fit.find(x => x.way.id === id)).filter(Boolean);
  return [...fit, ...near].slice(0, 5);
}
/** What the next step of the time would open: { words, count }, or null when the time is no limit. */
export function more(ways, choices) {
  const i = MENUS.hours.findIndex(([v]) => v && v === choices.hours), next = i > 0 && MENUS.hours[i + 1]; if (!next) return null;
  const count = answer(ways, { ...choices, hours: next[0] }).fit.length; return count > answer(ways, choices).fit.length ? { words: next[1], count } : null;
}
