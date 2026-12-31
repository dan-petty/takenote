// The small models of all instruments: { id: { make(kit), hold } }. See docs/MODELS.md. A group that does not load is left out with a warning, and the next call asks for it again.
import { M } from '../../core/materials.js';
import { GROUPS } from '../../core/library.js';
import { BODY, person } from '../build/player.js';
/** The regional instruments of the world stand in files of their own. */
const WORLD = ['world-plucked', 'world-strings', 'world-drums', 'world-bars-and-reeds', 'world-winds'];
let all;
export const smalls = () => (all ??= Promise.all([...GROUPS, ...WORLD].map(g => import(`./${g}.js`).then(m => m.default, e => (console.warn(`small/${g}: ${e.message}`), all = null, {})))).then(list => Object.assign({}, ...list)));
const made = (list, k, id, more) => { try { if (list[id]) return list[id].make(k, more); } catch (e) { console.error(`${id}: ${e.message}`); } return k.box(.3, .4, .3, M.grey); };
/** One small model without a player, or a plain block where there is none yet. Sticks and mallets (userData.held) belong to the hands, so they are not there. */
export function smallOf(list, k, id) { const o = made(list, k, id), gone = []; o.traverse(m => m.userData.held && gone.push(m)); gone.forEach(m => m.removeFromParent()); return o; }
/** The instrument in the hands of its player, on the floor y = 0. how: 'sit' or 'stand', for an instrument at the mouth, which moves with the player. more: options of person(), such as dress or cloth. */
export function played(list, k, id, { how, ...more } = {}) {
  let h = list[id]?.hold || { how: 'none' }; if (how && BODY[h.how] && how !== h.how) { const up = ([x, y, z]) => [x, y + BODY[how].shoulderY - BODY[h.how].shoulderY, z]; h = { ...h, how, at: up(h.at || [0, 0, 0]), hands: h.hands?.map(up) }; }
  const o = k.at(k.turn(made(list, k, id, more), ...(h.turn || [0, 0, 0])), ...(h.at || [0, 0, 0])); return h.how === 'none' ? k.group(o) : k.group(o, person(h.how, { ...h, ...more }));
}
