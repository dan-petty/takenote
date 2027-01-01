// Who sits where. The players of an ensemble fill the rows of a half circle around the place of the conductor at 0, 0. Angles in degrees as the conductor sees them: 180 is his left, 90 straight ahead, 0 his right.
// x goes to his right and z to the audience behind him. No imports from three, so that node can test it. tools/crowd.mjs measures the result with the true shapes.
const GAP = .1 /* the free floor around a player */, HIDE = 6 /* a hidden instrument is as bad as so many meters of way */, STEP = .25, RISE = .2 /* the height of the first raised row, and how much the next ones rise in a meter */, CHOIR = { deep: .95, high: .3, wide: 1.5 } /* the rows of a large choir, and the room of a singer in his own widths */, SOLO = [1.3, 1.6].flatMap(x => [x, -x]) /* how far a solo singer stands from the middle, where the one who leads stands */, RAD = Math.PI / 180;
/** Where a kind of instrument sits: [layer, from, to]. The strings of layer 0 share the whole half circle instead. A later layer sits behind the earlier ones in its part of the circle. */
const SEATS = [
  [/^(violins?|violin-|treble-viol|tenor-viol|rebec|vielle|lira|viola|cello|violoncello|viol|arpeggione|baryton|nyckel|hardanger|electric-violin)/, 0], [/^(double-bass|violone|octobass)/, 1, 54, 6], [/^(lute|theorbo|vihuela|baroque-guitar|cittern|mandolin|classical-guitar|banjo|steel-string|hurdy|archlute|oud|sitar|romantic-guitar|twelve-string|archtop|resonator|ukulele|balalaika|zither|psaltery|kithara)/, 1, 176, 120], [/^(harpsichord|clavichord|virginal|fortepiano|grand-piano|upright-piano|square-piano|celesta|harmonium|glass-armonica|toy-piano|prepared-piano|player-piano|keyboard-glock)/, 1, 176, 128], [/^(harp|triple-harp|celtic-harp)$/, 1, 178, 140],
  [/^(flute|baroque-flute|piccolo$|alto-flute|bass-flute|recorder|alto-recorder|bass-recorder|sopranino-recorder|renaissance-flute|tin-whistle|slide-whistle|ocarina|panpipes)/, 2, 126, 90], [/^(oboe|baroque-oboe|cor-anglais|heckelphone|shawm|bass-oboe|aulos|crumhorn|bagpipe)/, 2, 90, 54], [/clarinet|basset|chalumeau/, 3, 126, 90], [/bassoon|dulcian|rackett|sarrusophone/, 3, 90, 54], [/saxophone/, 3, 118, 62],
  [/horn$|^wagner-tuba|mellophone/, 4, 152, 102], [/^(natural-trumpet|trumpet|piccolo-trumpet|bass-trumpet|cornet|cornett|flugelhorn|keyed-trumpet|bugle|lur|shofar)$/, 4, 102, 68], [/trombone|sackbut|^tuba|ophicleide|serpent|cimbasso|euphonium|sousaphone/, 4, 68, 30],
  [/^(pipe-organ|carillon)/, 8, 110, 70], [/^(portative-organ|positive-organ|regal|accordion|bandoneon|concertina|harmonica|melodica|sheng)/, 1, 150, 110], [/^(soprano|mezzo-soprano|alto|countertenor|castrato|tenor|baritone|bass-baritone|bass|boy-soprano|beatboxing|overtone-singing)$/, 6, 120, 60], [/^choir/, 7, 168, 12],
  [/electric-guitar|lap-steel|pedal-steel/, 0], [/electric-bass/, 0], [/drum-kit|simmons/, 5, 105, 75], [/amplifier|leslie/, 6, 140, 40], [/minimoog|moog|vocoder|mellotron|rhodes|hammond|wurlitzer|clavinet|dx7|turntable|mpc|tr-|audio-workstation|synth|fairlight|theremin|ondes|buchla|arp-|vcs3|prophet|jupiter|synclavier|linndrum|tb-303|sp-1200|korg|cs-80|combo-organ|sequencer|eurorack|tracker|midi-|grid-|wind-controller|seaboard|telharmonium|trautonium|clavioline|tape-|pedal$|talk-box|auto-tune/, 0],
];
export const seatOf = id => { const s = SEATS.find(([re]) => re.test(id)); return s ? { layer: s[1], from: s[2], to: s[3] } : { layer: 5, from: 142, to: 56 } /* all that is struck, at the back */; };

