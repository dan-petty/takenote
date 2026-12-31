// Where the players of a band stand. A band has no conductor and plays to its audience: the singer in front, the winds in rows, and the piano, the bass and the drums at their side or behind them.
// x goes to the right as the audience sees it, and z to the audience. No imports from three, so that node can test it.
import { around, meets, most, settle, stood } from './seating.js';
const KINDS = [[/^(grand-piano|upright-piano|player-piano|square-piano)$/, 'piano'], [/^(soprano|mezzo-soprano|alto|countertenor|tenor|baritone|bass-baritone|bass|beatboxing)$/, 'voice'], [/^drum-kit$/, 'drums'], [/amplifier|leslie/, 'amps'], [/^double-bass$/, 'bass'], [/^(steel-string-guitar|archtop-guitar|classical-guitar|banjo)$/, 'chords'], [/^violin$/, 'strings'], [/saxophone|clarinet/, 'reeds'], [/trombone|tuba|sousaphone/, 'slides'], [/trumpet|cornet|flugelhorn/, 'trumpets']];
const kindOf = id => KINDS.find(([re]) => re.test(id))?.[1] || 'front', RISE = .35;
/**
 * players, room and az as in seating(). A band with more than seven winds is a big band: the reeds, the trombones and the trumpets have a row each, and the rhythm group sits at the left.
 * Returns { seats: [[{ x, y, z, turn }]], one list for each entry of players, blocks: [{ x0, x1, z0, z1, y }], the raised rows, floor: { x0, x1, z0, z1 }, radius }.
 */
export function bandstand(players, room, az = 0) {
  const all = players.flatMap((p, i) => Array.from({ length: p.n }, () => { const r = room(p.inst), pts = [...r.tool, ...r.body]; return { i, kind: kindOf(p.inst), pads: /simmons/.test(p.inst), room: r, x0: -most(pts, q => -q[0]), x1: most(pts, q => q[0]), z0: -most(pts, q => -q[2]), z1: most(pts, q => q[2]) }; })), of = (...kinds) => all.filter(u => kinds.includes(u.kind)), placed = [], blocks = [];
  /** The block under a row, for the floor and as a thing that stands in the way of others. */
  const slab = (own, y) => { const b = around(own), [x0, x1, z0, z1] = [b.x0 - .1, b.x1 + .1, b.z0 - .1, b.z1 + .1]; return { x0, x1, z0, z1, y, thing: stood({ tool: [], body: [0, y].flatMap(v => [[x0, v, z0], [x1, v, z0], [x1, v, z1], [x0, v, z1]]), gap: 0 }, { x: 0, y: 0, z: 0, turn: 0 }, az) }; };
  /** A row around x = mid that begins behind z = front, or as near to it as the others let it. A row with y stands on a block. side: the players look across the stage. */
  const row = (us, mid, front, { y = 0, side = false, gap = .3 } = {}) => {
    if (!us.length) return front; const ways = [], z1 = side ? 0 : most(us, u => u.z1), way = (dx, dz, g) => () => { let x = mid + dx - (us.reduce((s, u) => s + u.x1 - u.x0, 0) + g * (us.length - 1)) / 2; const own = us.map(u => { const at = side ? { x: mid + dx - u.z1 - gap, y, z: front - dz, turn: Math.PI / 2 } : { x: x - u.x0, y, z: front - dz - z1, turn: 0 }; x += u.x1 - u.x0 + g; return Object.assign(stood(u.room, at, az), { i: u.i }); }); return y && placed.some(b => meets(slab(own, y).thing, b)) ? null : own; };
    for (let dz = side ? -2 : 0; dz <= 3; dz += .25) for (let dx = -2; dx <= 2; dx += .25) for (const g of us.length > 1 ? [gap, gap + .3, gap + .6, gap + 1] : [0]) ways.push([Math.abs(dz) * .4 + Math.abs(dx) * .4 + (g - gap) * .3 * us.length, way(dx, dz, g)]);
    const own = settle(ways, placed); placed.push(...own); if (y) { blocks.push(slab(own, y)); placed.push(blocks.at(-1).thing); } return around(own).z0;
  };
  const winds = of('reeds', 'slides', 'trumpets'), big = winds.length > 7, leader = big && winds[0].i === 0 && players[0].n === 1 ? [winds[0]] : [], rest = l => l.filter(u => !leader.includes(u)), middle = (l, m) => { const k = Math.ceil(l.length / 2); return [...l.slice(0, k), ...m, ...l.slice(k)]; };
  if (big) {
    const z = row([...of('voice'), ...leader, ...of('front', 'strings')], 0, 0, { gap: .5 }); row(rest(of('trumpets')), 0, row(rest(of('slides')), 0, row(rest(of('reeds')), 0, z), { y: RISE }), { y: 2 * RISE });
    const { x0 } = around(placed); row(of('piano'), x0, z, { side: true, gap: .6 }); row([...of('drums'), ...of('amps')], x0 - 1.6, row([...of('chords'), ...of('bass')], x0 - 1.6, z - 1.6), { y: RISE });
  } else {
    const line = [...of('front').filter(u => !u.pads), ...winds], z = row(middle(line, of('front').filter(u => u.pads)), 0, row(of('voice'), line.length === 1 ? -1.1 : 0, 0, { gap: .5 }), { gap: .45 }); row(of('strings'), 0, z); row(of('drums'), 0, z); row(of('chords'), -2, z); row(of('bass'), 2, z); row(of('piano'), around(placed).x0, z, { side: true, gap: .6 }); row(of('amps'), 0, around(placed).z0, { gap: .6 });
  }
  const r = around(placed), dx = (r.x0 + r.x1) / 2, seats = players.map((_, i) => placed.filter(u => u.i === i).map(({ at }) => ({ ...at, x: at.x - dx }))), move = ({ x0, x1, z0, z1, y }) => ({ x0: x0 - dx, x1: x1 - dx, z0, z1, y }), floor = move(r);
  return { seats, blocks: blocks.map(move), steps: [], floor: { x0: floor.x0 - .4, x1: floor.x1 + .4, z0: floor.z0 - .4, z1: floor.z1 + .5 }, radius: Math.max((r.x1 - r.x0) / 2, r.z1 - r.z0) };
}
