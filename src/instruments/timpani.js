// A set of four pedal timpani in an arc around the player, who has the viewer's place. Widths and ranges after the usual set of four: Wikipedia, "Timpani", and the tables of tonalics.com and awakenedsoulproductions.com.
import { hz, midi, pretty } from '../core/music.js';
import { mm, soon, stick, swing, kettledrum, mix } from './build/skins.js';
export const meta = { id: 'timpani', name: 'Timpani', caption: 'Four timpani, and one of them in its parts. Press a key: the pedal stretches the skin, and the skin swings. The swing is drawn much larger and slower than it is.', view: {} };
// The width of the bowl in mm. low: the note with the heel down. Seven semitones lie between the two ends of the pedal. struts: eight carry a wide bowl, and six are enough for a small one.
const SET = [{ inch: 32, d: 810, low: midi('D2') }, { inch: 29, d: 740, low: midi('F2') }, { inch: 26, d: 660, low: midi('A#2') }, { inch: 23, d: 580, struts: 6, low: midi('D3') }], OPEN = 2, RANGE = 7, REACH = .5, WIDE = .19;
/** How much tighter the skin is than at its lowest note: the pitch grows with the square root of the pull. */
const tight = semitones => 2 ** (semitones / 6), pedalAt = semitones => (tight(semitones) - 1) / (tight(RANGE) - 1);
/** Players like a skin near the middle of its range, so the drum with the nearest middle has the note. */
const drumFor = note => SET.reduce((best, s, i) => (Math.abs(note - s.low - 3.5) < Math.abs(note - SET[best].low - 3.5) ? i : best), 0);

