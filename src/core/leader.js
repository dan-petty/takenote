// The MetroGnome leads a piece that is played: on the stage, beside a score, and in the guides. He gives the upbeat, follows the tempo of the score with its holds, and beats larger where the music is loud.
import { gnome, SIZE } from '../instruments/build/gnome.js';
import { SCREEN } from '../sound/ear.js';
import { follow, pose } from './beat.js';
/** A visitor can send him away. The choice stays on this device. */
const KEPT = 'takenote-gnome'; let kept = true; try { kept = localStorage.getItem(KEPT) !== 'off'; } catch { /* a private window can refuse it */ }
export const wanted = { get on() { return kept; }, set on(v) { kept = !!v; try { localStorage.setItem(KEPT, v ? 'on' : 'off'); } catch { /* it holds until the page closes */ } } };
/**
 * box: true when he stands on his own box, false on a podium. size: how much larger than one meter he is. Returns:
 * node: what goes into the drawing. The scene shows and hides it. room(): the box that he needs with the way of his baton, for the view, while he looks to +z.
 * lead(score, from, speed): learns the beats of a score from parse() and returns the seconds of his upbeat, for the option `lead` of perform().
 * follow(show): show is what perform() gives back, or null at the end. tick(): call it in each picture; it draws nothing when nothing moves.
 */
export function leader({ eng, kit, still }, { box = true, size = 1 } = {}) {
  const man = gnome(kit, { box }), node = kit.group(man.node); node.scale.setScalar(size); node.userData.label = { name: 'The MetroGnome', note: 'He beats the time of this piece.' }; let score = null, beats = [], show = null, last = pose([], 0).at, sink = null, lit = 0, rate = 1; man.put(last);
  const put = at => { if (Math.hypot(at[0] - last[0], at[1] - last[1]) < 1e-4) return; man.put(last = at); eng.stir(...man.moves); }, light = v => { v = Math.round(v * 12) / 12; if (!box || v === lit) return; man.light(lit = v, true); eng.stir(man.lamp); };
  return {
    node, room: () => { const { x, y, z } = node.position, { high, left, right } = SIZE; return new kit.T.Box3(new kit.T.Vector3(x + left * size, y, z - .2 * size), new kit.T.Vector3(x + right * size, y + high * size, z + .2 * size)); },
    lead(next, from = 0, speed = 1) { rate = speed; if (next !== score) { score = next; beats = follow(next); } if (still || !node.visible || !beats.length) return 0; const first = beats[0], one = Math.min(1, Math.max(.3, first.usual)); return (from > .05 ? one : one - first.t) / speed; },
    follow(play) { if (!play && show) { sink = { from: last, at: performance.now() }; } show = play; },
    tick() {
      if (still || !node.visible) return; if (show) { const p = pose(beats, show.time(true) + SCREEN * rate); put(p.at); return light(p.beat ? (p.beat.k ? .7 : 1) * Math.exp(-p.since / .13) : 0); }
      if (sink) { const k = Math.min(1, (performance.now() - sink.at) / 600), e = k * k * (3 - 2 * k), rest = pose([], 0).at; put(rest.map((v, i) => sink.from[i] + (v - sink.from[i]) * e)); light(0); if (k === 1) sink = null; }
    },
  };
}
