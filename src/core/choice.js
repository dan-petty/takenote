// Who plays, and what they play: two lines below Play, the same on the Stage and beside the Score, and behind each one a list.
// Nothing chosen means all. The first press chooses only this one, and each further press adds one or takes one out. When the last one goes out, all are back.
import { called, person } from './entrance.js';
import { button, el } from './notes.js';
import { lasting, listed, reading } from './pace.js';

/** What a press does. set: what is chosen; an empty one means all. list: what the button stands for: one, or a whole section. n: how many there are. */
export const pressed = (set, list, n) => { const next = new Set(set), out = list.every(i => next.has(i)); for (const i of list) if (out) next.delete(i); else next.add(i); return next.size >= n ? new Set() : next; };

const SECTIONS = { strings: 'Strings', winds: 'Winds', brass: 'Brass', percussion: 'Percussion', keyboards: 'Keyboards', electronic: 'Electric', voice: 'Voices' }, MANY = 6, MOST = 3; // with more than MANY players each section has a button of its own, and a sentence has at most MOST names
/** The sections in the order in which they come, [{ name, list: the numbers of its players }], or null for a small group. */
export const sections = players => { const all = new Map(); players.forEach((p, i) => all.set(p.section, [...(all.get(p.section) || []), i])); return players.length > MANY && all.size > 1 ? [...all].map(([id, list]) => ({ name: SECTIONS[id] ?? 'Others', list })) : null; };
const NTH = { I: 'first', II: 'second', 1: 'first', 2: 'second', 3: 'third', 4: 'fourth' };
/** A name inside a sentence: "the horns", "the first violin", "Henriette Sontag". */
export const spoken = full => { const name = full.replace(/ in [A-G]( flat)?\b/, ''), [, what, a, b] = /^(.+?) (I|II|[1-4])(?: and ([1-4]))?(?: \(.*\))?$/.exec(name) ?? []; return what ? `the ${NTH[a]}${b ? ` and ${NTH[b]}` : ''} ${called(what)}` : person(name) ? name : `the ${called(name)}`; };
/** The names of those who are chosen: a whole section counts as one name. */
const names = (players, set) => (sections(players) ?? [{ list: players.map((_, i) => i) }]).flatMap(({ name, list }) => (name && list.length > 1 && list.every(i => set.has(i)) ? [name] : list.filter(i => set.has(i)).map(i => players[i].name)));
/** The answers of a line, the longest one first: the page takes the first one for which it has room. So the line never gets a second row, and no name is cut. */
export const answers = (all, list, n, of) => (list.length ? [...new Set([listed(list, Infinity), ...[2, 1].map(k => listed(list, k)), `${n} of ${of}`])] : [all]);
const some = (list, n, of) => (list.length > MOST ? `${n} of ${of}` : listed(list)), crew = ({ players, who, unit = 'players' }) => some(names(players, who).map(n => (Object.values(SECTIONS).includes(n) ? `the ${n.toLowerCase()}` : spoken(n))), who.size, `${players.length} ${unit}`);
/** The choice as a short sentence with its time. unit: what the players are called. seconds: how long it is, or null. rests: the names of the chosen places in which nobody of them plays. */
export function sentence({ players, places, who, what, unit, seconds = null, rests = [] }) {
  const on = places.filter((_, i) => what.has(i)).map(p => p.name); if (!who.size && !what.size) return '';
  return [...(who.size ? [`Only ${crew({ players, who, unit })}`] : players.length > 1 ? ['Everybody'] : []), what.size ? some(on, what.size, `${places.length} places`) : 'The whole piece', ...(seconds === 0 ? ['Nobody plays there. Choose one more player or place'] : [...(seconds ? [lasting(seconds)] : []), ...(rests.length ? [`Nobody plays in ${some(rests, rests.length, 'them')}`] : [])])].map(t => (/[?!]$/.test(t) ? t : `${t}.`)).join(' ');
}

/** How far a panel scrolls, in pixels, when a list in it opens: as much of the list comes into view as there is room for, and its line always. The list above it can have closed in the same moment, and then the line is above the panel. BELOW: the sign that the panel goes on, see --goes-on in app.css, and a little air. */
const BELOW = 22 + 8; export const shift = (list, panel) => Math.min(list.top - panel.top, list.bottom > panel.bottom - BELOW ? list.bottom - panel.bottom + BELOW : 0);

