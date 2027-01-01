// The place in the air where the visitor conducts: a sheet of glass over the drawing. It reads the finger or the mouse, draws the way that the hand took, and shows the way of the baton for who wants it.
import { stroke, wayOf } from '../../core/beat.js';
import { calm } from '../../core/calm.js';
import { Hand } from '../../core/hand.js';
import { el } from '../../core/notes.js';
const TRAIL = .55, TAP = 220, NEAR = 12; // seconds that the way of the hand stays, the milliseconds of a short tap, and how far a finger moves in it at most, in pixels

/** Where the way is drawn on the free part of the stage: a beat falls to y, and s pixels are the height of a usual one. over: the height of a figure in the middle. The way and its numbers stay above it, or the first beat would hide who shows it, and where that leaves little room the way is smaller. */
export const placeOf = ({ x, y, w, h }, over = Infinity) => { const low = Math.min(y + .74 * h, over - 30); return { s: Math.min(w * .34, h * .42, (low - y) / 1.6), x: x + w / 2, y: low }; };

/**
 * eng: the engine, for the free part of the stage. tap: each touch is a beat, and a movement is none. still: nothing moves by itself. period(): the seconds until the players expect the next beat, or 0.
 * beat(stamp, size): a beat at this moment of performance.now(); size is the movement as a part of the height, or null for a tap. It returns false when the players did not take it.
 * Returns { node, area(), beats(list), draw(guide), end() }. draw() in each picture: guide is { a, b, f, held, part, over } for the way between two beats, or null. over: see placeOf().
 */
