/**
 * Lean face pipeline, stage 5 (self-check) I/O: compile the candidate intent (scripts/block-face/compile.ts, never
 * --install) into artifacts/lean-faces/<face>/<round>/, draw the strip sheet (review.ts) there, and run the numeric gates
 * (src/canalRecall/blockFace/lean/selfCheck.ts).
 */
import {isPreWar} from '../../../src/canalRecall/buildingRecipe/fit.ts';
import {rowLineOf} from '../../../src/canalRecall/blockFace/lean/continuity.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {compileFace} from '../compile.ts';
import {reviewFace} from '../review.ts';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {measureStripPalette} from '../../../src/canalRecall/blockFace/stripPalette.ts';
import {drawnWallLuma} from '../../../src/canalRecall/look/drawnWall.ts';
import {swatch} from '../../../src/canalRecall/buildingRecipe/intent.ts';
import {colourCheck, dormersOnRoofCheck, eavesChecks, openingChecks, type CheckResult, type PlotReading} from '../../../src/canalRecall/blockFace/lean/selfCheck.ts';
import type {FaceFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';
import {LEAN_OUT} from './facts.ts';
import {frontReadings} from './windowSize.ts';
import {windowSizeCheck, type FrontWindowReading} from '../../../src/canalRecall/blockFace/lean/windowSize.ts';
import {drawnSouterrains, faceRows, souterrainCheck, type FaceRows} from './openingRows.ts';
import {isLeaf} from '../../../src/canalRecall/buildingRecipe/measureFacade.ts';
import {BUDGET_LADDER, nextRung, overBudget, plotsDrawnCheck, spanCover} from '../../../src/canalRecall/blockFace/lean/budget.ts';
import {DORMER_TOP} from '../../../src/canalRecall/blockFace/lean/dormerTop.ts';
import {FACE_DEFECTS, installAuditCheck, isParapetFront, parapetRoofCheck, photoTopM, roofOverSkyChecks, roofSeen, renderGapCheck, renderGaps, stripExposure, stripGapCheck, type Exposure} from '../../../src/canalRecall/blockFace/lean/faceDefects.ts';

/**
 * Recalibration (2026-11-30, faceDefects.ts): the named visible defects (strip gaps, undrawn stretches on the render,
 * roof mass over a parapet front) and each plot's strip wall exposure, from the strip, the render and the compile report.
 */
export async function defectChecks(a: {plots: {pandId: string; px: [number, number]; eavesM: number}[]; pixelsPerMetre: number; stripImage: string; stripWidth: number; stripHeight: number;
  modelOrtho: string; perPand: {pand: string; eavesM: number; roofMaxM: number; dormers?: {topM: number; roofTopM: number}}[]; intent: BlockFaceIntent}): Promise<{checks: CheckResult[]; exposure: (Exposure | null)[]; dormersSeen: Set<string>}> {
  const {data, info} = await sharp(a.stripImage).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const rgb = new Uint8Array(data.buffer, data.byteOffset, data.length), H = info.height, ppm = a.pixelsPerMetre;
  // The wall: from 1 m over the ground to 0.5 m under the eaves (the cornice and the sky left out).
  const exposure = a.plots.map(p => stripExposure({rgb, width: info.width, height: H, x0: p.px[0], x1: p.px[1], y0: H - (p.eavesM - 0.5) * ppm, y1: H - ppm}));
  const checks: CheckResult[] = [stripGapCheck(a.plots, ppm)];
  if (fs.existsSync(a.modelOrtho)) {
    const o = await sharp(a.modelOrtho).removeAlpha().raw().toBuffer({resolveWithObject: true}), orgb = new Uint8Array(o.data.buffer, o.data.byteOffset, o.data.length);
    const sx = o.info.width / a.stripWidth, sy = o.info.height / a.stripHeight, low = Math.min(...a.plots.map(p => p.eavesM));
    const runs = renderGaps({rgb: orgb, width: o.info.width, channels: 3, x0: Math.round(a.plots[0].px[0] * sx), x1: Math.round(a.plots.at(-1)!.px[1] * sx) - 1,
      y0: Math.round((a.stripHeight - 0.8 * low * ppm) * sy), y1: o.info.height - 1, background: [orgb[0], orgb[1], orgb[2]], minRunPx: Math.max(2, Math.round(FACE_DEFECTS.gapM * ppm * sx))});
    checks.push(renderGapCheck(runs, ppm * sx, x => 1 + a.plots.findIndex(p => x / sx >= p.px[0] && x / sx < p.px[1])));
  }
  const houses = houseIntents(a.intent);
  // Round 14 (faceDefects.ts roofSeen): the strip between the drawn eaves and the drawn roof top shows roof, not sky.
  const shownRoof = (px: [number, number], pp?: {eavesM: number; roofMaxM: number}) => !!pp && roofSeen({rgb, width: info.width, height: H}, px, ppm, pp.eavesM, pp.roofMaxM, isLeaf);
  checks.push(parapetRoofCheck(a.plots.map((p, i) => {
    const pp = a.perPand.find(x => x.pand === p.pandId || p.pandId.endsWith(x.pand)), f = (houses[i]?.fronts?.[0] ?? {}) as Record<string, unknown>;
    return {n: i + 1, pand: p.pandId, parapet: isParapetFront(f) && !shownRoof(p.px, pp), eavesM: pp?.eavesM ?? 0, roofMaxM: pp?.roofMaxM ?? 0};
  })));
  // Round 18 (dormerTop.ts): dormers the strip shows standing as high as drawn (the photo's top at the dormer share
  // reaches the drawn dormer top): beets-42-48's pediment dormers rise 0.4 m over the drawn ones, over a mansard top at
  // 14.45 m. Their roof is judged without them below, and dormers-on-roof passes them.
  const dormersSeen = new Set(a.plots.filter(p => { const pp = a.perPand.find(x => x.pand === p.pandId || p.pandId.endsWith(x.pand)); if (!pp?.dormers) return false; const t = photoTopM({rgb, width: info.width, height: H}, p.px, ppm, DORMER_TOP.solid); return t !== null && t >= pp.dormers.topM - DORMER_TOP.overM; }).map(p => p.pandId));
  // Round 15 (faceDefects.ts roofOverSkyChecks): a roof the strip shows, drawn taller than the photo's roof top.
  checks.push(...roofOverSkyChecks(a.plots.map((p, i) => {
    const pp = a.perPand.find(x => x.pand === p.pandId || p.pandId.endsWith(x.pand)), f = (houses[i]?.fronts?.[0] ?? {}) as Record<string, unknown>;
    return {n: i + 1, pand: p.pandId, gable: f.gable, seen: shownRoof(p.px, pp), roofMaxM: pp?.dormers && dormersSeen.has(p.pandId) ? pp.dormers.roofTopM : pp?.roofMaxM ?? 0, photoTopM: pp ? photoTopM({rgb, width: info.width, height: H}, p.px, ppm) : null};
  })));
  return {checks, exposure, dormersSeen};
}

const lumaRgb = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const luma = (h: string) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };

