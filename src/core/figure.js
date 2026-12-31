// The jointed wooden figure as numbers: how long its parts are, how far its joints may turn, and how a pose becomes a place and a direction for each part. The shapes are in src/instruments/build/manikin.js, the poses in poses.js.
// Units are meters and degrees. The figure looks to +z, up is +y, and its left side is +x. No imports, so that node can test it.
// A moving figure is calculated in each picture, so the sums are written out: a loop over three numbers takes ten times as long.
const RAD = Math.PI / 180, add = ([a, b, c], [x, y, z]) => [a + x, b + y, c + z], sub = ([a, b, c], [x, y, z]) => [a - x, b - y, c - z], scale = ([a, b, c], k) => [a * k, b * k, c * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], long = a => Math.sqrt(dot(a, a)), unit = a => scale(a, 1 / (long(a) || 1)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
// Directions as quaternions [x, y, z, w].
const about = ([x, y, z], deg) => { const s = Math.sin(deg * RAD / 2); return [x * s, y * s, z * s, Math.cos(deg * RAD / 2)]; }, times = ([a, b, c, d], [x, y, z, w]) => [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z], back = ([x, y, z, w]) => [-x, -y, -z, w], chain = (...q) => q.reduce(times);
export const turned = ([a, b, c, w], [x, y, z]) => { const p = 2 * (b * z - c * y), q = 2 * (c * x - a * z), r = 2 * (a * y - b * x); return [x + w * p + b * r - c * q, y + w * q + c * p - a * r, z + w * r + a * q - b * p]; };
const even = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]); return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }, slerp = (a, b, t) => { let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], k = 1 - t, m = c < 0 ? -t : t; c = Math.abs(c); if (c < .9999) { const w = Math.acos(c), s = Math.sin(w); k = Math.sin(k * w) / s; m = Math.sin(m * w) / s; } return even([a[0] * k + b[0] * m, a[1] * k + b[1] * m, a[2] * k + b[2] * m, a[3] * k + b[3] * m]); };
/** The direction whose own axes x, y and z are these three. */
const basis = ([a, b, c], [d, e, f], [g, h, i]) => { const t = a + e + i; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; } if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; return [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; } if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; return [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; } const s = Math.sqrt(1 + i - a - e) * 2; return [(g + c) / s, (h + f) / s, s / 4, (b - d) / s]; };

/** The lengths of a person of 1.72 m. HIP: the hip joint above the floor when the figure stands. PALM: from the wrist to the middle of the hand. SEAT: a chair. */
export const UPPER = .29, FORE = .25, PALM = .075, THIGH = .41, SHIN = .405, ANKLE = .075, HIP = THIGH + SHIN + ANKLE, SEAT = .475, SIT = .55;
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], NONE = [0, 0, 0, 1], SIDES = [['left', 1], ['right', -1]];
/** Each part: the part that it sits on, where its joint is on that one, and its body as rods [from, to, radius, radius]. The rods count for the floor and for parts that would go through each other. */
export const PARTS = {
  hips: { rods: [[[-.055, 0, 0], [.055, 0, 0], .085, .085], [[-.05, .05, 0], [.05, .05, 0], .085, .085]] },
  waist: { on: 'hips', at: [0, .085, 0], rods: [[[-.02, .055, 0], [.02, .055, 0], .075, .075]] },
  chest: { on: 'waist', at: [0, .11, 0], rods: [[[-.02, .05, 0], [-.045, .22, 0], .08, .092], [[.02, .05, 0], [.045, .22, 0], .08, .092]] },
  neck: { on: 'chest', at: [0, .325, 0], rods: [[[0, .02, .003], [0, .1, .015], .042, .04]] },
  head: { on: 'neck', at: [0, .12, .02], rods: [[[0, .045, .035], [0, .105, .022], .058, .078]] },
  ...Object.assign({}, ...SIDES.map(([side, s]) => ({
    [`${side}-arm`]: { on: 'chest', at: [s * .185, .27, 0], rods: [[[0, 0, 0], [0, -UPPER, 0], .046, .034]] },
    [`${side}-forearm`]: { on: `${side}-arm`, at: [0, -UPPER, 0], rods: [[[0, 0, 0], [0, -FORE, 0], .034, .024]] },
    [`${side}-hand`]: { on: `${side}-forearm`, at: [0, -FORE, 0], rods: [[[0, -.03, .018], [0, -.09, .02], .016, .016], [[0, -.03, -.018], [0, -.09, -.02], .016, .016]] },
    [`${side}-fingers`]: { on: `${side}-hand`, at: [0, -.1, 0], rods: [[[0, -.006, .02], [0, -.042, .018], .012, .011], [[0, -.006, -.02], [0, -.042, -.018], .012, .011]] },
    [`${side}-tips`]: { on: `${side}-fingers`, at: [0, -.05, 0], rods: [[[0, -.004, .015], [0, -.034, .012], .011, .009], [[0, -.004, -.015], [0, -.034, -.012], .011, .009]] },
    [`${side}-thumb`]: { on: `${side}-hand`, at: [0, -.028, .03], rods: [[[0, 0, 0], [0, -.056, 0], .013, .01]] },
    [`${side}-thigh`]: { on: 'hips', at: [s * .09, 0, 0], rods: [[[0, 0, 0], [0, -THIGH, 0], .072, .048]] },
    [`${side}-shin`]: { on: `${side}-thigh`, at: [0, -THIGH, 0], rods: [[[0, 0, 0], [0, -SHIN, 0], .048, .032]] },
    [`${side}-foot`]: { on: `${side}-shin`, at: [0, -SHIN, 0], rods: [[[0, -.045, -.03], [0, -.055, .15], .03, .02], [[0, -.04, 0], [0, 0, 0], .034, .03]] },
  }))),
};
const NAMES = Object.keys(PARTS); for (const n of NAMES) { const [side, what] = n.split('-'); Object.assign(PARTS[n], { side: what && side, what: what || n, k: side === 'left' ? 1 : -1, hinge: what && `${side}-${what === 'forearm' ? 'elbow' : 'knee'}` }); }

