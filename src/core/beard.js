// The beard of the MetroGnome: how far it has swung, and the lines of its locks. No imports, so that node can test it. build/gnome.js draws it, and pose() of beat.js gives the swing with the place of the baton.
// It goes to one side for each beat and back with the next, like a metronome upside down, but as hair does it: the chin leads, the middle follows and passes the center on the beat, and the tip comes last. So it is a C at each side and an S on the way.
// A swing is [now, next, late]: how far the middle is to his left, from -1 to 1, the same a quarter of the whole way later, and how much the tip comes after the chin. Two swings can be added, and none of the numbers jumps when the tempo changes.
const mix = (a, b, f) => a + (b - a) * f, smooth = f => f * f * (3 - 2 * f), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Soft and fast beats swing less. Only the size of a beat counts: it stays the same when the visitor changes the tempo in the middle of it. hair: another size for the beard alone, as in the tale, where it hangs still at first. */
const wide = b => (b ? Math.min(1.15, (b.hair ?? b.size) ** 2) : 0), late = b => clamp(2 - 1.4 * b.size, .45, 1.25);
/** The swing in a beat. was: the beat before it, or null at the start, where the swing grows. f: how far the beat has gone, 0 to 1. held: it waits, and the beard hangs still in the middle of it. n: the number of the beat, one side for the even ones and the other for the odd ones. */
export function swing(was, beat, f, held = false, n = 0) { const k = smooth(f), a = Math.PI * (n + f), w = mix(wide(was), wide(beat), k) * (held ? Math.cos(Math.PI * f) ** 2 : 1); return [w * Math.sin(a), w * Math.cos(a), mix(late(was || beat), late(beat), k)]; }
/** Seconds until it hangs still after the last beat, and what is left of a swing `sec` seconds after it: it goes on by itself, each time less far. */
export const CALM = 1.8, OWN = .62 /* its own time for one way */, fade = ([now = 0, next = 0, tip = 1] = [], sec) => { const a = Math.PI * sec / OWN, k = Math.exp(-sec / .6) * (1 - smooth(clamp(sec / CALM, 0, 1))); return [k * (now * Math.cos(a) + next * Math.sin(a)), k * (next * Math.cos(a) - now * Math.sin(a)), tip]; };

/** A soft line through numbers at equal steps, u from 0 to 1. */
const through = (l, u) => { const x = u * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)), f = x - i, b = l[i], c = l[i + 1], a = l[i - 1] ?? 2 * b - c, d = l[i + 2] ?? 2 * c - b; return b + f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * b - a - 3 * c + d))) / 2; };
/** Its three locks, from the front to the back. at: where a lock begins under the mustache, [x, y, z]. long: its length. half: half of its width at equal steps. swings, lags: next to the middle lock, so that they part and come together. rest: its angles when nothing moves, waves with a curl at the end. */
export const LOCKS = [
  { at: [.006, .478, .11], long: .385, half: [.056, .07, .072, .064, .054, .043, .031, .018, .002], swings: 1, lags: 0, rest: [-.42, -.2, .3, .46, -.04, -.56, -.36, .4, 1.3] },
  { at: [.054, .484, .095], long: .27, half: [.034, .05, .052, .044, .034, .02, .003], swings: .66, lags: .3, rest: [.3, .24, -.2, -.24, .26, 1, 1.8] },
  { at: [-.05, .484, .095], long: .29, half: [.034, .05, .054, .047, .036, .021, .003], swings: .62, lags: .16, rest: [-.28, -.14, .24, .24, -.26, -1, -1.8] },
];
/** So many rings has a lock. */
export const RINGS = 18;
/** How far in front of him the beard is at a height: over the chin, the chest and the belly, around which it lies. */
const FRONT = [[.17, .212], [.24, .215], [.32, .202], [.39, .182], [.44, .158], [.47, .13], [.51, .112]], LAP = [[.17, .262], [.27, .262], [.35, .216], ...FRONT.slice(3)] /* over the knees */, frontAt = (y, list) => { const i = Math.max(1, list.findIndex(q => q[0] >= y)), [[a, p], [b, q]] = [list[i - 1], list[i]]; return mix(p, q, clamp((y - a) / (b - a), 0, 1)); };
/** What each ring of a lock keeps, whatever the swing is: u, how far down the lock it is, 0 to 1, and there its half width, its angle at rest, how far it swings, and how late. */
const KEPT = LOCKS.map(({ half, swings, lags, rest }) => Array.from({ length: RINGS }, (_, i) => { const u = i / (RINGS - 1); return { u, half: through(half, u), rest: through(rest, u), far: swings * (.16 + .8 * u ** 1.3), after: 2 * u - .5 + lags }; }));
/**
 * The locks at a swing: for each one a list of [x, y, z, half, angle], close enough for a smooth line. angle: which way the line goes there, 0 is down and more is to his left.
 * by: how far the chin has moved from its place, [x, y, z], when he turns or lifts his head. A beard hangs, so its end goes back to the middle. sits: it lies over his knees.
 */
export function hang([now, next, tip] = [0, 0, 1], by = [0, 0, 0], sits = false) {
  return LOCKS.map(({ at, long }, n) => {
    const step = long / (RINGS - 1), back = -by[0] / long * 1.4, list = sits ? LAP : FRONT, deep = at[2] < .1 ? .018 : 0 /* the side locks lie behind the middle one */; let x = at[0] + by[0], y = at[1] + by[1];
    return KEPT[n].map(({ u, half, rest, far, after }) => {
      const angle = rest + back * u + far * (now * Math.cos(tip * after) - next * Math.sin(tip * after)), front = frontAt(y, list) + by[2] * (1 - u) ** (by[2] < 0 ? 6 : 1) /* the chin can go back, and the coat behind the beard cannot */, p = [x, y, Math.sqrt(Math.max(1e-4, front ** 2 - x * x * .6)) - deep, half, angle];
      x += step * Math.sin(angle); y -= step * Math.cos(angle); return p;
    });
  });
}
