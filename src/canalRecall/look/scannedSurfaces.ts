/**
 * Scanned street clinker and wall brick with relief (lane lively-light, 2026-12-22; `?scans=`, on by default).
 * Two surfaces from Poly Haven (CC0), cleaned and packed by scripts/look/build-scanned-surfaces.ts.
 *
 * A scan gives shape, not colour: a tone around 1, a surface normal, and how warm or cool each brick is beside its
 * neighbours. The game's own palette still sets the hue and the brightness, so a street keeps its colour and the light
 * keeps its level; what is new is that each brick is its own, has an edge, and catches the sun.
 *
 * Up close only: past the distance where a course is a few pixels the walls cross-fade to the painted cell and the
 * street's mips average to its flat tone.
 */
export type ScannedSurfaceId = 'klinker' | 'klinkerRun' | 'brick';
/** On by default: both (David, 2026-12-22: "brick is way better"; the clinker once its joints were lightened). */
export const SCANS_DEFAULT: readonly ScannedSurfaceId[] = ['brick', 'klinker'];

/** `?scans=0|1|brick|klinker` (or `window.__canalRecallScans`): whether a surface draws its scan; 1 is both. */
export function scanOn(id: ScannedSurfaceId, search?: string): boolean {
  const g = globalThis as { __canalRecallScans?: unknown; location?: { search?: string } };
  const asked = String((search === undefined ? g.__canalRecallScans : undefined) ?? /[?&]scans=([^&]*)/.exec(search ?? g.location?.search ?? '')?.[1] ?? '');
  if (asked === 'brick' || asked === 'klinker') return asked === id;
  if (asked === '') return SCANS_DEFAULT.includes(id);
  return !['0', 'false', 'off'].includes(asked);
}

/** `metres` is what one tile covers, `brickM` a brick's length, `px` the shipped tile. */
export const SCANNED_SURFACES = {
  klinker: { source: 'herringbone_pavement', file: 'materials/polyhaven/klinker.webp', metres: 2, brickM: 0.2, px: 1024 },
  /** Running bond, for brick pavements (paving/looks.ts); half the pixels, the bricks are plain. The scan's pavers are 10 cm
   *  wide, Amsterdam's clinkers under 7: `across` is what the tile covers across its courses. */
  klinkerRun: { source: 'brick_pavement_04', file: 'materials/polyhaven/klinker-run.webp', metres: 2, across: 1.35, brickM: 0.2, px: 512 },
  brick: { source: 'red_brick_03', file: 'materials/polyhaven/brick.webp', metres: 1, brickM: 0.21, px: 512 },
} as const;

/** The byte that means "the palette's own tone"; twice it is the brightest a texel can be. */
export const SCAN_TONE_ONE = 128;
/** (red - blue) / luminance that a warmth byte of 255 stands for. */
export const SCAN_WARMTH_GAIN = 0.5;

/** The four stacked greyscale tiles of a packed file as one RGBA tile: tone, normal x, normal y, warmth. */
export function unpackScan(rgba: ArrayLike<number>, px: number): Uint8Array {
  const n = px * px, out = new Uint8Array(n * 4);
  for (let t = 0; t < 4; t++) for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    // GL rows run bottom up.
    out[((px - 1 - y) * px + x) * 4 + t] = rgba[((t * px + y) * px + x) * 4];
  }
  return out;
}

const loaded = new Map<ScannedSurfaceId, Promise<{ data: Uint8Array; px: number }>>();
/** The unpacked pixels of a surface. Asked for again after it has loaded, it comes from the browser's cache: nothing here keeps the pixels (4 MB a scan). */
export function loadScan(id: ScannedSurfaceId): Promise<{ data: Uint8Array; px: number }> {
  let p = loaded.get(id);
  if (!p) { loaded.set(id, p = (async () => {
    const s = SCANNED_SURFACES[id], image = new Image();
    image.src = new URL(s.file, document.baseURI).href;
    await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = s.px; canvas.height = s.px * 4;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(image, 0, 0);
    return { data: unpackScan(ctx.getImageData(0, 0, s.px, s.px * 4).data, s.px), px: s.px };
  })()); const done = () => { loaded.delete(id); }; p.then(done, done); }
  return p;
}

