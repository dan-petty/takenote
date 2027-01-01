// The fairy tower on which the MetroGnome stands while he leads players: he is tiny, and so all of them see him, and the visitor too. Three feet high, and a little higher on the page The Stage, see LARGE in core/leader.js. Each style of drawing has its own, from its own time. All of them have one frame, see TOWER in towers/parts.js, so what one sees of him does not depend on the style.
import { AGES } from '../../core/ages.js';
import { chromo } from './towers/chromo.js';
import { M } from '../../core/materials.js';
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
/** Where more than `from` people play, they sit in rows. From the floor, three feet are too low for that, at his size in Conduct: up to a fifth of them see only the heads in front of them. So there his tower stands on two round steps, each as high as one of a stair. Lower ones hide his hand from more and more of them, and higher ones show him to hardly anybody else. tools/crowd.test.mjs measures it. wide, top: the radius of the lower and of the upper step. */
export const STEPS = { from: 12, high: .36, wide: .76, top: .56 };
/**
 * Puts the figure `man` of build/gnome.js, without his box, on a tower. era: the period of the ensemble. people: how many play, see STEPS. Returns:
 * node: he and his tower. It looks to +z as he does. foot: how far the tower or its steps go from the middle on the ground. dress(): call it in each picture; when the style of the drawing is another one, the tower is too, and he goes on with what he does. A tower is made when it shows for the first time, and it goes away with the drawing.
 */
export function tower({ eng, kit }, man, era, people = 0) {
  const { from, high, wide, top } = STEPS, up = people > from ? high : 0, place = kit.group(kit.at(man.node, 0, TOWER.high, 0)), node = up ? kit.group(kit.cyl(wide, wide, high / 2, M.lightGrey, 48), kit.cyl(top, top, high, M.ivory, 48), kit.at(place, 0, up, 0)) : place, made = {}; let now = ''; man.node.scale.setScalar(TOWER.size);
  const dress = () => { const id = towerOf(eng.style?.id, era); if (id === now) return; if (made[now]) made[now].visible = false; now = id; if (made[id]) { made[id].visible = true; eng.touch(); return; } place.add(made[id] = TOWERS[id](kit)); if (eng.root) eng.index(); };
  return { node, foot: up ? wide : TOWER.wide, dress };
}
