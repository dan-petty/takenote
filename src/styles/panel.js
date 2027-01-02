// The front of a synthesizer, 1968 to 1999: matte black with thin turquoise lines, a floor of dark purple, true colors in flat light, gray lavender for what is large, and only what sounds glows. Its light is yellow: a red one looks like wood to a person who does not see red and green well.
import { STUFF, TAKE, base, roles, type } from './lib.js';
const ink = '#c8ece8', paper = '#1c1d1d', first = '#45bdb6', second = '#c9489a', third = '#7d7a99', quiet = '#2f4a4a', led = '#ffec28';
export default {
  ...base, id: 'panel', name: 'Panel', scheme: 'dark', note: 'Matte black with turquoise print, magenta and yellow lights, from the synthesizers of the 1970s and 1980s', glow: 1.1, reach: 44, fine: .6,
  css: { paper, ink, soft: '#9db5b3', second, third, quiet, signal: '#ffe94a', font: type('Barlow', 'system-ui, sans-serif'), label: type('Barlow', 'system-ui, sans-serif'), size: '15.5px', 'label-size': '15px', line: 1.1, display: '"Baumans", "Barlow", sans-serif', 'head-weight': 400, 'key-white': '#d9d5d2', 'key-black': '#0d0e0e' },
  edge: { sil: 1.5, part: 1, crease: .8, creaseCos: .82, jump: 6 }, light: [-.35, .9, .3], roles: roles(ink, led, first, '#0d0e0e'),
  uniforms: { uPaper: paper, uLine: ink, uLed: led, uFirst: first, uThird: third, uSecond: second, uPlate: '#3a2140', uWall: '#b9a9cf' },
  paint: `${TAKE}${STUFF}
  // A tube with one bright trace on its grid.
  vec3 tube(G g){
    vec3 s = normalize(cross(vec3(0, 1, 0), g.n) + 1e-5), t = cross(g.n, s); float k = exp2(floor(log2(1. / (css2w() * 9.)))), u = dot(g.w, s) * k, v = dot(g.w, t) * k; vec2 f = abs(fract(vec2(u, v)) - .5) * 2.; float y = sin(u * 1.2) * 1.1 + sin(u * 3.6) * .35;
    return vec3(.015, .05, .055) + vec3(.05, .2, .2) * step(.9, max(f.x, f.y)) + vec3(.45, 1., .92) * .95 * smoothstep(.45, 0., abs(fract((v - y) / 6.) - .5) * 6.);
  }
  vec3 paint(G g, vec2 px){
    if (beside(px, g, 2.2) > 0) return uPaper * .25; vec2 q = anchored(px); if (g.bg) { vec2 f = abs(fract(q / 96. + .5) - .5) * 96.; return mix(uPaper, uLine, min(f.x, f.y) < .5 && max(f.x, f.y) < 4. ? .2 : 0.); } // small printed crosses
    if (g.kind == GROUND) { // the front plate, with a printed scale of thin lines that belongs to the ground
      if (g.ndl < .5) return uPlate * .6; float a = rule(g.w.x, slide(g, vec3(1, 0, 0)), 64., 1.), b = rule(g.w.z, slide(g, vec3(0, 0, 1)), 64., 1.); return pointed(mix(uPlate * mix(.7, 1., g.sun) * mix(.55, 1., g.ao), uLine, .16 * max(a, b) * g.sun), uLine, px, g); }
    if (string(px, g) == 4) return uPaper * .25; E e = edges(px, g); vec3 b = g.mat == M_MARK ? uFirst : stuff(g), c; if (g.mat == M_VARNISH) b *= vec3(.82, 1.08, 1.1); /* walnut, like the case of a synthesizer */ bool black = g.mat == M_EBONY && g.kind != CUT;
    if (g.kind == CUT) c = mix(b * .5 + .12, uLine, .5 * hatch(q.x + q.y, .24, 6.)); else if (display(g)) c = tube(g);
    else if (metal(g)) { float t = env(g); if (g.mat == M_SILVER) t = mix(t, 1., .22); c = b * mix(.14, 1.12, t * t) * mix(.75, 1., g.sun) + .35 * smoothstep(.93, 1., t); }
    else if (g.soft > 0) c = supple(g, b, .34 + .12 * max(0., dot(g.n, uView)), .72, .35) * mix(.45, 1., g.ao);
    else c = b * (.34 + .72 * max(0., g.ndl) * mix(.35, 1., g.sun) + .12 * max(0., dot(g.n, uView))) * mix(.45, 1., g.ao) + (glossy(g) ? shine(g, black ? 60. : 30.) * (black ? .55 : .28) : .05 * shine(g, 20.)) * g.sun;
    if (g.sound > 0.) c = mix(c, uLed * min(1.15, .74 + .75 * dot(c, vec3(.3, .55, .15))), min(1., g.sound * .97)); // it glows, and the form stays
    float light = e.sil * smoothstep(-.35, .5, dot(g.n, uUp) - .35 * dot(g.n, uRight)); // a printed line only on the upper left side
    c = mix(c, uLine, .9 * light); return pointed(mix(c, black ? uLine * .45 : c * .35, max(e.part, e.crease * .6) * (1. - light) * .8), uLine, px, g);
  }`,
  // Only the yellow of the light has so much more green than blue, so nothing else gets a halo.
  finish: 'vec3 finish(vec3 c, vec3 glow, vec2 px){ return c + max(0., glow.g - 2.5 * glow.b) * vec3(1.1, 1., .15) * (1. - c); }',
};
