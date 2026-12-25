/**
 * Snaps a recipe model's sidecar bays onto the openings its GLB really leaves, as check:bay-fit measures them
 * (scripts/retail-bays/fit.ts): each bay takes the run between the walls left and right of its middle. A bay with no
 * wall on one side or wall across its middle has no opening to stand in and is dropped, with the count printed.
 * For sidecars whose voids were projected through another frame than the game's (large recipe models before
 * 2026-12-23: RD instead of the catalogue anchor's east/north), or whose voids are wider than the opening's wall edges.
 *
 *   node --import tsx scripts/retail-bays/snap-to-openings.ts --house=<recipe id>[,<recipe id>...] [--write]
 */
import fs from 'node:fs';
import path from 'node:path';
import { gameModels, modelFile } from '../../src/canalRecall/nodeFrame/models.ts';
import { MODEL_M_PER_DEG, M_PER_DEG_LAT, mPerDegLng } from '../../src/canalRecall/retailBays/frame.ts';
import { bayFit, type WallSpan } from '../../src/canalRecall/retailBays/fit.ts';
import type { RetailBaySidecar } from '../../src/canalRecall/retailBays/types.ts';
import { loadMaterialSoup } from '../landmarks/material-soup.ts';
import { nativeToEastNorth, type SurveyedSpec } from '../landmarks/retail-bay-sidecar.ts';

/** As fit.ts: wall this close to the bay's line counts as its own wall. */
const PLANE_M = 0.15;
/** A snapped bay narrower than this is no shop window. */
const MIN_BAY_M = 1.2;

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const houses = (arg('house') ?? '').split(',').filter(Boolean), write = process.argv.includes('--write');
const specs = new Map((await gameModels(ROOT, [4.89, 52.37], 1e9)).specs.map(s => [s.id, s]));

for (const house of houses) {
  const file = path.join(ROOT, 'scripts/building-recipes/houses', house, 'retail-bays.json');
  const sc = JSON.parse(fs.readFileSync(file, 'utf8')) as RetailBaySidecar;
  const spec = specs.get(sc.model) as (SurveyedSpec & { modelUrl: string }) | undefined;
  if (!spec?.surveyed) { console.log(`${house}: ${sc.model} is not drawn in the game; left as it is`); continue; }
  const [lng, lat] = spec.surveyed.anchor, kx = MODEL_M_PER_DEG * Math.cos(lat * Math.PI / 180);
  const g = await loadMaterialSoup(modelFile(ROOT, spec.modelUrl));
  const at = Array.from({ length: g.positions.length / 3 }, (_, i) => nativeToEastNorth(spec, [g.positions[i * 3], g.positions[i * 3 + 2]]));
  // Sidecars are written in retailBays/frame.ts degrees (build.ts's placedPoint turns them into the game's model metres);
  // the GLB is measured in model metres. The model's sidecar anchor is the game's (catalogue anchor, no turn).
  const sx = mPerDegLng(lat) / kx, sy = M_PER_DEG_LAT / MODEL_M_PER_DEG;
  const fromSidecar = (p: readonly [number, number]): [number, number] => [lng + (p[0] - lng) * sx, lat + (p[1] - lat) * sy];
  const toLl = (e: number, n: number): [number, number] => [+(lng + e / mPerDegLng(lat)).toFixed(7), +(lat + n / M_PER_DEG_LAT).toFixed(7)];
  let moved = 0, worst = 0;
  const dropped: string[] = [];
  const bays = sc.bays.flatMap(b0 => {
    const b = {...b0, a: fromSidecar(b0.a), b: fromSidecar(b0.b)};
    const ax = (b.a[0] - lng) * kx, ay = (b.a[1] - lat) * MODEL_M_PER_DEG, dx = (b.b[0] - lng) * kx - ax, dy = (b.b[1] - lat) * MODEL_M_PER_DEG - ay;
    const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, h = b.y0 + (b.y1 - b.y0) * 0.55, spans: WallSpan[] = [];
    for (let t = 0; t < g.triMaterial.length; t++) {
      if (g.materials[g.triMaterial[t]].retailBay) continue;
      const q = [0, 1, 2].map(k => { const i = g.indices[t * 3 + k], x = at[i][0] - ax, y = at[i][1] - ay; return [x * ux + y * uy, y * ux - x * uy, g.positions[i * 3 + 1]]; });
      if (q.some(v => Math.abs(v[1]) > PLANE_M)) continue;
      const xs = q.flatMap((p, k) => { const r = q[(k + 1) % 3]; return (p[2] - h) * (r[2] - h) < 0 ? [p[0] + (r[0] - p[0]) * (h - p[2]) / (r[2] - p[2])] : []; });
      if (xs.length === 2 && Math.abs(xs[0] - xs[1]) > 0.03 && Math.max(...xs) > -3 && Math.min(...xs) < len + 3) spans.push([Math.min(...xs), Math.max(...xs)]);
    }
    const f = bayFit(spans, len);
    if (!f) { dropped.push(`${len.toFixed(2)} m: no wall edge on both sides of its middle`); return []; }
    const lo = f.left, hi = len + f.right;
    if (hi - lo < MIN_BAY_M) { dropped.push(`${len.toFixed(2)} m: the opening is ${(hi - lo).toFixed(2)} m`); return []; }
    if (Math.abs(f.left) > 0.005 || Math.abs(f.right) > 0.005) moved++;
    worst = Math.max(worst, Math.abs(f.left), Math.abs(f.right));
    return [{ ...b0, a: toLl(ax + ux * lo, ay + uy * lo), b: toLl(ax + ux * hi, ay + uy * hi) }];
  });
  console.log(`${house}: ${sc.bays.length} bays, ${moved} snapped (up to ${worst.toFixed(2)} m), ${dropped.length} dropped${dropped.length ? `: ${dropped.join('; ')}` : ''}`);
  if (write) {
    if (bays.length) fs.writeFileSync(file, JSON.stringify({ ...sc, bays }, null, 1) + '\n');
    else fs.rmSync(file);
  }
}
