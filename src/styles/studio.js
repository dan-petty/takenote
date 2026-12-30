// A photograph for a museum of today: one large soft lamp above on the left, a gray sweep without a horizon, true colors, and no contour. The colors were measured in open photographs of the Metropolitan Museum of Art.
import { STUFF, TAKE, base, roles, type } from './lib.js';
const ink = '#1b1c1e', paper = '#dcdddc';
export default {
  ...base, id: 'studio', name: 'Studio', scheme: 'light', note: 'Soft light on a gray sweep and true colors, from the object photographs of a museum', aoRadius: .1, fine: .7,
  css: { paper, ink, soft: '#3e4246', signal: '#983003', font: type('Instrument Sans', 'system-ui, sans-serif'), label: type('Instrument Sans', 'system-ui, sans-serif'), size: '14.5px', 'label-size': '14px', display: '"Instrument Serif", "Instrument Sans", serif', 'head-weight': 400, 'key-white': '#f6f6f4', 'key-black': ink },
  edge: { sil: .9, part: .7, crease: .6, creaseCos: .8, jump: 7 }, light: [-.45, .85, .4], roles: roles(ink, '#e2500f', '#4a6f8c', '#fbfbfa'),
  uniforms: { uTop: '#d2d4d5', uLow: '#e7e8e8', uInk: ink, uWarm: '#ff6a1f', uMark: '#3c566a' },
  paint: `${TAKE}${STUFF}
  // The edge of a shadow is soft: the mean of twelve places around, turned in each pixel.
  float soft(vec2 px, G g){ float s = g.sun, n = 1., a = spin(px); for (int i = 0; i < 12; i++) { ivec2 p = ivec2(px + vec2(cos(a), sin(a)) * (4. + 26. * float(i) / 12.) * uPx); a += 2.4; if (idAt(p) == g.id) { s += texelFetch(t0, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).b; n++; } } return s / n; }
  // The thing floats before the sweep and throws a wide shadow on it, down and to the right. Four places say if any shadow is near: most of the sheet has none.
  float thrownBack(vec2 px){ float s = 0., a = spin(px); for (int i = 0; i < 12; i++) { ivec2 p = ivec2(px + (vec2(-14., 34.) + vec2(cos(a), sin(a)) * 34. * sqrt(fract(float(i) * .4167 + .96))) * uPx); a += 2.4; if (idAt(p) > .5) s++; if (i == 3 && s < .5) return 0.; } return s / 12.; }
  vec3 paint(G g, E e, vec2 px){
    vec3 back = mix(uLow, uTop, smoothstep(.25, 1.1, px.y / uRes.y)); int by = beside(px, g, 1.7); if (by > 0) return by == 1 ? vec3(.36, .11, .02) : vec3(1., .97, .93);
    if (g.bg) return back * (1. - .18 * thrownBack(px));
    if (g.kind == GROUND) return g.ndl < .3 ? back * .93 : back * mix(.62, 1.02, soft(px, g)) * mix(.6, 1., g.ao);
    int m = g.mat; bool black = m == M_EBONY && g.kind != CUT; vec3 b = m == M_MARK ? uMark : stuff(g), c; float lit = (.42 + .62 * max(0., g.ndl) * g.sun + .08 * max(0., -dot(g.n, uUp))) * mix(.4, 1., g.ao);
    if (g.kind == CUT) c = mix(b, vec3(.95), .35) * mix(1., .72, hatch(anchored(px).x + anchored(px).y, .2, 6.));
    else if (metal(g)) { float t = env(g); if (m == M_SILVER) t = mix(t, 1., .38); c = (b * mix(.12, 1.12, pow(t, 1.5)) + .3 * smoothstep(.95, 1., t)) * mix(.72, 1., g.sun) * mix(.6, 1., g.ao); } // silver stands in a tent of light
    else { c = b * lit; if (glossy(g)) c += (shine(g, black ? 70. : 45.) * .42 * g.sun + pow(1. - max(0., dot(g.n, uView)), 4.) * .22) * mix(.4, 1., g.ao); if (m == M_FELT) c *= .9 + .2 * vnoise(anchored(px) / 1.3); }
    int wire = string(px, g); if (wire > 2) return wire == 3 ? uWarm : vec3(1., .97, .93); if (g.sound > 0.) c = mix(c, uWarm * min(1.12, .66 + .85 * dot(c, vec3(.3, .55, .15))), min(.95, .4 + .6 * g.sound)); // the color of the lamp changes, and the form stays
    return pointed(mix(c, c * .45, max(e.part, e.crease * .4) * .55), uInk, px, g);
  }`,
};
