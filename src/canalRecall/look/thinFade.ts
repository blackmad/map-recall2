// Thin-element fade (lane R3-A, #230): trim, cornices, decals and facade extras narrower than a pixel on screen.
//
// User shot S3 (map-recall2-screenshots engine/2026-11-06-user-shots/s3-weesperstraat-slab-moire.png): moving stripes
// on the Weesperstraat slab while the camera moves. Round 2 (#228) found the moving pixels on eaves, parapet and
// cornice lines: geometry a few centimetres to a few decimetres across, drawn at 150 m where it covers less than one
// pixel, so MSAA's four samples catch it on some frames and miss it on the next.
//
// Every facade chunk vertex carries `thin` (threeBuildingMesh.ts buildChunk): x = the triangle's smallest
// cross-section in cm (its shortest altitude, 1..254; 0 = not a thin element: walls, roofs, lids) and y = its owner
// class (THIN_CLASS). The fragment shader projects the cross-section to framebuffer pixels
// (`px = thin_m * thinFocalPx / vFacDist`, thinFocalPx = P11 * the pass viewport height / 2, projectionFocal11 and
// passHeightPx below; regression tests/e2e/thin-focal.spec.ts) and
// below THIN_FADE_FROM_PX dithers the element out with the screen-door hash of the city fade (no blending, no sort);
// between THIN_FADE_FROM_PX and THIN_FADE_TO_PX it fades in. The wall behind stays. Decals and trim (class `trim`)
// also get a small depth bias so a 1-2 cm proud decal stops z-fighting its wall at distance.
//
// `?thinFade=0` (or `window.__canalRecallThinFade = false`) leaves every program key and picture as before.
// `?thinDebug=owner` paints each chunk pixel by its owner class (THIN_OWNER_CLASSES), for swap-zfight's ZFIGHT_OWNER.
// One installer (installThinFade) patches a finished city-look or lit-facade material: the only hook in
// look/cityLook.ts and rendererShared/litFacadeMaterial.ts.

/** Owner classes, `thin.y`. 0: a mesh without the attribute (kits, slot meshes, boats). */
export const THIN_CLASS = {
  other: 0, wall: 1, roof: 2, lid: 3, trim: 4, cornice: 5, frontage: 6, extrasStrip: 7, extrasBox: 8, extrasOther: 9, shell: 10,
} as const;
export type ThinClass = typeof THIN_CLASS[keyof typeof THIN_CLASS];

/** The owner view's flat colours (sRGB bytes): the cube's corners and three face centres, ≥ 254 apart in L1, so a resolved pixel buckets within L1 90. */
export const THIN_OWNER_CLASSES = [
  { name: 'other', id: THIN_CLASS.other, rgb: [0, 0, 0] },
  { name: 'wall', id: THIN_CLASS.wall, rgb: [255, 255, 255] },
  { name: 'roof', id: THIN_CLASS.roof, rgb: [255, 0, 0] },
  { name: 'lid', id: THIN_CLASS.lid, rgb: [128, 0, 128] },
  { name: 'trim-decal', id: THIN_CLASS.trim, rgb: [0, 255, 0] },
  { name: 'cornice', id: THIN_CLASS.cornice, rgb: [0, 0, 255] },
  { name: 'frontage', id: THIN_CLASS.frontage, rgb: [255, 255, 0] },
  { name: 'extras-strip', id: THIN_CLASS.extrasStrip, rgb: [255, 0, 255] },
  { name: 'extras-box', id: THIN_CLASS.extrasBox, rgb: [0, 255, 255] },
  { name: 'extras-other', id: THIN_CLASS.extrasOther, rgb: [128, 128, 0] },
  { name: 'shell', id: THIN_CLASS.shell, rgb: [0, 128, 128] },
] as const;

