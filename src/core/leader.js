// The MetroGnome who leads a piece that perform() plays, on the stage and beside a score: he counts it in, gives the upbeat, follows the tempo with its holds, and knows who comes in when.
import { gnome, SIZE } from '../instruments/build/gnome.js';
import { tower } from '../instruments/build/tower.js';
import { learn } from './acting.js';
import { follow, pose } from './beat.js';
import { SPOT, numbers } from './count.js';
import { mime } from './mime.js';
import { countTo, finer, numbered } from './timing.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** A visitor can send him away. The choice stays on this device. */
const KEPT = 'takenote-gnome'; let kept = true; try { kept = localStorage.getItem(KEPT) !== 'off'; } catch { /* a private window can refuse it */ }
export const wanted = { get on() { return kept; }, set on(v) { kept = !!v; try { localStorage.setItem(KEPT, v ? 'on' : 'off'); } catch { /* it holds until the page closes */ } } };
/** On a stage he always faces the players, as everybody does who leads. His tower takes the place of the conductor and his podium, and it stands a little nearer to the audience, because then most players see the point of his staff between the others, and the viewer sees more of it over the empty floor. */
export const before = node => { node.rotation.y = Math.PI; node.position.set(0, 0, .6); return node; };
/** Where no line of a label may cross him, as the viewer sees him: four corners around him and the way of his staff, and on a stage four more around his tower. */
export const around = (eng, T, man) => {
  const o = man.node.getWorldPosition(new T.Vector3()), k = man.node.getWorldScale(new T.Vector3()).y, right = new T.Vector3(1, 0, 0).applyQuaternion(eng.cam.quaternion), [l, r] = new T.Vector3(1, 0, 0).transformDirection(man.node.matrixWorld).dot(right) < 0 ? [-.6, 1.4] : [-1.4, .6] /* the staff is in his right hand */, box = (l, r, low, high) => [[l, low], [r, low], [r, high], [l, high]].map(([x, y]) => o.clone().addScaledVector(right, x * k).add(new T.Vector3(0, y * k, 0)));
  return [box(l, r, -.1, 1.5), ...(o.y > k ? [box(-.4, .4, -o.y / k, -.1)] : [])];
};

/** How one sees him where he stands on the page. look: from how far to the side and above. reach: a box that holds him and his gestures, seen from there. */
export const ABOVE = { look: [.36, .95], reach: [[SIZE.left, 0, -.2], [.3, SIZE.high, .66]] }, // beside a score. The corners of a box around his whole staff would be empty, so this one is smaller, and only the hat goes out of it in the bow
  NEAR = { look: [.2, 1.4], reach: [[-1.35, -.06, 0], [.42, 1.39, 0]] }; // beside the large notes: from the front, so that one sees his whole staff, and a little from his left, or it would point at the viewer
/** A count is small and clear. The lift before its first beat takes so many seconds, and without motion there is a short WAIT, so that no number stands there while the instruments still load. */
const RISE = [.4, .6], WAIT = .15, small = b => ({ ...b, size: .7 * b.size, short: Math.max(.5, b.short) });
/**
 * box: true when he stands on his own box. size: how much larger than one meter he is. era: he leads players on a stage, so he is tiny and stands on a fairy tower, see build/tower.js; this is the period of the ensemble, and people says how many play. look, reach: ABOVE or NEAR. turns: see mime(). Returns:
 * node: what goes into the drawing. The scene shows and hides it. sign: a label for core/callouts.js, because in a large orchestra he is as small as a button. It ends at the foot of his tower, on the left of the picture, or its dot and its line would hide him. room(): see around(). wide: how wide he is with the way of his baton, of his beard and of his left hand, for a height of 1. stand(x, y, high): he stands on the page and not in the drawing, with his upper left corner at x, y of the stage, in css pixels. Call it after each move of the camera, see `pin` in docs/SCENES.md.
 * lead(score, from, speed, seats): learns the beats of a score from parse(), and from placesOf() of sound/places.js where the players sit. Returns the seconds of his upbeat, for the option `lead` of perform(). Instead of a score it takes { beats, events } that are ready, with the beats of a count from countIn() of timing.js before the music: there he beats small and clear. events: the notes whose entries he shows.
 * begin(score, from, speed, seats, goes): the same, and he counts the piece in, see countTo() of timing.js. Returns { from, lead, strokes } for perform(), and `says`, one sentence about the count, or null where he does not count. `from` can be a little earlier, because the music begins on a beat. goes: the music goes on already, and then it must not stop for a count: ask `goes` of him before the old music stops. While he counts, `counting` is true and the number stands beside him. spot(): four corners around its place, for the same use as room().
 * follow(show, done): show is what perform() gives back, or null at the end. done: it was played to its end, so he bows. busy: he leads, bows, or still lowers his arm. tick(): call it in each picture; it draws nothing when nothing moves.
 */
