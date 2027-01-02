// The MetroGnome who leads a piece that perform() plays, on the stage and beside a score: he counts it in, gives the upbeat, follows the tempo with its holds, and knows who comes in when.
import { gnome, SIZE } from '../instruments/build/gnome.js';
import { TOWER, afar, tower } from '../instruments/build/tower.js';
import { learn } from './acting.js';
import { follow, pose } from './beat.js';
import { SPOT, numbers } from './count.js';
import { mime } from './mime.js';
import { countTo, finer, numbered } from './timing.js';
import { SIDE } from '../sound/sides.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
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
/** A count is small and clear. The lift before its first beat takes so many seconds, and without motion there is a short WAIT, so that no number stands there while the instruments still load. */
const RISE = [.4, .6], WAIT = .15, small = b => ({ ...b, size: .7 * b.size, short: Math.max(.5, b.short) });
/**
 * box: true when he stands on his own box. size: how much larger than one meter he is. era: he leads players on a stage, so he is tiny and stands on a fairy tower, see build/tower.js; this is the period of the ensemble. look, reach: ABOVE or NEAR. Where he stands on no tower, it is a pale thing in the background, see afar() in build/tower.js. turns: see mime(). Returns:
 * node: what goes into the drawing. The scene shows and hides it. sign: a label for core/callouts.js, because in a large orchestra he is as small as a button. It ends at the foot of his tower, on the left of the picture, or its dot and its line would hide him. room(): see around(). wide: how wide he is with the way of his baton, of his beard and of his left hand, for a height of 1. stand(x, y, high, flat, near): he stands on the page and not in the drawing, with his upper left corner at x, y of the stage, in css pixels. Call it after each move of the camera, see `pin` in docs/SCENES.md. flat: 0, or up to 1 while the view goes up until it is straight from above, see FLAT. near: how much nearer his tower is, see afar(); null: without it. behind(x, y, high, flat, near): what the tower covers then, boxes { l, r, t, b } in the same pixels: nothing that one reads may be there.
 * lead(score, from, speed, seats): learns the beats of a score from parse(), and from placesOf() of sound/places.js where the players sit. Returns the seconds of his upbeat, for the option `lead` of perform(). Instead of a score it takes { beats, events } that are ready, with the beats of a count from countIn() of timing.js before the music: there he beats small and clear. events: the notes whose entries he shows.
 * begin(score, from, speed, seats, goes): the same, and he counts the piece in, see countTo() of timing.js. Returns { from, lead, strokes } for perform(), and `says`, one sentence about the count, or null where he does not count. `from` can be a little earlier, because the music begins on a beat. goes: the music goes on already, and then it must not stop for a count: ask `goes` of him before the old music stops. While he counts, `counting` is true and the number stands beside him. Only a visitor who has sent him away hears no count: where there is no room to draw him, the clicks, the sentence and, if it has room, the number are there all the same. spot(): four corners around the place of the number, for the same use as room(). post(at): where the number stands on the page, { x, y } for its middle in css pixels, or null where it has no room. Call it with stand(), and also where he himself is not drawn.
 * follow(show, done): show is what perform() gives back, or null at the end. done: it was played to its end, so he bows. busy: he leads, bows, or still lowers his arm. tick(): call it in each picture; it draws nothing when nothing moves.
 */
