// Calculated drums, bars, gongs, rattles and tubes from many places of the world. Pure arithmetic without browser code, so that node can test it. The measures come with each instrument from data/sounds.json.
// Everything here works in one way: a hand, a stick or a seed pushes for a moment, and the thing swings in its own tones until they die away. A push that grows from zero makes no click, and a longer one is softer.
import { recipe } from './acoustic.js';
import { clamp, dice, hills, level, lin, loudness, tap } from './tone.js';

/** Twice as many samples. The new one between two others comes from the six around it. */
function doubled(x, n) {
  const y = new Float32Array(n), m = Math.ceil(n / 2) + 3, z = new Float32Array(m + 3); z.set(x.subarray(0, m), 3); // three zeros before the start
  for (let i = 0, k = 0, a = 0, b = 0, c = z[3], d = z[4], e = z[5]; k < n; i++, k += 2) { const f = z[i + 6]; y[k] = c; if (k + 1 < n) y[k + 1] = .5859375 * (c + d) - .09765625 * (b + e) + .01171875 * (a + f); a = b; b = c; c = d; d = e; e = f; } return y;
}
/**
 * Tones that a force drives. tones: [{ hz, db, as, t60, turn, still }]: as: dB as one hears it, where the push wakes this tone less than the others, t60: seconds until a tone is 60 dB weaker, turn: -1 for one that swings the other way, still: true for one that does not follow the bend. push: the force for each sample; after its end all tones ring freely. bend: (seconds) => what all pitches are multiplied with.
 * Low tones are calculated at a half, a quarter or an eighth of the rate. A tone ends where it is 66 dB below the strongest one.
 */
export function swings({ rate, seconds, tones, push, bend = null, floor = -66 }) {
  const n = Math.round(seconds * rate), high = t => t.as ?? t.db, top = Math.max(...tones.map(high)), most = bend ? 2.2 : 1, sizes = [0, 1, 2, 3].map(k => (tones.some(t => stepOf(t) === k) ? new Float32Array(Math.ceil(n / 2 ** k) + 3) : null));
  function stepOf(t) { const f = t.hz * most; return f < rate * .0137 ? 3 : f < rate * .0275 ? 2 : f < rate * .055 ? 1 : 0; }
  sizes.forEach((out, k) => {
    if (!out) return; const own = rate / 2 ** k, w = 2 ** k, m = Math.min(out.length, Math.ceil(push.length / w)), force = k ? new Float32Array(m) : push; if (k) for (let i = 0; i < push.length && i < m * w; i++) force[i >> k] += push[i]; const turns = bend && Float64Array.from({ length: (out.length >> 5) + 1 }, (_, i) => 2 * Math.PI * bend((i * 32 + 16) / own) / own);
    for (const t of tones) {
      if (stepOf(t) !== k || t.hz > rate * .42 || high(t) < top + floor) continue; const moves = bend && !t.still, r = 10 ** (-3 / (t.t60 * own)), g = lin(t.db) * (t.turn ?? 1), over = Math.min(out.length, m + Math.ceil(own * t.t60 * (high(t) - top - floor) / 60)); let a = 0, b = 0, c = r * Math.cos(2 * Math.PI * t.hz / own), s = r * Math.sin(2 * Math.PI * t.hz / own);
      for (let i = 0; i < over;) {
        const to = moves ? Math.min(over, i + 32) : over; if (moves) { const w = t.hz * turns[i >> 5]; c = r * Math.cos(w); s = r * Math.sin(w); }
        for (const mid = Math.min(to, m); i < mid; i++) { const f = g * force[i], u = a + f; out[i] += a + f / 2; a = u * c - b * s; b = u * s + b * c; }
        for (; i < to; i++) { const u = a; out[i] += u; a = u * c - b * s; b = u * s + b * c; }
      }
    }
  });
  let x = null; for (let k = 3; k >= 0; k--) { if (x) x = doubled(x, Math.ceil(n / 2 ** k) + (k ? 3 : 0)); if (sizes[k]) { if (!x) x = sizes[k]; else for (let i = 0; i < x.length; i++) x[i] += sizes[k][i]; } } return x.length > n ? x.subarray(0, n) : x;
}
/** One push that grows and falls again within so many seconds: adds it to the force. */
function blow(push, rate, at, time, strength = 1) { const o = Math.round(at * rate), n = Math.max(3, Math.round(time * rate)); for (let i = 1; i < n && o + i < push.length; i++) push[o + i] += strength * (1 - Math.cos(2 * Math.PI * i / n)) / n; return push; }
/** A stroke: a push with a soft and a hard part, and both have the same middle, so that they wake each tone together. ms: how long the hand or the stick stays, snap: how strong the short hard part is. */
function strike(push, rate, at, ms, strength, snap) { const short = Math.min(.00026, ms / 3000); blow(push, rate, at, ms / 1000, strength); blow(push, rate, at + (ms / 1000 - short) / 2, short, strength * snap); }
/** How strongly such a stroke wakes a tone of hz: 1 for a very low one. Levels that somebody heard or measured are divided by it. */
function wakes(hz, ms, snap) { const f = x => (Math.abs(x - 1) < 1e-4 ? .5 : x < 1e-4 ? 1 : Math.sin(Math.PI * x) / Math.PI / x / (1 - x * x)); return Math.max(.02, Math.abs(f(hz * ms / 1000) + snap * f(hz * Math.min(.00026, ms / 3000))) / (1 + snap)); }
/** The many high tones of a thing that is struck. There are so many that only their number counts. from, to: Hz of the first and the last one, db: for one of them at 1500 Hz, t60: seconds. The strength of each one is new with each stroke, but its pitch belongs to the thing. */
function many({ from, to = 12000, db, t60, slope = 2.5 }, fixed, roll) { const list = []; for (let i = 0, f = from; f < to && i < 70; i++, f *= 1.035 + .03 * fixed()) list.push({ hz: f, db: db - slope * Math.log2(f / 1500) + (roll() - .5) * 8, t60: (typeof t60 === 'function' ? t60(f) : t60) * (.8 + .4 * fixed()), turn: i % 2 ? -1 : 1 }); return list; }
/**
 * Above its first tones a skin, a log or a shell has hundreds more, a few Hz apart. Nobody hears one of them: together they are a short rush, and the high ones end sooner. Without it a stroke sounds as if a machine made it.
 * bands: [[middle Hz, dB, seconds until it is 60 dB weaker], ...], each about an octave wide. A harder stroke wakes more of the high ones.
 */
