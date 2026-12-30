// A color lithograph, as on the cards and labels of the 1880s: four stones, yellow, red, blue and brown, each with thousands of dots by hand, and none of them fits quite well. The contour is brown and broken.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#43281d', paper = '#ece0d2';
export default {
  ...base, id: 'chromo', name: 'Lithograph', scheme: 'light', note: 'Four stones with dots set by hand, from the color lithographs of the 1880s', fine: .6,
  css: { paper, ink, soft: '#74533f', signal: '#b02a1c', font: type('Besley', 'Georgia, serif'), label: type('Besley', 'Georgia, serif'), size: '14px', 'label-size': '14px', display: '"Vast Shadow", "Besley", serif', 'head-weight': 400, 'name-width': 8.2, 'key-white': '#f8f0e6', 'key-black': ink },
  edge: { sil: 1.3, part: 1.1, crease: .9, creaseCos: .82, jump: 5 }, light: [-.5, .75, .45], roles: roles(ink, '#d92a17', '#2c6274', paper),
  uniforms: { uPaper: paper, uYel: '#efc04a', uRed: '#c9402c', uBlu: '#5f9fb0', uBro: '#5a3424', uVer: '#e32112' },
  paint: `${TAKE}
  // How much of the paper each stone covers: yellow, red, blue, brown.
  vec4 stones(vec2 px, G g){
    if (g.bg) return vec4(0.); int m = g.mat; float o = 1. - g.ao, t = g.tone, s = 1. - clamp(.42 + .62 * g.ndl * mix(.25, 1., g.sun), 0., 1.) * mix(.6, 1., g.ao), deep = smoothstep(.45, 1., s);
    if (g.kind == GROUND) { float k = thrown(g) ? 1. : g.ndl < .3 ? .7 : 0.; return vec4(.03 + .2 * k + .3 * o, .02 + .05 * k, .02 + .38 * k + .3 * o, .35 * o * o); } if (g.kind == CUT) return vec4(.5, .3, 0., 0.);
    if (metal(g)) { float v = env(g); s = 1. - v * mix(.75, 1., g.sun); return m == M_BRASS ? vec4(.95 - .5 * smoothstep(.75, 1., v), .1 + .55 * s, 0., .85 * smoothstep(.35, .95, s)) : m == M_COPPER ? vec4(.6, .35 + .6 * s, 0., .85 * smoothstep(.4, .95, s)) : vec4(.05, .02, .12 + .5 * s, .7 * smoothstep(.45, 1., s)); }
    if (m == M_EBONY || display(g)) return vec4(.5, .7, .95, 1.) * (1. - .75 * gleam(px, g, 24.) * step(.03, t)); if (m == M_MARK) return vec4(0., 0., 1., .1);
    if (m == M_SPRUCE) return vec4(mix(.92, .6, smoothstep(.74, .84, t)), .1 + .26 * s, 0., .1 * s + .6 * deep); if (m == M_VARNISH) return vec4(.9, .62 + .35 * s, .05 * s, .15 + .5 * (.5 - t) + .75 * smoothstep(.3, 1., s)); if (m == M_ROSEWOOD) return vec4(.7, .75, .2, .4 + .5 * s);
    if (m == M_BOXWOOD) return vec4(.8, mix(.5, .16, smoothstep(.45, .75, t)) + .3 * s, 0., .08 * s + .65 * deep); if (m == M_GUT) return vec4(mix(.85, .3, smoothstep(.82, .96, t)), .08 + .2 * s, 0., .5 * deep); if (m == M_SKIN || m == M_IVORY) return vec4(.1 + .3 * s, .02 + .12 * s, .02 + .1 * s, .4 * deep);
    if (m == M_PAINT) return vec4(.1, .08, .95, .1 + .9 * (.55 - t) + .5 * deep); if (m == M_SCREEN || (m == M_FELT && t < .6)) return vec4(.8, 0., .9, .15 + .5 * deep); // green is blue and yellow dots
    float k = smoothstep(.8, .25, t); return vec4(.1 + .2 * s, .5 * k, .04 + .3 * s + .8 * k, .45 * deep + 1.1 * k * k); // a grey is blue dots, and more and more brown
  }
  float stone(vec2 q, float cover, float salt){ if (cover < .02) return 0.; float r = seeds(q / (4.3 * uFine) + (vnoise(q / 13. + salt) - .5) * .6, .62, salt); return smoothstep(.1, -.1, r - .8 * pow(min(cover, 1.), .62)); }
  vec3 paint(G g, E e, vec2 px){
    vec2 q = anchored(px); if (beside(px, g, 2.4) > 0) return uPaper; int wire = string(px, g); if (wire > 0) return wire == 3 ? uVer : wire == 2 ? uBro * .8 : uPaper; vec4 k = stones(px, g); vec2 l = px - vec2(1.1, .3) * uPx, m = px + vec2(1.1, .5) * uPx; float y = idAt(ivec2(l)) == g.id ? k.x : stones(l, sampleG(l)).x, b = idAt(ivec2(m)) == g.id ? k.z : stones(m, sampleG(m)).z, soft = g.bg || g.kind == GROUND ? .55 : 1.; // yellow and blue stick out at the sides
    vec3 c = uPaper * (1. + (fbm(q / 2.4) - .47) * .025); if (g.bg) { c *= 1. - vec3(.012, .03, .06) * smoothstep(.34, .22, seeds(q / 4., .7, 90.)); if (hash(floor(q / 1.4)) > .99992) c = uRed; } // a pale tint of loose dots lies over the sheet, with a stray speck
    c *= mix(vec3(1.), uYel, .95 * soft * stone(q, y, 3.)); c *= mix(vec3(1.), uRed / .97, .9 * stone(q + 1.7, k.y, 17.) * (1. - .8 * g.sound)); c *= mix(vec3(1.), uBlu, .85 * soft * stone(q + 3.1, b, 41.) * (1. - .8 * g.sound));
    if (g.sound > 0.) c = mix(c, uVer, max(stone(q, g.sound, 5.), step(.9, g.sound)) * .92); // a stone of its own, and less brown over it: a part that sounds gets lighter too
    c = mix(c, uBro * (.42 + .58 * c / uPaper), .95 * stone(q * 1.25, k.w * (1. - .72 * g.sound), 67.)); // the brown lets the inks below come through a little: over all three it is nearly black
    float line = max(e.sil, max(e.part * .9, e.crease * .6)) * uFaint * smoothstep(.1, .3, vnoise(q / 9.) + .25 - .4 * max(0., g.ndl)); c = mix(c, uBro * .8, line * .92); return pointed(seam(px, g) ? mix(c, uPaper, .45) : c, uBro, px, g);
  }`,
};
