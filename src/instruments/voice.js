// The human voice: a slice through the middle of a man's head and neck, and beside it the larynx, about three times as large.
// The outlines follow the section in Gray's Anatomy (1918), plate 994, set to the size at which the way from the folds to the lips measures 169 mm, the average of men. Its picture points are kept here: x to the front, y down.
// The larynx: folds of 20 to 22 mm (men: 17.5 to 25), windpipe 20 mm wide inside with rings 4 mm high, signet ring 6 mm high in front (5 to 7) and 22 at the back (20 to 30). Its other sizes are estimates, and its shapes follow plates 953 to 958. The folds swing wider here than they do, so that one can see it. How far tongue, jaw and lips move for each vowel is drawn after descriptions, not measured.
import * as T from 'three';
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { skin, smooth } from './build/shapes.js';
export const meta = {
  id: 'voice', name: 'The human voice',
  caption: 'Two small folds make the tone. Tongue, jaw and lips make a vowel of it. Play a scale: the vowel changes with the note.',
  view: { az: .62 },
};

const mm = v => v / 1000, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = u => { const v = clamp(u); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t;
const LOW = midi('C3'), HIGH = midi('C5'), SLOW = 100, BASE = 24, px = ([x, y]) => [(x - 245) * .3, (655 - y) * .3 + BASE + 104];

/** Points on a smooth curve through points [x, y]. A point with a 1 at its end is a corner. shut: the curve comes back to its start. */
function curve(pts, shut = false, per = 6) {
  const P = pts.flatMap(([x, y, c]) => (c ? [[x, y], [x, y]] : [[x, y]])), n = P.length, at = i => (shut ? P[(i + n) % n] : P[Math.min(n - 1, Math.max(0, i))]), out = [];
  for (let i = 0; i < (shut ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), m = b[0] === c[0] && b[1] === c[1] ? 1 : per; for (let j = 0; j < m; j++) { const t = j / m, u = t * t, v = u * t; out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); } }
  if (!shut) out.push(at(n - 1)); return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-6);
}
/** A flat piece with the outline pts, from z0 to z1. set(pts) gives it another outline with the same number of points. */
function slice(pts, z0, z1, hint) {
  const n = pts.length, tri = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(...p)), []).map(([a, b, c]) => ((pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0]) > 0 ? [a, b, c] : [a, c, b]));
  const ccw = pts.reduce((s, [x, y], i) => { const q = pts[(i + 1) % n]; return s + x * q[1] - y * q[0]; }, 0) > 0, pos = new Float32Array((tri.length * 6 + n * 6) * 3), nor = new Float32Array(pos.length), g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); const m = new T.Mesh(g, null); Object.assign(m.userData, hint);
  m.set = q => {
    let o = 0; const put = (p, z, x, y, w) => { pos[o] = p[0]; pos[o + 1] = p[1]; pos[o + 2] = z; nor[o] = x; nor[o + 1] = y; nor[o + 2] = w; o += 3; };
    for (const [a, b, c] of tri) { put(q[a], z1, 0, 0, 1); put(q[b], z1, 0, 0, 1); put(q[c], z1, 0, 0, 1); put(q[a], z0, 0, 0, -1); put(q[c], z0, 0, 0, -1); put(q[b], z0, 0, 0, -1); }
    for (let i = 0; i < n; i++) { const a = q[ccw ? i : (i + 1) % n], b = q[ccw ? (i + 1) % n : i], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; put(a, z0, x / l, y / l, 0); put(b, z0, x / l, y / l, 0); put(b, z1, x / l, y / l, 0); put(a, z0, x / l, y / l, 0); put(b, z1, x / l, y / l, 0); put(a, z1, x / l, y / l, 0); }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.boundingSphere = g.boundingBox = null;
  };
  m.set(pts); return m;
}

// jaw: how far the lower jaw turns down. up, low: how far the lips move, beyond what the jaw does. tongue: its back and top, from the epiglottis to below the tip. tip: how far the epiglottis leans back. bands: the two lowest tones that the tube favors (Csound manual, appendix D, tenor).
const VOWELS = {
  ee: { jaw: .03, up: [-5, -5], low: [-4, 0], tip: -.09, bands: [290, 1870], tongue: [[286, 524], [290, 490], [294, 450], [302, 405], [318, 362], [345, 327], [385, 322], [420, 328], [444, 352], [454, 378], [447, 396]], say: 'The tongue is high and far in front.' },
  eh: { jaw: .1, up: [-3, -5], low: [0, 0], tip: -.05, bands: [400, 1700], tongue: [[276, 524], [274, 490], [276, 450], [284, 410], [304, 376], [340, 354], [382, 350], [414, 365], [434, 388], [446, 410], [438, 426]], say: 'The tongue lies in front, and the jaw is half open.' },
  ah: { jaw: .17, up: [0, -6], low: [0, 0], tip: .1, bands: [650, 1080], tongue: [[258, 526], [245, 494], [241, 456], [247, 418], [268, 392], [306, 383], [348, 393], [385, 412], [412, 434], [428, 454], [422, 470]], say: 'The jaw is low, and the tongue goes down and back.' },
  oh: { jaw: .11, up: [10, 0], low: [11, -9], tip: .04, bands: [400, 800], tongue: [[260, 524], [246, 480], [243, 432], [250, 390], [272, 364], [305, 352], [345, 362], [388, 384], [420, 404], [438, 424], [431, 438]], say: 'The back of the tongue goes up, and the lips are round.' },
  oo: { jaw: .04, up: [17, 4], low: [15, -7], tip: -.02, bands: [350, 600], tongue: [[274, 524], [268, 490], [262, 450], [256, 404], [267, 363], [297, 343], [338, 344], [384, 366], [422, 390], [443, 410], [437, 424]], say: 'The back of the tongue is high, and the lips leave only a small round hole.' },
};
const REST = { jaw: 0, up: [0, 0], low: [0, -20], tip: 0, raise: 0, tongue: [[266, 522], [250, 490], [246, 450], [252, 408], [275, 368], [315, 342], [365, 335], [415, 344], [448, 362], [462, 384], [453, 400]] };
/** The vowel of a key: the scale goes through all of them and back. */
const vowelOf = n => ['oo', 'oo', 'oh', 'oh', 'ah', 'eh', 'eh', 'ee', 'ee', 'eh', 'eh', 'ah'][n % 12];
/** Where a point of the lower jaw goes when the jaw turns down by the angle a. The skin of the neck follows less and less. */
const drop = ([x, y], a) => { const w = soft((x - 300) / 120) * (1 - soft((y - 575) / 120)); return [x - (y - 300) * a * w, y + (x - 100) * a * w]; };