function rush(data, rate, bands, { from = 0, force = .8, db = 0, seed = 1 }) {
  const o = Math.round(from * rate), up = Math.round(.0012 * rate);
  bands.forEach(([at, d, time], no) => {
    if (at > rate * .4) return; const r = dice(seed * 37 + no), w = 2 * Math.PI * at / rate, al = Math.sin(w) / 1.8, b = al / (1 + al), c = -2 * Math.cos(w) / (1 + al), k = (1 - al) / (1 + al), n = Math.min(data.length - o, Math.round(time * 1.15 * rate)), fade = 10 ** (-3 / (time * rate)); let e = lin(d + db + (force - .8) * (9 + 6 * Math.log2(Math.max(1, at / 500)))) * 14 * Math.sqrt(rate / 48 / at), x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
    for (let i = 0; i < n; i++) { const x = r() - .5, y = b * (x - x2) - c * y1 - k * y2, z = b * (y - y2) - c * z1 - k * z2; x2 = x1; x1 = x; y2 = y1; y1 = y; z2 = z1; z1 = z; data[o + i] += z * e * Math.min(1, i / up, (n - i) / 200); e *= fade; } // twice through the same filter, so that a band does not spill over the next ones
  });
}
/** The loudness of the strongest 400 ms within the first three seconds. A shorter sound counts as if silence came after it. */
function strongest(data, rate) { const w = Math.round(.4 * rate); if (data.length <= w) { const x = new Float32Array(w); x.set(data); return loudness(x, rate); } let top = -99; for (let i = 0; i + w <= data.length && i <= 3 * rate; i += w >> 2) top = Math.max(top, loudness(data, rate, i, i + w)); return top; }
/** The last work on each stroke: it grows from zero within 2 ms, it ends in silence, and its strongest 400 ms get the wanted loudness, but no peak goes over .8. share: how much of the end fades out. less: dB for a stroke that is softer than the others. */
function done(data, rate, lufs, share = .3, less = 0) {
  const n = Math.round(data.length * share), up = Math.round(.002 * rate), slow = 2 * Math.PI * 12 / rate; let rest = 0; for (let i = 0; i < up; i++) data[i] *= Math.sin(i / up * Math.PI / 2) ** 2;
  for (let i = 0; i < data.length; i++) { rest += slow * (data[i] - rest); data[i] -= rest; } /* nothing below 12 Hz */ const wc = Math.cos(Math.PI / n), ws = Math.sin(Math.PI / n); for (let i = 0, c = 1, s = 0; i < n; i++) { data[data.length - 1 - i] *= (1 - c) / 2; const u = c; c = u * wc - s * ws; s = u * ws + s * wc; }
  let top = 1e-9; for (let i = 0; i < data.length; i++) { const v = Math.abs(data[i]); if (v > top) top = v; } const g = Math.min(lin(lufs - strongest(data, rate)), .8 / top) * lin(less); for (let i = 0; i < data.length; i++) data[i] *= g; return { data };
}
/** The key of a list that is nearest to a note, and its value. */
const near = (list, note) => Object.keys(list).reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a)), nearest = (list, note) => list[near(list, note)];
/** A smooth line through points [[seconds, value], ...]. */
const line = points => t => { let i = 0; while (i < points.length - 2 && t > points[i + 1][0]) i++; const [[a, u], [b, v]] = [points[i], points[i + 1]], x = clamp((t - a) / (b - a)); return u + (v - u) * x * x * (3 - 2 * x); };

