// A record sleeve of the 1950s: one hard photograph in black halftone on a large empty field, and flat ink that does not follow the light. In the blacks the retoucher scratches the edges white.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#1d1a18', paper = '#f3e3c3';
export default {
  ...base, id: 'sleeve', name: 'Record sleeve', scheme: 'light', note: 'A hard photograph in one black ink with flat color, from the record sleeves of the 1950s', fine: .62, aoRadius: .08,
  css: { paper, ink, soft: '#62574a', signal: '#a6260d', font: type('Libre Franklin', 'Helvetica, Arial, sans-serif'), label: type('Libre Franklin', 'Helvetica, Arial, sans-serif'), size: '14.5px', 'label-size': '14px', display: '"Libre Franklin", Helvetica, sans-serif', 'head-weight': 900, 'key-white': '#fbf1dc', 'key-black': ink },
  edge: { sil: 1, part: 1, crease: 1, creaseCos: .8, jump: 6 }, light: [-.62, .5, .42], roles: roles(ink, '#ee4d2e', '#1f655c', paper),
  uniforms: { uPaper: paper, uInk: ink, uSpot: '#ee4d2e', uTint: '#7fb0a8', uDisc: '#f5cd52' },
  paint: `${TAKE}
  // The gray of a hard studio photograph, 0 black to 1 white.
  float photo(vec2 px, G g){
    float t; if (g.kind == CUT) return .62; if (metal(g)) t = env(g) * (g.mat == M_SILVER ? 1. : g.mat == M_BRASS ? .86 : .62) * mix(.75, 1., g.sun);
    else { bool hard = g.mat == M_EBONY || g.mat == M_PAINT || display(g); t = (g.tone > .88 || g.mat == M_PAINT ? 1.35 : 1.) * g.tone * (.2 + 1.05 * max(0., g.ndl) * mix(.12, 1., g.sun)) * mix(.35, 1., g.ao); if (hard) { if (g.tone > .03) t += .55 * gleam(px, g, 40.) * g.sun; } else if (wood(g.mat)) t += .55 * shine(g, 18.) * g.sun; if (g.mat == M_FELT) t *= .82 + .3 * vnoise(g.w.xy / css2w() / 3.); }
    return smoothstep(-.03, .82, t); // the darkest grays keep some paper, or an accordion is one black box
  }
  // Round dots at 45 degrees. They become a chessboard at one half, and holes above it.
  float screen(vec2 q, float ink){ vec2 f = cos(mat2(.7071, .7071, -.7071, .7071) * q / (4.6 * uFine) * 6.2832); return smoothstep(-.16, .16, ink - 1. + (.5 + .25 * (f.x + f.y)) * 1.02 - .01); }
  vec3 paint(G g, E e, vec2 px){
    vec2 q = anchored(px); vec3 c = uPaper * (1. + (fbm(q / 3.) - .47) * .03); if (beside(px, g, 2.2) > 0) return c; if (g.bg) return distance(px, uMiddle.xy) < min(.4 * uMiddle.z, .34 * sqrt(uRes.x * uRes.y)) ? uDisc : c; // one flat disc behind the thing, like a record
    int wire = string(px, g); if (wire > 0) return wire == 3 ? uSpot : wire == 2 ? uInk : c; if (g.kind == GROUND) return g.ndl < .3 || thrown(g) ? c * uTint : c; if (g.mat == M_MARK) return c * uTint;
    float k = 1. - photo(px, g), s = sampleG(px + vec2(1.4, -1.) * uPx).sound; if (g.mat == M_PAINT || g.mat == M_SCREEN) c *= uTint; if (s > 0.) { c = mix(c, uPaper * uSpot, .97 * s); k = pow(k, 1.5) * .72; } // the flat ink is printed first and a little off; the photograph gets lighter over it, so the color is seen
    k = k > .93 ? 1. : k < .07 ? 0. : k; float dots = max(mix(k, screen(q, k), smoothstep(.5, 1., uFaint)) /* among tiny things the dots pass into the grey that they stand for */, e.part * step(k, .3) * .85); if (e.sil > .5 && k < .72) { bool edge = k < .25; for (int i = 0; i < 4; i++) edge = edge || idAt(ivec2(px + RING[i] * 1.2 * uPx)) < .5; if (edge) dots = 1.; } // cut out with scissors if (k > .72) dots = min(dots, 1. - max(e.part, e.crease * .8) * .65);
    return pointed(mix(c, mix(uInk, uInk * c, .25), dots * .96), uInk, px, g);
  }`,
};
