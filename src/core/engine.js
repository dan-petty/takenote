// Deferred line renderer. One geometry pass writes tone, normal, id and depth; a style then "draws" the
// picture from those buffers, so every scene works in every style.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LIB } from './glsl.js';
import { ACCENT } from './materials.js';
import { inkMap } from './labels.js';
import { source, step } from './wheel.js';
import { touch } from './touch.js';

T.ColorManagement.enabled = false;
export const KIND = { solid: 0, cut: 1, glass: 2, ground: 3, water: 4, signal: 5, screen: 6 };
export const ISO = Math.acos(1 / Math.sqrt(3)); // true isometric polar angle
const TOP = 1e-3; // straight from above; at zero a camera has no direction to turn to
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const LAYER = { solid: 0, cast: 1, line: 2 };

/** The bodies of music that passes, see passing.js: userData.run = [clef, gate, end], places on the x axis of the world. Such a body has four cross-sections: position.x is the number of one, by three. Behind the gate it gets lower and thinner, slowly at first, so that one still sees what has just sounded. Nothing of it is left at the clef or beyond the end, so it needs no transparent ink, and its lines and its shadow go with it. */
const RUN = `uniform vec3 uRun;
vec4 run(mat4 m, vec3 p){ // xyz: the place, w: how much of the body is left, 1 to 0
  float i = floor(p.x * 3. + .5), a = clamp(m[3].x, uRun.x, uRun.z), b = clamp(m[3].x + m[0].x, uRun.x, uRun.z), x = i < .5 ? a : i > 2.5 ? b : clamp(i < 1.5 ? mix(uRun.x, uRun.y, .5) : uRun.y, a, b), k = b > a ? min(1., (x - uRun.x) / (uRun.y - uRun.x)) : 0.;
  k = min(1.4 * k, .4 + .6 * k); return vec4(x, m[3].y + p.y * m[1].y * k, m[3].z + p.z * m[2].z * k, k);
}`;
const gVert = `${RUN}
in float aId; in float aTone;
uniform float uId, uTone, uInst, uFat; uniform vec3 uGrain; in vec3 aGrain; // aGrain: the grain of each piece of a painted model, see kit.paint()
out vec3 vN; out vec3 vW; out float vGone; flat out vec3 vGrain; flat out float vId; flat out float vTone;
#ifdef NAP
in vec3 aNap; out vec3 vNap; // where a point lies on the cloth, in meters
#endif
void main(){
  float inst = 0.; mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix; inst = float(gl_InstanceID) * uInst;
  #endif
  vec4 w = uRun.z > uRun.x ? run(m, position) : m * vec4(position, 1.); vGone = 1. - w.w; w.w = 1.; vN = transpose(inverse(mat3(m))) * normal; w.xyz += normalize(vN) * uFat; vW = w.xyz; vGrain = mat3(m) * (uGrain + aGrain);
  vId = uId + aId + inst; vTone = uTone + aTone; gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef NAP
  vNap = aNap;
  #endif
}`;
const gFrag = `
precision highp float; precision highp sampler2D;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; layout(location=3) out vec4 o3;
uniform float uKind, uAccent, uPlain, uFar, uEra, uForm, uShadowTexel, uShadowBias; uniform vec3 uLight; uniform mat4 uShadowM; uniform sampler2D tShadow;
in vec3 vN; in vec3 vW; in float vGone; flat in vec3 vGrain; flat in float vId; flat in float vTone;
#ifdef NAP
in vec3 vNap;
uniform highp sampler3D tNap;
#endif
float lit(vec3 n){
  vec4 p = uShadowM * vec4(vW + n * uShadowBias, 1.); vec3 q = p.xyz * .5 + .5;
  if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 1.;
  float s = 0.;
  for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1) - .5, float(i >> 1) - .5); s += step(q.z - .0006, texture(tShadow, q.xy + o * uShadowTexel).r); }
  return s * .25;
}
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float ndl = dot(n, uLight), sun = ndl > 0. ? uPlain > .5 ? 1. : lit(n) : 0.;
  float own = floor(vTone / 2.) /* a painted model: its colors are in its tones, see paint() */, soft = floor((uAccent + own) / 32.); /* see soft() in materials.js */ o0 = vec4(clamp(vTone - own * 2., 0., 1.), ndl * .5 + .5, sun, (uKind * 32. + uAccent + own - 32. * soft) / 255.);
  o1 = vec4(n, vGone);
  #ifdef NAP
  float nap = texture(tNap, vNap * 8., 1. /* the picture has two dots for each pixel */).r * 2. - 1.; /* a spot is 4 mm wide */ if (soft > 0.) o1.a = nap; // what is soft does not go by with the music
  #endif
  o3 = vec4(normalize(vGrain) * .5 + .5, uForm / 3.);
  float id = mod(vId, 65535.) + 1.;
  o2 = vec4(floor(id / 256.) / 255., mod(id, 256.) / 255., (max(uPlain, step(.01, vGone)) * 128. + uFar + 8. * soft + uEra) / 255., 1.);
}`;
const quadVert = `out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const lineVert = `
in vec3 aA; in vec3 aB; in vec2 aD;
uniform vec2 uRes; uniform float uWidth;
out float vD; out float vY; out float vHw; out float vX;
void main(){
  vX = mix((modelMatrix * vec4(aA, 1.)).x, (modelMatrix * vec4(aB, 1.)).x, position.x);
  vec4 a = projectionMatrix * modelViewMatrix * vec4(aA, 1.), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.);
  vec2 pa = a.xy * uRes * .5, pb = b.xy * uRes * .5, d = pb - pa; float len = length(d);
  d = len > 1e-4 ? d / len : vec2(1., 0.);
  float hw = uWidth * .5 + .75, cap = uWidth * .35;
  vec2 p = mix(pa, pb, position.x) + vec2(-d.y, d.x) * position.y * hw + d * (position.x * 2. - 1.) * cap;
  vD = mix(aD.x, aD.y, position.x); vY = position.y * hw; vHw = uWidth * .5;
  gl_Position = vec4(p / (uRes * .5), mix(a.z, b.z, position.x), 1.);
}`;
const lineFrag = `
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) out vec4 o;
uniform sampler2D tDepth; uniform vec2 uRes, uDash; uniform vec3 uColor, uPulseColor; uniform vec4 uPulse; uniform vec3 uRun;
uniform float uAlpha, uHidden, uPxW, uTime, uBias, uRound, uEdgeW; uniform vec3 uEdgeColor;
in float vD; in float vY; in float vHw; in float vX;
void main(){
  float s = vD * uPxW, h = vHw, d = abs(vY) - h; // s: distance along the line in pixels
  float a = clamp(.5 - d, 0., 1.) * uAlpha; vec3 c = uColor; if (uRun.z > uRun.x) a *= vX > uRun.z ? 0. : clamp((vX - uRun.x) / (uRun.y - uRun.x), 0., 1.);
  float z = texture(tDepth, gl_FragCoord.xy / uRes).r;
  bool hid = gl_FragCoord.z - uBias > z;
  vec2 dash = uDash; if (hid && dash.y <= 0.) dash = vec2(3., 4.) * min(vHw, 2.) * 2.;
  bool gap = dash.y > 0. && mod(s, dash.x + dash.y) > dash.x;
  if (uPulse.x > 0.) {                                   // travelling pulse: every, length, speed, tail
    float p = mod(s - uTime * uPulse.z, uPulse.x);
    if (p < uPulse.y) { float k = uPulse.w > 0. ? pow(p / uPulse.y, uPulse.w) : 1.; c = mix(c, uPulseColor, k); gap = gap && k < .1; a = min(1., a * (1. + k)); }
  }
  if (uRound > 0. && uDash.y > 0. && !hid) { float per = uDash.x + uDash.y, along = (mod(s, per) - per * .5) / max(length(vec2(dFdx(s), dFdy(s))), 1e-3); a = clamp(vHw + .5 - length(vec2(along, vY)), 0., 1.) * uAlpha; gap = false; }
  if (gap) discard;
  if (uEdgeW > 0. && d > -uEdgeW) c = uEdgeColor;
  if (hid) a *= uHidden;
  if (a < .004) discard;
  o = vec4(c, a);
}`;

/** The fibres of felt, leather and hair: a cube of fine spots, the same each time, which repeats. It has small copies, so where a spot would be smaller than a pixel there is an even gray, and nothing flickers. */
const fibres = (n = 32, seed = 7) => Object.assign(new T.Data3DTexture(Uint8Array.from({ length: n ** 3 }, () => (seed = seed * 16807 % 2147483647) >> 9), n, n, n), { format: T.RedFormat, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, wrapR: T.RepeatWrapping, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
const uniformsOf = list => Object.fromEntries(Object.entries(list || {}).map(([k, v]) => [k, { value: typeof v === 'string' ? new T.Color(v) : Array.isArray(v) ? (v.length === 2 ? new T.Vector2(...v) : v.length === 3 ? V(...v) : new T.Vector4(...v)) : v }]));
const declare = list => Object.entries(list || {}).map(([k, v]) => `uniform ${typeof v === 'number' ? 'float' : typeof v === 'string' ? 'vec3' : 'vec' + v.length} ${k};`).join('\n') + '\n';
const quad = new T.PlaneGeometry(2, 2);
function pass(frag, uniforms, more) {
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: quadVert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...more });
  const mesh = new T.Mesh(quad, m); mesh.frustumCulled = false; const s = new T.Scene(); s.add(mesh);
  return { m, s, u: uniforms };
}
/** A picture in several techniques is painted in tiles of so many pixels. Each painter gets only the tiles that hold its age: the full screen for each painter takes many times longer. */
const TILE = 32, tileVert = era => `uniform sampler2D tAges; uniform ivec2 uTiles; uniform vec2 uRes; out vec2 vUv;
  void main(){ vec2 at = position.xy * .5 + .5; vUv = at; gl_Position = vec4(position.xy, 0., 1.); if (uTiles.x == 0) return; /* not measured yet: all of the picture */
    ivec2 c = ivec2(gl_InstanceID % uTiles.x, gl_InstanceID / uTiles.x); if ((int(texelFetch(tAges, c, 0).r * 255. + .5) >> ${era} & 1) == 0) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vUv = min((vec2(c) + at) * ${TILE}. / uRes, 1.); gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`;
function tiled(era, frag, uniforms) {
  const g = new T.InstancedBufferGeometry(); g.index = quad.index; for (const k in quad.attributes) g.setAttribute(k, quad.attributes[k]); g.instanceCount = 1;
  const p = pass(frag, { ...uniforms, tAges: { value: null }, uTiles: { value: new T.Vector2() } }, { vertexShader: tileVert(era) }); p.s.children[0].geometry = g; return Object.assign(p, { g });
}
const cam0 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/** Lines with a pixel width. role: a key of style.roles, or 'guide': a construction line, weaker than everything that has a meaning of its own. Points are in the space of the parent object. opt.run: they pass with the music and get pale, see RUN above. */
export class Links extends T.Mesh {
  constructor(paths = [], role = 'ink', opt = {}) {
    super(new T.InstancedBufferGeometry(), null);
    const g = this.geometry; g.index = new T.BufferAttribute(new Uint16Array([0, 1, 2, 2, 1, 3]), 1);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3));
    g.boundingBox = new T.Box3(); // lines have no body: they must not count when an object is measured
    this.role = role; this.opt = opt; this.isLinks = true; this.frustumCulled = false; this.layers.set(LAYER.line);
    this.material = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: lineVert, fragmentShader: lineFrag, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
      uniforms: { tDepth: { value: null }, uRes: { value: new T.Vector2() }, uDash: { value: new T.Vector2() }, uColor: { value: new T.Color() }, uPulseColor: { value: new T.Color() }, uPulse: { value: new T.Vector4() }, uWidth: { value: 1 }, uAlpha: { value: 1 }, uRun: { value: new T.Vector3() }, uHidden: { value: 0 }, uPxW: { value: 1 }, uTime: { value: 0 }, uBias: { value: 0 }, uRound: { value: 0 }, uEdgeW: { value: 0 }, uEdgeColor: { value: new T.Color() } } });
    this.set(paths);
  }
  /** paths: array of polylines; a polyline is an array of Vector3 or [x,y,z]. Its `from` is the length at its start, for the dashes. */
  set(paths) {
    const A = [], B = [], D = [], v = p => (p.isVector3 ? [p.x, p.y, p.z] : p);
    for (const path of paths) { let d = path.from || 0; for (let i = 1; i < path.length; i++) { const a = v(path[i - 1]), b = v(path[i]), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); A.push(...a); B.push(...b); D.push(d, d + l); d += l; } }
    const g = this.geometry, put = (n, arr, k) => { const at = g.getAttribute(n); if (at && at.array.length === arr.length) { at.array.set(arr); at.needsUpdate = true; } else g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(arr), k)); };
    if (g.instanceCount !== D.length / 2 && g.getAttribute('aA')) { g.dispose(); }
    put('aA', A, 3); put('aB', B, 3); put('aD', D, 2); g.instanceCount = D.length / 2; this.visible = D.length > 0;
    return this;
  }
}

/** The long axis of a body: the direction in which its points are spread most. Wood has its grain there, and a style draws its lines along it or around it. p: positions, three numbers for each point. */
export function longAxis(p) {
  const n = p.length / 3, step = Math.max(1, Math.floor(n / 240)) * 3, m = [0, 0, 0]; let c = Array(9).fill(0), k = 0; for (let i = 0; i < p.length; i += step, k++) for (let a = 0; a < 3; a++) m[a] += p[i + a];
  for (let i = 0; i < p.length; i += step) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) c[a * 3 + b] += (p[i + a] - m[a] / k) * (p[i + b] - m[b] / k);
  for (let i = 0; i < 6; i++) { const t = c[0] + c[4] + c[8]; if (!(t > 0)) return [0, 1, 0]; const d = c.map(v => v / t); c = d.map((_, j) => d[j - j % 3] * d[j % 3] + d[j - j % 3 + 1] * d[3 + j % 3] + d[j - j % 3 + 2] * d[6 + j % 3]); } // each square makes the longest axis stronger
  const a = [0, 4, 8].reduce((p, q) => (c[q] > c[p] ? q : p)) / 4, l = Math.hypot(c[a], c[3 + a], c[6 + a]); return [c[a] / l, c[3 + a] / l, c[6 + a] / l];
}

/** How strong a part sounds, 0 to 1, or a list with a number for each copy. */
const loud = d => d.sound || (d.accent === ACCENT.sound ? 1 : 0);
/** What a style must know about the form of a body: its long axis; slim: its radius if it is a string, a wire or a rod, else 0; ribbon: half the width of a flat, straight and narrow strip, such as the drawn wave of a synthesizer; turned: is it round about its long axis, like a bell? Twice the volume through the surface is the radius of a rod, also if it is bent. */
export function formOf(g) {
  const p = g.attributes.position.array, q = g.attributes.normal?.array, ix = g.index?.array, n = ix ? ix.length : p.length / 3, N = p.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], axis = longAxis(p); let volume = 0, area = 0, off = 0, k = 0;
  for (let i = 0; i < p.length; i++) { const a = i % 3; if (p[i] < lo[a]) lo[a] = p[i]; if (p[i] > hi[a]) hi[a] = p[i]; } const long = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), [x, y, z] = lo;
  if (n < 3e4) for (let i = 0; i < n; i += 3) {
    const a = 3 * (ix ? ix[i] : i), b = 3 * (ix ? ix[i + 1] : i + 1), c = 3 * (ix ? ix[i + 2] : i + 2), ax = p[a] - x, ay = p[a + 1] - y, az = p[a + 2] - z, bx = p[b] - p[a], by = p[b + 1] - p[a + 1], bz = p[b + 2] - p[a + 2], cx = p[c] - p[a], cy = p[c + 1] - p[a + 1], cz = p[c + 2] - p[a + 2];
    const u = by * cz - bz * cy, v = bz * cx - bx * cz, w = bx * cy - by * cx; area += Math.sqrt(u * u + v * v + w * w) / 2; volume += (ax * u + ay * v + az * w) / 6;
  }
  if (q) for (let i = 0, step = Math.max(1, Math.floor(N / 200)); i < N; i += step) { const d = [0, 1, 2].map(a => p[3 * i + a] - (lo[a] + hi[a]) / 2), u = axis[1] * d[2] - axis[2] * d[1], v = axis[2] * d[0] - axis[0] * d[2], w = axis[0] * d[1] - axis[1] * d[0], l = Math.hypot(u, v, w); if (l > long * 1e-4) { off += Math.abs(u * q[3 * i] + v * q[3 * i + 1] + w * q[3 * i + 2]) / l; k++; } }
  const r = area && 2 * Math.abs(volume) / area, [thick, across] = hi.map((v, i) => v - lo[i]).sort((a, b) => a - b); return { axis, slim: r && long > 30 * r && area > 5 * r * long && area < 16 * r * long ? r : 0 /* a rod has the area 2 * pi * r * long; a plate has more, and a row of knobs has less */, ribbon: thick < long * 1e-5 && across < long / 15 ? across / 2 : 0, turned: k > 0 && off / k < .1 };
}

/** Is this object in the picture, with all its parents? */
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** The pace of the pulses on lines and of all that moves in a style. */
const FLOW = .25;

export class Engine {
  constructor(canvas, { maxPixels = 7e6, check = false } = {}) {
    this.canvas = canvas; this.maxPixels = maxPixels;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false; r.setPixelRatio(1);
    r.debug.checkShaderErrors = check; // the check waits for the graphics chip at the first use of each shader: only tests do it
    r.debug.onShaderError = (gl, p, vs, fs) => { const l = gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(p); console.error('SHADER ' + l); };
    this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
    this.ctl = new OrbitControls(this.cam, canvas);
    Object.assign(this.ctl, { enableDamping: true, dampingFactor: .12, zoomToCursor: true, maxPolarAngle: Math.PI * .495, minPolarAngle: .05 });
    this.ctl.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
    this.ctl.touches = { ONE: null, TWO: null }; touch(this, canvas, matchMedia('(prefers-reduced-motion: reduce)').matches); // the controls follow a finger late, and each pinch of theirs also turns the drawing
    this.ctl.addEventListener('change', () => { this.dirty = true; });
    canvas.addEventListener('wheel', e => this.wheel(e), { passive: false, capture: true }); // before the controls see it
    // A scene can take a part of the drawing itself (content.grab), and then the controls do not move the view. A finger does the same in touch.js.
    const spot = e => { const r = canvas.getBoundingClientRect(), k = this.w / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; }, pull = e => { const p = spot(e); this.pulls(p.x - this.grip.x, p.y - this.grip.y); this.grip = p; }, drop = () => { this.pulls = null; this.ctl.enablePan = true; removeEventListener('pointermove', pull); };
    canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.button || e.ctrlKey || e.metaKey || e.shiftKey || !(this.pulls = this.content?.grab?.((this.grip = spot(e))))) return; this.ctl.enablePan = false; addEventListener('pointermove', pull); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, drop, { once: true }); }, true);
    if (!navigator.maxTouchPoints) for (const n of ['gesturestart', 'gesturechange']) canvas.addEventListener(n, e => { e.preventDefault(); if (n === 'gesturechange') this.closer(e.scale / this.pinched); this.pinched = e.scale || 1; }); // Safari on a Mac has its own events for a pinch
    this.light = V(-.45, .8, .35).normalize();
    this.sun = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sun.layers.set(LAYER.cast);
    this.shadow = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType) });
    this.shadowMat = new T.ShaderMaterial({ side: T.DoubleSide, glslVersion: T.GLSL3, uniforms: { uRun: { value: new T.Vector3() } }, vertexShader: `${RUN} void main(){ mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
      m = m * instanceMatrix;
      #endif
      gl_Position = projectionMatrix * viewMatrix * (uRun.z > uRun.x ? vec4(run(m, position).xyz, 1.) : m * vec4(position,1.)); }`, fragmentShader: `out vec4 o; void main(){ o = vec4(1.); }` });
    this.gMat = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: gVert, fragmentShader: gFrag, side: T.DoubleSide,
      uniforms: { uRun: { value: new T.Vector3() }, uId: { value: 0 }, uTone: { value: .5 }, uInst: { value: 0 }, uGrain: { value: V() }, uFat: { value: 0 }, uForm: { value: 0 }, uKind: { value: 0 }, uAccent: { value: 0 }, uPlain: { value: 0 }, uFar: { value: 0 }, uEra: { value: 0 }, uLight: { value: this.light }, uShadowM: { value: new T.Matrix4() }, tShadow: { value: this.shadow.depthTexture }, uShadowTexel: { value: 1 / 2048 }, uShadowBias: { value: 0 } } });
    this.nMat = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: gVert, fragmentShader: gFrag, side: T.DoubleSide, defines: { NAP: 1 }, uniforms: Object.assign(this.gMat.uniforms, { tNap: { value: null } }) }); // for cloth, leather and hair: a mesh with aNap
    this.moved = new Set(); this.places = new WeakMap(); this.near = new T.OrthographicCamera(); this.near.matrixWorldAutoUpdate = false; // for stir()
    this.made = new Map(); this.time = 0; this.w = this.h = 1; this.hot = []; this.names = []; this.loud = new Set();
    this.u = { t0: { value: null }, t1: { value: null }, t2: { value: null }, t3: { value: null }, tDepth: { value: null }, tAO: { value: null }, uRes: { value: new T.Vector2() }, uFaint: { value: 1 }, uPx: { value: 1 }, uPxW: { value: 1 }, uInvVP: { value: new T.Matrix4() }, uNearFar: { value: new T.Vector2() }, uAnchor: { value: new T.Vector2() }, uMiddle: { value: V() }, uLight: { value: this.light }, uView: { value: V() }, uRight: { value: V() }, uUp: { value: V() }, tHot: { value: new T.DataTexture(new Uint8Array(131072), 256, 256, T.RGFormat) }, uTime: { value: 0 }, uSil: { value: 1 }, uPart: { value: 1 }, uCrease: { value: 1 }, uCreaseCos: { value: .8 }, uJump: { value: 5 }, uAoR: { value: 1 }, uLoud: { value: 0 }, uAway: { value: 0 }, uSheet: { value: new T.Color() } };
    this.ao = pass(LIB + `layout(location=0) out vec4 o; void main(){ o = occlusion(gl_FragCoord.xy * 2.); }`, this.u);
    // Average color of a cell, and in alpha how much its pixels differ: that finds lines that are much thinner than a cell.
    this.sift = pass(`precision highp float; uniform sampler2D t; uniform vec2 uCell; in vec2 vUv; out vec4 o; void main(){ vec3 a = vec3(0.), lo = vec3(1.), hi = vec3(0.); for (int i = 0; i < 64; i++) { vec3 c = texture(t, vUv + ((vec2(i % 8, i / 8) + .5) / 8. - .5) * uCell).rgb; a += c / 64.; lo = min(lo, c); hi = max(hi, c); } vec3 d = hi - lo; o = vec4(a, max(d.r, max(d.g, d.b))); }`, { t: { value: null }, uCell: { value: new T.Vector2() } });
    this.ages = pass(LIB + `layout(location=0) out vec4 o; void main(){ ivec2 b = ivec2(gl_FragCoord.xy) * ${TILE}; int n = 0; for (int i = 0; i < ${TILE * TILE}; i++) { ivec2 p = b + ivec2(i % ${TILE}, i / ${TILE}); if (p.x >= int(uRes.x) || p.y >= int(uRes.y)) continue; n |= 1 << (int(texelFetch(t2, p, 0).b * 255. + .5) & 7); } o = vec4(float(n) / 255.); }`, { t2: { value: null }, uRes: { value: new T.Vector2() } }); // the ages in each tile, as bits
    this.copy = pass(`precision highp float; uniform sampler2D t; in vec2 vUv; out vec4 o; void main(){ o = texture(t, vUv); }`, { t: { value: null } });
  }
  /** The shader passes of a style. They are made once and kept, because it is slow to compile them. */
  passes(s) {
    const made = this.made.get(s); if (made) return made; const e = { sil: 1.6, part: .9, crease: .7, creaseCos: .8, jump: 5, ...s.edge }, u = { ...this.u, uFine: { value: 1 }, ...uniformsOf(s.uniforms) }; let layers = null;
    if (s.ages) { // a picture in several techniques: each period is painted by the style of its time
      const own = q => { const z = { sil: 1.6, part: .9, crease: .7, creaseCos: .8, jump: 5, ...q.edge }, v = { ...this.u, uFine: { value: 1 } }; Object.assign(v, { uSil: { value: 1 }, uPart: { value: 1 }, uCrease: { value: 1 }, uCreaseCos: { value: z.creaseCos }, uJump: { value: z.jump } }); return { z, v }; };
      layers = Object.entries(s.ages).map(([era, q]) => { const { z, v } = own(q); Object.assign(v, uniformsOf(q.uniforms)); return { era: +era, z, v, fine: q.fine, pass: tiled(+era, LIB + declare(q.uniforms) + q.paint + `layout(location=0) out vec4 o; void main(){ vec2 px = gl_FragCoord.xy; ivec2 p = ivec2(px); if ((int(texelFetch(t2, p, 0).b * 255. + .5) & 7) != ${era} || idAt(p) < .5) discard; else o = laid(paint(sampleG(px), px), px); }`, v) }; });
    }
    const decl = declare(s.uniforms), other = s.ages ? `int tag = int(texelFetch(t2, ivec2(px), 0).b * 255. + .5), era = tag & 7; if ((tag & 64) == uAway && (${Object.keys(s.ages).map(e => `era == ${e}`).join(' || ')})) discard; else ` : ''; // the base sheet leaves out what the others paint
    const paint = pass(LIB + decl + s.paint + `layout(location=0) out vec4 o; void main(){ vec2 px = gl_FragCoord.xy; ${other}if (uAway > 0 && idAt(ivec2(px)) < .5) discard; else o = laid(paint(sampleG(px), px), px); }`, u);
    const final = pass(LIB + decl + (s.finish || 'vec3 finish(vec3 c, vec3 glow, vec2 px){ return c; }') + `
      uniform sampler2D tInk; uniform float uGlow; in vec2 vUv; layout(location=0) out vec4 o;
      void main(){ vec3 c = texture(tInk, vUv).rgb, gl = vec3(0.);
        if (uGlow > 0.) { for (int i = 2; i < 7; i++) gl += textureLod(tInk, vUv, float(i)).rgb; gl *= uGlow * .2; }
        o = vec4(finish(c, gl, gl_FragCoord.xy), 1.); }`, { ...u, tInk: { value: null }, uGlow: { value: s.glow || 0 } });
    const all = { edge: e, fine: u.uFine, paint, final, layers }; this.made.set(s, all); return all;
  }
  /** True if the browser compiles beside the page. Else the page stands still at the first use of each program. */
  get parallel() { return !!this.r.getContext().getExtension('KHR_parallel_shader_compile'); }
  warmed(s) { return !!this.made.get(s)?.ready; }
  /** Compile what the first picture in a style needs, while the page goes on. Without this the browser stands still, on some computers for seconds. */
  ready(s) { const p = this.passes(s); return (p.ready ??= this.basics().then(() => this.warm([p.paint, ...(p.layers ? [this.ages, ...p.layers.map(l => l.pass)] : []), p.final]))); }
  /** Compile passes and use each one once, on a single pixel: a graphics driver does the last part of its work at the first use. One at a time, so that the page can move in between. */
  async warm(list) {
    const r = this.r, dot = (this.dot ??= new T.WebGLRenderTarget(1, 1, { depthBuffer: false })); await Promise.all(list.map(q => r.compileAsync(q.s, cam0)));
    for (const q of list) { const was = r.getRenderTarget(); r.setRenderTarget(dot); r.render(q.s, cam0); r.setRenderTarget(was); r.getContext().flush(); await new Promise(f => setTimeout(f)); }
  }
  /** The passes and materials that every drawing uses. The small scene that holds them stays, so that their programs stay too. */
  basics() {
    return (this.common ??= (() => { const all = new T.Scene(); for (const m of [this.gMat, this.shadowMat]) all.add(new T.Mesh(quad, m), new T.InstancedMesh(quad, m, 1)); all.add(new T.Mesh(quad, this.nMat), new Links([[[0, 0, 0], [1, 0, 0]]])); this.kept = all; return Promise.all([this.r.compileAsync(all, cam0), this.warm([this.ao, this.sift, this.copy])]); })());
  }
  setStyle(s) {
    const was = this.style?.pol ?? ISO; this.style = s; if (this.root && (s.pol ?? ISO) !== was && Math.abs(this.ctl.getPolarAngle() - was) < .02) this.place(this.ctl.getAzimuthalAngle(), s.pol ?? ISO);
    this.light.set(...(s.light || [-.45, .8, .35])).normalize(); this.u.uSheet.value.set(s.css.paper); const { edge, fine, paint, final, layers } = this.passes(s); Object.assign(this, { edge, uFine: fine, paint, final, layers });
    this.resize(true); this.touch();
  }
  /** sharp: pixels for each css pixel, for a picture that is saved; without it the screen decides. */
  resize(force, sharp) {
    const c = this.canvas, dpr = sharp || Math.min(window.devicePixelRatio || 1, 2), w = Math.max(2, Math.round(c.clientWidth * dpr)), h = Math.max(2, Math.round(c.clientHeight * dpr));
    if (!force && w === this.bw && h === this.bh) return;
    if (w !== this.bw || h !== this.bh) this.r.setSize(w, h, false); /* this empties the canvas */ this.bw = w; this.bh = h; this.w = w / dpr; this.h = h / dpr; this.dpr = dpr; // w and h of the engine are css pixels, bw and bh are pixels of the screen
    const s = this.style; let ss = (s?.ss || 2) / Math.max(1, dpr * .75);
    if (w * h * ss * ss > this.maxPixels) ss = Math.sqrt(this.maxPixels / (w * h));
    this.ss = ss; const W = this.W = Math.round(w * ss), H = this.H = Math.round(h * ss), near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
    /* Two styles with the same size of picture share their buffers: it is slow to make them. */ const old = this.held || new Map(), held = (this.held = new Map()), hold = (name, w, h, make) => { const key = `${name} ${w} ${h}`, t = old.get(key) || make(); old.delete(key); held.set(key, t); return t; };
    this.gb = hold('gb', W, H, () => { const t = new T.WebGLRenderTarget(W, H, { count: 4, ...near, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) }); t.textures[1].type = T.HalfFloatType; return t; });
    this.aoT = hold('ao', W, H, () => new T.WebGLRenderTarget(W + 15 >> 4 << 3, H + 15 >> 4 << 3, /* half the size, and each side can be halved three times more: alone() needs exact small copies */ { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapNearestFilter }));
    this.ink = hold('ink', W, H, () => new T.WebGLRenderTarget(W, H, { depthBuffer: false, ...near }));
    this.out = hold('out', W, H, () => new T.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }));
    for (const t of old.values()) t.dispose();
    this.fit(); this.touch();
  }
  /** content: { root, view:{target,height,az,pol}, radius, thing } */
  setContent(content) {
    if (this.root) { this.scene.remove(this.root); this.root.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.isLinks) o.material.dispose(); }); }
    this.anim = null; this.line = this.was = 0; this.content = content; this.root = content.root; this.scene.add(content.root); this.index(); this.home(true);
  }
  /** (Re)assign ids after meshes were added or removed. */
  index() {
    let id = 0; this.names = []; this.eras = new Set(); /* the periods in this drawing */ this.away = []; // what stands far behind
    this.root.traverse(o => {
      if (o.isLinks || !o.isMesh) return;
      const d = o.userData, span = d.idSpan || (o.isInstancedMesh && d.eachId ? o.count : 1);
      d.id = id; this.names.push([id, id + span, o]); id += span; o.material = o.geometry.attributes.aNap ? this.nMat : this.gMat; if (o.material === this.nMat) o.material.uniforms.tNap.value ??= fibres(); o.layers.set(LAYER.solid); if (d.cast !== false && !d.far) o.layers.enable(LAYER.cast);
      let era = 0; for (let q = o; q && !era; q = q.parent) era = q.userData.era || 0; this.eras.add(era); /* the period of a part can sit on any parent */ if (d.far) this.away.push({ o, era });
      const form = o.geometry.attributes.aGrain ? { axis: [0, 0, 0] } : (o.geometry.userData.form ??= formOf(o.geometry)), grain = d.grain || form.axis;
      o.onBeforeRender = (_r, _s, _c, _g, m) => { const u = m.uniforms; if (u?.uRun && (d.run || u.uRun.value.z)) { u.uRun.value.set(...(d.run || [0, 0, 0])); m.uniformsNeedUpdate = true; } if (!u?.uId) return; u.uId.value = d.id; u.uTone.value = d.tone ?? .5; u.uKind.value = d.kind ?? 0; u.uAccent.value = d.accent ?? 0; u.uInst.value = d.eachId ? 1 : 0; u.uEra.value = era; u.uGrain.value.set(...grain);
        // A string that is thinner than a pixel would break into dots. It gets one pixel, and more while it sounds; far away it may vanish.
        const rod = d.slim || form.slim, wide = rod || (d.accent === ACCENT.sound && form.ribbon) /* a flat strip is often a printed sign, but a wave is a line */, r = wide && wide * o.matrixWorld.getMaxScaleOnAxis(), heard = [loud(d)].flat().some(s => s > .1), want = (heard ? 1.05 : d.slim ? .8 : .55) / this.pxW, line = r && r < (d.slim ? .25 : 1.5) / this.pxW /* a painted staff must be found from far: it is wider, and it keeps its colors until it is thinner than half a pixel */; u.uFat.value = rod ? Math.min(Math.max(want - r, 0), r * (heard ? 9 : 4)) : 0; u.uPlain.value = d.plain || d.far || line ? 1 : 0; u.uFar.value = d.far ? 64 : d.flat ? 32 : 0; u.uForm.value = (line ? 1 : 0) + (form.turned ? 2 : 0); m.uniformsNeedUpdate = true; };
    });
    this.touch();
  }
  home(now) {
    this.hand = false;
    const v = { az: Math.PI / 4, pol: this.style?.pol ?? ISO, target: [0, 0, 0], height: 10, ...this.content.view, ...(this.flat && this.above()) };
    this.view = { ...v, target: V(...v.target) }; this.radius = this.content.radius || v.height * 1.5; this.ctl.target.copy(this.view.target); this.cam.zoom = v.zoom || 1; this.place(v.az, v.pol); this.fit(); this.ctl.update(); this.touch();
  }
  /** The view straight from above, with the sides of the drawing parallel to the screen: { az, pol, target, height, aspect, plan: [width, depth] }. What has the mark userData.loose does not count. A drawing that shows only a part of a large board says which: seen() gives its box. */
  above() {
    const own = this.content.seen?.(), b = own || new T.Box3(), one = new T.Box3(); this.root.updateMatrixWorld(true); if (!own) this.root.traverseVisible(o => { if (o.isMesh && !o.isLinks && !o.userData.loose && !o.userData.far && !b.containsBox(one.setFromObject(o))) b.union(one); }); if (b.isEmpty()) return {};
    const s = b.getSize(V(0, 0, 0)), w = s.x * 1.06 + .4, d = s.z * 1.06 + .4; return { az: d > 2.5 * w ? Math.PI / 2 : 0 /* a long row runs from left to right */, pol: TOP, target: b.getCenter(V(0, 0, 0)).toArray(), height: d, aspect: w / d, zoom: 1, plan: [w, d] };
  }
  /** From above a turned drawing needs another width and height. */
  frame() { const p = this.flat && this.view?.plan; if (!p) return; const az = this.looks()[0], c = Math.abs(Math.cos(az)), s = Math.abs(Math.sin(az)), h = p[1] * c + p[0] * s, w = p[0] * c + p[1] * s; if (Math.abs(h - this.view.height) < 1e-3) return; Object.assign(this.view, { height: h, aspect: w / h }); this.steady(() => this.fit(true)); }
  /** Css pixels of one unit of the world. */
  scale() { const c = this.cam; return this.h * c.zoom / (c.top - c.bottom); }
  /** The angles of the view now. The controls know them only after the next frame, and one frame can have many events. */
  looks() { const { theta, phi } = new T.Spherical().setFromVector3(this.cam.position.clone().sub(this.ctl.target)); return [theta, phi]; }
  /** Turn by angles, as far as the controls allow. A flight goes on to its end, because a page may wait for it. */
  tilt(az, pol) { if (this.anim?.flight) return; const c = this.ctl, [a, p] = this.looks(); this.anim = null; this.place(a + az, Math.min(c.maxPolarAngle, Math.max(c.minPolarAngle, p + pol))); }
  /** Arrow keys: a small step to the 'left', 'right', 'up' or 'down'. */
  nudge(way) { const v = way === 'up' || way === 'left' ? -.12 : .12; if (/up|down/.test(way)) this.tilt(0, v); else this.tilt(v, 0); }
  /** Come closer by a factor. */
  closer(f) { if (this.anim?.flight) return; const c = this.cam; c.zoom = Math.min(this.ctl.maxZoom, Math.max(this.ctl.minZoom, c.zoom * f)); this.anim = null; this.dirty = true; }
  /** Move the view over the drawing by css pixels, to the right and down. */
  slip(dx, dy) { if (this.anim?.flight) return; const k = 1 / this.scale(), m = this.cam.matrixWorld.elements, v = V(m[0], m[1], m[2]).multiplyScalar(dx * k).add(V(m[4], m[5], m[6]).multiplyScalar(-dy * k)); this.anim = null; this.ctl.target.add(v); this.cam.position.add(v); this.dirty = true; }
  /** The same for a finger. The drawing cannot get lost: the view stays near it. */
  carry(dx, dy) { this.slip(dx, dy); if (!this.view || this.anim?.flight) return; const t = this.ctl.target, off = t.clone().sub(this.view.target), far = off.length() / this.radius; if (far > 1) { off.multiplyScalar(1 - 1 / far); t.sub(off); this.cam.position.sub(off); } }
  /** The place of the ground under x, y of the stage, or of the plane that faces the reader when the ground is seen from the side. */
  ground({ x, y }) { const c = this.cam; c.updateMatrixWorld(); const ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), c); const flat = Math.abs(ray.ray.direction.y) > .25, n = flat ? V(0, 1, 0) : ray.ray.direction.clone(); return ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(n, flat ? this.view.target : this.ctl.target), V(0, 0, 0)); }
  /** Two fingers: come closer by f, turn and lean by angles. The place under `from` goes to `to`, in css pixels. */
  pinch(f, turn, from, to, lean = 0) {
    if (this.anim?.flight) return; const at = this.ground(from), c = this.cam; c.zoom = Math.min(this.ctl.maxZoom, Math.max(this.ctl.minZoom, .2, c.zoom * f)); if (turn || lean) { this.tilt(turn, lean); c.lookAt(this.ctl.target); } c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.anim = null; const p = at && this.project(at); this.carry(p ? p.x - to.x : from.x - to.x, p ? p.y - to.y : from.y - to.y);
  }
  /** Do something that changes the free room. A drawing that the visitor moved by hand stays where it is on the screen. */
  steady(change) {
    if (!this.hand) return change(); const c = this.cam, put = () => { c.updateProjectionMatrix(); c.updateMatrixWorld(); }; put(); const was = this.scale(), p = this.project(this.ctl.target); change(); c.zoom *= was / this.scale(); put(); const q = this.project(this.ctl.target); this.slip(q.x - p.x, q.y - p.y);
  }
  /** The wheel and the trackpad. Two fingers that slide move a drawing with `slides`; sideways they turn any other drawing. A pinch or a mouse wheel comes closer: the controls do that. */
  wheel(e) {
    if (!this.ctl.enabled) return; if (e.timeStamp - (this.rolled ?? -1e9) > 200) this.from = source(e); this.rolled = e.timeStamp; const from = e.deltaMode ? 'mouse' : e.ctrlKey || e.metaKey ? 'pinch' : this.from === 'pinch' ? source(e) : this.from, [dx, dy] = step(e), slide = from === 'pad' || (e.shiftKey && from !== 'pinch'), side = Math.abs(dx) > Math.abs(dy) || e.shiftKey;
    const moves = slide && this.content?.slides; if (!moves && !(slide && side)) return; e.preventDefault(); e.stopImmediatePropagation();
    if (!this.rolling) this.ctl.dispatchEvent({ type: 'start' }); clearTimeout(this.rolling); this.rolling = setTimeout(() => { this.rolling = 0; this.ctl.dispatchEvent({ type: 'end', wheel: true }); }, 180);
    if (moves) this.slip(...(e.shiftKey && !dx ? [dy, 0] : [dx, dy])); else this.tilt((dx || dy) * .005, 0);
  }
  place(az, pol) { const d = this.radius * 3, s = Math.sin(pol); this.cam.position.set(Math.sin(az) * s, Math.cos(pol), Math.cos(az) * s).multiplyScalar(d).add(this.ctl.target); this.cam.near = d - this.radius * 2.6; this.cam.far = d + this.radius * 2.6; this.dirty = true; }
  /** Turn the view to an azimuth, animated. */
  turn(delta) { if (this.anim?.flight) return; const from = this.ctl.getAzimuthalAngle(), az = this.view.az, to = Math.round((from + delta - az) / (Math.PI / 2)) * (Math.PI / 2) + az, pol = this.ctl.getPolarAngle(), end = this.flat ? TOP : this.style?.pol ?? ISO, t0 = performance.now(); this.anim = t => { const k = Math.min(1, (t - t0) / 420), e = 1 - (1 - k) ** 3; this.place(from + (to - from) * e, pol + (end - pol) * e); return k < 1; }; this.touch(); }
  /** Move the view: any of { az, pol, zoom, target } in ms. Resolves when it has arrived. */
  fly({ az, pol, zoom, target }, ms = 900) {
    const a0 = this.ctl.getAzimuthalAngle(), p0 = this.ctl.getPolarAngle(), z0 = this.cam.zoom, t0 = this.ctl.target.clone(), t1 = target || t0, turn = az == null ? 0 : Math.atan2(Math.sin(az - a0), Math.cos(az - a0)), at = performance.now();
    return new Promise(done => { this.anim = t => { const k = ms ? Math.min(1, (t - at) / ms) : 1, e = k * k * (3 - 2 * k); this.ctl.target.lerpVectors(t0, t1, e); if (zoom) this.cam.zoom = z0 * (zoom / z0) ** e; this.place(a0 + turn * e, p0 + ((pol ?? p0) - p0) * e); if (k >= 1) done(); return k < 1; }; this.anim.flight = true; this.dirty = true; });
  }
  /** Move the view over the drawing by css pixels, in ms. */
  pan(dx, dy, ms) { return this.fly({ target: this.over(dx, dy) }, ms); }
  /** The target of a view that stands css pixels to the right and down of this one. */
  over(dx, dy) { const k = 1 / this.scale(), m = this.cam.matrixWorld.elements; return this.ctl.target.clone().add(V(m[0], m[1], m[2]).multiplyScalar(dx * k)).add(V(m[4], m[5], m[6]).multiplyScalar(-dy * k)); }
  /** Bring the chosen things (`wish`) to the middle when they are outside the free part of the picture. */
  reveal(ms) {
    const box = new T.Box3(), [r, b, t] = this.inset || [0, 0, 0]; for (const o of [this.wish || []].flat()) box.expandByObject(o); this.wish = null; if (box.isEmpty()) return;
    const p = this.project(box.getCenter(V(0, 0, 0))), m = Math.min(40, (this.h - b - t) / 5); if (p.x > m && p.x < this.w - r - m && p.y > t + m && p.y < this.h - b - m) return; return this.pan(p.x - (this.w - r) / 2, p.y - (t + this.h - b) / 2, ms);
  }
  /** World units per css pixel at which a drawing of this size fits into the free space. */
  need({ height, aspect = 1.35 }) { const { w, h, inset: [r, b, t, gap = 0] = [0, 0, 0] } = this; return Math.max(height / (h - b - t), height * aspect / (w - r - gap)); }
  /** Fit the view. A drawing with `fits` arranges itself for the free room, and a visitor who has moved it keeps his place. inset: css pixels [right, bottom, top] that text or a panel covers, and a margin; the picture stands in the middle of the rest, with half the margin on each side. same: the room is the same, and only the camera changes. */
  fit(same) {
    if (!this.view) return; const { w, h, inset: [r, b, t, gap = 0] = [0, 0, 0] } = this, own = !same && this.content.fits?.(w - r - gap, h - b - t);
    if (own) { const v = this.view, at = this.looks(), here = this.ctl.target.distanceTo(v.target) < .01; Object.assign(v, own, { target: v.target.set(...own.target) }); /* a flight to it ends at the new place */ this.radius = this.content.radius; if (here) this.ctl.target.copy(v.target); this.place(...at); }
    const hh = this.need(this.view) * h / 2; Object.assign(this.cam, { top: hh, bottom: -hh, left: -hh * w / h, right: hh * w / h });
    if (r || b || t) this.cam.setViewOffset(w, h, r / 2, (b - t) / 2, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix();
  }
  /** Something moved: draw again, with its shadows. A turn of the camera alone needs no call, and it keeps them. */
  touch() { this.dirty = this.shifted = true; }
  /** Only colors are new: the shapes, their shadows and the light on them stay as they were, and that is most of the work. */
  tune() { this.tuned = true; }
  /** Only these things have moved: the next picture draws just the part in which they were and are, and the rest stays. For what moves in every picture, such as the arm of a conductor: a phone cannot draw all of it so often. They cast no shadow (cast: false). */
  stir(...list) { for (const o of list) this.moved.add(o); }
  /** That part, [x, y, width, height] in pixels of the buffers, or null when all must be drawn. pxW, px: pixels of a unit of the world and of a css pixel. */
  patch(pxW, px) {
    const all = new T.Box3(); let known = true; for (const o of this.moved) { const was = this.places.get(o), now = new T.Box3().setFromObject(o); this.places.set(o, now); if (was) all.union(was).union(now); else known = false; } this.moved.clear();
    if (!known) this.dirty = true; if (this.dirty || all.isEmpty()) return null; return this.pixels(all, this.style.reach * px + this.u.uAoR.value * pxW); // so far a thing changes what is beside it
  }
  /** The pixels of the buffers in which a box of the world stands, and so many around it. */
  pixels(all, far = 2) {
    const v = V(), lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (let i = 0; i < 8; i++) { v.set(i & 1 ? all.max.x : all.min.x, i & 2 ? all.max.y : all.min.y, i & 4 ? all.max.z : all.min.z).project(this.cam); [[v.x, this.W], [v.y, this.H]].forEach(([q, n], k) => { const p = (q * .5 + .5) * n; lo[k] = Math.min(lo[k], p - far); hi[k] = Math.max(hi[k], p + far); }); }
    const [x, y] = lo.map(p => 2 * Math.floor(Math.max(0, p) / 2)), w = Math.min(this.W, Math.ceil(hi[0])) - x, h = Math.min(this.H, Math.ceil(hi[1])) - y; return w > 0 && h > 0 ? [x, y, w, h] : null;
  }
  /** Draw into a buffer, or on the canvas (null): all of it, or only this part. */
  into(t, part) {
    const r = this.r, k = t === this.aoT ? .5 : t ? 1 : this.bw / this.W, on = !!part, [x, y] = on ? part.map(p => Math.floor(p * k)) : [0, 0], w = on ? Math.ceil((part[0] + part[2]) * k) - x : t?.width, h = on ? Math.ceil((part[1] + part[3]) * k) - y : t?.height;
    if (t) { t.scissorTest = on; t.scissor.set(x, y, w, h); } else { r.setScissorTest(on); if (on) r.setScissor(x, y, w, h); } r.setRenderTarget(t);
  }
  /** The shapes in a part of the picture. A camera that sees only this part leaves out all things beside it. */
  shapesIn([x, y, w, h]) {
    const { r, cam: c, near: n, gb, W, H } = this; n.projectionMatrix.makeScale(W / w, H / h, 1).setPosition((W - 2 * x - w) / w, (H - 2 * y - h) / h, 0).multiply(c.projectionMatrix); n.matrixWorld.copy(c.matrixWorld); n.matrixWorldInverse.copy(c.matrixWorldInverse);
    gb.viewport.set(x, y, w, h); this.into(gb, [x, y, w, h]); r.setClearColor(0, 0); r.clear(); r.render(this.scene, n); gb.viewport.set(0, 0, W, H); this.into(this.aoT, [x, y, w, h]); r.render(this.ao.s, cam0);
  }
  /** What sounds now: a style paints it in its color of sound, and marks it in a second way. o: an object, a list, or null for silence. level: how strong, 0 to 1. { mesh, at, n } is a part of an instanced mesh: n copies from `at` on. By hand: mesh.userData.sound, a number or a list with a number for each copy, and then tune(). */
  sounds(o, level = 1) {
    for (const d of this.loud) d.sound = 0; this.loud = new Set(); // only its own marks: a model that marks by hand also ends it
    for (const x of [o || []].flat()) if (x.mesh) { const d = x.mesh.userData; this.loud.add(d); d.sound ||= Array(d.idSpan || x.mesh.count).fill(0); d.sound.fill?.(level, x.at, x.at + x.n); } else x.traverse(({ userData: d }) => { d.sound = level; this.loud.add(d); });
    this.tune();
  }
  /** The amplitudes stand beside what the pointer marks: one point for each id. A part with the hint M.sound is only there while something sounds, such as a fingertip or a wave, so it always counts. */
  hear() { const t = this.u.tHot.value, d = t.image.data; let most = 0; for (const [a, z, m] of this.names) { const s = loud(m.userData); for (let i = a; i < z; i++) { const k = s[i - a] ?? s, v = Math.round(255 * k); if (k > most && shown(m)) most = k; if (d[2 * i + 3] !== v) { d[2 * i + 3] = v; t.needsUpdate = true; } } } this.u.uLoud.value = most; }
  /** Lines and dots of a style get finer when the things are small on the screen, or a trumpet becomes a black blot. In steps, and only when the view is at rest: patterns that change while one zooms flicker. */
  refine() {
    const thing = this.pxW * (this.content.thing ?? this.view.height * .6); if (thing === this.was) return; this.was = thing; clearTimeout(this.due);
    const want = 2 ** (Math.round(Math.log2(thing / 420) * 3) / 3), set = () => { this.line = want; this.dirty = true; }; if (!this.line) set(); else if (want !== this.line) this.due = setTimeout(set, 240);
  }
  render(dt = 0) {
    if (!this.root || !this.style) return; const r = this.r, u = this.u, c = this.cam;
    this.time += dt * FLOW; if (this.anim && !this.anim(performance.now())) this.anim = null;
    this.ctl.update(); c.updateMatrixWorld(); c.updateProjectionMatrix(); this.content.pin?.(); for (const { o } of this.away) if (shown(o)) o.userData.far(); this.scene.updateMatrixWorld();
    const pxW = this.H * c.zoom / (c.top - c.bottom), px = this.ss * this.dpr; // buffer pixels per world unit, per css pixel
    this.pxW = pxW / px; this.refine();
    const moved = this.moved.size ? this.patch(pxW, px) : null, shapes = this.dirty, part = shapes || this.tuned ? null : moved; if (shapes || moved || this.tuned) this.hear();
    if (shapes) {
      this.dirty = false; const R = this.radius, L = this.light, tgt = this.view.target;
      Object.assign(this.sun, { left: -R, right: R, top: R, bottom: -R, near: 0, far: R * 6 }); this.sun.position.copy(L).multiplyScalar(R * 3).add(tgt); this.sun.up.set(0, 1, .01); this.sun.lookAt(tgt); this.sun.updateMatrixWorld(); this.sun.updateProjectionMatrix();
      this.gMat.uniforms.uShadowM.value.multiplyMatrices(this.sun.projectionMatrix, this.sun.matrixWorldInverse); this.gMat.uniforms.uShadowBias.value = R / 700;
      const sun = [R, ...L, ...tgt].join(); if (this.shifted || sun !== this.lit) { this.shifted = false; this.lit = sun; this.scene.overrideMaterial = this.shadowMat; r.setRenderTarget(this.shadow); r.clear(); r.render(this.scene, this.sun); this.scene.overrideMaterial = null; }
      c.layers.set(LAYER.solid); this.into(this.gb); r.setClearColor(0, 0); r.clear(); r.render(this.scene, c);
      [u.t0.value, u.t1.value, u.t2.value, u.t3.value] = this.gb.textures; u.tDepth.value = this.gb.depthTexture; u.uRes.value.set(this.W, this.H); u.uPx.value = px; u.uPxW.value = pxW;
      u.uInvVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).invert(); u.uNearFar.value.set(c.near, c.far);
      const o = V(0, 0, 0).project(c); const whole = v => Math.round(Math.round(v / px) * px); u.uAnchor.value.set(whole((o.x * .5 + .5) * this.W), whole((o.y * .5 + .5) * this.H)); /* whole css pixels, or the dots change their look while the view moves */ u.uFaint.value = Math.min(1, Math.max(.35, this.line * 19)); const v = this.content.fits ? this.view : this.content.view, t = V(...v.target).project(c); u.uMiddle.value.set((t.x * .5 + .5) * this.W, (t.y * .5 + .5) * this.H, this.content.full ? 0 /* a disc behind a drawing that fills the picture shows only a piece of itself */ : v.height * pxW);
      const m = c.matrixWorld.elements; u.uRight.value.set(m[0], m[1], m[2]); u.uUp.value.set(m[4], m[5], m[6]); u.uView.value.set(m[8], m[9], m[10]);
      const e = this.edge, fine = this.uFine.value = this.fineOf(this.style.fine); u.uSil.value = e.sil * px * fine; u.uPart.value = e.part * px * fine; u.uCrease.value = e.crease * px * fine; u.uCreaseCos.value = e.creaseCos; u.uJump.value = e.jump;
      u.tAO.value = null; u.uAoR.value = (this.style.aoRadius || .06) * this.view.height;
      this.into(this.aoT); r.render(this.ao.s, cam0); u.tAO.value = this.aoT.texture;
    } else if (moved) this.shapesIn(moved);
    if (shapes || moved || this.tuned) { this.tuned = false; this.into(this.ink, part); r.render(this.paint.s, cam0); if (this.layers) this.paintAges(px); this.paintFar(px, part); }
    u.uTime.value = this.time; this.into(this.out, part); this.out.texture.mipmapsAutoUpdate = false; /* once is enough, after the lines */ this.copy.u.t.value = this.ink.texture; r.render(this.copy.s, cam0); this.out.texture.mipmapsAutoUpdate = true;
    const lines = o => { if (!o.isLinks) return; const s = { color: '#888', width: 1, alpha: 1, dash: [0, 0], hidden: 0, ...(this.style.roles[o.role] || (o.role === 'guide' ? { ...this.style.roles.assembly, width: 1, dash: [1.5, 5], alpha: .55, hidden: 0 } : this.style.roles.ink)), ...o.opt }, q = o.material.uniforms, p = s.pulse || [0, 0, 0]; q.tDepth.value = this.gb.depthTexture; q.uRes.value.set(this.W, this.H); q.uDash.value.set(s.dash[0] * px, s.dash[1] * px); q.uColor.value.set(s.color); q.uPulseColor.value.set(s.pulseColor || s.color); const few = Math.min(1, Math.max(.5, Math.min(this.w, this.h) / 700)); /* a small picture has short lines */ q.uPulse.value.set(p[0] * px * few, p[1] * px * few, p[2] * px * few, p[3] || 0); const wide = s.width > 2 ? Math.max(2, s.width * few) : s.width; q.uRound.value = s.round ? 1 : 0; q.uEdgeW.value = (s.width < 4 ? 0 : (s.edgeWidth || 0) * wide / s.width) * px; if (s.edge) q.uEdgeColor.value.set(s.edge); q.uWidth.value = Math.max(1, wide * px); q.uAlpha.value = s.alpha; q.uRun.value.set(...(s.run || [0, 0, 0])); q.uHidden.value = s.hidden; q.uPxW.value = pxW; q.uTime.value = this.time; q.uBias.value = this.radius * .0012 / (c.far - c.near); }; this.root.traverseVisible(lines);
    c.layers.set(LAYER.line); r.render(this.scene, c); c.layers.set(LAYER.solid);
    this.into(null, part); this.final.u.tInk.value = this.out.texture; r.render(this.final.s, cam0); if (part) r.setScissorTest(false);
  }
  /** least: how much finer the lines of a style may get. Below that they close up or vanish. */
  fineOf(least = 1) { return Math.min(1, Math.max(least, this.line)); }
  /** What stands far behind (userData.far), such as the tower of the MetroGnome in his room. The picture is painted as if it were not there, and then it comes over the paper, pale, with the same program: see laid() in glsl.js. So all styles have one rule, and the lines of what is near stay as they are. */
  paintFar(px, part) {
    const all = this.away.filter(q => shown(q.o)); if (!all.length) return; const own = this.layers?.map(l => l.era) ?? [], box = part ?? this.pixels(all.reduce((b, q) => b.expandByObject(q.o), new T.Box3())), list = [...(all.some(q => !own.includes(q.era)) ? [this.paint] : []), ...(this.layers ?? []).filter(l => all.some(q => q.era === l.era)).map(l => l.pass)]; if (!box) return;
    this.u.uAway.value = 64; this.into(this.ink, box); for (const { m, s } of list) { m.transparent = true; this.r.render(s, cam0); m.transparent = false; } this.u.uAway.value = 0; this.ink.scissorTest = false;
  }
  /** Paint each period over the base picture. */
  paintAges(px) {
    const r = this.r, { width, height, textures } = this.gb, w = Math.ceil(width / TILE), h = Math.ceil(height / TILE), t = (this.tiles ??= new T.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }));
    t.setSize(w, h); this.ages.u.t2.value = textures[2]; this.ages.u.uRes.value.set(width, height); r.setRenderTarget(t); r.render(this.ages.s, cam0); r.setRenderTarget(this.ink);
    for (const { era, v, z, fine, pass: { u, g, s } } of this.layers) { if (!this.eras.has(era)) continue; const p = px * (v.uFine.value = this.fineOf(fine)); u.tAges.value = t.texture; u.uTiles.value.set(w, h); g.instanceCount = w * h; v.uSil.value = z.sil * p; v.uPart.value = z.part * p; v.uCrease.value = z.crease * p; r.render(s, cam0); }
  }
  /** World position to css pixels of the canvas. */
  project(v) { const p = v.clone().project(this.cam); return { x: (p.x * .5 + .5) * this.w, y: (.5 - p.y * .5) * this.h, z: p.z }; }
  /** The point in the world at a css pixel and the depth that project() gives. */
  unproject(x, y, z) { return V(x / this.w * 2 - 1, 1 - y / this.h * 2, z).unproject(this.cam); }
  /** Id ranges of all meshes of an object. { mesh, at, n } is a part of a mesh: n ids from `at` on. An object with userData.stands, a list of such parts, stands for them. */
  idsOf(o) {
    const some = ({ mesh, at, n }) => { const b = this.names.find(x => x[2] === mesh); return b && shown(mesh) ? [[b[0] + at, b[0] + at + n, mesh]] : []; }; if (o.mesh) return some(o);
    const mine = new Set(), more = []; o.traverseVisible(m => { if (m.isMesh && !m.isLinks) mine.add(m); if (m.userData.stands) more.push(...m.userData.stands.flatMap(some)); }); return [...this.names.filter(n => mine.has(n[2])), ...more];
  }
  /** The present picture in cells of a few css pixels: how much ink each has, lines included, and which object is there. calm: ids whose even surface counts as paper. Call it after render(). */
  inkMap(cell, calm, word) {
    const r = this.r, cols = Math.ceil(this.w / cell), rows = Math.ceil(this.h / cell), n = cols * rows * 4;
    if (this.few?.width !== cols || this.few.height !== rows) { this.few?.dispose(); this.few = new T.WebGLRenderTarget(cols, rows, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); }
    const read = (tex, by) => { const b = new Uint8Array(n), up = new Uint8Array(n); by.u.t.value = tex; by.u.uCell?.value.set(1 / cols, 1 / rows); r.setRenderTarget(this.few); r.render(by.s, cam0); r.readRenderTargetPixels(this.few, 0, 0, cols, rows, b); r.setRenderTarget(null); for (let y = 0; y < rows; y++) up.set(b.subarray(y * cols * 4, (y + 1) * cols * 4), (rows - 1 - y) * cols * 4); return up; };
    const rgb = read(this.out.texture, this.sift), raw = read(this.gb.textures[2], this.copy), id = new Uint16Array(cols * rows), many = new Map(); for (let i = 0; i < id.length; i++) id[i] = raw[i * 4] * 256 + raw[i * 4 + 1];
    // The page color is the most common color along the border of the picture.
    const add = i => { const k = (rgb[i * 4] >> 2) << 12 | (rgb[i * 4 + 1] >> 2) << 6 | rgb[i * 4 + 2] >> 2, m = many.get(k) || { n: 0, i }; m.n++; many.set(k, m); }; for (let x = 0; x < cols; x++) { add(x); add((rows - 1) * cols + x); } for (let y = 0; y < rows; y++) { add(y * cols); add(y * cols + cols - 1); }
    const bare = new Uint8Array(65537); for (const [a, z, m] of this.names) if (m.userData.full) bare.fill(1, a + 1, z + 1); const { i } = [...many.values()].reduce((a, b) => (b.n > a.n ? b : a)); return inkMap({ cols, rows, cell, rgb, id, calm, bare, word, busy: k => rgb[k * 4 + 3], paper: rgb.slice(i * 4, i * 4 + 3) });
  }
  /** The mesh under a css pixel, or null. */
  pick(x, y) {
    const X = Math.floor(x * this.dpr * this.ss), Y = this.H - 1 - Math.floor(y * this.dpr * this.ss); if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) return null;
    const b = new Uint8Array(4); this.r.readRenderTargetPixels(this.gb, X, Y, 1, 1, b, undefined, 2); const id = b[0] * 256 + b[1] - 1; if (id < 0) return null;
    const hit = this.names.find(([a, z]) => id >= a && id < z); return hit ? { mesh: hit[2], index: id - hit[0], id } : null;
  }
  /** All things within r css pixels of a point, the closest first: small signs need no exact aim. */
  around(x, y, r) {
    const k = this.dpr * this.ss, n = Math.ceil(r * k), cx = Math.floor(x * k), cy = this.H - 1 - Math.floor(y * k), x0 = Math.max(0, cx - n), y0 = Math.max(0, cy - n), w = Math.min(this.W, cx + n + 1) - x0, h = Math.min(this.H, cy + n + 1) - y0; if (w < 1 || h < 1) return [];
    const b = new Uint8Array(w * h * 4), far = new Map(); this.r.readRenderTargetPixels(this.gb, x0, y0, w, h, b, undefined, 2);
    for (let i = 0; i < w * h; i++) { const id = b[i * 4] * 256 + b[i * 4 + 1] - 1; if (id < 0) continue; const d = Math.hypot(x0 + i % w - cx, y0 + Math.floor(i / w) - cy); if (d <= n && d < (far.get(id) ?? Infinity)) far.set(id, d); }
    return [...far].sort((p, q) => p[1] - q[1]).map(([id]) => { const hit = this.names.find(([a, z]) => id >= a && id < z); return hit && { mesh: hit[2], index: id - hit[0], id }; }).filter(Boolean);
  }
  /** Highlight an object, a list of objects, or null: styles read this through hot(g). */
  highlight(o) { this.glow([o || []].flat().flatMap(x => this.idsOf(x)).map(([a, z]) => [a + 1, z + 1])); }
  /** The same for ranges of numbers [first, last + 1]. */
  glow(s) {
    if (String(s) === String(this.hot)) return;
    const t = this.u.tHot.value, d = t.image.data; for (const [v, list] of [[0, this.hot], [255, s]]) for (const [a, z] of list) for (let i = a; i < z; i++) d[2 * i] = v; t.needsUpdate = true; this.hot = s; this.tune();
  }
}
