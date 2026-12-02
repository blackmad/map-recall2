/**
 * Lean faces Round E 1 (read-only measurement): per plot, the roof beside the crown (the shoulders: columns outside the
 * crown, dormer and tower spans) as the strip shows it, against the drawn roof plumb (model-ortho), the drawn roof as
 * the strip would show it (analytic: the kit's attic face at its pitch, stripProjection.ts; and rendered: pano-view.ts
 * model-pano.png when present) and the 3DBAG LoD2.2 roof as the strip would show it (its roof surfaces sampled every
 * 0.1 m in plan and projected from the span's camera). Metres over the drawn eaves.
 *
 *   node --import tsx scripts/block-face/lean/strip-projection.ts --face=<id> --dir=<run dir: report.json, intent.json, review/model-ortho.png[, review/model-pano.png]>
 */
import fs from 'node:fs';
import path from 'node:path';
import {FACES} from '../intake.ts';
import {readRaw} from './windowSize.ts';
import {skyline} from './skyline.ts';
import {spanPoses} from './pano-view.ts';
import {designsFromIntent} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {plotCrown} from '../../../src/canalRecall/blockFace/lean/crownAnchor.ts';
import {shoulders} from '../../../src/canalRecall/blockFace/lean/ridgeCap.ts';
import {projectedRise, projectedSilhouette, spanCamera, STRIP_PROJECTION} from '../../../src/canalRecall/blockFace/lean/stripProjection.ts';

type Obj = Record<string, any>;
const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

/** The plot's spans that are not roof shoulders: crown, dormers, a tower's bays. */
export function skipSpans(c: Obj | undefined): {from: number; to: number}[] {
  if (!c) return [];
  const out: {from: number; to: number}[] = [];
  if (c.gable && !['cornice', 'flat'].includes(c.gable)) out.push(c.crownAt ?? {from: 0, to: 1});
  out.push(...((c.dormerAt ?? []) as {from: number; to: number}[]));
  if (c.tower?.bays) {
    const n = c.bays ?? 1, w: number[] = c.bayWidths ?? Array(n).fill(1), sum = w.reduce((a, b) => a + b, 0);
    const at = (k: number) => w.slice(0, k).reduce((a, b) => a + b, 0) / sum;
    out.push({from: at(c.tower.bays.from), to: at(c.tower.bays.to + 1)});
  }
  return out;
}

/** 3DBAG roof points of a pand, in the span's frame: along the front from a, depth behind it, height over the strip foot. */
export function bagRoofPoints(facts: Obj, stripGroundNAP: number, step = 0.1) {
  const [a, b] = facts.fronts[0].endpointsRD as number[][], n = facts.fronts[0].outwardNormalRD as number[];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], dz = facts.heights.groundNAP - stripGroundNAP;
  const pts: {alongM: number; depthM: number; heightM: number}[] = [];
  for (const s of facts.roofsRD as {ringsRD: number[][][]}[]) {
    const ring = s.ringsRD[0];
    // Newell normal and centroid: the surface's plane.
    let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); cx += p[0]; cy += p[1]; cz += p[2]; });
    cx /= ring.length; cy /= ring.length; cz /= ring.length;
    if (Math.abs(nz) < 1e-6) continue;
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += step) for (let y = Math.min(...ys); y <= Math.max(...ys); y += step) {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) inside = !inside;
      if (!inside) continue;
      const z = cz - (nx * (x - cx) + ny * (y - cy)) / nz;
      pts.push({alongM: (x - a[0]) * u[0] + (y - a[1]) * u[1], depthM: -((x - a[0]) * n[0] + (y - a[1]) * n[1]), heightM: z + dz});
    }
  }
  return {pts, lengthM: L, a, u, n};
}