// The outlines at a position p of the mouth.
const tongueOf = p => px2(curve([...[[440, 530], [400, 536], [350, 536], [305, 545]].map(q => drop(q, p.jaw)), ...p.tongue, ...[[442, 425], [440, 465], [442, 505]].map(q => drop(q, p.jaw))], true, 5)), px2 = list => list.map(px);
const chin = [[503, 452], [512, 474], [515, 500], [507, 532], [488, 558], [455, 574], [420, 580], [396, 593], [383, 620], [376, 660], [368, 710], [360, 780], [354, 860], [352, 930], [356, 1002]], floor = [[314, 1002, 1], [316, 900], [322, 820], [330, 750], [337, 690], [343, 650], [340, 622], [325, 596], [306, 572], [300, 552], [318, 546], [350, 540], [400, 540], [440, 532], [446, 500], [445, 450], [452, 428], [470, 424], [487, 428]];
const upperLip = [[490, 262], [503, 256], [512, 268], [506, 290], [509, 312], [517, 334], [515, 352], [504, 362], [493, 358], [488, 338], [489, 300]], lowerLip = [[487, 456], [482, 424], [484, 398], [497, 384], [513, 387], [522, 402], [516, 424], [505, 440], [502, 456]];
const upper = p => upperLip.map(([x, y]) => { const w = soft((y - 275) / 50); return [x + p.up[0] * w, y + p.up[1] * w]; }), lower = p => lowerLip.map(q => { const [x, y] = drop(q, p.jaw), w = 1 - soft((q[1] - 402) / 50); return [x + p.low[0] * w, y + p.low[1] * w]; });
/** Where one looks out through the open mouth. Its corner lies behind the front of the lips, and closed lips leave no opening. */
const corner = p => { const y0 = upper(p)[7][1], g = Math.max(0, lower(p)[3][1] - y0), u = clamp(g / 22), low = drop([480, 418], p.jaw)[1]; return curve([[lerp(496, 483, u), 366], [lerp(496, 474 - g * .16 + p.up[0] * .4, u), (366 + low) / 2], [lerp(496, 482, u), low]], false, 4); };
const crown = [[-30, 1002, 1], [-14, 900], [0, 800], [8, 700], [12, 600], [14, 500], [10, 420], [-8, 350], [-45, 270], [-90, 170], [-124, 70], [-134, -20], [-116, -105], [-68, -170], [12, -212], [112, -230], [215, -226], [310, -204], [395, -160], [450, -98], [478, -30], [488, 25], [492, 62], [482, 92], [492, 116], [516, 146], [541, 182], [562, 208], [571, 226], [567, 238], [556, 241, 1]];
const airway = [[550, 228], [538, 200], [515, 165], [488, 138], [450, 126], [400, 124], [350, 134], [315, 148], [302, 168], [297, 195], [284, 215], [264, 232], [248, 252], [238, 280], [232, 320], [230, 370], [230, 430], [231, 500], [231, 560], [232, 620], [230, 680], [228, 760], [224, 860], [222, 1002, 1]];

