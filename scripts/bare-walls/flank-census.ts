/**
 * Flank census (lane bare-walls-20261211): every block face under scripts/block-face/faces, the side (flank) edges of its
 * pands that stand free (no face neighbour and no outside BAG footprint on or within a metre of the edge's middle), i.e.
 * the walls that compile blank today and gain an upper-storey grid with KIT_FLANKS=1 (src/canalRecall/blockFace/rear.ts).
 *   node --import tsx scripts/bare-walls/flank-census.ts [--out=<file.json>]
 */
import fs from 'node:fs';
import path from 'node:path';
import type { BuildingFacts } from '../../src/canalRecall/buildingRecipe/facts.ts';
import { pointInRing } from '../../src/canalRecall/buildingRecipe/facts.ts';
import { rearEdges } from '../../src/canalRecall/blockFace/rear.ts';
import { outsideRings } from '../../src/canalRecall/blockFace/flankNeighbours.ts';

const FACES = 'scripts/block-face/faces';
const out = process.argv.find(a => a.startsWith('--out='))?.slice(6);
const seg = (p: number[], a: number[], b: number[]) => { const ab = [b[0] - a[0], b[1] - a[1]], l2 = ab[0] ** 2 + ab[1] ** 2 || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / l2)); return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t); };
const rows: { face: string; pandId: string; lengthM: number; mid: number[] }[] = [];
let faces = 0, pands = 0;
for (const face of fs.readdirSync(FACES)) {
  const dir = path.join(FACES, face, 'pands');
  if (!fs.existsSync(dir)) continue;
  const facts = fs.readdirSync(dir).map(p => path.join(dir, p, 'facts.json')).filter(f => fs.existsSync(f)).map(f => JSON.parse(fs.readFileSync(f, 'utf8')) as BuildingFacts).filter(f => f.fronts?.length && f.surveyFootprintPolygonsRD?.length);
  if (!facts.length) continue;
  faces++;
  const ids = new Set(facts.map(f => f.pandId));
  for (const f of facts) {
    pands++;
    const others = [...facts.filter(g => g !== f).flatMap(g => g.surveyFootprintPolygonsRD.map(p => p[0])), ...outsideRings(f, ids)];
    for (const e of rearEdges(f, { flanks: { outside: [] } })) {
      if (!e.flank) continue;
      const mid = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
      const free = !others.some(r => r.some((p, i) => seg(mid, p as number[], r[(i + 1) % r.length] as number[]) <= 0.12) || [0.15, 1].some(k => pointInRing([mid[0] + e.n[0] * k, mid[1] + e.n[1] * k], r as never)));
      if (free) rows.push({ face, pandId: f.pandId, lengthM: +Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]).toFixed(1), mid: mid.map(v => +v.toFixed(1)) });
    }
  }
}
const byFace = new Map<string, number>();
for (const r of rows) byFace.set(r.face, (byFace.get(r.face) ?? 0) + r.lengthM);
const summary = { faces, pands, freeFlankEdges: rows.length, freeFlankM: +rows.reduce((s, r) => s + r.lengthM, 0).toFixed(0), facesWithFreeFlank: byFace.size, top: [...byFace].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([f, m]) => ({ face: f, m: +m.toFixed(1) })) };
console.log(JSON.stringify(summary, null, 1));
if (out) fs.writeFileSync(out, JSON.stringify({ ...summary, rows }, null, 1));
