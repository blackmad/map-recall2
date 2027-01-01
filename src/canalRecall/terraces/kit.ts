/**
 * Terrace kit (lane terraces-20261114): flat-shaded procedural furniture units, one mesh per model, drawn as one
 * instanced mesh each in the ride (engine/terraceLayer.ts). Non-indexed triangles with per-vertex linear colours, the
 * street-furniture convention (streetFurniture/models.ts): magenta SLOT faces take the instance colour (parasol canopy,
 * screen canvas).
 *
 * Local frame: metres, +x along the unit's long axis, +y across, +z up, origin on the ground at the unit centre.
 *
 * Units (priors from Amsterdam terraces, panorama-checked on the acceptance sheet; real kit sizes):
 *   set-*           tables and chairs: tableSets.ts (kinds, looks and three levels of detail)
 *   parasol         market parasol, 2.7 m canopy, 2.45 m to the top; canopy is the SLOT colour
 *   planter         0.95 x 0.40 m trough, 0.45 m high, its plants drawn over it (engine/terraceLayer.ts)
 *   screen          1.5 m windbreak, 1.15 m high: canvas lower panel (SLOT), glass upper half drawn as its frame only
 * Each has a low-detail twin (a few boxes) for the far band of the draw radius.
 */
import { Builder, SLOT, type TerraceMesh } from './meshBuilder.js';
import { TABLE_SET_IDS, tableSet, type SetLevel, type TableSetId } from './tableSets.js';

export { SLOT, linearOf, type TerraceMesh } from './meshBuilder.js';

export const TERRACE_MODEL_IDS = ['set-brown', 'set-bistro', 'set-restaurant', 'set-modern', 'set-bar', 'set-wall', 'parasol', 'planter', 'screen'] as const;
export type TerraceModelId = typeof TERRACE_MODEL_IDS[number];
/** Per-model triangle cap at the near level; the far twins stay under TERRACE_LO_TRI_CAP, a close table set under TERRACE_CLOSE_TRI_CAP. */
export const TERRACE_CLOSE_TRI_CAP = 480;
export const TERRACE_TRI_CAP = 120;
export const TERRACE_LO_TRI_CAP = 50;

/** Canopy / canvas colours by index (sRGB hex): cream, white, bottle green, burgundy, navy, sand, black, Heineken green. */
export const TERRACE_COLOURS = ['#efe8d8', '#f6f5f1', '#2f4d3a', '#76232a', '#22304a', '#cbb58c', '#222222', '#1f6b3a'] as const;

/** Palette (sRGB) of everything but the tables and chairs (tableSets.ts has theirs). */
export const TERRACE_TONES = {
  pole: '#d9d4c8', base: '#3a3a3a', soil: '#3a2f25', hedge: '#4c6b34', screenFrame: '#2a2a2a', glass: '#9fb2b8',
} as const;

export const TERRACE_MODELS: Readonly<Record<Exclude<TerraceModelId, TableSetId>, () => TerraceMesh>> = {
  parasol: () => {
    const b = new Builder(), T = TERRACE_TONES, R = 1.35;
    b.box(-0.25, -0.25, 0, 0.25, 0.25, 0.08, T.base);
    b.prism(0, 0, 0.08, 2.2, 0.025, 0.025, 4, T.pole, false);
    // Canopy: an 8-sided cone from the rim (2.05 m) to the crown (2.45 m), both windings, and a short valance.
    b.prism(0, 0, 2.05, 2.45, R, 0, 8, SLOT, false);
    b.prism(0, 0, 2.45, 2.05, 0, R, 8, SLOT, false);
    b.prism(0, 0, 1.93, 2.05, R, R, 8, SLOT, false);
    return b.done('parasol');
  },
  planter: () => {
    const b = new Builder(), T = TERRACE_TONES;
    b.box(-0.475, -0.2, 0, 0.475, 0.2, 0.45, SLOT, true);
    // Only soil: terraceLayer.ts `plantLeaves` puts the plants in. The far twin, which has none, has a green block as high as they are.
    b.quad([-0.44, -0.17, 0.455], [0.44, -0.17, 0.455], [0.44, 0.17, 0.455], [-0.44, 0.17, 0.455], T.soil);
    return b.done('planter');
  },
  screen: () => {
    const b = new Builder(), T = TERRACE_TONES;
    b.box(-0.75, -0.03, 0, -0.71, 0.03, 1.15, T.screenFrame, true); b.box(0.71, -0.03, 0, 0.75, 0.03, 1.15, T.screenFrame, true);
    b.box(-0.71, -0.02, 0.05, 0.71, 0.02, 0.62, SLOT, true);
    b.box(-0.71, -0.02, 1.11, 0.71, 0.02, 1.15, T.screenFrame, true);
    b.quad2([-0.71, 0, 0.62], [0.71, 0, 0.62], [0.71, 0, 1.11], [-0.71, 0, 1.11], T.glass);
    b.box(-0.8, -0.18, 0, -0.66, 0.18, 0.04, T.screenFrame); b.box(0.66, -0.18, 0, 0.8, 0.18, 0.04, T.screenFrame);
    return b.done('screen');
  },
};

