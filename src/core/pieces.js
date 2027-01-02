// How a visitor finds a piece of the Score: by the kind of music, by chance, or from the page of an instrument. pieces: the list of data/scores/index.json. No dependency on the page, so the tests can use it.
import { KINDS } from './ages.js';
/** In which order the pieces of a kind stand: the best known one first. This order is ours, and the page does not speak of it. A piece that is not here comes after them, in the order of the years. A whole section stands behind its short piece. */
export const KNOWN = ('beethoven-5 beethoven-5-exposition ode-to-joy ode-to-joy-grows mountain-king bolero brandenburg-4 london-1749 three-birds paris-1830 witches-sabbath bayreuth-1876 alphorn mantua-1607 leipzig-1730 mannheim-1758 '
  + 'vienna-1824 aloha-oe munich-1910 hurdy-gurdy-man quoniam come-again canon cello-suite gymnopedie-1 emperor-quartet faun vienna-1781 el-choclo mo-li-hua irish-dances gladiators silent-film maple-leaf-rag charleston twelve-bar-blues boogie-woogie rock-groove hip-hop-beat drum-machine acid-bass').split(' ');
const place = ({ id }) => { const i = KNOWN.indexOf(id); return i < 0 ? KNOWN.length : i; };
/** The name of a piece in a list: "Fifth Symphony, the beginning, by Beethoven", "A jig and a reel, from Ireland". What was written for this page has only its name. */
export const titled = ({ name, composer, own }) => (own ? name : composer.startsWith('Traditional, ') ? `${name}, from ${composer.slice(13)}` : `${name}, by ${composer.split(' ').at(-1)}`);
/** The pieces under their headings: [[kind, pieces]]. */
export const shelves = pieces => KINDS.map(k => [k, pieces.filter(p => p.kind === k).sort((a, b) => place(a) - place(b))]).filter(([, l]) => l.length);
/** The pieces in which an instrument plays. Those with few players come first: there one hears it best. */
export const within = (pieces, id) => pieces.filter(p => p.ids.includes(id)).sort((a, b) => a.ids.length - b.ids.length || place(a) - place(b));

/** The pieces that were on the screen in this visit. */
const seen = new Set(); export const saw = id => seen.add(id);
/** Any piece that was not there yet. When all were there, a new round begins. now: the piece that is there. */
export const surprise = (pieces, now) => { const fresh = () => pieces.filter(p => p.id !== now && !seen.has(p.id)); if (!fresh().length) seen.clear(); const list = fresh(); return list[Math.floor(Math.random() * list.length)].id; };