/** How far a healthy joint goes, in degrees: [least, most]. Books on the movement of joints give about these numbers, and a pose stays inside them. bend: forward. lean: to the left or right side. turn: about the long axis. */
export const LIMITS = {
  waist: { bend: [-25, 50], lean: [-22, 22], turn: [-10, 10] }, chest: { bend: [-22, 35], lean: [-25, 25], turn: [-35, 35] }, neck: { bend: [-35, 40], lean: [-25, 25], turn: [-42, 42] }, head: { bend: [-25, 22], lean: [-15, 15], turn: [-42, 42] },
  arm: { up: [0, 180], twist: [-100, 100] }, elbow: [0, 150], forearm: { turn: [-90, 90] }, wrist: { bend: [-80, 88], side: [-25, 38] }, fingers: { knuckles: [-30, 92], joints: [0, 112], thumb: [-15, 75] }, thigh: { up: [0, 128], twist: [-50, 50] }, knee: [0, 150], foot: { bend: [-55, 38], lean: [-25, 25], turn: [-25, 25] }, blade: { up: [-.03, .055], forward: [-.04, .07] },
};
/** How far an arm and a leg go up depends on the direction: 0 is to the front, 90 to the side, 180 to the back, and below 0 across the body. */
export const most = (limb, out) => { const a = Math.abs(out), way = limb === 'arm' ? [[0, 180], [100, 180], [135, 80], [180, 62]] : [[0, 128], [60, 100], [90, 55], [135, 35], [180, 32]], k = way.findIndex(([d]) => a <= d); return (k < 1 ? way[0][1] : mix(way[k - 1][1], way[k][1], (a - way[k - 1][0]) / (way[k][0] - way[k - 1][0]))) * (out < 0 && a < 100 ? clamp(1.25 - a / 90, .45, 1) : 1); };