/** The tones of a round skin: nodal lines across, and the place where the Bessel function is zero. Divided by the first one it is the pitch. */
const ROUND = [[0, 2.4048], [1, 3.8317], [2, 5.1356], [0, 5.5201], [3, 6.3802], [1, 7.0156], [4, 7.5883], [2, 8.4172], [0, 8.6537], [5, 8.7715], [3, 9.761], [6, 9.9361], [1, 10.1735], [4, 11.0647], [7, 11.0864], [2, 11.6198], [0, 11.7915], [5, 12.3386], [3, 13.0152], [1, 13.3237]];
/** The Bessel function of the first kind. */
function bessel(m, x) { let s = 1; for (let k = 1; k <= m; k++) s *= x / 2 / k; let sum = s; for (let k = 1; k < 30; k++) { s *= -x * x / 4 / k / (k + m); sum += s; } return sum; }

/**
 * A stroke on a drum: { data }. strokes: { key: stroke or [stroke, stroke ...] for several at the same time }. A stroke:
 * low: Hz of the lowest tone of the skin, or tuned: true for the pitch of the key; then ring and ms are those of a drum of 200 Hz, and size says how much longer the larger ones ring. at: where it hits, 0 the middle, 1 the edge. ms: how long the hand or the stick stays, snap: how strong its short hard part is. crisp: dB of the many high tones, least: seconds that they ring at least; crowd: the same for a thing that has tones, see many(). ring: seconds until the lowest tone is 60 dB weaker, loss: how much sooner the higher ones end. air: how much the air in the drum lowers the lowest tone, .8 to 1. less: dB that a resting hand takes from the lowest tones, dull: dB that a soft hand takes from the higher ones, for each octave.
 * tones: [[times the pitch, dB at a force of .8, share of the time]] in place of the theory of a round skin. glide: cents: a hard stroke pulls the skin tighter for a moment. slide: [[seconds, times the pitch], ...]: somebody pulls at the cords while it sounds. body: [[Hz, dB, seconds]]: the air and the wood of the drum, which do not follow the skin. touch: { db, at, time }: the noise of the hand or the stick. rush: the many high tones, see rush(), for a drum of 200 Hz where it is tuned. split: no skin is equally tight all around, so each tone with a line across is two that beat, up to such a share apart.
 * hits: [[seconds, strength], ...]: more than one stroke. rings: { db, count, from, time, tones }: small metal rings that fall against the skin. db, wait: how loud and how late it is beside the others.
 * quieter: { key: dB } for a stroke that is softer than the other ones.
 */