export const most = (l, f) => { let m = -Infinity; for (const q of l) m = Math.max(m, f(q)); return m; };
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), area = p => { let s = 0; for (let i = 2; i < p.length; i++) s += cross(p[0], p[i - 1], p[i]); return s / 2; };
const boxed = p => ({ p, size: area(p), x0: -most(p, q => -q[0]), x1: most(p, q => q[0]), y0: -most(p, q => -q[1]), y1: most(p, q => q[1]) });
/** The outline of flat points, with its area and the box around it. */
function outline(pts) { const half = l => { const o = []; for (const q of l) { while (o.length > 1 && cross(o[o.length - 2], o[o.length - 1], q) <= 1e-9) o.pop(); o.push(q); } o.pop(); return o; }, l = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); return boxed([...half(l), ...half(l.reverse())]); }
/** The area that two outlines have in common. Each one is moved by its own x and y. */
function common({ o: a, x: ax, y: ay }, { o: b, x: bx, y: by }) {
  const x = ax - bx, y = ay - by; if (a.x0 + x >= b.x1 || b.x0 >= a.x1 + x || a.y0 + y >= b.y1 || b.y0 >= a.y1 + y) return 0; let l = a.p.map(q => [q[0] + x, q[1] + y]);
  for (let i = 0; i < b.p.length && l.length; i++) { const p = b.p[i], q = b.p[(i + 1) % b.p.length], o = []; let u = l[l.length - 1], s = cross(p, q, u); for (const v of l) { const t = cross(p, q, v); if (s * t < 0) o.push([u[0] + (v[0] - u[0]) * s / (s - t), u[1] + (v[1] - u[1]) * s / (s - t)]); if (t >= 0) o.push(v); u = v; s = t; } l = o; }
  return area(l);
}
const COS = 1 / Math.sqrt(3), SIN = Math.sqrt(2 / 3) /* the usual view looks down like this: ISO in core/engine.js */, TURNS = 40, known = new WeakMap();
/**
 * A player at his place, from above (foot) and as the viewer at the angle az sees him (tool, body). near: how near he is to the viewer.
 * room: { tool, body, gap }, the outer points [x, y, z] of the instrument, and of the player with his music stand, and the free floor around both. at: { x, y, z, turn }. The outlines of a room are kept for each turn, in steps of 1/40.
 */
