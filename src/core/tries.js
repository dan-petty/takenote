// "Try it" on the page of a question: some short tunes behind buttons, often a choice, and then what one can learn from it. The tunes stand in data/ideas/tries.json, what to do and what to learn beside the question.
// Nothing sounds before the visitor presses a button, and nothing is kept: the next page forgets the choice.
import { button, el } from './notes.js';

/** The notes of a tune in the order of time: [{ id, note, bend, at, dur, force }], at and dur in seconds. A note such as 62.195 lies between two keys, a list is a chord, and null is a rest. crowd: so many players, each a little late or early and out of tune. */
export function strokes({ play, crowd = 1 }, chance = Math.random) {
  const line = ({ on, notes, each, last, times = 1, at = 0, force = .7, bend = 0 }) => {
    const all = Array.from({ length: times }, () => notes).flat(), long = [each].flat(), loud = [force].flat(); let t = at;
    return all.flatMap((n, i) => { const from = t, dur = i === all.length - 1 && last || long[i % long.length]; t += dur; return n == null ? [] : [n].flat().map(x => ({ id: on, note: Math.round(x), bend: x - Math.round(x) + bend, at: from, dur, force: loud[i % loud.length] })); });
  }, one = play.flatMap(line), all = Array.from({ length: crowd }, (_, k) => { const off = k ? chance() / 2 - .25 : 0; return one.map(n => (k ? { ...n, at: n.at + .08 * chance(), bend: n.bend + off } : n)); });
  return all.flat().sort((a, b) => a.at - b.at);
}
/** The same things in another order, each order as often as the others. */
export const mixed = (list, chance = Math.random) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(chance() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** Seconds that a tune lasts. */
export const lasts = notes => Math.max(...notes.map(n => n.at + n.dur));

const AHEAD = 1; // seconds of notes that wait in the sound card
/** Plays a tune and returns what cuts it off. over(): it is at its end, or another page has silenced it. The notes go to the sound card a little ahead, because the clock of the page is not even enough for a drum. */
function perform(sound, notes, over) {
  const clock = sound.wake(), { turn } = sound; let timer = 0, sent = 0, done = false; const end = () => { if (done) return; done = true; clearInterval(timer); over(); };
  Promise.all([...new Set(notes.map(n => n.id))].map(id => sound.ready(id))).then(() => {
    const start = clock.currentTime + .08, last = lasts(notes), send = () => {
      const now = clock.currentTime - start; if (sound.turn !== turn || now > last) return end();
      for (; sent < notes.length && notes[sent].at < now + AHEAD; sent++) { const { id, note, at, ...how } = notes[sent], wait = Math.max(0, at - now); sound.play(id, note, { ...how, at: wait, when: clock.currentTime + wait }); }
    }; if (done) return; timer = setInterval(send, 200); send();
  }).catch(e => { sound.fail(e, turn); end(); });
  return () => { sound.silence(); end(); };
}

/** One experiment. t: from tries.json, words: { do, learn } from the question. page.halt() stops what plays on this page. */
function one(sound, t, words, page) {
  let rounds = 0, points = 0; const told = el('p', { role: 'status' }), list = el('ul'), more = button('Once more', () => { page.halt(); round(); list.querySelector('button').focus(); }), first = t.tunes.filter(x => !x.later), scored = first.some(x => x.right);
  function round() {
    const heard = new Set(), said = new Map() /* tune -> word */; let open = false;
    /** The names come out, with the score and what there is to learn. */
    const show = () => {
      if (open) return; open = true; rounds++; const good = x => (t.pick ? said.has(x) && x.right : said.get(x) === x.right), all = t.pick ? 1 : first.length, now = first.filter(good).length; points += now;
      for (const { x, li, name } of rows) { li.hidden = false; if (x.was) name.textContent = x.name ? `${x.name}: ${x.was}` : x.was; li.classList.toggle('right', t.pick ? !!x.right : scored && good(x)); }
      told.replaceChildren(scored ? el('b', {}, `${t.pick ? (now ? 'Yes, that is the one.' : 'It was another one.') : `${now} of ${all} right.`}${rounds > 1 ? ` ${points} of ${rounds * all} in ${rounds} rounds.` : ''} `) : '', t.tell ? `${t.tell} ` : '', words.learn); more.hidden = !t.mix;
    };
    const rows = [...(t.mix ? mixed(first) : first), ...t.tunes.filter(x => x.later)].map((x, i) => {
      const title = x.name || `Number ${i + 1}`, name = el('span', {}, title), play = button('Play', () => {
        const mine = page.playing === x; page.halt(); if (mine) return; page.playing = x; play.textContent = 'Stop';
        page.halt = perform(sound, strokes(x.as == null ? x : t.tunes[x.as]), () => { page.playing = null; page.halt = () => {}; play.textContent = 'Play'; heard.add(x); if (!t.pick && !t.marks && first.every(y => heard.has(y))) show(); }); // without a choice the lesson comes when all has been heard
      });
      const words = (t.pick ? [t.pick] : t.marks || []).map(word => button(word, e => {
        if (open) return; if (t.pick) said.clear(); said.set(x, word); for (const b of words) b.setAttribute('aria-pressed', b === e.currentTarget); if (t.pick || first.every(y => said.has(y))) show();
      }, 'mark')); play.setAttribute('aria-label', `Play or stop: ${title}`); for (const b of words) { b.setAttribute('aria-pressed', false); b.setAttribute('aria-label', `${b.textContent}: ${title}`); }
      return { x, name, li: el('li', { hidden: !!x.later }, play, name, !x.later && words.length > 0 && el('span', { className: 'marks' }, words)) };
    }); told.replaceChildren(); more.hidden = true; list.replaceChildren(...rows.map(r => r.li));
  }
  round(); return el('div', { className: 'try' }, el('p', {}, t.do || words.do), list, told, more);
}
/** The experiments of a question as one part of its page, or null. id: of the question. */
export async function tries(app, id) {
  const [{ tries: all }, { items }] = await Promise.all([app.data('ideas/tries'), app.data('ideas/index')]), mine = all.filter(t => t.ask === id); if (!mine.length) return null;
  const words = (await app.data(`ideas/${items.find(q => q.id === id).field}`)).topics.find(q => q.id === id).try, page = { playing: null, halt() {} };
  return el('section', {}, el('h3', {}, 'Try it'), mine.map(t => one(app.sound, t, words[t.n - 1], page)));
}
