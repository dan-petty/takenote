// What the seven period styles share: GLSL functions that stand in front of the paint() of a style, and the roles of the lines.
export const TAKE = `
bool metal(G g){ return g.mat == M_BRASS || g.mat == M_COPPER || (g.mat == M_SILVER && g.tone > .45); } // a dark one is a painted plate
bool wood(int m){ return m == M_SPRUCE || m == M_VARNISH || m == M_ROSEWOOD || m == M_BOXWOOD; }
bool display(G g){ return g.mat == M_SCREEN && g.tone < .3; } // a lighter one is a circuit board
bool slimAt(ivec2 p){ return (int(texelFetch(t3, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).w * 3. + .5) & 1) == 1; }
bool jet(G g){ return g.kind != CUT && g.kind != GROUND && (g.mat == M_EBONY || g.mat == M_MARK || display(g)); } // a black thing: strokes on it are light, not dark
bool thrown(G g){ return g.sun < .5 && g.ndl > .05; } // in the shadow of another part
float css2w(){ return uPx / uPxW; } // world units in one css pixel
int kindAt(ivec2 p){ return int(texelFetch(t0, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).a * 255. + .5) >> 5; }

// How much dot(world, axis) changes on this surface in one css pixel, across the lines of equal value.
float slide(G g, vec3 axis){ float nv = max(dot(g.n, uView), .08); return css2w() * length(vec2(dot(axis, uRight - uView * dot(g.n, uRight) / nv), dot(axis, uUp - uView * dot(g.n, uUp) / nv))); }
// The ink of parallel lines of equal v, w css pixels wide; gl is the change of v in one css pixel. The lines belong to the object, and every second one gets thinner and goes
// as the view goes away, so the distance between them stays near gap. The soft edge is never narrower than a pixel of the buffer: then nothing shimmers.
float rule(float v, float gl, float gap, float w){
  float lev = log2(gap * max(gl, 1e-7)), l = floor(lev), st = exp2(l), k = floor(v / st + .5), s = .1 + .4 / uPx; if (mod(k, 2.) > .5) w *= 1. - lev + l;
  return smoothstep(s, -s, abs(v / st - k) * st / max(gl, 1e-7) - w * .5) * smoothstep(.15, .5, w);
}
// Round dots at 45 degrees that keep their places on the page. x and y: two sets, and the dots of one stand between those of the other. 1 is the middle of a dot.
// The dots repeat after a whole number of pixels: each one looks like the next, so there is no moire at any size.
vec2 lattice(vec2 px, float size){ vec2 a = (px - uAnchor) * 1.5708 / max(2., floor(size * uPx * .3536 + .5)); return vec2(cos(a.x) * cos(a.y), sin(a.x) * sin(a.y)); }
// cover: how much of the paper has ink. At one half the dots become a chessboard, and holes above it.
float dots(float f, float cover, float size){ float s = 1.8 / (size * uPx); return smoothstep(-s, s, f + (2. * cover - 1.) * (1. + s)); }
// Among tiny things, and on the strings of a piano that lie side by side, a pattern passes into the grey that it stands for.
float calm(G g, float grey, float pattern){ return g.slim || uAway > 0 ? grey : mix(grey, pattern, smoothstep(.5, 1., uFaint)); }

// A plain studio reflected in polished metal: bright ceiling, dark horizon, one window on the left, one black flag on the right. A simple ramp from light to dark never looks like brass.
float env(G g){
  vec3 r = reflect(-uView, g.n); float e = dot(r, uUp), a = dot(r, uRight), t = mix(.5, .92, smoothstep(.05, .7, e));
  t = mix(t, .62, smoothstep(-.2, -.7, e)); t *= 1. - .9 * exp(-pow((e + .02) / .13, 2.)) * smoothstep(1., .5, abs(a));
  t = mix(t, .1, smoothstep(.13, .07, abs(a - .42))); t = mix(t, 1., smoothstep(.14, .09, abs(a + .5))); return mix(t, .12, smoothstep(.93, .995, length(vec2(e, a)) * step(dot(r, uView), 0.)));
}
float shine(G g, float p){ return g.soft > 0 ? 0. : pow(max(0., dot(g.n, normalize(uLight + uView))), p); }

// The second sign of a part that sounds: a strip of r css pixels around it, on the thing that lies behind. A color alone is not enough. 1: strip, 2: strip beside a string or a wire. Ink there would hide the string, so it gets a gap.
int beside(vec2 px, G g, float r){
  if (uLoud < .15 || alone(px, g)) return 0; r *= clamp(1.4 * uFine, .55, 1.); float k = 1.2 * r * css2w(); for (int i = 0; i < 8; i++) { ivec2 p = ivec2(px + RING[i] * r * uPx); float id = idAt(p); if (id > .5 && id != g.id && partOf(id).g > g.sound + .15 && zAt(p) < g.z + k) { float gone = goneAt(p); if (gone > 0. && idAt(ivec2(px + RING[i] * r * (1. - gone) * uPx)) != id) continue; /* the strip goes with the note */ if (!slimAt(p)) return 1; if (partOf(idAt(ivec2(px + RING[i] * r * .45 * uPx))).g > g.sound + .15) return 2; } } return 0;
}
// A string or a wire is too thin for light and shadow. 0: this is no string, or one in a crowd (the strings of a piano on a small picture are a surface and not lines), 1: a light one or one over something dark, 2: a dark line, 3: it sounds, 4: the gap between two that sound, or a harp would become a flag.
int string(vec2 px, G g){
  if (!g.slim) return 0; if (g.sound > .1) { for (int i = 0; i < 8; i++) { float id = idAt(ivec2(px + RING[i])); if (id != g.id && partOf(id).g > .1) return 4; } return 3; }
  vec2 d = vec2(-dot(g.grain, uUp), dot(g.grain, uRight)); d *= 2.4 * uPx / max(length(d), .01); if (slimAt(ivec2(px + d)) && slimAt(ivec2(px - d))) return 0; for (int i = 0; i < 2; i++) { ivec2 p = ivec2(i > 0 ? px + d : px - d); if (idAt(p) > .5 && !slimAt(p) && texelFetch(t0, p, 0).r < .2) return 1; } return 2;
}
// The border between two black parts, such as the keys of a harpsichord: ink on ink shows nothing, so a light line stands there. On one side only, or narrow keys would turn white.
bool seam(vec2 px, G g){
  if (g.mat != M_EBONY || g.sound > 0.) return false; for (int i = 0; i < 4; i++) { ivec2 p = off(px, RING[i], uPart * .7); vec4 a = texelFetch(t0, clamp(p, ivec2(0), ivec2(uRes) - 1), 0); if (idAt(p) > g.id && a.r < .2 && (int(a.a * 255. + .5) & 31) == 0) return true; } return false;
}
// The part under the pointer: a band of ink inside its border, and a little ink on its face when it is silent.
vec3 pointed(vec3 c, vec3 ink, vec2 px, G g){
  if (!g.marked) return c; for (int i = 0; i < 8; i++) if (partOf(idAt(ivec2(px + RING[i] * 1.7 * uPx))).r < .5) return ink; return g.sound > 0. ? c : mix(c, ink, .14);
}
`;

