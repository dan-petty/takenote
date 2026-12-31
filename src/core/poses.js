// The poses of the jointed figure: how it sits or stands with an instrument, and the positions of each exercise. figure.js explains the words and the numbers.
import { SIT, joints, spot, state } from './figure.js';

/** A pose with its left and right side exchanged. */
const flip = v => v && [v[0], -(v[1] || 0), -(v[2] || 0)], other = v => (v?.to ? { ...v, ...(v.on && { on: v.on.replace(/^(left|right)/, m => (m === 'left' ? 'right' : 'left')) }), to: [-v.to[0], v.to[1], v.to[2]], ...Object.fromEntries(['elbow', 'knee', 'dir', 'palm'].filter(k => Array.isArray(v[k])).map(k => [k, [-v[k][0], v[k][1], v[k][2]]])) } : v);
export const mirror = p => ({ ...p, ...Object.fromEntries(['body', 'waist', 'chest', 'neck', 'head'].filter(k => p[k]).map(k => [k, flip(p[k])])), left: other(p.right), right: other(p.left), legLeft: other(p.legRight), legRight: other(p.legLeft), ...(p.at && { at: [-(p.at[0] || 0), p.at[1], p.at[2]] }) });

// ---- with an instrument ----
/** Where the mouth of the player is in the small models, see BODY in src/instruments/build/player.js: they were made for these points. */
const MOUTH = { sit: [0, 1.215, .125], stand: [0, 1.555, .125] };
const FLOOR = .115; // the hips of somebody who sits on the floor
const LEGS = {
  sit: { legs: { to: [.13, 0, .43], toe: 8 } }, kit: { legRight: { to: [-.14, .012, .44], toe: 2 }, legLeft: { to: [.4, 0, .5], toe: 22, knee: [.4, 0, 1] } }, /* the snare drum between the knees, a foot on each pedal */ stand: { legs: { to: [.115, 0, 0], toe: 10 } }, wide: { legs: { to: [.3, 0, .33], toe: 28, knee: [.75, 0, 1] } }, /* a cello stands between the knees */
  floor: { legLeft: { up: 119, out: 20, twist: 78, knee: 119, ankle: -8 }, legRight: { up: 123, out: -3, twist: 61, knee: 126 } }, /* the right leg lies across the left one, and the gourd of a sitar lies on the left foot, 6 cm above the floor */
};
/**
 * The pose of a player. x: the instrument, hold: how its small model lies in the hands (src/instruments/small/), how: 'sit', 'stand', 'floor' or 'walk', if the guide says so.
 * Returns { pose, by: how far the instrument moves from its place in `hold`, seat: is there a stool, az: from where one sees the hands, in degrees }.
 */
