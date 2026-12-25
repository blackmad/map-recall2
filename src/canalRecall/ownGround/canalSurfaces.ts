/**
 * How canal water and quay walls look up close (lane canals, 2026-12-22; `?canalLook=0` draws the flat ones).
 *
 * Water was one flat blue and a quay three flat bands. Seen from a boat in the city's own water panoramas
 * (data.amsterdam.nl, tag surface-water) a canal is dark olive with small ripples: it mirrors mostly the houses, and
 * the sky only in the ripples and far off. A quay is weathered brick with a dark wet foot, moss, and stone blocks on top.
 *
 * Both are shader edits on the ground's own materials (groundMaterial.ts `SurfaceEdit`): no texture for the water, the
 * scanned wall brick for the quay, no extra draw and no second render of the city. David asked for no mirror and no sun
 * disc on the water (2026-10-13), so nothing here is a highlight of the sun: only the tone of what stands around it.
 */
import { SCAN_GLSL } from '../look/scannedSurfaces.js';
import type { SurfaceEdit, Uniform } from './groundMaterial.js';

/** `?canalLook=0` (or `window.__canalRecallCanalLook = false`): the flat water and quay bands. */
export function canalLookOn(search?: string): boolean {
  const g = globalThis as { __canalRecallCanalLook?: unknown; location?: { search?: string } };
  if (search === undefined && g.__canalRecallCanalLook !== undefined) return g.__canalRecallCanalLook !== false;
  return !/[?&]canalLook=(0|false|off)\b/.test(search ?? g.location?.search ?? '');
}

/** The ripples' clock. `window.__canalRecallStillWater` stops it: two pictures of one view must agree (scripts/frame). A number stops it at that second, to film the water frame by frame. */
export function canalSeconds(): number {
  const still = (globalThis as { __canalRecallStillWater?: boolean | number }).__canalRecallStillWater;
  return typeof still === 'number' ? still : still ? 0 : (performance.now() / 1000) % 3600;
}

type RGB = readonly [number, number, number];
export interface CanalWater {
  /** The water's own colour, sRGB hex: what is left where nothing is mirrored. */
  readonly body: string;
  /** The same seen from above, where the sky's blue lies over the olive: from the air a canal must not read as a park. */
  readonly above: string;
  /** What the ripples mirror, linear: the houses along a canal, the sky just over the roofs, the sky overhead. */
  readonly bank: RGB; readonly horizon: RGB; readonly zenith: RGB;
  /** Sine of the angle under which a mirrored ray meets the houses, and how soft that skyline is. */
  readonly skyline: number; readonly skylineSoft: number;
  /** Slope of the ripples (tangent), and seconds of drift per metre. */
  readonly ripple: number; readonly drift: number;
}
export const CANAL_WATER: CanalWater = {
  body: '#39503f', above: '#3b5661',
  bank: [0.075, 0.08, 0.058], horizon: [0.56, 0.68, 0.78], zenith: [0.24, 0.41, 0.62],
  skyline: 0.36, skylineSoft: 0.09, ripple: 0.17, drift: 0.35,
};

const n = (v: number): string => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : `${s}.0`; };
const v3 = (c: RGB): string => `vec3(${c.map(n).join(', ')})`;

const linear = (hex: string): number[] => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
/** What turns the lit body into `above`. */
const tint = (w: CanalWater): RGB => { const a = linear(w.above), b = linear(w.body); return a.map((v, i) => v / b[i]) as unknown as RGB; };

/** Value noise with its slope: (height, d/dx, d/dy). A lattice of 1 m that repeats after 289, so big coordinates stay exact. */
const NOISE_GLSL = /* glsl */ `
float canalHash(vec2 p) { p = mod(p, 289.0); vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 canalNoise(vec2 p) {
  vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = canalHash(i), b = canalHash(i + vec2(1.0, 0.0)), c = canalHash(i + vec2(0.0, 1.0)), d = canalHash(i + vec2(1.0, 1.0));
  float k = a - b - c + d;
  return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * vec2(b - a + k * u.y, c - a + k * u.x));
}`;

