// The logic of the page World without 3D: the regions, the places of the pieces on the board, and the family of an instrument.
/** The regions, from the west of Africa to the north of Europe. heart: where a region lies on the board, stand: where its sign stands in the view of all regions, wide: for a long name. Europe is small and full, so its signs stand around it. Both in units of the board, see globe.js.
 *  tell: pieces that stand for the region, the best one first. The first ones that players used in the chosen year are shown. */
export const REGIONS = [
  { id: 'west-africa', name: 'West Africa', heart: [-3.1, -2.4], stand: [-4.1, .9], tell: ['kora', 'djembe', 'balafon', 'talking-drum', 'ngoni'] },
  { id: 'central-africa', name: 'Central Africa', heart: [.8, -.2], stand: [1.05, .5], tell: ['kundi', 'lokole', 'mvet', 'electric-likembe'] },
  { id: 'east-africa', name: 'East Africa', heart: [3.3, -.2], stand: [7.4, .9], tell: ['ingoma', 'nyatiti', 'valiha', 'begena'] },
  { id: 'southern-africa', name: 'Southern Africa', wide: 5.2, heart: [1.6, 4.8], stand: [2.4, 5.8], tell: ['mbira', 'timbila', 'uhadi', 'kalimba'] },
  { id: 'north-africa', name: 'North Africa', heart: [-.7, -5.9], stand: [-1.6, -4.9], tell: ['guembri', 'darbuka', 'imzad', 'pipe-organ'] },
  { id: 'west-asia', name: 'West Asia', short: 'West\nAsia', heart: [4.2, -6.5], stand: [4.9, -5.7], tell: ['oud', 'ney', 'santur', 'qanun', 'kamancheh'] },
  { id: 'central-asia', name: 'Central Asia', heart: [6.8, -8.6], stand: [10.6, -9.2], tell: ['morin-khuur', 'dombra', 'karnay', 'overtone-singing'] },
  { id: 'south-asia', name: 'South Asia and the Himalaya', short: 'South Asia', heart: [9.1, -4.4], stand: [10.5, -4.3], tell: ['sitar', 'tabla', 'mridangam', 'sarangi', 'bansuri'] },
  { id: 'southeast-asia', name: 'Southeast Asia', wide: 5.4, heart: [13.6, -1.6], stand: [15.95, -1.4], tell: ['gong', 'gender', 'angklung', 'khaen', 'saung-gauk'] },
  { id: 'east-asia', name: 'East Asia', short: 'East\nAsia', heart: [13.7, -6.9], stand: [16.7, -8], tell: ['koto', 'pipa', 'erhu', 'guqin', 'sheng', 'shamisen'] },
  { id: 'oceania', name: 'Oceania', heart: [20.1, 2.4], stand: [23.6, 2.4], tell: ['didgeridoo', 'kundu', 'ukulele', 'putorino'] },
  { id: 'north-america', name: 'North America', heart: [-14.7, -7.7], stand: [-14.6, -8.3], tell: ['electric-guitar', 'drum-kit', 'native-american-flute', 'appalachian-dulcimer'] },
  { id: 'central-america-and-caribbean', name: 'Mexico, Central America and the Caribbean', short: 'Mexico, Caribbean, Central America', wide: 8.5, heart: [-14, -3.4], stand: [-18.7, -2.4], tell: ['steelpan', 'congas', 'marimba', 'banjo'] },
  { id: 'south-america', name: 'South America', heart: [-11.4, 2.8], stand: [-11.2, 4], tell: ['charango', 'panpipes', 'cajon', 'berimbau'] },
  { id: 'western-europe', name: 'Western Europe', heart: [-1.9, -9.3], stand: [-4, -11], tell: ['alto-saxophone', 'grand-piano', 'recorder', 'sackbut'] },
  { id: 'central-europe', name: 'Central Europe', heart: [-.2, -9.4], stand: [1.3, -10], tell: ['clarinet', 'harp', 'natural-trumpet', 'gothic-harp'] },
  { id: 'southern-europe', name: 'Southern Europe', wide: 5.2, heart: [-.4, -8.1], stand: [-6.9, -6.9], tell: ['violin', 'classical-guitar', 'mandolin', 'harpsichord', 'kithara'] },
  { id: 'eastern-europe', name: 'Eastern Europe', heart: [2.5, -10], stand: [7.2, -13.6], tell: ['balalaika', 'theremin', 'bandura'] },
  { id: 'northern-europe', name: 'Northern Europe', wide: 5.2, heart: [0, -11.1], stand: [.6, -15], tell: ['nyckelharpa', 'hardanger-fiddle', 'kantele', 'lur'] },
];
/** A line for each page of the map, until it is no longer true. */
export const UNREAD = 'No member of the communities behind these instruments has read our texts yet.';
export const regionOf = id => REGIONS.find(r => r.id === id);
/** So many pieces that stand for a region: first the ones that it names, then those with the most links to others. use(x): is it there in the chosen year? */
export const telling = (r, list, n, use = () => true) => { const at = x => { const i = r.tell.indexOf(x.id); return i < 0 ? 99 : i; }, kin = x => Object.values(x.rel).reduce((s, l) => s + l.length, 0); return list.filter(use).sort((a, b) => at(a) - at(b) || kin(b) - kin(a) || a.from - b.from).slice(0, n); };

