// The worker that engraves printed notes with abcjs, one line of the page at a time. An orchestra takes hundreds of milliseconds, and the page would stand still for that long. sheet.js sends { n, line }, where line is what engrave() takes, and gets { n, page }.
// The engraver comes alone, without the parser: 80 KB. The exact version keeps it the same, see score.js.
import Engraver from 'https://cdn.jsdelivr.net/npm/abcjs@6.7.3/src/write/engraver-controller.js/+esm';
import { signOf } from './printed.js';

/** The few things of a document that the engraver needs. A worker has none, and node has none either. The engraver measures only names and numbers, and em says how wide their letters are. */
let em = .53;
class Node_ {
  constructor(name) { Object.assign(this, { name, attrs: {}, children: [], style: {}, parentNode: null, textContent: '' }); }
  get parentElement() { return this.parentNode; } get firstChild() { return this.children[0] || null; } get className() { return { baseVal: this.attrs.class || '' }; }
  getAttribute(k) { return this.attrs[k] ?? null; } setAttribute(k, v) { this.attrs[k] = v; } setAttributeNS(_, k, v) { this.attrs[k] = v; } removeAttribute(k) { delete this.attrs[k]; } addEventListener() {}
  appendChild(c) { return this.insertBefore(c, null); } insertBefore(c, next) { c.parentNode?.removeChild(c); c.parentNode = this; const i = next ? this.children.indexOf(next) : -1; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; } removeChild(c) { this.children = this.children.filter(o => o !== c); c.parentNode = null; return c; }
  get words() { return [this.textContent, ...this.children.map(c => c.words)].join('') + (this.name === 'tspan' ? '\n' : ''); } getBBox() { const all = this.words.trimEnd().split('\n'), size = +this.attrs['font-size'] || 12; return { width: size * em * Math.max(...all.map(l => l.length)), height: size * 1.2 * all.length }; }
  set innerHTML(_) { this.children = []; } get outerHTML() { const safe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); return `<${this.name}${Object.entries(this.attrs).map(([k, v]) => ` ${k}="${safe(v)}"`).join('')}>${safe(this.textContent)}${this.children.map(c => c.outerHTML).join('')}</${this.name}>`; }
}
globalThis.document ??= (body => ({ body, querySelector: () => body, createElement: n => new Node_(n), createElementNS: (_, n) => new Node_(n), createTextNode: t => Object.assign(new Node_('tspan'), { textContent: t }) }))(new Node_('body'));

/** So far before the next sign, and above the staff, a comma for the breath begins. */
const COMMA = [7, 11];
/**
 * Engraves one line. rows: the voices, as printed() gives them, with only the bars of this line. from: the first of these bars. names: of the voices, or null. number: what stands over the first bar. letters: the size of names and numbers, and em: how wide a letter is, as a part of that. width: in pixels of the engraver, where the space between two staff lines is 7.75.
 * Returns { svg, width, high, top, bottom, bars, moments }. svg: the drawing as pieces of text, in which each note has data-sign, see signOf(). The page takes one piece after the other: an orchestra is a million letters. top, bottom: the outer staff lines. bars: [[bar, left, right]]. moments: [[place in whole notes, x]] for each moment of the music.
 */
