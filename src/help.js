// The help box: how to move around, and the keys. A test compares the keys with those that app.js knows.
import { tellUs } from './core/notes.js'; import { letters } from './keys.js';
const el = (t, text, o, ...kids) => { const e = Object.assign(document.createElement(t), text != null && { textContent: text }, o); e.append(...kids); return e; };
/** Each row: the keys as app.js reads them, how they look on a keyboard, and what they do. */
export const KEYS = [
  [['/'], '/', 'Search'], [['t'], 'T', 'Guided tours'], [['s'], 'S', 'Share this drawing'], [['p'], 'P', 'Save the drawing as a PNG picture'], [['m'], 'M', 'Sound on or off'], [['1', '9', '0'], '1 to 9, 0', 'Change to one of the first ten scenes, in the order of the row'], [['[', ']'], '[ and ]', 'Change the style'],
  [['c'], 'C', 'Compare all styles'], [['l'], 'L', 'Show or hide the labels'], [['q', 'e'], 'Q and E', 'Turn to the left or right'], [['v'], 'V', 'View from above, or in perspective'], [['arrow'], 'Arrow keys', 'Turn in small steps'], [['+', '=', '-'], '+ and \u2212', 'Come closer or go away'], [['h'], 'H', 'Reset the view'], [['escape'], 'Esc', 'Close what is open, or go back one page'], [['?'], '?', 'This help'],
];
/** With a keyboard on the screen, the letters play. The commands above then need Shift. */
export const PLAY = [['A S D F G H J K L ;', 'The white keys, from a C upward'], ['W E T Y U O P', 'The black keys'], ['Z and X', 'One octave lower or higher'], ['Shift and a letter', 'The command of that letter in the list above'], ['A MIDI keyboard', 'Press \u201cMIDI\u201d beside the keys, and allow it in the browser']];
const TAKE = ['Choose one player, and press \u201cPractice this part\u201d', 'You play this part on your own instrument, and everybody else plays with you'];
const MOUSE = [['Drag', 'Move the drawing. In a score, drag along the tracks to look ahead or back'], ['Drag with the right button', 'Turn the drawing'], ['Mouse wheel, or pinch', 'Come closer or go away'], ['Click', 'Open a thing or its label. On an open part, a second click closes it again'], ['Click a player in a score', 'Only this one plays. More clicks add others, or take them out. On the Stage, open \u201cWho plays\u201d first'], TAKE, ['Right-click', 'Save as a PNG picture']];
const TOUCH = [['One finger', 'Move the drawing. In a score, pull along the tracks to look ahead or back'], ['Pinch', 'Come closer or go away. Two fingers also move the drawing'], ['Twist two fingers', 'Turn the drawing'], ['Two fingers side by side, up or down', 'Tilt the drawing'], ['Tap', 'Open a thing or its number. On an open part, a second tap closes it again'], ['Tap a player in a score', 'Only this one plays. More taps add others, or take them out. On the Stage, open \u201cWho plays\u201d first'], TAKE, ['Arrow button at the text', 'Fold the text away or bring it back']];
let dialog = null;
export function help() {
  if (!dialog) {
    const table = (name, rows, key) => { const t = el('table', null, {}, el('caption', name), el('tbody', null, {}, ...rows.map(([a, b]) => el('tr', null, {}, el('th', key ? null : a, { scope: 'row' }, ...(key ? [el('kbd', a)] : [])), el('td', b))))); return t; };
    const mouse = table('Mouse and trackpad', MOUSE), touch = table('Touch', TOUCH), keys = table('Keys', KEYS.map(k => k.slice(1)), true), play = table('Play an instrument', PLAY), finger = matchMedia('(pointer:coarse)').matches, box = el('input', null, { type: 'checkbox', checked: letters.on, onchange: () => { letters.on = box.checked; } }); const choice = el('label', null, {}, box, ' Letters, numbers and signs start commands and play notes');
    dialog = document.body.appendChild(el('dialog', null, { id: 'help', onclick: e => { if (e.target === dialog) dialog.close(); }, onkeydown: e => { e.stopPropagation(); if (e.key === '?') dialog.close(); } /* the keys of the drawing rest */ }, el('div', null, {}, el('h2', 'Help'), el('button', 'Close', { type: 'button', onclick: () => dialog.close() })), el('section', null, { tabIndex: 0 }, el('p', 'Something sounds wrong? ', {}, ...tellUs('sound')), ...(finger ? [touch, mouse, play, keys, choice] : [mouse, play, keys, choice, touch])))); dialog.setAttribute('aria-label', 'Help');
  }
  dialog.showModal();
}
