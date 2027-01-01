// Printed notes on a board that stands in the drawing: a question of the note-reading game, or a line to play. The notes are the same print as the strip below the drawing, see sheet.js. They are a part of the page and not of the picture, so they stay sharp on each screen and in each style, and a phone draws nothing again for a new question.
import { el } from './notes.js';
import { printed, lines, signOf, tall, wide } from './printed.js';
import { engraved } from './sheet.js';

const pic = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
/** The signs of the game. Each has its own shape, because a color alone says nothing to some eyes. */
const PICS = { now: 'M8 13.500 2.500 4.500h11z', yes: 'M2 8.500l2-2 3 3 5.500-6 2 2-7.500 8z', no: 'M3.500 2 8 6.500 12.500 2 14 3.500 9.500 8l4.500 4.500-1.500 1.500L8 9.500 3.500 14 2 12.500 6.500 8 2 3.500z', early: 'M12 2.500v11L3 8z', late: 'M4 2.500v11L13 8z', missed: 'M2.500 7h11v2h-11z' };
const LOOK = `:host{display:block;position:absolute;inset:0;overflow:hidden}.page>*{position:absolute}svg{fill:currentColor;stroke:none;overflow:visible}text{font-family:var(--font)}.light{color:var(--signal)}.light>*{fill:currentColor;stroke:currentColor;stroke-width:1.5px;stroke-linejoin:round}
.mark{display:flex;align-items:center;gap:1px;transform:translateX(-50%);font:600 15px/18px var(--font);white-space:nowrap}.mark svg{width:13px;height:13px}.tight{flex-direction:column;gap:0;font-size:12px;line-height:12px}.tight svg{width:9px;height:9px}@media(forced-colors:active){.light{color:Highlight}}`;

/** How large the print is at most and at least, as a part of the size in the engraver, where the space between two lines is 7.75 pixels. A clef needs CLEF of these pixels and a sign of the key SIGN. OVER, UNDER: room above and below each line for marks and names, in pixels of the page. */
const LARGE = 3, SMALL = .64, CLEF = 34, SIGN = 11, METER = 22, END = 14, CLOSE = .78 /* the engraver may set long notes closer than usual */, OVER = 14, UNDER = 24, THREE = 14 /* the number below three notes with one beam */, LEAST = 300, MOST = 620, NAME = 28 /* a sign and a name side by side; where notes are closer, the name stands below its sign */;

/** One voice of a score as show() wants it. row: from printed() or readAs(). from, n: which bars; nothing for all of them. fonts: from the score. Music from the middle of a piece gets the meter that counts there. */
export function print(score, row = printed(score.tune)[0], from = 0, n = row.bars.length) {
  const bars = row.bars.slice(from, from + n), meter = row.bars.slice(0, from + 1).flatMap(b => [...b.signs, ...b.els]).findLast(e => e.el_type === 'meter'), [first] = bars; if (meter && first && !first.signs.some(e => e.el_type === 'meter')) bars[0] = { ...first, signs: [...first.signs, meter] };
  return { row: { staff: 0, bars }, fonts: Object.fromEntries(Object.entries(score.tune.formatting).filter(([k]) => /font$|^(percmap|graceSlurs|flatbeams)$/.test(k))) };
}
/** The room of the clef, the key and the meter at the beginning of a line. */
export const head = ({ bars: [b] }) => CLEF + SIGN * (b.key?.accidentals?.length || 0) + (b.signs.some(e => e.el_type === 'meter') ? METER : 0) + END;
/** The largest print with which all the rows have room on a board of W x H pixels: { k, up, high, wide, split }. up: from the upper edge of a line to its highest staff line. split: the lines of each row, [[first bar, bar after the last]]. So the staff stays in its place from question to question. */
export function plan(rows, W, H) {
  W -= 14; // the engraver can need a little more than wide() says
  const three = rows.some(r => r.bars.some(b => b.els.some(e => e.startTriplet))) * THREE, line = rows.every(r => r.bars[0].clef?.stafflines === 1) /* a rhythm on one line has nothing above it */, over = line ? 0 : OVER;
  const sizes = rows.map(r => r.bars.map((_, i) => wide([r], i) * CLOSE)); for (let k = LARGE; ; k *= .95) {
    const room = r => W / k - head(r), split = sizes.map((w, i) => lines(w, Math.max(40, room(rows[i])))), sums = split.map((s, i) => Math.max(...s.map(([a, b]) => sizes[i].slice(a, b).reduce((x, y) => x + y, 0))) + head(rows[i])), all = split.flatMap((s, i) => s.map(([a, b]) => tall([rows[i]], a, b))), up = Math.max(...all.map(t => t[0])) - 5 * line, high = up + Math.max(...all.map(([a, b]) => b - a)) + three + (over + UNDER) / k, most = Math.max(...split.map(s => s.length));
    if (k < SMALL || (most * high * k <= H && Math.max(...sums) * k <= W)) return { k, up: up + over / k, high, wide: Math.min(W / k, Math.max(...sums) * 1.4), split };
  }
}

