// The MetroGnome who leads a piece that perform() plays, on the stage and beside a score: he gives the upbeat, follows the tempo with its holds, and knows who comes in when.
import { gnome, SIZE } from '../instruments/build/gnome.js';
import { learn } from './acting.js';
import { follow, pose } from './beat.js';
import { mime } from './mime.js';
/** A visitor can send him away. The choice stays on this device. */
const KEPT = 'takenote-gnome'; let kept = true; try { kept = localStorage.getItem(KEPT) !== 'off'; } catch { /* a private window can refuse it */ }
export const wanted = { get on() { return kept; }, set on(v) { kept = !!v; try { localStorage.setItem(KEPT, v ? 'on' : 'off'); } catch { /* it holds until the page closes */ } } };
/** On a stage he always faces the players, as everybody does who leads. chief: the conductor whose podium he takes, or without one he stands in front of all: a singer can stand in the middle. */
export const before = (node, chief) => { node.rotation.y = Math.PI; if (chief) node.position.copy(chief.position); else node.position.set(0, 0, 1.1); return node; };

/**
 * box: true when he stands on his own box, false on a podium. size: how much larger than one meter he is. turns: see mime(). Returns:
 * node: what goes into the drawing. The scene shows and hides it. room(): the box that he needs with the way of his baton, for the view, while he looks to +z.
 * lead(score, from, speed, seats): learns the beats of a score from parse(), and from placesOf() of sound/places.js where the players sit. Returns the seconds of his upbeat, for the option `lead` of perform().
 * follow(show, done): show is what perform() gives back, or null at the end. done: it was played to its end, so he bows. busy: he leads, bows, or still lowers his arm. tick(): call it in each picture; it draws nothing when nothing moves.
 */
export function leader({ eng, kit, still }, { box = true, size = 1, turns = false } = {}) {
  const man = gnome(kit, { box }), node = kit.group(man.node), he = mime({ eng, still }, man, { turns }); node.scale.setScalar(size); node.userData.label = { name: 'The MetroGnome', note: 'He beats the time of this piece.' }; let score = null, beats = [], body = [], show = null, lit = 0;
  const light = v => { v = Math.round(v * 12) / 12; if (!box || v === lit) return; man.light(lit = v, true); eng.stir(man.lamp); };
  return {
    node, room: () => { const { x, y, z } = node.position, { high, left, right, front, back } = SIZE; return new kit.T.Box3(new kit.T.Vector3(x + left * size, y, z + back * size), new kit.T.Vector3(x + right * size, y + high * size, z + front * size)); },
    lead(next, from = 0, speed = 1, seats = null) {
      if (next !== score) { score = next; beats = follow(next); } const side = v => Math.max(-1, Math.min(1, (turns ? -1 : 1) * (seats?.of(v).pan ?? 0) / .62)); body = learn(beats.map(b => ({ ...b, usual: b.usual / speed })), next.events, side); // a faster piece needs smaller gestures
      if (still || !node.visible || !beats.length) return 0; const first = beats[0], one = Math.min(1, Math.max(.3, first.usual)); return (from > .05 ? one : one - first.t) / speed;
    },
    get busy() { return he.busy; }, follow(play, done) { if (!play && show && done) he.end(); show = play; },
    tick() { if (!node.visible) return; if (still) return he.tick(); const p = show && pose(beats, show.time(true)); he.tick(p && { ...p, beats: body }); light(p?.beat ? (p.beat.k ? .7 : 1) * Math.exp(-p.since / .13) : 0); },
  };
}