export function drumSkin({ rate, note = 60, hz = 0, force = .8, take = 0, strokes, quieter = {}, seed = 1, lufs = -14.5 }) {
  const key = near(strokes, note), all = [strokes[key]].flat(), parts = all.map((s, no) => {
    const roll = dice(seed * 131 + note * 7 + take * 977 + no * 31), fixed = dice(seed * 19 + no), low = (s.tuned ? hz : s.low) * (s.tuned ? 1 : 2 ** ((roll() - .5) * 10 / 1200)), at = clamp((s.at ?? .3) + (roll() - .5) * .07, 0, .97), small = s.tuned ? 200 / hz : 1, time = (s.ms ?? 4) * small ** .7, ms = time * (.93 + .14 * roll()) * (.8 / force) ** .35, ring = (s.ring ?? .5) * small ** (s.size ?? 0), loss = s.loss ?? .8, snap = s.snap ?? .2, hits = s.hits ?? [[0, 1]], glide = (s.glide ?? 25) * (force / .8) ** 1.5, slide = s.slide && line(s.slide), split = s.split ?? .016, list = []; let n = 0;
    if (s.tones) for (const [times, db, share = 1] of s.tones) list.push({ hz: low * times, as: db, db: db + (times > 1 ? (roll() - .5) * 2 + (force - .8) * 6 * Math.log2(times) : 0) - 20 * Math.log10(wakes(low * times, time, snap)), t60: ring * share, turn: list.length % 3 === 1 ? -1 : 1 });
    else for (const [m, z] of ROUND) { const times = z / 2.4048, g = Math.abs(bessel(m, z * at) / bessel(m + 1, z)) * [1, .75, .5, .36, .28, .22, .18, .15][m]; const f = low * (z < 3 ? s.air ?? 1 : times), db = 20 * Math.log10(g + 1e-3) + (roll() - .5) * 2 - (times < 2 ? s.less ?? 0 : 0) - (s.dull ?? 0) * Math.log2(Math.max(1, times)), t60 = ring * (m ? 1.15 : 1) * times ** -loss, turn = (n++ + (m >> 1)) % 2 ? -1 : 1, apart = m && split ? split * (.3 + .7 * fixed()) / 2 : 0, way = (fixed() + .4 * (roll() - .5)) * Math.PI / 2; if (!apart) list.push({ hz: f, db, t60, turn }); else for (const [side, share] of [[1 + apart, Math.cos(way)], [1 - apart, Math.sin(way)]]) list.push({ hz: f * side, db: db + 20 * Math.log10(Math.abs(share) + .03), t60: t60 * (1 + 4 * (side - 1)), turn: share < 0 ? -turn : turn }); } // the parts of the skin do not all push the air the same way
    if (s.crowd || !s.tones) list.push(...many({ from: low * 5.7, db: s.crisp ?? -14, t60: f => Math.max(s.least ?? .12, ring * (f / low) ** -loss), ...s.crowd }, fixed, roll));
    for (const [f, db, t60] of s.body ?? []) list.push({ hz: f, as: db, db: db - 20 * Math.log10(wakes(f, time, snap)), t60, still: true });
    const last = hits.at(-1)[0], long = Math.min(3.5, last + Math.max(.18, 1.05 * Math.max(...list.map(t => t.t60), ...(s.rush ?? []).map(b => b[2]))) + (s.slide ? .1 : 0)), push = new Float32Array(Math.round((last + ms / 1000 * 1.3 + .001) * rate)); for (const [t, g] of hits) strike(push, rate, t, ms * (t ? .9 + .2 * roll() : 1), g, snap * (force / .8) ** .8);
    const data = swings({ rate, seconds: long, tones: list, push, bend: glide || slide ? t => (slide ? slide(t) : 1) * 2 ** (glide / 1200 * Math.exp(-t / .05)) : null });
    if (s.touch) for (const [t, g] of hits) tap(data, rate, { q: .7, time: .015, ...s.touch, db: s.touch.db + 20 * Math.log10(g) + (force - .8) * 10, from: t, seed: note + take * 17 + Math.round(t * 1e4) }); if (s.rush) for (const [t, g] of hits) rush(data, rate, s.tuned ? s.rush.map(([f, d, t60]) => [f * small ** -.5, d, t60 * small ** (s.size ?? 0)]) : s.rush, { from: t, force, db: 20 * Math.log10(g), seed: note * 3 + take * 29 + no * 7 + Math.round(t * 1e4) });
    return { data, db: s.db ?? 0, from: Math.round((s.wait ?? 0) * rate), rings: s.rings && { ...s.rings, seed: seed + note + take * 7 } };
  });
  const long = Math.max(...parts.map(p => p.from + Math.max(p.data.length, p.rings ? Math.round((p.rings.from + p.rings.time + .35) * rate) : 0))), data = new Float32Array(long);
  for (const { data: x, db, from, rings } of parts) { const g = lin(db); for (let i = 0; i < x.length; i++) data[from + i] += g * x[i]; if (rings) { const y = metal(rate, { ...rings, force }); for (let i = 0; i < y.length && from + i < long; i++) data[from + i] += y[i]; } }
  return done(data, rate, lufs, .3, quieter[key]);
}