/** One set of waves: `m` its wavelength in metres. Fades out where a wave is under two pixels, and says so in `lost`. */
const WAVES: readonly { m: number; share: number; turn: number; speed: number }[] = [
  { m: 1.7, share: 0.34, turn: 0.4, speed: 0.55 },
  { m: 0.62, share: 0.38, turn: 1.7, speed: 1 },
  { m: 0.24, share: 0.28, turn: 2.9, speed: 1.5 },
];

export const waterGlsl = (w: CanalWater = CANAL_WATER): { pars: string; light: string } => ({
  pars: /* glsl */ `
uniform float canalTime;
varying highp vec3 vCanalAt;
varying highp vec3 vCanalEye;
${NOISE_GLSL}
void canalWave(inout vec2 slope, inout float lost, vec2 p, float px, float metres, float share, vec2 turn, float speed) {
  float seen = 1.0 - smoothstep(0.22, 0.6, px / metres);
  lost += share * (1.0 - seen);
  if (seen <= 0.0) return;
  vec2 q = vec2(p.x * turn.x + p.y * turn.y, p.y * turn.x - p.x * turn.y);
  // Two crossing sheets of noise, drifting apart: small chop, not a swell that marches one way.
  vec2 g = canalNoise(q * vec2(0.72, 1.3) / metres + vec2(speed, 0.3 * speed) * canalTime).yz + canalNoise(q.yx * vec2(0.85, 1.2) / metres - vec2(0.4 * speed, speed) * canalTime + 71.3).zy;
  slope += vec2(g.x * turn.x - g.y * turn.y, g.x * turn.y + g.y * turn.x) * share * seen;
}`,
  light: /* glsl */ `
{
  vec3 eye = normalize(vCanalEye);
  float px = max(length(dFdx(vCanalAt.xy)), length(dFdy(vCanalAt.xy))), lost = 0.0;
  vec2 slope = vec2(0.0);
${WAVES.map(v => `  canalWave(slope, lost, vCanalAt.xy, px, ${n(v.m)}, ${n(v.share)}, vec2(${n(Math.cos(v.turn))}, ${n(Math.sin(v.turn))}), ${n(v.speed * w.drift)});`).join('\n')}
  // Waves too small to see still blur what they mirror; long glancing looks see mostly their near faces.
  vec3 up = normalize(vec3(-slope * ${n(w.ripple)}, 1.0));
  float facing = max(dot(up, eye), 0.02), glance = pow(1.0 - facing, 5.0);
  float mirror = mix(0.03, 1.0, glance) * (1.0 - 0.35 * lost);
  vec3 back = reflect(-eye, up);
  float high = max(back.z, 0.0), soft = ${n(w.skylineSoft)} + 0.12 * lost;
  vec3 sky = mix(${v3(w.horizon)}, ${v3(w.zenith)}, smoothstep(0.1, 0.9, high));
  vec3 seen = mix(${v3(w.bank)}, sky, smoothstep(${n(w.skyline)} - soft, ${n(w.skyline)} + soft, high) * 0.92 + 0.08);
  // Clouds of silt and shade: a slow change of tone over tens of metres, or a canal reads as one sheet of paint.
  outgoingLight *= mix(vec3(1.0), ${v3(tint(w))}, smoothstep(0.55, 0.95, eye.z));
  float silt = canalNoise(vCanalAt.xy / 17.0).x + 0.5 * canalNoise(vCanalAt.xy / 6.1 + 9.0).x;
  outgoingLight = mix(outgoingLight * (0.86 + 0.19 * silt), seen, mirror);
}`,
});

const EYE_VERTEX_PARS = 'varying highp vec3 vCanalAt;\nvarying highp vec3 vCanalEye;';
/** The eye's direction in the ground's own axes (z up): the model-view matrix only turns and scales evenly. */
const EYE_VERTEX = 'vCanalAt = transformed;\nvCanalEye = -(transpose(mat3(modelViewMatrix)) * mvPosition.xyz);';

export function waterSurface(time: Uniform<number>, w: CanalWater = CANAL_WATER): SurfaceEdit {
  const { pars, light } = waterGlsl(w);
  return { key: 'canal', uniforms: { canalTime: time }, vertexPars: EYE_VERTEX_PARS, vertex: EYE_VERTEX, fragmentPars: pars, light };
}

