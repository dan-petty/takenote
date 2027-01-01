// The part of the MetroGnome from the beginning to the end, the same in each room: he waits, he leads, and at the end he lowers the arm or bows. acting.js has the poses, and this file knows which one is due and goes softly from one part into the next. No three.js, so that node can test it.
import { BOW, BREATH, STAND, STILL, act, bow, fields, mix, stillAt, wait } from './acting.js';
import { REST, SINK, sinkAt } from './beat.js';
/** Seconds in which he goes from one part of the play into the next one. DOWN: until his arm is down. HAIR: what is smaller than this nobody sees, in radians and in meters. JUMP: when the music goes on at another place, so many beats away, his body follows softly. A slow phone skips up to one beat from picture to picture, and that is no jump. */
const INTO = { lead: .45, wait: .8, bow: .3 }, DOWN = 1.1, HAIR = 6e-4, JUMP = 1.5, far = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d; };
/** When somebody was there last, in seconds. All rooms have this one ear, so nothing stays behind when a room ends. */
let came = 0; for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown']) globalThis.addEventListener?.(type, () => { came = performance.now() / 1000; }, { capture: true, passive: true });
/**
 * Moves the figure `man` of build/gnome.js. quiet: he waits without the hand in his beard. turns: the visitor stands behind him, so he turns round for his bow. When nobody has come for a while he stands still, and the next touch, key or move of the pointer wakes him. Without motion he stands still at once, but call tick() there too: it draws a simpler face where he is small.
 * tick(now, { play, rest }): call it in each picture. now is what pose() of beat.js gives while he leads, and null while he waits. It draws only what one sees move. play, rest: other poses than act() and wait() of acting.js, as in his tale. end(): the piece was played to its end, so he bows. busy: he leads, bows, or still lowers his arm after a stop in the middle; then a scene can send him away.
 */
export function mime({ eng, still }, man, { quiet = false, turns = false } = {}) {
  const clock = () => performance.now() / 1000; let small = 0, rests = wait, part = 'wait', since = clock(), from = null, sink = null, now = STILL, at = REST, last = null, was = 0, led = false, stands = 1, ends = Infinity;
  const enter = next => { if (part === 'lead' && next !== 'lead') sink = { from: at, at: clock() }; led = part === 'lead'; part = next; since = clock(); from = now; };
  return {
    get busy() { return part !== 'wait' || (led && clock() - since < DOWN); }, end() { enter('bow'); },
    tick(p = null, { play = act, rest = wait } = {}) {
      const tiny = +(man.fine * man.node.matrixWorld.getMaxScaleOnAxis() * eng.pxW * eng.ss * eng.dpr < .85); if (tiny !== small) { man.pose({ far: small = tiny }); eng.touch(); } // the lines of his age would be specks there
      if (still) return; const leads = !!p && (p.i >= 0 || p.f > 0), place = leads ? p.i + p.f : 0; if (leads ? part !== 'lead' || Math.abs(place - was) > JUMP : part === 'lead' || (part === 'bow' && clock() - since > BOW(turns))) enter(leads ? 'lead' : 'wait'); else if (part === 'wait' && rest !== rests) enter('wait'); was = place; rests = rest;
      if (part === 'wait' && rest === wait) { const next = stillAt(Math.max(0, came - since)); if (next > ends && clock() - since > ends - BREATH) { enter('wait'); ends = stillAt(); } /* he wakes, and begins again with a breath */ else ends = next; }
      const sec = clock() - since, sunk = sink && clock() - sink.at, to = leads ? play(p.beats, p.i, p.f, p.at.slice(2)) : part === 'bow' ? bow(sec, turns) : rest(sec, quiet, ends), k = Math.min(1, sec / INTO[part]);
      now = from && k < 1 ? mix(from, to, k * k * (3 - 2 * k)) : to;
      if (leads) { const f = Math.min(1, sec / Math.min(INTO.lead, .8 * (p.beats[Math.max(0, p.i)] ?? p.beats.at(-1)).usual) /* with a visitor as conductor the place can be the end of the piece */); now[STAND] = Math.min(stands, to[STAND] || 1 - f * f * (3 - 2 * f)); } stands = now[STAND]; // he has taken up the staff before the first beat that one sees, in the upbeat or, where he joins in the middle, in the first beat
      at = leads ? p.at : REST; if (sink) { at = sinkAt(sink.from, sunk, at); if (sunk >= SINK) sink = null; } // the baton and the beard come to rest in their own time, see beat.js
      if (last && far(now, last.now) < HAIR && far(at, last.at) < HAIR / 6) return; const pose = fields(now, at); man.pose(pose); eng.stir(...man.moves); if (pose.about !== (last?.pose.about ?? 0) || pose.hop !== (last?.pose.hop ?? 0)) eng.stir(man.feet); last = { now, at, pose };
    },
  };
}