/** Small hard things that hit a wall one after the other: adds their pushes to the force. count: how many, from and time: seconds. crowd: (0 to 1) => how dense they come, spread: how much they differ in strength, die: how much weaker the last ones are. */
function fall(push, rate, roll, { count, from = 0, time, strength = 1, crowd = null, spread = 1, ms = .12, die = 0 }) { for (let i = 0; i < count; i++) { let x = roll(); if (crowd) for (let k = 0; k < 8 && roll() > crowd(x); k++) x = roll(); blow(push, rate, from + x * time, ms / 1000 * (.7 + .6 * roll()), strength * 10 ** ((roll() - .7) * spread) * (1 - x) ** die); } }
/** Many small rings of metal, each with high tones of its own. */
function metal(rate, { db, count, from, time, tones, seed, force }) {
  const roll = dice(seed * 17 + 5), push = new Float32Array(Math.round((from + time + .002) * rate)), list = tones.flatMap(([f, d, t60]) => [...Array(9)].map(() => ({ hz: f * (.87 + .26 * roll()), db: d - 6 * roll(), t60: t60 * (.7 + .6 * roll()) })));
  fall(push, rate, roll, { count, from, time, crowd: x => Math.exp(-2.2 * x), die: 1.6, ms: .09 }); const x = swings({ rate, seconds: from + time + .34, tones: list, push }), g = lin(db + (force - .8) * 10) / Math.sqrt(count) * 1.4; for (let i = 0; i < x.length; i++) x[i] *= g; return x;
}

/**
 * A rattle: { data }. waves: { key: [{ at, time, count, db, shape, hit }, ...] }: seeds that slide or fly. shape: 'roll': they come more and more, 'shot': all at once. hit: { count, time, db }: the rest of them reaches the wall together.
 * shell: [[Hz, dB, seconds]]: the tones of the box or the horn around them. ms: how long a seed touches the wall. quieter: { key: dB } for a movement that is softer than the other ones.
 */
export function seedRattle({ rate, note = 60, force = .8, take = 0, waves, shell, ms = .12, quieter = {}, seed = 1, lufs = -14.5 }) {
  const key = near(waves, note), roll = dice(seed * 57 + note * 3 + take * 811), all = waves[key], late = .22, long = Math.max(...all.map(w => w.at + w.time + (w.hit?.time ?? 0))) * 1.03 + .01, push = new Float32Array(Math.round(long * rate)), hard = ms * (.8 / force) ** .5;
  for (const w of all) {
    const at = w.at * (1 + (roll() - .5) * .05), time = w.time * (.95 + .1 * roll()), g = lin((w.db ?? 0) + (roll() - .5) * 1.5); fall(push, rate, roll, { count: w.count, from: at, time, strength: g / Math.sqrt(w.count) * 8, crowd: w.shape === 'shot' ? x => Math.exp(-3 * x) : x => .04 + .96 * x ** 1.6 * (1 - Math.max(0, x - .93) / .07 * .6), ms: hard });
    if (w.hit) fall(push, rate, roll, { count: w.hit.count, from: at + time * .985, time: w.hit.time, strength: g * lin(w.hit.db) / Math.sqrt(w.hit.count) * 8, crowd: x => Math.exp(-2.5 * x), ms: hard });
  }
  return done(swings({ rate, seconds: long + late, tones: shell.map(([hz, db, t60]) => ({ hz: hz * (1 + (roll() - .5) * .02), db: db + (roll() - .5) * 1.5, t60 })), push }), rate, lufs, .12, quieter[key]);
}

