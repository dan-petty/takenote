// The named places of a long piece: a row between the drawing and the printed notes. So one sees them beside the music, also on a phone that has folded the text. Nothing in it changes its size while the music plays.
import { button, el } from './notes.js';
import { clock } from './pace.js';
import { starter } from './sheet.js';

export class Chapters {
  /** places: [{ at, name, text }], at in seconds. length: of the piece. title: what the folded text says before the music begins. toggle(): Play or Pause. seek(t): play from there. still: nothing glides. */
  constructor({ places, length, title, toggle, seek, still }) {
    Object.assign(this, { places, still, names: places.map(p => button(p.name, () => seek(p.at))), go: starter(toggle, true), now: document.createTextNode(''), k: -1 }); this.row = el('div', { className: 'names' }, this.names);
    this.box = el('section', { id: 'places', 'aria-label': 'Places in the piece' }, this.go, el('p', {}, el('span', {}, this.now), el('span', { className: 'all' }, ` of ${clock(Math.round(length))}`)), this.row);
    this.words = el('span', { className: 'turns' }, [title, ...places.map(p => p.text)].map(t => el('span', {}, t))); this.say(title); this.at(0); // all of them lie in one place, so the bar is always as high as the longest one needs
  }
  /** The music is at second t. Returns true when that is another place than before. */
  at(t) {
    const text = clock(t), k = Math.max(0, this.places.findLastIndex(p => p.at <= t + .02)); if (text !== this.now.data) this.now.data = text; /* a new element would make the browser look at the whole page again, for the rules with body:has() */ if (k === this.k) return false; this.names[this.k]?.removeAttribute('aria-current'); this.names[k].setAttribute('aria-current', 'true'); this.k = k;
    this.row.scrollTo?.({ left: this.names[k].offsetLeft - 34 /* a piece of the one before stays in sight */, behavior: this.still ? 'auto' : 'smooth' }); return true;
  }
  /** What the folded text says: one of its texts, or its title. */
  say(text) { const all = [...this.words.children], now = all.find(e => e.textContent === text) ?? all[0]; for (const e of all) e.classList.toggle('on', e === now); }
}