// ---- one joint ----
/** bend forward, lean to the left, turn to the left. */
const spine = ([bend = 0, lean = 0, turn = 0] = []) => chain(about(Y, turn), about(X, bend), about(Z, -lean));
const angles = q => { const [x, y, z, w] = q, m12 = 2 * (y * z - w * x); return { bend: Math.asin(clamp(-m12, -1, 1)) / RAD, lean: -Math.atan2(2 * (x * y + w * z), 1 - 2 * (x * x + z * z)) / RAD, turn: Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) / RAD }; };
/** An arm or a leg that hangs down goes up in one direction, and turns about itself. twist: outward. */
const swing = d => { const c = -d[1]; if (c < -.99999) return about(Z, 180); const a = cross([0, -1, 0], d); return even([a[0], a[1], a[2], 1 + c]); };
const limb = (s, { up = 0, out = 90, twist = 0 }) => times(swing([s * Math.sin(out * RAD) * Math.sin(up * RAD), -Math.cos(up * RAD), Math.cos(out * RAD) * Math.sin(up * RAD)]), about(Y, s * twist));
const reads = (s, q) => { const d = turned(q, [0, -1, 0]), rest = times(back(swing(d)), q), up = Math.acos(clamp(-d[1], -1, 1)) / RAD; let twist = 2 * Math.atan2(rest[1], rest[3]) / RAD * s; twist = twist > 180 ? twist - 360 : twist < -180 ? twist + 360 : twist; return { up, out: up < 1 || up > 179 ? 0 : Math.atan2(s * d[0], d[2]) / RAD, twist }; };
/** The forearm turns the palm down (+) or up (-); the wrist bends to the back of the hand (+) or to the palm, and to the little finger (+) or to the thumb. */
const wrist = (s, turn = 0, bend = 0, side = 0) => [about(Y, -s * turn), times(about(Z, s * bend), about(X, side))];
const wristOf = (s, q) => { const [x, y, z, w] = q, m10 = 2 * (x * y + w * z), m11 = 1 - 2 * (x * x + z * z), m12 = 2 * (y * z - w * x), m00 = 1 - 2 * (y * y + z * z), m20 = 2 * (x * z - w * y); const a = -s * Math.atan2(-m20, m00) / RAD, b = Math.asin(clamp(m10, -1, 1)) / RAD, c = Math.atan2(-m12, m11) / RAD, far = v => (v > 0 ? v - 180 : v + 180); return Math.abs(a) + Math.abs(c) > 180 ? [far(a), s * (Math.sign(b) * 180 - b), far(c)] : [a, s * b, c]; }; // the same turn has two names: the wrist that bends a little more than 90 degrees, or the one that is upside down
/** Two bones a and b from a joint to a point: the direction of the first one, how far the middle joint bends, and the direction of its front. pole: where the elbow or the knee points. bends: -1 for an elbow, 1 for a knee. */
function reach(from, to, a, b, pole, bends) {
  const d = sub(to, from), l = clamp(long(d), Math.abs(a - b) + .02, (a + b) * .9995), n = unit(d), c = (a * a + l * l - b * b) / (2 * a * l), o = unit(sub(pole, scale(n, dot(pole, n)))), y = scale(add(scale(n, c), scale(o, Math.sqrt(Math.max(0, 1 - c * c)))), -1); // y: up along the first bone
  const x = unit(scale(cross(o, n), bends)), z = cross(x, y); return { q: basis(x, y, z), bend: 180 - Math.acos(clamp((a * a + b * b - l * l) / (2 * a * b), -1, 1)) / RAD, off: long(d) - l };
}

// ---- a pose ----
const GRIP = { flat: [0, 4, 8], relaxed: [22, 28, 18], hold: [48, 58, 42], fist: [88, 105, 60], hook: [4, 105, 20], table: [88, 6, 10] }; // the knuckles, the joints of the fingers and the thumb
/** The shape of a hand by its name, or as [knuckles, joints, thumb]. */
export const grip = g => (Array.isArray(g) ? g : GRIP[g] || GRIP.relaxed);
/** Where the hand must be: a point for the middle of the palm, the direction of the fingers and the one in which the palm looks. */
const handAt = (s, { dir, palm }) => { const y = scale(unit(dir), -1), x0 = scale(palm, -s), x = unit(sub(x0, scale(y, dot(x0, y)))); return basis(x, y, cross(x, y)); };
const soleAt = ({ toe = 0, heel = 0, lean = 0 }, s) => chain(about(Y, s * toe), about(X, heel), about(Z, -s * lean));
/** The ankle over a sole at a point: on the whole sole, or on the ball of the foot with the heel up. */
const ankleOf = (at, q, { toe = 0, heel = 0 }, s) => { if (!heel) return add(at, turned(q, [0, ANKLE, 0])); const ball = add(at, turned(about(Y, s * toe), [0, 0, .13])); return add(ball, turned(q, [0, ANKLE, -.13])); };

