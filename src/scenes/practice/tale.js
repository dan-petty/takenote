// The tale of the MetroGnome, "And the Hill Knocked Back": who sounds in which bar, what he says, and how large he beats. It is his own metronome with other sounds, so the staff and the sounds have one clock and cannot drift apart. No page in here, so that node can test it. acts.js has his poses.
import { attack } from '../../sound/click.js';
export const BPM = 96;
/** Who sounds: the place in the bar, in beats, then the sound of the page and its recordings, which take turns. All of them begin at the same time before their place. The last two are the first and the second line of the tune, with all the others in them. */
const CREW = { K: [0, 'hammer-in-the-tale', 1], h: [2, 'hammer-in-the-tale', 2], s: [0, 'saw-in-the-tale', 1, 2], r: [1, 'saw-in-the-tale', 3, 4], B: [2.5, 'saw-in-the-tale', 5], T: [1, 'anvil-in-the-tale', 1], t: [3, 'anvil-in-the-tale', 2], i: [3.5, 'anvil-in-the-tale', 3], 1: [0, 'old-saw-in-the-tale', 1], 2: [0, 'old-saw-in-the-tale', 2] };
/** The eight planks of the floor are the eight halves of the bar. A saw is strongest on the way, so its plank lies between two beats. */
const PLANKS = 'KsTrhBti', NAMES = { K: 'KNOCK', s: 'hish', T: 'TING', r: 'hush', h: 'knock', B: 'BOOM', t: 'ting', i: 'ting' };
/** The same loudness for some of them. */
const all = (db, who) => [...who].map(w => w + db).join(' '), still = [0, 0, 0, 0];
/**
 * says: his words. Some of them come with their sound: then the beat of the scene stands beside them. tune: its bars belong together.
 * bars: who sounds there and how many dB louder (~: the tune goes on), and how large he beats: one number, or one for each of the four. What he has not told yet is small. The last bar comes again until the visitor goes on, or the last `tune` bars.
 * hair: how far the beard swings. short: how sharp the turn at a beat is, from 0 for a long note to 1 for a hammer.
 */
export const SCENES = [
  { says: [['Deep in the hill we gnomes built a floor. Down came my hammer, old juniper and iron, and the hill knocked back.']], hair: 0, short: 1, bars: [['', [.15, .15, .15, .15]], ['K1', [1.1, .25, .25, .25]], ['K0 h3', [1.1, .25, .25, .25]], ['K0 h2', [1.1, .25, .25, .25]]] },
  { says: [['Odd and Even pulled the saw, across and back. My beard has done it ever since.']], hair: 1, bars: [[all(-6, 'Kh'), [1, 1, 1, .3]], ['K-6 h-6 s3 r3', [1, 1, 1, .3]], ['K-6 h-6 s3 r3', [1, 1, 1, .3]], [all(0, 'Ksrh'), [1, 1, 1, .3]]] },
  { says: [['Old Edda struck the iron once. Up hopped her hammer, twice, just to hear the anvil ring.']], bars: [[all(-6, 'Ksrh'), 1], [all(-6, 'Ksrh') + ' T2 t3 i3', 1], [all(-6, 'Ksrh') + ' T2 t3 i3', 1], [all(0, 'KsTrhti'), 1]] },
  { says: [['One gap was left, in the floor and in the beat. Little Tor dropped a plank in it.']], bars: [[all(-6, 'KsTrhti'), .9], [all(-6, 'KsTrhti'), .9], [all(-3, 'KsTrhti') + ' B1', 1], [all(0, PLANKS), 1]] },
  { says: [['Then the head flew off my hammer. I swung without a sound,'], ['and the hill knocked back.', 10]], bars: [[all(-3, 'sTrBti'), 1], [all(-3, 'sTrBti'), 1], [all(-5, 'sTrBti') + ' h7', 1], [all(-5, 'sTrBti') + ' h7', 1]] },
  { says: [['I lifted the stick, and everybody grew loud. I lowered it, and everybody grew still.']], bars: [[all(1, 'hsTrBti'), 1.08], [all(4, 'hsTrBti'), 1.15], ['s-5 T-5 r-8 h-6', [.8, .6, .45, .3]], ['', still]] },
  { says: [['Down,', 0], ['across,', 1], ['back', 2], ['and up,', 3], ['and the old saw began to sing.', 4]], tune: 4, short: 0, bars: [['', 1.15], ['10', 1], ['~', 1], ['~', 1], ['~', 1]] },
  { says: [['This is the stick that was the hammer that built our floor in the hill that knocked back. We have both turned a little gray.'], ['Now you.', 20]], short: 0, bars: [['20', .9], ['~', .9], ['~', .9], ['~', .9], ['h3', still], ['', still]] },
];
/** So many times the last bar comes again before the sound goes away, and so many bars that takes. */
const AGAIN = 16, AWAY = 4, SOFTER = 6;
/** Bar n of a scene in its list, when the last ones come again. */
const barOf = ({ bars, tune = 1 }, n) => bars[n < bars.length ? n : bars.length - tune + (n - bars.length) % tune];
/** Who sounds in bar n of a scene: [letter, dB]. What comes again is softer, but not the tune. */
const crew = (s, n) => { const over = n - s.bars.length + 1; return over > AGAIN + AWAY ? [] : barOf(s, n)[0].split(' ').filter(Boolean).map(w => [w[0], +w.slice(1) - (over > 0 && !s.tune ? SOFTER : 0) - 5 * Math.max(0, over - AGAIN)]); };

