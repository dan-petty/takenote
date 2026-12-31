// The short test before the first exercise that compares the moment of a finger with the moment of a sound: he hears some clicks and taps with them. All rooms use this one, core/delay.js keeps the answer, and delayOf() in core/timing.js finds it.
// The clicks take the same way to the ear as those of the exercises: they are strokes of perform().
import { lastOf } from '../../core/beat.js';
import { button, el } from '../../core/notes.js';
import { delayOf } from '../../core/timing.js';
import { struck } from '../../sound/click.js';
import { perform } from '../../sound/perform.js';
/** So many clicks, their seconds, and so many at the beginning in which he only listens: nobody finds a tempo with the first one. */
const CLICKS = 12, GAP = .7, FREE = 4, BAR = 4;
const REST = 900, READ = 2000; // milliseconds after the last click in which a finger that still taps starts nothing, and those for the words at the end
const BEATS = Array.from({ length: CLICKS }, (_, i) => ({ t: i * GAP, end: (i + 1) * GAP, usual: GAP, k: i % BAR, of: BAR, size: 1, short: .6 }));
const round = by => Math.abs(Math.round(by * 100) * 10), thing = () => (matchMedia('(pointer:coarse)').matches ? 'phone' : 'device');
/** The value in words. */
const told = by => (round(by) < 20 ? 'Your taps and the clicks come together.' : by > 0 ? `The sound comes ${round(by)} ms late, and the page allows for it.` : `You tap ${round(by)} ms before the click. Most people do, and the page allows for it.`);
/** The quiet line beside the start of an exercise: the value, and the way to a new one. */
export function delayLine(delay, again) { const by = delay.by + (delay.own ?? 0); return el('p', { className: 'late' }, ...(delay.known ? [by > -.005 ? `Sound delay ${round(by)} ms.` : `You tap ${round(by)} ms before the sound.`, ' Other headphones? ', button('Measure again', again, 'inline'), '.'] : ['The delay of your sound is not measured. ', button('Measure it', again, 'inline'), '.'])); }

/**
 * sound: the player. delay: of core/delay.js. done(): it is measured, or he goes on without it: now the exercise goes on by itself. back(): he does not want it. beaten(show, beats): for a MetroGnome who beats the time with the clicks, and beaten(null) at their end.
 * Returns { node, first: the button that he taps, stop(): nobody sees the page any more, end() }.
 */
export function measure(sound, delay, { done, back, beaten }) {
  let show = null, taps = [], calm = 0, wait = 0; const says = el('p', { className: 'says', id: 'measure-says', role: 'status' }), lamps = el('div', { className: 'lamps', 'aria-hidden': 'true' }, Array.from({ length: BAR }, (_, i) => el('i', {}, String(i + 1)))), first = el('button', { type: 'button', className: 'line answer tap', 'aria-describedby': 'measure-says' }), more = el('div', { className: 'ways-on' });
  const node = el('section', { className: 'player measure' }, el('div', { className: 'head' }, el('h2', {}, 'How late is your sound?'), button('Back', back, 'line quit')), says, lamps, first, more, el('p', { className: 'late' }, 'If you do not hear the clicks well, tap with the numbers.', matchMedia('(pointer:fine)').matches && ' The space bar taps too.'));
  const lamp = k => [...lamps.children].forEach((e, i) => e.classList.toggle('on', i === k)), stop = () => { if (!show) return; const was = show; show = null; calm = performance.now() + REST; was.stop(); lamp(-1); says.setAttribute('aria-live', 'polite'); beaten?.(null); }, offer = text => { first.textContent = text; };
  /** What one sees goes by the clock of the ear, and only while the clicks go on. */
  const follow = () => { if (!show) return; const i = lastOf(BEATS, show.time(true)); lamp(i < 0 ? -1 : i % BAR); if (i >= FREE - 1 && first.textContent !== 'Tap') offer('Tap'); requestAnimationFrame(follow); };
  const begin = () => {
    taps = []; more.replaceChildren(); offer('Listen\u2026'); says.setAttribute('aria-live', 'off'); sound.wake(); show = perform([], sound, { strokes: BEATS.map(({ t, k }) => ({ role: k ? 'beat' : 'first', start: t })), lead: GAP, until: CLICKS * GAP, end: over, cut: halt }); beaten?.(show, BEATS); follow();
  };
  const over = () => {
    stop(); const own = taps.filter(t => t > (FREE - .3) * GAP), { by, ok } = delayOf(own, GAP); if (ok) { delay.set(by); first.inert = true; offer('\u2713'); says.textContent = `Thank you. ${told(delay.by)}`; wait = setTimeout(done, READ); return; }
    offer('Once more'); says.textContent = own.length ? 'The taps and the clicks do not come together yet. That is quite common. Listen to the first four once more, and then tap with each click.' : 'No taps came. Listen to the first four clicks, and then tap here with each one.';
    if (!delay.known) { more.inert = true; wait = setTimeout(() => { more.inert = false; }, REST); more.replaceChildren(button('Go on without it', () => { delay.skip(); done(); }, 'line')); more.scrollIntoView({ block: 'nearest' }); }
  };
  /** Also when the phone has ended the sound. */
  const halt = () => { if (!show) return; stop(); offer('Start the clicks'); };
  const hit = e => { if (e.timeStamp < calm) return; if (show) taps.push(show.heard(e.timeStamp)); else if (!first.inert) begin(); };
  first.onpointerdown = e => { if (e.button) return; e.preventDefault(); hit(e); }; first.onclick = e => { if (!e.detail) hit(e); /* a screen reader sends only this */ };
  /** The moment of a key is when it goes down, and a button hears of it only when it comes up. */
  const key = e => { if (![' ', 'Enter'].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey || (e.target !== first && /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(e.target.tagName)) || e.target.closest?.('dialog')) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat) hit(e); };
  for (const type of ['keydown', 'keyup']) addEventListener(type, key, true); offer('Start the clicks'); sound.ready(struck('beat').e.id).catch(() => {}); // the woodblock is here when he begins
  says.textContent = delay.known ? 'About ten seconds. Use the loudspeaker or the headphones that you want to play with. Listen to four clicks, and then tap with the next eight.' : `First a short test, about ten seconds. Your ${thing()} plays each sound a little late, and the page will allow for it. Listen to four clicks, and then tap with the next eight.`;
  return { node, first, stop: halt, end() { stop(); clearTimeout(wait); for (const type of ['keydown', 'keyup']) removeEventListener(type, key, true); } };
}