export interface SelfCheckRun { /** Per plot strip wall exposure (faceDefects.stripExposure). */ exposure: (Exposure | null)[]; /** Per plot, the wall as photographed and as rendered on the same pixels (facade-compare), when read. */ walls: ({photo: number[]; model: number[]; pass: boolean} | null)[]; dir: string; sheet: string; overlay: string; modelOrtho: string; checks: CheckResult[]; colour: ReturnType<typeof colourCheck>; passed: boolean; report: any; readings: PlotReading[]; instancing: any; /** Per plot front, the strip's and the drawn windows (lean/windowSize.ts). */ windows: FrontWindowReading[];
  /** Window rows from the strip foot per plot and the per-design souterrain consensus (lean/openingRows.ts). */ rows: FaceRows }

/** The upper-storey bays a resolved house intent draws (its first front; per-storey bays: the median above the ground). */
const drawnBaysOf = (h: any): number | undefined => {
  const b = h?.fronts?.[0]?.bays;
  if (typeof b === 'number') return b;
  if (Array.isArray(b) && b.length > 1) { const u = b.slice(1).filter((v: unknown) => typeof v === 'number').sort((x: number, y: number) => x - y); return u.length ? u[u.length >> 1] : undefined; }
  return undefined;
};

export async function selfCheck(ff: FaceFacts, intent: BlockFaceIntent, designOf: Map<string, string>, round: string, rowEaves: Set<string> = new Set(), measuredSplits: Map<string, number> = new Map()): Promise<SelfCheckRun> {
  // A plot the author marked `eaves: row` is held to the face's row line (continuity.ts), not its skyline shoulders.
  const rowLine = rowLineOf(ff.plots);
  const dir = path.resolve(LEAN_OUT, ff.face, round);
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
  // A measured line under the pand's 3DBAG shell is refused by the kit ("Shell top exceeds observed frontage body");
  // that pand falls back to 3DBAG eaves (logged in the intent's continuity evidence), and the face recompiles.
  let report: any;
  const compileOnce = async () => {
    for (let tries = 0; ; tries++) {
      try { ({report} = await compileFace(ff.face, {intent, outDir: dir})); break; }
      catch (e) {
        // Round 15 (cronj-1-17 141046): a dormer too small for its own front wall's frame is refused by the kit like one
        // escaping the footprint; the pand is drawn without dormers (said on the log) rather than the face failing.
        const dm = /^(\d{16}): Dormer (escapes surveyed footprint|front wall leaves no window)/.exec((e as Error).message);
        if (dm && tries <= 8 && dropDormers(intent, dm[1])) {
          console.log(`  ${dm[1].slice(-6)}: ${dm[2] === 'escapes surveyed footprint' ? 'dormer escapes the surveyed footprint' : 'dormer too small for a window in its front wall'}; drawn without dormers`);
          fs.writeFileSync(path.join(dir, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
          continue;
        }
        const m = /^(\d{16}): Shell top exceeds observed frontage body/.exec((e as Error).message), me = intent.continuity.measuredEaves;
        if (!m || tries > 8 || !me?.some(x => x.pand === m[1])) throw e;
        intent.continuity.measuredEaves = me.filter(x => x.pand !== m[1]);
        if (!intent.continuity.measuredEaves.length) delete intent.continuity.measuredEaves;
        console.log(`  ${m[1].slice(-6)}: measured eaves under the 3DBAG shell; 3DBAG eaves kept`);
        fs.writeFileSync(path.join(dir, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
      }
    }
  };
  await compileOnce();
  // Round 4 (budget.ts): a pand over the triangle budget is simplified rung by rung (its own house only), never dropped.
  const simplified: {pand: string; rung: string; what: string}[] = [], taken = new Map<string, string[]>();
  for (let t = 0; t < BUDGET_LADDER.length; t++) {
    const over = overBudget(report.gates ?? []);
    if (!over.length) break;
    let changed = false;
    const resolved = houseIntents(intent);
    for (const p6 of over) {
      const i = (intent.houses as any[]).findIndex(h => h.pandId.endsWith(p6));
      if (i < 0) continue;
      const h = (intent.houses as any[])[i], nr = nextRung(resolved[i].fronts[0] as unknown as Record<string, unknown>, taken.get(p6) ?? []);
      if (!nr) continue;
      taken.set(p6, [...(taken.get(p6) ?? []), nr.rung.id]);
      if (h.design) { const f = h.design.fronts[0]; for (const [k, v] of Object.entries(nr.changes)) { if (v === null) delete f[k]; else f[k] = v; } }
      else if (h.type) h.type = {...h.type, overrides: {...(h.type.overrides ?? {}), ...nr.changes}};
      else continue;
      simplified.push({pand: p6, rung: nr.rung.id, what: nr.rung.what});
      changed = true;
    }
    if (!changed) break;
    console.log(`  triangle budget: ${simplified.filter(x => over.includes(x.pand)).slice(-over.length).map(x => `${x.pand} ${x.rung}`).join(', ')}`);
    fs.writeFileSync(path.join(dir, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
    await compileOnce();
  }
  const {sheet, fc} = await reviewFace(ff.face, path.join(dir, 'chunk.glb'), `lean ${round}`, {intent, stageDir: dir, stripImage: ff.strip.image});
  const {data, info} = await sharp(ff.strip.image).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const rgb = new Uint8Array(data.buffer, data.byteOffset, data.length);
  const intents = houseIntents(intent);
  // Window rows from the strip foot (openingRows.ts): the souterrain read per design, and the upper rows where the old
  // counter (measureFace storeyProfile, from 3.7 m up) reads none.
  const rows = faceRows({rgb, width: info.width, height: info.height}, {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, eavesM: rowEaves.has(p.pandId) ? rowLine : p.eaves.useM})),
    ppm: ff.pixelsPerMetre, designOf: p => designOf.get(p) ?? '?'});
  const readings: PlotReading[] = ff.plots.map((p, i) => {
    const pp = report.perPand.find((x: any) => x.pand === p.pandId || x.pand === p.pandId.slice(-6)) ?? report.perPand[i];
    const sp = measureStripPalette({rgb, width: info.width, height: info.height, x0: p.px[0], x1: p.px[1], pixelsPerMetre: ff.pixelsPerMetre, eavesM: p.eaves.useM});
    const pal = intents[i].palette, brick = (pal.wallMaterial ?? 'brick') !== 'stucco';
    return {pandId: p.pandId, design: designOf.get(p.pandId) ?? '?', stripRows: p.upperWindowRows ?? rows.plots[i].rows?.upper ?? null, stripCols: p.windowCols, modelUpper: fc[i].measured.bands.upper,
      ...(p.windowColWidthsM ? {stripColWidthsM: p.windowColWidthsM} : {}), ...(p.read?.colsSure ? {readCols: {cols: p.read.cols, wideCols: p.read.wideCols}} : {}), ...(drawnBaysOf(intents[i]) !== undefined ? {drawnBays: drawnBaysOf(intents[i])} : {}),
      stripEavesM: rowEaves.has(p.pandId) ? rowLine : p.eaves.useM, modelEavesM: pp.eavesM,
      // Round 2: the wall as the render actually draws it (facade-compare samples photo and render on the same wall
      // pixels) when it was read; the palette estimate drove nassau-145-152's patch x1.33 to olive walls the render
      // measured as too light. Falls back to the strip palette against the palette estimate.
      ...(fc[i].wallColour?.photo && fc[i].wallColour?.model && brick
        ? {stripWallLuma: lumaRgb(fc[i].wallColour.photo), drawnWallLuma: lumaRgb(fc[i].wallColour.model)}
        : {stripWallLuma: sp.wall && !sp.stucco && brick && sp.shares.wall >= 0.3 ? luma(sp.wall) : null,
          drawnWallLuma: brick ? drawnWallLuma({...pal, brick: swatch(pal.brick)}) : null})};
  });
  const colour = colourCheck(readings);
  // Plots drawn (budget.ts): each span on the model render, under the strip's cornice line, against its background (top-left pixel).
  const covers: (number | null)[] = await (async () => {
    const orthoPath = path.join(dir, 'review', 'model-ortho.png');
    if (!fs.existsSync(orthoPath)) return ff.plots.map(() => null);
    const o = await sharp(orthoPath).removeAlpha().raw().toBuffer({resolveWithObject: true}), orgb = new Uint8Array(o.data.buffer, o.data.byteOffset, o.data.length);
    const sx = o.info.width / ff.strip.width, sy = o.info.height / ff.strip.height, bg: [number, number, number] = [orgb[0], orgb[1], orgb[2]];
    return ff.plots.map(p => spanCover({rgb: orgb, width: o.info.width, channels: 3, x0: Math.round(p.px[0] * sx), x1: Math.round(p.px[1] * sx), y0: Math.round((ff.strip.height - p.eaves.useM * ff.pixelsPerMetre) * sy), y1: o.info.height, background: bg}));
  })();
  const gates = (report.gates ?? []).filter((g: any) => !g.pass), inter = (report.interference ?? []).filter((x: any) => !x.pass);
  const defects = await defectChecks({plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, eavesM: p.eaves.useM})), pixelsPerMetre: ff.pixelsPerMetre, stripImage: ff.strip.image, stripWidth: ff.strip.width, stripHeight: ff.strip.height,
    modelOrtho: path.join(dir, 'review', 'model-ortho.png'), perPand: report.perPand ?? [], intent});
  // Window size (David 2026-12-01): per plot front the strip's windows against the drawn ones, per design.
  const windows = frontReadings({rgb, width: info.width, height: info.height}, {spans: ff.plots.map(p => ({pandId: p.pandId, px: p.px})), ppm: ff.pixelsPerMetre,
    heightM: info.height / ff.pixelsPerMetre, fc, intent, designOf: p => designOf.get(p) ?? '?', measured: measuredSplits, preWar: p => isPreWar(ff.plots.find(x => x.pandId === p)?.builtYear)});
  const checks: CheckResult[] = [
    {id: 'compile-gates', pass: !gates.length && !inter.length, detail: gates.length || inter.length ? `${gates.map((g: any) => `${g.pand}/${g.id}`).join(', ')}${inter.length ? ` | interference ${inter.map((x: any) => `${x.left.slice(-6)}|${x.right.slice(-6)}`).join(', ')}` : ''}` : 'all compile gates and interference pass'},
    installAuditCheck(report.audit),
    ...openingChecks(readings), ...souterrainCheck(rows.designs, drawnSouterrains(intent, report, rows.plots)), colour, ...eavesChecks(readings), dormersOnRoofCheck(report.perPand ?? [], defects.dormersSeen),
    plotsDrawnCheck(ff.plots.map((p, i) => ({n: i + 1, pand: p.pandId, triangles: report.perPand.find((x: any) => x.pand === p.pandId)?.triangles ?? null, cover: covers[i]}))),
    ...defects.checks,
    ...windowSizeCheck(windows),
    ...(simplified.length ? [{id: 'budget-simplified', pass: true, detail: simplified.map(x => `${x.pand}: ${x.what}`).join('; ')}] : []),
    {id: 'wall-colour-photo', pass: true, detail: fc.map((f: any) => f.wallColour ? `${f.pand.slice(-6)} ${f.wallColour.pass ? 'ok' : f.wallColour.note}` : `${f.pand.slice(-6)} unread`).join('; ')},
  ];
  const walls = ff.plots.map((_, i) => { const w = fc[i]?.wallColour; return w?.photo && w?.model ? {photo: w.photo as number[], model: w.model as number[], pass: !!w.pass} : null; });
  const run: SelfCheckRun = {exposure: defects.exposure, walls, dir, sheet, overlay: path.join(dir, 'review', 'overlay.png'), modelOrtho: path.join(dir, 'review', 'model-ortho.png'), checks, colour, passed: checks.every(c => c.pass), report: {passed: report.passed, triangles: report.triangles, gates: gates.length}, readings, instancing: report.instancing, windows, rows};
  fs.writeFileSync(path.join(dir, 'self-check.json'), JSON.stringify({checks, readings, windows, rows, exposure: defects.exposure, instancing: report.instancing, ...(simplified.length ? {budgetSimplified: simplified} : {}), covers}, null, 1) + '\n');
  return run;
}