/** A card on the board: the piece stands on its back part, and the name lies in front of it. DEEP: its depth for a width of 1. STEP: from card to card, so that a tall piece does not hide the name behind it. */
export const DEEP = 1.3; const STEP = [1.1, 1.72];
/**
 * Places for one card each near the points where the things belong, and no card on another one: { w: the width of a card, at: [[x, z], ...] }.
 * The cards stand in rows like bricks. First each takes the free place that is nearest, then two change places, or one moves to a free place, as long as the ways get shorter. Then few ways cross.
 * aspect: width to depth of the free room. least: the smallest side of the room, for things that come from one town. most: the widest card. spare: places for each card, so that the map stays in view between them. step: from card to card.
 */
export function spread(points, { aspect = 1.3, least = 1.5, most = 3, spare = 1.45, step = STEP } = {}) {
  const n = points.length; if (!n) return { w: most, at: [] }; const xs = points.map(p => p[0]), zs = points.map(p => p[1]), mid = [xs, zs].map(v => (Math.min(...v) + Math.max(...v)) / 2), wide = Math.max(...xs) - Math.min(...xs), deep = Math.max(...zs) - Math.min(...zs);
  const W = Math.max(wide * 1.1, deep * 1.1 * aspect, least), w = Math.min(most, W / 3.4, Math.sqrt(W * W / aspect / (Math.max(3, n) * spare * step[0] * step[1]))), px = w * step[0], pz = w * step[1], cols = Math.max(2, Math.round(W / px)), rows = Math.max(1, Math.ceil(n * spare / cols));
  const slots = Array.from({ length: cols * rows }, (_, i) => { const r = Math.floor(i / cols); return [mid[0] + (i % cols - (cols - 1) / 2 + (r % 2 ? .25 : -.25)) * px, mid[1] + (r - (rows - 1) / 2) * pz]; });
  const many = new Map(); for (const p of points) many.set(String(p), (many.get(String(p)) || 0) + 1); const towns = [...many].filter(([, k]) => k > 1).map(([p, k]) => [...p.split(',').map(Number), k]);
  const shut = slots.map(([x, z]) => towns.reduce((s, [a, b, k]) => s + (Math.abs(a - x) < w / 2 && Math.abs(b - z) < w * DEEP / 2 ? k : 0), 0)); // a card on the dot of a town hides where its lines end
  const cost = (i, s) => ((points[i][0] - slots[s][0]) / px) ** 2 + ((points[i][1] - slots[s][1]) / pz) ** 2 + shut[s] * .8, own = Array(n).fill(-1), taken = Array(slots.length).fill(-1), put = (i, s) => { own[i] = s; taken[s] = i; };
  for (const i of points.map((_, i) => i).sort((a, b) => Math.hypot(points[b][0] - mid[0], points[b][1] - mid[1]) - Math.hypot(points[a][0] - mid[0], points[a][1] - mid[1]))) { let best = -1; for (let s = 0; s < slots.length; s++) if (taken[s] < 0 && (best < 0 || cost(i, s) < cost(i, best))) best = s; put(i, best); }
  for (let better = true, round = 0; better && round < 40; round++) { better = false; for (let i = 0; i < n; i++) for (let s = 0; s < slots.length; s++) { const a = own[i], j = taken[s]; if (s === a) continue; if (j < 0 ? cost(i, s) < cost(i, a) - 1e-9 : cost(i, s) + cost(j, a) < cost(i, a) + cost(j, s) - 1e-9) { taken[a] = -1; if (j >= 0) put(j, a); put(i, s); better = true; } } }
  const at = own.map(s => slots[s]); for (const [a, b] of towns) { const mine = points.map((p, i) => i).filter(i => points[i][0] === a && points[i][1] === b), free = mine.map(i => at[i]).sort((p, q) => p[1] - q[1] || p[0] - q[0]); mine.forEach((i, k) => { at[i] = free[k]; }); } // the things of one town stand in the order of the list
  return { w, at };
}

