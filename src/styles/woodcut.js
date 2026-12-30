// A black-line woodcut with a second block in red, as in the plates of Michael Praetorius, 1619: a heavy contour, short strokes across the form that end in a wedge, white left inside the contour, and white pits where two sets of strokes cross.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#1a120a', paper = '#f3e6c8';
export default {
  ...base, id: 'woodcut', name: 'Woodcut', scheme: 'light', note: 'Black lines and a second block in red, from the plates of a book about instruments of 1619', ownEdges: true, fine: .38,
  css: { paper, ink, soft: '#66533a', signal: '#a8321a', font: type('EB Garamond', 'Georgia, serif'), label: type('EB Garamond', 'Georgia, serif'), size: '17px', 'label-size': '17px', display: '"Grenze Gotisch", "EB Garamond", serif', 'key-white': '#fbf2dc', 'key-black': ink },
  edge: { sil: 3.6, part: 2.2, crease: 1.5, creaseCos: .8, jump: 5 }, light: [-.6, .7, .3], roles: roles(ink, '#b23a1e', '#66533a', paper),
  uniforms: { uPaper: paper, uInk: ink, uRed: '#b23a1e' },
  paint: `${TAKE}
  // How dark the cutter makes this place: under .2 bare paper, over 1.08 solid.
  float dark(G g){
    float s = thrown(g) ? .55 + .25 * (1. - g.ao) : (1. - g.ao) * .8; if (g.kind == GROUND) return g.ndl < .3 ? .5 : s;
    float d = .5 - .72 * g.ndl + (thrown(g) ? .42 : 0.) + (1. - g.ao) * .55; int m = g.mat; if (m == M_MARK) return 1.2; if (m == M_EBONY || display(g)) return max(d + .5, .86); if (metal(g)) return mix(d, 1. - env(g), .62) + (m == M_COPPER ? .14 : .06);
    if (m == M_SKIN || m == M_IVORY || m == M_GUT) return d * .8 - .22; return d + (m == M_SPRUCE ? -.12 : m == M_VARNISH ? .16 : m == M_ROSEWOOD ? .26 : m == M_BOXWOOD ? .02 : (.62 - g.tone) * .75);
  }
  vec3 paint(G flat_, E none, vec2 at){
    // The hand trembles. The place that is read moves, so contour and strokes tremble together.
    vec2 o = anchored(at), px = at + ((vec2(vnoise(o / 37.), vnoise(o / 37. + 9.)) - .5) * 2.4 + (vec2(vnoise(o / 5.), vnoise(o / 5. + 31.)) - .5) * .9) * uFine * uPx, q = anchored(px); G g = sampleG(px); E e = edges(px, g); float ink = max(e.sil, max(e.part, e.crease)) * uFaint, red = 0.;
    if (!g.bg) {
      // The strokes go around the form: lines of equal place along the long axis of the part.
      vec3 ax = along(g, bend(px, vec2(2.5, 0.), g), bend(px, vec2(0., 2.5), g)); if (g.kind == GROUND) ax = normalize(vec3(uView.x, 0., uView.z)); else if (abs(dot(ax, g.n)) > (g.turned ? .985 : .8)) ax = normalize(cross(g.n, uRight + .3 * uUp));
      float d = dark(g) * (1. - .45 * min(1., 2. * g.sound)), gap = max(2.8, 5.6 * uFine), gl = length(slide(g, ax)), v = dot(g.w, ax) + (vnoise(q / 11.) - .5) * .5 * gap * gl, s = 0.; bool soft = wood(g.mat); // fewer strokes on a part that sounds, or they hide the red
      if (g.kind == CUT) s = hatch(q.x + q.y, .34, 6. * uFine);
      else {
        Line l = rule(v, gl, gap); s = draw(l, gap * mix(.18, .82, smoothstep(.3, .95, d)) * smoothstep(0., .2, d - .2 - .2 * l.r.x)); // each stroke begins at a place of its own: that gives the wedges
        if (g.kind == GROUND) s *= step(.28, vnoise(vec2(q.x / 23., l.r.y * 71.)));
        if (d > .66) { vec3 bx = normalize(cross(ax, uView)); s = max(s, draw(rule(dot(g.w, bx), length(slide(g, bx)), gap), gap * mix(.16, .72, smoothstep(.66, 1., d)))); }
        if (d < (soft ? .62 : .4) && g.kind != GROUND && rim(px, g, uFine * (soft ? 3.6 : 1.7))) s = 0.;
        if (d > 1.08) s = 1.;
      }
      ink = max(ink, s); if (g.sound > 0.) red = g.sound > .9 ? 1. : draw(rule(v + gap * .5 * gl, gl, gap), gap * g.sound);
    }
    if (seam(px, g)) ink *= .25; int by = beside(px, g, 2.6); if (by == 1) ink = 1.; else if (by == 2) ink = red = 0.; int s = string(px, g); if (s > 0) { ink = float(s == 2); red = float(s == 3); }
    vec3 c = uPaper * (1. + (fbm(o / 3.) - .47) * .05); c = mix(c, uRed, red * .93); return pointed(mix(c, uInk, ink * (.9 + .1 * smoothstep(.2, .5, vnoise(o / 1.6)))), uInk, px, g);
  }`,
};