export async function measure(face: string, dir: string) {
  const strip = JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8'));
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  const fd = designsFromIntent(JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')));
  const s = await readRaw(strip.image), ortho = await readRaw(path.join(dir, 'review', 'model-ortho.png'));
  const panoFile = path.join(dir, 'review', 'model-pano.png'), pano = fs.existsSync(panoFile) ? await readRaw(panoFile) : null;
  const poses = await spanPoses(strip), ppm = strip.pixelsPerMetre;
  const pitch = (fd.continuity as Obj)?.roof?.pitchDeg ?? STRIP_PROJECTION.atticPitchDeg;
  return strip.spans.map((sp: Obj, i: number) => {
    const pp = report.perPand.find((x: Obj) => x.pand === sp.pandId), e = pp.eavesM as number;
    const k = fd.plots.findIndex(p => p.pandId === sp.pandId), pc = k >= 0 ? plotCrown(fd, k) : null, skip = skipSpans(pc?.c);
    const facts = JSON.parse(fs.readFileSync(path.join(FACES, face, 'pands', sp.pandId, 'facts.json'), 'utf8'));
    const cam = spanCamera(sp, strip.cameraHeightM)!;
    const sh = (t: (number | null)[]) => +(median(shoulders(t, skip)) - e).toFixed(2);
    const stripM = sh(skyline(s, sp.px, ppm, 'strip').tops), drawnM = sh(skyline(ortho, sp.px, ppm, 'render').tops), panoM = pano ? sh(skyline(pano, sp.px, ppm, 'render').tops) : null;
    const ridgeM = +(pp.roofMaxM - e).toFixed(2);
    // 3DBAG: silhouette over the plot's columns from the primary panorama's position along the front.
    const bag = bagRoofPoints(facts, strip.groundNAP), pose = poses.get(sp.panoramas[0].panoId);
    const camAlong = pose ? (pose.x - bag.a[0]) * bag.u[0] + (pose.y - bag.a[1]) * bag.u[1] : bag.lengthM / 2;
    const sil = projectedSilhouette({...cam, cameraAlongM: camAlong}, bag.pts.filter(p => p.depthM > -0.3), 0, bag.lengthM, 0.1);
    const plumb = projectedSilhouette({...cam, standoffM: 1e9, cameraAlongM: camAlong}, bag.pts.filter(p => p.depthM > -0.3), 0, bag.lengthM, 0.1);
    const bagSeen = +(median(shoulders(sil, skip)) - e).toFixed(2), bagPlumb = +(median(shoulders(plumb, skip)) - e).toFixed(2);
    return {plot: i + 1, pandId: sp.pandId, eavesM: e, standoffM: +cam.standoffM.toFixed(2), crown: pc?.c?.gable ?? null, tower: !!pc?.c?.tower,
      stripM, drawnPlumbM: drawnM, drawnSeenAnalyticM: +projectedRise(cam, e, drawnM, pitch, Number(pc?.c?.dormers ?? 0) > 0 ? STRIP_PROJECTION.dormerSetbackM : 0).toFixed(2), drawnSeenRenderM: panoM, drawnRidgeM: ridgeM,
      bagPlumbM: bagPlumb, bagSeenM: bagSeen, bagMaxM: +(facts.heights.roofMaxM + facts.heights.groundNAP - strip.groundNAP - e).toFixed(2)};
  });
}

if (process.argv[1]?.endsWith('lean/strip-projection.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const rows = await measure(arg('face')!, arg('dir')!);
  console.log('plot pand    eaves  D     | strip | drawn plumb  seen(analytic) seen(render) | 3DBAG plumb  seen   (m over the eaves, roof shoulders)');
  for (const r of rows) console.log(`${r.plot}    ${r.pandId.slice(-6)} ${r.eavesM.toFixed(2)} ${r.standoffM.toFixed(2)} | ${r.stripM.toFixed(2).padStart(5)} | ${r.drawnPlumbM.toFixed(2).padStart(5)}  ${r.drawnSeenAnalyticM.toFixed(2).padStart(5)}  ${String(r.drawnSeenRenderM ?? '-').padStart(5)} | ${r.bagPlumbM.toFixed(2).padStart(5)}  ${r.bagSeenM.toFixed(2).padStart(5)}  ${r.crown ?? ''}${r.tower ? ' tower' : ''}`);
  if (arg('json')) fs.writeFileSync(arg('json')!, JSON.stringify(rows, null, 1) + '\n');
}