/** The far-band twins: the same footprint and colours in a few boxes. */
export const TERRACE_LO_MODELS: Readonly<Record<Exclude<TerraceModelId, TableSetId>, () => TerraceMesh>> = {
  parasol: () => { const b = new Builder(); b.prism(0, 0, 0, 2.05, 0.03, 0.03, 3, TERRACE_TONES.pole, false); b.prism(0, 0, 2.05, 2.45, 1.35, 0, 6, SLOT, false); b.prism(0, 0, 2.45, 2.05, 0, 1.35, 6, SLOT, false); return b.done('parasol-lo'); },
  planter: () => { const b = new Builder(); for (const [x, y, u, v] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) b.quad([0.475 * x, 0.2 * y, 0], [0.475 * u, 0.2 * v, 0], [0.475 * u, 0.2 * v, 0.45], [0.475 * x, 0.2 * y, 0.45], SLOT); b.box(-0.45, -0.18, 0.45, 0.45, 0.18, 0.88, TERRACE_TONES.hedge); return b.done('planter-lo'); },
  screen: () => { const b = new Builder(); b.box(-0.75, -0.03, 0, 0.75, 0.03, 0.62, SLOT); b.box(-0.75, -0.03, 1.1, 0.75, 0.03, 1.15, TERRACE_TONES.screenFrame); return b.done('screen-lo'); },
};
const cache = new Map<string, TerraceMesh>();
const isSet = (id: TerraceModelId): id is TableSetId => (TABLE_SET_IDS as readonly string[]).includes(id);
/** A unit's mesh by distance: 'close' beside the rider, 'near' along the street, 'far' to the edge of the draw radius. Only the table sets have a close one and more than one look. */
export function terraceModel(id: TerraceModelId, level: SetLevel = 'near', look = 0): TerraceMesh {
  const key = isSet(id) ? `${id}/${level}/${look}` : `${id}/${level === 'far' ? 'far' : 'near'}`;
  let m = cache.get(key);
  if (!m) cache.set(key, m = isSet(id) ? tableSet(id, level, look) : (level === 'far' ? TERRACE_LO_MODELS : TERRACE_MODELS)[id]());
  return m;
}

/** Placement sizes per set: half extents along/across the unit and the grid pitch (metres). */
export interface UnitSize { halfX: number; halfY: number; pitchX: number; pitchY: number }
export const UNIT_SIZE: Readonly<Record<'set-brown' | 'set-bistro' | 'set-restaurant' | 'set-modern' | 'set-bar' | 'set-wall', UnitSize>> = {
  'set-brown': { halfX: 0.76, halfY: 0.32, pitchX: 2.3, pitchY: 1.9 },
  'set-bistro': { halfX: 0.76, halfY: 0.32, pitchX: 2.3, pitchY: 1.9 },
  'set-restaurant': { halfX: 0.83, halfY: 0.83, pitchX: 2.7, pitchY: 2.7 },
  'set-modern': { halfX: 0.81, halfY: 0.36, pitchX: 2.4, pitchY: 2.0 },
  'set-bar': { halfX: 0.68, halfY: 0.32, pitchX: 2.1, pitchY: 1.8 },
  'set-wall': { halfX: 0.7, halfY: 0.3, pitchX: 2.2, pitchY: 1.2 },
};
