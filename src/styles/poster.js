// A silkscreen poster for an orchestra: six opaque inks on night blue. No outlines: a light side, a dark side, and a ragged border between them. A dark thing on dark ground shows only by its light edge.
import { TAKE, base, roles, type } from './lib.js';
export default {
  ...base, id: 'poster', name: 'Poster', scheme: 'dark', note: 'Six flat inks on night blue, from the silkscreen posters for orchestras of the 1930s', ownEdges: true, fine: .7,
  css: { paper: '#152046', ink: '#f0e6d2', soft: '#a9bccb', signal: '#ffd23c', font: type('League Spartan', 'system-ui, sans-serif'), label: type('League Spartan', 'system-ui, sans-serif'), size: '16px', 'label-size': '15px', display: '"Limelight", "League Spartan", serif', 'head-weight': 400, 'key-white': '#f0e6d2', 'key-black': '#0b0e20' },
  light: [-.55, .75, .35], roles: roles('#f0e6d2', '#ffd23c', '#cf9445', '#0b0e20'),
  uniforms: { uPaper: '#152046', uFloor: '#1e2f63', uDrop: '#0e1531', uCream: '#f0e6d2', uTan: '#cf9445', uRed: '#c4472d', uBlue: '#7fa3bb', uBlack: '#0b0e20', uSun: '#ffd23c' },
  paint: `${TAKE}
  // The light keeps its place on the page while the drawing turns.
  float turned(vec3 n){ return dot(n, normalize(-.62 * uRight + vec3(0., .62, 0.) + .42 * normalize(vec3(uView.x, 0., uView.z) + 1e-5))); }
  // Ragged flecks, as cut with a knife or thrown with a brush. a: share of ink.
  float flecks(vec2 q, float a){ q /= uFine; vec2 p = q / 3.4 + (vec2(vnoise(q / 7.), vnoise(q / 7. + 5.)) - .5) * 1.7; return step(vnoise(p) * .62 + vnoise(p * 2.1 + 9.) * .38, a * .78 + .1); }
  // Two inks for each material: a light one and a dark one.
  void inks(G g, out vec3 a, out vec3 b){
    int m = g.mat; float t = g.tone; a = uCream; b = uBlue; if ((m == M_EBONY || ((m == 0 || m == M_SILVER) && t < .32)) && g.kind != CUT) a = b = uBlack; else if (m == M_MARK) a = b = uTan; else if (display(g)) a = b = uBlue;
    else if (m == M_COPPER || m == M_VARNISH || m == M_ROSEWOOD) { a = uRed; b = uBlack; } else if (m == M_BRASS || (m == M_SPRUCE && t < .78) || (m == M_BOXWOOD && t < .6)) { a = uTan; b = uRed; } else if (m == M_SPRUCE || m == M_BOXWOOD || m == M_GUT) b = uTan;
    else if (m == M_PAINT || m == M_SCREEN || (m == M_FELT && t < .6) || ((m == 0 || m == M_SILVER) && t < .6)) { a = uBlue; b = uBlack; }
  }
  vec3 paint(G g, E none, vec2 px){
    if (g.bg) return beside(px, g, 2.2) > 0 ? uBlack : uPaper; vec2 q = anchored(px); vec3 a, b, c; float t = turned(g.n);
    if (g.kind == GROUND) c = thrown(g) || g.ndl < .3 ? uDrop : uFloor;
    else {
      inks(g, a, b); if (metal(g) && g.kind != CUT) { float v = env(g); c = v > .86 ? uCream : v > .47 ? (g.mat == M_SILVER ? mix(uCream, uBlue, .35) : a) : v > .2 ? b : uBlack; } // four hard bands
      else { float s = (t - .38) / .3; if (s > -.5 && length(bend(px, vec2(2.5, 0.), g)) + length(bend(px, vec2(0., 2.5), g)) < 1e-4) s = 1.; c = g.kind == CUT || s > .5 ? a : s < -.5 ? b : flecks(q, s + .5) > .5 ? a : b; if (thrown(g) && g.kind != CUT) c = b; } // the spray shows how a form turns away: a flat face has one ink
    }
    if (g.sound > 0.) { float s = (t - .75 + .42 * g.sound) / .22; c = s > .5 || (s > -.5 && flecks(q, s + .5) > .5) ? uSun : g.sound > .5 ? uSun * vec3(.88, .64, .4) : c; } // a second, darker yellow keeps the form
    if (beside(px, g, 2.2) > 0) return uBlack; int wire = string(px, g); if (wire > 0) return wire == 3 ? uSun : wire == 4 ? uBlack : g.tone > .3 ? uCream : uBlue;
    // A bridge of the stencil divides two parts. A black thing gets a light edge where it looks to the light.
    bool other = false, open = false; for (int i = 0; i < 8; i++) { ivec2 p = ivec2(px + RING[i] * 1.1 * uPx); float id = idAt(p); if (id > .5 && id < g.id && g.kind != GROUND && kindAt(p) != GROUND) other = true; if (id != g.id && zAt(p) > g.z + 3. * css2w() && dot(RING[i], vec2(-.6, .8)) > .5) open = true; }
    bool dark = distance(c, uBlack) < .02; if (dark && open && g.tone > .03) c = uBlue; else if (other) c = dark ? uBlue * .55 : uBlack; return pointed(c, uCream, px, g);
  }`,
};
