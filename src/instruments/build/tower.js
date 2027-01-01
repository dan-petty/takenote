// The fairy tower on which the MetroGnome stands while he leads players: he is tiny, and so all of them see him, and the visitor too. It stands on the floor itself and is 1.1 m high, and a little higher on the page The Stage, see LARGE in core/leader.js. Each style of drawing has its own, from its own time. All of them have one frame, see TOWER in towers/parts.js, so what one sees of him does not depend on the style.
import { AGES } from '../../core/ages.js';
import { chromo } from './towers/chromo.js';
import { copper } from './towers/copper.js';
import { panel } from './towers/panel.js';
import { TOWER } from './towers/parts.js';
import { poster } from './towers/poster.js';
import { sleeve } from './towers/sleeve.js';
import { studio } from './towers/studio.js';
import { woodcut } from './towers/woodcut.js';
export { TOWER };
/** The tower of each style: a function of the kit that returns one mesh. */
export const TOWERS = { woodcut, copper, chromo, poster, sleeve, panel, studio };
/** The tower of a style. "Of its time" has no tower of its own: there it is the one of the period, 1 to 7, of the ensemble. */
export const towerOf = (style, era) => (TOWERS[style] ? style : AGES[era - 1].style);
/** Shows the tower of the present style in `node`. era(): the period of the page. like(m): what else a tower needs. Call the result in each picture; when the style of the drawing is another one, the tower is too. A tower is made when it shows for the first time, and it goes away with the drawing. */
const dresser = ({ eng, kit }, node, era, like = m => m) => { const made = {}; let now = ''; return () => { const id = towerOf(eng.style?.id, era()); if (id === now) return; if (made[now]) made[now].visible = false; now = id; if (made[id]) { made[id].visible = true; eng.touch(); return; } node.add(made[id] = like(TOWERS[id](kit))); if (eng.root) eng.index(); }; };
/**
 * Puts the figure `man` of build/gnome.js, without his box, on a tower. era: the period of the ensemble. Returns:
 * node: he and his tower. It looks to +z as he does. dress(): call it in each picture, see dresser(). He goes on with what he does when the tower changes.
 */
export function tower({ eng, kit }, man, era) {
  const node = kit.group(kit.at(man.node, 0, TOWER.high, 0)); man.node.scale.setScalar(TOWER.size); node.scale.setScalar(TOWER.scale); return { node, dress: dresser({ eng, kit }, node, () => era) };
}
/** Where the tower stands in the background, in meters beside a man of 1 m on his box, as one sees him: so far to the right of his middle and above the foot of his box, and so much smaller than on a stage. So its foot is on the ground behind him, its roof is below his hat, and most of it is beside him. All of it is on his left: his staff, the way of its point and the numbers there are on the other side. turn: his door looks a little toward him. */
export const AFAR = { right: .37, up: .24, size: .75, turn: -.35 };
/** Who asks the system for more contrast sees him alone. */
const strong = globalThis.matchMedia?.('(prefers-contrast: more), (forced-colors: active)');
/**
 * His tower in the background, for each page on which he stands on no tower: one sees that it is the same gnome in the same world. It is a quiet thing behind him: pale in all styles by one rule (userData.far, see paintFar() in core/engine.js), without a shadow, and nothing in it moves. "Of its time" takes the tower of the period of the page. It is a backdrop: from each side one sees it at the same place beside him and behind all of the drawing.
 * node: put it beside him, in a group with his place and his size. dress(): call it in each picture. near: so many meters nearer to his middle, or null where there is no room for it. boxes(look, near): what it covers as one sees it from the angles look, [az, pol]: some times [left, right, below, above] in his meters.
 */
export function afar({ eng, kit }) {
  const { T } = kit, node = kit.group(), era = () => { let o = node; while (o && !o.userData.era) o = o.parent; return o?.userData.era || 3; }, at = new T.Vector3(), q = new T.Quaternion(), s_ = new T.Vector3(), d = new T.Vector3(); node.scale.setScalar(AFAR.size);
  /** The engine calls this after each move of the camera. d: from him to the viewer, in the world and then as he himself sees it. */
  const place = () => {
    node.parent.updateWorldMatrix(true, false); node.parent.matrixWorld.decompose(at, q, s_); d.set(0, 0, 1).applyQuaternion(eng.cam.quaternion); const deep = at.sub(eng.unproject(0, 0, .9)).dot(d) / s_.x; d.applyQuaternion(q.invert());
    const az = Math.atan2(d.x, d.z), c = d.y, s = Math.hypot(d.x, d.z), right = AFAR.right - back.near, far = AFAR.up * c + deep * s; node.position.set(right * Math.cos(az) - far * Math.sin(az), AFAR.up * s - deep * c, -right * Math.sin(az) - far * Math.cos(az)); node.rotation.y = az + AFAR.turn;
  };
  const dress = dresser({ eng, kit }, node, era, m => { Object.assign(m.userData, { far: place, cast: false, loose: true }); return m; }), boxes = ([, pol], near = 0) => { const { up, size } = AFAR, right = AFAR.right - near, c = size * Math.cos(pol), s = size * Math.sin(pol), { foot, wide, high, over } = TOWER, top = up + s * (high + over) + c * wide; return [[foot, .5, up + .2 * s + .5 * c * foot], [wide, .8, top], [.6 * foot, 1, top]].map(([w, low, to]) => [right - w * size, right + w * size, up - low * c * foot - .04 * s, to]); }; // its foot is round, so three boxes say more than one
  const back = { node, near: 0, boxes, dress() { if ((node.visible = back.near != null && !strong?.matches)) dress(); } }; return back;
}
