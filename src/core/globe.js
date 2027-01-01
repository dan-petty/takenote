// The map of the page World, without 3D: where a place of the earth lies on the board. The projection is Equal Earth: each land has its true size beside the others. B. Šavrič, T. Patterson and B. Jenny, 2018.
const A = [1.340264, -.081106, .000893, .003796], S = Math.sqrt(3) / 2, RAD = Math.PI / 180;
/** Units of the board for one radius of the earth. One unit is 637 km, so one square unit is about 406,000 square kilometers everywhere. */
export const SIZE = 10;
/** The meridian in the middle. The board is cut through the Bering Strait, and south of 40 degrees through the open sea before America: so Alaska stays with America, and all islands of the Pacific stay together at the right. */
const MIDDLE = 15, CUT = lat => (lat > 40 ? -169.5 : -130);
/** Degrees east of the middle meridian, -184.5 to 215. */
const east = (lon, lat) => (lon < CUT(lat) ? lon + 360 : lon) - MIDDLE;
/** The place of a point of the earth on the board: [x to the east, z to the south]. */
export function place([lon, lat]) {
  const t = Math.asin(S * Math.sin(lat * RAD)), q = t * t, h = q * q * q;
  return [SIZE * east(lon, lat) * RAD * Math.cos(t) / (S * (A[0] + 3 * A[1] * q + h * (7 * A[2] + 9 * A[3] * q))), -SIZE * t * (A[0] + A[1] * q + h * (A[2] + A[3] * q))];
}
/** The rings of data/land.json as points on the board. The file holds the first point of each ring and then the steps, in whole numbers. */
export const rings = ({ steps, land, water }) => { const open = r => { let x = 0, z = 0; const out = []; for (let i = 0; i < r.length; i += 2) out.push([(x += r[i]) / steps, (z += r[i + 1]) / steps]); return out; }; return { land: land.map(open), water: water.map(open) }; };
/** Is a point inside a ring? */
export const within = (ring, [x, z]) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) on = !on; } return on; };
/** How far a point is from the edge of a ring. */
export const beside = (ring, [x, z]) => { let best = Infinity; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[j], [c, d] = ring[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); best = Math.min(best, Math.hypot(a + u * t - x, b + v * t - z)); } return best; };
/** The area of a ring in square units. */
export const area = ring => Math.abs(ring.reduce((s, [a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return s + a * d - c * b; }, 0)) / 2;