/** What beatAt() of core/beat.js needs to know of beat k in bar n of a scene. LOUD: with all of them at once there is still room below full scale. */
const LOUD = .75;
export function score(scene, n, k) {
  const s = SCENES[scene], size = [barOf(s, n)[1]].flat(), { hair } = s, mine = size[k] ?? size[0];
  return { size: mine, hair: hair ?? mine, ...(s.short !== undefined && { short: s.short }), clicks: crew(s, n).flatMap(([w, db]) => { if (!CREW[w]) return []; const [at, id, ...notes] = CREW[w]; return Math.floor(at) === k ? [{ at: at % 1, role: `${id} ${notes[n % notes.length]}`, gain: LOUD * 10 ** (db / 20) }] : []; }) };
}
/** Which planks lie in the floor, `at` beats after the start of bar n: their sounds, or '' for a gap. A plank comes with its sound and lies there as long as the sound comes back in each bar. So the first one is gone when he swings without a sound, and in the silence they go one after the other. In the tune Little Tor has its place. */
export function floor(scene, n, at) {
  const still = SCENES[scene].bars.length - 2; if (scene === SCENES.length - 1 && n > still) { n = still; at = 4; } // the last knock stays
  const lies = (i, m) => { if (m < 0) m = SCENES[--i]?.bars.length - 1; const who = i < 0 ? '' : crew(SCENES[i], m).map(([w]) => w).join(''); return /[12~]/.test(who) ? [...PLANKS].map(w => NAMES[w === 'K' ? 'B' : w]) : [...PLANKS].map(w => (who.includes(w) ? NAMES[w] : '')); };
  const now = lies(scene, n), was = lies(scene, n - 1); return now.map((w, p) => (p / 2 <= at + 1e-6 ? w : was[p]));
}

/** Which scene a bar of the clock belongs to. scene: where he begins. */
export function course(scene = 0) {
  const from = [{ bar: 0, scene }], of = bar => from.findLastIndex(f => bar >= f.bar);
  return {
    /** { scene, n, before }: bar n of a scene, and where he was before it: { scene, n } of its bar 0, or null. */
    at(bar) { const i = Math.max(0, of(bar)), f = from[i], b = from[i - 1]; return { scene: f.scene, n: bar - f.bar, before: b ? { scene: b.scene, n: f.bar - b.bar } : null }; },
    /** The visitor wants to go on. open: the first bar of which nothing sounds yet, see metronome.js. Returns the scene that comes, from now on or after the tune, and so many as there are scenes when the tale is over. Who presses again before it has begun goes on one scene more, but not past the last one. */
    go(open) {
      const last = from.at(-1), waits = from[1] && last.bar >= open, next = last.scene + 1; if (next === SCENES.length) return waits ? last.scene : next; if (waits) from.pop();
      const f = from[of(open)], { tune } = SCENES[f.scene], n = open - f.bar; from.push({ bar: open + (tune ? ((1 - n) % tune + tune) % tune : 0), scene: next }); return next;
    },
  };
}
/** All the sounds, ready to use, as metronome() needs them: { role: { data, at } }. at: the seconds before the place. The knock tells it, because some browsers leave more silence before an MP3 than others. */
export async function kit(sound) {
  const all = {}; await Promise.all([...new Set(Object.values(CREW).map(([, id]) => id))].map(async id => { for (const { note, buffer: b } of (await sound.ready(id)).files.list) all[`${id} ${note}`] = { data: Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c)) }; }));
  const at = attack(all['hammer-in-the-tale 1'].data).at / sound.ctx.sampleRate; for (const k in all) all[k].at = at; return all;
}
