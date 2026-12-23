/**
 * Gates for `kind: large` buildings, on the decoded GLB triangles plus the fit:
 * budget 12k triangles, finite/non-metallic, footprint IoU >= 0.90 against BAG LoD0, roof max within 0.30 m of the
 * LoD2.2 roof max, per wall group eaves within 0.30 m of the 3DBAG roof just inside the wall and upper storeys
 * 2.3-6.2 m, no floating components, <= 2 m genuine open edge, and the block-kit attachment gate (every part within
 * 5 cm of the host or a part that is).
 */
import * as T from 'three';
import {modalLine} from './rowSplit.ts';
import {footprintInside, footprintIoU, topology, type Gate, type Tri} from './gates.ts';
import {roofHeightAt} from './facts.ts';
import type {CompiledLargeBuilding} from './largeCompile.ts';

export const LARGE_BUDGET_TRIANGLES = 12000;
/** The user-approved per-house ceiling (2026-10-21, Haarlemmerweg north row); the global default never moves. */
export const LARGE_BUDGET_TRIANGLES_MAX = 40000;
/** Civic and monumental storeys run taller than houses (De Balie, 1880s: ~5.9 m); the canal-house gate stops at 4.6 m. */
export const LARGE_MAX_STOREY_M = 6.2;
/** Lowest ground storey under a layered curtain wall whose ground is a mesh plinth (a raised plinth panel, not a storey). */
export const LARGE_MIN_PLINTH_M = 1.2;

const centroidKey = (...p: readonly (readonly number[])[]) => [0, 1, 2].map(i => Math.round((p[0][i] + p[1][i] + p[2][i]) / 3 * 200)).join(',');
/** Where the triangles of the photo-read openings (`shell/photo-*`, blockFace/photoOpenings.ts) lie. */
function photoOpeningKeys(group: T.Group): Set<string> {
  const keys = new Set<string>(), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  group.updateMatrixWorld(true);
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || !o.name.startsWith('shell/photo-')) return;
    const pos = (o.geometry as T.BufferGeometry).getAttribute('position');
    for (let i = 0; i < pos.count; i += 3) keys.add(centroidKey(...v.map((q, k) => q.fromBufferAttribute(pos, i + k).applyMatrix4(o.matrixWorld).toArray())));
  });
  return keys;
}