export function leader({ eng, kit, still }, { box = true, size = 1, era = 0, look = ABOVE.look, reach = ABOVE.reach, turns = false } = {}) {
  if (era) box = false; const { T } = kit, man = gnome(kit, { box }), home = era ? tower({ eng, kit }, man, era) : afar({ eng, kit }), node = kit.group(era ? home.node : [man.node, home.node]), he = mime({ eng, still }, man, { turns }); node.scale.setScalar(size); const tall = TOWER.high * TOWER.scale * size, foot = era ? TOWER.wide * TOWER.scale * size : 0; (era ? node : man.node).userData.label = { name: 'The MetroGnome', note: `He beats the time of this piece.${era ? ` His tower is ${tall.toFixed(1)} m (${(tall / .3048).toFixed(1)} feet) high, and each style of drawing has another one.` : ''}` }; let score = null, all = [], paced = null /* the beats at this speed */, mine = null /* and what he does on them */, beats = [], body = [], pace = 0, show = null, count = null, page = null /* the scene says where the number stands */, lit = 0;
  /** A view of him, with the turn that undoes it: in front of the camera he looks the same from wherever it sees the drawing. */
  const frame = (look, reach) => ({ look, ...kit.framing([new T.Box3(...reach.map(p => new T.Vector3(...p)))], ...look), upright: new T.Quaternion().setFromEuler(new T.Euler(look[1] - Math.PI / 2, look[0], 0, 'YXZ')).invert() }), mix = (a, b, t) => a.map((v, i) => (v.length ? mix(v, b[i], t) : v + (b[i] - v) * t)), usual = frame(look, reach); let own = usual, lies = 0, thin = false;
  const seen = flat => { if (flat !== lies) { lies = flat; own = flat ? frame(mix(look, FLAT.look, flat), mix(reach, FLAT.reach, flat)) : usual; } return own; };
  const read = (next, speed) => { if (next !== score) { score = next; all = next.beats?.map(b => (b.count ? small(b) : b)) ?? follow(next); paced = null; } if (!paced || speed !== pace) { pace = speed; paced = next.beats ? all : finer(all, speed, numbered); mine = null; } };
  const learned = (list, events, seats, speed) => learn(list.map(b => ({ ...b, usual: b.usual / speed })), events, v => clamp((turns ? -1 : 1) * (seats?.of(v).pan ?? 0) / SIDE, -1, 1)); // a faster piece needs smaller gestures
  /** The middle of the number, in css pixels, or null without room for it: on a stage at the left of his tower, and on the page where the scene says. */
  const middle = () => { if (page) return page.at; const o = man.node.getWorldPosition(new T.Vector3()), left = new T.Vector3(-foot, 0, 0).applyQuaternion(eng.cam.quaternion).add(o); return { x: Math.max(SPOT[0] / 2 + 4, eng.project(left).x - SPOT[0] / 2 - 6), y: Math.min(eng.project(o.clone().setY(o.y / 2)).y, eng.project(o.setY(0)).y - SPOT[1] / 2 - 8 /* a low tower: under the number there is room for the line of his name */) }; }, number = numbers(eng, middle);
  const counting = () => !!count && !!show && wanted.on && show.time(true) < count.from - 1e-3;
  const light = v => { v = Math.round(v * 12) / 12; if (!box || v === lit) return; man.light(lit = v, true); eng.stir(man.lamp); };
  return {
    node, wide: usual.aspect, sign: { n: 'MetroGnome' /* in the place of the number, so a phone shows it too */, keep: true, under: () => { const down = new T.Vector3(0, -1, 0).applyQuaternion(eng.cam.quaternion).setY(0); return node.getWorldPosition(new T.Vector3()).add(down.setLength(down.length() > .01 ? foot : 0)); }, near: 130 /* a longer line would run through all players, and so one finds him sooner without a name */, at: () => node.getWorldPosition(new T.Vector3()).add(new T.Vector3(-foot, 0, 0).applyQuaternion(eng.cam.quaternion)) },
    room: () => around(eng, T, man),
    stand(x, y, high, flat = 0, near = 0) {
      const own = seen(flat), k = high / own.height / eng.scale(), to = z => eng.unproject(x + high * own.aspect / 2, y + high / 2, z);
      node.scale.setScalar(k); node.quaternion.copy(eng.cam.quaternion).multiply(own.upright); node.position.copy(to(-.8)).sub(new T.Vector3(...own.target).multiplyScalar(k).applyQuaternion(node.quaternion)); /* close to the viewer, so nothing of the drawing stands before him */ home.near = near; if (thin !== flat > .5) { thin = flat > .5; man.node.traverse(m => { m.userData.flat = thin; }); } // a figure of paper throws no shadow on the sheet
    },
    behind(x, y, high, flat = 0, near = 0) { const own = seen(flat), s = high / own.height, m = new T.Vector3(...own.target).applyQuaternion(own.upright), X = v => x + high * own.aspect / 2 + (v - m.x) * s, Y = v => y + high / 2 - (v - m.y) * s; return home.boxes(own.look, near).map(([l, r, b, t]) => ({ l: X(l), r: X(r), t: Y(t), b: Y(b) })); },
    post(at) { page = { at }; },
    spot() { const at = middle(), [w, h] = SPOT.map(v => v / 2); return at ? [[-w, h], [w, h], [w, -h], [-w, -h]].map(([a, b]) => eng.unproject(at.x + a, at.y + b, 0)) : []; },
    lead(next, from = 0, speed = 1, seats = null) {
      read(next, speed); count = null; beats = paced; body = mine ??= all.length ? learned(paced, next.events, seats, speed) : []; /* once for each speed: a press on Play must be quick */ if (still || !node.visible || !all.length) return 0;
      const first = beats[0], one = clamp(first.usual, .3, 1); return (from > .05 ? one : one - first.t) / speed;
    },
    begin(next, from = 0, speed = 1, seats = null, goes = false) {
      read(next, speed); const c = goes || !wanted.on ? null : countTo(paced, from, speed, next.events); if (!c) return { from, lead: this.lead(next, from, speed, seats), strokes: [], says: null };
      const rise = still ? WAIT : clamp(c.beats[0].usual / speed, ...RISE), n = c.beats.length, one = c.beats[0].of < 2 ? 'bar' : 'beat', late = t => t >= c.from - 1e-3; count = c; beats = [...c.beats.map(b => ({ ...small(b), rise: rise * speed })), ...paced.filter(b => late(b.t))]; if (!still) body = learned(beats, next.events.filter(e => late(e.start)), seats, speed);
      count.says = `The MetroGnome counts ${n} ${one}${n > 1 ? 's' : ''}, and then the music begins.`; return { from: c.from, lead: c.lead + rise, strokes: c.strokes, says: count.says };
    },
    get counting() { return counting(); }, get goes() { return !!show && !counting(); },
    get busy() { return he.busy; }, follow(play, done) { if (!play && show && done && !still) he.end(); if (!play) count = null; if (play === show) return; show = play; let k = -1; number.run(counting() ? () => { if (!counting()) return null; while (beats[k + 1].t <= show.time(true) + 1e-3) k++; return beats[k]?.say ?? ''; } /* a clock that steps back a little does not count back */ : null, count?.says); },
    tick() { if (!node.visible) return; home.dress(); if (still) return he.tick(); const p = show && pose(beats, show.time(true)); he.tick(p && { ...p, beats: body }); light(p?.beat ? (p.beat.k ? .7 : 1) * Math.exp(-p.since / .13) : 0); },
  };
}
