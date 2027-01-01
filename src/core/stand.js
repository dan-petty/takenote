// The notes on a music stand, for a visitor who plays from them with an instrument in his hands: large, flat on the page, and they stand still. What moves is the place in them, and nobody has to turn a page, see standing() in band.js.
// All lines are engraved before the music begins. While it plays, only the column, one note and its letter change, so that a slow phone has time for the sound.
import { LOUD, placeAt } from './band.js';
import { head } from './board.js';
import { el } from './notes.js';
import { signOf, wide } from './printed.js';
import { engraved } from './sheet.js';

/** STEP: a step of the scale in the engraver, where a staff is 31 pixels high. LETTER: the size of a letter under a note, 28 pixels on the screen when the staff has 59. That is what one reads from one arm away. LARGE, GOOD: how much larger than in the engraver the print can be, and from which size on more bars are better than larger ones: a staff of 46 pixels, 8 mm on a phone. */
const STEP = 3.875, STAFF = 8 * STEP, LETTER = 14.7, LARGE = 3, GOOD = 1.5, AHEAD = 8, CLOSE = .5, TIGHT = .62 /* so much of its usual room a bar needs at least, and with letters under short notes */, CLEF = 23 /* so far a clef or the number of a bar goes above the staff */, MARK = 13 /* the room of a word like mf above a note */, BEAM = 2 /* so many steps more a beam needs than a stem, because it slopes */, AIR = 5, COLUMN = 21, whole = e => [e.currentTrackWholeNotes].flat()[0].toFixed(3);

/** How far a note with its stem goes above the staff. */
const tip = e => { const at = e.pitches[0].verticalPos; return (at - 10 + (at < 6 && e.duration < 1 ? 7 : 1)) * STEP; };
/**
 * How the notes of a player stand on W x H pixels: { bars: in a line, rows: lines at once, k: how large, up: from the upper edge of a line to its staff, down: from the staff to the foot of the letters, high: of a line, wide: in pixels of the engraver }.
 * He sees as many bars as possible in a size that he can read from one arm away, and on a small phone AHEAD of them, a little smaller. With all of them on the page nothing ever changes there. Else the number of lines is even, because the page has two halves.
 */
export function arranged(row, W, H, letters = true) {
  const n = row.bars.length, notes = row.bars.flatMap(b => b.els).filter(e => e.pitches), marked = e => (e.decoration?.some(d => LOUD.test(d)) ? MARK : 0);
  const foot = e => { const at = e.pitches[0].verticalPos; return (at < 6 || e.duration >= 1 ? 3 - at : 10 - at + (e.duration < .25) * BEAM) * STEP; } /* a stem goes down from the middle line on, and its beam is there */, up = Math.max(CLEF, ...notes.map(e => Math.max(0, tip(e)) + marked(e))), low = Math.max(0, ...notes.map(foot)), down = letters ? Math.max(7, low + 3) + .74 * LETTER : Math.max(12, low), high = up + STAFF + down + AIR;
  const all = [2, 4].flatMap(bars => { const count = Math.ceil(n / bars), most = Math.max(...Array.from({ length: count }, (_, i) => { const own = row.bars.slice(i * bars, (i + 1) * bars); return head({ bars: own }) + (letters && own.some(b => b.els.some(e => e.pitches && e.duration < .25)) ? TIGHT : CLOSE) * own.reduce((s, _, j) => s + wide([row], i * bars + j), 0); })); return Array.from({ length: count }, (_, i) => i + 1).filter(rows => rows === count || rows % 2 === 0).map(rows => ({ bars, rows, k: Math.min(LARGE, W / most, H / rows / high), most })); });
  const seen = a => Math.min(n, a.bars * a.rows), good = Math.min(GOOD, Math.max(...all.filter(a => seen(a) >= Math.min(n, AHEAD)).map(a => a.k))), { most, ...best } = all.filter(a => a.k >= good).sort((a, b) => seen(b) - seen(a) || b.k - a.k)[0];
  return { ...best, up, down, high, wide: Math.min(W / best.k, most * 1.45) };
}

const LOOK = `:host{display:block;position:relative;contain:strict}.line{position:absolute;left:0;right:0;opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s}.on{opacity:1;visibility:visible}:host([data-still]) .line{transition:none}svg{position:absolute;fill:currentColor;stroke:none;overflow:visible}text{font-family:var(--font)}
.light{color:var(--signal)}.light>*{fill:currentColor;stroke:currentColor;stroke-width:1px;stroke-linejoin:round}.light>text{stroke:none}.loud{font-family:Georgia,serif;font-style:italic}.now{position:absolute;left:0;top:0;background:var(--ink);opacity:.14}.rule{position:absolute;left:0;right:0;border-top:2px solid var(--ink)}[hidden]{display:none}@media(forced-colors:active){.light{color:Highlight}.now{background:none;opacity:1;border:2px solid Highlight}}`;