export function stood(room, at, az) {
  const ca = Math.cos(az), sa = Math.sin(az), see = (x, y, z) => [x * ca - z * sa, y * SIN - (x * sa + z * ca) * COS], step = Math.round(at.turn * TURNS), key = step * 1000 + Math.round(az * 100); let all = known.get(room);
  if (!all) { const g = (room.gap ?? GAP) / 2, l = outline([...room.tool, ...room.body].map(q => [q[0], q[2]])).p; known.set(room, all = new Map([['foot', outline(l.flatMap(([x, z]) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + Math.cos(i * 45 * RAD) * g, z + Math.sin(i * 45 * RAD) * g]))).p]])); }
  if (!all.has(key)) { const c = Math.cos(step / TURNS), s = Math.sin(step / TURNS), view = l => outline(l.map(([x, y, z]) => see(x * c + z * s, y, z * c - x * s))), foot = boxed(all.get('foot').map(([x, z]) => [x * c + z * s, z * c - x * s])); all.set(key, { foot, tool: view(room.tool), body: view(room.body), near: (foot.x0 + foot.x1) / 2 * sa + (foot.y0 + foot.y1) / 2 * ca }); }
  const o = all.get(key), [x, y] = see(at.x, at.y, at.z); return { at, foot: { o: o.foot, x: at.x, y: at.z }, tool: { o: o.tool, x, y }, body: { o: o.body, x, y }, near: o.near + at.x * sa + at.z * ca };
}
export const meets = (a, b) => common(a.foot, b.foot) > 1e-6;
/** How much a covers the instrument of b, from 0 to 1: the hidden part of it, or the part of the instrument of a that one sees against it. A trumpet before a piano hides little, but nobody can read it. */
const hides = (a, b) => (a.near <= b.near ? 0 : Math.min(1, common(a.tool, b.tool) / (Math.min(a.tool.o.size, b.tool.o.size) || 1) + common(a.body, b.tool) / (b.tool.o.size || 1)));
/** The best of some ways to place a few players: nobody stands in somebody else, and one sees most of each instrument. ways: [cost in meters, () => players from stood(), or null, weight of what they hide]. Without a free place, the cheapest way. */
export function settle(ways, placed) {
  let best = null, least = Infinity; for (const [cost, make, weight = 1] of ways.sort((a, b) => a[0] - b[0])) {
    if (cost >= least) break; const own = make(); if (!own?.every((a, i) => !placed.some(b => meets(a, b)) && !own.slice(0, i).some(b => meets(a, b)))) continue;
    let c = cost; for (let i = 0; i < own.length && c < least; i++) for (const l of [placed, own.slice(0, i)]) for (const b of l) c += HIDE * weight * (hides(own[i], b) + hides(b, own[i])); if (c < least) { least = c; best = own; }
  } return best || ways[0][1]();
}
/** The box around a few players on the floor. */
export const around = l => ({ x0: -most(l, u => -u.foot.o.x0 - u.foot.x), x1: most(l, u => u.foot.o.x1 + u.foot.x), z0: -most(l, u => -u.foot.o.y0 - u.foot.y), z1: most(l, u => u.foot.o.y1 + u.foot.y) });
/**
 * players: [{ inst, n }]. room: id => the room of one player, see stood(). look: 'conductor', or 'audience' for a band that plays to the front. az: where the viewer stands. podium: the room of the conductor, if there is one.
 * Returns { seats: [[{ x, y, z, turn, r }]], one list for each entry of players, steps: [{ r0, r1, from, to, y }], the raised rows, radius }. turn is the angle about y of a player who looks to +z when it is 0.
 */