/**
 * The quay: `brick` is the scanned wall brick (look/scannedSurfaces.ts), laid along the wall. The bands stay the mesh's
 * vertex colours (water.ts QUAY); which band a pixel is in is read back from them, so a grass ditch bank keeps its grass.
 */
export function quaySurface(brick: Uniform<unknown>, bands: { coping: RGB; brick: RGB; algae: RGB }): SurfaceEdit {
  // The mesh's colours reach the shader linear (compactMesh.ts).
  const near = (c: RGB) => `(1.0 - smoothstep(0.01, 0.02, distance(vColor.rgb, ${v3(c.map(v => v ** 2.2) as unknown as RGB)})))`;
  return {
    key: 'quay', uniforms: { quayBrick: brick },
    vertexPars: 'varying highp vec3 vCanalAt;\nvarying vec3 vCanalUp;', vertex: 'vCanalAt = transformed;\nvCanalUp = objectNormal;',
    fragmentPars: /* glsl */ `
varying highp vec3 vCanalAt;
varying vec3 vCanalUp;
uniform sampler2D quayBrick;
${SCAN_GLSL}
${NOISE_GLSL}
vec4 quayS = vec4(0.50196);
vec2 quayUv = vec2(0.0);
float quayK = 0.0;`,
    colour: /* glsl */ `
{
  // Pale brick is a dry wall's: a quay stands wet and sooted.
  float brick = ${near(bands.brick)}, wet = ${near(bands.algae)}, stone = ${near(bands.coping)};
  vec3 side = normalize(vCanalUp);
  float wall = 1.0 - smoothstep(0.3, 0.7, abs(side.z));
  // Metres along the wall; the same direction for a run of wall whatever way its segments face within a few degrees.
  vec2 along = vec2(-side.y, side.x) / max(length(side.xy), 1e-3);
  float s = dot(vCanalAt.xy, along), px = max(fwidth(s), fwidth(vCanalAt.z));
  quayUv = vec2(s, vCanalAt.z);
  quayS = texture2D(quayBrick, quayUv);
  quayK = wall * (brick + 0.7 * wet) * (1.0 - smoothstep(0.02, 0.05, px));
  vec3 c = scanApply(diffuseColor.rgb, quayS, quayK);
  // Weathering: patches of soot and new pointing, and moss that hangs under the cap and climbs from the water.
  float patchy = canalNoise(vec2(s * 0.45, vCanalAt.z * 1.1)).x * 0.6 + canalNoise(vec2(s * 1.9, vCanalAt.z * 2.6) + 40.0).x * 0.4;
  c *= mix(vec3(1.0), vec3(0.62, 0.7, 0.72), wall * brick) * mix(1.0, 0.7, stone);
  c *= mix(1.0, 0.68 + 0.6 * patchy, wall * (brick + 0.6 * wet));
  float moss = smoothstep(0.58, 0.82, canalNoise(vec2(s * 0.8, vCanalAt.z * 0.9) + 13.0).x * 0.65 + canalNoise(vec2(s * 6.0, vCanalAt.z * 5.0)).x * 0.35);
  c = mix(c, vec3(0.075, 0.1, 0.035), moss * wall * (0.55 * brick + 0.75 * wet + 0.3 * stone));
  // The cap: blocks of about 1.4 m, each its own grey, with a dark joint.
  float block = s / 1.4, at = fract(block), edge = min(at, 1.0 - at) * 1.4;
  float joint = 1.0 - smoothstep(0.008, 0.008 + max(px, 0.006), edge);
  c *= mix(1.0, (0.88 + 0.2 * canalHash(vec2(floor(block), 3.0))) * (1.0 - 0.5 * joint * (1.0 - smoothstep(0.03, 0.12, px))), stone * wall);
  diffuseColor.rgb = c;
}`,
    normal: 'normal = scanBend(normal, -vViewPosition, quayUv, quayS, 0.9 * quayK);',
  };
}

/** The tones of a bridge's masonry (bridgeKit.ts MASONRY), by what they are made of. */
export interface BridgeTones { brick: readonly RGB[]; stone: readonly RGB[]; wet: RGB }

