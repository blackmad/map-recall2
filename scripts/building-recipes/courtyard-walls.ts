/**
 * Which walls of a large house can a rider see? Sets `otherWalls: 'like-fronts'` and writes `courtyardWalls`: the free
 * walls no described group lists and no street sees. Those keep the painted window grid (likeFronts.ts); the rest get
 * real windows.
 *
 *   node --import tsx scripts/building-recipes/courtyard-walls.ts --house=<id>[,<id>...] | --all [--write]
 *
 * With `--write` it then builds the model: a copied wall that cannot hold its windows (3DBAG bends it, so the cut leaves
 * open edges, or a window hangs past the wall) joins the list as well and gets the painted grid (`unfitWalls`).
 *
 * A wall is seen when a point of any street or path a bike can ride lies within SIGHT_M on its outer side with no
 * building between them (BAG outlines, so a high wall over a low neighbour counts as hidden: it is far and small).
 */
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {lngLatToRd} from '../../src/canalRecall/facade/rdNew.ts';
import {fitLarge} from '../../src/canalRecall/buildingRecipe/fitLarge.ts';
import {OTHER_LIKE_FRONTS, OTHER_WINDOW_GRID, type LargeBuildingIntent} from '../../src/canalRecall/buildingRecipe/intent.ts';
import {compileLargeBuilding} from '../../src/canalRecall/buildingRecipe/largeCompile.ts';
import {evaluateLargeGates} from '../../src/canalRecall/buildingRecipe/largeGates.ts';
import {openingsWithinWallsGate} from '../../src/canalRecall/buildingRecipe/roofChecks.ts';
import {canalhouseGroupToGlb} from '../canalhouse-recipes/export-glb.ts';
import {decodeTriangles} from './compile.ts';
import {validateLargeIntent} from '../../src/canalRecall/buildingRecipe/largeIntent.ts';
import {trustFactsGround} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {isMotorOnlyHighway} from '../../src/canalRecall/routing/bikeAccess.ts';
import {sharedTerrain} from '../lib/terrainField.ts';
import {footprintOcclusion} from '../da-costa-block/neighbourhood-core.ts';
import {loadFootprints} from './ride-visibility.ts';

const HOUSES = 'scripts/building-recipes/houses';
export const SIGHT_M = 60;
const STEP_M = 6, CELL = 60;
type XY = [number, number];

/** Points every STEP_M along every street and path a bike can ride, gridded. */
export function streetPoints() {
  const grid = new Map<string, XY[]>();
  const add = (p: XY) => { const k = `${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`; const l = grid.get(k); if (l) l.push(p); else grid.set(k, [p]); };
  for (const f of JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8'))) {
    if (isMotorOnlyHighway(f.highway)) continue;
    for (const line of f.paths ?? (f.path ? [f.path] : [])) {
      const pts = line.map(([lat, lng]: number[]) => { const p = lngLatToRd([lng, lat]); return [p.x, p.y] as XY; });
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP_M));
        for (let k = 0; k < n; k++) add([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      }
    }
  }
  return (x: number, y: number) => {
    const out: XY[] = [], cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...grid.get(`${cx + i},${cy + j}`) ?? []);
    return out;
  };
}

export function wallSightings(near: ReturnType<typeof streetPoints>, footprints: ReturnType<typeof loadFootprints>) {
  return (at: XY, n: XY): boolean => near(at[0], at[1]).some(s => {
    const dx = s[0] - at[0], dy = s[1] - at[1], d = Math.hypot(dx, dy);
    // at a grazing angle the wall is a line, not a face
    if (d > SIGHT_M || dx * n[0] + dy * n[1] < Math.max(0.5, 0.15 * d)) return false;
    const box: [number, number, number, number] = [Math.min(s[0], at[0]), Math.min(s[1], at[1]), Math.max(s[0], at[0]), Math.max(s[1], at[1])];
    return !footprintOcclusion(s, at, footprints.near(box).flatMap(id => footprints.pands.get(id)!.polys)).blocked;
  });
}

/** The unlisted surfaces of a house no street sees, and how many of its free unlisted walls are seen. */
export function courtyardWalls(intent: LargeBuildingIntent, facts: Parameters<typeof fitLarge>[1], seen: ReturnType<typeof wallSightings>): {hidden: number[]; seenPanels: number; hiddenPanels: number} {
  const {recipe, panels} = fitLarge({...intent, otherWalls: OTHER_WINDOW_GRID, courtyardWalls: undefined}, facts), [ax, ay] = recipe.anchorRD;
  const hidden = new Set<number>(), kept = new Set<number>();
  let seenPanels = 0, hiddenPanels = 0;
  for (const p of panels) {
    if (recipe.panelGroup[p.index] >= 0) continue;
    // local frame: x east, z south of the anchor; three points along the wall, just outside it
    const visible = [0.15, 0.5, 0.85].some(t => {
      const u = p.uMin + (p.uMax - p.uMin) * t, x = p.o[0] + p.r[0] * u + p.n[0] * 0.3, z = p.o[2] + p.r[2] * u + p.n[2] * 0.3;
      return seen([ax + x, ay - z], [p.n[0], -p.n[2]]);
    });
    if (visible) seenPanels++; else hiddenPanels++;
    for (const wi of p.walls) (visible ? kept : hidden).add(recipe.set.walls[wi].surface!);
  }
  return {hidden: [...hidden].filter(s => !kept.has(s)).sort((a, b) => a - b), seenPanels, hiddenPanels};
}

