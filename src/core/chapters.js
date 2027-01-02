// The named places of a long piece: a row between the drawing and the printed notes. So one sees them beside the music, also on a phone that has folded the text. Nothing in it changes its size while the music plays.
import { button, el } from './notes.js';
import { clock, heard } from './pace.js';
import { starter } from './sheet.js';

export class Chapters {
  /** places: [{ at, name, text }], at in seconds. length: of the piece. toggle(): Play or Pause. seek(t): play from there. still: nothing glides. */
  constructor({ places, length, toggle, seek, still }) {
    Object.assign(this, { places, still, names: places.map(p => button(p.name, () => seek(p.at))), go: starter(toggle, true), now: document.createTextNode(''), whole: document.createTextNode(''), t: 0, k: -1 }); this.row = el('div', { className: 'names' }, this.names);
    this.box = el('section', { id: 'places', 'aria-label': 'Places in the piece' }, this.go, el('p', {}, el('span', {}, this.now), el('span', { className: 'all' }, this.whole)), this.row);
    this.only(() => true, [{ edge: 0, to: length }]);
  }
  /** Which places one hears, as on(number), and the stretches of the music, [{ edge, to }] in seconds. The time counts only these, and the names of the others are crossed out. */
  only(on, blocks) { this.blocks = blocks; this.whole.data = ` of ${clock(Math.round(heard(blocks)))}`; this.names.forEach((b, i) => { b.classList.toggle('out', !on(i)); b.title = on(i) ? '' : 'Left out. A press brings it back.'; }); this.at(this.t); }
  /** The music is at second t. Returns true when that is another place than before. */
  at(t) {
    this.t = t; const text = clock(heard(this.blocks, t)), k = Math.max(0, this.places.findLastIndex(p => p.at <= t + .02)); if (text !== this.now.data) this.now.data = text; /* a new element would make the browser look at the whole page again, for the rules with body:has() */ if (k === this.k) return false; this.names[this.k]?.removeAttribute('aria-current'); this.names[k].setAttribute('aria-current', 'true'); this.k = k;
    this.row.scrollTo?.({ left: this.names[k].offsetLeft - 34 /* a piece of the one before stays in sight */, behavior: this.still ? 'auto' : 'smooth' }); return true;
  }
}