/**
 * A bar, a bell, a gong or a bowl that is struck once: { data }. tones: [[times the pitch, dB at a force of .8, share of the time, seconds of its rise]], or sets: { key: tones }, measured for single pieces. Then the nearest set plays, and exact: false lets the higher tones differ a little from piece to piece.
 * ring: seconds until the pitch of 440 Hz is 60 dB weaker; size: how much longer the lower notes ring. ms: how long the mallet stays, for 440 Hz; soft: how much longer it stays on a larger piece. pair: [cents, dB]: nothing is perfectly round, so each low tone is two that beat. knock: { db, at, time, q }: the noise of the blow. crowd: { from, db, t60 }: the many high tones, see many(). snap: how strong the short hard part of the blow is. rush: many more high tones, so many that one hears no pitch in them, see rush(). The bands are those of a piece of 440 Hz, and a larger one has them lower.
 * hertz: { key: Hz }: the measured pitch of a piece that has no pitch of a keyboard. thump: [[Hz, dB, seconds]]: box, tube or frame, always the same. mates: the other notes of a pan, which answer when one of their tones is near. mirliton: { db, over, tones }: a thin skin over a hole of the gourd that buzzes while the note is stronger than over dB.
 */
export function beaten({ rate, note = 69, hz, force = .8, take = 0, tones, sets = null, hertz = null, exact = !!sets, ring = 2, size = .4, ms = 1.2, soft = .3, pair = null, knock = null, thump = [], crowd = null, rush: high = null, snap = .2, mates = null, mirliton = null, longest = 5, rise = 0, seed = 1, lufs = -14.5 }) {
  if (hertz) hz = nearest(hertz, note); const roll = dice(seed * 101 + note * 5 + take * 977), own = dice(seed * 7 + note), low = 440 / hz, list = [], time = ms * low ** soft, stay = time * (.94 + .12 * roll()) * (.8 / force) ** .4;
  for (const [times, db, share = 1, slow = 0] of sets ? nearest(sets, note) : tones) {
    const f = hz * times * (times > 1.02 && !exact ? 1 + (own() - .5) * .012 : 1), t60 = clamp(ring * share * low ** size, .03, 60), d = db + (times === 1 ? 0 : (roll() - .5) * 4.5) - 20 * Math.log10(wakes(f, time, snap)), up = slow || rise; list.push({ hz: f, as: db, db: d, t60 }); if (up) list.push({ hz: f, as: db, db: d, t60: 1 / (1 / t60 + 1 / (6.9 * up)), turn: -1 });
    if (pair && times < 3.2) { const more = pair[1] + (roll() - .5) * 6; /* another place, another beat */ list.push({ hz: f * 2 ** (pair[0] * (.8 + .4 * own()) / 1200), as: db + more, db: d + more, t60: t60 * 1.1 }); }
  }
  if (mates) for (const m of mates) if (m !== note) for (const k of [1, 2, 3]) for (const [j, db] of [[1, -20], [2, -21], [3, -24]]) { const f = 440 * 2 ** ((m - 69) / 12) * k, c = 1200 * Math.log2(f / hz / j); if (Math.abs(c) < 30) { const t60 = ring * low ** size * (k > 1 ? .7 : 1.1), h = f * 2 ** ((own() - .5) * 6 / 1200); list.push({ hz: h, db: db - 3 * (k - 1), t60 }, { hz: h, db: db - 3 * (k - 1), t60: .5, turn: -1 }); } }
  for (const [f, db, t60] of thump) list.push({ hz: f, db: db + (force - .8) * 8, t60 });
  if (crowd) list.push(...many(crowd, own, roll));
  const slow = Math.max(...list.map(t => t.t60), ...(high ?? []).map(b => b[2])), long = clamp(slow * .95, .25, longest), push = new Float32Array(Math.round((stay / 1000 + .0005) * rate) + 2); strike(push, rate, 0, stay, 1, snap * (force / .8) ** .8); const data = swings({ rate, seconds: long, tones: list, push });
  if (mirliton) rattling(data, rate, mirliton, swings({ rate, seconds: Math.min(long, .9), tones: list.filter(t => Math.abs(t.hz - hz) < 1), push }), force);
  if (high) rush(data, rate, high.map(([f, d, t60]) => [f * low ** -.5, d, t60]), { force, seed: note * 3 + take * 29 }); if (knock) tap(data, rate, { q: .8, time: .02, ...knock, db: knock.db + (force - .8) * 12, seed: note + take * 13 }); return done(data, rate, lufs, long < longest ? .3 : .45);
}
/** A thin skin that is glued over a hole. It moves with the air behind it, but only so far: then it slaps at the edge, once in each swing. The edge is a little soft, so the buzz fades and does not stop at once. That gives many partials of the note, and the skin has tones of its own. */
function rattling(data, rate, { db, over = -9, tones }, air, force) {
  const least = lin(over) * (.8 / force), soft = (.7 * least) ** 2, rest = Math.sqrt(least * least + soft) - least, hit = new Float32Array(air.length); for (let i = 0; i < air.length; i++) { const x = air[i] - least; hit[i] = (x + Math.sqrt(x * x + soft) - rest) / 2; } const y = swings({ rate, seconds: air.length / rate, tones: tones.map(([hz, d, t60]) => ({ hz, db: d, t60 })), push: hit }), g = lin(db); for (let i = 0; i < y.length; i++) data[i] += g * y[i];
}