/** Below this many framebuffer pixels across a thin element is gone; above THIN_FADE_TO_PX it is solid. */
export const THIN_FADE_FROM_PX = 1;
export const THIN_FADE_TO_PX = 2;
/**
 * The same two limits for the facade extras (balcony railings, window bars, hoists; classes 6 to 9). A bar one to two
 * pixels wide is what MSAA draws well, and there the screen door turned it into a dotted line: on 51,600 buildings with a
 * balcony the railing was dots from 14 m on (random ride 8, 2026-12-22). They now stay whole down to one pixel. Cornices,
 * trim and decals, the parts whose stripes moved on the Weesperstraat slab, keep the wider ramp.
 */
export const THIN_FADE_EXTRAS_FROM_PX = 0.5;
export const THIN_FADE_EXTRAS_TO_PX = 1;
/** The same two for `?thinFade=smooth`: from one pixel up, multisampling draws an element well enough by itself. */
export const THIN_SMOOTH_FROM_PX = 0.375;
export const THIN_SMOOTH_TO_PX = 1;
/** Clip-space depth bias of `trim` (decals 1-2 cm proud, gableTrim.ts PROUD), in units of w. */
export const THIN_TRIM_DEPTH_BIAS = 4e-6;
/** Largest cross-section the attribute records (cm); anything wider is not thin. */
export const THIN_MAX_CM = 254;

/** The cross-section of a triangle, cm: its shortest altitude (2 · area / longest edge), 0 when wider than THIN_MAX_CM. */
export function thinCm(a: readonly number[], b: readonly number[], c: readonly number[]): number {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  const area2 = Math.hypot(cx, cy, cz);
  const l = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
  if (!(l > 0) || !(area2 > 0)) return 1;
  const cm = Math.round(area2 / l * 100);
  return cm > THIN_MAX_CM ? 0 : Math.max(1, cm);
}

/** The fade's coverage at `px` framebuffer pixels across (the shader's ramp, for tests and reports). */
export function thinFadeCoverage(px: number, thinClass: ThinClass = THIN_CLASS.trim): number {
  const extra = thinClass >= THIN_CLASS.frontage && thinClass <= THIN_CLASS.extrasOther;
  const from = extra ? THIN_FADE_EXTRAS_FROM_PX : THIN_FADE_FROM_PX, to = extra ? THIN_FADE_EXTRAS_TO_PX : THIN_FADE_TO_PX;
  return Math.max(0, Math.min(1, (px - from) / (to - from)));
}

/** `thinFocalPx`: framebuffer pixels per metre at 1 m from the eye (projectionMatrix[1][1] · height / 2). */
export const thinFocalPx = (projection11: number, drawingBufferHeight: number): number => projection11 * drawingBufferHeight / 2;

/**
 * The projection's vertical focal term from a camera's `projectionMatrix` (three.js column-major `elements`), for a
 * pure projection and for one that carries the view rotation too. The shared frame's camera keeps identity matrices
 * and draws with clipFromWorld = P · V (rendererShared/sharedFrame.ts: "the view lives in its projection"), so
 * elements[5] there is P11 times the north component of the camera's up vector: ~0 for a ride camera facing east or
 * west, and every thin element (all facade extras: stoops, door surrounds, hoist beams, cornices) faded out at any
 * distance (lane register-extras 2026-11-10). The y row's length is P11 for both (V is a rotation; with an off-centre
 * principal point the P12 term adds in quadrature and is small).
 */
export function projectionFocal11(elements: ArrayLike<number>): number {
  // Row 1 (screen y) and row 3 (w) over x, y, z. A perspective row 3 is -lambda * forward: MapLibre's clip matrix
  // carries a homogeneous factor lambda (invisible to rendering, so P * V * lambda draws the same), and the
  // shared frame's clipFromWorld = clipFromMercator * mercatorFromWorld kept it: lane TF measured the default chase at
  // 7292 px/m for a 36.87 deg, 900 px frame (1350), 5.4x long, so the fade almost never ran there. Dividing by |row 3|
  // removes lambda, and taking row 1 off its forward part drops an off-centre principal point (the chase padding).
  // An orthographic row 3 has no x, y, z: the row's length is the answer, as before.
  const r1 = [elements[1], elements[5], elements[9]], r3 = [elements[3], elements[7], elements[11]];
  const w = Math.hypot(r3[0], r3[1], r3[2]);
  if (!(w > 1e-12)) return Math.hypot(r1[0], r1[1], r1[2]);
  const along = (r1[0] * r3[0] + r1[1] * r3[1] + r1[2] * r3[2]) / w;
  return Math.sqrt(Math.max(0, r1[0] ** 2 + r1[1] ** 2 + r1[2] ** 2 - along * along)) / w;
}