/** A window may hang this far (m2) past its wall before the wall is painted instead; less is a frame's edge at a corner. */
const MAX_OUTSIDE_M2 = 0.3;

/** Surfaces of copied walls whose windows leave open edges or hang past the wall. Described walls are not touched. */
export async function unfitWalls(intent: LargeBuildingIntent, facts: Parameters<typeof fitLarge>[1]): Promise<number[]> {
  const built = compileLargeBuilding(intent, facts, {budget: 1e9}), slot = (m: {userData: {materialSlot?: unknown}}) => m.userData.materialSlot as string;
  const glb = await canalhouseGroupToGlb(intent.id, built.group, {metreUvs: true, slotFor: slot, maxBytes: 9e6});
  const {gates, topology} = evaluateLargeGates(await decodeTriangles(glb.bytes), built);
  const faults = [...(gates.find(g => g.id === 'open-edges')?.pass === false ? topology.openEdgeSamples.map(s => s.mid) : []),
    ...openingsWithinWallsGate(built.group, slot).report.failing.filter(f => f.outsideM2 > MAX_OUTSIDE_M2).map(f => f.centre)];
  const out = new Set<number>();
  for (const at of faults) {
    let host = null as (typeof built.panels)[number] | null, nearest = 1;
    for (const p of built.panels) {
      const dx = at[0] - p.o[0], dz = at[2] - p.o[2], u = dx * p.r[0] + dz * p.r[2], d = Math.abs(dx * p.n[0] + dz * p.n[2]);
      if (u > p.uMin - 0.1 && u < p.uMax + 0.1 && at[1] > p.vMin - 0.3 && at[1] < p.vMax + 0.3 && d < nearest) { nearest = d; host = p; }
    }
    if (host && built.recipe.panelGroup[host.index] >= intent.walls.length) for (const wi of host.walls) out.add(built.recipe.set.walls[wi].surface!);
  }
  return [...out];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const write = process.argv.includes('--write');
  const named = (process.argv.find(a => a.startsWith('--house='))?.slice(8) ?? '').split(',').filter(Boolean);
  const file = (id: string) => path.join(HOUSES, id, 'intent.json');
  const ids = process.argv.includes('--all') ? fs.readdirSync(HOUSES).filter(id => fs.existsSync(file(id)) && JSON.parse(fs.readFileSync(file(id), 'utf8')).kind === 'large') : named;
  if (!ids.length) throw Error('usage: courtyard-walls.ts --house=<id>[,<id>...] | --all [--write]');
  const seen = wallSightings(streetPoints(), loadFootprints());
  for (const id of ids) {
    const raw = JSON.parse(fs.readFileSync(file(id), 'utf8'));
    // a photo of a blank wall is a description; so is a stated system, except the bare `brick-bay-grid` default at the kit's own pitch
    if (raw.blankWalls || (raw.otherWalls && !['blank', 'brick-bay-grid', OTHER_WINDOW_GRID, OTHER_LIKE_FRONTS].includes(raw.otherWalls))) { console.log(`${id}: described (${raw.blankWalls ? 'photographed blank' : raw.otherWalls}), left`); continue; }
    const facts = trustFactsGround(JSON.parse(fs.readFileSync(path.join(HOUSES, id, 'facts.json'), 'utf8')), sharedTerrain());
    try {
      const r = courtyardWalls(validateLargeIntent(raw), facts, seen);
      console.log(`${id}: ${r.seenPanels} walls seen from a street, ${r.hiddenPanels} hidden`);
      if (!write) continue;
      const {otherWalls: _o, courtyardWalls: _c, ...rest} = raw, out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(rest)) { out[k] = v; if (k === 'walls') { out.otherWalls = OTHER_LIKE_FRONTS; if (r.hidden.length) out.courtyardWalls = r.hidden; } }
      for (let round = 0; round < 4; round++) {
        const had = (out.courtyardWalls ?? []) as number[], more = (await unfitWalls(validateLargeIntent(out), facts)).filter(w => !had.includes(w));
        if (!more.length) break;
        console.log(`${id}: ${more.length} walls cannot hold their windows, painted instead`);
        out.courtyardWalls = [...had, ...more].sort((a, b) => a - b);
      }
      fs.writeFileSync(file(id), JSON.stringify(out, null, 1) + '\n');
    } catch (e) { console.log(`${id}: FAILED ${(e as Error).message.slice(0, 200)}`); }
  }
}
