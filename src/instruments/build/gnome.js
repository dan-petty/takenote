// The MetroGnome: a garden gnome of turned wood who beats the time, on the box of a metronome. The same language as the players of build/player.js: one body, a round head, no more detail than a piece of a board game has.
// Units are meters for a gnome of about one meter with his hat. He looks to +z and stands on y = 0. Only his arm, the baton, the hat and the lamp move, and they only turn: no shape is built again.
import { M, shade } from '../../core/materials.js';
import { pipe, smooth } from './shapes.js';
const ARM = .27, BATON = .43, S = [-.13, .39, .03]; // the shoulder of the right arm, which is on -x
/** The place of the point of the baton for a place of core/beat.js: x to the right of the conductor, y up. The first beat falls to y = 0. */
export const tipAt = ([x, y]) => [S[0] - .47 - .27 * x, S[1] - .22 + .56 * y, S[2] + .16];
/** How high the box is, how high he is on it, and how wide both are with the way of the baton. */
export const SIZE = { box: .3, high: 1.38, left: -.83, right: .3 };
/**
 * box: false when he stands on the ground or on a podium. Returns { node, put(at, beat), light(level, sounds), moves, lamp }.
 * put(at): the place of the baton as pose() of core/beat.js gives it. light(level): how bright the lamp of the box is, 0 to 1; sounds: true when a click sounds, for then it has the color of sound. moves: what eng.stir() needs.
 */
export function gnome(kit, { box = true } = {}) {
  const { T, at, group, turn } = kit, up = new T.Vector3(0, 1, 0), wear = M.paint, skin = M.skin, white = M.hair, still = { cast: false }; // what moves casts no shadow, see eng.stir()
  const body = kit.revolve([[0, 0], [.215, 0], [.232, .025], [.222, .1], [.185, .24], [.155, .36], [.118, .43], [.06, .46], [0, .46]], {}, wear, 32), head = at(kit.ball(.142, skin, 24), 0, .545, .01);
  const beard = kit.revolve([[0, 0], [.035, .04], [.09, .13], [.135, .235], [.148, .3], [.13, .355], [.07, .385], [0, .39]], {}, white, 28); beard.scale.set(1, 1, .62); const chin = at(turn(beard, .24, 0, 0), 0, .165, .135);
  const left = group(kit.mesh(pipe(smooth([[.12, .39, .02], [.262, .3, .05], [.17, .17, .165]], 12), t => .046 - .01 * t, wear, { sides: 12 }).geometry, wear), at(kit.ball(.044, skin, 14), .165, .165, .17));
  const arm = group(kit.cyl(.047, .034, ARM, { ...wear, ...still }, 14), kit.ball(.047, { ...wear, ...still }, 14)), stick = group(kit.ball(.045, { ...skin, ...still }, 14), kit.cyl(.012, .007, BATON, { ...M.white, ...still }, 8), at(kit.ball(.02, { ...M.cork, ...still }, 10), 0, .045, 0));
  // The hat sits low on the head, leans to his left and back, and nods with the baton.
  const hat = at(group(kit.mesh(pipe(smooth([[0, 0, 0], [0, .1, 0], [.01, .22, -.01], [.05, .34, -.03], [.115, .43, -.045]], 14), t => .178 * (1 - t) ** .85 + .014, M.varnish, { sides: 24 }).geometry, { ...M.varnish, ...still })), 0, .588, .004);
  const man = group(body, head, chin, left, arm, stick, hat), lamp = box && at(turn(kit.cyl(.075, .075, .02, { ...M.white, tone: .12, ...still }, 32), Math.PI / 2, 0, 0), 0, .15, .191);
  const wood = box && group(kit.extrude([[-.31, 0], [.31, 0], [.31, .04], [.295, .04], [.255, .265], [.28, .265], [.28, SIZE.box], [-.28, SIZE.box], [-.28, .265], [-.255, .265], [-.295, .04], [-.31, .04]], .38, M.walnut), lamp), node = group(wood, at(man, 0, box ? SIZE.box : 0, 0));
  const from = new T.Vector3(...S), to = new T.Vector3(), way = new T.Vector3(), out = new T.Vector3(); arm.position.copy(from);
  return {
    node, lamp, moves: [arm, stick, hat],
    put(place) {
      to.set(...tipAt(place)); way.subVectors(to, from); const d = Math.min(way.length(), (ARM + BATON) * .999), a = (ARM ** 2 - BATON ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ARM ** 2 - a * a)); way.normalize(); out.set(0, -.35, 1); out.addScaledVector(way, -out.dot(way)).normalize(); // the hand stays before the body
      stick.position.copy(from).addScaledVector(way, a).addScaledVector(out, h); arm.quaternion.setFromUnitVectors(up, out.subVectors(stick.position, from).normalize()); to.copy(from).addScaledVector(way, d); stick.quaternion.setFromUnitVectors(up, out.subVectors(to, stick.position).normalize());
      hat.rotation.set(-.1 - .09 * (place[1] - .4), 0, .05 * place[0]);
    },
    light(level, sounds) { lamp.traverse(m => Object.assign(m.userData, { tone: .12 + .88 * level, sound: sounds ? level : 0 })); },
  };
}
