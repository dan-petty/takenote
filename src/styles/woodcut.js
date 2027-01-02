// A black-line woodcut, as in the plates of Michael Praetorius, 1619: a heavy contour, and one set of strokes around the form. Only a black thing is solid black, with light strokes where the light falls: ebony, dark paint and dark clothes. As in the chiaroscuro prints of that time a second block prints a flat, soft green: paint, felt and leather. A pale gray lilac is for most clothes and for land. Another block prints ochre on wood, but not on pale spruce, and a darker ochre on the stump of the MetroGnome. The last one is the red of the old rubrics and prints what sounds. The paper is new rag paper, not the brown of an old book.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#161412', paper = '#ece8dd', second = '#a9bd94', third = '#d3c3c8', quiet = '#d9dccb', sound = '#c22c18';
export default {
  ...base, id: 'woodcut', name: 'Woodcut', scheme: 'light', note: 'Black lines after the plates of a book about instruments of 1619, with blocks of soft green for paint and cloth, of ochre for wood and of red for sound', fine: .38,
  css: { paper, ink, soft: '#4c5845', second, third, quiet, signal: '#a92617', font: type('EB Garamond', 'Georgia, serif'), label: type('EB Garamond', 'Georgia, serif'), size: '17px', 'label-size': '17px', line: 1.45, display: '"Grenze Gotisch", "EB Garamond", serif', 'key-white': '#faf7f0', 'key-black': ink },
  edge: { sil: 3.6, part: 2.2, crease: 1.5, creaseCos: .8, jump: 5 }, light: [-.6, .7, .3], roles: roles(ink, sound, '#4c5845', paper),
  uniforms: { uPaper: paper, uInk: ink, uRed: sound, uSecond: second, uThird: third, uTone: '#deac6c', uWall: '#d19d5e' },
  paint: `${TAKE}
  // How dark the cutter makes this place: under .2 bare paper.
  float dark(G g){
    float s = thrown(g) ? .65 + .2 * (1. - g.ao) : (1. - g.ao) * .8; if (g.kind == GROUND) return g.ndl < .3 ? .5 : s;
    float d = .5 - .72 * g.ndl + (thrown(g) ? .42 : 0.) + (1. - g.ao) * .55; int m = g.mat; if (m == M_MARK) return 1.2; if (jet(g)) return d + .5; if (metal(g)) return mix(d, 1. - env(g), .62) + (m == M_COPPER ? .14 : .06);
    if (m == M_SKIN || m == M_IVORY || m == M_GUT) return d * .8 - .22; if (m == M_GRIZZLED) return max(d * .8, .42); if (m == M_TAN) return d * .85 - .13 + 1.5 * (.8 - g.tone); return d + (m == M_SPRUCE ? -.2 : m == M_VARNISH ? .16 : m == M_ROSEWOOD ? .26 : m == M_BOXWOOD ? .02 : m == M_RED ? .3 : m == M_CALM ? -.12 : (.62 - g.tone) * .75);
  }
  vec3 paint(G g, vec2 px){
    if (g.mat == M_PAINT && g.tone < .3) g.mat = M_EBONY; // the first color is black: dark clothes and dark paint are solid, with light strokes
    int by = beside(px, g, 2.6); if (by > 0) return by == 1 ? uInk : uPaper; E e = edges(px, g, true); float ink = max(e.sil, max(e.part, e.crease)) * uFaint; if (g.bg) return mix(uPaper, uInk, ink);
    int wire = string(px, g); if (wire > 0) return wire == 2 ? uInk : wire == 3 ? uRed : uPaper; if (seam(px, g)) return mix(uPaper, uInk, .25);
    // The strokes go around the form: lines of equal place along the long axis of the part. A face that looks along this axis gets another one.
    vec3 ax = g.kind == GROUND ? normalize(vec3(uView.x, 0., uView.z)) : normalize(g.grain); if (g.kind != GROUND && abs(dot(ax, g.n)) > (g.turned ? .985 : .8)) ax = normalize(cross(g.n, uRight + .3 * uUp));
    float d = dark(g) * (1. - .45 * min(1., 2. * g.sound)) /* less ink on a part that sounds, or it hides the red */, gap = max(3., 5.6 * uFine), gl = slide(g, ax), v = dot(g.w, ax), k = jet(g) ? .24 * smoothstep(1.2, .7, d) + min(.5, g.sound) : .76 * smoothstep(.2, 1., d); if (k < .12) k = 0.;
    vec2 q = anchored(px); float s = g.kind == CUT ? hatch(q.x + q.y, .34, 6. * uFine) : g.kind == GROUND && g.ndl > .3 ? hatch(q.y, k, floor(gap)) : calm(g, k, rule(v, gl, gap, gap * k)); ink = max(ink, jet(g) ? 1. - s : s);
    vec3 c = g.mat == M_WALL ? uWall : g.kind == SOLID && g.tone < .7 && (g.mat == M_PAINT || g.mat == M_FELT || g.mat == M_CLOTH) ? uSecond : g.kind == SOLID && g.mat == M_CALM ? uThird : g.kind == SOLID && wood(g.mat) && g.mat != M_SPRUCE ? uTone : uPaper; if (g.sound > (jet(g) ? 0. : .9)) c = uRed; else if (g.sound > 0.) c = mix(c, uRed, rule(v + gap * .5 * gl, gl, gap, gap * g.sound)); return pointed(mix(c, uInk, ink), uInk, px, g);
  }`,
};
