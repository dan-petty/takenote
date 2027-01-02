// The acting of the MetroGnome: what his body, his head and his left arm do around the baton. Pure arithmetic, so that node can test it: the same moment of the same music always gives the same pose. build/gnome.js draws a pose, and leader.js knows which part of the play it is.
// The beat of the baton and the beard come from beat.js. Only swings() makes the way of the point a little larger, and at each beat the point is at its lowest place as before. All the rest moves around them as conductors do it (docs/SCENES.md names the sources) and as drawn figures do it: he gathers before he moves, slows down into a pose and out of it, one part leads and the others follow, and the point of the hat comes last.
import { REST as DOWN, stroke, waits } from './beat.js';
import { LEFT } from './arm.js';
import { entries } from './review.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), dice = n => (Math.imul(n + 7, 2654435761) >>> 0) / 2 ** 32; // always the same number for the same n
export const ease = f => { f = clamp(f, 0, 1); return f * f * f * (10 - 15 * f + 6 * f * f); };

// ---- a pose is a list of numbers, so that poses can be added and mixed ----
const FIELDS = ['sink', 'ahead', 'side', 'turn', 'nod', 'look', 'tilt', 'browL', 'browR', 'x', 'y', 'z', 'fingers', 'index', 'wrist', 'roll', 'carry', 'hat', 'about', 'tipSide', 'tipAhead', 'hangSide', 'hangAhead', 'hangUp', 'sway', 'shut', 'glad', 'stand', 'hop', 'drop', 'flip', 'farX', 'farY', 'lead'];
/** The place of each number in a pose. */
export const K = Object.fromEntries(FIELDS.map((f, i) => [f, i])); const HAND = K.x;
/** His left hand in front of the body: x, y, z, fingers, index, wrist, roll, as `left` of REST in build/gnome.js. When his arm goes to the front, the palm looks down at a roll of 0, and at -1.6 the thumb is above. */
export const HANDS = {
  hip: [...LEFT, .6, -.7, -.4, -1.75], breath: [.33, .55, .2, 1, 1, .2, -.65], loud: [.37, .53, .19, 0, 0, .1, -1.6], low: [.26, .29, .3, 1, 1, .1, -2.3], high: [.35, .6, .22, 1, 1, .2, -1.5], hush: [.27, .31, .3, 1, 1, -.5, 0], ear: [.225, .525, .07, 1, 1, -.2, -.35], open: [.37, .43, .25, 1, 1, .1, -1.5],
  gather: [.27, .5, .17, .8, .8, .5, -.45], give: [.42, .4, .26, 1, 1, .1, -1.2], point: [.42, .4, .26, 0, 1, -.2, -1.5], front: [.31, .43, .33, 1, 1, .1, -1.2], hold: [.36, .46, .24, 1, 1, .1, -1.5], cut: [.31, .42, .27, 0, 0, .1, -1.6],
  beard: [.12, .42, .27, .5, .5, .2, -1.64], combed: [.12, .24, .29, .5, .5, .2, -1.5], brim: [.19, .62, .1, .3, .3, .3, -1.64], up: [.26, .72, .1, .3, .3, .3, -1.64], aside: [.46, .52, .1, .3, .3, .5, -1.64], bow: [.42, .31, .2, .3, .3, .7, -1.64],
};
/** While he waits, his staff stands on the ground beside him (stand: 1), his hand on it. */
export const pose = (o = {}, hand = HANDS.hip) => { const p = FIELDS.map(f => o[f] ?? +(f === 'stand')); hand.forEach((v, i) => { p[HAND + i] = v; }); return p; };
/** The place of `stand` in a pose, for mime.js. */
export const STAND = K.stand;
export const STILL = pose(), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** A brow rises only so far as the hat leaves room, and hardly sinks: a low brow looks angry or tired. */
const brow = v => (v > 0 ? Math.tanh(v) : .3 * Math.tanh(v / .3));
/** The same for pose() of build/gnome.js. at: the baton and the swing of the beard, from beat.js. */
export const fields = (p, [x, y, now, ...swing]) => ({ place: [x + p[K.farX], y + p[K.farY]], lead: p[K.lead], beard: [now + p[K.sway], ...swing], sink: p[0], lean: [p[1], p[2]], turn: p[3], head: [p[4], p[5], p[6]], brows: [brow(p[7]), brow(p[8])], eyes: [p[K.shut], p[K.glad]], left: { hand: p.slice(9, 12), fingers: p[12], index: p[13], wrist: p[14], roll: p[15] }, carry: p[K.carry], stand: p[K.stand], hop: p[K.hop], drop: p[K.drop], flip: p[K.flip], hat: p[K.hat], about: p[K.about], tip: p.slice(K.tipSide, K.hangUp + 1) });
/** He turns to somebody, from -1 at his right to 1 at his left: the head by `head` and the body by `body`. The chest turns less to his right, because the arm with the baton stays in its place, and the head only so far that the beard stays before the coat. Over his left shoulder he lifts the chin a little. */
export const face = (p, head, body) => { const h = p[K.look] + .3 * head, most = h > 0 ? .12 : .21; p[K.turn] += body * (body > 0 ? .46 : .2); p[K.look] = most * Math.tanh(h / most); p[K.nod] -= .8 * Math.max(0, p[K.look]); };
/** A slow blink, d seconds after the moment in which his eyes are closed. */
export const blink = d => ease((d + .17) / .17) * (1 - ease((d - .05) / .33));
/** He blinks about every PAUSE seconds. moment(n) is the n-th time: without an order, always the same, and 4 to 7 seconds after the one before. */
const PAUSE = 5.5, moment = n => PAUSE * n + 1.5 * (dice(n + 3) - .5);
/** The hat comes last: its point is still where the head was a moment ago, and then swings a little past its place. And last of all comes the very tip, which hangs there and goes where the head went before that. at(sec): the pose so many seconds earlier. against: how fast the beard goes to his left; the hat goes a little the other way. */
export function drag(at, against = 0) {
  const all = [0, 1, 2].map(i => at(i * .14)), p = all[0], held = p[K.hat], back = ([now, was, old]) => .11 * (1 - held) * Math.tanh(4 * (1.2 * was - now - .2 * old)), late = (list, k) => { const [now, was, old] = list.map((v, i) => v * (1 - held) + 2 * held * all[i][k]); return .45 * Math.tanh(7 * (.43 * old - .07 * was - .36 * now)); } /* in his hand the hat goes where the hand goes */;
  const side = all.map(q => q[K.side] + .8 * q[K.tilt] + .25 * (q[K.turn] + q[K.look] + q[K.about])), ahead = all.map(q => q[K.ahead] + q[K.nod]); p[K.tipSide] = back(side) - .04 * against; p[K.tipAhead] = back(ahead); p[K.hangSide] = late(side, K.x); p[K.hangAhead] = late(ahead, K.z); p[K.hangUp] = .7 * Math.tanh(9 * (all[1][K.hop] - p[K.hop])); return p;
}