export function evaluateLargeGates(tris: Tri[], built: CompiledLargeBuilding, opts: {budget?: number} = {}): {gates: Gate[]; topology: ReturnType<typeof topology>} {
  const gates: Gate[] = [], facts = built.facts, recipe = built.recipe, [ax, ay] = recipe.anchorRD;
  const g = (id: string, pass: boolean, value: unknown, limit: string) => gates.push({id, pass, value, limit});
  // The budget a house is gated on: `opts.budget` or its own `budgetTriangles` (opt-in, up to 40,000), else the 12k default.
  const budget = opts.budget ?? built.budgetTriangles ?? LARGE_BUDGET_TRIANGLES;
  g('triangle-budget', tris.length <= budget, tris.length, `<= ${budget}`);
  g('finite', tris.every(t => [...t.a, ...t.b, ...t.c].every(Number.isFinite)), true, 'all positions finite');
  g('non-metallic', tris.every(t => t.metallic === 0), true, 'metallicFactor 0');
  const rings = recipe.set.ground.flatMap(s => s.rings.map(r => r.map(p => [p[0], p[2]])));
  // stacked blocks off a core footprint (`footprint: "core"`): the plan is the core plus every block (the BAG top view)
  const blocks = built.blockPlans ?? [];
  let iou = footprintIoU(facts, rings, recipe.anchorRD, blocks);
  // 3DBAG LoD0 can be the courtyard-less outer ring (Westerdok 536) while its own LoD2.2 ground has the courtyards:
  // then the LoD2.2 holes are the courtyards of the BAG outline (only when LoD0 has no hole of its own).
  const courtyards = recipe.set.ground.flatMap(s => s.rings.slice(1).map(r => r.map(p => [p[0] + ax, ay - p[2]])));
  let viaCourtyards = 0;
  if (facts.bagFootprintRD.length === 1 && courtyards.length) {
    const alt = footprintIoU({...facts, bagFootprintRD: [...facts.bagFootprintRD, ...courtyards]} as typeof facts, rings, recipe.anchorRD);
    if (alt > iou) { iou = alt; viaCourtyards = courtyards.length; }
  }
  if (built.footprintParts) {
    // several LoD2.2 blocks on one pand (intent `footprintParts`): the model against the LoD2.2 parts, and inside BAG
    const parts = facts.surveyFootprintPolygonsRD ?? [];
    const partsIou = footprintIoU({...facts, bagFootprintRD: parts.flat()} as typeof facts, rings, recipe.anchorRD), insideBag = footprintInside(facts, rings, recipe.anchorRD);
    g('footprint-vs-bag', partsIou >= 0.9 && insideBag >= 0.95, {iou: +iou.toFixed(3), partsIou: +partsIou.toFixed(3), insideBag: +insideBag.toFixed(3), parts: parts.length}, 'footprintParts: IoU >= 0.90 against the LoD2.2 parts, >= 95 % inside BAG LoD0');
  } else g('footprint-vs-bag', iou >= 0.9, viaCourtyards ? {iou: +iou.toFixed(3), courtyardsFromLod22: viaCourtyards} : blocks.length ? {iou: +iou.toFixed(3), coreIou: +footprintIoU(facts, rings, recipe.anchorRD).toFixed(3), stackedBlocks: blocks.length} : +iou.toFixed(3), 'IoU >= 0.90 against BAG LoD0');
  const roofMax = Math.max(...tris.filter(t => t.surface === 'roof').flatMap(t => [t.a[1], t.b[1], t.c[1]]));
  g('ridge-vs-3dbag', Math.abs(roofMax - facts.heights.roofMaxM) <= 0.3, {modelM: +roofMax.toFixed(2), threeDBagM: +facts.heights.roofMaxM.toFixed(2)}, '|Δ| <= 0.30 m (roof max vs LoD2.2 roof max)');
  const panels = new Map<number, {o: number[]; r: number[]; n: number[]; uMin: number; uMax: number}>();
  // Panel frames are rebuilt from the recipe (same buildHost as compose).
  for (const p of built.panels) panels.set(p.index, p);
  for (const grp of recipe.groups) {
    // a wall that repeats a described front (`like-fronts`) stands on the 3DBAG shell as it is: no reading of its own to check
    if (grp.likeFront) continue;
    const p = grp.mainPanel === null ? undefined : panels.get(grp.mainPanel);
    if (!p) { g(`eaves-vs-3dbag/walls[${grp.index}]`, false, 'no panel', 'the group owns at least one panel'); continue; }
    const roofP10 = (u0: number, u1: number, d = 0.08) => {
      const hs: number[] = [];
      for (let k = 0; k < 24; k++) {
        const u = u0 + (u1 - u0) * (k + 0.5) / 24, x = p.o[0] + p.r[0] * u - p.n[0] * d, z = p.o[2] + p.r[2] * u - p.n[2] * d;
        const h = roofHeightAt(facts.roofsRD, [ax + x, ay - z], facts.heights.groundNAP);
        if (h !== null) hs.push(h);
      }
      hs.sort((a, b) => a - b);
      return {roofEaves: hs[Math.floor(hs.length * 0.1)] as number | undefined, samples: hs.length, hs};
    };
    const houses = grp.houses?.panel === grp.mainPanel ? grp.houses : undefined;
    if (houses) {
      // row split: every house's eaves against the roof over its own span (a row-coherence clamp is reported, not failed)
      // the roof edge's own line over the span (rowSplit `modalLine`, else p10), 8 cm inside the wall, or 30 cm where the
      // house's wall stands proud of the roof edge (no roof within 8 cm)
      houses.segs.forEach((h, k) => {
        let probe = roofP10(h.u0, h.u1), probeM = 0.08;
        if (!probe.samples) { probe = roofP10(h.u0, h.u1, 0.3); probeM = 0.3; }
        const roofEaves = probe.samples ? modalLine(probe.hs) ?? probe.roofEaves : undefined, ref = h.clampedFromM ?? h.eavesM;
        g(`eaves-vs-3dbag/walls[${grp.index}].houses[${k}]`, roofEaves !== undefined && Math.abs(ref - roofEaves) <= 0.3, {modelM: h.eavesM, threeDBagM: roofEaves === undefined ? null : +roofEaves.toFixed(2), samples: probe.samples, ...(probeM !== 0.08 ? {probeM} : {}), ...(h.clampedFromM !== undefined ? {rowLineFromM: h.clampedFromM} : {})}, '|Δ| <= 0.30 m (the house\'s wall eaves vs the LoD2.2 roof edge\'s line over its span, 8 cm inside the wall)');
      });
    } else {
      const {roofEaves, samples} = roofP10(p.uMin, p.uMax);
      g(`eaves-vs-3dbag/walls[${grp.index}]`, roofEaves !== undefined && Math.abs(grp.eavesM - roofEaves) <= 0.3, {modelM: grp.eavesM, threeDBagM: roofEaves === undefined ? null : +roofEaves.toFixed(2), samples}, '|Δ| <= 0.30 m (wall eaves vs LoD2.2 roof 8 cm inside the wall, p10, as the canal-house facts)');
    }
    if (grp.system !== 'blank') {
      const uppers = grp.storeyHeightsM.slice(1);
      // A mesh plinth under a curtain wall is a closed panel, not a storey with openings: a raised plinth may be lower (the Rietveld building's 1.8 m).
      const groundMin = grp.ground === 'mesh-plinth' ? LARGE_MIN_PLINTH_M : 2.3;
      g(`storey-height/walls[${grp.index}]`, uppers.every(h => h >= 2.3 && h <= LARGE_MAX_STOREY_M) && grp.storeyHeightsM[0] >= groundMin, grp.storeyHeightsM, `ground >= ${groundMin} m${grp.ground === 'mesh-plinth' ? ' (mesh plinth)' : ''}, upper storeys 2.3-${LARGE_MAX_STOREY_M} m`);
    }
  }
  // Openings read off a photo that lie on the finished wall are panes, not solids: the shell under them is what must be closed. Those cut into it (`shell/cut-*`) count.
  const photo = built.photoOpenings?.placed ? photoOpeningKeys(built.group) : null;
  const topo = topology(photo ? tris.filter(t => !photo.has(centroidKey(t.a, t.b, t.c))) : tris);
  g('no-floating-parts', topo.floating.length === 0, topo.floating.length, '0 components detached from ground/shell');
  g('open-edges', topo.openEdgeLengthM <= 2, {edges: topo.openEdges, lengthM: +topo.openEdgeLengthM.toFixed(1)}, '<= 2 m of genuine open edge above ground (T-junction seams excluded)');
  // shell repair (opt-in): the bare host's open edge and footprint IoU before and after the repair, for the record
  const sr = built.fit.shellRepair;
  if (sr) g('shell-repair', sr.openAfterM <= 2, {mode: sr.mode, openBeforeM: sr.openBeforeM, openAfterM: sr.openAfterM, patches: {cap: sr.patches.cap, strip: sr.patches.strip, seam: sr.patches.seam}, iouBefore: sr.iouBefore, iouAfter: sr.iouAfter}, 'repaired bare shell <= 2 m open edge (shellRepair.ts)');
  const b = built.blockGates;
  g('parts-attached', b.floatingOk && b.gapOk, {parts: b.parts, maxGapCm: b.maxGapCm, floating: b.floatingDetail}, 'every block-kit part within 5 cm of the 3DBAG shell or an attached part');
  return {gates, topology: topo};
}
