// Shared shader library: read the buffers, find the edges, and lay down ink (hatch, dither).
import { ACCENT, SOFT } from './materials.js';
export const LIB = `
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D t0, t1, t2, t3, tDepth, tAO; uniform vec2 uRes, uNearFar, uAnchor; uniform vec3 uMiddle; uniform mat4 uInvVP; // uMiddle: the middle of the drawing and its height, in pixels
uniform float uPx, uPxW, uSil, uPart, uCrease, uCreaseCos, uJump, uTime, uAoR, uFine, uFaint, uLoud; uniform vec3 uLight, uView, uRight, uUp, uSheet; uniform int uAway; uniform sampler2D tHot; // uFine: 1, or less when the things are small on the screen: lines and dots get finer with it. uFaint: a line cannot be finer than a pixel, so among tiny things (the whole field of instruments on a phone) the ink of the contours gets lighter instead: 1, down to .35. uLoud: how strong the loudest part sounds, 0 to 1

#define SOLID 0
#define CUT 1
#define GLASS 2
#define GROUND 3
#define WATER 4
#define SIGNAL 5
#define SCREEN 6
// Materials: the accents of core/materials.js, and the black things without an accent (ebony, plastic, lacquer).
${Object.entries(ACCENT).map(([k, n]) => `#define M_${k.toUpperCase()} ${n}`).join('\n')}
#define M_EBONY 32
${Object.entries(SOFT).map(([k, n]) => `#define S_${k.toUpperCase()} ${n}`).join('\n')}

// tone: 0 black .. 1 white, set by the model. ndl: -1..1. sun: 0 shadow .. 1 lit. n, w: world normal and position.
// z: distance along the view, world units. ao: 1 open .. 0 closed. bg: no geometry here.
// mat: the material, M_... above. sound: how strong the part sounds, 0 to 1. grain: the long axis of the part in the world, which is also the direction of the fibres of wood.
// slim: a string or a wire that is only some pixels wide: it has no contour and no shadow. turned: round about its grain, like a bell.
// plain: a small thing with one thin outline and no folds. marked: the pointer is on this part.
// soft: 0, or S_... above: wool, worn leather and hair do not shine. nap: the spots and the fibres on them, -1 to 1, which lie on the thing and move with it.
struct G { bool bg; float tone, ndl, sun, z, ao, id, sound; int kind, mat; bool plain, marked, slim, turned; vec3 n, w, grain; int soft; float nap; };
// 0..1 each. sil: outer contour and big depth steps. part: border between two parts. crease: fold inside a part.
struct E { float sil, part, crease; };
// How much of its ink a thing far behind keeps, and how much a strong color loses against a quiet one.
#define HAZE vec2(.4, .5)

// tHot has one point for each id. r: the pointer marks this part. g: how strong it sounds.
vec2 partOf(float id){ int i = int(id + .5); return texelFetch(tHot, ivec2(i & 255, i >> 8), 0).rg; }

// What stands far behind (userData.far) is paper for all that is near, and when it is painted itself (uAway is then 64) the near things are paper for it.
float idAt(ivec2 p){ vec3 v = texelFetch(t2, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).rgb * 255.; return (int(v.z + .5) & 64) == uAway ? floor(v.x + .5) * 256. + floor(v.y + .5) : 0.; }
vec2 tagAt(ivec2 p){ vec3 v = texelFetch(t2, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).rgb; return (int(v.z * 255. + .5) & 64) == uAway ? vec2(floor(v.x * 255. + .5) * 256. + floor(v.y * 255. + .5), v.z) : vec2(0.); } // id, plain
float zAt(ivec2 p){ return mix(uNearFar.x, uNearFar.y, texelFetch(tDepth, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).r); }
vec3 nAt(ivec2 p){ return texelFetch(t1, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).xyz; }
float goneAt(ivec2 p){ return texelFetch(t1, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).a; } // a note that goes by: how much of it is gone, see RUN in engine.js
vec3 worldAt(vec2 px, float d01){ vec4 w = uInvVP * vec4(px / uRes * 2. - 1., d01 * 2. - 1., 1.); return w.xyz / w.w; }