function pageParam(param: string): string | null {
  try {
    return typeof URLSearchParams === 'function' ? new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? '').get(param) : null;
  } catch { return null; }
}

/** `?thinFade=0|1` (or `window.__canalRecallThinFade`). On unless asked off. */
export function thinFadeEnabled(): boolean {
  const g = globalThis as Record<string, unknown>;
  const asked = g.__canalRecallThinFade ?? pageParam('thinFade');
  return !(asked === false || asked === '0' || asked === 'false' || asked === 'off');
}

/**
 * `?thinFade=smooth` (or `window.__canalRecallThinFade = 'smooth'`): a trial, off by default (notes aabfa8b4, 7f9ec75c "why
 * are these flickering in the distance"). The element fades below one pixel, not two, and its coverage goes to the
 * multisample mask (alpha to coverage) instead of dropping whole pixels in a pattern fixed to the screen, which a riding camera drags
 * the element through. Without multisampling (`?msaa=0`, small phones) thin elements stay solid.
 */
export function thinFadeSmooth(): boolean {
  const g = globalThis as Record<string, unknown>;
  return (g.__canalRecallThinFade ?? pageParam('thinFade')) === 'smooth';
}

/**
 * `?thinFade=pixel`: the same limits as `smooth` (solid from one pixel up) with today's dropped pixels below them, a trial, off
 * by default. `smooth` cost 3 to 4.5 ms a frame on an M4 Pro (2026-12-22): it blends every wall and writes a sample mask. This
 * one only moves the ramp, so it draws with the same state as today.
 */
export function thinFadeFromOnePixel(): boolean {
  const g = globalThis as Record<string, unknown>;
  return (g.__canalRecallThinFade ?? pageParam('thinFade')) === 'pixel';
}

/**
 * `?thinPanels=0` (or `window.__canalRecallThinPanels = false`, THIN_PANELS=0) turns it off. Feedback fc2db7f2 (café
 * Hendrix, Da Costabuurt, David: "what's the black diagonal line here about?"): a fascia panel on the corner's chamfer
 * was cut into four triangles, two of them slivers along its diagonal (the panel's two edges stood 1 cm apart in height).
 * thinCm read each sliver as a 1 cm element and the fade dithered it out, so a dark line ran across the panel at any
 * distance. A triangle that shares an edge with a coplanar triangle of the same colour is part of that surface: it takes
 * the thickest such neighbour's size (0, not thin, when a neighbour is not thin). A strip of two thin halves stays thin.
 */
export function thinPanelsOn(): boolean {
  const g = globalThis as Record<string, unknown> & { process?: { env?: Record<string, string | undefined> } };
  const asked = g.__canalRecallThinPanels ?? pageParam('thinPanels') ?? g.process?.env?.THIN_PANELS ?? null;
  return !(asked === false || asked === '0' || asked === 'false' || asked === 'off');
}

