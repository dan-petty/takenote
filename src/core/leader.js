// The MetroGnome who leads a piece that perform() plays, on the stage and beside a score: he gives the upbeat, follows the tempo with its holds, and knows who comes in when.
import { gnome, SIZE } from '../instruments/build/gnome.js';
import { TOWER, afar, tower } from '../instruments/build/tower.js';
import { learn } from './acting.js';
import { follow, pose } from './beat.js';
import { mime } from './mime.js';
/** A visitor can send him away. The choice stays on this device. */
const KEPT = 'takenote-gnome'; let kept = true; try { kept = localStorage.getItem(KEPT) !== 'off'; } catch { /* a private window can refuse it */ }
export const wanted = { get on() { return kept; }, set on(v) { kept = !!v; try { localStorage.setItem(KEPT, v ? 'on' : 'off'); } catch { /* it holds until the page closes */ } } };
/** So much larger than elsewhere he is on the page The Stage, and his tower with him, and beside a score. */
export const LARGE = 1.2;
/** On a stage he always faces the players, as everybody does who leads. His tower takes the place of the conductor and his podium, and it stands a little nearer to the audience, because then most players see the point of his staff between the others, and the viewer sees more of it over the empty floor. e: the ensemble. In chamber music nobody sits in the middle, and there he would hide the stands of a quartet. So there he stands beside the middle: on the right, or with side -1 on the left, as in Conduct, where the line of the first beat goes through the middle. */
export const before = (node, e, side = 1) => { const beside = e.kind === 'chamber'; node.rotation.y = Math.PI; node.position.set(beside ? .7 * side : 0, 0, beside ? .65 : .6); return node; };
/** Where no line of a label may cross him, as the viewer sees him: four corners around him and the way of his staff, and on a stage four more around his tower. */
export const around = (eng, T, man) => {
  const o = man.node.getWorldPosition(new T.Vector3()), k = man.node.getWorldScale(new T.Vector3()).y, right = new T.Vector3(1, 0, 0).applyQuaternion(eng.cam.quaternion), [l, r] = new T.Vector3(1, 0, 0).transformDirection(man.node.matrixWorld).dot(right) < 0 ? [-.6, 1.4] : [-1.4, .6] /* the staff is in his right hand */, box = (l, r, low, high) => [[l, low], [r, low], [r, high], [l, high]].map(([x, y]) => o.clone().addScaledVector(right, x * k).add(new T.Vector3(0, y * k, 0)));
  return [box(l, r, -.1, 1.5), ...(o.y > k ? [box(-.4, .4, -o.y / k, -.1)] : [])];
};

/** How one sees him where he stands on the page. look: from how far to the side and above. reach: a box that holds him and his gestures, seen from there. */
export const ABOVE = { look: [.36, .95], reach: [[SIZE.left, 0, -.2], [.3, SIZE.high, .66]] }, // beside a score. The corners of a box around his whole staff would be empty, so this one is smaller, and only the hat goes out of it in the bow
  NEAR = { look: [.2, 1.4], reach: [[-1.35, -.06, 0], [.42, 1.39, 0]] }, // beside the large notes: from the front, so that one sees his whole staff, and a little from his left, or it would point at the viewer
  FLAT = { look: [.2, Math.PI / 2], reach: [[-1.47, -.26, 0], [.4, 1.73, 0]], part: [.05, .18, .92, .88] }; // on a score that one sees flat from above: like a figure of cut paper that lies on the sheet and looks at the viewer. He is turned as in NEAR: quite from the front his staff would be only a third as long on the second beat. The box has him as large and at the same place as ABOVE, so nothing jumps when the view changes. part: what he and the way of his staff need of it, [left, top, right, below] for a height of 1
/**
 * box: true when he stands on his own box. size: how much larger than one meter he is. era: he leads players on a stage, so he is tiny and stands on a fairy tower, see build/tower.js; this is the period of the ensemble. look, reach: ABOVE or NEAR. Where he stands on no tower, it is a pale thing in the background, see afar() in build/tower.js. turns: see mime(). Returns:
 * node: what goes into the drawing. The scene shows and hides it. sign: a label for core/callouts.js, because in a large orchestra he is as small as a button. It ends at the foot of his tower, on the left of the picture, or its dot and its line would hide him. room(): see around(). wide: how wide he is with the way of his baton, of his beard and of his left hand, for a height of 1. stand(x, y, high, flat, near): he stands on the page and not in the drawing, with his upper left corner at x, y of the stage, in css pixels. Call it after each move of the camera, see `pin` in docs/SCENES.md. flat: 0, or up to 1 while the view goes up until it is straight from above, see FLAT. near: how much nearer his tower is, see afar(); null: without it. behind(x, y, high, flat, near): what the tower covers then, boxes { l, r, t, b } in the same pixels: nothing that one reads may be there.
 * lead(score, from, speed, seats): learns the beats of a score from parse(), and from placesOf() of sound/places.js where the players sit. Returns the seconds of his upbeat, for the option `lead` of perform(). Instead of a score it takes { beats, events } that are ready, with the beats of a count from countIn() of timing.js before the music: there he beats small and clear. events: the notes whose entries he shows.
 * follow(show, done): show is what perform() gives back, or null at the end. done: it was played to its end, so he bows. busy: he leads, bows, or still lowers his arm. tick(): call it in each picture; it draws nothing when nothing moves.
 */