/** The family of an instrument on the map: what it grew out of, back to the first one, and what grew out of it. { all: [x, ...] with the nearest first, links: [[from, to], ...] }. most: so many at most. First comes the nearest one of each region with all steps on the way to it, because the map is about the ways, and then the nearest ones. */
export function family(x, most = Infinity) {
  const all = new Set([x]), go = side => { for (let ring = [x]; ring.length;) { const next = []; for (const y of ring) for (const z of y.rel[side]) if (!all.has(z)) { all.add(z); next.push(z); } ring = next; } }, up = new Set(); go('earlier'); for (const y of all) up.add(y); go('later');
  const steps = new Map([[x, 0]]), from = new Map(); for (let ring = [x]; ring.length;) { const next = []; for (const y of ring) for (const z of [...y.rel.earlier, ...y.rel.later]) if (all.has(z) && !steps.has(z)) { steps.set(z, steps.get(y) + 1); from.set(z, y); next.push(z); } ring = next; }
  const list = [...all].sort((a, b) => steps.get(a) - steps.get(b) || a.from - b.from), has = new Set(), seen = new Set(), add = y => { const path = []; for (let q = y; q && !has.has(q); q = from.get(q)) path.push(q); if (has.size + path.length <= most) for (const q of path) { has.add(q); seen.add(q.home?.region); } };
  for (const y of list) if (!seen.has(y.home?.region)) add(y); for (const y of list) add(y); const near = list.filter(y => has.has(y)); return { all: near, more: all.size - near.length, links: near.flatMap(y => y.rel.later.filter(z => has.has(z) && (up.has(y) && up.has(z)) || (has.has(z) && !up.has(z))).map(z => [y, z])) };
}
/** Families that went far: the instruments whose descendants stand in the most regions, and only one of each family. [{ x, n, regions }]. */
export function travellers(all, n = 8) {
  const list = all.map(x => { const { all: kin } = family(x), of = kin.filter(y => y.home && y.from >= x.from); return { x, n: of.length - 1, kin: new Set(of), regions: new Set(of.map(y => y.home.region)).size }; }).filter(f => f.n > 1 && f.regions > 1).sort((a, b) => b.regions - a.regions || b.n - a.n || a.x.from - b.x.from), out = [];
  for (const f of list) if (out.length < n && !out.some(g => g.kin.has(f.x) || f.kin.has(g.x))) out.push(f); return out;
}
/** The cards of a family stand in two rows, one behind the homes and one in front of them, so that the map between them stays free for the ways: { w, at } as in spread(). In its row each card stands as near to its home as the others let it, and no row is wider than the map. rows: 1 for a small window, then all stand in front. */
export function shelves(points, { least = 6, step = 1.14, rows = 2 } = {}) {
  const [xs, zs] = [0, 1].map(k => points.map(p => p[k])), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], order = points.map((_, i) => i).sort((a, b) => zs[a] - zs[b]), half = rows > 1 ? Math.ceil(points.length / 2) : points.length, back = rows > 1 ? half : 0, wide = Math.max(least, x1 - x0, (z1 - z0) * 1.2), w = wide / step / Math.max(3, half - 1), gap = w * step, at = [];
  for (const [row, z] of [[order.slice(0, back), z0 - w * (DEEP / 2 + .7)], [order.slice(back), z1 + w * (DEEP / 2 + 1.1) /* a piece hides what is behind it */]]) {
    const groups = []; for (const i of row.sort((a, b) => xs[a] - xs[b])) { let g = { all: [i], x: xs[i] }; /* cards that push each other stand side by side around the middle of their homes */ for (let l; (l = groups.at(-1)) && l.x + (l.all.length + g.all.length) / 2 * gap > g.x;) { groups.pop(); const n = l.all.length + g.all.length; g = { all: [...l.all, ...g.all], x: (l.x * l.all.length + g.x * g.all.length) / n }; } groups.push(g); }
    const to = groups.flatMap(g => g.all.map((_, k) => g.x + (k - (g.all.length - 1) / 2) * gap)); for (let k = 0, low = (x0 + x1 - wide) / 2; k < to.length; k++, low += gap) to[k] = Math.max(to[k], low, k ? to[k - 1] + gap : low); for (let k = to.length - 1, high = (x0 + x1 + wide) / 2; k >= 0; k--, high = to[k + 1] - gap) to[k] = Math.min(to[k], high);
    row.forEach((i, k) => { at[i] = [to[k], z]; });
  }
  return { w, at };
}
/** The great ways of a family: from the links between two regions the first one, if its homes are not close together. home(x): its place on the board. */
export function ways(links, home) {
  const all = [...new Set(links.flat())].map(home), wide = Math.max(...[0, 1].map(k => { const v = all.map(p => p[k]); return Math.max(...v) - Math.min(...v); })), first = new Map();
  for (const l of links) { const [a, b] = l, [p, q] = l.map(home), k = `${a.home.region} ${b.home.region}`; if (a.home.region !== b.home.region && Math.hypot(p[0] - q[0], p[1] - q[1]) > wide * .08 && !(first.get(k)?.[1].from <= b.from)) first.set(k, l); }
  return [...first.values()];
}
/** A way on the ground from one home to another, a little bent, as points: it starts and ends beside their dots. w: the size of its arrow. Returns { path, head: the two strokes of its arrow, mid } or null for homes that are too close. */
export function way([ax, az], [bx, bz], w, bend = .16) {
  const u = bx - ax, v = bz - az, l = Math.hypot(u, v), cx = (ax + bx) / 2 + v * bend, cz = (az + bz) / 2 - Math.abs(u) * bend, point = t => [(1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * bx, (1 - t) ** 2 * az + 2 * t * (1 - t) * cz + t * t * bz], out = ([x, z], [a, b]) => Math.hypot(x - a, z - b) > w * .7;
  const pts = Array.from({ length: 41 }, (_, i) => point(i / 40)).filter(p => out(p, [ax, az]) && out(p, [bx, bz])); if (pts.length < 3 || l < w * 2) return null; const end = pts.at(-1), was = pts.at(-3), a = Math.atan2(end[1] - was[1], end[0] - was[0]);
  return { path: pts, head: [2.6, -2.6].map(d => [end, [end[0] + Math.cos(a + d) * w, end[1] + Math.sin(a + d) * w]]), mid: pts[pts.length >> 1] };
}
