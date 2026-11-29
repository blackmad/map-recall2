/**
 * Lean face pipeline, stage 5 (self-check) I/O: compile the candidate intent (scripts/block-face/compile.ts, never
 * --install) into artifacts/lean-faces/<face>/<round>/, draw the strip sheet (review.ts) there, and run the numeric gates
 * (src/canalRecall/blockFace/lean/selfCheck.ts).
 */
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
import {colourCheck, eavesChecks, openingChecks, type CheckResult, type PlotReading} from '../../../src/canalRecall/blockFace/lean/selfCheck.ts';
import type {FaceFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';
import {LEAN_OUT} from './facts.ts';

const lumaRgb = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const luma = (h: string) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };

export interface SelfCheckRun { /** Per plot, the wall as photographed and as rendered on the same pixels (facade-compare), when read. */ walls: ({photo: number[]; model: number[]; pass: boolean} | null)[]; dir: string; sheet: string; overlay: string; modelOrtho: string; checks: CheckResult[]; colour: ReturnType<typeof colourCheck>; passed: boolean; report: any; readings: PlotReading[]; instancing: any }

export async function selfCheck(ff: FaceFacts, intent: BlockFaceIntent, designOf: Map<string, string>, round: string, rowEaves: Set<string> = new Set()): Promise<SelfCheckRun> {
  // A plot the author marked `eaves: row` is held to the face's row line (continuity.ts), not its skyline shoulders.
  const rowLine = rowLineOf(ff.plots);
  const dir = path.resolve(LEAN_OUT, ff.face, round);
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
  // A measured line under the pand's 3DBAG shell is refused by the kit ("Shell top exceeds observed frontage body");
  // that pand falls back to 3DBAG eaves (logged in the intent's continuity evidence), and the face recompiles.
  let report: any;
  for (let tries = 0; ; tries++) {
    try { ({report} = await compileFace(ff.face, {intent, outDir: dir})); break; }
    catch (e) {
      const dm = /^(\d{16}): Dormer escapes surveyed footprint/.exec((e as Error).message);
      if (dm && tries <= 8 && dropDormers(intent, dm[1])) {
        console.log(`  ${dm[1].slice(-6)}: dormer escapes the surveyed footprint; drawn without dormers`);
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
  const {sheet, fc} = await reviewFace(ff.face, path.join(dir, 'chunk.glb'), `lean ${round}`, {intent, stageDir: dir, stripImage: ff.strip.image});
  const {data, info} = await sharp(ff.strip.image).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const rgb = new Uint8Array(data.buffer, data.byteOffset, data.length);
  const intents = houseIntents(intent);
  const readings: PlotReading[] = ff.plots.map((p, i) => {
    const pp = report.perPand.find((x: any) => x.pand === p.pandId || x.pand === p.pandId.slice(-6)) ?? report.perPand[i];
    const sp = measureStripPalette({rgb, width: info.width, height: info.height, x0: p.px[0], x1: p.px[1], pixelsPerMetre: ff.pixelsPerMetre, eavesM: p.eaves.useM});
    const pal = intents[i].palette, brick = (pal.wallMaterial ?? 'brick') !== 'stucco';
    return {pandId: p.pandId, design: designOf.get(p.pandId) ?? '?', stripRows: p.upperWindowRows, stripCols: p.windowCols, modelUpper: fc[i].measured.bands.upper,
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
  const gates = (report.gates ?? []).filter((g: any) => !g.pass), inter = (report.interference ?? []).filter((x: any) => !x.pass);
  const checks: CheckResult[] = [
    {id: 'compile-gates', pass: !gates.length && !inter.length, detail: gates.length || inter.length ? `${gates.map((g: any) => `${g.pand}/${g.id}`).join(', ')}${inter.length ? ` | interference ${inter.map((x: any) => `${x.left.slice(-6)}|${x.right.slice(-6)}`).join(', ')}` : ''}` : 'all compile gates and interference pass'},
    ...openingChecks(readings), colour, ...eavesChecks(readings),
    {id: 'wall-colour-photo', pass: true, detail: fc.map((f: any) => f.wallColour ? `${f.pand.slice(-6)} ${f.wallColour.pass ? 'ok' : f.wallColour.note}` : `${f.pand.slice(-6)} unread`).join('; ')},
  ];
  const walls = ff.plots.map((_, i) => { const w = fc[i]?.wallColour; return w?.photo && w?.model ? {photo: w.photo as number[], model: w.model as number[], pass: !!w.pass} : null; });
  const run: SelfCheckRun = {walls, dir, sheet, overlay: path.join(dir, 'review', 'overlay.png'), modelOrtho: path.join(dir, 'review', 'model-ortho.png'), checks, colour, passed: checks.every(c => c.pass), report: {passed: report.passed, triangles: report.triangles, gates: gates.length}, readings, instancing: report.instancing};
  fs.writeFileSync(path.join(dir, 'self-check.json'), JSON.stringify({checks, readings, instancing: report.instancing}, null, 1) + '\n');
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