/** The true colors of the materials: one table for all styles that photograph in color. What somebody has painted or sewn has the two colors of the style. */
export const STUFF = `
bool glossy(G g){ return g.mat == M_VARNISH || g.mat == M_ROSEWOOD || g.mat == M_IVORY || (g.mat == M_PAINT && g.tone > .52) || g.mat == M_SCREEN || (g.mat == M_EBONY && g.tone > .03); }
vec3 stuff(G g){
  int m = g.mat; float t = g.tone;
  if (m == M_BRASS) return vec3(.85, .65, .32) * (.38 + .93 * t); if (m == M_SILVER) return vec3(.90, .90, .89) * (.3 + .8 * t); if (m == M_COPPER) return vec3(.76, .42, .28) * (.5 + t);
  if (m == M_IVORY) return vec3(.94, .91, .83); if (m == M_SKIN) return vec3(.95, .89, .77); if (m == M_TAN) return mix(vec3(.93, .70, .52), vec3(1., .86, .69), smoothstep(.7, .8, t)); if (m == M_FELT) return mix(uSecond * .6, vec3(.93, .91, .85), smoothstep(.45, .85, t));
  if (m == M_GUT) return mix(vec3(.84, .68, .36), vec3(.95, .92, .85), smoothstep(.82, .96, t)); if (m == M_PAINT) return uFirst * (.12 + 1.6 * t); if (m == M_CLOTH) return uSecond * (.3 + 1.4 * t); if (m == M_CALM) return uThird * (.4 + t); if (m == M_RED) return vec3(.74, .24, .15) * (.45 + 1.1 * t); if (m == M_SILVERED) return vec3(.84, .79, .71) * (.3 + .9 * t); if (m == M_SCREEN) return t < .3 ? vec3(.05, .11, .12) : vec3(.2, .75, .42) * t;
  if (m == M_WALL) return uWall * (.3 + t); if (m == M_EBONY) return vec3(.022, .02, .022) + .34 * t; if (!wood(m)) return mix(vec3(.05), vec3(.93, .92, .90), t);
  return m == M_SPRUCE ? mix(vec3(.78, .52, .22), vec3(.88, .72, .47), smoothstep(.74, .84, t)) : m == M_VARNISH ? vec3(.58, .25, .12) * (.3 + 1.4 * t) : m == M_ROSEWOOD ? vec3(.31, .18, .12) * (.6 + 1.7 * t) : mix(vec3(.48, .26, .14), vec3(.90, .73, .50), smoothstep(.35, .85, t));
}
// What is soft or old, see SOFT in core/materials.js, in the place of all gloss. Light goes into wool, linen, hair and skin and comes out beside, so it reaches a little around the edge of the form, and the dark side begins slowly. The short fibres at the outline of wool and hair catch some of it. g.nap is the thing itself: spots in felt and leather, lines along hair. Skin has none, and its dark side is a little redder.
// base, lamp, dark: how bright this is without the lamp, how much the lamp adds, and how much of that is left in the shadow of another part.
vec3 supple(G g, vec3 b, float base, float lamp, float dark){
  float l = max(0., (g.ndl + .3) / 1.3) * mix(1., mix(dark, 1., g.sun), smoothstep(0., .25, g.ndl)), rim = 1. - max(0., dot(g.n, uView)); vec3 c = b * (base + lamp * l); if (g.mat == M_TAN) return c * mix(vec3(1.07, .96, .9), vec3(1.), smoothstep(0., .5, l));
  c *= 1. + (g.soft == S_HAIR ? .12 : g.soft == S_WORN ? .06 : g.tone > .8 ? .03 /* white linen: a spot there is dirt */ : .085) * g.nap; return g.soft == S_WORN ? c : c + mix(b, vec3(.8), .25) * .21 * rim * rim * (.3 + .7 * l);
}
`;

