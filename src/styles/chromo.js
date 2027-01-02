// A color lithograph, as on the cards and labels of the 1880s: white card, a flat yellow, a flat violet for painted things, a flat pale peach for most clothes and for land, and over them red, leaf green and dark stones with round dots that stand side by side. The dark stone and the contour are violet, a new dye of that century; only on wood the dark dots are brown. What sounds is a cold pink red: a warm red would look like wood to a person who does not see red and green well.
import { TAKE, base, roles, type } from './lib.js';
const ink = '#4b2168', paper = '#fcf9f3', second = '#78b04c', third = '#f6d7cb', quiet = '#e6ddf0', sound = '#d6006f';
export default {
  ...base, id: 'chromo', name: 'Lithograph', scheme: 'light', note: 'Violet and leaf green dots over flat yellow, with a dark violet line, from the color lithographs of the 1880s', fine: .6,
  css: { paper, ink, soft: '#6d5590', second, third, quiet, signal: '#b5005c', font: type('Besley', 'Georgia, serif'), label: type('Besley', 'Georgia, serif'), size: '14px', 'label-size': '14px', line: 1.1, display: '"Vast Shadow", "Besley", serif', 'head-weight': 400, 'name-width': 8.2, 'key-white': '#fffdf8', 'key-black': '#2e1340' },
  edge: { sil: 1.3, part: 1.1, crease: .9, creaseCos: .82, jump: 5 }, light: [-.5, .75, .45], roles: roles(ink, sound, '#3f7a3a', paper),
  uniforms: { uPaper: paper, uYel: '#f6c93c', uRed: '#d6472b', uFirst: '#9f78cb', uSecond: second, uThird: third, uBro: '#9c5a2e', uKey: ink, uVer: sound, uTan: '#eeb878', uWall: '#a99bb8' },
  paint: `${TAKE}
  // How much of the paper each stone covers: yellow (or the one flat ink of the part), red, green, dark: brown on wood, or else violet.
  vec4 stones(G g){
    int m = g.mat; float o = 1. - g.ao, t = g.tone, s = 1. - clamp(.42 + .62 * g.ndl * mix(.25, 1., g.sun), 0., 1.) * mix(.6, 1., g.ao), deep = smoothstep(.45, 1., s);
    if (g.kind == GROUND) { float k = thrown(g) ? 1. : g.ndl < .3 ? .7 : 0.; return vec4(.04 + .1 * o, 0., .4 * k + .3 * o, .35 * o * o); } if (g.kind == CUT) return vec4(.5, .3, 0., 0.);
    if (metal(g)) { float v = env(g); s = 1. - v * mix(.75, 1., g.sun); return m == M_BRASS ? vec4(.95 - .5 * smoothstep(.75, 1., v), .1 + .55 * s, 0., .85 * smoothstep(.35, .95, s)) : m == M_COPPER ? vec4(.6, .35 + .6 * s, 0., .85 * smoothstep(.4, .95, s)) : vec4(.05, .02, 0., .05 + .6 * s * s); }
    if (m == M_EBONY || display(g)) return vec4(0., .1, 0., 1. - .3 * shine(g, 8.) * step(.03, t)); if (m == M_MARK) return vec4(0., 0., 1., .1);
    if (m == M_SPRUCE) return vec4(mix(.92, .6, smoothstep(.74, .84, t)), .1 + .26 * s, 0., .1 * s + .6 * deep); if (m == M_VARNISH) return vec4(.95, .06 + .2 * s, 0., .68 + 1.3 * (.5 - t) + .4 * smoothstep(.2, 1., s)); if (m == M_ROSEWOOD) return vec4(.5, .3, 0., .88 + .12 * s);
    if (m == M_BOXWOOD) return vec4(.8, .1 + .2 * s, 0., .55 * smoothstep(.75, .45, t) + .08 * s + .5 * deep); if (m == M_GUT) return vec4(mix(.85, .3, smoothstep(.82, .96, t)), .08 + .2 * s, 0., .5 * deep); if (m == M_SKIN || m == M_IVORY) return vec4(.1 + .3 * s, .02 + .12 * s, 0., .1 * s + .4 * deep);
    if (m == M_WALL) return vec4(1., 0., .3 * s, .4 * deep); if (m == M_GRIZZLED) return vec4(.1, .06 + .06 * s, 0., .2 + .3 * s + .4 * deep); if (m == M_TAN) return vec4(.56 + 2.4 * (.8 - t) + .12 * s, .2 * s, 0., .35 * deep); if (m == M_RED) return vec4(.9, .62 + .35 * s, 0., .5 * (.5 - t) + .6 * deep); if (m == M_SILVERED) return vec4(.12 + .1 * s, 0., 0., .2 + .35 * s + .4 * deep); if (m == M_PAINT) return vec4(1., 0., 0., .06 + 2.2 * max(0., .52 - t) + .5 * deep); if (m == M_CALM) return vec4(1., 0., 0., .03 + .12 * s + .5 * deep); if (m == M_CLOTH) return vec4(.05, 0., .7 + .5 * s, .05 + .9 * max(0., .46 - t) + .5 * deep); if (m == M_SCREEN || (m == M_FELT && t < .6)) return vec4(.8, 0., .9, .15 + .5 * deep); // on yellow the green is that of young leaves
    float k = smoothstep(.8, .25, t); return vec4(.05 + .1 * s, .04 * k, 0., .04 + .2 * s + .3 * deep + .9 * k); // a grey is dots of the dark stone
  }
  vec3 paint(G g, vec2 px){
    if (beside(px, g, 2.4) > 0) return uPaper; E e = edges(px, g); float line = max(e.sil, max(e.part * .9, e.crease * .6)) * uFaint * .92; if (g.bg) return mix(uPaper, uKey, line);
    int wire = string(px, g); if (wire > 0) return wire == 3 ? uVer : wire == 2 ? uKey : uPaper; if (seam(px, g)) return mix(uKey, uPaper, .45);
    float size = 5. * uFine; vec2 f = lattice(px, size); vec4 k = stones(g); k.yz *= 1. - .8 * g.sound; k.w *= 1. - .72 * g.sound; // less ink over a part that sounds, so its red is seen
    #define stone(at, cover) calm(g, cover, dots(at, cover, size))
    vec3 c = uPaper * mix(vec3(1.), g.mat == M_TAN ? uTan : g.mat == M_WALL ? uWall : g.mat == M_PAINT ? uFirst : g.mat == M_CALM ? uThird : uYel, k.x) * mix(vec3(1.), uRed, .9 * stone(f.x, k.y)) * mix(vec3(1.), uSecond, .92 * stone(-f.x, k.z)); if (g.sound > 0.) c = mix(c, uVer, stone(f.x, g.sound));
    vec3 dark = wood(g.mat) || g.mat == M_SILVERED ? uBro : uKey; c = mix(c, dark * (.42 + .58 * c / uPaper), .95 * stone(f.y, min(k.w, 1.))); return pointed(mix(c, uKey, line), uKey, px, g); // the dark ink lets those below come through a little
  }`,
};
