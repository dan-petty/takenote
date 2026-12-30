// What the flutes share: turned joints that lie along x, holes on a round wall, fingertips, and the air from the mouth to the open hole.
// x: along the tube. a: the angle around it, 0 on top, and growing toward the viewer (+z). Lengths come in millimeters, meshes in meters.
import { KIND } from '../../core/kit.js';
import { M } from '../../core/materials.js';
import { skin } from './shapes.js';

export const TAU = 2 * Math.PI, mm = v => v / 1000;
/** The point at x, angle a and radius r. */
export const around = (x, a, r) => [mm(x), mm(r * Math.cos(a)), mm(r * Math.sin(a))];
/** The value of a list [[x, value], ...] at x, in straight lines between the entries. */
export const along = list => x => { if (x <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) { const [a, p] = list[i - 1], [b, q] = list[i]; if (x <= b) return b - a < 1e-9 ? q : p + (q - p) * (x - a) / (b - a); } return list.at(-1)[1]; };
/** n + 1 equal steps from a to b. */
export const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** A turned piece. outer: [[x, radius], ...]. bore: a radius, or a list like outer; 0 for a solid piece. half: only the half behind the axis, with its cut face. */
export function turned(k, outer, bore, hint, { half = false, seg = 40 } = {}) {
  const inner = typeof bore === 'number' ? [[outer[0][0], bore], [outer.at(-1)[0], bore]] : bore, pts = [...outer, ...[...inner].reverse()].map(([x, r]) => [mm(r), mm(x)]).filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-7);
  const m = k.revolve(pts, half ? { open: Math.PI, start: -Math.PI / 2, crease: .8 } : { crease: .8 }, hint, seg); m.traverse(o => o.isMesh && o.geometry.rotateZ(-Math.PI / 2)); return m;
}
/** One piece of wood or ivory made of several meshes. Without this the page draws a line at each seam. The cut faces, all in one plane that looks to +z, become a second mesh, because they have their own look. */
export function whole(k, hint, ...o) { const g = k.group(...o), cut = []; g.traverse(m => { if (m.userData.kind === KIND.cut) cut.push(m); }); for (const m of cut) m.removeFromParent(); const body = k.weld(g, hint); if (!cut.length) return body;
  const plane = k.weld(k.group(cut), cut[0].userData), { position: p, normal: n } = plane.geometry.attributes; for (let i = 0; i < n.count; i += 3) if (n.getZ(i) < 0) for (const a of [p, n]) for (let c = 0; c < 3; c++) { const v = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, v); }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, 1); return k.group(body, plane); }
/** A round bead for a turned outline, from x to x + w, that stands h above the radius r. */
export const bead = (x, w, r, h, n = 6) => steps(0, 1, n).map(t => [x + w * t, r + h * Math.sin(Math.PI * t) ** .7]);
/** Waxed thread around a tenon, from x0 to x1 on the radius r. */
export const thread = (k, x0, x1, r, hint = M.felt) => { const n = Math.round((x1 - x0) / 1.7); return turned(k, steps(x0, x1, n * 2).map((x, i) => [x, r + (i % 2 ? .45 : 0)]), r - .6, hint); };

/** A hole in a wall as a dark patch that follows the round. R: the radius of the wall at x. lift: the height above it. */
export const hole = (x, a, r, R, hint = M.hollow, lift = .3) => skin([1, .66, .33, .002].map(q => Array.from({ length: 24 }, (_, j) => { const t = j / 24 * TAU, px = x + q * r * Math.cos(t); return around(px, a + q * r * Math.sin(t) / R(px), R(px) + lift); })), hint, { around: true });

/**
 * Fingertips that come down on holes. spots: [{ x, a, R, size, half: [dx, da] }]; half: how far the tip moves when it closes only a part of its hole.
 * press(states, t): 1 closed, .5 half closed, 0 open; t: seconds since the note began.
 */
export function fingertips(k, spots) {
  const tips = spots.map(({ x, a, R, size = 7 }) => { const m = k.ball(mm(size), M.sound, 20), arm = k.group(m); m.geometry.scale(1.15, .5, .95); m.position.set(...around(x, a, R)); m.rotation.x = a; m.visible = false; return { m, arm, x, a, R }; });
  const press = (states, t = 0) => tips.forEach(({ m, x, a, R }, i) => { const s = states?.[i] || 0; if (!(m.visible = s > 0)) return; const [dx, da] = s < 1 ? spots[i].half || [0, 0] : [0, 0], up = 9 * (1 - Math.min(1, t / .09)) ** 2 + 2; m.position.set(...around(x + dx, a + da, R + up)); m.rotation.x = a + da; });
  return { node: k.group(tips.map(t => t.arm)), press };
}

/** The breath across a mouth hole: a thin sheet from the lips at height y (mm) and z in front, that flips into the hole and out of it. play(t): seconds since the note began, null for silence. */
export function breath(k, y, z, half) {
  const sheet = k.group(skin(steps(0, z + 5.5, 8).map(s => steps(-half, half, 6).map(x => [x, 0, -s].map(mm))), M.sound, { flip: true })); sheet.position.set(0, mm(y), mm(z)); sheet.visible = false;
  return { node: sheet, play(t) { sheet.visible = t != null; if (t != null) sheet.rotation.x = -.1 + .13 * Math.sin(t * 1.6 * TAU); } };
}

/** The air that swings, from x0 to x1, as one piece for each joint that it passes. joints: [[name, x of its end], ...] from the mouth on. */
export const air = (joints, x0, x1, k, size, dir = [0, Math.SQRT1_2, -Math.SQRT1_2]) => { const out = []; let x = x0; for (const [on, end] of joints) { const to = Math.min(end, x1); if (to > x + 1e-6) { out.push({ on, kind: 'open', k, pts: [around(x, 0, 0), around(to, 0, 0)], dir, size: mm(size) }); x = to; } } return out; };
/** "1, 2 and 3" */
export const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
/** "2nd", "3rd" */
export const nth = n => `${n}${['th', 'st', 'nd', 'rd'][n] || 'th'}`;
/** A length in whole centimeters. */
export const cm = v => `${Math.round(v / 10)} cm`;
/** A forked fingering: what the closed holes below the first open one do. n: how many. */
export const fork = n => (n ? ` The closed ${n > 1 ? 'holes below pull' : 'hole below pulls'} the note down.` : '');