export function leader({ eng, kit, still }, { box = true, size = 1, era = 0, look = ABOVE.look, reach = ABOVE.reach, turns = false } = {}) {
  if (era) box = false; const { T } = kit, man = gnome(kit, { box }), home = era ? tower({ eng, kit }, man, era) : afar({ eng, kit }), node = kit.group(era ? home.node : [man.node, home.node]), he = mime({ eng, still }, man, { turns }); node.scale.setScalar(size); const tall = TOWER.high * TOWER.scale * size, foot = era ? TOWER.wide * TOWER.scale * size : 0; (era ? node : man.node).userData.label = { name: 'The MetroGnome', note: `He beats the time of this piece.${era ? ` His tower is ${tall.toFixed(1)} m (${(tall / .3048).toFixed(1)} feet) high, and each style of drawing has another one.` : ''}` }; let score = null, beats = [], body = [], pace = 0, show = null, lit = 0;
  /** A view of him, with the turn that undoes it: in front of the camera he looks the same from wherever it sees the drawing. */
  const frame = (look, reach) => ({ look, ...kit.framing([new T.Box3(...reach.map(p => new T.Vector3(...p)))], ...look), upright: new T.Quaternion().setFromEuler(new T.Euler(look[1] - Math.PI / 2, look[0], 0, 'YXZ')).invert() }), mix = (a, b, t) => a.map((v, i) => (v.length ? mix(v, b[i], t) : v + (b[i] - v) * t)), usual = frame(look, reach); let own = usual, lies = 0, thin = false;
  const seen = flat => { if (flat !== lies) { lies = flat; own = flat ? frame(mix(look, FLAT.look, flat), mix(reach, FLAT.reach, flat)) : usual; } return own; };
  const light = v => { v = Math.round(v * 12) / 12; if (!box || v === lit) return; man.light(lit = v, true); eng.stir(man.lamp); };
  return {
    node, wide: usual.aspect, sign: { n: 'MetroGnome' /* in the place of the number, so a phone shows it too */, keep: true, under: () => { const down = new T.Vector3(0, -1, 0).applyQuaternion(eng.cam.quaternion).setY(0); return node.getWorldPosition(new T.Vector3()).add(down.setLength(down.length() > .01 ? foot : 0)); }, near: 130 /* a longer line would run through all players, and so one finds him sooner without a name */, at: () => node.getWorldPosition(new T.Vector3()).add(new T.Vector3(-foot, 0, 0).applyQuaternion(eng.cam.quaternion)) },
    room: () => around(eng, T, man),
    stand(x, y, high, flat = 0, near = 0) {
      const own = seen(flat), k = high / own.height / eng.scale(), to = z => eng.unproject(x + high * own.aspect / 2, y + high / 2, z);
      node.scale.setScalar(k); node.quaternion.copy(eng.cam.quaternion).multiply(own.upright); node.position.copy(to(-.8)).sub(new T.Vector3(...own.target).multiplyScalar(k).applyQuaternion(node.quaternion)); /* close to the viewer, so nothing of the drawing stands before him */ home.near = near; if (thin !== flat > .5) { thin = flat > .5; man.node.traverse(m => { m.userData.flat = thin; }); } // a figure of paper throws no shadow on the sheet
    },
    behind(x, y, high, flat = 0, near = 0) { const own = seen(flat), s = high / own.height, m = new T.Vector3(...own.target).applyQuaternion(own.upright), X = v => x + high * own.aspect / 2 + (v - m.x) * s, Y = v => y + high / 2 - (v - m.y) * s; return home.boxes(own.look, near).map(([l, r, b, t]) => ({ l: X(l), r: X(r), t: Y(t), b: Y(b) })); },
    lead(next, from = 0, speed = 1, seats = null) {
      if (next !== score) { score = next; beats = next.beats?.map(b => (b.count ? { ...b, size: .7 * b.size, short: Math.max(.5, b.short) } : b)) ?? follow(next); pace = 0; } const side = v => Math.max(-1, Math.min(1, (turns ? -1 : 1) * (seats?.of(v).pan ?? 0) / .62));
      if (speed !== pace) { pace = speed; body = learn(beats.map(b => ({ ...b, usual: b.usual / speed })), next.events, side); } // a faster piece needs smaller gestures. Once for each speed: a press on Play must be quick
      if (still || !node.visible || !beats.length) return 0; const first = beats[0], one = Math.min(1, Math.max(.3, first.usual)); return (from > .05 ? one : one - first.t) / speed;
    },
    get busy() { return he.busy; }, follow(play, done) { if (!play && show && done && !still) he.end(); show = play; },
    tick() { if (!node.visible) return; home.dress(); if (still) return he.tick(); const p = show && pose(beats, show.time(true)); he.tick(p && { ...p, beats: body }); light(p?.beat ? (p.beat.k ? .7 : 1) * Math.exp(-p.since / .13) : 0); },
  };
}