// ---- what he knows of a piece before it begins ----
/** Below SOFT he listens, and above LOUD he stands large. ALONE: after so many bars without another reason the left hand helps a phrase. SHOWN: seconds that such a gesture lasts at least. */
const SOFT = .47, LOUD = .72, ALONE = 8, SHOWN = 1.6, force = l => clamp((l - .25) / .6, 0, 1);
/**
 * Writes into each beat of follow() or written() what he has in mind there, `mind`: { force, look, left, up }, and into the list `cues`: [{ p, x, one }], who comes in after a rest and at which beat. side(voice): where its players sit, from -1 to 1, which is at his left.
 * A bar has one loudness, or he would bow to each accent. What grows over some bars he shows from the beginning, because he knows the piece. While he counts before the music, see countIn() in timing.js, he looks at the visitor and hardly moves: then one counts with him.
 */
export function learn(beats, events = [], side = () => 0) {
  const bars = []; let j = 0; beats.forEach((b, i) => { if (b.count) { b.mind = { force: .35, look: 0, left: 'hip', up: 0, seen: 1 }; return; } if (!bars.length || b.k === 0) bars.push({ from: i, sum: 0, sec: 0, who: new Set(), left: 'hip', up: 0 }); const r = bars.at(-1); r.to = i + 1; r.sum += b.loud; r.sec += b.usual; for (; j < events.length && events[j].start < b.end - 1e-3; j++) r.who.add(events[j].voice); r.loud = r.sum / (r.to - r.from); });
  const last = (i, left, fits) => { bars[i].left = left; for (let q = i + 1, sec = bars[i].sec; sec < SHOWN && bars[q]?.left === 'hip' && fits(bars[q]); sec += bars[q++].sec) bars[q].left = left; };
  for (let i = 0; i < bars.length; i++) { let z = i; while (bars[z + 1] && bars[z + 1].loud > bars[z].loud + .015 && bars[z + 1].loud < bars[z].loud + .3) z++; if (z > i + 1 && bars[z].loud > bars[i].loud + .15) { for (let q = i; q <= z; q++) Object.assign(bars[q], { left: 'grow', up: (q - i) / (z - i) }); i = z; } }
  let quiet = 0; bars.forEach((r, i) => {
    if (r.left !== 'hip') { quiet = 0; return; } quiet++; const was = bars[i - 1], soft = r.loud < SOFT, loud = r.loud > LOUD;
    if (soft && (!was || was.loud > r.loud + .15)) last(i, was ? 'ear' : 'hush', q => q.loud < SOFT); else if (loud && (!was || was.left === 'grow' || r.loud > was.loud + .15)) last(i, 'loud', q => q.loud > LOUD); else if (quiet > ALONE) last(i, soft ? 'hush' : loud ? 'loud' : 'open', () => true);
  });
  bars.forEach((r, i) => { const who = [...bars[i & ~1].who], look = who.length ? .5 * side(who[Math.floor(dice(i >> 1) * who.length)]) : 0; for (let q = r.from; q < r.to; q++) beats[q].mind = { force: force(r.loud), look, left: r.left, up: r.up, seen: 0 }; });
  beats.cues = entries(events, beats, e => e.voice).map(({ p, groups }) => ({ p, x: groups.reduce((s, g) => s + side(g), 0) / groups.length, one: groups.length === 1 })); beats.blinks = blinksOf(beats); return beats;
}
/** When he blinks in a piece: near each moment(n), on a beat or between two, but away from the first beat of a bar, and never while he gives an entry. In seconds of its beats, which it writes into mind.sec. */
function blinksOf(beats) {
  let sec = 0; for (const b of beats) { b.mind.sec = sec; sec += b.usual; } const bars = beats.filter(b => b.k === 0), first = bars.map(b => b.mind.sec), out = [];
  const places = beats.flatMap((b, i) => [i, i + .5].filter(p => !beats.cues.some(c => Math.abs(p - c.p + .3) < 2.2 * clamp(.5 / b.usual, 1, 2))).map(p => b.mind.sec + (p - i) * b.usual)).filter(t => bars.every(b => Math.abs(b.mind.sec - t) > Math.min(.301, .301 * b.of * b.usual))).map(t => ({ t, bad: 9 * Math.max(0, .35 - Math.min(...first.map(s => Math.abs(s - t)))) }));
  for (let n = 1; moment(n) < sec; n++) { const cost = o => Math.abs(o.t - moment(n)) + o.bad, best = places.reduce((a, b) => (cost(b) < cost(a) ? b : a), { t: 0, bad: 9 }); if (Math.abs(best.t - moment(n)) < 2 && best.t - (out.at(-1) ?? 0) > 3) out.push(best.t); } return out;
}
/** The same without a piece, where one knows only the bar: in the middle of one bar in so many, or more than once in a very slow one. */
function inBar(b, f) {
  const bar = b.of * b.usual, times = Math.max(1, Math.round(bar / PAUSE)), one = Math.max(1, Math.round(PAUSE / bar)), n = b.bar || 0, group = Math.floor(n / one), x = (b.k + f) / b.of * times, part = Math.floor(x);
  return n - group * one === Math.floor(dice(group) * Math.min(one, 1 + Math.floor(1.5 / bar))) ? blink((x - part - .5) * bar / times + (dice(9 * n + part) - .5) * Math.min(1, .3 * bar)) : 0;
}
/** Without a piece he is calm and clear. In each fourth bar he looks at the visitor, and in each eighth one his hand opens too. In between he looks beside him, as if his crew stood there. */
const alone = b => { const n = (((b.bar || 0) % 8) + 8) % 8, seen = +(n % 4 === 3); return { force: .42, look: seen ? 0 : n < 3 ? -.42 : .36, left: n === 7 ? 'open' : 'hip', up: 0, seen }; }, mindOf = b => b.mind || alone(b);

