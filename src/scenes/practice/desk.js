// The desk of the conductor: a strip above the printed notes. It shows the tempo beside the one that this page proposes, the loudness beside the wish of the composer, the beats of the bar, and where the music is.
import { button, el } from '../../core/notes.js';
const WIDE = 55, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), arc = (deg, r) => { const a = deg * Math.PI / 180; return [50 + r * Math.sin(a), 44 - r * Math.cos(a)]; }; // how far the needle goes to each side
const pic = (box, inner) => { const d = el('div'); d.innerHTML = `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`; return d; };

/** stop(): the visitor has had enough. loud: the hand gives the loudness. Returns { node, say(text), beat(k, of), tempo(part, number, mark), wish(want, have), end() }. */
export function desk({ stop, loud }) {
  const [a, b] = [arc(-WIDE, 38), arc(WIDE, 38)], tick = r => arc(0, r).map(v => v.toFixed(1)).join(' '), dial = pic('0 0 100 50', `<path d="M${a} A38 38 0 0 1 ${b}"/><path class="mark" d="M${tick(33)} L${tick(44)}"/><path class="needle" d="M50 44 L50 12"/><circle cx="50" cy="44" r="3"/>`), wedge = pic('0 0 100 50', '<path d="M4 25 L96 6 M4 25 L96 44"/><path class="fill"/><path class="want" d="M0 0 V50"/>');
  const needle = dial.querySelector('.needle'), fill = wedge.querySelector('.fill'), want = wedge.querySelector('.want'), number = el('span', { className: 'number' }), said = el('p', { className: 'said', role: 'status' }), lamps = el('div', { className: 'beats', 'aria-hidden': 'true' }), halt = button('Stop', stop, 'halt'); dial.className = 'dial'; wedge.className = 'wedge'; dial.title = 'Your tempo. The line in the middle is the tempo that this page proposes.'; wedge.title = 'Your loudness. The line is what the composer wants.'; dial.append(number);
  const node = el('section', { id: 'desk', 'aria-label': 'Conducting' }, halt, dial, loud && wedge, el('div', { className: 'where' }, said, lamps)); document.body.insertBefore(node, document.getElementById('keys')); let was = '', on = -1; const put = (e, k, v) => { if (e.getAttribute(k) !== v) e.setAttribute(k, v); };
  const wish = (w, have) => { if (!loud) return; const x = v => (4 + 92 * v).toFixed(1); put(want, 'transform', `translate(${x(w)} 0)`); const h = have == null ? 0 : have, y = 19 * h; put(fill, 'd', `M4 25 L${x(h)} ${(25 - y).toFixed(1)} V${(25 + y).toFixed(1)}Z`); }; wish(.5);
  return {
    node, halt, say(text) { if (text !== was) said.textContent = was = text; },
    /** quiet: a screen reader must not talk over the music. */
    quiet(on) { said.setAttribute('aria-live', on ? 'off' : 'polite'); },
    beat(k, of) { if (lamps.children.length !== of) { lamps.replaceChildren(...Array.from({ length: of }, (_, i) => el('i', {}, String(i + 1)))); on = -1; } if (k !== on) { lamps.children[on]?.classList.remove('on'); lamps.children[(on = k)]?.classList.add('on'); } },
    /** part: the tempo as a part of the proposed one; the needle goes to its end at half and at twice the tempo. */
    tempo(part, bpm) { put(needle, 'transform', `rotate(${(clamp(Math.log2(part), -1, 1) * WIDE).toFixed(1)} 50 44)`); const t = bpm ? String(Math.round(bpm)) : ''; if (number.textContent !== t) number.textContent = t; },
    wish, end() { node.remove(); },
  };
}
