// Who sits where. The players of an ensemble fill the rings of a half circle around the place of the conductor at 0, 0. Angles in degrees as the conductor sees them: 180 is his left, 90 straight ahead, 0 his right.
// x goes to his right and z to the audience behind him. No imports from three, so that node can test it.
const RING = 1.3, FIRST = 1.9, GAP = .12, STEP = .2;
/** Where a kind of instrument sits: [layer, from, to]. The strings of layer 0 share the whole half circle instead. A later layer sits behind the earlier ones in its part of the circle. */
const SEATS = [
  [/^(violins?|violin-|treble-viol|tenor-viol|rebec|vielle|lira|viola|cello|violoncello|viol|arpeggione|baryton|nyckel|hardanger|electric-violin)/, 0], [/^(double-bass|violone|octobass)/, 1, 58, 6], [/^(lute|theorbo|vihuela|baroque-guitar|cittern|mandolin|classical-guitar|banjo|steel-string|hurdy|archlute|oud|sitar|romantic-guitar|twelve-string|archtop|resonator|ukulele|balalaika|zither|psaltery|kithara)/, 1, 176, 120], [/^(harpsichord|clavichord|virginal|fortepiano|grand-piano|upright-piano|square-piano|celesta|harmonium|glass-armonica|toy-piano|prepared-piano|player-piano|keyboard-glock)/, 1, 176, 128], [/^(harp|triple-harp|celtic-harp)$/, 1, 178, 140],
  [/^(flute|baroque-flute|piccolo$|alto-flute|bass-flute|recorder|alto-recorder|bass-recorder|sopranino-recorder|renaissance-flute|tin-whistle|slide-whistle|ocarina|panpipes)/, 2, 126, 90], [/^(oboe|baroque-oboe|cor-anglais|heckelphone|shawm|bass-oboe|aulos|crumhorn|bagpipe)/, 2, 90, 54], [/clarinet|basset|chalumeau/, 3, 126, 90], [/bassoon|dulcian|rackett|sarrusophone/, 3, 90, 54], [/saxophone/, 3, 118, 62],
  [/horn$|^wagner-tuba|mellophone/, 4, 152, 102], [/^(natural-trumpet|trumpet|piccolo-trumpet|bass-trumpet|cornet|cornett|flugelhorn|keyed-trumpet|bugle|lur|shofar)$/, 4, 102, 68], [/trombone|sackbut|^tuba|ophicleide|serpent|cimbasso|euphonium|sousaphone/, 4, 68, 30],
  [/^(pipe-organ|carillon)/, 8, 110, 70], [/^(portative-organ|positive-organ|regal|accordion|bandoneon|concertina|harmonica|melodica|sheng)/, 1, 150, 110], [/^(soprano|mezzo-soprano|alto|countertenor|castrato|tenor|baritone|bass-baritone|bass|boy-soprano|beatboxing|overtone-singing)$/, 6, 120, 60], [/^choir/, 7, 168, 12],
  [/electric-guitar|lap-steel|pedal-steel/, 0], [/electric-bass/, 0], [/drum-kit|simmons/, 5, 105, 75], [/amplifier|leslie/, 6, 140, 40], [/minimoog|moog|vocoder|mellotron|rhodes|hammond|wurlitzer|clavinet|dx7|turntable|mpc|tr-|audio-workstation|synth|fairlight|theremin|ondes|buchla|arp-|vcs3|prophet|jupiter|synclavier|linndrum|tb-303|sp-1200|korg|cs-80|combo-organ|sequencer|eurorack|tracker|midi-|grid-|wind-controller|seaboard|telharmonium|trautonium|clavioline|tape-|pedal$|talk-box|auto-tune/, 0],
];
export const seatOf = id => { const s = SEATS.find(([re]) => re.test(id)); return s ? { layer: s[1], from: s[2], to: s[3] } : { layer: 5, from: 142, to: 38 } /* all that is struck, at the back */; };
/** Free angles of a ring between two angles, as [from, to] with from > to. */
const free = (ring, from, to) => { let out = [[from, to]]; for (const [a, b] of ring) out = out.flatMap(([f, t]) => (a <= t || b >= f ? [[f, t]] : [...(f > a ? [[f, a]] : []), ...(b > t ? [[b, t]] : [])])); return out; };

/**
 * players: [{ inst, n }]. size: id => { wide, front, back }, the room of one player in meters: front and back from his seat. look: 'conductor', or 'audience' for a band that plays to the front.
 * Returns { seats: [[{ x, y, z, turn }]], one list for each entry of players, steps: [{ r0, r1, from, to, y }], the raised rings, radius }. turn is the angle about y of a player who looks to +z when it is 0.
 */
