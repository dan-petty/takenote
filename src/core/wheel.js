// A mouse wheel, two fingers that slide on a trackpad and two fingers that spread all arrive as the same browser event. Its steps tell them apart.
const MAC = 4.000244140625; // one notch of a mouse wheel in macOS
/** 'pinch', 'mouse' or 'pad'. */
export function source(e) {
  if (e.deltaMode) return 'mouse'; // lines or pages; Firefox says so only when a page reads deltaMode before the steps
  if (e.ctrlKey || e.metaKey) return 'pinch'; // browsers send a pinch as a wheel with the Ctrl key
  const w = Math.abs(e.wheelDeltaY || 0); return !e.deltaX && ((w >= 120 && w % 120 === 0) || Math.abs(Math.abs(e.deltaY) - MAC) < 1e-6) ? 'mouse' : 'pad'; // a wheel moves in whole notches
}
/** The step in css pixels: [x, y]. */
export const step = e => [e.deltaX, e.deltaY].map(v => v * [1, 33, 400][e.deltaMode || 0]);
