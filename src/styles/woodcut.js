// A black-line woodcut, as in the plates of Michael Praetorius, 1619: a heavy contour, and one set of strokes around the form. Only a black thing is solid black, with light strokes where the light falls, and what somebody has painted is nearly black with strokes: so the hat of the MetroGnome is dark, and never red or white beside his beard. A second block prints ochre on wood, as in the chiaroscuro prints of that time, but not on pale spruce, and a darker ochre on the stump of the MetroGnome. A third one is vermilion, for cloth and leather, and a fourth one is verdigris, the blue green of copper, and prints what sounds. The paper is new rag paper, not the brown of an old book.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#161412', paper = '#ece8dd', second = '#a9bd94', sound = '#1a8f8a';
export default {
  ...base, id: 'woodcut', name: 'Woodcut', scheme: 'light', note: 'Black lines after the plates of a book about instruments of 1619, with blocks of vermilion for cloth, of ochre for wood and of verdigris for sound', fine: .38,
  css: { paper, ink, soft: '#5a5449', second, signal: '#00655f', font: type('EB Garamond', 'Georgia, serif'), label: type('EB Garamond', 'Georgia, serif'), size: '17px', 'label-size': '17px', line: 1.45, display: '"Grenze Gotisch", "EB Garamond", serif', 'key-white': '#faf7f0', 'key-black': ink },
  edge: { sil: 3.6, part: 2.2, crease: 1.5, creaseCos: .8, jump: 5 }, light: [-.6, .7, .3], roles: roles(ink, sound, '#5a5449', paper),
  uniforms: { uPaper: paper, uInk: ink, uGreen: sound, uSecond: second, uTone: '#deac6c', uWall: '#d19d5e' },
  paint: `${TAKE}
  // How dark the cutter makes this place: under .2 bare paper.
  float dark(G g){
    float s = thrown(g) ? .65 + .2 * (1. - g.ao) : (1. - g.ao) * .8; if (g.kind == GROUND) return g.ndl < .3 ? .5 : s;
    float d = .5 - .72 * g.ndl + (thrown(g) ? .42 : 0.) + (1. - g.ao) * .55; int m = g.mat; if (m == M_MARK) return 1.2; if (jet(g)) return d + .5; if (metal(g)) return mix(d, 1. - env(g), .62) + (m == M_COPPER ? .14 : .06);
    if (m == M_SKIN || m == M_IVORY || m == M_GUT) return d * .8 - .22; if (m == M_GRIZZLED) return max(d * .8, .42); if (m == M_TAN) return d * .85 - .13 + 1.5 * (.8 - g.tone); return d + (m == M_SPRUCE ? -.2 : m == M_VARNISH ? .16 : m == M_ROSEWOOD ? .26 : m == M_BOXWOOD ? .02 : m == M_PAINT ? .7 : m == M_RED || (m == M_CLOTH && g.tone > .35) ? -.06 : (.62 - g.tone) * .75);
  }
  vec3 paint(G g, vec2 px){
    int by = beside(px, g, 2.6); if (by > 0) return by == 1 ? uInk : uPaper; E e = edges(px, g, true); float ink = max(e.sil, max(e.part, e.crease)) * uFaint; if (g.bg) return mix(uPaper, uInk, ink);
    int wire = string(px, g); if (wire > 0) return wire == 2 ? uInk : wire == 3 ? uGreen : uPaper; if (seam(px, g)) return mix(uPaper, uInk, .25);
    // The strokes go around the form: lines of equal place along the long axis of the part. A face that looks along this axis gets another one.
    vec3 ax = g.kind == GROUND ? normalize(vec3(uView.x, 0., uView.z)) : normalize(g.grain); if (g.kind != GROUND && abs(dot(ax, g.n)) > (g.turned ? .985 : .8)) ax = normalize(cross(g.n, uRight + .3 * uUp));
    float d = dark(g) * (1. - .45 * min(1., 2. * g.sound)) /* less ink on a part that sounds, or it hides the verdigris */, gap = max(3., 5.6 * uFine), gl = slide(g, ax), v = dot(g.w, ax), k = jet(g) ? .24 * smoothstep(1.2, .7, d) + min(.5, g.sound) : .76 * smoothstep(.2, 1., d); if (k < .12) k = 0.;
    vec2 q = anchored(px); float s = g.kind == CUT ? hatch(q.x + q.y, .34, 6. * uFine) : g.kind == GROUND && g.ndl > .3 ? hatch(q.y, k, floor(gap)) : calm(g, k, rule(v, gl, gap, gap * k)); ink = max(ink, jet(g) ? 1. - s : s);
    vec3 c = g.mat == M_WALL ? uWall : (g.mat == M_CLOTH && g.tone > .35) || g.mat == M_RED || (g.mat == M_FELT && g.tone < .6) ? uSecond : g.kind == SOLID && wood(g.mat) && g.mat != M_SPRUCE ? uTone : uPaper; if (g.sound > (jet(g) ? 0. : .9)) c = uGreen; else if (g.sound > 0.) c = mix(c, uGreen, rule(v + gap * .5 * gl, gl, gap, gap * g.sound)); return pointed(mix(c, uInk, ink), uInk, px, g);
  }`,
};