/** Each triangle's thin size (thinCm, 0 = not thin) after panelling: see thinPanelsOn. `key` groups by colour. */
export function panelThinCm(tris: ReadonlyArray<{ p: ReadonlyArray<readonly number[]> }>, key: (i: number) => string): number[] {
  const own = tris.map(t => (t.p.length < 3 ? 0 : thinCm(t.p[0], t.p[1], t.p[2])));
  const plane = tris.map(t => {
    if (t.p.length < 3) return null;
    const [a, b, c] = t.p, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
    return l > 1e-12 ? [nx / l, ny / l, nz / l, (nx * a[0] + ny * a[1] + nz * a[2]) / l] : null;
  });
  // A number for each corner (to the millimetre) and each edge: six text keys a triangle were a tenth of all a near chunk throws away.
  const corners = new Map<number, Map<number, number>>(), byEdge = new Map<number, number[]>();
  let met = 0;
  const corner = (q: readonly number[]): number => {
    const xy = Math.round(q[0] * 1000) * 2 ** 26 + Math.round(q[1] * 1000), z = Math.round(q[2] * 1000);
    let up = corners.get(xy); if (!up) corners.set(xy, up = new Map());
    let id = up.get(z); if (id === undefined) up.set(z, id = met++);
    return id;
  };
  const edge = (a: number, b: number): number => a < b ? a * 2 ** 26 + b : b * 2 ** 26 + a;
  tris.forEach((t, i) => {
    if (!own[i] || !plane[i] || t.p.length !== 3) return;
    for (let k = 0; k < 3; k++) {
      const e = edge(corner(t.p[k]), corner(t.p[(k + 1) % 3])), l = byEdge.get(e);
      if (l) l.push(i); else byEdge.set(e, [i]);
    }
  });
  if (!byEdge.size) return own;
  // Every triangle, thin or not, can be a thin one's neighbour: index the others' edges only where they meet a thin one.
  tris.forEach((t, i) => {
    if (own[i] || !plane[i] || t.p.length !== 3) return;
    for (let k = 0; k < 3; k++) {
      byEdge.get(edge(corner(t.p[k]), corner(t.p[(k + 1) % 3])))?.push(i);
    }
  });
  const out = own.slice();
  for (const list of byEdge.values()) {
    if (list.length < 2) continue;
    for (const i of list) {
      if (!own[i]) continue;
      for (const j of list) {
        if (j === i || key(i) !== key(j)) continue;
        const p = plane[i]!, q = plane[j]!;
        if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] < 0.9999 || Math.abs(p[3] - q[3]) > 0.002) continue;
        if (!own[j]) out[i] = 0; else if (out[i]) out[i] = Math.max(out[i], own[j]);
      }
    }
  }
  return out;
}

/** `?thinDebug=owner` (or `window.__canalRecallThinDebug = 'owner'`). Off by default. */
export function thinDebugMode(): 'owner' | null {
  const g = globalThis as Record<string, unknown>;
  return (g.__canalRecallThinDebug ?? pageParam('thinDebug')) === 'owner' ? 'owner' : null;
}

const f = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
const v3 = (rgb: readonly number[]) => `vec3(${rgb.map(c => (c / 255).toFixed(4)).join(', ')})`;