/**
 * A pose becomes a state: the turn of each joint, and the place of the hips. pose: {
 *   on: 'floor' | 'seat', at: [x, y, z] of the hips, without y the lowest point touches the floor; body: [bend, lean, turn] of the hips,
 *   waist, chest, neck, head: [bend, lean, turn], left, right, both: an arm, and legLeft, legRight, legs: a leg. both and legs are for the two sides }
 * An arm: { up, out, twist, elbow, turn, bend, side, grip, blade: [up, forward] }, or { to: [x, y, z], elbow: [x, y, z], dir, palm } for a hand that must be at a place. With on: 'chest' or another part, these are places and directions on that part. For `both` x is the way to its own side; left or right then changes a part of it, or with to or up all of it.
 * A leg: { up, out, twist, knee, ankle }, or { to: [x, y, z] of the sole below the ankle, toe, heel, knee: [x, y, z] }, or { kneel: [x, z] of a knee on the floor }; then back is how many degrees the thigh leans back from upright, and it puts the hips in their place.
 * breath: [belly, ribs], from 0 to 1.
 */
export function state(pose) {
  const j = { hips: spine(pose.body), waist: spine(pose.waist), chest: spine(pose.chest), neck: spine(pose.neck), head: spine(pose.head) }, s = { on: pose.on || 'floor', j, blade: {}, grip: {}, hold: {}, at: [pose.at?.[0] ?? 0, pose.at?.[1] ?? (pose.on === 'seat' ? SIT : HIP), pose.at?.[2] ?? 0], free: pose.at?.[1] == null && pose.on !== 'seat' && pose.back == null, lean: pose.back, breath: pose.breath || [0, 0] };
  for (const [side, k] of SIDES) {
    const own = (v = {}, w) => { if (w?.to || w?.kneel || w?.up != null) return w; const a = { ...v, ...w }; if (v.to) for (const n of ['to', 'dir', 'palm', 'elbow', 'knee']) if (Array.isArray(a[n]) && !w?.[n]) a[n] = [a[n][0] * k, a[n][1], a[n][2]]; if (v.kneel) a.kneel = [v.kneel[0] * k, v.kneel[1]]; return a; }, Side = side[0].toUpperCase() + side.slice(1), arm = own(pose.both, pose[side]), leg = own(pose.legs, pose[`leg${Side}`]);
    const [lift = 0, forward = 0] = arm.blade || []; s.blade[side] = [lift, forward]; s.grip[side] = grip(arm.grip); const [t, w] = wrist(k, arm.turn, arm.bend, arm.side); j[`${side}-forearm-turn`] = t; j[`${side}-hand`] = w; j[`${side}-arm`] = limb(k, { up: 7, ...arm }); j[`${side}-elbow`] = Array.isArray(arm.elbow) ? 0 : arm.elbow ?? 8;
    if (arm.to) s.hold[`${side}-arm`] = { on: arm.on, to: arm.to, pole: Array.isArray(arm.elbow) ? arm.elbow : [k * .5, -1, -.3], q: arm.dir && handAt(k, { dir: arm.dir, palm: arm.palm || [0, -1, 0] }) };
    j[`${side}-thigh`] = limb(k, leg); j[`${side}-knee`] = Array.isArray(leg.knee) ? 0 : leg.knee ?? 0; j[`${side}-foot`] = spine([-(leg.ankle || 0), 0, 0]);
    if (leg.kneel) { s.hold[`${side}-leg`] = { knee: [leg.kneel[0], KNEE, leg.kneel[1]] }; s.j[`${side}-foot`] = spine([55, 0, 0]); }
    if (leg.to) { const q = soleAt(leg, k); s.hold[`${side}-leg`] = { to: ankleOf(leg.to, q, leg, k), q, pole: Array.isArray(leg.knee) ? leg.knee : turned(about(Y, k * (leg.toe || 0)), Z) }; }
  }
  return stand(s);
}
/** Puts the hands and feet that have a place there, and the figure on the floor. */
function stand(s) {
  if (s.lean != null) { const k = Object.values(s.hold).find(h => h.knee).knee; s.at = [s.at[0], KNEE + THIGH * Math.cos(s.lean * RAD), k[2] - THIGH * Math.sin(s.lean * RAD)]; }
  for (let i = 0; i < 4; i++) { hold(s); if (s.on === 'seat' || s.lean != null) break; const y = low(s, s.free && !i ? n => s.hold[`${n.split('-')[0]}-${/thigh|shin|foot/.test(n) ? 'leg' : 'arm'}`] : null); if (s.free && !Object.keys(s.hold).some(n => /leg/.test(n)) ? Math.abs(y) < 1e-4 : y > -1e-4) break; s.at = [s.at[0], s.at[1] - y, s.at[2]]; }
  hold(s); return s;
}
const KNEE = .05, ROOTS = ['hips', 'waist', 'chest', 'left-arm', 'right-arm', 'left-thigh', 'right-thigh']; // where the arms and the legs begin
function hold(s) {
  const now = places(s, ROOTS); s.off = 0;
  for (const name of Object.keys(s.hold).sort((a, b) => !!s.hold[a].on - !!s.hold[b].on)) { // a hand that lies on the other arm comes last
    const f = s.hold[name], b = f.on && places(s)[f.on], h = b ? { to: add(b.p, turned(b.q, f.to)), pole: turned(b.q, f.pole), q: f.q && times(b.q, f.q) } : f, [side, what] = name.split('-'), k = side === 'left' ? 1 : -1, base = now[what === 'arm' ? 'chest' : 'hips'].q;
    if (h.knee) { // a shin on the floor, with the foot stretched behind it
      const p = now[`${side}-thigh`].p, y = unit(sub(p, h.knee)), x = unit(cross(y, [0, -y[2], y[1]])), q = basis(x, y, cross(x, y)), d = turned(back(q), sub([h.knee[0], .112, h.knee[2] - .4], h.knee)); s.j[`${side}-thigh`] = times(back(base), q); s.j[`${side}-knee`] = Math.atan2(-d[2], -d[1]) / RAD; s.off = Math.max(s.off, Math.abs(long(sub(p, h.knee)) - THIGH)); continue;
    }
    if (what === 'leg') { const p = now[`${side}-thigh`].p, r = reach(p, h.to, THIGH, SHIN, h.pole, 1); s.j[`${side}-thigh`] = times(back(base), r.q); s.j[`${side}-knee`] = r.bend; s.j[`${side}-foot`] = chain(back(times(r.q, about(X, r.bend))), h.q); s.off = Math.max(s.off, r.off); continue; }
    const p = now[`${side}-arm`].p, wristed = h.q ? add(h.to, turned(h.q, [0, PALM, 0])) : h.to, r = reach(p, wristed, UPPER, h.q ? FORE : FORE + PALM, h.pole, -1); s.j[`${side}-arm`] = times(back(base), r.q); s.j[`${side}-elbow`] = r.bend; s.off = Math.max(s.off, r.off);
    if (h.q) { const [t, w] = wrist(k, ...wristOf(k, chain(back(times(r.q, about(X, -r.bend))), h.q))); s.j[`${side}-forearm-turn`] = t; s.j[`${side}-hand`] = w; }
  }
}
/** The turn of one part against the part that it sits on. */
function own({ j, grip: g }, name) {
  const { side, what, k, hinge } = PARTS[name];
  switch (what) { case 'forearm': return times(about(X, -j[hinge]), j[`${name}-turn`]); case 'shin': return about(X, j[hinge]); case 'fingers': return about(Z, -k * g[side][0]); case 'tips': return about(Z, -k * g[side][1]); case 'thumb': return times(about(Z, -k * g[side][2]), about(X, -32)); default: return j[name] || NONE; }
}
/** Where each part is: { name: { p: [x, y, z] of its joint, q: its direction } }. some: only these parts, in the order of PARTS. */
export function places(s, some = NAMES) {
  const out = {}; for (const n of some) { const { on, at, side, what, k } = PARTS[n], b = out[on]; let a = at; if (what === 'arm') { const [u, f] = s.blade[side]; a = [at[0] - k * Math.abs(f) * .3, at[1] + u, at[2] + f]; } out[n] = b ? { p: add(b.p, turned(b.q, a)), q: times(b.q, own(s, n)) } : { p: s.at, q: s.j.hips }; } return out;
}
const rodsOf = (now, n) => PARTS[n].rods.map(([a, b, r, q]) => [add(now[n].p, turned(now[n].q, a)), add(now[n].p, turned(now[n].q, b)), r, q]);
/** The lowest point of the figure. without: parts that do not count. */
export function low(s, without) { const now = places(s); let y = 9; for (const n of NAMES) if (!without?.(n)) for (const [a, b, r, q] of rodsOf(now, n)) y = Math.min(y, a[1] - r, b[1] - q); return y; }

