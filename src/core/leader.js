// The MetroGnome leads a piece that is played: on the stage, beside a score, and in the guides. He gives the upbeat, follows the tempo of the score with its holds, and beats larger where the music is loud.
import { gnome, SIZE } from '../instruments/build/gnome.js';
import { SINK, follow, pose, sinkAt } from './beat.js';
/** A visitor can send him away. The choice stays on this device. */
const KEPT = 'takenote-gnome'; let kept = true; try { kept = localStorage.getItem(KEPT) !== 'off'; } catch { /* a private window can refuse it */ }
export const wanted = { get on() { return kept; }, set on(v) { kept = !!v; try { localStorage.setItem(KEPT, v ? 'on' : 'off'); } catch { /* it holds until the page closes */ } } };
/** On a stage he always faces the players, as everybody does who leads. chief: the conductor whose podium he takes, or without one he stands in front of all: a singer can stand in the middle. */
export const before = (node, chief) => { node.rotation.y = Math.PI; if (chief) node.position.copy(chief.position); else node.position.set(0, 0, 1.1); return node; };
/**
 * box: true when he stands on his own box, false on a podium. size: how much larger than one meter he is. look: from how far to the side and above one sees him on the page. Returns:
 * node: what goes into the drawing. The scene shows and hides it. wide: how wide he is with the way of his baton, for a height of 1. stand(x, y, high): he stands on the page and not in the drawing, with his upper left corner at x, y of the stage, in css pixels. Call it after each move of the camera, see `pin` in docs/SCENES.md.
 * lead(score, from, speed): learns the beats of a score from parse(), or takes those of { beats } where somebody counts first, and returns the seconds of his upbeat, for the option `lead` of perform().
 * follow(show): show is what perform() gives back, or null at the end. tick(): call it in each picture; it draws nothing when nothing moves.
 */
export function leader({ eng, kit, still }, { box = true, size = 1, look = [.36, .95] } = {}) {
  const { T } = kit, man = gnome(kit, { box }), node = kit.group(man.node), { high, left, right, front } = SIZE, own = kit.framing([new T.Box3(new T.Vector3(left, 0, -.2), new T.Vector3(right, high, front))], ...look), back = new T.Quaternion().setFromEuler(new T.Euler(look[1] - Math.PI / 2, look[0], 0, 'YXZ')).invert(); node.scale.setScalar(size); node.userData.label = { name: 'The MetroGnome', note: 'He beats the time of this piece.' }; let score = null, beats = [], show = null, last = pose([], 0).at, sink = null, lit = 0; man.put(last);
  const put = at => { if (Math.hypot(at[0] - last[0], at[1] - last[1]) < 1e-4) return; man.put(last = at); eng.stir(...man.moves); }, light = v => { v = Math.round(v * 12) / 12; if (!box || v === lit) return; man.light(lit = v, true); eng.stir(man.lamp); };
  const sunk = to => { if (!sink) return to; const sec = (performance.now() - sink.at) / 1000, at = sinkAt(sink.from, sec, to); if (sec >= SINK) sink = null; return at; };
  return {
    node, wide: own.aspect,
    stand(x, y, high) { const k = high / own.height / eng.scale(); node.scale.setScalar(k); node.quaternion.copy(eng.cam.quaternion).multiply(back); node.position.copy(eng.unproject(x + high * own.aspect / 2, y + high / 2, -.8)).sub(new T.Vector3(...own.target).multiplyScalar(k).applyQuaternion(node.quaternion)); }, // close to the viewer, so nothing of the drawing stands before him
    lead(next, from = 0, speed = 1) { if (next !== score) { score = next; beats = next.beats ?? follow(next); } if (still || !node.visible || !beats.length) return 0; const first = beats[0], one = Math.min(1, Math.max(.3, first.usual)); return (from > .05 ? one : one - first.t) / speed; },
    follow(play) { if (!play && show) { sink = { from: last, at: performance.now() }; } show = play; },
    tick() {
      if (still || !node.visible) return; if (show) { const p = pose(beats, show.time(true)); put(sunk(p.at)); return light(p.beat ? (p.beat.k ? .7 : 1) * Math.exp(-p.since / .13) : 0); }
      if (sink) { put(sunk()); light(0); }
    },
  };
}