const DORMER_KEYS = ['dormers', 'dormerStyle', 'dormerSize', 'dormerAt', 'dormerBody', 'dormerSpacing', 'dormerCap'];
/**
 * The kit refuses a dormer whose roof face leaves the pand's surveyed footprint (a shallow or wedge-shaped plot;
 * blasius-74-110 pand 163439). That house is drawn without dormers: a typed house gets its own copy of its crown
 * variant minus the dormer fields, an own design loses them. Returns false when there was nothing to drop.
 */
export function dropDormers(intent: BlockFaceIntent, pandId: string): boolean {
  const h = (intent.houses as any[]).find(x => x.pandId === pandId);
  if (!h) return false;
  const strip = (c: Record<string, unknown>) => { const out = {...c}; let had = false; for (const k of DORMER_KEYS) if (k in out) { delete out[k]; had = true; } if (had) out.dormers = 0; return {out, had}; };
  if (h.design) { const {out, had} = strip(h.design.fronts[0]); if (had) h.design.fronts[0] = out; return had; }
  const t = ((intent as any).types as any[] | undefined)?.find(x => x.id === h.type?.type);
  if (!t) return false;
  const name = h.type.crown ?? Object.keys(t.crowns)[0], {out, had} = strip(t.crowns[name]);
  if (!had || out.dormers === undefined) return false;
  if (!out.dormers) delete out.dormers;
  t.crowns[`${name}-no-dormers`] = out;
  h.type = {...h.type, crown: `${name}-no-dormers`};
  return true;
}