/** What comes, as words: says(coming, left, rests). It stands there until it is read, and once more before it comes: when that is long, one reads in between about the music that sounds. Then it is null. text(coming): the words. left: the seconds until then. rests: no music sounds. */
export const herald = text => { let was = null, till = 0, far = false; return (coming, left, rests, now = performance.now()) => { if (!coming) return null; const t = text(coming), long = reading(t); if (coming !== was) { was = coming; till = now + 1000 * long; far = left > 5 * long; } return rests || !far || now < till || left < 2 * long ? t : null; }; };
/** The address of one part for the room "Play along", see asked() in band.js: "ode-to-joy.cello", and with one place, counted from 1, "ode-to-joy.cello.2". player: one of `players`, and who plays from two staves begins with the upper one. where: see Choice. */
export const partOf = (score, { voices: [[id, nth]] }, where) => `${score}.${id}${nth ? `-${nth + 1}` : ''}${where?.length === 1 ? `.${where[0] + 1}` : ''}`;
/** What the visitor chose for a piece, as long as no other piece comes: so the choice goes along from the Stage to the Score and back. who: [[instrument, first, last]], the voices of this instrument in the score, counted from 0. */
let kept = {};
/** The next piece begins with all players and all places. */
export const forget = () => { kept = {}; };
const meets = (a, b) => a.some(([id, from, to]) => b.some(q => q[0] === id && q[1] <= to && from <= q[2]));