/**
 * A tube of bamboo, and two hollow hands that clap in front of its mouth: { data }. open: the lowest note whose tube is open at both ends, with all partials; a tube below it is closed at the far end and has only the odd ones. ring: seconds until the note of 200 Hz is 60 dB weaker. puff: ms of the push of air. breath: how much the air hisses in it. hands: { db, at, time }: the slap itself.
 */
export function clappedTube({ rate, note = 55, hz, force = .8, take = 0, open = 48, ring = .34, puff = 9, breath = .5, hands = { db: -20, at: 900, time: .03 }, seed = 1, lufs = -14.5 }) {
  const roll = dice(seed * 91 + note * 5 + take * 977), stay = puff / 1000 * (.9 + .2 * roll()) * (.8 / force) ** .3, blown = stay * 3, push = blow(new Float32Array(Math.round((blown + .002) * rate)), rate, 0, stay), n = push.length, list = []; let low = 0, lower = 0;
  for (let i = 0; i < n; i++) { low += .16 * (roll() - .5 - low); lower += .16 * (low - lower); push[i] += breath * lower * 14 / (stay * rate) * Math.sin(Math.PI * i / n) ** 2; } // the air in the hands is not smooth
  for (let k = 1; k < 14; k += note < open ? 2 : 1) { const f = hz * k * (1 - .0022 * (k - 1)); if (f < 5200) list.push({ hz: f, db: -1.5 * Math.log2(k) + (k > 1 ? (roll() - .5) * 2 : 0), t60: ring * (200 / hz) ** .45 * k ** -.6 }); } // the end correction gets smaller for the high ones
  const data = swings({ rate, seconds: clamp(1.15 * list[0].t60, .3, 1), tones: list, push }); tap(data, rate, { q: .5, ...hands, db: hands.db + (force - .8) * 8, seed: note + take * 7 }); return done(data, rate, lufs);
}

/**
 * Tubes of bamboo that hang in a frame, and a hand that shakes it as long as the key is down: { data, loop }. tubes: [[times the pitch, dB]]. tones: [[times the pitch of the tube, dB, seconds]]. knocks: in a second; with each one the feet of all tubes hit the end of their slot. uneven: 0 to 1, how much the hand differs from a machine.
 */
export function shakenTubes({ rate, note = 60, hz, force = .8, take = 0, tubes, tones, knocks = 10, uneven = .3, seconds = 3.2, ms = .9, snap = .3, seed = 1, lufs = -16 }) {
  const roll = dice(seed * 71 + note * 3 + take * 977), round = Math.round(seconds * rate / 8) * 8, lead = Math.round(.6 * rate / 8) * 8, total = lead + round, times = [], data = new Float32Array(total + 64), many = Math.round(knocks * seconds);
  for (let i = 0; i < many; i++) times.push([(i + (roll() - .5) * uneven) / many * round / rate, .84 + .32 * roll()]); times[0][0] = 0;
  tubes.forEach(([up, dB], no) => {
    const push = new Float32Array(total + 64), late = no * .004; for (const [t, g] of times) { const own = late + .006 * roll(), hit = g * (.82 + .36 * roll()), long = ms * up ** -.4 * (.8 / force) ** .4; for (let at = t; at < (total + 60) / rate; at += round / rate) strike(push, rate, at + own, long, hit * Math.min(1, .45 + at * 2.2), snap); }
    const x = swings({ rate, seconds: (total + 64) / rate, tones: tones.map(([k, db, t60], i) => ({ hz: hz * up * k, db: db + (i ? 3 * (roll() - .5) : 0), t60: t60 * (1 / up) ** .3 * (440 / hz) ** .25 })), push }), g = lin(dB); for (let i = 0; i < x.length; i++) data[i] += g * x[i];
  });
  let mean = 0; for (let i = lead; i < total; i++) mean += data[i] / round; for (let i = 0; i < data.length; i++) data[i] -= mean; for (let i = 0; i < 96; i++) data[i] *= Math.sin(Math.PI * i / 192) ** 2;
  return { data: level(data, rate, { lufs, from: lead, to: total }), loop: [lead / rate, total / rate] };
}

