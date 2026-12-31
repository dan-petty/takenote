// Writes data/land.json, the land of the page World: node tools/land.mjs ne_50m_land.geojson ne_50m_lakes.geojson
// Both files come from Natural Earth (public domain), scale 1:50 million: https://www.naturalearthdata.com/ or https://github.com/nvkelso/natural-earth-vector. The coarser file for 1:110 million has no Bali, no Crete and no Tahiti.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { area, place } from '../src/core/globe.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Whole numbers in one unit of the board, how far a point may lie beside the drawn edge, and the smallest island and lake, in units and square units. */
const STEPS = 200, OFF = .024, ISLAND = .004, LAKE = .045;
const polygons = f => JSON.parse(fs.readFileSync(f, 'utf8')).features.flatMap(({ geometry: g }) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates));
/** The fewest points whose lines stay near the true edge (Douglas and Peucker). A ring is cut at its first point and at the one that is farthest from it. */
function fewer(ring) {
  const p = ring.slice(0, -1), keep = new Set([0]), far = (a, b) => { const [x, z] = p[a], [u, v] = p[b % p.length], l = Math.hypot(u - x, v - z); let at = -1, most = 0; for (let i = a + 1; i < b; i++) { const [c, d] = p[i], off = l ? Math.abs((u - x) * (z - d) - (x - c) * (v - z)) / l : Math.hypot(c - x, d - z); if (off > most) { most = off; at = i; } } return [at, most]; };
  const [mid] = far(0, p.length), walk = (a, b) => { const [at, off] = far(a, b); if (off > OFF) { keep.add(at); walk(a, at); walk(at, b); } }; if (mid < 0) return []; keep.add(mid); walk(0, mid); walk(mid, p.length); return [...keep].sort((a, b) => a - b).map(i => p[i]);
}
const steps = ring => { let x = 0, z = 0; const out = []; for (const [a, b] of ring) { const u = Math.round(a * STEPS), v = Math.round(b * STEPS); if (out.length && u === x && v === z) continue; out.push(u - x, v - z); x = u; z = v; } return out; };
export function made(land, lakes) {
  const on = r => r.map(place), solid = land.filter(([r]) => Math.max(...r.map(p => p[1])) > -60) /* no instrument comes from Antarctica, and the board ends before it */, ready = (all, least) => all.map(on).filter(r => area(r) > least).sort((a, b) => area(b) - area(a)).map(fewer).filter(r => r.length > 2).map(steps);
  return { from: 'Natural Earth, 1:50 million, public domain. Made by tools/land.mjs in the Equal Earth projection of src/core/globe.js', steps: STEPS, land: ready(solid.map(p => p[0]), ISLAND), water: ready([...solid.flatMap(p => p.slice(1)), ...lakes.map(p => p[0])], LAKE) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [land, lakes] = process.argv.slice(2).map(polygons), d = made(land, lakes), text = `${JSON.stringify(d).replace(/\],\[/g, '],\n[')}\n`; fs.writeFileSync(path.join(root, 'data/land.json'), text);
  console.log(`${d.land.length} lands, ${d.water.length} waters, ${d.land.concat(d.water).reduce((n, r) => n + r.length / 2, 0)} points, ${(text.length / 1000).toFixed(1)} KB`);
}
