// What the seven period styles share: GLSL functions that stand in front of the paint() of a style, and the roles of the lines.
export const TAKE = `
bool metal(G g){ return g.mat == M_BRASS || g.mat == M_COPPER || (g.mat == M_SILVER && g.tone > .45); } // a dark one is a painted plate
bool wood(int m){ return m == M_SPRUCE || m == M_VARNISH || m == M_ROSEWOOD || m == M_BOXWOOD; }
bool display(G g){ return g.mat == M_SCREEN && g.tone < .3; } // a lighter one is a circuit board
bool slimAt(ivec2 p){ return (int(texelFetch(t3, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).w * 3. + .5) & 1) == 1; }
bool thrown(G g){ return g.sun < .5 && g.ndl > .05; } // in the shadow of another part
float css2w(){ return uPx / uPxW; } // world units in one css pixel
int kindAt(ivec2 p){ return int(texelFetch(t0, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).a * 255. + .5) >> 4; }

// How the normal turns in one css pixel along d. Zero on a flat face.
vec3 bend(vec2 px, vec2 d, G g){
  ivec2 a = ivec2(px + d * uPx), b = ivec2(px - d * uPx); vec3 na = nAt(a), nb = nAt(b); float l = length(d);
  bool A = idAt(a) == g.id && dot(na, g.n) > .6, B = idAt(b) == g.id && dot(nb, g.n) > .6;
  return A && B ? (na - nb) / (2. * l) : A ? (na - g.n) / l : B ? (g.n - nb) / l : vec3(0.);
}
// Change of dot(world, axis) on this surface for one css pixel to the right and up.
vec2 slide(G g, vec3 axis){ float nv = max(dot(g.n, uView), .08); return css2w() * vec2(dot(axis, uRight - uView * dot(g.n, uRight) / nv), dot(axis, uUp - uView * dot(g.n, uUp) / nv)); }
// The nearest line of equal v; gl is the change of v in one css pixel. The lines belong to the object, and every second one fades out as the view
// zooms out, so the distance between them stays near gap. d: css pixels to the line, on: its weight, r: two random numbers that stay with this line.
struct Line { float d, on; vec2 r; };
Line rule(float v, float gl, float gap){
  float lev = log2(gap * max(gl, 1e-7)), l = floor(lev), st = exp2(l), k = floor(v / st + .5); Line o; o.d = abs(v / st - k) * st / max(gl, 1e-7); o.on = mod(k, 2.) > .5 ? 1. - lev + l : 1.;
  for (int i = 0; i < 9 && k != 0. && mod(k, 2.) < .5; i++) { k *= .5; l++; }
  o.r = hash2(vec2(k, l)); return o;
}
float draw(Line l, float w){ w *= l.on; return w < .35 ? 0. : smoothstep(.3, -.3, l.d - w * .5); }
// The axis of the form at this place: the grain, or on a bent tube the side of the part around which the surface turns most here. nx, ny: bend() to the right and up.
vec3 along(G g, vec3 nx, vec3 ny){
  vec3 a = normalize(g.grain); if (g.turned) return a; vec3 b = normalize(cross(a, abs(a.y) < .9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), c = cross(a, b);
  #define turns(v) length(nx * dot(cross(v, g.n), uRight) + ny * dot(cross(v, g.n), uUp))
  float k = turns(a), l = turns(b), m = turns(c); return max(l, m) < (wood(g.mat) ? .02 : .0045) || k > .8 * max(l, m) ? a : l > m ? b : c; // the belly of a violin is nearly flat
}

// A plain studio reflected in polished metal: bright ceiling, dark horizon, one window on the left, one black flag on the right. A simple ramp from light to dark never looks like brass.
float env(G g){
  vec3 r = reflect(-uView, g.n); float e = dot(r, uUp), a = dot(r, uRight), t = mix(.5, .92, smoothstep(.05, .7, e));
  t = mix(t, .62, smoothstep(-.2, -.7, e)); t *= 1. - .9 * exp(-pow((e + .02) / .13, 2.)) * smoothstep(1., .5, abs(a));
  t = mix(t, .1, smoothstep(.13, .07, abs(a - .42))); t = mix(t, 1., smoothstep(.14, .09, abs(a + .5))); return mix(t, .12, smoothstep(.93, .995, length(vec2(e, a)) * step(dot(r, uView), 0.)));
}
float shine(G g, float p){ return pow(max(0., dot(g.n, normalize(uLight + uView))), p); }
// The same on a black thing. A flat plate that happens to look to the light must not turn white from edge to edge.
float gleam(vec2 px, G g, float p){ float s = shine(g, p); return s < .02 ? 0. : s * mix(.12, 1., smoothstep(0., .006, max(length(bend(px, vec2(2.5, 0.), g)), length(bend(px, vec2(0., 2.5), g))))); }
// Distance to the nearest seed of a jittered lattice, in cells. jit 0: a grid, 1: loose. The four cells around the place are enough for every dot that stands alone.
float seeds(vec2 q, float jit, float salt){
  vec2 c = floor(q - .5); float t = 9.; for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 k = c + vec2(x, y), r = .5 + (hash2(k + salt) - .5) * jit; t = min(t, length(q - k - r)); } return t;
}
// Is there another part, or a big step, within r css pixels?
bool rim(vec2 px, G g, float r){ for (int i = 0; i < 8; i++) { ivec2 p = ivec2(px + RING[i] * r * uPx); if (idAt(p) != g.id || abs(zAt(p) - g.z) > 14. * r / uPxW) return true; } return false; }

// The second sign of a part that sounds: a strip of r css pixels around it, on the thing that lies behind. A color alone is not enough. 1: strip, 2: strip beside a string or a wire. Ink there would hide the string, so it gets a gap.
int beside(vec2 px, G g, float r){
  r *= clamp(1.4 * uFine, .55, 1.); float k = 1.2 * r * css2w(); for (int i = 0; i < 8; i++) { ivec2 p = ivec2(px + RING[i] * r * uPx); if (partOf(idAt(p)).g > g.sound + .15 && zAt(p) < g.z + k) { if (!slimAt(p)) return 1; if (partOf(idAt(ivec2(px + RING[i] * r * .45 * uPx))).g > g.sound + .15) return 2; } } return 0;
}
// A string or a wire is too thin for light and shadow. 0: this is no string, or one in a crowd (the strings of a piano on a small picture are a surface and not lines), 1: a light one or one over something dark, 2: a dark line, 3: it sounds, 4: the gap between two that sound, or a harp would become a flag.
int string(vec2 px, G g){
  if (!g.slim) return 0; if (g.sound > .1) { for (int i = 0; i < 8; i++) { float id = idAt(ivec2(px + RING[i])); if (id != g.id && partOf(id).g > .1) return 4; } return 3; }
  vec2 d = vec2(-dot(g.grain, uUp), dot(g.grain, uRight)); d *= 2.4 * uPx / max(length(d), .01); if (slimAt(ivec2(px + d)) && slimAt(ivec2(px - d))) return 0; for (int i = 0; i < 2; i++) { ivec2 p = ivec2(i > 0 ? px + d : px - d); if (idAt(p) > .5 && !slimAt(p) && texelFetch(t0, p, 0).r < .2) return 1; } return 2;
}
// The border between two black parts, such as the keys of a harpsichord: ink on ink shows nothing, so a light line stands there. On one side only, or narrow keys would turn white.
bool seam(vec2 px, G g){
  if (g.mat != M_EBONY || g.sound > 0.) return false; for (int i = 0; i < 4; i++) { ivec2 p = off(px, RING[i], uPart * .7); vec4 a = texelFetch(t0, clamp(p, ivec2(0), ivec2(uRes) - 1), 0); if (idAt(p) > g.id && a.r < .2 && (int(a.a * 255. + .5) & 15) == 0) return true; } return false;
}
// An angle for each pixel, spread so that neighbors differ much: a soft shadow of few samples then looks smooth, and not like sand.
float spin(vec2 px){ return 6.2832 * fract(52.9829189 * fract(dot(floor(px), vec2(.06711056, .00583715)))); }
// The part under the pointer: a band of ink inside its border, and a little ink on its face when it is silent.
vec3 pointed(vec3 c, vec3 ink, vec2 px, G g){
  if (!lit(g.id)) return c; for (int i = 0; i < 8; i++) if (!lit(idAt(ivec2(px + RING[i] * 1.7 * uPx)))) return ink; return g.sound > 0. ? c : mix(c, ink, .14);
}
`;