/**
 * A bow with one wire and an open gourd, struck with a stalk of grass: { data }. wires: the two deep notes, with the wire free or pinched. partials: which partials the gourd can bring out. A key that is not a deep note is such a partial of one of the two: the wire is struck as always, and then the player moves the gourd at her chest until this partial steps forward.
 * place: where the stalk hits, a share of the wire. ring: seconds until the deep note is 60 dB weaker. lift: dB that the gourd gives, swell: seconds until it is there.
 * wood: dB by which the stick of the bow lifts one partial and holds another. Each partial also has its own time. A wire whose partials are all alike sounds like an organ. stalk: the rustle of the stroke, see rush().
 */
export function gourdBow({ rate, note = 41, hz, force = .8, take = 0, wires = [41, 43], partials = [3, 4, 5], place = .14, ring = 4.2, lift = 13, swell = .11, ms = .5, snap = .6, wood = 8, stalk = [[900, -27, .09], [2200, -24, .06], [5000, -25, .035]], seed = 1, lufs = -14.5 }) {
  const roll = dice(seed * 61 + note * 5 + take * 977), own = dice(seed * 61 + 7), bow = hills(seed + 3, wood, 3), deep = wires.map(w => 440 * 2 ** ((w - 69) / 12)), found = partials.flatMap(k => deep.map(f => [k, Math.abs(1200 * Math.log2(hz / k / f))])).filter(([, c]) => c < 60).sort((a, b) => a[1] - b[1])[0], k = wires.includes(Math.round(note)) || !found ? 1 : found[0], f0 = hz / k, at = place * (.92 + .16 * roll()), list = [];
  for (let p = 1; p * f0 < 6500; p++) {
    const f = f0 * p * (1 + 1.2e-5 * (p * p - k * k)), t60 = ring * (.65 + .7 * own()) / (1 + (f / 1700) ** 1.5), db = 20 * Math.log10(Math.abs(Math.sin(Math.PI * p * at)) + .04) - 4.5 * Math.log2(p) + (p === k ? 0 : bow(f)) + 2 * (roll() - .5) + (p > 1 ? 0 : 3); list.push({ hz: f, db, t60 }); if (f < 1500) list.push({ hz: f * 1.0007, db: db - 9, t60: t60 * 1.3 });
    if (p === k && k > 1) for (const [d, less] of [[0, 0], [.9, -10], [-1.3, -12]]) list.push({ hz: f + d, db: db + lift + less, t60 }, { hz: f + d, db: db + lift + less, t60: 6.9 * swell, turn: -1 }); // the hand never holds the gourd quite still
    else if (k > 1 && p > 1) for (const t of list) if (Math.abs(t.hz / f - 1) < .001) t.db -= 6;
  }
  const stay = ms * (.8 / force) ** .4, push = new Float32Array(Math.round((stay / 1000 + .001) * rate)); strike(push, rate, 0, stay, 1, snap); const data = swings({ rate, seconds: Math.min(3.6, ring), tones: list, push }); rush(data, rate, stalk, { force, seed: note + take }); return done(data, rate, lufs, .4);
}

/** A stroke is never quite the same twice: four versions of each one come in turn, and they stay in memory. */
const alive = make => { const play = recipe(make); let turn = 0; return (c, out, o) => play(c, out, { take: turn++ % 4, ...o }); };
export const worldStruck = { drumSkin: alive(drumSkin), seedRattle: alive(seedRattle), beaten: alive(beaten), clappedTube: alive(clappedTube), shakenTubes: alive(shakenTubes), gourdBow: alive(gourdBow) };