/** reach: so many css pixels a thing changes what is beside it: its lines, its glow and the shadow that it throws on the paper. A moving part is drawn again with so much around it. */
export const base = { aoRadius: .05, glow: 0, ss: 2, reach: 12 };
/** The lines of a style. ink: contours and leaders. sound: what swings, in the color that nothing else has. other: a color for paths that carry something. edge: the color around the sounding line. */
export const roles = (ink, sound, other, edge) => ({
  ink: { color: ink, width: 1.2 }, ghost: { color: ink, width: .9, alpha: .55, dash: [5, 3], hidden: .3 }, assembly: { color: ink, width: 1.2, dash: [8, 5], hidden: 0 },
  signal: { color: other, width: 2.2, hidden: .5, pulse: [90, 12, 60], pulseColor: ink }, fibre: { color: other, width: 2.6, hidden: .6, pulse: [120, 14, 90], pulseColor: ink },
  sound: { color: sound, width: 6.4, edge, edgeWidth: 1.3, hidden: .7 }, swing: { color: sound, width: 1.2, alpha: .8, dash: [2, 4], hidden: .4 },
});
/** The three signs of music that no font of the periods has come from Libertinus Serif: there they stand on the line of the letters. Those of Noto Music hang below it. */
export const type = (name, rest) => `"${name}", "Libertinus Serif", ${rest}`;