/** The state on the way from one pose to the next, t from 0 to 1. The joints turn; a hand or a foot that has a place in both poses keeps to it. */
export function between(a, b, t) {
  if (t <= 0) return a; if (t >= 1) return b; const s = { on: a.on === b.on ? a.on : t < .5 ? a.on : b.on, free: a.free && b.free, at: lerp(a.at, b.at, t), lean: a.lean != null && b.lean != null ? mix(a.lean, b.lean, t) : undefined, breath: lerp(a.breath, b.breath, t), j: {}, blade: {}, grip: {}, hold: {} }; for (const n in a.j) s.j[n] = Array.isArray(a.j[n]) ? slerp(a.j[n], b.j[n], t) : mix(a.j[n], b.j[n], t);
  for (const [n] of SIDES) { s.blade[n] = lerp(a.blade[n], b.blade[n], t); s.grip[n] = lerp(a.grip[n], b.grip[n], t); }
  for (const n in a.hold) { const p = a.hold[n], r = b.hold[n]; if (!r || p.on !== r.on || !p.knee !== !r.knee) continue; if (p.knee) { s.hold[n] = { knee: lerp(p.knee, r.knee, t) }; continue; } const far = long(sub(p.to, r.to)); s.hold[n] = { on: p.on, to: add(lerp(p.to, r.to, t), [0, /leg/.test(n) && far > .02 ? .18 * far * Math.sin(Math.PI * t) : 0, 0]) /* a foot is lifted for a step */, pole: lerp(p.pole, r.pole, t), q: p.q && r.q && slerp(p.q, r.q, t) }; }
  if (s.on === 'seat' || a.on !== b.on) { hold(s); return s; } return stand(s);
}