/**
 * A bridge's body: the same scanned brick, weather, moss and stone blocks as the quay it lands on. What a face is made of is
 * read back from its vertex colour, as on the quay; iron, steel, concrete, timber and paint are left as they are. An
 * arch's underside gets its courses along the canal, as it was built.
 */
export function bridgeSurface(brick: Uniform<unknown>, tones: BridgeTones): SurfaceEdit {
  const linear = (c: RGB) => v3(c.map(v => v ** 2.2) as unknown as RGB);
  const near = (cs: readonly RGB[]) => cs.map(c => `(1.0 - smoothstep(0.003, 0.006, distance(vColor.rgb, ${linear(c)})))`).reduce((a, b) => `max(${a}, ${b})`);
  return {
    key: 'bridge', uniforms: { quayBrick: brick },
    vertexPars: 'varying highp vec3 vCanalAt;\nvarying vec3 vCanalUp;', vertex: 'vCanalAt = transformed;\nvCanalUp = objectNormal;',
    fragmentPars: /* glsl */ `
varying highp vec3 vCanalAt;
varying vec3 vCanalUp;
uniform sampler2D quayBrick;
${SCAN_GLSL}
${NOISE_GLSL}
vec4 quayS = vec4(0.50196);
vec2 quayUv = vec2(0.0);
float quayK = 0.0;`,
    colour: /* glsl */ `
{
  float brick = ${near(tones.brick)}, wet = ${near([tones.wet])}, stone = ${near(tones.stone)};
  if (brick + wet + stone > 0.0) {
    vec3 n = normalize(vCanalUp);
    vec2 flat2 = length(n.xy) > 0.02 ? normalize(n.xy) : vec2(1.0, 0.0);
    // Along the course, and up the face across the courses: height on a wall, round the curve in a vault.
    vec3 along = vec3(-flat2.y, flat2.x, 0.0), up = cross(n, along);
    float s = dot(vCanalAt.xy, along.xy), t = dot(vCanalAt, up), px = max(fwidth(s), fwidth(t)), wall = 1.0 - smoothstep(0.5, 0.9, n.z);
    quayUv = vec2(s, t);
    quayS = texture2D(quayBrick, quayUv);
    quayK = (brick + 0.7 * wet) * (1.0 - smoothstep(0.02, 0.05, px));
    vec3 c = scanApply(diffuseColor.rgb, quayS, quayK);
    // The weather goes by the place, not by the face, so it runs on over the corners and the stations of the wall.
    float w = canalNoise(vec2((vCanalAt.x + vCanalAt.y) * 0.45, vCanalAt.z * 1.1)).x * 0.6 + canalNoise(vec2((vCanalAt.x - vCanalAt.y) * 1.4, vCanalAt.z * 2.6) + 40.0).x * 0.4;
    c *= mix(vec3(1.0), vec3(0.62, 0.7, 0.72), brick) * mix(1.0, 0.7, stone);
    c *= mix(1.0, 0.68 + 0.6 * w, brick + 0.6 * wet + 0.35 * stone);
    float moss = smoothstep(0.62, 0.86, canalNoise(vec2(s * 0.8, vCanalAt.z * 0.9) + 13.0).x * 0.65 + canalNoise(vec2(s * 6.0, vCanalAt.z * 5.0)).x * 0.35);
    c = mix(c, vec3(0.075, 0.1, 0.035), moss * wall * (0.3 * brick + 0.75 * wet + 0.15 * stone));
    float block = s / 1.4, at = fract(block), edge = min(at, 1.0 - at) * 1.4;
    float joint = 1.0 - smoothstep(0.008, 0.008 + max(px, 0.006), edge);
    c *= mix(1.0, (0.88 + 0.2 * canalHash(vec2(floor(block), 3.0))) * (1.0 - 0.5 * joint * (1.0 - smoothstep(0.03, 0.12, px))), stone);
    diffuseColor.rgb = c;
  }
}`,
    normal: 'normal = scanBend(normal, -vViewPosition, quayUv, quayS, 0.9 * quayK);',
  };
}
