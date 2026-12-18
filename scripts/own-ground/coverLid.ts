// Over a covered passage's roof (tunnels.ts Cut.cover), the street runs on and the passage stays hidden
// (lane covered-passages-20261218, follow-up: the Kruislaan's red cycle path was painted across the Gooiseweg, and the
// Overschiestraat's road and cycle path across the A10's lanes).
//
// The survey maps the passage at h 0 and the street over the roof at h >= 1, so at a point over the roof a layer
// of an h 0 polygon there, and of no h >= 1 polygon there, is the passage's own surface. passageOnLid builds the LOD 0
// cells under the roof as the game does and samples the covered strip every metre between its portals (inset 2 m,
// and 0.5 m from the walls): a sample fails when such a layer is drawn more than 1 m over the passage floor.
import { buildCell, GROUND_LAYERS, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { RoadIndex, surfaceLayer } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { locateCut, type Cut } from '../../src/canalRecall/ownGround/tunnels.ts';
import { sourceOfCode } from '../../src/canalRecall/ownGround/sourceTrace.ts';

/** How far over the passage floor a passage surface may lie (m). */
export const LID_CLEAR_M = 1;
/** Layers the test compares (surfaces; kerbs and paint belong to either level and are left out). */
const SURFACES = new Set<GroundLayer>(['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'lawn']);

export interface LidReading { samples: number; onLid: number; worst: { at: [number, number]; layer: string; overFloor: number } | null; layers: Record<string, number>; /** With source tracing on (sourceTrace.ts): the failing hits by layer/source. */ sources?: Record<string, number> }

/** Every hit of the cells' surface layers at (x, y): layer and height. */
function hitsAt(cells: readonly BuiltCell[], x: number, y: number): { layer: GroundLayer; z: number; source: string | null }[] {
  const out: { layer: GroundLayer; z: number; source: string | null }[] = [];
  for (const cell of cells) for (const layer of GROUND_LAYERS) {
    if (!SURFACES.has(layer)) continue;
    const m = cell.layers[layer];
    if (!m) continue;
    const pos = m.positions, idx = m.indices;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      if (Math.max(pos[a], pos[b], pos[c]) < x || Math.min(pos[a], pos[b], pos[c]) > x || Math.max(pos[a + 1], pos[b + 1], pos[c + 1]) < y || Math.min(pos[a + 1], pos[b + 1], pos[c + 1]) > y) continue;
      const d = (pos[b + 1] - pos[c + 1]) * (pos[a] - pos[c]) + (pos[c] - pos[b]) * (pos[a + 1] - pos[c + 1]);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((pos[b + 1] - pos[c + 1]) * (x - pos[c]) + (pos[c] - pos[b]) * (y - pos[c + 1])) / d;
      const v = ((pos[c + 1] - pos[a + 1]) * (x - pos[c]) + (pos[a] - pos[c]) * (y - pos[c + 1])) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const src = cell.sources?.[layer];
      out.push({ layer, z: u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2], source: src ? sourceOfCode(src[t / 3]) : null });
    }
  }
  return out;
}

/** The passage surfaces drawn over the roof of the covered cut holding (x, y) (null: no covered cut holds it). */
export async function passageOnLid(store: GroundStore, x: number, y: number): Promise<LidReading | null> {
  const c: Cut | undefined = store.surface.cuts.find(q => { if (!q.cover) return false; const h = locateCut(q, x, y); return !!h && q.s[q.cover.from] <= h.s && h.s <= q.s[q.cover.to]; });
  if (!c?.cover) return null;
  const s0 = c.s[c.cover.from] + 2, s1 = c.s[c.cover.to] - 2;
  // Stations along the strip: centre, left normal, half-widths (interpolated between the cut's stations).
  const at = (s: number) => {
    let i = 0;
    while (i < c.s.length - 2 && c.s[i + 1] < s) i++;
    const t = Math.max(0, Math.min(1, (s - c.s[i]) / ((c.s[i + 1] - c.s[i]) || 1)));
    const dx = c.x[i + 1] - c.x[i], dy = c.y[i + 1] - c.y[i], l = Math.hypot(dx, dy) || 1;
    return { x: c.x[i] + dx * t, y: c.y[i] + dy * t, nx: -dy / l, ny: dx / l, left: c.left[i] + (c.left[i + 1] - c.left[i]) * t, right: c.right[i] + (c.right[i + 1] - c.right[i]) * t };
  };
  const pts: [number, number][] = [];
  for (let s = s0; s <= s1; s += 1) { const p = at(s); for (let o = -p.right + 0.5; o <= p.left - 0.5; o += 1) pts.push([p.x + p.nx * o, p.y + p.ny * o]); }
  const keys = new Set(pts.map(p => store.cellAt(p[0], p[1])));
  for (const k of keys) for (const n of GroundStore.neighbours(k)) if (store.covers(n)) await store.prepareCell(n);
  const cells: BuiltCell[] = [], indexes: RoadIndex[] = [];
  for (const k of keys) {
    if (!store.covers(k)) continue;
    const input = await store.cellInput(k, 0);
    cells.push(buildCell(input));
    if (input.roads) indexes.push(new RoadIndex([input.roads, ...(input.roadsAround ?? [])]));
  }
  const reading: LidReading = { samples: 0, onLid: 0, worst: null, layers: {} };
  for (const [px, py] of pts) {
    // The passage floor (the cut's own, so the check reads builds from before the fix too).
    const h = locateCut(c, px, py), floor = h ? h.floor : NaN;
    if (floor !== floor) continue;
    const own = new Set<string>(), over = new Set<string>();
    for (const idx of indexes) for (const k of idx.findAll(px, py)) (idx.records[k].h >= 1 ? over : own).add(surfaceLayer(idx.drawClass(k), idx.mesh(k)));
    const passage = [...own].filter(l => !over.has(l));
    if (!passage.length) continue;
    reading.samples++;
    const bad = hitsAt(cells, px, py).filter(h => passage.includes(h.layer) && h.z > floor + LID_CLEAR_M);
    if (!bad.length) continue;
    reading.onLid++;
    for (const h of bad) { reading.layers[h.layer] = (reading.layers[h.layer] ?? 0) + 1; if (h.source) { reading.sources ??= {}; const k = `${h.layer}/${h.source}`; reading.sources[k] = (reading.sources[k] ?? 0) + 1; } }
    const top = bad.reduce((a, b) => (b.z > a.z ? b : a));
    if (!reading.worst || top.z - floor > reading.worst.overFloor) reading.worst = { at: [+px.toFixed(1), +py.toFixed(1)], layer: top.layer, overFloor: +(top.z - floor).toFixed(2) };
  }
  return reading;
}