/** Noise that is fixed on the object and keeps its size on the screen, and the true colors of the materials: one table for all styles that print or photograph in color. */
export const STUFF = `
float figure(vec2 w, float size){ float L = log2(1. / (css2w() * size)), f = floor(L); vec2 q = w * exp2(f); return mix(vnoise(q), vnoise(q * 2. + 7.), L - f); }
bool glossy(G g){ return g.mat == M_VARNISH || g.mat == M_ROSEWOOD || g.mat == M_IVORY || g.mat == M_PAINT || g.mat == M_SCREEN || (g.mat == M_EBONY && g.tone > .03); }
vec3 stuff(G g){
  int m = g.mat; float t = g.tone;
  if (m == M_BRASS) return vec3(.85, .65, .32) * (.38 + .93 * t); if (m == M_SILVER) return vec3(.90, .90, .89) * (.3 + .8 * t); if (m == M_COPPER) return vec3(.76, .42, .28) * (.5 + t);
  if (m == M_IVORY) return vec3(.94, .91, .83); if (m == M_SKIN) return vec3(.95, .89, .77) * (.93 + .12 * figure(g.w.xz + g.w.yx, 46.)); if (m == M_FELT) return mix(vec3(.17, .32, .24), vec3(.93, .91, .85), smoothstep(.45, .85, t));
  if (m == M_GUT) return mix(vec3(.84, .68, .36), vec3(.95, .92, .85), smoothstep(.82, .96, t)); if (m == M_PAINT) return vec3(.36, .72, 1.) * t; if (m == M_SCREEN) return t < .3 ? vec3(.05, .11, .12) : vec3(.2, .75, .42) * t;
  if (m == M_EBONY) return vec3(.022, .02, .022) + .34 * t; if (!wood(m)) return mix(vec3(.05), vec3(.93, .92, .90), t);
  vec3 a = normalize(g.grain), s = normalize(cross(a, abs(dot(a, uView)) > .95 ? uUp : uView)); float u = dot(g.w, s), l = dot(g.w, a); Line f = rule(u, length(slide(g, s)), 4.2); float year = mix(.5, f.r.x, f.on) * smoothstep(2.4, .6, f.d); // year rings, always some pixels wide
  vec3 c = m == M_SPRUCE ? mix(vec3(.74, .43, .13), vec3(.88, .72, .47), smoothstep(.74, .84, t)) : m == M_VARNISH ? vec3(.62, .27, .08) * (.3 + 1.4 * t) : m == M_ROSEWOOD ? vec3(.33, .17, .10) * (.6 + 1.7 * t) : mix(vec3(.48, .26, .14), vec3(.90, .73, .50), smoothstep(.35, .85, t));
  float flame = m == M_VARNISH || m == M_BOXWOOD ? figure(vec2(l, u * .13), 17.) - .5 : 0.; // maple has flames across its grain
  return c * (1. - .17 * year + .42 * flame + .16 * (figure(vec2(u, l * .22), 26.) - .5));
}
`;

export const base = { ao: 1, aoRadius: .05, glow: 0, ss: 2 };
/** The lines of a style. ink: contours and leaders. sound: what swings, in the color that nothing else has. other: a color for paths that carry something. edge: the color around the sounding line. */
export const roles = (ink, sound, other, edge) => ({
  ink: { color: ink, width: 1.2 }, ghost: { color: ink, width: .9, alpha: .55, dash: [5, 3], hidden: .3 }, assembly: { color: ink, width: 1.2, dash: [8, 5], hidden: 0 },
  signal: { color: other, width: 2.2, hidden: .5, pulse: [90, 12, 60], pulseColor: ink }, fibre: { color: other, width: 2.6, hidden: .6, pulse: [120, 14, 90], pulseColor: ink },
  sound: { color: sound, width: 6.4, edge, edgeWidth: 1.3, hidden: .7 }, swing: { color: sound, width: 1.2, alpha: .8, dash: [2, 4], hidden: .4 },
});
/** The three signs of music that no font of the periods has come from Libertinus Serif: there they stand on the line of the letters. Those of Noto Music hang below it. */
export const type = (name, rest) => `"${name}", "Libertinus Serif", ${rest}`;