export default k => {
  const { group, at, cyl, slab } = k, real = (...o) => { const g = group(...o); g.scale.setScalar(.001); return g; };
  const flesh = M.skin, wet = { ...M.skin, tone: .6 }, tongueRed = { ...M.copper, tone: .72 }, dark = M.black, bone = M.bone, gristle = { ...M.cane, tone: .9 }, shape = (pts, z0, z1, hint, per = 5) => slice(px2(curve(pts, true, per)), z0, z1, hint);
  const moving = []; /** A piece that changes with the vowel. of(p): its outline at a position of the mouth. */
  const morph = (of, z0, z1, hint) => { const rest = of(REST), m = slice(rest, z0, z1, hint), aims = Object.fromEntries(Object.entries(VOWELS).map(([v, p]) => [v, of({ raise: 1, ...p })])), now = rest.map(p => [...p]), from = rest.map(p => [...p]); moving.push({ m, rest, aims, now, from, aim: rest }); return m; };

  // The other half of the head closes the picture behind. The slice in front of it has room for the parts.
  const silhouette = p => px2([...curve(crown), ...curve([[546, 243], [515, 250], ...upper(p).slice(2, 8)]), [495, 356], ...corner(p), ...curve([...lower(p).slice(3), ...chin.map(q => drop(q, p.jaw))])]);
  const skull = [[486, 122], [466, 92], [472, 40], [462, -28], [436, -90], [384, -144], [302, -185], [212, -205], [114, -208], [22, -191], [-54, -150], [-98, -94], [-113, -18], [-104, 65], [-72, 150], [-30, 215], [30, 262], [90, 290], [130, 300, 1], [128, 280, 1], [92, 268], [40, 244], [-14, 196], [-52, 138], [-80, 58], [-92, -18], [-79, -85], [-40, -134], [30, -171], [115, -187], [210, -184], [292, -165], [366, -127], [414, -78], [438, -20], [442, 45], [420, 90], [370, 100], [320, 102], [285, 114], [262, 135], [240, 140], [222, 160], [195, 220], [172, 285], [160, 318, 1], [180, 318, 1], [205, 270], [238, 228], [262, 216], [282, 200], [290, 160], [310, 134], [350, 118], [400, 108], [450, 111], [478, 122]];
  // What fills the skull and the neck behind the throat is drawn flat and quiet, as on an old plate: brain, spinal cord, two hollows in the bone.
  const nerve = { ...M.skin, tone: .8 }, groove = (pts, w = 1.1) => { const c = curve(pts, false, 4), side = q => c.map(([x, y], i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - q * (b[1] - a[1]) / l, y + q * (b[0] - a[0]) / l]; }); return slice(px2([...side(w), ...side(-w).reverse()]), .2, .9, shade(M.skin, -.42)); };
  const brain = group(shape([[132, 284], [92, 268], [40, 244], [-14, 196], [-52, 138], [-80, 58], [-92, -18], [-79, -85], [-40, -134], [30, -171], [115, -187], [210, -184], [292, -165], [366, -127], [414, -78], [438, -20], [442, 45], [420, 90], [370, 100], [320, 102], [285, 114], [262, 135], [240, 140], [222, 160], [195, 220], [172, 285], [160, 316], [157, 380], [158, 480], [158, 600], [155, 700], [147, 800], [138, 900], [130, 1002, 1], [90, 1002, 1], [98, 900], [104, 800], [108, 700], [110, 600], [110, 480], [112, 380], [120, 316]], -6, .3, shade(M.skin, -.3)),
    shape([[428, 30], [425, -22], [402, -74], [357, -117], [288, -152], [210, -171], [116, -174], [35, -158], [-29, -123], [-66, -80], [-79, -18], [-69, 48], [-46, 102], [-12, 118], [32, 102], [78, 76], [112, 58], [150, 54], [190, 68], [226, 88], [252, 98], [285, 88], [330, 84], [385, 82], [416, 66]], -6, .6, nerve), shape([[-34, 134], [10, 122], [58, 104], [100, 92], [128, 104], [140, 134], [130, 172], [98, 204], [52, 216], [10, 200], [-22, 170]], -6, .7, nerve),
    shape([[158, 70], [206, 82], [224, 106], [218, 140], [198, 176], [182, 220], [164, 270], [152, 320], [146, 380], [147, 500], [146, 600], [143, 700], [137, 800], [129, 900], [120, 1002, 1], [98, 1002, 1], [107, 900], [113, 800], [117, 700], [119, 600], [120, 500], [121, 380], [126, 316], [136, 250], [146, 200], [152, 160], [148, 110]], -6, .8, shade(nerve, .1)),
    shape([[306, 48], [320, 14], [300, -18], [256, -38], [200, -44], [146, -36], [106, -10], [96, 24], [104, 34], [114, 24], [126, 0], [156, -18], [200, -26], [250, -20], [284, -4], [298, 18], [294, 42]], -6, .9, shade(nerve, .14)), shape([[150, 34], [180, 12], [222, 14], [240, 36], [222, 54], [180, 54]], -6, .9, shade(nerve, .06)),
    [[[338, 62], [348, 10], [322, -46], [262, -74], [196, -80], [128, -70], [80, -36], [64, 6]], [[384, 56], [390, 14], [372, -32]], [[406, -14], [396, -50]], [[340, -76], [350, -106]], [[288, -92], [298, -138]], [[238, -98], [232, -156]], [[174, -102], [158, -160]], [[110, -90], [82, -142]], [[56, -52], [14, -112]], [[50, 14], [10, -28], [-34, -56]], [[70, 48], [24, 34], [-18, 46], [-58, 28]], [[124, 132], [86, 118], [40, 124]], [[122, 142], [78, 144], [4, 150]], [[122, 152], [86, 170], [38, 190]], [[126, 160], [104, 184], [82, 200]]].map(q => groove(q)));
  const hollow = p => px2([...curve(airway), [314, 1002], [322, 820], [337, 690], [343, 650], [340, 622], [306, 572], [330, 540], ...[[440, 530], [450, 440]].map(q => drop(q, p.jaw)), ...corner(p).reverse(), [486, 300], [500, 260]]);
  const foot = group(at(slab(452, BASE - 5, 152, 20, M.walnut), 80, 0, -8), at(slab(444, 5, 144, 16, shade(M.walnut, .08)), 80, BASE - 5, -8)), post = group(at(cyl(6, 6, 7, M.brass, 24), 196, BASE, -10), at(cyl(43, 43, 5, M.brass, 48), 196, BASE + 7, -10));
  const head = group(morph(silhouette, -54, -25, flesh), morph(hollow, -25.6, -24.6, dark), slice(px2([...curve(crown), ...curve(airway)]), -25, 0, flesh), brain, shape(skull, -8, .9, bone), shape([[453, 50], [448, 12], [449, -18], [456, -20], [463, 18], [467, 58], [462, 74]], -8, 1.3, shade(wet, -.2)), shape([[257, 160], [272, 148], [284, 158], [274, 190], [256, 198], [247, 182]], -8, 1.3, shade(wet, -.2)), foot, post);

  const nose = group(slice(px2(curve([[546, 232], [538, 200], [515, 165], [488, 138], [450, 126], [400, 124], [350, 134], [315, 148], [302, 168], [297, 195], [284, 215], [264, 232], [256, 262, 1], [262, 292, 1], [300, 310], [355, 291], [400, 282], [440, 278], [470, 271], [502, 256]].map(([x, y]) => [390 + (x - 390) * .985, 215 + (y - 215) * .98, x < 264 ? 1 : 0]), true, 4)), -24.5, -20, wet),
    shape([[300, 288], [340, 264], [400, 251], [452, 238], [480, 232], [474, 250], [420, 270], [350, 284]], -20, -7, shade(wet, .16)), shape([[318, 237], [370, 207], [428, 186], [456, 190], [432, 212], [372, 233], [332, 250]], -20, -9, shade(wet, .16)), shape([[326, 182], [360, 166], [396, 160], [386, 178], [346, 199]], -20, -12, shade(wet, .16)));
  const roof = group(slice(px2(curve([[487, 264], [470, 272], [440, 279], [400, 283], [355, 292], [318, 302], [298, 312, 1], [296, 330, 1], [318, 327], [350, 318], [395, 312], [428, 320], [448, 332], [458, 346], [484, 352, 1], [488, 330], [489, 300]], true, 5)), -25, 0, wet), shape([[483, 284], [455, 288], [410, 291], [360, 300], [325, 309], [322, 318], [360, 309], [400, 303], [432, 310], [452, 322], [462, 334], [480, 338]], -8, .9, bone));
  const velumRest = [[300, 310], [278, 318], [258, 335], [243, 358], [234, 382], [236, 398], [248, 396], [262, 372], [280, 345], [298, 331]], velumUp = [[300, 310], [280, 302], [258, 294], [240, 292], [232, 304], [231, 326], [240, 342], [256, 344], [278, 338], [298, 331]], velum = group(morph(p => px2(curve(velumRest.map(([x, y], i) => [lerp(x, velumUp[i][0], p.raise), lerp(y, velumUp[i][1], p.raise)]), true, 5)), -25, .4, tongueRed));
  const lips = group(morph(p => px2(curve(upper(p), true, 4)), -26, .6, tongueRed), morph(p => px2(curve(lower(p), true, 4)), -26, .6, tongueRed));
  const teeth = group(shape([[466, 298], [474, 300], [481, 338], [488, 372], [484, 380], [474, 370], [464, 342]], -10, 1.4, M.white, 4), morph(p => px2(curve([[467, 388], [476, 402], [477, 430], [470, 466], [462, 468], [458, 436], [456, 410]].map(q => drop(q, p.jaw)), true, 4)), -10, 1.4, M.white));
  // The fan of fibers that moves the tongue is drawn as fine lines from the chin to its surface.
  const fiber = i => p => { const a = drop([436, 512], p.jaw), t = p.tongue, u = 1 + i * 1.25, j = Math.floor(u), e = [0, 1].map(q => lerp(t[j][q], t[Math.min(10, j + 1)][q], u - j)), at = s => { const b = [0, 1].map(q => lerp(a[q], e[q], s)); return [b[0] + (1 - s) * s * (26 - 7 * i), b[1] - (1 - s) * s * 10 * (i - 2)]; }, side = [.18, .4, .62, .84].map(at); return px2([...side.map(([x, y]) => [x - 1, y - 1.2]), ...side.reverse().map(([x, y]) => [x + 1, y + 1.2])]); };
  const tongue = group(morph(tongueOf, -25, .4, tongueRed), Array.from({ length: 7 }, (_, i) => morph(fiber(i), .2, .9, shade(tongueRed, -.24))));
  const jaw = group(morph(p => px2([...curve(chin.map(q => drop(q, p.jaw))), ...curve(floor.map(q => [...drop(q, p.jaw), q[2]]))]), -25.6, 0, flesh), morph(p => px2(curve([[449, 442], [476, 440], [486, 470], [490, 518], [478, 547], [456, 549], [445, 524], [446, 480]].map(q => drop(q, p.jaw)), true, 5)), -10, .9, bone), morph(p => px2(curve([[326, 540], [350, 546], [356, 562], [346, 572], [330, 560]].map(q => drop(q, p.jaw)), true, 5)), -10, .9, bone));

  const throat = group(slice(px2([...curve([[262, 233], [248, 252], [238, 280], [232, 320], [230, 370], [230, 430], [231, 500], [231, 560], [232, 620], [230, 680], [228, 760], [224, 860], [222, 1002]].map(([x, y]) => [x + 1.4, y])), ...curve([[212, 1002], [214, 860], [218, 760], [220, 680], [222, 620], [221, 560], [221, 500], [220, 430], [220, 370], [222, 318], [228, 276], [239, 246], [255, 222]])]), -25, 1, wet), slice(px2(curve([[250, 262], [276, 300], [288, 340], [284, 400], [290, 470], [300, 540], [268, 570], [246, 640, 1], [236, 640, 1], [233, 560], [232, 430], [234, 330]], true, 4)), -24.5, -19, shade(wet, -.12)));
  const vertebra = (x0, x1, y, h, lean) => shape([[x0, y + 2 + lean, 1], [(x0 + x1) / 2, y + 5 + lean / 2], [x1, y, 1], [x1 - 3, y + h / 2], [x1, y + h - lean, 1], [(x0 + x1) / 2, y + h - 5], [x0, y + h, 1], [x0 + 3, y + h / 2]], -10, 1, bone), disc = (x0, x1, y, h) => shape([[x0, y + h / 2], [(x0 + x1) / 2, y], [x1, y + h / 2], [(x0 + x1) / 2, y + h]], -10, .6, gristle, 4);
  const spine = group(shape([[168, 352], [184, 338], [196, 358], [198, 400], [204, 440], [211, 478, 1], [186, 474], [163, 480, 1], [160, 420], [158, 380]], -10, 1, bone), shape([[205, 340], [214, 356], [212, 376], [203, 372], [200, 354]], -10, 1, bone, 4), [[163, 211, 502, 52], [163, 212, 580, 48], [160, 211, 654, 47], [156, 209, 726, 48], [151, 207, 800, 48], [145, 205, 874, 52], [138, 202, 952, 50]].map(([a, b, y, h]) => vertebra(a, b, y, h, 3)), [[163, 212, 482, 20], [163, 212, 555, 24], [161, 211, 629, 24], [158, 210, 702, 23], [153, 208, 775, 24], [148, 206, 849, 24], [141, 203, 927, 24]].map(q => disc(...q)),
    // The spines at the back of the bones, and the arches that join them to the bodies around the spinal cord.
    [[404, 38, 1.5], [524, 68, 1], [602, 68, 1], [676, 62, 1], [746, 46, 1.1], [820, 20, 1.2], [896, 8, 1.2]].flatMap(([y, x, h]) => [shape([[107, y], [x + 22, y + 9 * h], [x + 4, y + 15 * h], [x, y + 25 * h], [x + 9, y + 31 * h], [x + 26, y + 28 * h], [107, y + 22 * h]], -10, 1, bone, 4), slice(px2([[96, y + 4], [168, y - 6], [168, y + 12], [96, y + 18]]), -10, -7, shade(bone, -.1))]), shape([[108, 346], [98, 340], [88, 350], [92, 364], [106, 362]], -10, 1, bone, 4));

  const leaf = [[258, 527], [270, 538], [290, 556], [318, 582], [342, 606], [341, 618], [322, 606], [298, 586], [276, 562], [258, 538]], valve = group(morph(p => { const c = Math.cos(p.tip), s = Math.sin(p.tip); return px2(curve(leaf.map(([x, y]) => [341 + (x - 341) * c + (y - 612) * s, 612 + (y - 612) * c - (x - 341) * s]), true, 5)); }, -18, 1.4, gristle));
  const small = group(slice(px2(curve([[254, 560], [272, 572], [300, 596], [326, 616], [341, 634], [339, 668], [331, 712], [325, 746], [246, 746, 1], [247, 700], [246, 660], [248, 610]], true, 4)), -24.5, -15, wet), shape([[252, 626], [290, 628], [336, 638], [338, 646], [300, 642], [254, 640]], -15, -5, shade(wet, .14)), shape([[250, 650], [296, 652], [340, 660], [339, 668], [296, 667], [250, 662]], -15, .6, M.pearl), shape([[247, 622], [256, 634], [257, 654], [247, 660], [239, 648], [239, 632]], -15, .8, gristle), shape([[233, 672], [246, 668], [252, 700], [250, 744], [238, 744], [232, 710]], -15, .8, gristle), shape([[322, 727], [332, 727], [330, 752], [320, 752]], -15, .8, gristle), shape([[351, 596], [360, 604], [357, 642], [347, 684], [339, 678], [345, 640]], -15, .8, gristle));

  // The windpipe: half a tube, so one sees into it. Its rings are open at the back, toward the gullet.
  const axis = smooth([[288, 748], [283, 820], [276, 900], [269, 1002]].map(p => [...px(p), 0]), 60), half = (a, b, from, to, r0, r1, hint) => { const n = 16, rows = []; for (let i = a; i <= b; i++) { const c = axis[i]; rows.push([...Array.from({ length: n + 1 }, (_, j) => [r1, from + (to - from) * j / n]), ...Array.from({ length: n + 1 }, (_, j) => [r0, to + (from - to) * j / n])].map(([r, w]) => [c.x + r * Math.cos(w), c.y, c.z - r * Math.sin(w)])); } return skin(rows, hint, { around: true, ends: true }); };
  const windpipe = group(half(0, 60, 0, Math.PI, 10.6, 11.6, wet), Array.from({ length: 9 }, (_, i) => half(2 + i * 6.5 | 0, 5 + i * 6.5 | 0, .02, 2.45, 10, 12.4, gristle)));

  // The large larynx, measured in real millimeters and then drawn 3.2 times as large. x to the front, y up, z = 0 in the middle, y = 0 at the folds. The half of the shield and of the lid toward the viewer is cut away.
  const S = 3.2, large = (...o) => { const g = group(...o); g.scale.setScalar(S); return at(g, 206, BASE + 130, -10); }, bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
  // One wing of the shield, from the edge in front (u = 0) to the border at the back (u = 1), where it grows into an upper and a lower horn. The lower horn bends inward to the side of the ring.
  const HINGE = [-10.4, -19], wingZ = u => 20.5 * (1 - (1 - u) ** 1.5), wing = skin([0, .03, .07, .12, .17, .22, .28, .36, .46, .56, .66, .75, .81, .85, .87, .89, .91, .93, .95, .97, .985, 1].map(u => {
    const dx = -33, dz = -30.75 * Math.sqrt(1 - u), l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, thick = 1.2 + .5 * u, y0 = -9 - 2.6 * soft(u / .32) + 3.4 * soft((u - .42) / .36) - 11.6 * soft((u - .85) / .09), y1 = 8 + 12 * soft(u / .25) - 5 * soft((u - .25) / .55) + 21 * soft((u - .83) / .1) - 1.5 * soft((u - .96) / .04);
    const side = q => [[0, .3], [.5, .85], [1.4, 1], ...[.2, .4, .6, .8].map(v => [lerp(1.4, y1 - y0 - 1.4, v), 1]), [y1 - y0 - 1.4, 1], [y1 - y0 - .5, .85], [y1 - y0, .3]].map(([h, w]) => { const y = y0 + h, up = Math.max(0, y - 14) / 22, low = Math.max(0, -9 - y) / 10; return [18 - 33 * u + q * nx * thick * w - 4 * up * up + 3.4 * low, y, -wingZ(u) + q * nz * thick * w + 3.6 * up * up + 5.4 * low ** 1.4]; });
    return [...side(1), ...side(-1).reverse()];
  }), gristle, { around: true, ends: true });
  // The lid: a leaf that grows from the inside of the shield and stands up behind the tongue.
  const lid = skin(Array.from({ length: 17 }, (_, i) => { const v = i / 16, w = 1.4 + 8.2 * soft(v / .62) * (1 - soft((v - .7) / .3) ** 2.2), x = 14.6 - 3.2 * v - 5.5 * v * v + 1.2 * Math.sin(3.4 * v), y = 3 + 34 * v, row = Array.from({ length: 7 }, (_, j) => [x - 3.2 * (j / 6) ** 2 * w / 9, y, -w * j / 6]); return [...row, ...row.map(([a, b, c], j) => [a - (j === 6 ? .5 : 1.5), b, c]).reverse()]; }), gristle, { around: true, ends: true, flip: true });
  const tilted = o => { const g = group(at(o, -HINGE[0], -HINGE[1], 0)); g.position.set(HINGE[0], HINGE[1], 0); return g; }, tilting = [tilted(wing), tilted(lid)], [shield, leafLarge] = tilting.map(o => large(o));
  // The ring is low in front and high at the back, like a signet ring. A small seat on each side meets the lower horn of the shield.
  const rim = c => -12.5 + 13 * soft((.5 - c / 2 - .1) / .72), ringNode = skin(Array.from({ length: 73 }, (_, i) => { const a = i / 72 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), b = (1 - c) / 2, y1 = rim(c), y0 = -18.5 - 3 * b * b, seat = 1.2 * bump(Math.acos(c), 2.05, .2), out = 3 + 1.4 * b, on = (r, y) => [-3 + (10 + r) * c, y, (9.9 + r) * s]; return [on(0, y0 + .9), on(0, lerp(y0, y1, .5)), on(0, y1 - .9), on(.9, y1), on(out - .9, y1), on(out, y1 - 1), on(out - .2, lerp(y0, y1, .5)), on(out + seat * .7, y0 + 3.6), on(out + seat, y0 + 2), on(out - .8, y0), on(.8, y0)]; }), gristle, { around: true }), ring = large(ringNode);
  // The stand holds the first rings of the windpipe.
  const collar = (y, h, r0, r1, open, hint) => skin(Array.from({ length: 41 }, (_, i) => { const a = (Math.PI - open) * (i / 20 - 1), c = Math.cos(a), s = Math.sin(a), on = (r, v) => [-3 + r * c, v, r * s]; return [on(r0, y), on(r0, y + h), on(r1 - .5, y + h), on(r1, y + h - .7), on(r1, y + .7), on(r1 - .5, y)]; }), hint, { around: true, ends: open > 0 });
  head.add(large(collar(-37, 18.4, 10.2, 11.3, 0, wet), [-25.6, -31, -36.4].map(y => collar(y, 3.9, 10.8, 12.7, .75, gristle))));
  // The two rockers: a pyramid with one corner to the front, where the fold ends, one to the outside for the muscles, and a tip that bends to the back. They turn on the ring and bring the folds together.
  const PIVOT = [-11.6, .4, 6.6], TIP = [7.4, -5.8], WIDE = .5, rocker = s => {
    const rows = [[0, 7, -5.6, -4.6, -3.6, -3, 5.8], [1.3, 7.4, -5.8, -5, -3.9, -3.2, 5.6], [2.7, 4.4, -4.8, -5, -3.9, -2.8, 3.8], [4.6, 2.4, -4, -4.9, -3.7, -2.5, 2.3], [7.2, 1, -3.3, -4.8, -3.5, -2.5, 1], [10, -.6, -2.8, -5, -3.3, -3, -.2], [12.4, -2.6, -2.9, -5.6, -3.6, -4, -1.4], [13.9, -4, -3.3, -5.7, -3.8, -4.7, -2.5], [14.4, -4.7, -3.5, -5.2, -3.7, -4.9, -3.2]];
    return at(skin(Array.from({ length: 25 }, (_, i) => { const u = i / 24 * 8, j = Math.min(7, Math.floor(u)), f = soft(u - j) * .4 + (u - j) * .6, [y, ax, az, bx, bz, cx, cz] = rows[j].map((v, q) => lerp(v, rows[j + 1][q], f)); return curve([[ax, az * s], [cx, cz * s], [bx, bz * s]], true, 6).map(([x, z]) => [x, y, z]); }), gristle, { around: true, ends: true, flip: s < 0 }), PIVOT[0], PIVOT[1], PIVOT[2] * s);
  }, rockers = [1, -1].map(rocker), hinges = large(rockers);
  // A fold is a pale band at the free edge of a soft body, and this body goes down to the upper edge of the ring like a tent. The air can pass only between the two bands.
  const N = 20, soften = (m, hint, way) => [1, -1].map(s => skin(Array.from({ length: N + 1 }, (_, i) => Array.from({ length: m }, (_, j) => [i, j, s * i])), hint, { around: true, ends: true, flip: s === way })), bands = soften(9, M.pearl, 1), bodies = soften(8, wet, -1), pair = large(bands, bodies);
  const fill = (m, rows) => {
    const p = m.geometry.attributes.position, a = p.array, w = rows[0].length, put = (o, q) => { a[o * 3] = q[0]; a[o * 3 + 1] = q[1]; a[o * 3 + 2] = q[2]; };
    rows.forEach((row, i) => row.forEach((q, j) => put(i * w + j, q)));
    // the two caps repeat the first and the last row, each after its middle point
    [[0, (N + 1) * w], [N, (N + 1) * w + w + 1]].forEach(([i, o]) => { put(o, [0, 1, 2].map(v => rows[i].reduce((t, q) => t + q[v], 0) / w)); rows[i].forEach((q, j) => put(o + 1 + j, q)); }); p.needsUpdate = true; m.geometry.computeVertexNormals();
  };
  /** The folds. turned: how far the rockers stand open. tilt: of the shield, which pulls the folds longer. low, high: how far their lower and their upper edges are apart, in millimeters. */
  const bend = (turned, tilt, low, high) => {
    const c = Math.cos(tilt), q = Math.sin(tilt), ct = Math.cos(turned), st = Math.sin(turned), fx = HINGE[0] + 26 * c + 19 * q, fy = HINGE[1] - 26 * q + 19 * c, tx = PIVOT[0] + TIP[0] * ct - TIP[1] * st, tz = PIVOT[2] + TIP[1] * ct + TIP[0] * st, thin = 1 - 1.8 * tilt; for (const o of tilting) o.rotation.z = -tilt; rockers.forEach((r, i) => { r.rotation.y = (i ? 1 : -1) * turned; });
    [1, -1].forEach((s, f) => {
      const rows = Array.from({ length: N + 1 }, (_, i) => {
        const u = i / N, x = lerp(fx, tx - 2, u), y = lerp(fy, .9, u), z = lerp(.1, Math.max(.1, tz - .7), u), w = Math.sin(Math.PI * u) ** .8, h = z + high * w, l = z + low * w, g = lerp(.3, 1, soft(u / .3)), wide = Math.max(h + 3 * g, Math.min(wingZ((fx - x + 2.4) / 33) - 1.5, .9 + 8 * u ** .6 * (1 - .4 * u ** 5))), a = lerp(.1, 2, u), rx = Math.cos(a), rz = Math.sin(a), ry = rim(rx), on = ([v, r]) => [x, y + r, s * Math.max(.05, v)];
        return [[[h + 2.6 * g, .85], [h + 1.1 * g, .85], [h + .15, .45], [(h + l) / 2, -.9 * thin], [l + .15, -2.4 * thin], [l + 1.1 * g, -4 * thin], [l + 2.5 * g, -5 * thin], [l + 2.4 * g, -3 * thin], [h + 2 * g, 0]].map(on), [...[[h + 1.4 * g, .5], [lerp(h + 1.4 * g, wide, .55), 1], [wide, .5], [wide, -4]].map(on), [-3 + 11.6 * rx, ry + .3, s * 11.5 * rz], [-3 + 10.3 * rx, ry + .3, s * 10.2 * rz], ...[[l + 2 * g, -4.6 * thin], [(h + l) / 2 + 1.2 * g, -2 * thin]].map(on)]];
      });
      fill(bands[f], rows.map(r => r[0])); fill(bodies[f], rows.map(r => r[1]));
    });
  };
  bend(WIDE, 0, 0, 0); for (const m of [...bands, ...bodies]) { m.geometry.computeBoundingBox(); m.frustumCulled = false; }

  const state = { note: null, vowel: null, turned: WIDE, tilt: 0, from: [WIDE, 0] }, show = (o, u) => { for (let i = 0; i < o.now.length; i++) for (let v = 0; v < 2; v++) o.now[i][v] = lerp(o.from[i][v], o.aim[i][v], u); o.m.set(o.now); };
  const act = (note, t = 0) => {
    if (note !== state.note) { state.note = note; state.from[0] = state.turned; state.from[1] = state.tilt; for (const o of moving) { o.aim = note == null ? o.rest : o.aims[vowelOf(note)]; o.now.forEach((p, i) => { o.from[i][0] = p[0]; o.from[i][1] = p[1]; }); } state.shown = null; }
    if (note == null) { for (const o of moving) show(o, 1); state.turned = WIDE; state.tilt = 0; return bend(WIDE, 0, 0, 0); }
    const u = soft(t / .24); if (u !== state.shown) for (const o of moving) show(o, u); state.shown = u;
    const q = (note - LOW) / (HIGH - LOW), v = soft(t / .16), a = 2 * Math.PI * hz(note) / SLOW * t, wide = 2.7 * (1 - .4 * q) * soft((t - .12) / .2); state.turned = lerp(state.from[0], .06, v); state.tilt = lerp(state.from[1], .03 + .15 * q, v);
    bend(state.turned, state.tilt, wide * Math.max(0, Math.sin(a)), wide * Math.max(0, Math.sin(a - .8)));
  };
  // The middle of the tube, from the folds to the lips: halfway between the tongue and the wall behind and above it.
  const wall = [[232, 500], [231, 455], [231, 405], [240, 352], [268, 342], [316, 327], [375, 313], [430, 320], [456, 345]], pathOf = v => { const p = VOWELS[v], t = p.tongue, [ux, uy] = upper(p)[7], [lx, ly] = lower(p)[3]; return px2([[294, 656], [292, 628], [272, 590], [248, 552], ...wall.map(([x, y], i) => [(x + t[Math.min(i + 1, 9)][0]) / 2, (y + t[Math.min(i + 1, 9)][1]) / 2]), [(ux + lx) / 2, (uy + ly) / 2], [(ux + lx) / 2 + 30, (uy + ly) / 2 + 4]]); };
  const wave = n => { const p = smooth(pathOf(vowelOf(n)).map(([x, y]) => [mm(x), mm(y), .003]), 24); return p.slice(1).map((b, i) => { const a = p[i], l = Math.hypot(b.x - a.x, b.y - a.y); return { on: 'Head', kind: 'closed', k: 1, pts: [a.toArray(), b.toArray()], dir: [(b.y - a.y) / l, (a.x - b.x) / l, 0], size: .006 }; }); };
  const say = n => { const v = vowelOf(n), { bands: [a, b], say: s } = VOWELS[v]; return `The vowel is “${v}”. ${s} The tube favors tones near ${a} and ${b.toLocaleString('en-US')} Hz. The folds meet ${Math.round(hz(n))} times in a second. You see them ${SLOW} times slower.`; };

  const part = (name, note, node, explode, more = {}) => ({ name, note, node: real(node), explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(mm)), ...more }), parts = [
    part('Head', 'A slice through the middle, seen from the side. The dark space is the way of the air.', head, [0, 0, 0]),
    part('Nose cavity', 'Rings along only when the soft palate hangs down, as in “m” and “n”.', nose, [20, 60, 190]),
    part('Hard palate', 'The roof of the mouth. It divides the mouth from the nose.', roof, [70, 40, 230]),
    part('Soft palate', 'The movable end of the roof. For a vowel it goes up and shuts the way to the nose.', velum, [-10, 45, 260]),
    part('Lips', 'The end of the tube. Round lips make it longer and its opening smaller.', lips, [150, 10, 200]),
    part('Teeth', 'A hard edge for sounds such as “f” and “s”. For a vowel they only step aside.', teeth, [110, 10, 230]),
    part('Tongue', 'The great shaper. Each vowel gives it another place.', tongue, [20, -10, 290]),
    part('Lower jaw', 'Goes down for an open vowel and takes the tongue along.', jaw, [70, -60, 230]),
    part('Throat', 'The upright part of the tube, behind the tongue.', throat, [-70, 0, 210]),
    part('Spine', 'Carries the head. The throat lies right in front of it.', spine, [-110, -10, 170]),
    part('Epiglottis', 'A lid of soft cartilage. It covers the windpipe when you swallow.', valve, [-30, -40, 300]),
    part('Larynx', 'The voice box in its real size. The pale line is one of the two folds.', small, [-20, -70, 280]),
    part('Windpipe', 'Brings the air up from the lungs. Stiff rings keep it open.', windpipe, [-20, -100, 270]),
    part('Shield cartilage', 'The front wall of the larynx, the Adam’s apple. When it tips forward, it pulls the folds longer.', shield, [45, 120, 0]),
    part('Vocal folds', 'Two bands that meet and part. Longer and tighter folds make a higher note.', pair, [0, 92, 0]),
    part('Rocker cartilages', 'They swing the folds apart to breathe and together to sing.', hinges, [30, -40, 140]),
    part('Ring cartilage', 'The base of the larynx, on top of the windpipe. The shield tips on it.', ring, [0, 0, 0]),
    part('Large lid', '', leafLarge, [120, 70, 40], { n: 11, call: false }),
  ];
  return Object.assign(k.assembly({ id: 'voice', name: meta.name, parts, dims: [.46, .42, .16] }), { play: { low: LOW, high: HIGH, middle: midi('C4'), act, wave, say } });
};
