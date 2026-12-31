import { HOME_PIECES } from './homeFurniture.ts';

/**
 * The pictures on the walls of the living rooms (look/homeRooms.ts). David 2026-12-25, on made-up pictures from the image
 * model in his Antigravity plan: "seem worth driving". Every picture is invented: nobody's home, no real artwork, no text.
 *
 * One sheet for the whole city: 4 x 4 square cells, the first eight pictures landscape and the last eight portrait, each
 * squeezed to its cell. scripts/home-rooms/pack-art.py cuts it from the generated sheets. The glass samples it only on the
 * pixels of a picture, so it adds a texture and no triangles, draw calls or worker jobs. Until it has loaded, and with
 * `?homeArt=0`, the walls keep the shader's own two-colour shapes.
 */
export const HOME_ART = { file: 'materials/home-art/pictures.webp', cols: 4, rows: 4, cellPx: 256, landscapes: 8, portraits: 8 } as const;

export function homeArtOn(search?: string): boolean {
  try { return new URLSearchParams(search ?? (globalThis as { location?: { search?: string } }).location?.search ?? '').get('homeArt') !== '0'; } catch { return true; }
}

/** The page's sheet, whether it has arrived and the rooms' furniture: one object, so every material that shares it follows. */
export type HomeArtUniforms = { homeArt: { value: any }; homeArtReady: { value: number }; homePieces: { value: Float32Array } };
let shared: HomeArtUniforms | undefined;
export function homeArtUniforms(THREE: any, wanted: boolean): HomeArtUniforms {
  if (!wanted || !homeArtOn() || typeof Image === 'undefined' || typeof document === 'undefined') return { homeArt: { value: null }, homeArtReady: { value: 0 }, homePieces: { value: HOME_PIECES } };
  if (shared) return shared;
  let src: string;
  // A page with no address of its own (a render tool's blank page) has nowhere to fetch the sheet from: the drawn shapes stay.
  try { src = new URL(HOME_ART.file, document.baseURI).href; } catch { return { homeArt: { value: null }, homeArtReady: { value: 0 }, homePieces: { value: HOME_PIECES } }; }
  const u: HomeArtUniforms = shared = { homeArt: { value: null }, homeArtReady: { value: 0 }, homePieces: { value: HOME_PIECES } };
  const image = new Image();
  // Behind everything the first view needs.
  (image as { fetchPriority?: string }).fetchPriority = 'low';
  image.src = src;
  image.decode().then(() => {
    const t = new THREE.Texture(image);
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    u.homeArt.value = t; u.homeArtReady.value = 1;
  }).catch(() => { /* the drawn shapes stay */ });
  return u;
}

/**
 * `homePicture(i, q, m, foot)`: picture i of the sheet (linear) at q in [-1, 1] across and up it. `m` is the picture's size
 * in metres (its paint a little brighter than the wall's, which the dim end of a room takes back) and `foot` what a pixel covers of it, in metres: the caller's, because a branch has no screen derivatives.
 */
export const HOME_ART_GLSL = /* glsl */ `
uniform sampler2D homeArt;
uniform float homeArtReady;
vec3 homePicture(float i, vec2 q, vec2 m, vec2 foot) {
  vec2 g = foot / m, e = clamp(0.5 * g, vec2(${(0.5 / HOME_ART.cellPx).toFixed(6)}), vec2(0.25));
  vec2 uv = clamp(vec2(0.5 + 0.5 * q.x, 0.5 - 0.5 * q.y), e, 1.0 - e), grid = vec2(${HOME_ART.cols}.0, ${HOME_ART.rows}.0);
  return textureGrad(homeArt, (vec2(mod(i, grid.x), floor(i / grid.x)) + uv) / grid, vec2(g.x / grid.x, 0.0), vec2(0.0, g.y / grid.y)).rgb * 1.3;
}
/** The k-th landscape or portrait picture of a room: different k, different picture. */
float homeLandscape(float seed, float k) { return mod(floor(homeHash(seed, 21.0) * ${HOME_ART.landscapes}.0) + k, ${HOME_ART.landscapes}.0); }
float homePortrait(float seed, float k) { return ${HOME_ART.landscapes}.0 + mod(floor(homeHash(seed, 22.0) * ${HOME_ART.portraits}.0) + k, ${HOME_ART.portraits}.0); }`;