// The paper needs one read. It has no material and no shadow, and it lies behind everything.
G sampleG(vec2 px){
  ivec2 p = ivec2(px); vec2 tag = tagAt(p); G g = G(true, 1., 1., 1., uNearFar.y, 1., tag.x, 0., 0, 0, false, false, false, false, uView, vec3(0.), uUp, 0, 0.); if (g.id < .5) return g;
  vec4 a = texelFetch(t0, p, 0); g.bg = false; g.plain = tag.y > .5; g.soft = int(tag.y * 255. + .5) >> 3 & 3; if (g.soft > 0) g.nap = goneAt(p); g.tone = a.r; g.ndl = a.g * 2. - 1.; g.sun = a.b; int k = int(a.a * 255. + .5); g.kind = k >> 5; g.mat = k & 31; if (g.mat == 0 && g.tone < .2) g.mat = M_EBONY;
  vec2 mark = partOf(g.id); g.marked = mark.r > .5; g.sound = mark.g; vec4 f = texelFetch(t3, p, 0); g.grain = f.xyz * 2. - 1.; int form = int(f.w * 3. + .5); g.slim = (form & 1) == 1; g.turned = form > 1; g.n = nAt(p); float d = texelFetch(tDepth, p, 0).r; g.z = mix(uNearFar.x, uNearFar.y, d); g.w = worldAt(px, d);
  vec2 h = .5 / vec2(textureSize(tAO, 0)); g.ao = .25 * (textureLod(tAO, (px + vec2(3., 1.)) * h, 0.).r + textureLod(tAO, (px + vec2(-1., 3.)) * h, 0.).r + textureLod(tAO, (px + vec2(-3., -1.)) * h, 0.).r + textureLod(tAO, (px + vec2(1., -3.)) * h, 0.).r);
  return g;
}

// Paper with nothing but paper within 8 pixels: no contour and no strip is near. One read of the third small copy of tAO tells it, there a point stands for 16 pixels.
bool alone(vec2 px, G g){ return g.bg && textureLod(tAO, px * .5 / vec2(textureSize(tAO, 0)), 3.).g > .9999; }

const vec2 RING[8] = vec2[8](vec2(1,0), vec2(-1,0), vec2(0,1), vec2(0,-1), vec2(.7071,.7071), vec2(-.7071,-.7071), vec2(.7071,-.7071), vec2(-.7071,.7071));
ivec2 off(vec2 px, vec2 d, float r){ vec2 q = d * max(r, 1.); return ivec2(floor(px + q)); }
// Line weight follows depth: uSil is the width of a contour, uPart and uCrease are thinner (all in buffer pixels).
// Far from a border the eight places around a pixel all show its own part, and then only the folds are left to look for.
// strip: what sounds has its strip of ink outside, and no border inside to what is silent, or a small thing would be all black.
// A small object with the hint "plain" gets one thin outline, drawn on one side only, and no folds: it does not clot into a blob. A slim one gets none, and none stands beside it.
E edges(vec2 px, G g, bool strip){
  E e = E(0., 0., 0.); if (g.slim || alone(px, g)) return e; float rs = uSil * .5, rp = uPart * (g.plain ? .3 : .5), rc = uCrease * .5, r = max(rs, 1.) / uPxW; bool near = g.plain; strip = strip && g.sound > .15;
  if (!g.plain) for (int i = 0; i < 8; i += 2) {
    ivec2 a = off(px, RING[i], rs), b = off(px, RING[i + 1], rs); vec2 A = tagAt(a), B = tagAt(b); if (strip) { if (partOf(A.x).g < .15) { A.x = g.id; near = true; } if (partOf(B.x).g < .15) { B.x = g.id; near = true; } } if (A.x == g.id && B.x == g.id) continue; near = true; if (max(A.y, B.y) > .5) continue;
    if (g.bg || min(A.x, B.x) < .5 || abs(zAt(a) + zAt(b) - 2. * g.z) > uJump * r * 2.) { e.sil = 1.; break; }
  }
  if (g.bg) return e;
  if (near) for (int i = 0; i < 8; i++) { vec2 A = tagAt(off(px, RING[i], rp)); if (A.x != g.id && !(strip && partOf(A.x).g < .15) && (A.y < .5 || (g.plain && A.x < g.id))) { e.part = 1.; break; } }
  if (!g.plain && e.sil + e.part < .5) for (int i = 0; i < 4; i++) { ivec2 b = off(px, RING[i], rc); if (dot(nAt(b), g.n) < uCreaseCos && (!near || idAt(b) == g.id)) { e.crease = 1.; break; } }
  // A part that is only some pixels wide, such as the key of a small piano: two borders with ink on both sides would fill it. It gets one line of one pixel.
  if (e.part > .5 && !g.plain) for (int i = 0; i < 8; i += 2) { vec2 d = RING[i] * 2.4 * uPx; if (idAt(ivec2(px + d)) == g.id || idAt(ivec2(px - d)) == g.id) continue; e.part = 0.; for (int j = 0; j < 4; j++) { float id = idAt(off(px, RING[j], 1.)); if (id > .5 && id < g.id) e.part = 1.; } break; }
  return e;
}
E edges(vec2 px, G g){ return edges(px, g, false); }

