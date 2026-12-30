// Shared shader library: read the buffers, find the edges, and lay down ink (hatch, dither).
import { ACCENT } from './materials.js';
export const LIB = `
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D t0, t1, t2, t3, tDepth, tAO; uniform vec2 uRes, uNearFar, uAnchor; uniform vec3 uMiddle; uniform mat4 uInvVP; // uMiddle: the middle of the drawing and its height, in pixels
uniform float uPx, uPxW, uSil, uPart, uCrease, uCreaseCos, uJump, uTime, uAoR, uFine, uFaint; uniform vec3 uLight, uView, uRight, uUp; uniform sampler2D tHot; // uFine: 1, or less when the things are small on the screen: lines and dots get finer with it. uFaint: a line cannot be finer than a pixel, so among tiny things (the whole field of instruments on a phone) the ink of the contours gets lighter instead: 1, down to .35

#define SOLID 0
#define CUT 1
#define GLASS 2
#define GROUND 3
#define WATER 4
#define SIGNAL 5
#define SCREEN 6
// Materials: the accents of core/materials.js, and the black things without an accent (ebony, plastic, lacquer).
${Object.entries(ACCENT).map(([k, n]) => `#define M_${k.toUpperCase()} ${n}`).join('\n')}
#define M_EBONY 16

// tone: 0 black .. 1 white, set by the model. ndl: -1..1. sun: 0 shadow .. 1 lit. n, w: world normal and position.
// z: distance along the view, world units. ao: 1 open .. 0 closed. bg: no geometry here.
// mat: the material, M_... above. sound: how strong the part sounds, 0 to 1. grain: the long axis of the part in the world, which is also the direction of the fibres of wood.
// slim: a string or a wire that is only some pixels wide: it has no contour and no shadow. turned: round about its grain, like a bell.
// mark: accent 4 is a sign on a thing that the reader looks for. In accent it counts as 1.
struct G { bool bg; float tone, ndl, sun, z, ao, id, sound; int kind, accent, mat; bool mark, slim, turned; vec3 n, w, grain; };
// 0..1 each. sil: outer contour and big depth steps. part: border between two parts. crease: fold inside a part.
struct E { float sil, part, crease; };

// tHot has one point for each id. r: the pointer marks this part. g: how strong it sounds.
vec2 partOf(float id){ int i = int(id + .5); return texelFetch(tHot, ivec2(i & 255, i >> 8), 0).rg; }
bool lit(float id){ return partOf(id).r > .5; }
#define hot(g) lit(g.id)

float idAt(ivec2 p){ vec2 v = texelFetch(t2, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).rg * 255.; return floor(v.x + .5) * 256. + floor(v.y + .5); }
float zAt(ivec2 p){ return mix(uNearFar.x, uNearFar.y, texelFetch(tDepth, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).r); }
vec3 nAt(ivec2 p){ return texelFetch(t1, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).xyz; }
vec3 worldAt(vec2 px, float d01){ vec4 w = uInvVP * vec4(px / uRes * 2. - 1., d01 * 2. - 1., 1.); return w.xyz / w.w; }

G sampleG(vec2 px){
  ivec2 p = ivec2(px); vec4 a = texelFetch(t0, p, 0); G g; g.id = idAt(p); g.bg = g.id < .5;
  g.tone = a.r; g.ndl = a.g * 2. - 1.; g.sun = a.b; int k = int(a.a * 255. + .5); g.kind = k >> 4; g.accent = k & 15; g.mat = g.accent == 0 && g.tone < .2 ? M_EBONY : g.accent; g.mark = g.accent == M_MARK; if (g.mark) g.accent = 1;
  g.sound = partOf(g.id).g; vec4 f = texelFetch(t3, p, 0); g.grain = f.xyz * 2. - 1.; int form = int(f.w * 3. + .5); g.slim = (form & 1) == 1; g.turned = form > 1; g.n = nAt(p); float d = texelFetch(tDepth, p, 0).r; g.z = mix(uNearFar.x, uNearFar.y, d); g.w = worldAt(px, d);
  vec2 h = 1. / uRes; g.ao = .25 * (texture(tAO, (px + vec2(1.5, .5) * 2.) * h).r + texture(tAO, (px + vec2(-.5, 1.5) * 2.) * h).r + texture(tAO, (px + vec2(-1.5, -.5) * 2.) * h).r + texture(tAO, (px + vec2(.5, -1.5) * 2.) * h).r);
  return g;
}