export function pad(eng, { tap, still, period, beat }) {
  const node = el('div', { className: 'pad', tabIndex: -1, role: 'application', 'aria-label': 'Your hand. The space bar gives a beat.' }), canvas = el('canvas', { 'aria-hidden': 'true' }), pen = canvas.getContext('2d'), hits = []; node.append(canvas); eng.canvas.parentElement.append(node); let hand = null, trail = [], down = null, drawn = '', way = null, bar = '', ink = '#000', paper = '#fff';
  /** The part of the stage that nothing covers. */
  const area = () => { const { w, h, inset: [r, b, t] = [0, 0, 0] } = eng; return { x: 0, y: t, w: w - r, h: h - b - t }; };
  const color = () => { const css = getComputedStyle(node), was = ink + paper; ink = css.getPropertyValue('--ink'); paper = css.getPropertyValue('--paper'); if (ink + paper !== was) drawn = ''; };
  const size = () => { const { w, h } = eng, k = Math.min(2, devicePixelRatio || 1); if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); pen.setTransform(k, 0, 0, k, 0, 0); drawn = ''; } const high = Math.max(160, area().h); if (!hand || Math.abs(hand.high - high) > 1) hand = new Hand(high); color(); };
  const spot = e => { const b = node.getBoundingClientRect(), k = b.width / eng.w || 1; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };
  const hit = (stamp, x, y, big) => { if (!beat(stamp, big, x, y)) return hand.slip(); hits.push({ x, y, at: stamp }); if (hits.length > 6) hits.shift(); };
  const point = e => { const [x, y] = spot(e), t = e.timeStamp / 1000; if (!still && !tap) { trail.push({ x, y, t }); while (trail.length > 160) trail.shift(); } const b = !tap && hand.move(t, x, y, period()); if (b) { if (down) down.beat = true; hit(b.t * 1000, b.x, b.y, b.size); } };
  node.onpointermove = e => { if (down ? e.pointerId !== down.id : e.pointerType !== 'mouse') return; for (const c of e.getCoalescedEvents?.() || []) point(c); point(e); };
  node.onpointerdown = e => { if (e.button || down) return; e.preventDefault(); const [x, y] = spot(e); if (e.pointerType !== 'mouse') { hand.clear(); trail = []; } down = { id: e.pointerId, x, y, at: e.timeStamp, far: 0 }; if (tap) { if (hand.tap(e.timeStamp / 1000)) hit(e.timeStamp, x, y, null); } else point(e); try { node.setPointerCapture(e.pointerId); } catch { /* a short tap can be over before the page hears of it: it counts all the same */ } };
  node.onpointerup = node.onpointercancel = e => { if (e.pointerId !== down?.id) return; const d = down, [x, y] = spot(e); down = null; if (e.pointerType !== 'mouse') hand.clear(); if (!tap && !d.beat && e.type === 'pointerup' && e.timeStamp - d.at < TAP && Math.hypot(x - d.x, y - d.y) < NEAR && hand.tap(d.at / 1000)) hit(d.at, d.x, d.y, null); };
  for (const type of ['pointermove', 'pointerdown', 'pointerup', 'pointercancel', 'click', 'wheel']) node.addEventListener(type, e => e.stopPropagation()); // the drawing below neither turns nor says what lies under the hand
  node.oncontextmenu = e => e.preventDefault(); // a finger that rests in a hold is no long press
  /** A line that one can see on each drawing: first in the color of the paper, then in ink. */
  const line = (points, wide, part) => { pen.lineCap = pen.lineJoin = 'round'; for (const [color, w, a] of [[paper, wide + 6, .8], [ink, wide, 1]]) { pen.globalAlpha = a * part; pen.strokeStyle = color; pen.lineWidth = w; pen.beginPath(); points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y))); pen.stroke(); } }, dot = (x, y, r, part, full = true) => { pen.globalAlpha = part; pen.fillStyle = paper; pen.beginPath(); pen.arc(x, y, r + 3, 0, 7); pen.fill(); pen.fillStyle = pen.strokeStyle = ink; pen.lineWidth = 2; pen.beginPath(); pen.arc(x, y, r, 0, 7); if (full) pen.fill(); else pen.stroke(); };
  size(); const watch = new ResizeObserver(size); watch.observe(node);
  return {
    node, area,
    /** The beats of a new bar: the line of the way goes through them. */
    beats(list) { color(); /* the visitor can take another style while he conducts */ const key = list.map(b => `${b.k}/${b.of} ${b.size.toFixed(2)} ${b.short.toFixed(2)}`).join(); if (key !== bar) { bar = key; way = wayOf(list); drawn = ''; } },
    draw(guide) {
      const now = performance.now() / 1000; trail = trail.filter(p => now - p.t < TRAIL); const rings = still || calm.on ? [] : hits.filter(q => now - q.at / 1000 < .4), part = guide?.part || 0, at = part && !still ? stroke(guide.a, guide.b, guide.f, guide.held) : null, { s, x, y } = placeOf(area(), guide?.over), to = ([a, b]) => [x + a * s, y - b * s], key = trail.length || rings.length ? '' : `${bar} ${part} ${y} ${at?.map(v => v.toFixed(3))}`; if (key && key === drawn) return; drawn = key;
      pen.clearRect(0, 0, eng.w, eng.h);
      if (part && way) { line(way.line.map(to), 2.2, part); pen.font = '600 17px system-ui,sans-serif'; pen.textAlign = 'center'; way.beats.forEach((b, i) => { const [bx, by] = to(b); pen.globalAlpha = part; pen.strokeStyle = paper; pen.fillStyle = ink; pen.lineWidth = 5; pen.strokeText(i + 1, bx, by + 21); pen.fillText(i + 1, bx, by + 21); }); if (at) dot(...to(at), 8, Math.min(1, part * 1.4)); }
      for (let i = 1; i < trail.length; i++) { const p = trail[i], q = trail[i - 1]; if (p.t - q.t < .12) line([[q.x, q.y], [p.x, p.y]], 3.5, (1 - (now - p.t) / TRAIL) * .9); } for (const q of rings) { const f = (now - q.at / 1000) / .4; dot(q.x, q.y, 8 + 16 * f, 1 - f, false); } pen.globalAlpha = 1;
    },
    end() { watch.disconnect(); node.remove(); },
  };
}
