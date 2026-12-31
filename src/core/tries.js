// "Try it" on the page of a question: some short tunes behind buttons, often a choice, and then what one can learn from it. The tunes stand in data/ideas/tries.json, what to do and what to learn beside the question.
// Nothing sounds before the visitor presses a button, and nothing is kept: the next page forgets the choice.
import { button, el } from './notes.js';
import { perform } from '../sound/perform.js';

/** The notes of a tune for perform(): [{ id, note, start, dur, force, voice }], times in seconds. A note such as 62.195 lies between two keys, a list is a chord, and null is a rest. Each line is a player, voice is its number. crowd: so many players of the tune, each a little late or early and out of tune. */
export function strokes({ play, crowd = 1 }, chance = Math.random) {
  const line = ({ on, notes, each, last, times = 1, at = 0, force = .7, bend = 0 }, voice) => {
    const all = Array.from({ length: times }, () => notes).flat(), long = [each].flat(), loud = [force].flat(); let t = at;
    return all.flatMap((n, i) => { const start = t, dur = i === all.length - 1 && last || long[i % long.length]; t += dur; return n == null ? [] : [n].flat().map(x => ({ id: on, note: x + bend, start, dur, force: loud[i % loud.length], voice })); });
  }, one = play.flatMap(line), all = Array.from({ length: crowd }, (_, k) => { const off = k ? chance() / 2 - .25 : 0; return one.map(n => ({ ...n, voice: n.voice + k * play.length, ...(k && { start: n.start + .08 * chance(), note: n.note + off }) })); });
  return all.flat().sort((a, b) => a.start - b.start);
}
/** The same things in another order, each order as often as the others. */
export const mixed = (list, chance = Math.random) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(chance() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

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
      const title = x.name || `Number ${i + 1}`, name = el('span', {}, title), over = () => { page.playing = null; page.halt = () => {}; play.textContent = 'Play'; heard.add(x); if (!t.pick && !t.marks && first.every(y => heard.has(y))) show(); } /* without a choice the lesson comes when all has been heard */, play = button('Play', () => {
        const mine = page.playing === x; page.halt(); if (mine) return; page.playing = x; play.textContent = 'Stop';
        const from = x.as == null ? x : t.tunes[x.as], tune = perform(strokes(from), sound, { loud: from.loud, end: over, cut: over }); page.halt = () => { tune.stop(); over(); };
      });
      const words = (t.pick ? [t.pick] : t.marks || []).map(word => button(word, e => {
        if (open) return; if (t.pick) said.clear(); said.set(x, word); for (const b of words) b.setAttribute('aria-pressed', b === e.currentTarget); if (t.pick || first.every(y => said.has(y))) show();
      }, 'mark')); play.setAttribute('aria-label', `Play or stop: ${title}`); for (const b of words) { b.setAttribute('aria-pressed', false); b.setAttribute('aria-label', `${b.textContent}: ${title}`); }
      return { x, name, li: el('li', { hidden: !!x.later }, play, name, !x.later && words.length > 0 && el('span', { className: 'marks' }, words)) };
    }); told.replaceChildren(); more.hidden = true; list.replaceChildren(...rows.map(r => r.li));
  }
  round(); return el('div', { className: 'try' }, el('p', {}, t.do || words.do), list, told, more);
}
/** The experiments of a question: { part, halt }, a part of its page and what stops the tune that plays, or null. id: of the question. */
export async function tries(app, id) {
  const [{ tries: all }, { items }] = await Promise.all([app.data('ideas/tries'), app.data('ideas/index')]), mine = all.filter(t => t.ask === id); if (!mine.length) return null;
  const words = (await app.data(`ideas/${items.find(q => q.id === id).field}`)).topics.find(q => q.id === id).try, page = { playing: null, halt() {} };
  return { part: el('section', {}, el('h3', {}, 'Try it'), mine.map(t => one(app.sound, t, words[t.n - 1], page))), halt: () => page.halt() };
}