const vec2 RING[8] = vec2[8](vec2(1,0), vec2(-1,0), vec2(0,1), vec2(0,-1), vec2(.7071,.7071), vec2(-.7071,-.7071), vec2(.7071,-.7071), vec2(-.7071,.7071));
ivec2 off(vec2 px, vec2 d, float r){ vec2 q = d * max(r, 1.); return ivec2(floor(px + q)); }
// Line weight follows depth: uSil is the width of a contour, uPart and uCrease are thinner (all in buffer pixels).
// A small object with the hint "plain" gets one thin outline, drawn on one side only, and no folds: it does not clot into a blob. A slim one gets none, and none stands beside it.
bool plainAt(ivec2 p){ return texelFetch(t2, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).b > .5; }
vec2 tagAt(ivec2 p){ vec3 v = texelFetch(t2, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).rgb; return vec2(floor(v.x * 255. + .5) * 256. + floor(v.y * 255. + .5), v.z); } // id, plain
E edges(vec2 px, G g){
  E e = E(0., 0., 0.); if (g.slim) return e; float rs = uSil * .5, rp = uPart * .5, rc = uCrease * .5, r = max(rs, 1.) / uPxW; bool plain = plainAt(ivec2(px)); if (plain) rp *= .6;
  if (!plain) for (int i = 0; i < 8; i += 2) {
    ivec2 a = off(px, RING[i], rs), b = off(px, RING[i + 1], rs); vec2 A = tagAt(a), B = tagAt(b); if (max(A.y, B.y) > .5) continue;
    if ((A.x < .5) != g.bg || (B.x < .5) != g.bg) { e.sil = 1.; break; }
    if (!g.bg && abs(zAt(a) + zAt(b) - 2. * g.z) > uJump * r * 2.) { e.sil = 1.; break; }
  }
  if (g.bg) return e;
  for (int i = 0; i < 8; i++) {
    ivec2 a = off(px, RING[i], rp), b = off(px, RING[i], rc); vec2 A = tagAt(a), B = a == b ? A : tagAt(b);
    if (A.x != g.id && (A.y > .5 ? plain && A.x < g.id : true)) e.part = 1.;
    if (!plain && e.crease < .5 && B.x == g.id && dot(nAt(b), g.n) < uCreaseCos) e.crease = 1.;
  }
  // A part that is only some pixels wide, such as the key of a small piano: two borders with ink on both sides would fill it. It gets one line of one pixel.
  if (e.part > .5 && !plain) for (int i = 0; i < 8; i += 2) { vec2 d = RING[i] * 2.4 * uPx; if (idAt(ivec2(px + d)) == g.id || idAt(ivec2(px - d)) == g.id) continue; e.crease = e.part = 0.; for (int j = 0; j < 4; j++) { float id = idAt(off(px, RING[j], 1.)); if (id > .5 && id < g.id) e.part = 1.; } break; }
  return e;
}

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0., s = .5; for (int i = 0; i < 4; i++) { a += s * vnoise(p); p = p * 2.03 + 17.; s *= .5; } return a; }
float bayer(vec2 p){ ivec2 q = ivec2(mod(p, 8.)); int v = 0; for (int i = 0; i < 3; i++) { int x = (q.x >> i) & 1, y = (q.y >> i) & 1; v = v * 4 + ((x ^ y) * 2 + y); } return (float(v) + .5) / 64.; }

// Screen patterns are anchored to the world origin, so they do not slide when the view pans.
vec2 anchored(vec2 px){ return (px - uAnchor) / uPx; } // css pixels
// Ink coverage of parallel lines. s: position across the lines in css pixels. Line width grows with dark.
float hatch(float s, float dark, float gap){ float w = gap * clamp(dark, 0., 1.); if (w < .15) return 0.; float d = abs(fract(s / gap) - .5) * gap; return smoothstep(w * .5 + .5 / uPx, w * .5 - .5 / uPx, d); }
// Screen direction of hatching that follows the surface: lines of equal height on walls, along the slope on tops.
float across(G g, vec3 axis){ return dot(g.w, axis) * uPxW / uPx; } // css pixels along a world axis

float occlusion(vec2 px){
  ivec2 p = ivec2(px); if (idAt(p) < .5) return 1.; vec3 n = nAt(p), w = worldAt(px, texelFetch(tDepth, p, 0).r);
  float R = uAoR, rp = clamp(R * uPxW, 6., 160. * uPx), rot = hash(floor(px * .5)) * 6.2832, o = 0.;
  for (int i = 0; i < 16; i++) { float f = (float(i) + .5) / 16., a = rot + f * 6.2832 * 3.; vec2 q = px + vec2(cos(a), sin(a)) * f * rp; ivec2 k = ivec2(q); if (idAt(k) < .5) continue; vec3 v = worldAt(q, texelFetch(tDepth, clamp(k, ivec2(0), ivec2(uRes) - 1), 0).r) - w; float d = length(v); o += max(0., dot(n, v) / max(d, 1e-6) - .08) * smoothstep(R * 1.6, 0., d); }
  return clamp(1. - o / 16. * 2.6, 0., 1.);
}
`;