// ---- is it possible? ----
const BENT = [-50, 78]; // a bent knee lets the lower leg turn too, so that one can sit with crossed legs
/** The angles of all joints in words, for the limits. */
export function joints(s) {
  const out = []; for (const n of ['waist', 'chest', 'neck', 'head']) for (const [k, v] of Object.entries(angles(s.j[n]))) out.push([`${n} ${k}`, v, LIMITS[n][k]]);
  for (const [side, k] of SIDES) {
    for (const l of ['arm', 'thigh']) { const { up, out: o, twist } = reads(k, s.j[`${side}-${l}`]); out.push([`${side}-${l} up`, up, [0, most(l, o)]], [`${side}-${l} twist`, twist, l === 'thigh' && s.j[`${side}-knee`] > 80 ? BENT : LIMITS[l].twist]); }
    out.push([`${side}-elbow`, s.j[`${side}-elbow`], LIMITS.elbow], [`${side}-knee`, s.j[`${side}-knee`], LIMITS.knee]); const t = 2 * Math.atan2(s.j[`${side}-forearm-turn`][1], s.j[`${side}-forearm-turn`][3]) / RAD * -k, [, bend, along] = wristOf(k, s.j[`${side}-hand`]); out.push([`${side}-forearm turn`, t > 180 ? t - 360 : t < -180 ? t + 360 : t, LIMITS.forearm.turn], [`${side}-wrist bend`, bend, LIMITS.wrist.bend], [`${side}-wrist side`, along, LIMITS.wrist.side]);
    const f = angles(s.j[`${side}-foot`]); out.push([`${side}-foot bend`, -f.bend, LIMITS.foot.bend], [`${side}-foot lean`, f.lean, LIMITS.foot.lean], [`${side}-foot turn`, f.turn, LIMITS.foot.turn]); s.blade[side].forEach((v, i) => out.push([`${side}-blade ${['up', 'forward'][i]}`, v, Object.values(LIMITS.blade)[i]])); s.grip[side].forEach((v, i) => out.push([`${side}-${['knuckles', 'joints', 'thumb'][i]}`, v, Object.values(LIMITS.fingers)[i]]));
  } return out;
}
/** The gap between two rods, below zero when one is inside the other. */
export function gap([a, b, r, q], [c, d, u, w]) {
  const x = sub(b, a), y = sub(d, c), z = sub(a, c), A = dot(x, x), E = dot(y, y), f = dot(y, z), e = dot(x, z), g = dot(x, y), den = A * E - g * g; let s = den > 1e-9 ? clamp((g * f - e * E) / den, 0, 1) : 0, t = E ? (g * s + f) / E : 0; if (t < 0) { t = 0; s = A ? clamp(-e / A, 0, 1) : 0; } else if (t > 1) { t = 1; s = A ? clamp((g - e) / A, 0, 1) : 0; }
  return long(sub(add(a, scale(x, s)), add(c, scale(y, t)))) - mix(r, q, s) - mix(u, w, t);
}
const near = (() => { const up = n => (n ? [n, ...up(PARTS[n].on)] : []), out = new Set(), key = (a, b) => [a, b].sort().join('|'); for (const n of NAMES) for (const m of NAMES) { const a = up(n), b = up(m); if (a.indexOf(m) > -1 && a.indexOf(m) < 3) out.add(key(n, m)); if (n < m && a[1] && a[1] === b[1]) out.add(key(n, m)); } return { has: (a, b) => out.has(key(a, b)) }; })(); // parts that meet in a joint, or have only one short part between them
/** Places on the body that a text can name: the part, and the point on it. */
export const SPOTS = { head: ['head', [0, .17, .03]], neck: ['neck', [0, .06, -.035]], shoulders: ['left-arm', [.02, .045, 0]], back: ['chest', [0, .13, -.11]], 'left-elbow': ['left-forearm', [0, 0, 0]], 'right-elbow': ['right-forearm', [0, 0, 0]], 'left-wrist': ['left-hand', [0, 0, 0]], 'right-wrist': ['right-hand', [0, 0, 0]], 'left-hand': ['left-hand', [0, -.07, 0]], 'right-hand': ['right-hand', [0, -.07, 0]], hips: ['hips', [.13, 0, 0]], knees: ['left-shin', [0, 0, .045]], feet: ['left-foot', [0, -.03, .1]], mouth: ['head', [0, .025, .105]], breath: ['chest', [0, .03, .09]], eyes: ['head', [.02, .1, .1]], ear: ['head', [.076, .07, 0]], core: ['waist', [0, .06, .085]], forearm: ['left-forearm', [.02, -.12, .02]] };
/** Where such a place is in a state. */
export const spot = (s, name) => { const [part, at] = SPOTS[name], { p, q } = places(s)[part]; return add(p, turned(q, at)); };
const handy = /hand|fingers|tips|thumb/;
/** What is wrong with a state, as sentences. seat: a chair without a back is a box below the hips. touch: how deep a hand may lie on something, because a wooden hand does not give way. */
export function faults(s, { touch = .012, deep = .006 } = {}) {
  const out = joints(s).filter(([, v, [a, b]]) => v < a - .5 || v > b + .5).map(([n, v, [a, b]]) => `${n}: ${Math.round(v)} is not between ${Math.round(a)} and ${Math.round(b)}`), now = places(s), rods = new Map(NAMES.map(n => [n, rodsOf(now, n)])), y = low(s), holds = (a, b) => handy.test(a) && s.hold[`${PARTS[a].side}-arm`]?.on?.split('-')[0] === PARTS[b].side; // a hand that holds the other arm goes around it
  if (y < -.006) out.push(`${Math.round(-y * 1000)} mm below the floor`); if (s.on === 'floor' && y > .006) out.push(`${Math.round(y * 1000)} mm above the floor`); if (s.off > .004) out.push(`a hand or a foot is ${Math.round(s.off * 1000)} mm short of its place`);
  for (let i = 0; i < NAMES.length; i++) for (let k = i + 1; k < NAMES.length; k++) { const [a, b] = [NAMES[i], NAMES[k]]; if (near.has(a, b)) continue; const g = Math.min(...rods.get(a).flatMap(p => rods.get(b).map(q => gap(p, q)))); if (g < -(holds(a, b) || holds(b, a) ? 2 * touch : handy.test(a) || handy.test(b) ? touch : deep)) out.push(`${a} is ${Math.round(-g * 1000)} mm inside ${b}`); }
  return out;
}