export default k => {
  const { group, turn } = k; let a = 0; const places = SET.map(({ d }, i) => { const q = REACH + mm(d) / 2; if (i) { const p = REACH + mm(SET[i - 1].d) / 2, c = mm(SET[i - 1].d + d) / 2 + .19; a += Math.acos((p * p + q * q - c * c) / (2 * p * q)); } return { a, q }; });
  // The middle of the arc is far from the viewer, so that the pedals and the player's side show.
  const mid = a / 2, far = -Math.PI * .75, back = .62, drums = SET.map((s, i) => { const { a: b, q } = places[i], w = far + mid - b, D = kettledrum({ ...s, full: i === OPEN }), home = o => { const g = group(o); g.position.set(Math.sin(w) * q - Math.sin(far) * back, 0, Math.cos(w) * q - Math.cos(far) * back); g.rotation.y = w + Math.PI; return g; }; return { ...s, ...D, home, w }; });
  const D = drums[OPEN], go = (x, y, z) => [-Math.cos(D.w) * x - Math.sin(D.w) * z, y, Math.sin(D.w) * x - Math.cos(D.w) * z];
  const whole = d => d.home(group(d.headNode, d.hoop, d.bowl, d.frame, d.base, d.spider, d.cage, d.pedal, d.linkage, d.spring, d.gauge));

  // The mallets: 35 cm of wood with a ball of felt. The two lie on the open drum until a note comes.
  const mallet = () => stick({ long: 350, thick: 13, tip: 'felt', ball: 44 }), sticks = [mallet(), mallet()], pair = group(sticks);
  const rests = [[-.12, .02, -.5], [.02, -.01, -.35]], AIM = .7, local = (d, x, y, z) => { const c = Math.cos(d.w + Math.PI), s = Math.sin(d.w + Math.PI), h = d.home.at; return [h[0] + x * c + z * s, y, h[1] - x * s + z * c]; }; for (const d of drums) { const g = d.home(null); d.home.at = [g.position.x, g.position.z]; }
  const put = (o, d, x, y, z, yaw, tilt) => { const p = local(d, x, y, z); o.position.set(p[0], p[1], p[2]); o.rotation.set(tilt, d.w + Math.PI + yaw, 0, 'YXZ'); };
  const lay = () => sticks.forEach((o, i) => put(o, D, rests[i][0], D.H + mm(22), rests[i][1], rests[i][2], .03)); lay();

  const part = (n, note, node, explode, more) => ({ name: n, note, node, explode, ...more }), other = i => part(`${SET[i].inch} inch drum`, `It has the notes from ${pretty(SET[i].low)} to ${pretty(SET[i].low + RANGE)}.`, whole(drums[i]), [-.06, 0, .06].map(v => v * (i === 3 ? -3 : 1)));
  const parts = [
    part('Mallets', 'Sticks with a ball of soft felt. They hit the skin about a hand from the rim.', pair, go(0, 1.4, 0), { aim: pair.children[0] }),
    part('Counter hoop', 'A steel ring that presses the skin down all around.', D.home(D.hoop), go(0, 1.06, 0)),
    part('Head', 'The skin. One half goes up while the other half goes down.', D.home(D.headNode), go(0, .9, 0)),
    part('Tension rods', 'Eight rods that pull the hoop down. A small key turns each one for the fine work.', D.home(D.cage), go(0, .62, 0)),
    part('Kettle', 'A bowl of thin copper that closes the air in below the skin.', D.home(D.bowl), go(0, .62, 0)),
    part('Tuning gauge', 'Its pointer shows the note before one hears it.', D.home(D.gauge), go(-.12, .3, .36)),
    part('Frame', 'Eight struts hold the bowl by its rim, so that it can ring.', D.home(D.frame), go(0, .26, 0)),
    part('Spider', 'A star of rods that pulls all around the hoop at the same time.', D.home(D.spider), go(0, .1, 0)),
    part('Base', 'A heavy foot with two wheels. It hides the crank and the spring.', D.home(D.base), go(0, 0, 0)),
    part('Spring', 'It pulls against the skin, so the pedal stays where it is.', D.home(D.spring), go(-.1, .2, .16)),
    part('Crank', 'The rod from the pedal turns it, and it pulls the spider down.', D.home(D.linkage), go(0, .1, .46)),
    part('Pedal', 'It rocks under the foot. Toe down makes the note higher.', D.home(D.pedal), go(0, 0, .62)),
    other(0), other(1), other(3),
  ];

  let now = null, before = 0;
  const play = {
    low: SET[0].low, high: SET[3].low + RANGE, middle: midi('C3'),
    act(note, t = 0) {
      if (note == null) { now = null; before = 0; for (const d of drums) d.set(0); lay(); return; }
      const i = drumFor(note), d = drums[i], q = pedalAt(note - d.low); if (note !== now) { before = now != null && drumFor(now) === i ? pedalAt(now - d.low) : 0; now = note; }
      const h = d.R * WIDE, y = swing(t), lift = soon(t || 1e-9, .22) * .13; for (const o of drums) if (o !== d) o.set(0); d.set(mix(before, q, soon(t, .16)), -h * y);
      put(sticks[0], d, .035, d.H + mm(21) - (lift ? 0 : h) + lift, d.R * AIM, .3, -.2 - lift * .8); put(sticks[1], d, -.06, d.H + mm(21) + .15, d.R * AIM, -.3, -.3);
    },
    /** A line over the skin from the player's side to the far side. The middle rests. */
    wave(note) { const i = drumFor(note), d = drums[i]; return [{ on: i === OPEN ? 'Head' : `${d.inch} inch drum`, kind: 'string', k: 2, pts: [local(d, 0, d.H + mm(3), d.R), local(d, 0, d.H + mm(3), -d.R)], dir: [0, -1, 0], size: d.R * WIDE }]; },
    say(note) { const d = drums[drumFor(note)], n = note - d.low, f = Math.round(hz(note)); return `${d.inch} inch drum. ${n ? `The toe goes down and makes the skin ${tight(n).toFixed(1)} times as tight as for ${pretty(d.low)}, its lowest note` : 'The heel is down, and the skin is as loose as it gets'}. The two halves swing ${f} times in a second.`; },
  };
  return Object.assign(k.assembly({ id: 'timpani', name: meta.name, parts, dims: [2.5, .95, 1.6] }), { play });
};
