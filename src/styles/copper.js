// A copperplate, as in the plates of the Encyclopédie, 1767: a thin contour, one set of long lines along the form that swell where it is dark, and never solid black. The ink is black, and the paper has a little blue: mills of that time added it to make paper look whiter. Three washes by hand: bistre on wood, gray on the stone of a tower, and carmine on what sounds.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#191b1f', paper = '#dce6ea';
export default {
  ...base, id: 'copper', name: 'Copperplate', scheme: 'light', note: 'Fine engraved lines along the form, from the plates of a French encyclopedia of 1767', fine: .42,
  css: { paper, ink, soft: '#4a535b', signal: '#a3203a', font: type('Libre Caslon Text', 'Georgia, serif'), label: type('Libre Caslon Text', 'Georgia, serif'), size: '14px', 'label-size': '14px', line: .85, display: '"Petit Formal Script", "Libre Caslon Text", serif', 'head-weight': 400, 'key-white': '#f6f8f8', 'key-black': ink, 'name-width': 6.8 },
  edge: { sil: 1.5, part: 1.05, crease: .8, creaseCos: .85, jump: 5 }, light: [.55, .72, .4], roles: roles(ink, '#c22f48', '#4a535b', paper),
  uniforms: { uPaper: paper, uInk: ink, uWash: '#dc4c5f', uBistre: '#ffdfb4', uWall: '#a0aaad' },
  paint: `${TAKE}
  float dark(G g){
    if (g.kind == GROUND) return thrown(g) ? .52 : g.ndl < .3 ? .4 : max(0., (1. - g.ao) * .7);
    float d = .46 - .55 * g.ndl + (thrown(g) ? .5 : 0.) + (1. - g.ao) * .5; int m = g.mat; if (jet(g)) return d + .5; if (metal(g)) return mix(d, 1. - env(g), .75) * .95;
    if (m == M_SKIN || m == M_IVORY || m == M_GUT) return d * .8 - .12; if (m == M_WALL) return d * .5 - .05 + .5 * (.7 - g.tone); if (m == M_GRIZZLED) return max(d * .9, .4); if (m == M_TAN) return d * .82 - .04 + 1.2 * (.8 - g.tone); return m == M_SPRUCE ? max(d, .17) : m == M_VARNISH ? max(d + .1, .25) : m == M_ROSEWOOD ? max(d + .2, .4) : m == M_BOXWOOD ? max(d, .14) : m == M_RED ? max(d + .15, .3) : d + (.7 - g.tone) * .5;
  }
  vec3 paint(G g, vec2 px){
    int by = beside(px, g, 1.7); if (by > 0) return by == 1 ? uInk : uPaper; E e = edges(px, g); float ink = max(e.sil, max(e.part * .9, e.crease * .75)) * uFaint; if (g.bg) return mix(uPaper, uInk, ink);
    int wire = string(px, g); if (wire > 0) return wire == 2 ? uInk : wire == 3 ? uWash * .8 : uPaper;
    // The lines run along the part, straight on the page and all at the same distance: on wood that is the grain. Only their width shows the light.
    vec3 a = g.kind == GROUND ? vec3(uView.z, 0., -uView.x) : g.grain, ax = normalize(cross(abs(dot(normalize(a), uView)) > .95 ? uUp : a, uView));
    float d = dark(g) * (1. - .4 * min(1., 2. * g.sound)) /* less ink where the wash lies */, gap = 3.2, k = jet(g) ? mix(.3, .14, smoothstep(.7, 1.1, d)) + min(.4, g.sound) : max(.13, .74 * smoothstep(.1, .85, d)); vec2 q = anchored(px);
    float s = g.kind == CUT ? hatch(q.x + q.y, .2, 4. * uFine) : d < .1 ? 0. : g.kind == GROUND && g.ndl > .3 ? hatch(q.y, k, 3.) : calm(g, k, rule(dot(g.w, ax), css2w(), gap, gap * k)); ink = max(ink, jet(g) ? 1. - s : s);
    return pointed(mix(mix(g.mat == M_WALL ? uWall : g.kind == SOLID && wood(g.mat) ? uPaper * uBistre : uPaper, uPaper * uWash, g.sound * .95), uInk, seam(px, g) ? ink * .25 : ink), uInk, px, g);
  }`,
};
