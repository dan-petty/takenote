// A silkscreen poster for an orchestra: opaque inks on night blue, salmon pink in front, and a gray sea green for what is large. No outlines: a light side, a dark side, and a hard border between them. A dark thing on dark ground shows only by its light edge.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#ffc2b4', paper = '#152046', second = '#7d95d6', third = '#7da3a6', quiet = '#3a4a74', sound = '#ffe83a';
export default {
  ...base, id: 'poster', name: 'Poster', scheme: 'dark', note: 'Flat inks, salmon pink and blue, on night blue, from the silkscreen posters for orchestras of the 1930s', fine: .7,
  css: { paper, ink, soft: '#c6a5b8', second, third, quiet, signal: sound, font: type('League Spartan', 'system-ui, sans-serif'), label: type('League Spartan', 'system-ui, sans-serif'), size: '16px', 'label-size': '15px', line: 1.2, display: '"Limelight", "League Spartan", serif', 'head-weight': 400, 'key-white': '#f0e6d2', 'key-black': '#0b0e20' },
  light: [-.55, .75, .35], roles: roles(ink, sound, '#cf9445', '#0b0e20'),
  uniforms: { uPaper: paper, uFloor: '#1e2f63', uDrop: '#0e1531', uCream: '#f0e6d2', uTan: '#cf9445', uRed: '#c4472d', uWood: '#7a4226', uFirst: '#ffaea0', uPlum: '#8c4f86', uSecond: second, uThird: third, uDeep: '#3a4d9c', uBlack: '#0b0e20', uSun: sound, uWall: '#9a78a8' },
  paint: `${TAKE}
  // Two inks for each material: a light one and a dark one. Brown is only for wood: its dark side, and dark wood.
  void inks(G g, out vec3 a, out vec3 b){
    int m = g.mat; float t = g.tone; a = uCream; b = uSecond; if ((m == M_EBONY || ((m == 0 || m == M_SILVER) && t < .32)) && g.kind != CUT) a = b = uBlack; else if (m == M_WALL) { a = uWall; b = uWall * .6; } else if (m == M_MARK) a = b = uTan; else if (display(g) || m == M_GRIZZLED) a = b = uSecond;
    else if (m == M_PAINT) { a = uFirst; b = uPlum; } else if (m == M_CLOTH || (m == M_FELT && t < .6)) { a = t < .35 ? uDeep : uSecond; b = t < .35 ? uBlack : uDeep; }
    else if (m == M_CALM) { a = t < .35 ? uDeep : uThird; b = mix(a, uPaper, .55); }
    else if (m == M_TAN) { a = mix(uCream, uTan, .3); b = mix(uCream, uTan, .8); } else if (m == M_ROSEWOOD) { a = uWood; b = uBlack; } else if (m == M_VARNISH) { a = uRed; b = uWood; } else if (m == M_COPPER || m == M_RED) { a = uRed; b = uBlack; } else if (m == M_BRASS) { a = uTan; b = uRed; } else if ((m == M_SPRUCE && t < .78) || (m == M_BOXWOOD && t < .6)) { a = uTan; b = uWood; } else if (m == M_SPRUCE || m == M_BOXWOOD || m == M_GUT) b = uTan;
    else if (m == M_SCREEN || ((m == 0 || m == M_SILVER) && t < .6)) { a = uSecond; b = uBlack; }
  }
  vec3 paint(G g, vec2 px){
    if (beside(px, g, 2.2) > 0) return uBlack; if (g.bg) return uPaper; int wire = string(px, g); if (wire > 0) return wire == 3 ? uSun : wire == 4 ? uBlack : g.tone > .3 ? uCream : uSecond;
    vec3 a, b, c; float t = dot(g.n, normalize(-.62 * uRight + vec3(0., .62, 0.) + .42 * normalize(vec3(uView.x, 0., uView.z) + 1e-5))); // the light keeps its place on the page while the drawing turns
    if (g.kind == GROUND) c = thrown(g) || g.ndl < .3 ? uDrop : uFloor;
    else { inks(g, a, b); if (g.kind == CUT) c = a; else if (metal(g)) { float v = env(g); c = v > .86 ? uCream : v > .47 ? (g.mat == M_SILVER ? mix(uCream, uSecond, .35) : a) : v > .2 ? b : uBlack; } /* four hard bands */ else c = t > .3 && !thrown(g) ? a : b; }
    if (g.sound > 0.) c = t > .75 - .42 * g.sound ? uSun : g.sound > .5 ? uSun * vec3(.88, .64, .4) : c; // a second, darker yellow keeps the form
    // A bridge of the stencil divides two parts. A black thing gets a light edge where it looks to the light.
    bool other = false, open = false, dark = distance(c, uBlack) < .02;
    if (g.kind != GROUND) for (int i = 0; i < 8; i++) { ivec2 p = ivec2(px + RING[i] * 1.1 * uPx); float id = idAt(p); if (id == g.id) continue; if (id > .5 && id < g.id && kindAt(p) != GROUND && (g.sound < .15 || partOf(id).g > .15)) other = true; /* what sounds has its strip: a second border would hide a small thing */ if (dark && dot(RING[i], vec2(-.6, .8)) > .5 && zAt(p) > g.z + 3. * css2w()) open = true; }
    if (open && g.tone > .03) c = uSecond; else if (other) c = dark ? uSecond * .55 : uBlack; return pointed(c, uCream, px, g);
  }`,
};
