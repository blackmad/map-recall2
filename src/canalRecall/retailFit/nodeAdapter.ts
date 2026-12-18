// Node-frame adapter (lane retail-fit-20261120): a placed GLB's tenant overlay as one extra primitive in the GLB's own
// frame, so nodeFrame/scene.ts places and shades it exactly as the model (modelDraws with the same matrix).
import type { GlbScene } from '../glbRaster/load.js';
import { hasRetailFit, retailFitMesh, storedOpenings, type FitPlaced } from './overlay.js';
import { CHAIN_STYLES } from './fits.js';
import { drawLayers, FitBuilder } from './geometry.js';
import { matchLiveTenants, selectAutoRetailApertures, type ApertureShopTemplateTable } from './three.js';
import type { FitLayer, ShopAperture } from './types.js';

const GLASS = /glass|glaz/i;

/** A vertex-coloured GlbScene of one primitive (the fit overlay's material). */
function sceneOf(positions: Float32Array, normals: Float32Array, rgb: Float32Array, pandRanges: [number, number, number][] = []): GlbScene {
  const vcount = positions.length / 3, colors = new Float32Array(vcount * 4);
  for (let v = 0; v < vcount; v++) { colors[v * 4] = rgb[v * 3]; colors[v * 4 + 1] = rgb[v * 3 + 1]; colors[v * 4 + 2] = rgb[v * 3 + 2]; colors[v * 4 + 3] = 1; }
  return {
    bytes: 0,
    materials: [{ name: 'retail-fit', baseColor: [1, 1, 1, 1], baseColorTexture: null, emissive: [0, 0, 0], alphaMode: 'OPAQUE', alphaCutoff: 0.5, doubleSided: false, unlit: false, metallic: 0, roughness: 1, extras: {} }],
    primitives: [{ positions, normals, uvs: null, colors, indices: Uint32Array.from({ length: vcount }, (_, i) => i), material: 0, ...(pandRanges.length ? { extras: { pandRanges } } : {}) } as GlbScene['primitives'][number]],
  };
}

/**
 * Node proxy of aperture mode (lane retail-bays-d; off unless the caller asks, nodeFrame RETAIL_APERTURE_PROXY=1): the
 * game draws an auto-matched tenant (retail-apertures.json + shop-templates.json, `matchLiveTenants`) through the
 * ApertureBatch's parallax room and lettering atlases, which the Node raster does not have. This stands the same match
 * in with the fit overlay's flat vocabulary: the chain's in-opening look (CHAIN_STYLES) or a plain lit room, and the
 * primary bay's name as glass letters. Same openings, same tenants, same sign bay; not the same pixels.
 */
export function apertureProxyScene(spec: { id: string; suppressOsmIds?: readonly string[]; chunkPands?: unknown; retailApertures?: boolean }, apertures: readonly ShopAperture[] | undefined, table: ApertureShopTemplateTable | null, M: readonly number[], world: (lng: number, lat: number) => [number, number]): { scene: GlbScene; triangles: number; placed: FitPlaced[] } | null {
  if (!apertures?.length || !table || hasRetailFit(spec.id)) return null;
  const ops = selectAutoRetailApertures(spec, apertures);
  if (!ops.length) return null;
  const det = M[0] * M[6] - M[2] * M[4];
  const toNative = (lng: number, lat: number): [number, number] => {
    const [X, Y] = world(lng, lat), a = X - M[3], b = Y - M[7];
    return [(a * M[6] - b * M[2]) / det, (b * M[0] - a * M[4]) / det];
  };
  const items = matchLiveTenants(ops, spec.suppressOsmIds, toNative, table);
  if (!items.length) return null;
  const pos: number[] = [], nrm: number[] = [], col: number[] = [], placed: FitPlaced[] = [];
  items.forEach((it, i) => {
    const style = CHAIN_STYLES[it.template ?? ''];
    const op = it.op, h = op.crownM - op.sillM;
    const fill: FitLayer[] = style?.fill ?? [{ k: 'interior', hex: '#5d5852' }, { k: 'lamps', hex: '#f3e6c4' }];
    const sign: FitLayer[] = it.sign?.name ? [{ k: 'glass-letters', text: it.sign.name, ink: style?.ink ?? it.sign.ink, v: Math.max(1.9, h - 0.55), heightM: 0.32, ...(style?.mark ? { mark: style.mark } : {}) }] : [];
    const b = new FitBuilder(op);
    drawLayers(b, [...fill, ...sign], i * 17);
    for (let k = 0; k < b.pos.length; k++) { pos.push(b.pos[k]); nrm.push(b.nrm[k]); col.push(b.col[k]); }
    placed.push({ opening: op.id, tenant: `${it.template ?? '?'}${it.sign ? ` ${it.sign.name}` : ''}`, source: 'aperture proxy', triangles: b.pos.length / 9 });
  });
  if (!pos.length) return null;
  return { scene: sceneOf(Float32Array.from(pos), Float32Array.from(nrm), Float32Array.from(col)), triangles: pos.length / 9, placed };
}

/** `M`: the model's GLB-to-world 3x4 (row-major, nodeFrame models.ts modelMatrix); `world(lng, lat)` the frame's map. */
export function retailFitScene(model: string, glb: GlbScene, M: readonly number[], world: (lng: number, lat: number) => [number, number]): { scene: GlbScene; triangles: number; placed: FitPlaced[] } | null {
  if (!hasRetailFit(model)) return null;
  const glass = glb.primitives.filter(p => { const m = glb.materials[p.material]; return m.extras?.materialSlot === 'glass' || GLASS.test(m.name); });
  if (!glass.length && !storedOpenings(model)) return null;
  let sx = 0, sz = 0, n = 0;
  for (const p of glb.primitives) for (let i = 0; i < p.positions.length; i += 3) { sx += p.positions[i]; sz += p.positions[i + 2]; n++; }
  // Invert the matrix's plan part: world (X, Y) = [M0 M2; M4 M6] (x, z) + (M3 + M1 y, M7 + M5 y); y does not move it.
  const det = M[0] * M[6] - M[2] * M[4];
  const toNative = (lng: number, lat: number): [number, number] => {
    const [X, Y] = world(lng, lat), a = X - M[3], b = Y - M[7];
    return [(a * M[6] - b * M[2]) / det, (b * M[0] - a * M[4]) / det];
  };
  const r = retailFitMesh(model, glass.map(p => ({ positions: p.positions, indices: p.indices })), [sx / n, sz / n], toNative);
  if (!r) return null;
  const vcount = r.mesh.positions.length / 3, colors = new Float32Array(vcount * 4);
  for (let v = 0; v < vcount; v++) { colors[v * 4] = r.mesh.colors[v * 3]; colors[v * 4 + 1] = r.mesh.colors[v * 3 + 1]; colors[v * 4 + 2] = r.mesh.colors[v * 3 + 2]; colors[v * 4 + 3] = 1; }
  const scene: GlbScene = {
    bytes: 0,
    materials: [{ name: 'retail-fit', baseColor: [1, 1, 1, 1], baseColorTexture: null, emissive: [0, 0, 0], alphaMode: 'OPAQUE', alphaCutoff: 0.5, doubleSided: false, unlit: false, metallic: 0, roughness: 1, extras: {} }],
    primitives: [{ positions: r.mesh.positions, normals: r.mesh.normals, uvs: null, colors, indices: Uint32Array.from({ length: vcount }, (_, i) => i), material: 0, ...(r.pandRanges.length ? { extras: { pandRanges: r.pandRanges } } : {}) } as GlbScene['primitives'][number]],
  };
  return { scene, triangles: r.mesh.triangles, placed: r.placed };
}
