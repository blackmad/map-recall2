/**
 * Every open retail bay against the opening of its model, as the game places both (David 2026-12-22: Taft, Kalverstraat
 * 109, a black gap beside the shopfront; the bays of whole streets stood up to half a metre beside their openings).
 *
 *   npm run check:bay-fit                    the gate: no bay may slip, and the unmeasured ones may only fall
 *   npm run check:bay-fit -- --model=<id>    one model, every bay printed (--list: the unmeasured ones)
 */
import fs from 'node:fs';
import path from 'node:path';
import { gameModels, modelFile } from '../../src/canalRecall/nodeFrame/models.ts';
import { MODEL_M_PER_DEG } from '../../src/canalRecall/retailBays/frame.ts';
import { bayFit, slipped, withoutPosts, type WallSpan } from '../../src/canalRecall/retailBays/fit.ts';
import type { RetailBay, RetailBaysExtract } from '../../src/canalRecall/retailBays/types.ts';
import { loadMaterialSoup } from '../landmarks/material-soup.ts';
import { nativeToEastNorth, type SurveyedSpec } from '../landmarks/retail-bay-sidecar.ts';

/** Bays with no wall beside them to measure (glass or a column line runs on): 10 on 2026-12-22, 1 on 2026-12-23 when fronts with a post in the middle or piers set back were measured too. May only fall. */
const UNMEASURED_MAX = 1;
/** Wall this close to the bay's line, m, counts as its own wall. */
const PLANE_M = 0.15;
/** A front whose piers stand back from or in front of the bay's line has none that close: then look this far. */
const DEEP_PLANE_M = 0.3;

const ROOT = path.resolve(import.meta.dirname, '../..');
const only = process.argv.find(a => a.startsWith('--model='))?.slice(8);
const { bays } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/retail-bays.json'), 'utf8')) as RetailBaysExtract;
const byModel = new Map<string, RetailBay[]>();
for (const b of Object.values(bays).flat()) if (b.mode === 'open' && !b.side && (!only || b.model === only)) byModel.set(b.model, [...(byModel.get(b.model) ?? []), b]);
const specs = new Map((await gameModels(ROOT, [4.89, 52.37], 1e9)).specs.map(s => [s.id, s]));

let measured = 0, unmeasured = 0;
const bad: string[] = [];
for (const [id, list] of [...byModel].sort()) {
  const spec = specs.get(id) as (SurveyedSpec & { modelUrl: string; scale?: number }) | undefined;
  if (!spec?.surveyed) { bad.push(`${id}: not in the game's catalogue with a surveyed place`); continue; }
  const [lng, lat] = spec.surveyed.anchor, kx = MODEL_M_PER_DEG * Math.cos(lat * Math.PI / 180);
  const g = await loadMaterialSoup(modelFile(ROOT, spec.modelUrl));
  const at = Array.from({ length: g.positions.length / 3 }, (_, i) => nativeToEastNorth(spec, [g.positions[i * 3], g.positions[i * 3 + 2]]));
  for (const b of list) {
    const ax = (b.a[0] - lng) * kx, ay = (b.a[1] - lat) * MODEL_M_PER_DEG, dx = (b.b[0] - lng) * kx - ax, dy = (b.b[1] - lat) * MODEL_M_PER_DEG - ay;
    const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, h = b.y0 + (b.y1 - b.y0) * 0.55;
    const wallsWithin = (planeM: number): WallSpan[] => {
      const spans: WallSpan[] = [];
      for (let t = 0; t < g.triMaterial.length; t++) {
        if (g.materials[g.triMaterial[t]].retailBay) continue;
        const q = [0, 1, 2].map(k => { const i = g.indices[t * 3 + k], x = at[i][0] - ax, y = at[i][1] - ay; return [x * ux + y * uy, y * ux - x * uy, g.positions[i * 3 + 1]]; });
        if (q.some(v => Math.abs(v[1]) > planeM)) continue;
        const xs = q.flatMap((p, k) => { const r = q[(k + 1) % 3]; return (p[2] - h) * (r[2] - h) < 0 ? [p[0] + (r[0] - p[0]) * (h - p[2]) / (r[2] - p[2])] : []; });
        if (xs.length === 2 && Math.abs(xs[0] - xs[1]) > 0.002 && Math.max(...xs) > -3 && Math.min(...xs) < len + 3) spans.push([Math.min(...xs), Math.max(...xs)]);
      }
      return spans;
    };
    const f = bayFit(wallsWithin(PLANE_M), len) ?? bayFit(wallsWithin(DEEP_PLANE_M), len) ?? bayFit(withoutPosts(wallsWithin(DEEP_PLANE_M), len), len);
    if (only) console.log(b.pandId, `${len.toFixed(2)} m`, f ? `left ${f.left.toFixed(2)} right ${f.right.toFixed(2)}` : 'nothing to measure');
    if (!f) { unmeasured++; if (process.argv.includes('--list')) console.log('nothing to measure', id, b.pandId, len.toFixed(2)); continue; }
    measured++;
    if (slipped(f)) bad.push(`${id} ${b.pandId}: the front stands beside its opening (left ${f.left.toFixed(2)} m, right ${f.right.toFixed(2)} m)`);
  }
}
console.log(`bay fit: ${measured} bays of ${byModel.size} models measured, ${bad.length} slipped, ${unmeasured} with nothing to measure (at most ${UNMEASURED_MAX})`);
for (const b of bad) console.error(`  ${b}`);
if (bad.length || unmeasured > UNMEASURED_MAX) process.exitCode = 1;
