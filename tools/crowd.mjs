// Measures the stages without a browser: who goes through whom, and how much of each instrument one can see. For the person who changes the seats.
// usage: node tools/crowd.mjs [vienna-1781 ...]      all ensembles, or only these
import './scores/cdn.mjs'; import { registerHooks } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), load = f => import(pathToFileURL(path.join(root, f)).href), { three, 'three/addons/': addons } = JSON.parse(/<script type="importmap">(.+?)<\/script>/.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))[1]).imports;
registerHooks({ resolve: (s, c, next) => next(s === 'three' ? three : s === './three.core.js' ? three.replace('module', 'core') : s.startsWith('three/addons/') ? addons + s.slice(13) : s, c) }); // the same three.js as the page
export const kit = await load('src/core/kit.js'), list = await (await load('src/instruments/small/index.js')).smalls();
const { company, viewOf } = await load('src/scenes/stage.js'), { ISO } = await load('src/core/engine.js'), shapes = new Map(), CELL = .02;
export const ensembles = JSON.parse(fs.readFileSync(path.join(root, 'data/ensembles.json'), 'utf8')).items.sort((a, b) => a.year - b.year);

/** g: a painted model, whose triangles share their points. own: how many of its points belong to the instrument; they come first. Returns { p: the corners of all triangles, own: how many of these numbers belong to the instrument }. */
export const model = (g, own = 0) => { const { array: at } = g.attributes.position, { array: ix } = g.index, p = new Float32Array(3 * ix.length); ix.forEach((i, k) => { for (let c = 0; c < 3; c++) p[3 * k + c] = at[3 * i + c]; }); return { p, own: 3 * ix.filter(i => i < own).length }; };
/** All that stands on a stage: { name, m: the model, at: [x, y, z, turn, size] }. A singer is all instrument. */
export function crowd(e) {
  const { casts, desks, podium, band, raised } = company(kit, list, e, shapes), all = casts.flatMap(({ s, where }, i) => { const { inst } = e.players[i], m = model(s.g, s.own); return where.map((at, j) => ({ name: `${inst}${where.length > 1 ? ` ${j + 1}` : ''}`, inst, m, at })); });
  if (desks) { const m = model(desks.g); desks.where.forEach((at, j) => all.push({ name: `stand ${j + 1}`, m, at })); }
  if (podium) all.push({ name: 'conductor', m: model(kit.paint(kit.group(...podium))), at: [0, 0, 0, 0, 1] }); raised.forEach((o, i) => all.push({ name: `step ${i + 1}`, m: model(kit.paint(o)), at: [0, -.03, 0, 0, 1] })); /* a little lower, so that nobody touches the step that he stands on */ return { all, band };
}
const mover = ([x, y, z, turn, size = 1]) => { const c = Math.cos(turn) * size, s = Math.sin(turn) * size; return (a, i, o) => { o[0] = x + a[i] * c + a[i + 2] * s; o[1] = y + a[i + 1] * size; o[2] = z - a[i] * s + a[i + 2] * c; return o; }; };
/** The pairs that go through each other, as [name, name, cells of 2 cm that both fill]. */
export function pairs(all) {
  const ways = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [Math.cos(k * Math.PI / 8), 0, Math.sin(k * Math.PI / 8)]).concat([[0, 1, 0]]), spans = all.map(({ m: { p }, at }) => { const go = mover(at), q = [0, 0, 0], lo = ways.map(() => 1e9), hi = ways.map(() => -1e9); for (let i = 0; i < p.length; i += 3) { go(p, i, q); for (let k = 0; k < 9; k++) { const w = ways[k], d = q[0] * w[0] + q[1] * w[1] + q[2] * w[2]; if (d < lo[k]) lo[k] = d; if (d > hi[k]) hi[k] = d; } } return { lo, hi }; }), out = []; // most pairs are apart in one of these ways
  /** The cells between lo and hi that the surface of a thing meets: each triangle is cut in halves until it is smaller than a cell. */
  const cells = ({ m: { p }, at }, lo, hi) => {
    const go = mover(at), set = new Set(), cut = (a, b, c) => {
      for (let k = 0; k < 3; k++) if (Math.max(a[k], b[k], c[k]) < lo[k] || Math.min(a[k], b[k], c[k]) > hi[k]) return; const far = (q, r) => (q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2 + (q[2] - r[2]) ** 2, x = far(a, b), y = far(b, c), z = far(c, a);
      if (Math.max(x, y, z) < (CELL * .6) ** 2) { for (const q of [a, b, c]) if (q.every((v, k) => v >= lo[k] && v <= hi[k])) set.add(((Math.floor(q[0] / CELL) + 2048) * 4096 + Math.floor(q[1] / CELL) + 64) * 4096 + Math.floor(q[2] / CELL) + 2048); return; }
      if (y > x && y >= z) return cut(b, c, a); if (z > x) return cut(c, a, b); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; cut(a, m, c); cut(m, b, c);
    }; for (let i = 0; i < p.length; i += 9) cut(go(p, i, []), go(p, i + 3, []), go(p, i + 6, [])); return set;
  };
  for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) {
    const a = spans[i], b = spans[j]; if (all[j].name.startsWith('step') /* and so the other is one too */ || ways.some((_, k) => a.lo[k] > b.hi[k] || b.lo[k] > a.hi[k])) continue;
    const box = [0, 8, 4], lo = box.map(k => Math.max(a.lo[k], b.lo[k]) - CELL), hi = box.map(k => Math.min(a.hi[k], b.hi[k]) + CELL), one = cells(all[i], lo, hi); let n = 0; if (one.size) for (const c of cells(all[j], lo, hi)) n += one.has(c); if (n) out.push([all[j].name, all[i].name, n]);
  }
  return out;
}
/** How much of each instrument one can see among all others, from 0 to 1. What the own player hides does not count. az, pol: where the camera is. */
export function seen(all, az, dot = .012, pol = ISO) {
  const c = Math.cos(pol), s = Math.sin(pol), ca = Math.cos(az), sa = Math.sin(az), flat = all.map(({ m, at }) => { const go = mover(at), n = m.p.length, o = [0, 0, 0], q = new Float32Array(n); for (let i = 0; i < n; i += 3) { go(m.p, i, o); q[i] = (o[0] * ca - o[2] * sa) / dot; q[i + 1] = (o[1] * s - (o[0] * sa + o[2] * ca) * c) / dot; q[i + 2] = (o[0] * sa + o[2] * ca) * s + o[1] * c; } return q; });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of flat) for (let i = 0; i < q.length; i += 3) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]); }
  const W = Math.ceil(x1 - x0) + 2, H = Math.ceil(y1 - y0) + 2, Z = new Float32Array(W * H).fill(-1e9), who = new Int32Array(W * H).fill(-1), z = new Float32Array(W * H), mark = new Int32Array(W * H).fill(-1), own = new Uint8Array(W * H), left = new Int32Array(all.length), whole = new Int32Array(all.length);
  flat.forEach((q, u) => { const at = [], first = all[u].m.own; for (let i = 0; i < q.length; i += 9) {
    const ax = q[i] - x0, ay = q[i + 1] - y0, bx = q[i + 3] - x0, by = q[i + 4] - y0, dx = q[i + 6] - x0, dy = q[i + 7] - y0, ar = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax); if (Math.abs(ar) < 1e-6) continue; const r0 = Math.max(0, Math.ceil(Math.min(ay, by, dy) - .5)), r1 = Math.floor(Math.max(ay, by, dy) - .5), c0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - .5)), c1 = Math.floor(Math.max(ax, bx, dx) - .5);
    for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) { const px = x + .5, py = y + .5, wa = ((bx - px) * (dy - py) - (by - py) * (dx - px)) / ar, wb = ((dx - px) * (ay - py) - (dy - py) * (ax - px)) / ar, wc = 1 - wa - wb; if (wa < 0 || wb < 0 || wc < 0) continue; const d = wa * q[i + 2] + wb * q[i + 5] + wc * q[i + 8], j = y * W + x; if (mark[j] !== u) { mark[j] = u; at.push(j); } else if (d <= z[j]) continue; z[j] = d; own[j] = i < first; }
  } for (const j of at) { whole[u] += own[j]; if (z[j] <= Z[j]) continue; Z[j] = z[j]; if (who[j] >= 0) left[who[j]]--; who[j] = own[j] ? u : -1; left[u] += own[j]; } });
  return all.map((u, i) => ({ ...u, part: whole[i] ? left[i] / whole[i] : 1 })).filter((u, i) => u.m.own && whole[i]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = process.argv.slice(2), t0 = Date.now(), pc = v => `${Math.round(100 * v)}`.padStart(3); console.log('ensemble            people  pairs   seen %: least  worst tenth  median   the worst');
  for (const e of ensembles) { if (want.length && !want.includes(e.id)) continue; const { all, band } = crowd(e), p = pairs(all), s = seen(all, viewOf(band)).sort((a, b) => a.part - b.part), at = f => s[Math.floor(f * (s.length - 1))].part; console.log(`${e.id.padEnd(20)} ${String(s.length).padStart(5)}  ${String(p.length).padStart(5)}          ${pc(s[0].part)}          ${pc(at(.1))}     ${pc(at(.5))}   ${s.slice(0, 4).map(u => `${u.name} ${pc(u.part).trim()}`).join(', ')}`); if (want.length) for (const q of p) console.log(`    ${q[0]} and ${q[1]}: ${q[2]} cells`); }
  console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
