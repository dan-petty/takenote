// The room for the text beside a drawing. It follows from the size of the fully expanded drawing, so it stays the same while a visitor turns the drawing or takes it apart.
/** The free space on each side of the text, in pixels. */
const PAD = 24;
/** The least width of the text: enough for a list on a small desktop screen. */
const least = w => Math.min(w * .336, Math.max(272, Math.min(w * .272, 360)));
/** w, h: the stage in css pixels, wide: the pixels that the expanded drawing needs at full height. Returns the room at the right in pixels. The text takes four fifths of what the drawing leaves, but not more than a third of the screen, so that the drawing stands near the middle of the page. */
export const room = (w, wide) => Math.round(Math.max(least(w), Math.min(w * .34, (w - wide) * .8))) + 2 * PAD;
export const column = r => ({ width: r - 2 * PAD, pad: PAD });
/** The way of a picture to a place beside the boxes of the page. grid: { cols, rows, cell }: the cells of the present picture, on(i): is one of its things in this cell? boxes: what must stay free, { x, y, w, h } in css pixels, and a box can have an on(i) of its own. [mx, my]: the middle of the picture. Returns { k, x, y }: k times as large, with its middle so many pixels to the right and down. It stays as large as it can, and then it moves as little as it can. most: a smaller size than now, whatever lies under a box, and been: [x, y], how far the picture has moved before. null: nothing lies under a box, or there is no such place. */
export function beside({ cols, rows, cell }, on, boxes, [mx, my], { most = 1, been = [0, 0], least = .5, gap = 6 } = {}) {
  const wide = cols + 1, sums = new Map(); let l = cols, r = 0, t = rows, b = 0;
  for (const o of new Set([on, ...boxes.map(q => q.on || on)])) { const sum = new Uint32Array(wide * (rows + 1)); sums.set(o, sum); /* how many cells with a thing lie above and to the left */ for (let y = 0; y < rows; y++) for (let x = 0, n = 0; x < cols; x++) { if (o(y * cols + x)) { n++; if (o === on) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = y + 1; } } sum[(y + 1) * wide + x + 1] = sum[y * wide + x + 1] + n; } }
  const at = (v, m, most) => Math.min(most, Math.max(0, m(v / cell))), hit = (k, dx, dy, g) => { for (const q of boxes) { const sum = sums.get(q.on || on), x = (q.x - g - dx - mx) / k + mx, y = (q.y - g - dy - my) / k + my, a = at(x, Math.floor, cols), c = at(x + (q.w + 2 * g) / k, Math.ceil, cols), d = at(y, Math.floor, rows) * wide, e = at(y + (q.h + 2 * g) / k, Math.ceil, rows) * wide; if (sum[e + c] - sum[d + c] - sum[e + a] + sum[d + a]) return true; } return false; };
  if (most === 1 && !hit(1, 0, 0, 0)) return null;
  for (let k = most; k > least; k *= .98) {
    const ends = (a, z, m, size) => [gap - m - (a * cell - m) * k, size * cell - gap - m - (z * cell - m) * k], [x0, x1] = ends(l, r, mx, cols), [y0, y1] = ends(t, b, my, rows); let best = null, low = Infinity;
    for (let y = y0; y <= y1; y += cell) for (let x = x0; x <= x1; x += cell) { const d = Math.hypot(x + been[0], y + been[1]); if (d < low && !hit(k, x, y, gap)) { low = d; best = { k, x, y }; } }
    if (best) return best;
  } return null;
}
/** The free room [right, bottom, top, margin] of a stage of w x h pixels, for a picture that goes this way. */
export const moved = ([r, b, t, gap], w, h, { k, x, y }) => { const low = h - k * (h - b - t), more = t - b + 2 * y; return [r - 2 * x, (low - more) / 2, (low + more) / 2, w - r + 2 * x - k * (w - r - gap)]; };
