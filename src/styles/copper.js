// A copperplate, as in the plates of the Encyclopédie, 1767: a thin contour, long lines along the form that swell where it is dark, a second set across them, and never solid black. Sound is a wash of carmine by hand.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#1f150c', paper = '#ece5d8';
export default {
  ...base, id: 'copper', name: 'Copperplate', scheme: 'light', note: 'Fine engraved lines that follow the form, from the plates of a French encyclopedia of 1767', fine: .42, ss: 2.4, ssMin: 2,
  css: { paper, ink, soft: '#6b5846', signal: '#9c2f2a', font: type('Libre Caslon Text', 'Georgia, serif'), label: type('Libre Caslon Text', 'Georgia, serif'), size: '14px', 'label-size': '14px', display: '"Petit Formal Script", "Libre Caslon Text", serif', 'head-weight': 400, 'key-white': '#faf1e4', 'key-black': ink, 'name-width': 6.8 },
  edge: { sil: 1.5, part: 1.05, crease: .8, creaseCos: .85, jump: 5 }, light: [.55, .72, .4], roles: roles(ink, '#b8402e', '#6b5846', paper),
  uniforms: { uPaper: paper, uInk: ink, uWash: '#d8705a' },
  paint: `${TAKE}
  float dark(G g){
    if (g.kind == GROUND) return thrown(g) ? .52 : g.ndl < .3 ? .4 : max(0., (1. - g.ao) * .7);
    float d = .46 - .55 * g.ndl + (thrown(g) ? .36 : 0.) + (1. - g.ao) * .5; int m = g.mat; if (m == M_MARK) return .95; if (m == M_EBONY || display(g)) return max(d + .36, .74); if (metal(g)) return mix(d, 1. - env(g), .75) * .95;
    if (m == M_SKIN || m == M_IVORY || m == M_GUT) return d * .8 - .12; return m == M_SPRUCE ? max(d, .17) : m == M_VARNISH ? max(d + .1, .25) : m == M_ROSEWOOD ? max(d + .2, .4) : m == M_BOXWOOD ? max(d, .14) : d + (.7 - g.tone) * .5;
  }
  vec3 paint(G g, E e, vec2 px){
    vec2 q = anchored(px); float ink = max(e.sil, max(e.part * .9, e.crease * .75)) * uFaint; vec3 c = uPaper * (1. + (fbm(q / 2.7) - .47) * .03 + .011 * sin(q.y * 1.9) - .03 * smoothstep(.8, 0., abs(fract(q.x / 61.) - .5) * 61.)); // laid paper: the wires of the mould leave fine ribs
    int by = beside(px, g, 1.7); if (by == 1) ink = 1.; else if (by == 2) return c; if (g.bg) return mix(c, uInk, ink); int wire = string(px, g); if (wire > 0) return wire == 2 ? uInk : wire == 3 ? uWash * .8 : c;
    vec3 nx = bend(px, vec2(2.5, 0.), g), ny = bend(px, vec2(0., 2.5), g); bool curved = max(length(nx), length(ny)) > .0022, far = thrown(g); float d = dark(g) * (1. - .4 * min(1., 2. * g.sound)), gap = far ? max(1.7, uFine * 1.9) : max(2.3, uFine * 3.1), s = 0.; // less ink where the wash lies
    // The first set runs along the part: on wood it is the grain, on a tube it is the ruling of equal angle, so the lines crowd at the rim.
    vec3 a = g.kind == GROUND ? normalize(vec3(uView.z, 0., -uView.x)) : along(g, nx, ny), ax = normalize(cross(abs(dot(a, uView)) > .95 ? uUp : a, uView)); float v = dot(g.w, ax), gl = length(slide(g, ax));
    if (curved && !wood(g.mat) && g.kind != GROUND) { vec3 U = normalize(cross(a, abs(a.y) < .9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), V = cross(a, U); float x = dot(g.n, U), y = dot(g.n, V), r = max(x * x + y * y, 1e-3); v = atan(x, y) / 6.2832; gl = length(vec2(y * dot(nx, U) - x * dot(nx, V), y * dot(ny, U) - x * dot(ny, V))) / r / 6.2832; }
    #define swell(d, a, b) min(max(.42, uFine * mix(.45, 2.9, smoothstep(a, b, d))), gap * .74)
    if (g.kind == CUT) s = hatch(q.x + q.y, .2, 4. * uFine);
    else {
      if (d >= .1) s = draw(rule(v, gl, gap), swell(d, .1, .85));
      if (d > .5) { vec3 bx = normalize(cross(ax, g.n) + 1e-5); s = max(s, draw(rule(dot(g.w, bx), length(slide(g, bx)), gap), swell(d, .5, 1.05))); }
      if (d > .82) s = max(s, hatch(q.x + q.y, .3 * smoothstep(.82, 1., d), 2.6));
    }
    c = mix(c, c * uWash, g.sound * (.8 + .3 * fbm(q / 9.))); return pointed(mix(c, uInk, max(ink, s) * (seam(px, g) ? .25 : 1.)), uInk, px, g);
  }`,
};
