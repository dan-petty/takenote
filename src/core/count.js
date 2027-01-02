// The number that the MetroGnome counts, beside him on the page. It stands still, and only its digit changes. A screen reader hears one sentence about the count, and not each number.
import { el } from './notes.js';
/** Its width and its height in css pixels. */
export const SPOT = [26, 36];
/** where(): its middle in css pixels of the stage, or null where it has no room. run(read, says): read() is the text for this moment, '' before the first number, and null when the count is over. says(): the sentence, '' while nobody counts. Without read all of it goes away. It has a loop of its own, because without motion nobody else draws. */
export function numbers(eng, where) {
  const home = eng.canvas?.parentElement, voice = home && (home.querySelector('.spoken') ?? home.appendChild(el('p', { className: 'spoken', role: 'status' }))); /* it is there before it speaks, or nobody hears it. The panel with the words is folded away on a phone */ let box = null, ask = 0;
  const away = () => { cancelAnimationFrame(ask); box.remove(); box = null; voice.textContent = ''; };
  return { run(read, says) {
    if (box) away(); if (!read) return; box = home.appendChild(el('b', { className: 'count', 'aria-hidden': 'true', hidden: true })); let said = '';
    const next = () => { const text = read(); if (text === null) return away(); const now = says(); if (now !== said) voice.textContent = said = now; const at = where(); box.hidden = text === '' || !at; if (box.textContent !== `${text}`) { box.textContent = text; eng.touch(); /* without motion the scene asks only then what it should say */ } if (at) box.style.transform = `translate(${Math.round(at.x - SPOT[0] / 2)}px,${Math.round(at.y - SPOT[1] / 2)}px)`; ask = requestAnimationFrame(next); }; next();
  } };
}