const VERTEX_DECLS = /* glsl */ `
attribute vec2 thin;
varying float vThinM;
flat varying float vThinClass;
`;
const VERTEX_BODY = /* glsl */ `
vThinM = thin.x * 0.01; vThinClass = thin.y;
#ifdef CITY_THIN_FADE
if (thin.y > ${f(THIN_CLASS.trim - 0.5)} && thin.y < ${f(THIN_CLASS.trim + 0.5)}) gl_Position.z -= ${THIN_TRIM_DEPTH_BIAS.toExponential()} * gl_Position.w;
#endif
`;
const FRAGMENT_DECLS = /* glsl */ `
uniform float thinFocalPx;
varying float vThinM;
flat varying float vThinClass;
vec3 thinOwnerColour(float c) {
${THIN_OWNER_CLASSES.map(k => `  if (c < ${f(k.id + 0.5)}) return ${v3(k.rgb)};`).join('\n')}
  return vec3(0.5);
}
`;
const FRAGMENT_FADE = /* glsl */ `
float thinAlpha = 1.0;
#ifdef CITY_THIN_FADE
if (vThinM > 0.0) {
  float thinPx = vThinM * thinFocalPx / max(vFacDist, 0.01);
  bool thinExtra = vThinClass > ${f(THIN_CLASS.frontage - 0.5)} && vThinClass < ${f(THIN_CLASS.extrasOther + 0.5)};
  float thinCover = thinExtra
    ? clamp((thinPx - ${f(THIN_FADE_EXTRAS_FROM_PX)}) / ${f(THIN_FADE_EXTRAS_TO_PX - THIN_FADE_EXTRAS_FROM_PX)}, 0.0, 1.0)
    : clamp((thinPx - ${f(THIN_FADE_FROM_PX)}) / ${f(THIN_FADE_TO_PX - THIN_FADE_FROM_PX)}, 0.0, 1.0);
#if defined(CITY_THIN_SMOOTH) || defined(CITY_THIN_PIXEL)
  thinCover = clamp((thinPx - ${f(THIN_SMOOTH_FROM_PX)}) / ${f(THIN_SMOOTH_TO_PX - THIN_SMOOTH_FROM_PX)}, 0.0, 1.0);
#endif
#ifdef CITY_THIN_SMOOTH
  if (thinCover <= 0.0) discard;
  thinAlpha = thinCover;
#else
  if (thinCover < 1.0 && fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296))) >= thinCover) discard;
#endif
}
#endif
`;
const FRAGMENT_SMOOTH = /* glsl */ `
#ifdef CITY_THIN_SMOOTH
gl_FragColor.a = thinAlpha;
#endif
`;
const FRAGMENT_OWNER = /* glsl */ `
#ifdef CITY_THIN_OWNER
gl_FragColor = vec4(thinOwnerColour(vThinClass), 1.0);
#endif
`;

/** Shared by every patched material: updated before each draw from the camera and the pass's viewport. */
const FOCAL = { value: 1000 };
/** The live value (tests and the e2e focal probe). */
export const thinFocalUniform = (): { readonly value: number } => FOCAL;

/**
 * The height in framebuffer pixels that clip space maps onto for the draw in progress: three's current viewport (the
 * screen viewport times the pixel ratio, or the render target's), falling back to the drawing buffer size.
 *
 * Not `getDrawingBufferSize`: that answers three's own `_width/_height`, which only `setSize` updates. Both hosts size
 * the canvas themselves and set the viewport (engine/frameHost.ts `resize` writes canvas.width/height, the shared
 * frame takes MapLibre's), so a frame host renderer built on a fresh canvas kept the canvas default 300 × 150 for
 * life: the fade read 150 px for a 900 px frame, 6x short, and 14 cm speklagen dissolved at ~20 m in house:frames
 * (lane TF 2026-11-13: thinFocalPx 48.9 = P11 0.651 (the 114 deg pano lens) x 150 / 2).
 */
export function passHeightPx(renderer: any): number {
  if (renderer?.getCurrentViewport) {
    const v = renderer.getCurrentViewport(VIEWPORT);
    if (v && v.w > 0) return v.w;
  }
  return renderer?.getDrawingBufferSize ? renderer.getDrawingBufferSize(SIZE).y : 0;
}
const VIEWPORT = { x: 0, y: 0, z: 0, w: 0, copy(v: { x: number; y: number; z: number; w: number }) { this.x = v.x; this.y = v.y; this.z = v.z; this.w = v.w; return this; } };
const SIZE = { x: 0, y: 0, set(x: number, y: number) { this.x = x; this.y = y; return this; }, floor() { this.x = Math.floor(this.x); this.y = Math.floor(this.y); return this; } };