export class Stand {
  /** node: its size is the page. still: the visitor wants no motion, so the lines change at once. */
  constructor(node, still) { this.node = node; this.tree = node.attachShadow({ mode: 'open' }); node.toggleAttribute('data-still', !!still); this.job = 0; this.watch = new ResizeObserver(() => { if (this.what && (node.clientWidth !== this.W || node.clientHeight !== this.H)) this.show(this.what); }); this.watch.observe(node); }
  end() { this.job++; this.watch.disconnect(); }
  /** one: from print(). letters: a Map, sign -> letter, or null. at(w): the second in which a place of the music, in whole notes, is heard. linger: so many seconds the lines that are over stay there. Returns false when something newer came first, and null when the notes did not load. */
  async show(what) {
    const job = ++this.job, { one: { row, fonts }, letters, at, linger } = (this.what = what), W = (this.W = this.node.clientWidth), H = (this.H = this.node.clientHeight), p = arranged(row, W, H, !!letters), count = Math.ceil(row.bars.length / p.bars);
    const pages = await Promise.all(Array.from({ length: count }, (_, i) => { const bars = row.bars.slice(i * p.bars, (i + 1) * p.bars).map(({ els, signs, clef, key }) => ({ els: els.map(quiet), signs, clef, key })); return engraved({ rows: [{ staff: 0, bars }], fonts, from: i * p.bars, names: null, number: i ? i * p.bars + 1 : null, letters: 9, width: p.wide }); })); if (job !== this.job) return false; if (pages.includes(null)) return null;
    const widest = Math.max(...pages.map(s => s.width)), k = Math.min(p.k, W / widest) /* a few lines are wider than planned */, slot = Math.min(H / p.rows, p.high * k * 1.35), x0 = (W - widest * k) / 2, size = letters ? fitting(pages, row, letters) : 0, top = (H - slot * p.rows) / 2; this.marks = [];
    this.lines = pages.map((s, i) => {
      const view = `viewBox="0 ${s.top - p.up} ${widest} ${p.high}" style="left:${x0}px;top:0;width:${widest * k}px;height:${p.high * k}px"`, node = el('div', { className: 'line' }), own = new Map(row.bars.slice(i * p.bars, (i + 1) * p.bars).flatMap(b => b.els).filter(e => e.pitches).map(e => [whole(e), e]));
      const print = (text, x, y, size, more) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${size.toFixed(2)}" font-weight="700" ${more}</text>`, under = s.moments.map(([w, x]) => {
        const e = own.get(w.toFixed(3)), sign = e && signOf(e.startChar), text = sign && letters?.get(sign), loud = e?.decoration?.find(d => LOUD.test(d)); this.marks.push({ t: at(w), line: i, x: x0 + (x + 5) * k, sign });
        return (text ? print(text, x + 5, s.top + STAFF + p.down, size, `text-anchor="middle" data-sign="${sign}">${text[0]}${text[1] ? `<tspan font-size="${(size * .8).toFixed(2)}">${text.slice(1)}</tspan>` : ''}`) : '') + (loud ? print(loud, x + 5, s.top - Math.max(0, tip(e)) - 4, 14, `text-anchor="middle" class="loud">${loud}`) : '');
      }).join('');
      node.style.height = `${p.high * k}px`; node.innerHTML = `<svg ${view}>${s.svg.join('')}${under}</svg><svg class="light" ${view}></svg>`; return node;
    }); this.marks.sort((a, b) => a.t - b.t); this.signs = new Map(); for (const node of this.lines) for (const e of node.querySelectorAll('[data-sign]')) { const s = e.dataset.sign; this.signs.set(s, [...(this.signs.get(s) || []), { e, light: node.lastChild }]); }
    this.column = el('i', { className: 'now', hidden: true }); this.rule = el('i', { className: 'rule', hidden: true }); Object.assign(this.column.style, { width: `${COLUMN * k}px`, height: `${(p.high - AIR / 2) * k}px` }); Object.assign(this, { rows: p.rows, slot, top, off: top + (slot - p.high * k) / 2, wide: COLUMN * k, linger, shown: '', last: null, lit: [] });
    this.tree.replaceChildren(el('style', { textContent: LOOK }), this.column, this.rule, ...this.lines); this.place(this.now ?? -Infinity); return true;
  }
  /** The place that one hears at second t. Call it in each picture: it changes something only with a new note. Before the first note the column waits there. */
  place(t) {
    this.now = t; if (!this.marks?.length) return; const { i, heard, lines } = placeAt({ marks: this.marks, n: this.lines.length, room: this.rows, linger: this.linger }, t), m = this.marks[i], half = this.rows / 2, key = lines.join();
    if (key !== this.shown) { this.shown = key; this.slots = new Map(lines.flatMap((l, k) => (l === null ? [] : [[l, k]]))); this.lines.forEach((node, l) => { const k = this.slots.get(l); node.classList.toggle('on', k !== undefined); if (k !== undefined) node.style.top = `${this.off + k * this.slot}px`; }); this.rule.hidden = !(lines[half] >= 0) || lines[half] === lines[half - 1] + 1; this.rule.style.top = `${this.top + half * this.slot - 1}px`; }
    const state = heard ? i : -1; if (state === this.last) return; this.last = state; this.column.hidden = false; this.column.style.transform = `translate(${m.x - this.wide / 2}px,${this.off + this.slots.get(m.line) * this.slot}px)`;
    for (const e of this.lit) e.remove(); this.lit = heard ? (this.signs.get(m.sign) || []).map(({ e, light }) => { const c = e.cloneNode(true); light.append(c); return c; }) : [];
  }
}
/** A word like mf gets no room of its own from the engraver: above the staff it would need a third of a line, and below it is the place of the letters. So the page writes it, close above its note. */
const quiet = e => (e.decoration ? { ...e, decoration: e.decoration.filter(d => !LOUD.test(d)) } : e);
/** The size of the letters: all equal, and so small that the closest two of them do not touch. */
function fitting(pages, row, letters) {
  const by = new Map(row.bars.flatMap(b => b.els).filter(e => e.pitches).map(e => [whole(e), letters.get(signOf(e.startChar))])), broad = t => .72 + .4 * (t.length - 1); let size = LETTER;
  for (const { moments } of pages) { const all = moments.map(([w, x]) => [x, by.get(w.toFixed(3))]).filter(([, t]) => t); all.forEach(([x, t], i) => { if (i) size = Math.min(size, (x - all[i - 1][0] - 1) * 2 / (broad(t) + broad(all[i - 1][1]))); }); } return size;
}