// The ink on the sheet. What stands far behind is pale: its colors go toward the paper of the style, the strong ones more than the quiet ones, so nothing in it is a strong line. Where a near thing has its contour there is nothing of it.
vec4 laid(vec3 c, vec2 px){
  if (uAway == 0) return vec4(c, 1.); for (int i = 0; i < 8; i++) { vec3 v = texelFetch(t2, clamp(off(px, RING[i], uSil * .5), ivec2(0), ivec2(uRes) - 1), 0).rgb * 255.; if (v.x + v.y > .5 && (int(v.z + .5) & 64) == 0) return vec4(0.); }
  return vec4(c, HAZE.x / (1. + HAZE.y * distance(c, uSheet)));
}

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Screen patterns are anchored to the world origin, so they do not slide when the view pans.
vec2 anchored(vec2 px){ return (px - uAnchor) / uPx; } // css pixels
// Ink coverage of parallel lines. s: position across the lines in css pixels. Line width grows with dark.
float hatch(float s, float dark, float gap){ float w = gap * clamp(dark, 0., 1.); if (w < .15) return 0.; float d = abs(fract(s / gap) - .5) * gap; return smoothstep(w * .5 + .5 / uPx, w * .5 - .5 / uPx, d); }

// r: 1 open .. 0 closed. g: is this paper?
// In green: how much is paper. In blue the same, but what lies flat on the sheet (userData.flat) counts as paper too: it throws no shadow on it.
float lies(ivec2 p){ return float(int(texelFetch(t2, clamp(p, ivec2(0), ivec2(uRes) - 1), 0).b * 255. + .5) >> 5 & 1); }
vec4 occlusion(vec2 px){
  ivec2 p = ivec2(px); if (idAt(p) < .5) { float sheet = idAt(p - 1) < .5 ? 1. : 0.; return vec4(1., sheet, max(sheet, lies(p - 1)), 1.); } vec3 n = nAt(p), w = worldAt(px, texelFetch(tDepth, p, 0).r);
  float R = uAoR, rp = clamp(R * uPxW, 6., 160. * uPx), rot = hash(floor(px * .5)) * 6.2832, o = 0.;
  for (int i = 0; i < 16; i++) { float f = (float(i) + .5) / 16., a = rot + f * 6.2832 * 3.; vec2 q = px + vec2(cos(a), sin(a)) * f * rp; float z = texelFetch(tDepth, clamp(ivec2(q), ivec2(0), ivec2(uRes) - 1), 0).r; if (z == 1.) continue; vec3 v = worldAt(q, z) - w; float d = length(v); o += max(0., dot(n, v) / max(d, 1e-6) - .08) * smoothstep(R * 1.6, 0., d); }
  return vec4(clamp(1. - o / 16. * 2.6, 0., 1.), 0., lies(p), 1.);
}
`;