/** Patch shader strings (exported for the tests): returns null when an anchor is missing (the material is left alone). */
export function patchThinShaders(vertex: string, fragment: string, lit: boolean): { vertex: string; fragment: string } | null {
  const main = 'void main() {';
  const dist = /vFacDist = length\([^;]*\);/;
  const ghost = 'if (HL_GHOST(vHighlight)) discard;';
  if (!vertex.includes(main) || !dist.test(vertex) || !fragment.includes(main) || !fragment.includes(ghost)) return null;
  const v = vertex.replace(main, `${VERTEX_DECLS}${main}`).replace(dist, m => `${m}${VERTEX_BODY}`);
  let fr = fragment.replace(main, `${FRAGMENT_DECLS}${main}`).replace(ghost, `${ghost}${FRAGMENT_FADE}`);
  if (lit) {
    if (!fr.includes('#include <dithering_fragment>')) return null;
    fr = fr.replace('#include <dithering_fragment>', `#include <dithering_fragment>${FRAGMENT_OWNER}${FRAGMENT_SMOOTH}`);
  } else {
    const end = fr.lastIndexOf('}');
    fr = `${fr.slice(0, end)}${FRAGMENT_OWNER}${FRAGMENT_SMOOTH}${fr.slice(end)}`;
  }
  return { vertex: v, fragment: fr };
}

/**
 * The one hook: patch a facade-chunk material (city look, lit or unlit, or the lit facade material) for the thin fade
 * and the owner view. A no-op (the material and its program key untouched) when both are off.
 */
export function installThinFade(material: any, lit: boolean, options: { fade?: boolean; debug?: 'owner' | null; smooth?: boolean; fromOnePixel?: boolean } = {}): any {
  const fade = options.fade ?? thinFadeEnabled(), debug = options.debug === undefined ? thinDebugMode() : options.debug;
  if (!fade && !debug) return material;
  const smooth = fade && (options.smooth ?? thinFadeSmooth()), fromOnePixel = fade && !smooth && (options.fromOnePixel ?? thinFadeFromOnePixel());
  if (smooth) {
    material.alphaToCoverage = true;
    // The alpha is the mask only: the picture's own alpha stays 1 (the page would show through the canvas).
    Object.assign(material, { blending: 5 /* CustomBlending */, blendEquation: 100 /* Add */, blendSrc: 201 /* One */, blendDst: 200 /* Zero */, blendSrcAlpha: 200, blendDstAlpha: 201 });
  }
  material.defines = { ...(material.defines ?? {}), ...(fade ? { CITY_THIN_FADE: '' } : {}), ...(smooth ? { CITY_THIN_SMOOTH: '' } : {}), ...(fromOnePixel ? { CITY_THIN_PIXEL: '' } : {}), ...(debug ? { CITY_THIN_OWNER: '' } : {}) };
  // A mesh without `thin` (kits, boats) reads the attribute's generic value, which WebGL shares across programs per
  // location: pin it to (0, 0) (not thin, class other) so a value another program left there cannot fade a kit out.
  material.defaultAttributeValues = { ...(material.defaultAttributeValues ?? {}), thin: [0, 0] };
  if (lit) {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = function (this: any, shader: any, renderer: any) {
      before?.call(this, shader, renderer);
      const patched = patchThinShaders(shader.vertexShader, shader.fragmentShader, true);
      if (!patched) return;
      shader.vertexShader = patched.vertex; shader.fragmentShader = patched.fragment;
      shader.uniforms.thinFocalPx = FOCAL;
    };
  } else {
    const patched = patchThinShaders(material.vertexShader, material.fragmentShader, false);
    if (!patched) return material;
    material.vertexShader = patched.vertex; material.fragmentShader = patched.fragment;
    material.uniforms = { ...material.uniforms, thinFocalPx: FOCAL };
  }
  // The program cache key stays the factory's: three hashes `defines` into every program key, so CITY_THIN_FADE /
  // CITY_THIN_OWNER already keep a patched program apart from an unpatched one (and the registry keys stay as pinned).
  const render = material.onBeforeRender;
  material.onBeforeRender = function (this: any, renderer: any, scene: any, camera: any, ...rest: any[]) {
    render?.call(this, renderer, scene, camera, ...rest);
    const h = passHeightPx(renderer);
    const e = camera?.projectionMatrix?.elements, p11 = e ? projectionFocal11(e) : NaN;
    if (h > 0 && Number.isFinite(p11) && p11 > 0) FOCAL.value = thinFocalPx(p11, h);
  };
  material.userData = { ...(material.userData ?? {}), thinFade: fade, thinDebug: debug };
  return material;
}