export function leader({ eng, kit, still }, { box = true, size = 1, era = 0, people = 0, look = ABOVE.look, reach = ABOVE.reach, turns = false } = {}) {
  if (era) box = false; const { T } = kit, man = gnome(kit, { box }), high = era ? tower({ eng, kit }, man, era, people) : null, node = kit.group(high?.node ?? man.node), he = mime({ eng, still }, man, { turns }), own = kit.framing([new T.Box3(...reach.map(p => new T.Vector3(...p)))], ...look), upright = new T.Quaternion().setFromEuler(new T.Euler(look[1] - Math.PI / 2, look[0], 0, 'YXZ')).invert(); node.scale.setScalar(size); node.userData.label = { name: 'The MetroGnome', note: `He beats the time of this piece.${era ? ' His tower is three feet high, and each style of drawing has another one.' : ''}` }; let score = null, all = [], paced = null /* the beats at this speed */, mine = null /* and what he does on them */, beats = [], body = [], pace = 0, show = null, count = null, home = null, lit = 0;
  const read = (next, speed) => { if (next !== score) { score = next; all = next.beats?.map(b => (b.count ? small(b) : b)) ?? follow(next); paced = null; } if (!paced || speed !== pace) { pace = speed; paced = next.beats ? all : finer(all, speed, numbered); mine = null; } };
  const learned = (list, events, seats, speed) => learn(list.map(b => ({ ...b, usual: b.usual / speed })), events, v => clamp((turns ? -1 : 1) * (seats?.of(v).pan ?? 0) / .62, -1, 1)); // a faster piece needs smaller gestures
  /** The middle of the number, in css pixels: on a stage at the left of his tower, and on the page at his other side, where his staff does not come. */
  const middle = () => { if (home) return { x: home.x + home.high * own.aspect + SPOT[0] / 2, y: home.y + home.high / 2 }; const o = man.node.getWorldPosition(new T.Vector3()), foot = new T.Vector3(-(high?.foot ?? 0) * size, 0, 0).applyQuaternion(eng.cam.quaternion).add(o); return { x: Math.max(SPOT[0] / 2 + 4, eng.project(foot).x - SPOT[0] / 2 - 6), y: Math.min(eng.project(o.clone().setY(o.y / 2)).y, eng.project(o.setY(0)).y - SPOT[1] / 2 + 2 /* a low tower: his name has its place under it */) }; }, number = numbers(eng, middle);
  const counting = () => !!count && !!show && node.visible && show.time(true) < count.from - 1e-3;
  const light = v => { v = Math.round(v * 12) / 12; if (!box || v === lit) return; man.light(lit = v, true); eng.stir(man.lamp); };
  return {
    node, wide: own.aspect, sign: { n: 'MetroGnome' /* in the place of the number, so a phone shows it too */, keep: true, under: () => { const down = new T.Vector3(0, -1, 0).applyQuaternion(eng.cam.quaternion).setY(0); return node.getWorldPosition(new T.Vector3()).add(down.setLength(down.length() > .01 ? high?.foot ?? 0 : 0)); }, near: 130 /* a longer line would run through all players, and so one finds him sooner without a name */, at: () => node.getWorldPosition(new T.Vector3()).add(new T.Vector3(-(high?.foot ?? 0), 0, 0).applyQuaternion(eng.cam.quaternion)) },
    room: () => around(eng, T, man),
    stand(x, y, high) { home = { x, y, high }; const k = high / own.height / eng.scale(); node.scale.setScalar(k); node.quaternion.copy(eng.cam.quaternion).multiply(upright); node.position.copy(eng.unproject(x + high * own.aspect / 2, y + high / 2, -.8)).sub(new T.Vector3(...own.target).multiplyScalar(k).applyQuaternion(node.quaternion)); }, // close to the viewer, so nothing of the drawing stands before him
    spot() { const { x, y } = middle(), [w, h] = SPOT.map(v => v / 2); return [[-w, h], [w, h], [w, -h], [-w, -h]].map(([a, b]) => eng.unproject(x + a, y + b, 0)); },
    lead(next, from = 0, speed = 1, seats = null) {
      read(next, speed); count = null; beats = paced; body = mine ??= all.length ? learned(paced, next.events, seats, speed) : []; /* once for each speed: a press on Play must be quick */ if (still || !node.visible || !all.length) return 0;
      const first = beats[0], one = clamp(first.usual, .3, 1); return (from > .05 ? one : one - first.t) / speed;
    },
    begin(next, from = 0, speed = 1, seats = null, goes = false) {
      read(next, speed); const c = goes || !node.visible ? null : countTo(paced, from, speed, next.events); if (!c) return { from, lead: this.lead(next, from, speed, seats), strokes: [], says: null };
      const rise = still ? WAIT : clamp(c.beats[0].usual / speed, ...RISE), n = c.beats.length, one = c.beats[0].of < 2 ? 'bar' : 'beat', late = t => t >= c.from - 1e-3; count = c; beats = [...c.beats.map(b => ({ ...small(b), rise: rise * speed })), ...paced.filter(b => late(b.t))]; if (!still) body = learned(beats, next.events.filter(e => late(e.start)), seats, speed);
      count.says = `The MetroGnome counts ${n} ${one}${n > 1 ? 's' : ''}, and then the music begins.`; return { from: c.from, lead: c.lead + rise, strokes: c.strokes, says: count.says };
    },
    get counting() { return counting(); }, get goes() { return !!show && !counting(); },
    get busy() { return he.busy; }, follow(play, done) { if (!play && show && done && !still) he.end(); if (!play) count = null; if (play === show) return; show = play; let k = -1; number.run(counting() ? () => { if (!counting()) return null; while (beats[k + 1].t <= show.time(true) + 1e-3) k++; return beats[k]?.say ?? ''; } /* a clock that steps back a little does not count back */ : null, count?.says); },
    tick() { if (!node.visible) return; high?.dress(); if (still) return he.tick(); const p = show && pose(beats, show.time(true)); he.tick(p && { ...p, beats: body }); light(p?.beat ? (p.beat.k ? .7 : 1) * Math.exp(-p.since / .13) : 0); },
  };
}
