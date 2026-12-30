// Where the players of a band stand. A band has no conductor and plays to its audience: the singer in front, the winds in rows, and the piano, the bass and the drums at their side or behind them.
// x goes to the right as the audience sees it, and z to the audience. No imports from three, so that node can test it.
const KINDS = [[/^(grand-piano|upright-piano|player-piano|square-piano)$/, 'piano'], [/^(soprano|mezzo-soprano|alto|countertenor|tenor|baritone|bass-baritone|bass|beatboxing)$/, 'voice'], [/^drum-kit$/, 'drums'], [/amplifier|leslie/, 'amps'], [/^double-bass$/, 'bass'], [/^(steel-string-guitar|archtop-guitar|classical-guitar|banjo)$/, 'chords'], [/^violin$/, 'strings'], [/saxophone|clarinet/, 'reeds'], [/trombone|tuba|sousaphone/, 'slides'], [/trumpet|cornet|flugelhorn/, 'trumpets']];
const kindOf = id => KINDS.find(([re]) => re.test(id))?.[1] || 'front', SPACE = .3, RISE = .3, sum = l => l.reduce((a, b) => a + b, 0), most = (l, f) => Math.max(0, ...l.map(f));
/**
 * players and size as in seating(). A band with more than seven winds is a big band: the reeds, the trombones and the trumpets have a row each, and the rhythm group sits at the left.
 * Returns { seats: [[{ x, y, z, turn }]], one list for each entry of players, blocks: [{ x0, x1, z0, z1, y }], the raised rows, floor: { x0, x1, z0, z1 }, radius }.
 */
export function bandstand(players, size) {
  const all = players.flatMap((p, i) => Array.from({ length: p.n }, () => ({ i, kind: kindOf(p.inst), pads: /simmons/.test(p.inst), s: size(p.inst) }))), of = (...kinds) => all.filter(u => kinds.includes(u.kind)), boxes = [], blocks = [];
  const winds = of('reeds', 'slides', 'trumpets'), big = winds.length > 7, leader = big && winds[0].i === 0 && players[0].n === 1 ? [winds[0]] : [], middle = (l, m) => { const k = Math.ceil(l.length / 2); return [...l.slice(0, k), ...m, ...l.slice(k)]; };
  const put = (u, x, y, z, side = false) => { u.at = { x, y, z, turn: side ? Math.PI / 2 : 0 }; boxes.push(side ? { x0: x - u.s.back, x1: x + u.s.front, z0: z - u.s.wide / 2, z1: z + u.s.wide / 2 } : { x0: x - u.s.wide / 2, x1: x + u.s.wide / 2, z0: z - u.s.back, z1: z + u.s.front }); };
  /** Rows from the front to the back, each one around x = mid. A row with y stands on a block. */
  const stack = (rows, mid, front, gap = .3) => { let z = front; for (const [row, y = 0] of rows) { if (!row.length) continue; z -= most(row, u => u.s.front); const wide = sum(row.map(u => u.s.wide)) + gap * (row.length - 1); let x = mid - wide / 2; for (const u of row) { put(u, x + u.s.wide / 2, y, z); x += u.s.wide + gap; } const back = z - most(row, u => u.s.back); if (y) blocks.push({ x0: mid - wide / 2 - .12, x1: mid + wide / 2 + .12, z0: back - .12, z1: z + most(row, u => u.s.front) + .12, y }); z = back - SPACE; } return z; };
  const reach = () => ({ x0: Math.min(...boxes.map(b => b.x0)), x1: Math.max(...boxes.map(b => b.x1)), z0: Math.min(...boxes.map(b => b.z0)), z1: Math.max(...boxes.map(b => b.z1)) }), piano = of('piano');
  /** The pianist looks across the stage, and the open lid sends the sound to the audience. */
  const side = (to, top) => { let z = top; for (const u of piano) { put(u, to - SPACE - u.s.front, 0, z - u.s.wide / 2, true); z -= u.s.wide + SPACE; } return z; };
  if (big) {
    const rest = l => l.filter(u => !leader.includes(u)), behind = stack([[[...of('voice'), ...leader, ...of('front', 'strings')]]], 0, 0, .5); stack([[rest(of('reeds'))], [rest(of('slides')), RISE], [rest(of('trumpets')), 2 * RISE]], 0, behind);
    const { x0 } = reach(), z = side(x0, behind + .4), rhythm = [...of('chords'), ...of('bass')], mid = x0 - SPACE - Math.max(most(piano, u => u.s.front + u.s.back), sum(rhythm.map(u => u.s.wide)) + .3, most(of('drums'), u => u.s.wide)) / 2; stack([[rhythm], [[...of('drums'), ...of('amps')], RISE]], mid, z);
  } else {
    const line = [...of('front').filter(u => !u.pads), ...winds], pads = of('front').filter(u => u.pads), last = middle(of('amps'), [...of('strings'), ...of('chords'), ...of('drums'), ...of('bass')]), behind = stack([[of('voice')]], line.length === 1 ? -1.1 : 0, 0, .5); stack([[middle(line, pads)], [last]], 0, behind, .45); if (piano.length) side(reach().x0, behind);
  }
  const r = reach(), dx = (r.x0 + r.x1) / 2, seats = players.map((_, i) => all.filter(u => u.i === i).map(({ at }) => ({ ...at, x: at.x - dx, turn: at.turn || Math.atan2(dx - at.x, 14) }))), move = b => ({ ...b, x0: b.x0 - dx, x1: b.x1 - dx }), floor = move(r);
  return { seats, blocks: blocks.map(move), steps: [], floor: { x0: floor.x0 - .5, x1: floor.x1 + .5, z0: floor.z0 - .5, z1: floor.z1 + .6 }, radius: Math.max((r.x1 - r.x0) / 2, r.z1 - r.z0) };
}
