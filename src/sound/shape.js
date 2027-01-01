// How a note begins, grows and ends, and which notes bind. A bow, a breath or a voice needs time to start and to stop; a hammer and a finger do not. No browser code, so that node can test it.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;

/** The families: seconds from silence to full for a loud short note and for a soft long one, seconds until a long note is quiet, whether notes can bind, and whether the pitch can slide from note to note. */
const FAMILIES = {
  voice: { rise: [.02, .06], fall: .3, binds: true, slides: true, sings: true }, bowed: { rise: [.018, .05], fall: .26, binds: true, slides: true }, slide: { rise: [.014, .035], fall: .2, binds: true, slides: true },
  brass: { rise: [.012, .032], fall: .2, binds: true }, reed: { rise: [.012, .028], fall: .17, binds: true }, flute: { rise: [.018, .04], fall: .18, binds: true }, organ: { rise: [.01, .02], fall: .3 }, other: { rise: [.01, .03], fall: .2 },
};
const WHO = [
  [/^(soprano|mezzo-soprano|alto|countertenor|castrato|tenor|baritone|bass-baritone|bass|choir|boy-soprano|overtone-singing)$/, 'voice'], [/violin|viola|cello|viol|double-bass|octobass|rebec|vielle|lira|arpeggione|baryton|nyckel|hardanger|erhu|kemenche|sarangi/, 'bowed'], [/trombone|sackbut/, 'slide'],
  [/organ|harmonium|accordion|bandoneon|concertina|melodica|sheng/, 'organ'], [/flute|recorder|piccolo$|whistle|ocarina|panpipes|shakuhachi/, 'flute'], [/horn|mellophone|trumpet|cornet|tuba|ophicleide|serpent|euphonium|bugle|cimbasso|lur|shofar|sousaphone/, 'brass'], [/oboe|clarinet|bassoon|saxophone|cor-anglais|shawm|dulcian|crumhorn|rackett|chalumeau|basset|heckelphone|sarrusophone|aulos|bagpipe|harmonica|regal/, 'reed'],
];
export const familyOf = id => FAMILIES[WHO.find(([re]) => (re.test(id)))?.[1] ?? 'other'];

/** Seconds for the start and the end of a note that is held. force: 0 to 1, dur: seconds, fall: what data/sounds.json says about its end. A loud note starts faster, and a short one must still speak. */
export function shape(id, force, dur, fall) {
  const f = familyOf(id), long = clamp(dur / .5); return { rise: Math.min(mix(f.rise[0], f.rise[1], clamp(1.25 - force) * long), Math.max(.01, dur * .25)), fall: clamp((fall && fall > f.fall ? fall : f.fall) * mix(.55, 1.15, long) * mix(1.1, .95, force), .12, .4) };
}
/** Seconds of the cross-fade between two notes that bind. slur: the score asks for it; else the player only does not stop between them. */
export const joint = (slur, dur) => clamp((slur ? .07 : .04) * mix(.6, 1, clamp(dur / .4)), .03, .07);
/** The height at x of a line through these points: [[x, height], ...]. */
export function along(points, x) { const k = points.findIndex(p => p[0] > x); if (k < 1) return points.at(k)[1]; const [a, g] = points[k - 1], [b, h] = points[k]; return g + (h - g) * (x - a) / (b - a); }
/** A smooth line through these points, as a function of x. Before the first point and after the last one it stays where it is, and it turns only at a point. */
export function curved(points) {
  const n = points.length, way = points.map(([x, y], i) => { const q = points[i + 1]; return q && q[0] > x ? (q[1] - y) / (q[0] - x) : 0; }), lean = points.map((_, i) => { const a = way[i - 1], b = way[i]; return i && i < n - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0; });
  return x => { const k = points.findIndex(p => p[0] > x); if (k < 1) return points.at(k)[1]; const [a, y] = points[k - 1], [b, z] = points[k], h = b - a, u = (x - a) / h, v = 1 - u; return v * v * ((1 + 2 * u) * y + u * h * lean[k - 1]) + u * u * ((1 + 2 * v) * z - v * h * lean[k]); };
}
/** How strong a held note is at x, beside its own force: `swell` makes its middle louder than its ends (.1 is 10 %), and `grow` leads it from point to point, as the score says. long: its length, counted as x. The tape makes a note so loud, and alive.js so bright. */
export function strength(x, long, swell, grow) { const u = Math.min(1, x / long); return (1 + swell * 4 * u * (1 - u)) * (grow ? along(grow, x) : 1); }