let count = 0;
export class Choice {
  /**
   * score: the id of the piece. players: [{ name, section, voices }], voices as in `kept`. places: [{ name, bar, to, listen }], and without `to` it goes to the end. unit: what one of the players is called, such as 'groups'. toggle(): Play or Pause. changed(kind, quiet): 'who' or 'what' is another one now. quiet: the music starts at another place in the same moment. opened(kind): this list is open, or null. practice(address): the visitor wants to take the part of the one who is chosen, see partOf().
   * box: the two lines. picks: the buttons of the lists. who, what: the numbers of those that are chosen; an empty set means all.
   */
  constructor({ score, players, places = [], unit, toggle, changed, opened, practice }) {
    Object.assign(this, { score, players, places, unit, toggle, changed, opened, open: null, lines: {}, picks: [] }); if (kept.score !== score) kept = { score }; this.who = new Set(kept.who ? players.flatMap((p, i) => (meets(p.voices, kept.who) ? [i] : [])) : []); this.what = new Set(kept.what); if (this.who.size >= players.length) this.who.clear();
    const row = list => el('div', { className: 'picks-row' }, list.map(i => this.pick('who', players[i].name, [i]))), all = sections(players);
    this.box = el('div', { className: 'choose' },
      players.length > 1 && this.line('who', 'Who plays:', this.pick('who', 'Everybody', null), all ? all.map(({ name, list }) => el('div', { className: 'section' }, list.length > 1 ? this.pick('who', name, list, 'whole') : el('span', { className: 'whole' }, name), row(list))) : row(players.map((_, i) => i))),
      places.length > 1 && this.line('what', 'What they play:', this.pick('what', 'The whole piece', null), el('div', { className: 'places-list' }, places.map((p, i) => this.pick('what', p.name, [i], 'place', !p.to ? `from bar ${p.bar}` : p.to === p.bar ? `bar ${p.bar}` : `bars ${p.bar || 1} to ${p.to}`, p.listen)))));
    if (practice) this.box.append((this.take = button('Practice this part', () => practice(partOf(score, players[[...this.who][0] ?? 0], this.where)), 'line take')));
    this.box.onkeydown = e => { const was = this.open; if (e.key !== 'Escape' || !was) return; e.stopPropagation(); this.show(null); this.lines[was].head.focus(); };
    this.watch = new ResizeObserver(() => this.tell()); this.watch.observe(this.box); this.tell();
  }
  /** One question: its name, the answer, and the button that brings all back. Below it stands what one can choose, when it is open. */
  line(kind, name, every, list) {
    const id = `choose-${++count}`, answer = el('b'), all = button('All', () => { this.set(kind, new Set()); head.focus(); /* the button goes away */ }, 'all-back'), go = button('Play', () => this.toggle(), 'sign'), head = button('', () => this.show(this.open === kind ? null : kind), 'head'), body = el('div', { id, className: 'body', role: 'group', 'aria-label': name.slice(0, -1), hidden: true }, every, list);
    head.append(el('span', {}, name), ' ', answer); head.setAttribute('aria-controls', id); all.setAttribute('aria-label', kind === 'who' ? 'All play again' : 'All of the piece again'); this.lines[kind] = { head, answer, all, go, body }; return el('section', { className: `ask ${kind}` }, el('div', { className: 'line-' }, el('h3', {}, head), all, go), body);
  }
  /** A button of a list. list: the numbers of what it stands for, or null for all. */
  pick(kind, name, list, look = '', more, title = '') { const b = button('', () => this.press(kind, list), `pick ${look}`); b.append(el('span', {}, name), ...(more ? [' ', el('small', {}, more)] : [])); this.picks.push(Object.assign(b, { kind, list, title })); return b; }
  press(kind, list, quiet) { this.set(kind, list ? pressed(this[kind], list, (kind === 'who' ? this.players : this.places).length) : new Set(), quiet); }
  set(kind, set, quiet) { if (set.size === this[kind].size && [...set].every(i => this[kind].has(i))) return; this[kind] = set; kept = { score: this.score, who: this.who.size ? [...this.who].flatMap(i => this.players[i].voices) : null, what: [...this.what] }; this.tell(); this.changed?.(kind, quiet); }
  /** Does this player play? Is this place in the choice? */
  plays(i) { return !this.who.size || this.who.has(i); }
  sounds(i) { return !this.what.size || this.what.has(i); }
  get any() { return this.who.size + this.what.size > 0; }
  /** For rehearse(): the numbers of the places in the order of the piece, or null for all of it. */
  get where() { return this.what.size ? [...this.what].sort((a, b) => a - b) : null; }
  sentence(more) { return sentence({ ...this, ...more }); }
  /** What comes with the next bar line, see herald(): "From bar 25: the strings." */
  soon = herald(({ bar }) => `From bar ${bar}: ${this.who.size ? crew(this) : 'everybody'}.`);
  /** Opens one of the two lists, or closes both. */
  show(kind) {
    this.open = kind; const panel = this.box.closest('#part-panel'); panel?.parentNode.classList.toggle('choosing', !!kind); this.tell(); this.opened?.(kind); if (!panel) return;
    const b = panel.getBoundingClientRect(), a = (kind ? this.lines[kind].body.parentNode : this.box).getBoundingClientRect(); panel.scrollTop += kind ? shift(a, b) : Math.min(0, a.top - b.top);
  }
  /** The music plays now, or it rests. pause: what the button says while it plays. */
  going(on, pause = 'Pause') { for (const { go } of Object.values(this.lines)) go.textContent = on ? pause : 'Play'; }
  /** Writes the two answers and marks the buttons. Nothing changes its height, but one player alone has one line more: his part can be practiced. */
  tell() {
    if (this.take) this.take.hidden = this.who.size !== 1 && this.players.length > 1;
    for (const [kind, { head, answer, all, go, body }] of Object.entries(this.lines)) {
      const set = this[kind], open = this.open === kind, who = kind === 'who'; head.setAttribute('aria-expanded', open); body.hidden = !open; go.hidden = !open; all.hidden = open; all.disabled = !set.size;
      for (const t of who ? answers('Everybody', names(this.players, set), set.size, `${this.players.length} ${this.unit ?? 'players'}`) : answers('The whole piece', this.places.filter((_, i) => set.has(i)).map(p => p.name), set.size, `${this.places.length} places`)) { if (answer.textContent !== t) answer.textContent = t; if (answer.scrollWidth <= answer.clientWidth) break; }
    }
    for (const b of this.picks) { const set = this[b.kind], n = b.list?.filter(i => set.has(i)).length; b.setAttribute('aria-pressed', !b.list ? !set.size : n === b.list.length ? 'true' : n ? 'mixed' : 'false'); }
  }
  end() { this.watch.disconnect(); this.box.closest('#side')?.classList.remove('choosing'); }
}
