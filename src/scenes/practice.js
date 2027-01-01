// Practice: rooms in which one does something with the time, the notes or the baton. Each room is a file in practice/ and is built like a scene, see docs/SCENES.md. This file finds the room of an address and shows the way to the others.
import { el } from '../core/notes.js';
/** The first one opens when the address names none. An address is the id of a room, and after a hyphen what the room itself understands. */
export const ROOMS = [
  { id: 'metrognome', name: 'MetroGnome', load: () => import('./practice/metrognome.js') },
  { id: 'conduct', name: 'Conduct', load: () => import('./practice/conduct.js') },
  { id: 'read', name: 'Read music', load: () => import('./practice/read.js') },
  { id: 'play', name: 'Play along', load: () => import('./practice/play.js') },
];
/** The room of an address and the rest of it. */
export const roomOf = arg => { const room = ROOMS.find(r => arg === r.id || arg?.startsWith(`${r.id}-`)); return { room: room || ROOMS[0], rest: room ? arg.slice(room.id.length + 1) : '' }; };
export default {
  async build(app) {
    const { room, rest } = roomOf(app.arg); if (app.arg && app.arg !== room.id && !rest) app.setArg(''); // an address must name what the page shows
    if (ROOMS.length > 1) app.side.append(el('div', { className: 'topics', role: 'group', 'aria-label': 'What to practice' }, ROOMS.map(r => el('button', { type: 'button', 'aria-pressed': r === room, onclick: () => r !== room && app.open({ scene: 'practice', arg: r.id }) }, r.name))));
    return (await room.load()).default.build({ ...app, arg: rest, setArg: a => app.setArg(a ? `${room.id}-${a}` : room.id) });
  },
};
