// A record sleeve of the 1950s: one hard photograph in black halftone on a large empty field, and flat ink that does not follow the light: green for letters, paint and shadows, yellow for some of the clothes and for one disc, and a dusty pink for the others and for land. Between the blacks the retoucher scratches a line white.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#13452f', black = '#191a1b', paper = '#f7ecd2', second = '#f5cd52', third = '#eac4ca', quiet = '#e3dfb9';
export default {
  ...base, id: 'sleeve', name: 'Record sleeve', scheme: 'light', note: 'A hard black photograph with flat green and yellow, from the record sleeves of the 1950s', fine: .62, aoRadius: .08,
  css: { paper, ink, soft: '#4c5d55', second, third, quiet, signal: '#a6260d', font: type('Libre Franklin', 'Helvetica, Arial, sans-serif'), label: type('Libre Franklin', 'Helvetica, Arial, sans-serif'), size: '14.5px', 'label-size': '14px', line: 1.25, display: '"Libre Franklin", Helvetica, sans-serif', 'head-weight': 900, 'key-white': '#fffaee', 'key-black': black },
  edge: { sil: 1, part: 1, crease: 1, creaseCos: .8, jump: 6 }, light: [-.62, .5, .42], roles: roles(ink, '#ee4d2e', '#1f655c', paper),
  uniforms: { uPaper: paper, uInk: black, uSpot: '#ee4d2e', uTint: '#7fb0a8', uThird: third, uDisc: second, uWall: '#afa948' },
  paint: `${TAKE}
  // The gray of a hard studio photograph, 0 black to 1 white.
  float photo(G g){
    if (g.kind == CUT) return .62; if (g.mat == M_GRIZZLED) return .78; bool hard = g.mat == M_EBONY || g.mat == M_PAINT || display(g);
    float t = metal(g) ? env(g) * (g.mat == M_SILVER ? 1. : g.mat == M_BRASS ? .86 : .62) * mix(.75, 1., g.sun) : (g.tone > .88 || g.mat == M_PAINT || g.mat == M_TAN ? 1.35 : g.mat == M_CLOTH ? 2.6 : g.mat == M_CALM ? 1.9 : 1.) * g.tone * (.2 + 1.05 * max(0., g.ndl) * mix(.12, 1., g.sun)) * mix(.35, 1., g.ao);
    if (!metal(g) && (hard ? g.tone > .03 : wood(g.mat))) t += (hard ? .13 : .55) * shine(g, 18.) * g.sun; return smoothstep(-.03, .82, t); // the darkest grays keep some paper, or an accordion is one black box
  }
  vec3 paint(G g, vec2 px){
    if (beside(px, g, 2.2) > 0) return uPaper; if (g.bg) return distance(px, uMiddle.xy) < min(.4 * uMiddle.z, .34 * sqrt(uRes.x * uRes.y)) ? uDisc : uPaper; // one flat disc behind the thing, like a record
    int wire = string(px, g); if (wire > 0) return wire == 3 ? uSpot : wire == 2 ? uInk : uPaper; if (g.mat == M_MARK) return uPaper * uTint; if (g.kind == GROUND) return pointed(g.ndl < .3 || thrown(g) ? uPaper * uTint : uPaper, uInk, px, g);
    E e = edges(px, g); float k = 1. - photo(g), size = 4.6 * uFine; vec3 c = g.mat == M_PAINT || g.mat == M_SCREEN ? uPaper * uTint : g.mat == M_CLOTH ? uDisc : g.mat == M_CALM ? uThird : g.mat == M_WALL ? uWall : g.mat == M_TAN ? uPaper * mix(vec3(1.), uDisc, .25) : uPaper; if (g.sound > 0.) { c = mix(c, uPaper * uSpot, .97 * g.sound); k = pow(k, 1.5) * .72; } // the photograph gets lighter over the flat ink, so the color is seen
    k = k > .93 ? 1. : k < .07 ? 0. : k; float ink = calm(g, k, dots(lattice(px, size).x, k, size));
    if (k < .3) ink = max(ink, e.part * .85); if (seam(px, g)) ink = .35; else if (e.sil > .5 && k < .72) { bool edge = k < .25; for (int i = 0; i < 4; i++) edge = edge || idAt(ivec2(px + RING[i] * 1.2 * uPx)) < .5; if (edge) ink = 1.; } // cut out with scissors, and between the blacks a line is scratched white
    return pointed(mix(c, mix(uInk, uInk * c, .25), ink * .96), uInk, px, g);
  }`,
};