export function seating(players, size, { look = 'conductor' } = {}) {
  const small = players.reduce((n, p) => n + p.n, 0) < 45, rings = [], seats = players.map(() => []), at = k => { while (rings.length <= k) { const last = rings.at(-1); rings.push({ r0: last ? last.r0 + last.deep : FIRST, deep: RING, taken: [], near: [], first: 99 }); } return rings[k]; }, items = players.map((p, i) => ({ ...p, i, ...seatOf(p.inst), s: size(p.inst) }));
  // The front groups share the whole half circle: the strings, or in a wind band the woodwinds, or in a brass band the brass.
  const front = [[0], [2, 3], [4]].find(l => items.some(p => l.includes(p.layer))) || [], alone = front[0] && look === 'conductor' && !players.some(p => seatOf(p.inst).layer === 1), strings = items.filter(p => front.includes(p.layer) && (!front[0] || alone)).sort((q, r) => (front[0] ? r.from - q.from : 0)), need = p => p.n * p.s.wide, all = strings.reduce((s, p) => s + need(p), 0); let a = 172; for (const p of strings) { const share = 164 * need(p) / all; [p.from, p.to] = [a, a - share]; a -= share; }
  for (const p of [...items].sort((q, r) => q.layer - r.layer || q.i - r.i)) {
    const { s, from, to } = p, span = Math.max(1, Math.ceil((s.front + s.back + GAP - .25) / RING)); let left = p.n, k = p.layer ? rings.findLastIndex(r => (small && p.layer > 1 ? r.near : r.taken).some(([f, t, layer]) => layer < p.layer && f > to + .5 && t < from - .5)) + 1 : 0; // behind the earlier layers, beside its own. And in a small ensemble a group stands where there is room behind the strings, also before an organ
    if (p.layer === 7) { k = rings.length; } const tight = p.layer === 7 ? .85 : RING;
    for (let guard = 0; left && guard < 400; guard++, k++) {
      if (p.layer === 7 && rings.length <= k) { const last = rings.at(-1); rings.push({ r0: last ? last.r0 + last.deep : FIRST, deep: tight, taken: [], near: [], first: 99 }); }
      const own = Array.from({ length: span }, (_, j) => at(k + j)), r0 = own[0].r0, deep = own.reduce((d, q) => d + q.deep, 0), r = r0 + Math.min(deep - s.back, s.front + Math.max(0, (deep - s.front - s.back) / 2)), step = (s.wide + GAP) / Math.max(.8, r0 + .1) * 180 / Math.PI;
      let room = [[from, to]]; for (const q of own) room = room.flatMap(([f, t]) => free(q.taken, f, t)); room = room.map(([f, t]) => ({ f, t, n: Math.floor((f - t) / step + 1e-6) })); if (room.every(q => !q.n) && step > from - to && own.every(q => free(q.taken, from, to).some(([f, t]) => f - t > from - to - 1))) room = [{ f: from, t: to, n: 1 }]; // wider than its part of the circle
      for (const q of room.sort((x, y) => y.n - x.n)) {
        const n = Math.min(left, q.n); if (!n) continue; left -= n; const wide = Math.min((q.f - q.t) / n, step * (p.layer === 0 && players.length > 1 ? 1.9 : 1.35)), mid = (q.f + q.t) / 2;
        for (let j = 0; j < n; j++) { const deg = mid + wide * ((n - 1) / 2 - j), t = deg * Math.PI / 180, x = r * Math.cos(t), z = -r * Math.sin(t), [lx, lz] = look === 'audience' ? [0, 9] : [0, 0]; seats[p.i].push({ x, z, r, deg, ring: k, turn: Math.atan2(lx - x, lz - z) }); }
        for (const o of own) { const part = [mid + wide * (n - 1) / 2 + step / 2, mid - wide * (n - 1) / 2 - step / 2, p.layer]; o.taken.push(part); if (!p.layer) o.near.push(part); if (p.layer > 1) o.first = Math.min(o.first, p.layer); }
      }
    }
  }
  const low = rings.findIndex(r => r.first < 99), steps = []; let h = 0; // strings sit on the floor; behind them each ring is one step higher
  const lone = k => small && items.reduce((n, p) => n + (p.layer > 1 ? seats[p.i].filter(s => s.ring === k).length : 0), 0) < 3; // one or two people of a small ensemble need no block of their own
  rings.forEach((r, k) => { if (low < 0 || k < low || look === 'audience' || lone(k)) return void (r.y = 0); h += r.deep < 1 ? .28 : STEP; r.y = Math.min(h, 1.4 + (r.deep < 1 ? 9 : 0)); });
  for (const list of seats) for (const s of list) s.y = 0; items.forEach(p => { if (p.layer > 1) for (const s of seats[p.i]) s.y = rings[s.ring].y; });
  rings.forEach((r, k) => { if (!r.y) return; const own = items.filter(p => p.layer > 1).flatMap(p => { const span = Math.max(1, Math.ceil((p.s.front + p.s.back + GAP - .25) / RING)); return seats[p.i].filter(s => k >= s.ring && k < s.ring + span).map(s => [s, p.s.wide, rings[s.ring].y]); }); if (!own.length) return; const pad = ([s, w]) => (w / 2 + .25) / Math.max(1, r.r0) * 180 / Math.PI; steps.push({ r0: r.r0, r1: r.r0 + r.deep, from: Math.min(180, Math.max(...own.map(o => o[0].deg + pad(o)))), to: Math.max(0, Math.min(...own.map(o => o[0].deg - pad(o)))), y: Math.max(...own.map(o => o[2])) }); });
  return { seats, steps, radius: rings.length ? rings.at(-1).r0 + rings.at(-1).deep : FIRST };
}
