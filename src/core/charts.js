// Small charts beside a drawing: bars over the years, and the range of an instrument on a keyboard.
import { isBlack, pretty } from './music.js';
const NS = 'http://www.w3.org/2000/svg';
function sheet(w, h, look, label) { const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('class', `line-chart ${look}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); return [svg, (t, a, text) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; svg.append(e); return e; }]; }
/** items: [{ n, name, foot }]. now: the item that stands out. root: true draws the square root, so that a very large value does not flatten the others. say: item => the text over the bar. go: a click on a bar. */
export function bars({ items, now, go, root = false, say = i => i.n }) {
  const W = 320, H = 76, w = W / items.length, f = v => (root ? Math.sqrt(v) : v), top = f(Math.max(...items.map(i => i.n))), [svg, add] = sheet(W, H, 'bars', items.map(i => `${i.name}: ${i.n}`).join(', '));
  /** A word belongs to its bar: it stands over the middle of it, or at an end of the chart it begins or ends with the bar. */
  const word = (i, y, text, look = {}) => { const x = (i + .5) * w, half = text.length * 3.6; add('text', { ...look, y, ...(x < half ? { x: i * w + 1, 'text-anchor': 'start' } : x > W - half ? { x: (i + 1) * w - 1, 'text-anchor': 'end' } : { x, 'text-anchor': 'middle' }) }, text); };
  items.forEach((it, i) => { const h = it.n ? Math.max(it === now ? 4 : 2 /* it has a light edge */, f(it.n) / top * 46) : 0, b = add('rect', { class: it === now ? 'at' : 'bar', x: i * w + 1, y: 60 - h, width: w - 2, height: h }); b.append(Object.assign(document.createElementNS(NS, 'title'), { textContent: `${it.name}: ${it.n}` })); if (it === now) { /* the number has a row of its own above all bars, and a line leads down to its bar */ if (h < 44) add('line', { x1: (i + .5) * w, x2: (i + .5) * w, y1: 13, y2: 60 - h }); word(i, 10, String(say(it)), { class: 'now' }); word(i, 73, String(it.foot ?? it.name)); } });
  add('line', { class: 'base', x1: 0, x2: W, y1: 60, y2: 60 }); if (go) { svg.style.cursor = 'pointer'; svg.onclick = e => { const b = svg.getBoundingClientRect(); go(items[Math.min(items.length - 1, Math.max(0, Math.floor((e.clientX - b.left) / b.width * items.length)))]); }; } return svg;
}
const LOW = 12, HIGH = 120, whites = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i).filter(n => !isBlack(n));
/** A small keyboard with the notes from low to high in ink, middle C with a dot, and a ring on each open string. own: the keys of an instrument that has only some notes. play: a click on a key. */
export function strip({ low, high, strings = [], own, play }) {
  const W = 320, w = W / whites.length, at = n => { const i = whites.indexOf(isBlack(n) ? n - 1 : n); return isBlack(n) ? (i + 1) * w - w * .3 : i * w; }, [svg, add] = sheet(W, 58, 'strip keys', `From ${pretty(low)} to ${pretty(high)}`), on = n => (own ? own.has(n) : n >= Math.floor(low) && n <= Math.ceil(high));
  for (const black of [false, true]) for (let n = LOW; n <= HIGH; n++) if (isBlack(n) === black) { const k = add('rect', { class: `${black ? 'black' : 'white'}${on(n) ? ' in' : ''}`, x: at(n), y: 8, width: black ? w * .6 : w, height: black ? 19 : 32 }); k.dataset.note = n; }
  add('circle', { class: 'middle', cx: at(60) + w / 2, cy: 35, r: 1.6 }); for (const n of strings) add('circle', { class: 'open', cx: at(n) + (isBlack(n) ? w * .3 : w / 2), cy: 4, r: 2.4 });
  const mid = (x, room) => Math.min(W - room, Math.max(room, x)), a = mid(at(low), 12), b = mid(at(high) + w, 12); if (b - a < 30) add('text', { x: mid((a + b) / 2, 20), y: 54, 'text-anchor': 'middle' }, high - low < 1 ? pretty(low) : `${pretty(low)} to ${pretty(high)}`); else { add('text', { x: a, y: 54, 'text-anchor': 'middle' }, pretty(low)); add('text', { x: b, y: 54, 'text-anchor': 'middle' }, pretty(high)); }
  if (play) { svg.style.cursor = 'pointer'; svg.onclick = e => { const n = +e.target.dataset?.note; if (n && on(n)) play(n); }; } return svg;
}
