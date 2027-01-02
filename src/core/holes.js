// The ten holes of a small harmonica: which one has a note, whether one breathes out or in, and how far the note is bent down to it. No imports, so that node can test it.
// The tuning is that of Richter: https://en.wikipedia.org/wiki/Richter-tuned_harmonica

/** The half steps above the lowest note, for each hole from the left: when one breathes out, and when one breathes in. */
export const BLOW = [0, 4, 7, 12, 16, 19, 24, 28, 31, 36], DRAW = [2, 7, 11, 14, 17, 21, 23, 26, 29, 33];
/** A bend pulls the higher note of a hole down, to a little above the lower one: no further. */
const ALL = BLOW.flatMap((out, i) => { const into = DRAW[i], blow = out > into, top = Math.max(out, into); return [{ step: into, hole: i + 1, blow: false, bend: 0 }, { step: out, hole: i + 1, blow: true, bend: 0 }, ...Array.from({ length: Math.max(0, top - Math.min(out, into) - 1) }, (_, k) => ({ step: top - k - 1, hole: i + 1, blow, bend: k + 1 }))]; });
/** How a harmonica plays a note: { hole, blow, bend }, bend in half steps, or null. low: its lowest note, 60 for one in C. A note that two holes have comes from the one that breathes in, as in the blues, and a note without a bend comes first. */
export const holeOf = (note, low) => { const all = ALL.filter(h => h.step === Math.round(note) - low).sort((a, b) => a.bend - b.bend || a.blow - b.blow); if (!all.length) return null; const { hole, blow, bend } = all[0]; return { hole, blow, bend }; };
/** What a player does for it, in words. */
export const breathe = ({ hole, blow, bend = 0 }) => `hole ${hole}, breathe ${blow ? 'out' : 'in'}${bend ? ` and bend the note ${['a', 'two', 'three'][bend - 1]} half step${bend > 1 ? 's' : ''} down` : ''}`;
/** How far a hole lets a player bend its note for breathing in, in half steps. */
export const deep = hole => Math.max(0, DRAW[hole - 1] - BLOW[hole - 1] - 1);
/** The notes of the holes below this one, for breathing in, the nearest first. */
export const under = (hole, low) => DRAW.slice(0, hole - 1).reverse().map(s => low + s);
/** The lowest note of the harmonica that blues players take for this key: a fourth above it, so that most notes come from breathing in. tonic: 0 is C. The harmonicas go from G3 to F#4. */
export const harpFor = tonic => 55 + (((tonic + 5 - 55) % 12) + 12) % 12;