export function engrave({ rows, fonts, from, names, number, letters = 11, em: wide = .53, width }) {
  em = wide;
  const font = { face: 'var(--font)', size: letters * .75, weight: 'normal', style: 'normal', decoration: 'none' }, copy = x => structuredClone(x) /* the engraver writes into what it gets */, staves = new Map();
  rows.forEach((r, i) => {
    const head = r.bars[0], all = r.bars.flatMap((b, i) => { const els = copy([...b.signs.filter(e => i || e.el_type === 'meter'), ...b.els]), timed = els.filter(e => e.duration); for (const e of els) { e.bar = from + i; for (const l of e.lyric || []) if (l.syllable) Object.assign(l, { syllable: `\u00a0${l.syllable}`, divider: `${l.divider.trim()}\u00a0` }); /* the engraver sets word beside word without a space */ } if (timed.length === 1 && timed[0].rest?.type === 'rest' && !timed[0].rest.upbeat) timed[0].rest.type = 'whole'; return els; });
    let under = 0; for (const e of all) { if (under > 0 && e.decoration?.includes('slide')) e.decoration = e.decoration.map(d => (d === 'slide' ? 'glide' : d)); for (const p of e.pitches ?? []) under += (p.startSlur?.length ?? 0) - (p.endSlur?.length ?? 0); } // under a slur a slide comes from the last note, see bent()
    for (const p of all.find(e => e.duration)?.pitches || []) if (p.endTie) p.endSlur = [...(p.endSlur || []), 'line']; // its tie comes from the line before: the engraver draws only the end of a slur, and that looks the same
    const s = staves.get(r.staff) || { clef: copy(head.clef), key: copy(head.key), voices: [], title: [], ...(!staves.size && number && { barNumber: number }) }; staves.set(r.staff, s); s.voices.push(all); if (names) s.title.push(names[i]);
  });
  const page = { media: 'screen', metaText: {}, metaTextInfo: {}, lines: [{ staff: [...staves.values()] }], getMeterFraction: () => ({ num: 0, den: 1 }) /* the engraver makes each rest of this length a whole one, also after the meter has changed. Above the bars do it */, formatting: { ...copy(fonts), voicefont: font, measurefont: font, stretchlast: .5, sysstaffsep: 21 } };
  const c = new Engraver(document.createElement('div'), { staffwidth: width - 14, paddingleft: 6, paddingright: 8, paddingtop: 0, paddingbottom: 0, selectTypes: false }); c.engraveABC(page);
  const g = page.lines[0].staffGroup, at = new Map(), mark = (sign, list) => { for (const e of list) e?.setAttribute('data-sign', sign); };
  for (const v of g.voices) for (const a of v.children) {
    const e = a.abcelem, group = a.elemset?.[0], [w] = [e.currentTrackWholeNotes].flat(); if (!e.duration || !group) continue; if (w !== undefined && !(at.get(w) >= a.x)) at.set(w, a.x); if (!e.pitches) continue;
    const small = a.extra.filter(c => /^noteheads/.test(c.c)); mark(signOf(e.startChar), small.length ? a.children.filter(c => !a.extra.includes(c)).map(c => c.graphelem) : [group]); small.forEach((c, i) => mark(signOf(e.startChar, i + 1), [c.graphelem]));
  }
  for (const v of g.voices) v.children.forEach(({ children: all }, i) => { const next = v.children[i + 1], comma = next && all.find(c => c.c === ',')?.graphelem; if (!comma) return; c.renderer.paper.svg.appendChild(comma); comma.setAttribute('d', comma.getAttribute('d').replace(/^M \S+ [^c]+/, `M ${next.x - COMMA[0]} ${v.staff.topLine - COMMA[1]}`)); }); // one breathes after the note. The engraver sets the comma over its head, and there it says: breathe now
  for (const v of g.voices) v.children.forEach((a, i) => { for (const d of bent(a, v.children.slice(0, i).findLast(b => b.heads?.[0]), v.staff)) { const line = document.createElementNS('', 'path'); for (const [k, x] of Object.entries({ d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round' })) line.setAttribute(k, x); c.renderer.paper.svg.appendChild(line); } });
  const lead = g.voices.map(v => v.children.slice(0, v.children.findIndex(a => !/^staff-extra/.test(a.type))).at(-1)).filter(Boolean), bars = []; let left = Math.max(...lead.map(a => a.x + a.w)) + 5;
  for (let k = from; k < from + rows[0].bars.length; k++) { const end = g.voices[0].children.findLast(a => a.type === 'bar' && a.abcelem.bar === k), x = end && end.x > left ? end.x : g.w; bars.push([k, left, x]); left = x; }
  return { svg: slim(c.renderer.paper.svg), width: Math.max(width, g.w + 14), high: c.renderer.y, top: g.staffs[0].topLine, bottom: g.staffs.at(-1).bottomLine, bars, moments: [...at].sort((a, b) => a[1] - b[1]) };
}

/** The signs that the engraver does not know, drawn as in printed jazz, as the ways of their lines. A fall goes down behind the note, a bend is a dip above it, and a slide under a slur is a line from the last head to this one. a: a note, last: the one before it. The five lines of the staff lie from step 2 to step 10. */
function bent(a, last, { topLine, bottomLine }) {
  const marks = a.abcelem?.decoration ?? [], head = a.heads?.[0], out = []; if (!head) return out; const y = step => bottomLine - (step - 2) * (bottomLine - topLine) / 8, n = v => +v.toFixed(1), parts = a => a.children.filter(c => /^(noteheads|accidentals|dots)/.test(c.c)), left = Math.min(...parts(a).map(c => c.x)), right = a => Math.max(...parts(a).map(c => c.x + c.w));
  if (marks.includes('fall')) out.push(`M ${n(right(a) + 2)} ${n(y(head.pitch) + 1)} c 5 0 8 4 9 11`); if (marks.includes('bend')) out.push(`M ${n(head.x - 2)} ${n(Math.min(topLine, y(a.top)) - 9)} c 2 7 ${n(head.w + 2)} 7 ${n(head.w + 4)} 0`);
  if (marks.includes('glide') && last) out.push(`M ${n(right(last) + 3)} ${n(y(last.heads[0].pitch))} L ${n(left - 3)} ${n(y(head.pitch))}`); return out;
}

const PIECE = 40000;
/** The text of a drawing without what it does not need: its title, the color of each part, the kind of each part, and numbers like 12.775000000000006. */
function slim(svg) {
  const out = ['']; for (const e of [...svg.children].flatMap(e => (/^g$/i.test(e.name ?? e.tagName) ? [...e.children] : /title|style/i.test(e.name ?? e.tagName) ? [] : [e]))) { if (out.at(-1).length > PIECE) out.push(''); out[out.length - 1] += e.outerHTML.replace(/ (class|data-name|text-decoration|font-style|font-weight)="[^"]*"| stroke="none"| fill="currentColor"/g, '').replace(/-?\d+\.\d{3,}/g, n => +(+n).toFixed(2)); } return out;
}

/** reply(answer): Returns the function that takes the messages. A line that it cannot engrave has the answer null, and sheet.js goes on with the next one. */
export const engraver = reply => ({ n, line }) => { let page = null; try { page = engrave(line); } catch (err) { console.warn('notes:', err); } reply({ n, page }); };
if (globalThis.WorkerGlobalScope && globalThis instanceof WorkerGlobalScope) { const take = engraver(m => postMessage(m)); onmessage = e => take(e.data); postMessage('here'); }
