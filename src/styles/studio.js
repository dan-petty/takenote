// A photograph for a museum of today: one large soft lamp above on the left, a gray sweep without a horizon, true colors, and no contour. The colors were measured in open photographs of the Metropolitan Museum of Art; varnish is a little redder than there and old spruce a little yellower, or all wood would be one brown. What people paint is wine red, leather is dark gray, and most clothes are a cool sage gray.
import { STUFF, TAKE, base, roles, type } from './lib.js';
const ink = '#56162f', paper = '#dcdddc', second = '#4f565d', third = '#a9b7ae', quiet = '#cfc7cb';
export default {
  ...base, id: 'studio', name: 'Studio', scheme: 'light', note: 'Soft light on a gray sweep and true colors, from the object photographs of a museum', aoRadius: .1, reach: 85, fine: .7,
  css: { paper, ink, soft: '#5a4850', second, third, quiet, signal: '#7a1fd0', font: type('Instrument Sans', 'system-ui, sans-serif'), label: type('Instrument Sans', 'system-ui, sans-serif'), size: '14.5px', 'label-size': '14px', line: 1, display: '"Instrument Serif", "Instrument Sans", serif', 'head-weight': 400, 'key-white': '#f6f6f4', 'key-black': '#1b1c1e' },
  edge: { sil: .9, part: .7, crease: .6, creaseCos: .8, jump: 7 }, light: [-.45, .85, .4], roles: roles(ink, '#8b2bff', '#4f565d', '#fbfbfa'),
  uniforms: { uTop: '#d2d4d5', uLow: '#e7e8e8', uInk: ink, uLamp: '#a445ff', uFirst: '#7c2848', uThird: third, uSecond: '#78828c' /* on a thing: the gray of the letters would be black there */, uMark: '#6e4a58', uWall: '#5d625e' },
  paint: `${TAKE}${STUFF}
  // An angle for each pixel, spread so that neighbors differ much: a soft shadow of few samples then looks smooth, and not like sand.
  float spin(vec2 px){ return 6.2832 * fract(52.9829189 * fract(dot(floor(px), vec2(.06711056, .00583715)))); }
  // The edge of a shadow on the ground is soft: the mean of twelve places around, turned in each pixel. Where the first four agree, there is no edge.
  float soft(vec2 px, G g){ float s = g.sun, n = 1., a = spin(px); for (int i = 0; i < 12; i++) { vec4 v = texelFetch(t0, clamp(ivec2(px + vec2(cos(a), sin(a)) * (4. + 26. * fract(float(i) * .4167)) * uPx), ivec2(0), ivec2(uRes) - 1), 0); a += 2.4; if (int(v.a * 255. + .5) >> 5 == GROUND) { s += v.b; n++; } if (i == 3 && (s == 0. || s == n)) break; } return s / n; }
  // The thing floats before the sweep and throws a wide shadow on it, down and to the right. The small copies of the shadow buffer have the paper in their blue part, so each read is the mean of a wide place. The first read says that no thing is near: most of the sheet has no shadow.
  float open(vec2 px, float lod){ return textureLod(tAO, px * .5 / vec2(textureSize(tAO, 0)), lod).b; }
  float thrownBack(vec2 px){ float r = 34. * uPx, lod = log2(r); px += vec2(-14., 34.) * uPx; if (open(px, ceil(lod)) > .999) return 0.; float s = open(px, lod - 2.); for (int i = 0; i < 8; i++) s += open(px + RING[i] * r * (i < 4 ? .72 : .45), lod - 2.); return 1. - s / 9.; }
  vec3 paint(G g, vec2 px){
    int by = beside(px, g, 1.7); if (by > 0) return by == 1 ? vec3(.2, .05, .36) : vec3(1., .97, .93); vec3 back = mix(uLow, uTop, smoothstep(.25, 1.1, px.y / uRes.y));
    if (g.bg) return back * (1. - .18 * thrownBack(px));
    if (g.kind == GROUND) return pointed(g.ndl < .3 ? back * .93 : back * mix(.62, 1.02, soft(px, g)) * mix(.6, 1., g.ao), uInk, px, g);
    int wire = string(px, g); if (wire > 2) return wire == 3 ? uLamp : vec3(1., .97, .93); E e = edges(px, g); int m = g.mat; bool black = m == M_EBONY && g.kind != CUT; vec3 b = m == M_MARK ? uMark : stuff(g), c;
    if (g.kind == CUT) c = mix(b, vec3(.95), .35) * mix(1., .72, hatch(anchored(px).x + anchored(px).y, .2, 6.));
    else if (metal(g)) { float t = env(g); if (m == M_SILVER) t = mix(t, 1., .38); c = (b * mix(.12, 1.12, pow(t, 1.5)) + .3 * smoothstep(.95, 1., t)) * mix(.72, 1., g.sun) * mix(.6, 1., g.ao); } // silver stands in a tent of light
    else if (g.soft > 0) c = supple(g, b, .42 + .08 * max(0., -dot(g.n, uUp)), .62, 0.) * mix(.4, 1., g.ao);
    else { c = b * (.42 + .62 * max(0., g.ndl) * g.sun + .08 * max(0., -dot(g.n, uUp))); if (glossy(g)) c += shine(g, black ? 70. : 45.) * .42 * g.sun + pow(1. - max(0., dot(g.n, uView)), 4.) * .22; c *= mix(.4, 1., g.ao); }
    if (g.sound > 0.) c = mix(c, uLamp * min(1.12, .78 + .75 * dot(c, vec3(.3, .55, .15))), min(.95, .4 + .6 * g.sound)); // the color of the lamp changes, and the form stays
    return pointed(mix(c, c * .45, max(e.part, e.crease * .4) * .55), uInk, px, g);
  }`,
};