export function seating(players, room, { look = 'conductor', az = Math.PI / 4, podium } = {}) {
  const small = players.reduce((n, p) => n + p.n, 0) < 45, basses = players.some(p => seatOf(p.inst).to === 6), rows = [], crews = [], placed = podium ? [stood(podium, { x: 0, y: 0, z: 0, turn: 0 }, az)] : [], seats = players.map(() => []);
  const items = players.map((p, i) => {
    const s = seatOf(p.inst), own = room(p.inst), pts = [...own.tool, ...own.body]; if (small && (s.layer === 3 || s.layer === 5)) s.layer--; // a small ensemble needs fewer rows
    if (basses && s.layer === 4 && s.to < 54) Object.assign(s, { from: 80, to: 54 }); /* beside the trumpets, and not far away behind the double basses */ return { ...p, i, ...s, room: own, pts, front: most(pts, q => q[2]), spans: new Map() };
  });
  /** The angles that a player takes at the radius r, from his right to his left, and how many degrees he needs. */
  const span = (p, r) => { if (!p.spans.has(r)) { const l = p.pts.map(([x, , z]) => Math.atan2(x, r - z) / RAD), a = -most(l, v => -v), b = most(l, v => v); p.spans.set(r, { mid: (a + b) / 2, wide: b - a + GAP / Math.max(.1, r - p.front) / RAD }); } return p.spans.get(r); };
  // The front groups share the whole half circle: the strings, or in a wind band the woodwinds. A brass band fills it in one line.
  const front = [[0], [2, 3], [4]].find(l => items.some(p => l.includes(p.layer))) || [], sets = []; if (!front[0] || (look === 'conductor' && !items.some(p => p.layer === 1))) for (const p of items.filter(p => front.includes(p.layer)).sort((q, r) => (front[0] === 2 ? r.from - q.from : 0))) { const s = front[0] && sets.find(([q]) => front[0] === 4 || q.from === p.from); if (s) s.push(p); else sets.push([p]); }
  const need = set => set.reduce((s, p) => s + p.n * span(p, 5).wide, 0), all = sets.reduce((s, l) => s + need(l), 0); let a = 172; for (const l of sets) { const b = a - 164 * need(l) / all; for (const p of l) Object.assign(p, { from: a, to: b }); a = b; }
  // Groups of one layer whose parts of the circle meet stand in one line.
  for (const p of items.sort((q, r) => q.layer - r.layer || q.i - r.i)) { const c = crews.find(c => c.layer === p.layer && c.from > p.to && c.to < p.from), us = Array(p.n).fill(p); if (c) { c.from = Math.max(c.from, p.from); c.to = Math.min(c.to, p.to); c.left.push(...us); } else crews.push({ layer: p.layer, from: p.from, to: p.to, left: us }); }
  for (const { layer, from, to, left } of crews) for (const choir = layer === 7, mass = choir && left.length > 40, solo = layer === 6 && !podium && left.length < 2 /* in front of all when nobody conducts: beside the middle, turned to the audience */, flat = look === 'audience' || layer < 2 || (small && left.length < 3); left.length;) {
    const behind = rows.filter(r => choir || (r.from > to + .3 && r.to < from - .3)), edge = Math.max(podium ? 1.35 : 1.2, most(behind, r => r.r1 + .04)), base = solo ? -left[0].front : layer > 1 ? Math.ceil(edge * 2) / 2 /* so that neighbors stand in one line */ : edge, at = base + most(left, p => p.front); let n = 0;
    for (let sum = 0; n < left.length && (!n || sum + span(left[n], at).wide <= from - to); n++) sum += span(left[n], at).wide; if (mass) n = Math.min(n, Math.ceil((from - to) / span(left[0], at).wide / CHOIR.wide)); if (layer > 1 || left.length < n * 4 / 3) n = Math.ceil(left.length / Math.ceil(left.length / n)); // no short row at the back
    const last = rows[rows.length - 1], y = flat ? 0 : choir && last.layer === 7 ? last.y + CHOIR.high : STEP + (base - Math.min(base, ...rows.filter(r => r.y).map(r => r.base))) * RISE;
    /** A row of n players at the radius base + more, each one wider than he needs (stretch), or moved to one side of the free part (shift). */
    const way = (n, more, stretch, shift) => () => {
      const us = left.slice(0, n), r = base + more + most(us, p => p.front), sum = us.reduce((s, p) => s + span(p, r).wide, 0), gap = Math.max(0, Math.min(sum * (stretch - 1), from - to - sum)) / n; let t = (from + to + sum + gap * n) / 2 + Math.max(0, from - to - sum - gap * n) * shift;
      return us.map(p => { const { mid, wide } = span(p, r), deg = t - (wide + gap) / 2 + mid, x = r * Math.cos(deg * RAD), z = -r * Math.sin(deg * RAD); t -= wide + gap; return { ...stood(p.room, { x, y, z, r, turn: Math.atan2(-x, (look === 'audience' ? 9 : 0) - z) }, az), i: p.i }; });
    }, ways = solo ? SOLO.flatMap(x => [.1, .4, .7].map(z => [Math.abs(x) * .3 + z * .2, () => [{ ...stood(left[0].room, { x, y: 0, z, r: Math.hypot(x, z), turn: 0 }, az), i: left[0].i }]])) : [];
    if (!solo) for (const m of (layer || small) && !choir && n > 3 ? [n, Math.ceil(n / 2)] : [n]) for (const more of choir ? [0] : [0, .3, .7, 1.5, 2.5]) for (const s of layer ? [1.4, 1, 2] : [1.9]) for (const h of [0, -.35, .35]) ways.push([more * (more > 1 && !small ? 9 : 1.5) + Math.abs(s - 1.4) * .2 + Math.abs(h) + (m < n ? 1.2 : 0), way(m, more, s, h), n / m]);
    const own = mass ? way(n, 0, 9, 0)() : settle(ways, placed.filter(b => Math.hypot(b.at.x, b.at.z) > base - 4)), pts = own.flatMap(u => u.foot.o.p.map(([x, z]) => [x + u.foot.x, z + u.foot.y])), deg = pts.map(([x, z]) => Math.atan2(-z, x) / RAD); left.splice(0, own.length); placed.push(...own); for (const u of own) seats[u.i].push(u.at);
    rows.push({ layer, y, base, r0: edge, r1: Math.max(most(pts, q => Math.hypot(...q)), choir ? base + CHOIR.deep : 0), from: most(deg, v => v), to: -most(deg, v => -v) });
  }
  return { seats, steps: rows.filter(r => r.y), radius: most(rows, r => r.r1) };
}