/** A texture that is neutral (tone 1, flat, no warmth) until `id` has loaded, then the scan; `onLoad` asks for a frame. */
export function scanTexture(THREE: any, id: ScannedSurfaceId, anisotropy: number, onLoad: () => void): any {
  const t = new THREE.DataTexture(null, 1, 1, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = anisotropy;
  fillScan(t, id, onLoad);
  return t;
}
/** Neutral now, the scan once it has loaded: at the start, and after a lost context where the pixels were let go (pixelRelease.ts). */
export function fillScan(t: any, id: ScannedSurfaceId, onLoad: () => void): void {
  t.image = { data: new Uint8Array([SCAN_TONE_ONE, 128, 128, 128]), width: 1, height: 1 }; t.needsUpdate = true;
  loadScan(id).then(({ data, px }) => { t.dispose(); t.image = { data, width: px, height: px }; t.needsUpdate = true; onLoad(); }).catch(() => { /* stays neutral: the drawn surface */ });
}

/** How far a scan's normals tilt the lit surface: more than the scan's own, because the sun is the only strong light. */
export const SCAN_RELIEF = { klinker: 0.4, brick: 1.1 } as const;

/** `scanApply`: tone and warmth on a linear colour; `scanBend`: the view normal tilted along the texture's own axes. */
export const SCAN_GLSL = /* glsl */ `
vec3 scanApply(vec3 c, vec4 s, float k) {
  float tone = mix(1.0, s.r * ${(255 / SCAN_TONE_ONE).toFixed(5)}, k), warm = (s.a - 0.50196) * ${(2 * SCAN_WARMTH_GAIN).toFixed(2)} * k;
  return c * pow(tone, 2.2) * vec3(1.0 + warm, 1.0, 1.0 - warm);
}
vec3 scanBend(vec3 n, vec3 viewPos, vec2 uv, vec4 s, float k) {
  vec3 px = dFdx(viewPos), py = dFdy(viewPos); vec2 ux = dFdx(uv), uy = dFdy(uv);
  vec3 a = cross(py, n), b = cross(n, px);
  vec3 t = a * ux.x + b * uy.x, w = a * ux.y + b * uy.y;
  float len = max(dot(t, t), dot(w, w));
  if (len <= 0.0) return n;
  // The derivative frame of three's own normal maps; its determinant keeps it right on a back face or a mirrored uv.
  float inv = inversesqrt(len) * (dot(px, a) < 0.0 ? -1.0 : 1.0);
  vec2 d = (s.gb - 0.50196) * 2.0 * k;
  return normalize(n + (t * d.x + w * d.y) * inv);
}`;

/** The scans' course height in metres (14 courses a metre, the Amsterdam brick), and the screen pixels a course needs. */
const COURSE_M = 1 / 14, COURSE_PX = [2.5, 5] as const;

/**
 * The wall brick in the city material (cityLook.ts, define CITY_SCAN). `scanBrick` is 1 where the wall is brick: a bay
 * cell whose window table row says so, or the two brick slots.
 */
export const SCAN_WALL_DECLS = /* glsl */ `
#ifdef CITY_SCAN
uniform sampler2D brickScan;
#ifdef CITY_SLOT
uniform float scanSlotBase;
#endif
vec2 scanUv = vec2(0.0);
vec4 scanS = vec4(0.50196);
float scanK = 0.0;
${SCAN_GLSL}
// Metres a unit of uv covers, in steps of 0.1 m: the raw figure trembles with the derivatives, and a trembling scale
// makes the courses crawl.
vec2 scanMetres(vec2 uv) {
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ux = dFdx(uv), uy = dFdy(uv);
  vec3 n = cross(px, py), a = cross(py, n), b = cross(n, px);
  float det = max(dot(px, a), 1e-20);
  vec3 gu = (a * ux.x + b * uy.x) / det, gv = (a * ux.y + b * uy.y) / det;
  return max(vec2(0.1), floor(vec2(1.0) / max(vec2(length(gu), length(gv)), vec2(1e-3)) * 10.0 + 0.5) / 10.0);
}
// Samples the scan and takes the painted coursing (twice life size) out of the wall under it; the drawn arches and
// bands, darker or lighter than any brick, stay.
void scanWall(inout vec3 c, float wall, float brick, float flatTone) {
  vec2 m = vFacUv * scanMetres(vFacUv);
  float near = smoothstep(${COURSE_PX[0].toFixed(1)}, ${COURSE_PX[1].toFixed(1)}, ${COURSE_M.toFixed(5)} / max(fwidth(m.y), 1e-5));
  scanUv = m; scanK = near * wall * brick;
  scanS = texture2D(brickScan, m);
  float off = abs(dot(c, vec3(0.3333)) - flatTone);
  c = mix(c, vec3(flatTone), scanK * (1.0 - smoothstep(0.12, 0.24, off)));
}
#endif`;