export function playing(x, hold, how) {
  const made = hold?.how === 'sit' ? 'sit' : 'stand', want = !hold?.hands ? how : how === 'walk' ? 'stand' : ['sit', 'stand', 'floor'].includes(how) ? how : made, on = want === 'sit' ? 'sit' : want === 'floor' ? 'floor' : 'stand', bench = hold?.bench || hold?.chair === false; let by = [0, (on === 'sit' ? MOUTH.sit[1] : on === 'floor' ? MOUTH.sit[1] - SIT + FLOOR + .06 : MOUTH.stand[1]) - MOUTH[made][1], 0];
  if ((bench || hold?.floor) && on !== made) return playing(x, hold, made); // a piano does not grow for a player who stands
  const wide = x.group === 'bowed' && made === 'sit' && hold.at[1] < .6, chin = /^(violin|violino-piccolo|viola|hardanger-fiddle|electric-violin|viola-d-amore)$/.test(x.id), across = /flute|piccolo/.test(x.id) && x.id !== 'pipe-and-tabor' && !/recorder/.test(x.id), keys = /^(keyboards|percussion|electronic)$/.test(x.section) && hold?.hands?.every(h => !h || h[1] < 1.02);
  const pose = { on: on === 'sit' ? 'seat' : 'floor', at: on === 'floor' ? [0, FLOOR, 0] : on === 'stand' ? [0, .886, 0] : [0, SIT, 0], ...LEGS[wide && on === 'sit' ? 'wide' : x.id === 'drum-kit' ? 'kit' : on], ...(hold?.foot && { legLeft: { to: [.13, hold.foot, .43], toe: 8 } }), ...(chin ? { neck: [4, 4, 12], head: [6, 6, 14] } : across ? { neck: [0, 3, 18], head: [4, 2, 14] } : keys ? { neck: [10], head: [8] } : { head: [4] }), both: { grip: 'relaxed', up: 10, out: 40, elbow: 20 } };
  const blown = /winds|brass/.test(x.section) && !/bagpipe/.test(x.id); if (blown) { const now = spot(state(pose), 'mouth'), to = MOUTH[made]; by = now.map((v, i) => v - to[i]); } // the head turns, and the flute goes with the lips
  /** The arm that holds: as the model says, or else with a straight wrist, with the elbow lower, and at last not at all: no arm turns further than a person can. */
  const arm = i => {
    const h = hold.hands?.[i], side = i ? 'left' : 'right', k = i ? 1 : -1; if (!h) return {}; const to = h.map((v, n) => v + by[n]), out = to[1] > 1.5 ? [k, -.3, 0] : hold.elbows?.[i] || [.7 * k, -1, -.2], low = w => out.map((v, n) => v + ([.3 * k, -1, .1][n] - v) * w), loose = { grip: 'hold', turn: x.group === 'bowed' || x.group === 'plucked' ? (i ? -55 : 50) : i ? 20 : 30 };
    const ways = [...(keys ? [0, .4].map(w => ({ to, elbow: low(w), dir: [-.16 * k, -.1, 1], palm: [0, -1, -.12], grip: x.section === 'percussion' ? 'fist' : [22, 30, 12] })) : []), ...[0, .2, .4, .6, .8].map(w => ({ to, elbow: low(w), ...loose }))]; return ways.find(a => { const s = state({ ...pose, [side]: a }); return s.off < .02 && joints(s).every(([n, v, [least, most]]) => !n.startsWith(side) || (v > least - 1 && v < most + 1)); }) || {};
  };
  return { pose: hold?.hands ? { ...pose, right: arm(0), left: arm(1) } : pose, by, seat: on === 'sit' && !bench, az: keys ? -108 : 32 };
}

// ---- the exercises of data/play/body.json ----
// Each pose follows the words under "figure" there. A person will copy it, so a change of the words needs a look at the pose.
const both = (a, more) => ({ both: { ...a, ...more } }), down = { up: 7, grip: 'relaxed' }, up3 = [0, 1, 0], low3 = [0, -1, 0];
const STAND = { at: [0, .884, 0], legs: { to: [.1, 0, 0], toe: 8 }, both: down }, stand = more => ({ ...STAND, ...more });
const LAP = { to: [.125, .588, .28], elbow: [.4, -1, -.6], dir: [-.1, -.1, 1], palm: low3, grip: 'flat' }, SEATED = { on: 'seat', legs: { to: [.12, 0, .42], toe: 6 }, both: LAP }, sit = more => ({ ...SEATED, ...more });
/** On the back: the feet flat, and the hips, the chest, the elbows and the head on the floor. */
const BESIDE = { to: [.28, .025, .1], elbow: [1, 0, 0], dir: [0, -.06, 1], palm: low3, grip: 'flat' }, BACK = { at: [0, .092, 0], body: [-90], neck: [-18], head: [6], legs: { to: [.1, 0, .36], knee: up3 }, both: BESIDE }, back = more => ({ ...BACK, ...more });
const FRONT = { at: [0, .095, 0], body: [90], neck: [-20], head: [6], legs: { ankle: -52, up: 3, out: 90 }, both: { to: [.29, .035, -.06], elbow: [1, .3, 0], dir: [0, -.06, -1], palm: up3, grip: 'relaxed' } }, front = more => ({ ...FRONT, ...more });
/** On hands and knees. */
const KNEES = { back: 0, body: [78], neck: [-2], head: [2], legs: { kneel: [.09, 0] }, both: { to: [.185, .021, .575], elbow: [.35, 0, -1], dir: [0, 0, 1], palm: low3, grip: 'flat' } }, knees = more => ({ ...KNEES, ...more });
const FORE = { to: [.17, .024, .32], elbow: [.1, -1, 0], dir: [-.12, 0, 1], palm: low3, grip: 'flat' }; // the forearms on the floor, the elbows under the shoulders
const LOOSE = { up: 14, elbow: 8, grip: 'relaxed' }, RIGHT_ANGLE = { up: 8, out: 60, twist: -6, elbow: 88, turn: 85, grip: 'flat' };
const sides = (steps, words) => [...steps, ...steps.map(([p, go, hold, w]) => [mirror(p), go, hold, words(w)])], swap = w => w.replace(/\b(left|right)\b/g, m => (m === 'left' ? 'right' : 'left'));