export class Board {
  /** corners: [top left, top right, bottom left] of the paper in the drawing. press(event): the visitor touches it. */
  constructor(eng, corners, press) {
    Object.assign(this, { eng, corners, job: 0, last: [], signs: new Map(), spots: new Map(), lit: [], marks: new Map() }); this.paper = el('div'); this.tree = this.paper.attachShadow({ mode: 'open' }); this.tree.append(el('style', { textContent: LOOK }), (this.page = el('div', { className: 'page' })));
    this.node = el('div', { className: 'board', 'aria-hidden': 'true' }, this.paper); this.node.paint = ctx => this.paint(ctx); if (press) this.node.onpointerdown = press; eng.canvas.parentElement.append(this.node); this.place();
  }
  end() { this.job++; this.node.remove(); }
  /** Lays the page on its place in the drawing: the view has no perspective, so three corners say all. Call it in each picture. Without a change it does nothing. When the board has become much larger or smaller, the notes get a new plan. */
  place() {
    const [a, b, c] = this.corners.map(p => this.eng.project(p)), now = [a.x, a.y, b.x, b.y, c.x, c.y]; if (now.every((v, i) => Math.abs(v - this.last[i]) < .02)) return; this.last = now; const W = Math.min(MOST, Math.max(LEAST, Math.round(Math.hypot(b.x - a.x, b.y - a.y))));
    const front = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0; this.node.style.visibility = front ? '' : 'hidden'; if (!front) return; if (!this.W || Math.abs(W / this.W - 1) > .12) { this.W = W; this.H = Math.round(W * this.corners[2].distanceTo(this.corners[0]) / this.corners[1].distanceTo(this.corners[0])); Object.assign(this.node.style, { width: `${this.W}px`, height: `${this.H}px` }); this.again?.(); }
    this.map = [(b.x - a.x) / this.W, (b.y - a.y) / this.W, (c.x - a.x) / this.H, (c.y - a.y) / this.H, a.x, a.y]; this.node.style.transform = `matrix(${this.map.map(v => +v.toFixed(5))})`;
  }
  /** Shows a print, see print(). among: all prints of the round, so that they get the same size. The old notes stay until the new ones are ready. Returns false when something newer came first, or when the notes did not load. */
  async show(one, among = [one], old = null) {
    const job = ++this.job, at = among.indexOf(one), bars = one.row.bars; let W, p, split, all; this.again = null;
    do { W = this.W; p = plan(among.map(o => o.row), W, this.H); split = p.split[at]; all = await Promise.all(split.map(([a, b]) => engraved({ rows: [{ staff: 0, bars: bars.slice(a, b).map(({ els, signs, clef, key }) => ({ els, signs, clef, key })) }], fonts: one.fonts, from: a, names: null, number: null, letters: 12 / p.k, width: p.wide }))); if (job !== this.job) return false; if (all.includes(null)) return null; } while (W !== this.W); // the board can grow on the way
    const { up } = p, most = Math.max(p.wide, ...all.map(s => s.width)), k = Math.min(p.k, (W - 6) / most) /* a few lines are wider than planned */, x0 = (W - most * k) / 2, y0 = (this.H - split.length * p.high * k) / 2;
    const page = el('div', { className: 'page' }), signs = new Map(), spots = new Map();
    all.forEach((s, i) => {
      const y = y0 + i * p.high * k, w = Math.max(p.wide, s.width), view = `viewBox="0 ${s.top - up} ${w} ${p.high}" style="left:${x0}px;top:${y}px;width:${w * k}px;height:${p.high * k}px"`, box = el('div'); box.innerHTML = `<svg ${view}>${s.svg.join('')}</svg><svg class="light" ${view}></svg>`; const [svg, light] = box.children; page.append(svg, light);
      const xs = new Map(s.moments.map(([t, x]) => [t.toFixed(3), x0 + (x + 5) * k])); for (const e of bars.slice(...split[i]).flatMap(b => b.els)) if (e.pitches) spots.set(signOf(e.startChar), { x: xs.get([e.currentTrackWholeNotes].flat()[0].toFixed(3)), y, foot: y + p.high * k - UNDER }); for (const e of svg.querySelectorAll('[data-sign]')) { const s = e.dataset.sign; signs.set(s, [...(signs.get(s) || []), { e, light }]); }
    });
    this.page.replaceWith(page); Object.assign(this, { page, signs, spots, lit: [], marks: new Map(), tight: [...spots.values()].some((s, i, all) => i && s.y === all[i - 1].y && s.x - all[i - 1].x < NAME), again: () => this.show(one, among, this.marks) }); for (const [, [act, ...o]] of old || []) this[act](...o); return true; // in another size, what was marked is marked again
  }
  /** The signs of the notes that sound now, and no others. */
  light(signs) { const key = signs.join(); if (key === this.lit.key) return; for (const e of this.lit) e.remove(); this.lit = Object.assign(signs.flatMap(s => (this.signs.get(String(s)) || []).map(({ e, light }) => { const c = e.cloneNode(true); light.append(c); return c; })), { key }); }
  /** A sign at a note, and a word or a name beside it, below the staff. kind: one of PICS, or '' for the word alone. A new one takes the place of the old one. */
  mark(sign, kind, text = '') { const s = this.spots.get(String(sign)); if (!s) return; this.marks.set(sign, ['mark', sign, kind, text]); s.mark?.remove(); this.page.append((s.mark = this.put(kind, text, s.x, s.foot + 3))); }
  /** An arrow above the note that is asked now, or none. */
  point(sign) { const s = this.spots.get(String(sign)); this.marks.set('now', ['point', sign]); this.arrow?.remove(); if (s) this.page.append((this.arrow = this.put('now', '', s.x, s.y - 1))); }
  put(kind, text, x, y) { const m = el('span', { className: `mark${text && this.tight ? ' tight' : ''}` }, text); if (kind) m.insertAdjacentHTML('afterbegin', pic(PICS[kind])); Object.assign(m.style, { left: `${x}px`, top: `${y}px` }); return m; }
  clear() { this.marks.clear(); for (const m of this.page.querySelectorAll('.mark')) m.remove(); }
  /** Covers a note, or shows it again. */
  hide(sign, on) { this.marks.set(`${sign} hidden`, ['hide', sign, on]); for (const { e } of this.signs.get(String(sign)) || []) e.style.visibility = on ? 'hidden' : ''; }
  /** Draws the board into a saved picture, see picture.js. ctx has the pixels of the stage. */
  paint(ctx) {
    if (this.node.style.visibility === 'hidden') return; const css = e => getComputedStyle(e), font = css(this.node).fontFamily; ctx.save(); ctx.transform(...this.map); ctx.fillStyle = css(this.node).backgroundColor; ctx.fillRect(0, 0, this.W, this.H);
    const draw = (svg, x, y, k, vx = 0, vy = 0) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-vx, -vy); ctx.fillStyle = css(svg).color; for (const e of svg.querySelectorAll('path, text')) { if (css(e).visibility === 'hidden') continue; if (e.tagName === 'path') ctx.fill(new Path2D(e.getAttribute('d'))); else { ctx.font = `${e.getAttribute('font-size')}px ${font}`; ctx.textAlign = 'center'; ctx.fillText(e.textContent, +e.getAttribute('x'), +e.getAttribute('y')); } } ctx.restore(); };
    for (const svg of this.page.querySelectorAll(':scope > svg')) { const { x, y, width: w } = svg.viewBox.baseVal, k = parseFloat(svg.style.width) / w; draw(svg, parseFloat(svg.style.left), parseFloat(svg.style.top), k, x, y); }
    for (const m of this.page.querySelectorAll('.mark')) { const w = m.offsetWidth, x = parseFloat(m.style.left) - w / 2, y = parseFloat(m.style.top), svg = m.querySelector('svg'), tight = m.matches('.tight'); if (svg) draw(svg, tight ? x + w / 2 - 4.5 : x, tight ? y : y + 2.5, (tight ? 9 : 13) / 16); ctx.fillStyle = css(m).color; ctx.font = `600 ${tight ? 12 : 15}px ${font}`; ctx.textAlign = 'right'; ctx.fillText(m.textContent, x + w, y + (tight ? (svg ? 19 : 10) : 14)); } ctx.restore();
  }
}
