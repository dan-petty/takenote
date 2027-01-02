// The arrow at the lower edge of a panel that goes on below. The style alone draws it and takes it away, see goes-on in app.css. Here is only what a press on it does: the text goes on.
/** So much of what one has read stays in view, and so far above its lower edge, with its padding, the strip with the arrow can begin. */
export const STAYS = 66, STRIP = 44;
/** The panel to which a click on the arrow belongs, or null. The arrow is no element of its own, so the click says the panel itself, and for the grid of all styles the page. look(e): the style of the arrow of e. */
export function pressed({ target, clientY }, look = e => getComputedStyle(e, '::after')) {
  const panel = target === document.body ? document.getElementById('grid') : target; if (!(panel?.scrollHeight > panel?.clientHeight)) return null; const { visibility, animationName } = look(target);
  return animationName === 'goes-on' && visibility === 'visible' && clientY > panel.getBoundingClientRect().bottom - STRIP ? panel : null;
}
/** So far a press moves a text that is so high. */
export const onward = high => Math.max(STRIP, high - STAYS);
globalThis.document?.addEventListener?.('click', e => { const panel = pressed(e); panel?.scrollBy({ top: onward(panel.clientHeight), behavior: 'still' in document.documentElement.dataset ? 'auto' : 'smooth' }); });