// ---- the beat in his body ----
/** weight: how much a beat has. He settles on the first one like somebody who has set down a load together with others. calm: a fast beat leaves less time, so he moves less. size: with the loudness too. */
const weight = b => (b.k ? (b.of > 3 && b.k * 2 === b.of ? .42 : .3) : 1), calm = b => clamp((b.usual / .6) ** .8, .28, 1.1), size = b => calm(b) * (.55 + .6 * mindOf(b).force);
/** A beat of the list. Before the first one and after the last one there is nothing to carry. counts: he counts bars before the first one, as in the room Conduct. */
const beatOf = (beats, i) => beats[i] || { ...beats[i < 0 ? 0 : beats.length - 1], ...(i < 0 && beats.counts ? { k: (((beats[0].k + i) % beats[0].of) + beats[0].of) % beats[0].of } : { none: true }) };
/** His height from beat to beat, from -1 to 1: low a moment after the beat, because the weight falls into it and the knees catch it, and high in the second half, before the next one. lag: seconds by which a part of him follows. */
export function height(beats, i, f, lag) {
  const at = (n, part) => part + Math.min(.2, lag / beatOf(beats, n).usual), low = n => { const b = beatOf(beats, n); return b.none ? 0 : -weight(b) * size(b); };
  const top = n => { const a = beatOf(beats, n), b = beatOf(beats, n + 1); return b.none ? (a.none ? 0 : .4 * size(a)) : (a.none ? 1.2 : .12 + .7 * weight(b)) * size(b); }, way = (a, b, from, to) => a + (b - a) * ease((f - from) / (to - from)), down = at(i, .12), up = at(i, .6);
  return f < down ? way(top(i - 1), low(i), at(i - 1, .6) - 1, down) : f < up ? way(low(i), top(i), down, up) : way(top(i), low(i + 1), up, 1 + at(i + 1, .12));
}
/** What he has in mind f after beat i: each thing lasts as long as its beats, and changes in SLOW seconds, a little early. hands: how much of each gesture. */
const SLOW = 1, EARLY = .22;
function mindAt(beats, i, f) {
  const out = { force: 0, look: 0, up: 0, seen: 0, hands: {} }; let j = clamp(i, 0, beats.length - 1), start = (j - i - f) * beatOf(beats, i).usual - EARLY; while (j > 0 && start > -SLOW / 2) start -= beats[--j].usual;
  for (let gone = 0; ; j++) { const b = beats[j], m = mindOf(b), end = start + b.usual, to = j >= beats.length - 1 ? 1 : ease(end / SLOW + .5), w = to - gone; for (const k of ['force', 'look', 'up', 'seen']) out[k] += w * m[k]; out.hands[m.left] = (out.hands[m.left] || 0) + w; if (to === 1) return out; gone = to; start = end; }
}
/** An entry, d beats after it: his eyes are with the players about one beat before, his hand gathers, and gives them the beat. Returns how much of each there is. */
const cueAt = (d, wide) => { const x = d / wide, part = (a, b, c, e) => ease((x - a) / (b - a)) * (1 - ease((x - c) / (e - c))); return { eyes: part(-1.75, -1, .35, 1.3), gather: part(-1.3, -.5, -.42, .08), give: part(-.42, .08, .5, 1.7) }; };
/** How far the baton is to his right, `lag` seconds before f after beat i. */
export const out = (beats, i, f, lag = 0) => { const b = beatOf(beats, i); f -= lag / b.usual; return f < 0 ? stroke(beatOf(beats, i - 1), b, Math.max(0, 1 + f))[0] : stroke(b, beatOf(beats, i + 1), f)[0]; };
/** What his arm does with the staff between two beats, written into a pose: how much farther than the baton of beat.js its point goes, to his right and up, and how the wrist leads. His hand is down and up AHEAD seconds before the point, or an eighth of a short beat, so the point comes last, as the end of a rope does. SNAP: so far the wrist bends for it at most. */
const AHEAD = .07, SNAP = .25;
export const swings = (p, beats, i, f) => {
  const at = n => { const b = beatOf(beats, n); return b.none ? null : b; }, place = (n, f, arm) => { const a = at(n), b = at(n + 1); return a || b ? stroke(a, b, f, !!a && waits(a), arm) : DOWN; }, [x, y] = place(i, f), [X, Y] = place(i, f, true), { usual } = beatOf(beats, i), ahead = Math.min(AHEAD, usual / 8), over = (f - 1) * usual + ahead; // seconds of the next beat
  p[K.farX] = X - x; p[K.farY] = Y - y; p[K.lead] = SNAP * Math.tanh(((over > 0 ? place(i + 1, over / beatOf(beats, i + 1).usual, true) : place(i, f + ahead / usual, true))[1] - Y) / SNAP);
};
/** So much of the upbeat he needs to take up the staff that stands beside him. From there on its point goes the way of beat.js. */
const TAKEN = .62, gently = f => { f = Math.min(1, f); return f * f * (3 - 2 * f); };
/** How far it still stands on the ground, in the upbeat. */
export const standing = (i, f) => (i < 0 ? 1 - gently(f / TAKEN) : 0);
/** All of him but the point of the hat, f after beat i. Before the first beat i is -1, and he breathes in with the players. */
function body(beats, i, f) {
  const b = beatOf(beats, i), at = i + f, ready = ease((at + 1) * Math.min(1, b.usual / .5)), m = mindAt(beats, i, f); for (const k in m.hands) m.hands[k] *= ready; // in the upbeat he breathes, and only then he shows what he wants
  const p = [...STILL], n = beats.length, h = height(beats, i, f, 0), late = height(beats, i, f, .07), sway = -.15 * calm(b) * (.55 + .6 * m.force), soft = (1 - m.force) ** 2, { grow = 0, ear = 0, loud = 0, hush = 0, open = 0 } = m.hands, hand = [...HANDS.hip]; let free = 1;
  /** Gives a part of what is left of his hand to a gesture. */
  const give = (to, w) => { w *= free; free -= w; to.forEach((v, k) => { hand[k] += w * (v - HANDS.hip[k]); }); };
  swings(p, beats, i, f); p[K.stand] = b.none ? standing(i, f) : 0; p[K.sink] = -.037 * h + .022 * soft + .02 * ear; p[K.ahead] = -.085 * height(beats, i, f, .03) + .08 * soft - .03 * m.force; p[K.side] = sway * out(beats, i, f); p[K.nod] = -.1 * late; p[K.browL] = .45 * h + .5 * soft + .4 * m.seen; p[K.browR] = .45 * h + .4 * soft + 1.1 * m.seen; p[K.tilt] = .06 * m.seen + .6 * sway * out(beats, i, f, .1); // his head goes on where the trunk points to, a little later: so he is one curve and no stick
  let look = m.look, turn = m.look, awake = 0; for (const cue of beats.cues || []) {
    if (at < cue.p - 3.5 || at > cue.p + 3.5) continue;
    const { eyes, gather, give: gives } = cueAt(at - cue.p, clamp(.5 / b.usual, 1, 2)), mine = ease((cue.x + .45) / .35); // who sits at his right gets the beat from his eyes and the baton: his left hand would lie before his beard
    look += (cue.x - look) * eyes; turn += (cue.x - turn) * Math.max(.6 * eyes, gives); p[K.browL] += .8 * eyes; p[K.browR] += .6 * eyes; awake = Math.max(awake, eyes); p[K.ahead] += .05 * gives - .04 * gather; p[K.side] += .1 * cue.x * gives; p[K.nod] += .08 * gives - .08 * gather; give(HANDS.gather, gather * mine); give(mix(HANDS.front, HANDS[cue.one ? 'point' : 'give'], ease(cue.x * 2)), gives * mine);
  }
  const start = b.mind ? Math.min(1, b.usual / .55) * ease((at + .95) / .65) * (1 - ease(at + .1)) : 0, end = b.mind && n > 2 ? (at - n) * Math.min(1, b.usual / .3) /* where the last beats are very fast he begins earlier */ : -9, holds = ease((end + 1.3) / .8); // with a piece both hands breathe in, and at its end the left one holds the last note and closes it
  if (start) give(HANDS.breath, start); if (holds) { give(HANDS.hold, holds); const cut = ease((end + .28) / .28), up = ease((end + .6) / .35); mix(hand, HANDS.cut, cut).forEach((v, k) => { hand[k] = v; }); hand[1] += .05 * up * (1 - cut); p[K.sink] += .02 * cut - .012 * up; p[K.nod] += .1 * cut - .08 * up; }
  const heard = ear * free; p[K.look] = -.12 * heard; face(p, look, turn * ready); p[K.tilt] -= .15 * heard; p[K.side] += .17 * heard;
  // His eyes: the lids sink a little where he listens and blink now and then. He smiles with them at the visitor, and at the end of a piece.
  const low = (.2 * heard + .12 * soft * soft) * (1 - awake), closed = beats.blinks ? Math.max(0, ...beats.blinks.map(t => blink(b.mind.sec + f * b.usual - t))) : b.none ? 0 : inBar(b, f); p[K.shut] = low + (1 - low) * closed; p[K.glad] = Math.max(.8 * m.seen, .6 * ease(end + 1));
  const strikes = loud * free, sings = (grow + open) * free; give(mix(HANDS.low, HANDS.high, ease(m.up)), grow); give(HANDS.ear, ear / (1 - grow || 1)); give(HANDS.loud, loud / (1 - grow - ear || 1)); give(HANDS.hush, hush / (1 - grow - ear - loud || 1)); give(HANDS.open, open / (1 - grow - ear - loud - hush || 1)); hand[1] += (.07 * strikes + .03 * sings) * late; // where it is loud his fist strikes with him
  hand.forEach((v, k) => { p[HAND + k] = v; }); return p;
}
/** His pose f after beat i of the list. swing: the beard, from beat.js. */
export function act(beats, i, f, swing = DOWN.slice(2)) { return drag(sec => { let k = i, g = f - sec / beatOf(beats, i).usual; while (g < 0) { k--; g++; } return body(beats, k, g); }, swing[1]); }