const ARM = { up: 80, out: -20, elbow: 22, turn: 85 }, PULL = (to, elbow, turn) => ({ on: 'left-hand', to, elbow, turn, grip: 'hold', blade: [0, .06] }), READY = { up: 35, out: 20, elbow: 60, turn: 30, grip: 'relaxed' };
/** On the right side, with the head on the hand and the elbow on the floor. */
const SIDE = { at: [0, .162, 0], body: [0, -90], waist: [0, 12], chest: [0, 14], right: { on: 'head', to: [-.098, .1, -.01], elbow: [-1, 0, .4], turn: 60, bend: 40, grip: 'flat' }, left: { to: [-.3, .04, .3], elbow: [.3, .6, .1], turn: 30, bend: 50, grip: 'flat' }, legRight: { up: 42, out: 0, knee: 80 }, legLeft: { up: 2, out: 0, knee: 4 } };
function HUG() { return { right: { on: 'chest', to: [.15, .26, .1], elbow: [-.09, -1, .09], dir: [.72, .99, -.21], palm: [-.13, 0, -1], grip: 'flat' }, left: { on: 'chest', to: [-.14, .26, .1], elbow: [.05, -1, .55], dir: [-.45, .57, -.33], palm: [.03, 0, -1], grip: 'flat' } }; }
const ACROSS = { up: 84, out: -58, elbow: 12, grip: 'relaxed', blade: [0, .05] };
function roll(up, forward) { return stand(both(down, { blade: [up, forward] })); }
function REACH() { return { up: 172, out: 10, twist: 0, elbow: 4, turn: 40, grip: 'flat' }; }
function STEP() { return { legLeft: { to: [.1, 0, .16], toe: 4 }, legRight: { to: [-.1, 0, -.1], toe: 14 }, at: [0, .872, .02] }; }
function ON_TABLE(bend, grip = 'relaxed') { return { up: 5, out: 90, twist: 0, elbow: 86, turn: 84, bend, grip }; }
function BEFORE(grip) { return { up: 22, out: 30, twist: -8, elbow: 118, turn: 0, grip }; }
function UPRIGHT(grip) { return { up: 30, out: 52, twist: 0, elbow: 122, turn: 0, grip }; }
function GRIP_SEAT() { return both({ to: [.205, .5, .0], elbow: [.4, 0, -1], dir: [0, -1, .1], palm: [-1, 0, 0], grip: 'relaxed' }); }
function ON_BELLY(z) { return { right: { on: 'waist', to: [-.05, .02, z], elbow: [-1, -.6, -.7], dir: [1, -.1, 0], palm: [0, 0, -1], grip: 'flat' }, left: { on: 'chest', to: [.05, .19, .122], elbow: [1, -.6, -.7], dir: [-1, .3, 0], palm: [0, 0, -1], grip: 'flat' } }; }
function AT_LIPS(far, y = .015) { return { on: 'head', to: [-.03, y, .11 + far], elbow: [-.5, -1, .1], dir: [.35, .75, -.1], palm: [.6, 0, -.5], grip: 'hold' }; }
const BUBBLES = { right: AT_LIPS(.045, -.035), left: { on: 'head', to: [-.026, -.08, .233], elbow: [.5, -1, .1], turn: 0, grip: 'hold' } }; // the straw goes from the lips through the right hand into the glass in the left one
function AT_CHIN(to, dir, palm, grip) { return { on: 'head', to, elbow: [Math.sign(to[0]) * .25, -1, .1], dir, palm, grip }; }
/** On the front edge of a chair. The arms reach forward: they do not push. */
const EDGE = { legs: { to: [.12, 0, .36], toe: 6 } }, LEAN = { at: [0, .64, .13], body: [32], neck: [-12], head: [-8], ...EDGE, both: { up: 72, out: 8, elbow: 32 } };
/** How a figure stands or sits that has nothing to do. */
export const WAITS = { stand: STAND, sit: SEATED };
/** What the large hand beside the figure does, in degrees. */
export const HANDS = { straight: { knuckles: 0, middle: 2, ends: 2, spread: 3, thumb: 0 }, spread: { knuckles: -6, middle: 2, ends: 2, spread: 13, thumb: 0 }, together: { knuckles: 6, middle: 8, ends: 6, spread: 0, thumb: 0 }, open: { knuckles: 6, middle: 8, ends: 6, spread: 11, thumb: 0 }, hook: { knuckles: 0, middle: 100, ends: 62, spread: 1, thumb: 0 }, fist: { knuckles: 88, middle: 112, ends: 72, spread: 0, thumb: 62 }, table: { knuckles: 86, middle: 3, ends: 2, spread: 0, thumb: 4 }, palm: { knuckles: 90, middle: 112, ends: 6, spread: 0, thumb: 0 } };
/** { steps: [[pose, seconds to get there, seconds to hold it, a word for the player], ...], with: the things that belong to it, az, pol: where one sees it from, at: the place that a label names, hand: the pose of the large hand beside it for each step }. */
export const EXERCISES = {
  'head-turns': { steps: [[sit(), 2, 1.5, 'Look straight ahead'], [sit({ neck: [2, 0, 34], head: [0, 0, 30] }), 3, 5, 'Turn to the left'], [sit(), 3, 1.5, 'Back to the middle'], [sit({ neck: [2, 0, -34], head: [0, 0, -30] }), 3, 5, 'Turn to the right']], with: ['stool'], az: 25 },
  'neck-nod': { steps: [[back(), 2, 2, 'Let go'], [back({ neck: [-22], head: [18] }), 2, 10, 'Nod a little and hold']], with: ['mat'], az: 78, pol: 80, at: 'neck' },
  'chin-back': { steps: [[sit({ neck: [20], head: [-20] }), 2, 2, 'Let the head come forward'], [sit({ neck: [-6], head: [8] }), 2, 4, 'Slide it straight back']], with: ['stool'], az: 88, pol: 82 },
  'shoulder-rolls': { steps: [[stand(), 1.5, 1, 'Let them hang'], [roll(.05, .005), 1.5, .5, 'Lift the shoulders'], [stand(), 1.5, 1, 'Let them sink'], [roll(.045, .03), 1, 0, 'Roll them forward'], [roll(0, .055), .8, 0, 'Roll them forward'], [stand(), 1, 1, 'Roll them forward'], [roll(.045, -.02), 1, 0, 'Roll them backward'], [roll(-.012, -.035), .8, 0, 'Roll them backward'], [stand(), 1, 1, 'Roll them backward']], az: 50 },
  'blade-set': { steps: [[front(both(FRONT.both, { blade: [.01, .02] })), 2, 2, 'Let go'], [front(both(FRONT.both, { blade: [-.02, -.03] })), 2, 10, 'Draw the shoulder blades together and down']], with: ['mat', 'pillow'], az: 62, pol: 58, at: 'back' },
  'band-open': { steps: [[stand(both(RIGHT_ANGLE)), 3, 1, 'Come back slowly'], [stand(both(RIGHT_ANGLE, { twist: 22, blade: [-.005, -.025] })), 2, 5, 'Move the wrists apart']], with: ['band'], az: 25 },
  'side-raise': { steps: [[stand(both({ up: 9, elbow: 8, grip: 'fist' })), 2, .5, 'Lower slowly'], [stand(both({ up: 88, out: 68, elbow: 8, grip: 'fist' })), 2, .5, 'Lift to the height of the shoulders']], with: ['tube'], az: 25 },
  'cross-arm': { steps: sides([[stand(), 2, 1.5, 'Relax'], [stand({ left: { ...ACROSS, out: -44 } }), 2, .5, 'Bring the left arm across the chest'], [stand({ left: ACROSS, right: { on: 'left-arm', to: [.055, -.24, .046], elbow: [1.08, -.42, -.08], turn: 60, grip: 'hold' } }), 2, 30, 'Pull it gently, above the elbow'], [stand({ left: { ...ACROSS, out: -44 } }), 1.5, 0, 'Let go']], swap), az: 20 },
  'back-twist': { steps: [[sit(HUG()), 2, 1.5, 'Face forward'], [sit({ ...HUG(), waist: [0, 0, 8], chest: [0, 0, 33], neck: [0, 0, 6] }), 3, 5, 'Turn to the left'], [sit(HUG()), 3, 1.5, 'Back to the middle'], [sit({ ...HUG(), waist: [0, 0, -8], chest: [0, 0, -33], neck: [0, 0, -6] }), 3, 5, 'Turn to the right']], with: ['stool'], az: 25 },
  'rock-back': { steps: [[knees(), 2, 1, 'Hands under the shoulders'], [knees({ back: -9, body: [104], waist: [-22], chest: [-17], neck: [8], head: [6] }), 2.5, 5, 'Rock forward'], [knees({ back: 50, body: [72], waist: [24], chest: [16], neck: [-12], head: [-4], both: { ...KNEES.both, to: [.185, .021, .7], elbow: [1, -.3, 0] } }), 3, 5, 'Rock back']], with: ['mat'], az: 75, pol: 74 },
  'bird-dog': { steps: sides([[knees(), 2, 2, 'Hands and knees'], [knees({ right: REACH() }), 2, 2, 'Lift the right arm'], [knees({ right: REACH(), legLeft: { up: 14, out: 180, knee: 2, ankle: -20 } }), 2.5, 15, 'Lift the left leg and hold'], [knees({ right: REACH() }), 2, 0, 'Put the leg down']], swap), with: ['mat'], az: 65, pol: 72 },
  'band-row': { steps: [[stand({ ...both({ up: 14, out: 20, twist: -4, elbow: 76, grip: 'fist' }), ...STEP() }), 2.5, 1, 'Go back slowly'], [stand({ ...both({ up: 36, out: 172, elbow: 118, grip: 'fist', blade: [-.008, -.035] }), chest: [-3], ...STEP() }), 1.5, 2, 'Pull the elbows back']], with: ['door', 'pull'], az: 62 },
  'side-bend': { steps: sides([[stand(), 2, 1, 'Stand tall'], [stand({ waist: [0, -16], chest: [0, -20], neck: [0, -8], left: { up: 160, out: 90, twist: 88, elbow: 38, grip: 'relaxed' }, right: { on: 'right-thigh', to: [-.1, -.28, .02], elbow: [-1, 0, -.36], turn: 30 } }), 2.5, 2, 'Bend to the right']], swap), az: 10 },
  plank: { steps: [[{ at: [0, .092, -.4], body: [90], waist: [-23], chest: [-20], neck: [20], legs: { up: 2, out: 90, ankle: -50 }, both: FORE }, 3, 2, 'Lie on the forearms'], [{ back: -71, body: [71], neck: [6], legs: { kneel: [.09, -.83] }, both: FORE }, 2, 30, 'Lift the hips, the knees stay down'], [{ at: [0, .276, -.462], body: [83], neck: [-1], legs: { to: [.09, .03, -1.43], heel: 72 }, both: FORE }, 2, 30, 'Lift the knees too, if this is easy']], with: ['mat'], az: 75, pol: 76 },
  'wrist-circles': { steps: [[stand(both(LOOSE)), 1.5, .5, 'Let the arms hang'], [stand(both(LOOSE, { bend: -50 })), 1, .3, 'Bend the hands toward the palms'], [stand(both(LOOSE, { bend: 50 })), 1.6, .3, 'And the other way'], [stand(both(RIGHT_ANGLE, { grip: 'relaxed' })), 1.6, .5, 'Bend the elbows'], ...[90, 45, 0, -45, -90, -135, -180, -225, -270].map(a => [stand(both(RIGHT_ANGLE, { grip: 'relaxed', bend: 38 * Math.sin(a * Math.PI / 180), side: 6 + 20 * Math.cos(a * Math.PI / 180) })), .5, 0, 'Draw slow circles']), [stand(both(RIGHT_ANGLE, { grip: 'relaxed', turn: -80 })), 1.5, .6, 'Turn the palms up'], [stand(both(RIGHT_ANGLE, { grip: 'relaxed' })), 1.5, .6, 'Turn them down']], az: 30 },
  'wrist-lower': { steps: [[sit({ right: ON_TABLE(-62) }), 3, .5, 'Lower it, and count to 3'], [sit({ right: ON_TABLE(52) }), 1.5, 1, 'Lift the hand']], with: ['stool', 'side table'], az: -40 },
  'forearm-stretch': { steps: sides([[stand(), 1.5, 1, 'Relax the arms'], [stand({ left: { ...ARM, grip: 'flat' }, right: READY }), 1.5, 1, 'Hold the left arm out'], [stand({ left: { ...ARM, bend: 74, grip: 'flat' }, right: PULL([-.084, -.033, .064], [-2.03, .53, 0], 51) }), 2, 15, 'Pull the left palm back'], [stand({ left: ARM, right: READY }), 1.5, 1, 'Let go'], [stand({ left: { ...ARM, bend: -66, grip: 'relaxed' }, right: PULL([.063, -.094, .02], [-.47, -.18, .76], 90) }), 2, 15, 'Let the hand hang, and pull it closer']], swap), az: 40 },
  'fist-spread': { steps: [[stand(both(BEFORE('fist'))), 1.2, .8, 'Make a soft fist'], [stand(both(BEFORE('flat'))), 1.2, .8, 'Spread the fingers'], [stand(both(BEFORE('flat'))), 1, .8, 'Bring them together']], hand: ['fist', 'spread', 'straight'], az: 25 },
  'tendon-glides': { steps: [['flat', 'All fingers straight'], ['hook', 'The hook'], ['fist', 'The fist'], ['flat', 'All fingers straight'], ['table', 'The table'], ['fist', 'The fingertips to the palm']].map(([g, w]) => [stand({ right: UPRIGHT(g) }), 1.2, 3, w]), hand: ['straight', 'hook', 'fist', 'straight', 'table', 'palm'], az: 25 },
  'finger-band': { steps: [[sit({ right: ON_TABLE(0, 'flat') }), 2, 1, 'Let the fingers come together slowly'], [sit({ right: ON_TABLE(0, 'flat') }), 2, 2, 'Spread the four fingers']], hand: ['together', 'open'], with: ['stool', 'side table', 'ring'], az: -40 },
  'hip-march': { steps: sides([[sit(GRIP_SEAT()), 2, 1, 'Both feet on the floor'], [sit({ ...GRIP_SEAT(), legLeft: { up: 106, out: 4, knee: 98, ankle: 0 } }), 2, 2, 'Lift the left knee']], swap), with: ['stool'], az: 50 },
  bridge: { steps: [[back(), 3, 2, 'Go down slowly'], [back({ at: [0, .285, -.043], body: [-114.5], neck: [13], head: [12] }), 2.5, 15, 'Lift the hips and breathe']], with: ['mat'], az: 78, pol: 80 },
  'side-leg-lift': { steps: [[SIDE, 2, 2, 'Lower it slowly'], [{ ...SIDE, legLeft: { up: 42, out: 90, knee: 4 } }, 2, 5, 'Lift the left leg']], with: ['mat'], az: 12, pol: 72 },
  march: { steps: sides([[stand(), .6, .2, 'Both feet down'], [{ at: [-.012, .884, 0], legRight: { to: [-.1, 0, 0], toe: 8 }, legLeft: { up: 52, out: 0, knee: 66, ankle: 0 }, right: { up: 32, out: 0, elbow: 32, grip: 'relaxed' }, left: { up: 24, out: 176, elbow: 20, grip: 'relaxed' } }, .6, .3, 'The left knee up']], swap), az: 45 },
  'sit-stand': { steps: [[{ on: 'seat', at: [0, .55, .06], ...EDGE, both: { up: 42, out: 8, elbow: 38 } }, 1.5, 1, 'Sit upright'], [LEAN, 1.5, .3, 'Lean forward a little'], [{ at: [0, .884, .35], ...EDGE, both: down }, 2, 1, 'Stand up with the legs'], [LEAN, 2, 0, 'Sit down slowly']], with: ['stool'], az: 70, pol: 76 },
  'low-breath': { steps: [[back({ ...ON_BELLY(.098) }), 5, 0, 'Out through the mouth'], [back({ ...ON_BELLY(.116), breath: [1, .15] }), 5, 0, 'In through the nose, into the belly']], with: ['mat'], az: 72, pol: 74 },
  'six-breaths': { steps: [[sit({ breath: [1, .6] }), 4, 0, 'Breathe in'], [sit(), 6, 0, 'Breathe out, longer']], with: ['stool'], az: 40, at: 'breath' },
  'straw-voice': { steps: [[sit({ right: AT_LIPS(.1) }), 2, 5, 'Hum through the straw'], [sit({ right: AT_LIPS(.1) }), 1, 3, 'Rest'], [sit(BUBBLES), 2, 5, 'Make bubbles in the water'], [sit(BUBBLES), 1, 3, 'Rest']], with: ['stool', 'straw'], az: 40, at: 'mouth' },
  'breath-trainer': { steps: [[sit({ right: AT_LIPS(.07) }), 1, 2, 'Sit upright'], [sit({ right: AT_LIPS(.07), breath: [.8, 1] }), 1.2, .8, 'Breathe in fast and fully'], [sit({ right: AT_LIPS(.07) }), 4, 0, 'Breathe out calmly']], with: ['stool', 'trainer'], az: 40, at: 'mouth' },
  'lip-trill': { steps: [[stand(), 1, 6, 'Flutter the lips'], [stand(), 1, 6, 'Close the lips and hum']], az: 30, at: 'mouth' },
  'jaw-rest': { steps: [[sit(), 1, 2, 'The tongue on the roof of the mouth'], [sit(), 1, 10, 'The teeth apart, the jaw loose']], with: ['stool'], az: 30, at: 'mouth' },
  'jaw-press': { steps: [[sit(), 1.5, 1.5, 'Sit upright'], [sit({ right: AT_CHIN([-.011, -.063, .082], [.25, 1, .12], [0, 0, -1], 'fist') }), 2, 5, 'Open the jaw against the fist'], [sit(), 1.5, 1, 'Rest'], [sit({ left: AT_CHIN([.122, -.038, .138], [-.6, .34, -.48], [-1, -.1, -.6], 'flat') }), 2, 5, 'Push to the left, against two fingers'], [sit(), 1.5, 1, 'Rest'], [sit({ right: AT_CHIN([-.122, -.038, .138], [.6, .34, -.48], [1, -.1, -.6], 'flat') }), 2, 5, 'Push to the right']], with: ['stool'], az: 30, at: 'mouth' },
};
