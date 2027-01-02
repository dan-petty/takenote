// What a part is made of, as drawing hints: a tone from 0 (black) to 1 (white), and an accent, a number that a style may turn into a color.
// Use these names in each model, so that brass looks like brass in all drawings. A style without colors uses the tone only.
export const ACCENT = { sound: 1, varnish: 2, brass: 3, mark: 4 /* a sign and not a material, such as the rim around an instrument that comes apart */, spruce: 5, silver: 6, skin: 7, felt: 8, rosewood: 9, boxwood: 10, copper: 11, paint: 12, screen: 13, gut: 14, ivory: 15, red: 16 /* a red thing that is no wood: wood with varnish is brown in some styles */, silvered: 17 /* dead wood that the weather has turned gray */, tan: 18 /* the skin of somebody who works outside */, grizzled: 19 /* hair that turns gray */, wall: 20 /* the walls of a fairy tower: each style has one ink for them, uWall */, cloth: 21 /* leather and strong cloth, in the second color of each style, uSecond. Brown is for wood */, calm: 22 /* large and quiet things: most clothes, and on the map the land and the frame. The third color of each style, uThird, so that the two strong ones are not everywhere */ }; // below 32, see o0 in engine.js
const of = (tone, accent = 0, more = {}) => ({ tone, accent, ...more });
export const M = {
  spruce: of(.8, ACCENT.spruce), maple: of(.74, ACCENT.boxwood), varnish: of(.5, ACCENT.varnish), darkVarnish: of(.36, ACCENT.varnish), rosewood: of(.24, ACCENT.rosewood), boxwood: of(.72, ACCENT.boxwood), ebony: of(.06), grenadilla: of(.09), walnut: of(.34, ACCENT.rosewood), pear: of(.5, ACCENT.boxwood),
  brass: of(.7, ACCENT.brass), gold: of(.78, ACCENT.brass), copper: of(.5, ACCENT.copper), bronze: of(.52, ACCENT.brass), silver: of(.88, ACCENT.silver), nickel: of(.82, ACCENT.silver), steel: of(.76, ACCENT.silver), iron: of(.3),
  skin: of(.94, ACCENT.skin) /* of a drum */, tan: of(.8, ACCENT.tan), grizzled: of(.76, ACCENT.grizzled), leather: of(.4, ACCENT.cloth), linen: of(.6, ACCENT.calm), felt: of(.4, ACCENT.felt), hammer: of(.9, ACCENT.felt), cork: of(.66, ACCENT.boxwood), cane: of(.84, ACCENT.gut), gut: of(.9, ACCENT.gut), hair: of(.95, ACCENT.gut), ivory: of(.96, ACCENT.ivory), bone: of(.94, ACCENT.ivory), pearl: of(.98, ACCENT.silver),
  black: of(.05), lacquer: of(.08), white: of(.97), grey: of(.5), lightGrey: of(.75), paint: of(.55, ACCENT.paint) /* in the first color of each style, uFirst */, red: of(.5, ACCENT.red), silvered: of(.66, ACCENT.silvered), rubber: of(.1), plastic: of(.12), screen: of(.2, ACCENT.screen), board: of(.42, ACCENT.screen) /* a circuit board */, hollow: of(.02), wall: of(.7, ACCENT.wall), sound: of(.6, ACCENT.sound),
};
/** For a line of current or a sheet of air that is always there: it has the color of sound only while a note lasts. */
export const sounding = (m, on) => { Object.assign(m.userData, on ? M.sound : M.grey); };
/** How light lies on a soft or an old thing. The accent says its color, and this says that nothing on it shines, see supple() in styles/lib.js. */
export const SOFT = { wool: 1 /* and linen, a rope and moss */, worn: 2 /* leather and wood that hands have used for long, and skin */, hair: 3 }; // below 4, see o2 in engine.js
/** The same color in each style, but soft: soft(M.paint, 'wool') is cloth and not lacquer. */
export const soft = (m, how) => ({ ...m, accent: (m.accent ?? 0) % 32 + 32 * SOFT[how] });
/** All materials, and some of them soft: softly({ wool: ['paint'] }).paint is the felt of a hat. */
export const softly = how => ({ ...M, ...Object.fromEntries(Object.entries(how).flatMap(([s, all]) => all.map(k => [k, soft(M[k], s)]))) });
/** The same material a little lighter or darker: shade(M.brass, -.1). */
export const shade = (m, by) => ({ ...m, tone: Math.min(1, Math.max(0, m.tone + by)) });