// ---- before and after ----
/** Poses at some seconds, and a soft way through them: he rests in a pose that comes twice, and goes on through the others. */
export const through = (keys, t) => { const i = Math.max(1, keys.findIndex(k => k[0] >= t)), z = keys.at(-1); if (t >= z[0]) return [...z[1]]; const [[ta, a], [tb, b]] = [keys[i - 1], keys[i]], d = tb - ta, f = clamp((t - ta) / d, 0, 1), was = keys[i - 2], next = keys[i + 1], slope = (l, m, r, dl, dr) => { const u = (m - l) / dl, v = (r - m) / dr; return u * v > 0 ? 2 * u * v / (u + v) : 0; }, g = f * f * (3 - 2 * f); return a.map((v, k) => v + (b[k] - v) * g + d * ((f ** 3 - 2 * f * f + f) * (was ? slope(was[1][k], v, b[k], ta - was[0], d) : 0) + (f ** 3 - f * f) * (next ? slope(v, b[k], next[1][k], d, next[0] - tb) : 0))); };
/** He strokes his beard at COMB seconds, and again after EACH, which takes HELD seconds. */
const COMB = 6, EACH = 23, HELD = 3, GAZE = 4.3, STROKE = [[0, pose()], [.75, pose({ nod: -.06, tilt: -.09, look: .06, browL: .7, sway: 0 }, HANDS.beard)], [1.15, pose({ nod: -.08, tilt: -.1, look: .06, browL: .8, sway: -.05 }, [.125, .4, .275, .4, .4, .2, -1.64])], [2.1, pose({ nod: .02, tilt: -.05, look: .03, browL: .5, sway: .16 }, HANDS.combed)], [2.6, pose({ nod: 0, tilt: -.02, sway: .1 }, [.2, .24, .27, .5, .2, .1, -1.6])], [3.3, pose({ sway: 0 })], [9, pose()]];
/** After IDLE seconds without anybody he ends his breath and stands still, so that the page draws nothing and a phone can rest. stillAt(from): when that is, in the seconds of wait(), if somebody was there last at `from`. He does not end with his hand in the beard. */
const IDLE = 27; export const BREATH = 4.6, stillAt = (from = 0) => { let at = BREATH * Math.ceil((from + IDLE) / BREATH); while (at > COMB && (at - COMB) % EACH < BREATH + HELD) at += BREATH; return at; };
/** He waits, `sec` seconds after he began to: breath, a look to one side and one with a smile at the visitor, a slow blink, the weight on the other leg, and once in a while the hand through the beard. quiet: without the hand, where somebody reads beside him. end: from stillAt(), the end of his last breath. */
export const wait = (sec, quiet = false, end = stillAt()) => drag(back => {
  const s = Math.max(0, sec - back), n = Math.floor(s / GAZE), life = 1 - ease((s - end) / BREATH + 1), air = .5 - .5 * Math.cos(2 * Math.PI * s / BREATH + .5 * Math.sin(2 * Math.PI * s / BREATH)), you = k => +(k % 3 === 0), seen = k => (you(k) ? 0 : dice(k) - .5), go = ease((s - n * GAZE) / .6), look = n ? seen(n - 1) + (seen(n) - seen(n - 1)) * go : 0, leg = k => (k % 2 ? 1 : -1) * .035 * Math.min(1, k), m = Math.floor(s / 9.7);
  const p = !quiet && s > COMB ? through(STROKE, (s - COMB) % EACH) : pose(); p[K.sink] += -.007 * air + .004; p[K.ahead] -= .022 * air; p[K.nod] -= .03 * air; face(p, 2 * look, look); p[K.side] += m ? leg(m - 1) + (leg(m) - leg(m - 1)) * ease((s - m * 9.7) / 1.3) : 0; p[K.glad] = .8 * (n ? you(n - 1) + (you(n) - you(n - 1)) * go : go); const q = Math.round(s / PAUSE); p[K.shut] = q ? blink(s - moment(q)) : 0; return mix(STILL, p, life);
});
/** The end of a piece that was played to its end, `sec` seconds after its last note: he stands still, turns round when the visitor is behind him, takes the hat off and bows, once. BOW: how long that is. */
const TURN = 1.1, END = (() => {
  const T = 1.35, seen = { nod: -.04, browL: .6, browR: .8, glad: 1 }, off = { ...seen, hat: 1 }, low = { ahead: .4, nod: .22, side: -.04, hat: 1, shut: .7, glad: 1 };
  return [[0, pose({ sink: .03, nod: .08, glad: .6, stand: 0 }, HANDS.cut)], [.35, pose({ sink: -.004, ahead: -.03, nod: -.02, glad: .6, stand: 0 }, HANDS.cut)], [1, pose({ sink: -.004, ahead: -.03, nod: -.02, glad: .6, stand: .6 }, HANDS.cut)], [T, pose({ sink: .012, glad: .6 }, HANDS.combed)], [T + .5, pose(seen, HANDS.brim)], [T + .6, pose(off, HANDS.brim)], [T + .9, pose({ ...off, ahead: -.03 }, HANDS.up)], [T + 1.25, pose({ ...off, sink: -.01, side: .03 }, HANDS.aside)], [T + 1.8, pose(low, HANDS.bow)], [T + 2.15, pose(low, HANDS.bow)], [T + 2.75, pose({ ...off, sink: -.01, side: .03 }, HANDS.aside)], [T + 3.1, pose({ ...off, ahead: -.03 }, HANDS.up)], [T + 3.4, pose(off, HANDS.brim)], [T + 3.5, pose(seen, HANDS.brim)], [T + 4.1, pose({ browR: .5, glad: .8 })], [T + 4.7, pose()]];
})();
export const BOW = turns => END.at(-1)[0] + (turns ? TURN : 0), bow = (sec, turns = false) => drag(back => { const s = Math.max(0, sec - back), at = END[3][0], p = through(END, turns ? Math.min(s, Math.max(at, s - TURN)) : s); if (turns) { const f = clamp((s - at + .1) / (TURN + .1), 0, 1); p[K.about] = -Math.PI * ease(f); /* to his right, so the staff goes around behind him and not over his desk */ p[K.sink] += .014 * Math.sin(3 * Math.PI * f) ** 2 * Math.sin(Math.PI * f); /* three small steps */ } return p; });
