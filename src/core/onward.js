// The arrow at the lower edge of a panel that goes on below. The style alone draws it and takes it away, see goes-on in app.css. Here is only what a press on it does: the text goes on.
/** So much of what one has read stays in view, and so far above its lower edge, with its padding, the strip with the arrow can begin. In the grid of all styles it has no padding, and a picture lies under it. */
export const STAYS = 66, STRIP = 44, THIN = 24;
/** The panel to which a click on the arrow belongs, or null. The arrow is no element of its own, so the click says the panel itself, and in the grid the picture under it. A key presses only what it stands on. look(e): the style of the arrow of e. */
export function pressed({ target, clientY, detail }, look = e => getComputedStyle(e, '::after')) {
  const grid = target.closest?.('#grid'), panel = grid ?? target; if (!detail || !(panel.scrollHeight > panel.clientHeight)) return null; const { visibility, animationName } = look(grid ? document.body : panel);
  return animationName === 'goes-on' && visibility === 'visible' && clientY > panel.getBoundingClientRect().bottom - (grid ? THIN : STRIP) ? panel : null;
}
/** So far a press moves a text that is so high. */
export const onward = high => Math.max(STRIP, high - STAYS);
globalThis.document?.addEventListener?.('click', e => {
  const panel = getSelection().isCollapsed /* else he marks a text */ && pressed(e); if (!panel) return; if (panel !== e.target) e.stopPropagation(); // the picture under the arrow does not get the press
  panel.scrollBy({ top: onward(panel.clientHeight), behavior: 'still' in document.documentElement.dataset ? 'auto' : 'smooth' });
}, true);
