// Citywide check: canopies and sign bands that step between neighbouring houses (src/canalRecall/ownGround/rowSteps.ts).
//
//   npm run check:row-steps                        # the count against steps.json; exit 1 when it rises, or can be lowered
//   npm run check:row-steps -- --list              # every step found
//   npm run check:row-steps -- --own-bases         # as it was before rows shared a level (rowLevels.ts)
//   npm run check:row-steps -- --write             # lower `max` to today's count
//
// Canopies: the top edge measured on the triangles of every installed street row, at the base the game gives each house.
// Sign bands, and the undersides of canopies: the live shops' places (retail-bays.json) at the base of their model. Undersides
// are how a hand-built block's canopy is held against the row beside it.
// steps.json: `max` may only fall. A real step goes in `real` with the pands and what shows it, and is not counted.
import fs from 'node:fs';
import path from 'node:path';
import { loadGlb } from '../../src/canalRecall/glbRaster/load.ts';
import { toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { modelBaseOf, modelRise } from '../../src/canalRecall/ownGround/modelBases.ts';
import { levelRing } from '../../src/canalRecall/ownGround/rowLevels.ts';
import { canopyEdges, rowSteps, type LineRun, type RowStep, type StepPrimitive } from '../../src/canalRecall/ownGround/rowSteps.ts';
import { LANDMARK_BASE_HALF_M, type RetailBaysExtract } from '../../src/canalRecall/retailBays/types.ts';
import { groundFace, openGround, readChunks } from './build.ts';

export interface StepLedger { max: number; real: { pands: [string, string]; evidence: string }[] }
export const LEDGER = 'scripts/row-levels/steps.json';
const key = (pands: readonly string[]) => [...pands].sort().join('|');

/** Every canopy and sign-band run the game draws; `levelled` false gives each house its own base. */
export async function streetLines(root: string, { levelled = true, only }: { levelled?: boolean; only?: (model: string) => boolean } = {}): Promise<LineRun[]> {
  const store = await openGround(root), runs: LineRun[] = [], baseOfPand = new Map<string, number>();
  for (const c of readChunks(root)) {
    if (only && !only(c.id)) continue;
    const g = await groundFace(store, c), base = g.rings.map((r, i) => levelled ? g.baseOf(levelRing(r) as [number, number][]) : g.bases[i]);
    g.pands.forEach((p, i) => baseOfPand.set(`${c.id}|${p}`, base[i]));
    const glb = await loadGlb(fs.readFileSync(path.join(root, 'public/canal-drive', c.modelUrl.replace(/\?.*$/, ''))));
    const primitives = glb.primitives.filter(p => p.extras?.pandRanges).map(p => ({ positions: p.positions, indices: p.indices, pandRanges: p.extras!.pandRanges as StepPrimitive['pandRanges'] }));
    const t = c.instance.northOffsetDegrees * Math.PI / 180, [ax, ay] = toLocal(c.instance.anchor[0], c.instance.anchor[1]);
    canopyEdges(primitives, g.fronts).forEach((e, i) => {
      if (!e) return;
      const z = g.fronts[i].z, at = (x: number): [number, number] => [ax + x * Math.cos(t) - z * Math.sin(t), ay - x * Math.sin(t) - z * Math.cos(t)];
      runs.push({ pand: g.pands[i], model: c.id, line: 'canopy', a: at(e.x0), b: at(e.x1), za: base[i] + e.top0, zb: base[i] + e.top1 });
    });
  }
  const bays = JSON.parse(fs.readFileSync(path.join(root, 'public/data/extracts/amsterdam/retail-bays.json'), 'utf8')) as RetailBaysExtract;
  for (const [pand, list] of Object.entries(bays.bays)) for (const b of list) {
    if (only && !only(b.model)) continue;
    const anchor = bays.anchors?.[b.model], a = toLocal(b.a[0], b.a[1]) as [number, number], e = toLocal(b.b[0], b.b[1]) as [number, number];
    let base = baseOfPand.get(`${b.model}|${pand}`);
    if (base === undefined && anchor) {
      const [x, y] = toLocal(anchor[0], anchor[1]), h = LANDMARK_BASE_HALF_M;
      await store.ensureRelief([x - 10, y - 10, x + 10, y + 10] as never);
      base = Math.min(...[-h, 0, h].flatMap(dx => [-h, 0, h].map(dy => store.surface.ground(x + dx, y + dy)))) + modelRise(modelBaseOf(b.model));
    }
    if (base === undefined) continue;
    const push = (line: LineRun['line'], y: number) => runs.push({ pand, model: b.model, line, a, b: e, za: base! + y, zb: base! + y });
    if (b.signs?.main) push('sign band', b.signs.main.y0);
    // A row's mesh gives the top of its canopy, a hand-built block only states the underside: compare undersides where they meet.
    if (b.canopySoffitM !== undefined) push('canopy soffit', b.canopySoffitM);
  }
  return runs;
}

/** The steps that count: not the ones a photo or the survey shows. `stale`: ledger entries that no longer step. */
export function judge(steps: readonly RowStep[], ledger: StepLedger): { open: RowStep[]; stale: string[] } {
  const real = new Set(ledger.real.map(r => key(r.pands))), seen = new Set(steps.map(s => key(s.pands)));
  return { open: steps.filter(s => !real.has(key(s.pands))), stale: [...real].filter(k => !seen.has(k)) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = path.resolve(import.meta.dirname, '../..'), has = (f: string) => process.argv.includes(f);
  const ledger = JSON.parse(fs.readFileSync(path.join(root, LEDGER), 'utf8')) as StepLedger;
  const runs = await streetLines(root, { levelled: !has('--own-bases') }), { pairs, steps } = rowSteps(runs), { open, stale } = judge(steps, ledger);
  if (has('--list')) for (const s of [...open].sort((a, b) => Math.abs(b.stepM) - Math.abs(a.stepM))) console.log(`${s.stepM > 0 ? '+' : ''}${s.stepM.toFixed(2)} m  ${s.line}  ${s.models[0]} ${s.pands[0]} -> ${s.models[1] === s.models[0] ? '' : `${s.models[1]} `}${s.pands[1]}`);
  console.log(`row steps: ${open.length} of ${pairs} meeting pairs (${runs.filter(r => r.line === 'canopy').length} canopies, ${runs.filter(r => r.line === 'sign band').length} sign bands); allowed ${ledger.max}, ${ledger.real.length} marked real`);
  if (!has('--own-bases')) {
    for (const k of stale) console.error(`steps.json: ${k} no longer steps; remove it from \`real\``);
    if (has('--write') && open.length < ledger.max) fs.writeFileSync(path.join(root, LEDGER), `${JSON.stringify({ ...ledger, max: open.length }, null, 2)}\n`);
    else if (open.length > ledger.max) console.error('more canopies or sign bands step than before: put the houses on one level (continuity.canopy / continuity.level, then scripts/row-levels/build.ts --write), or mark a real step in steps.json (--list names them)');
    else if (open.length < ledger.max) console.error(`fewer steps than allowed: lower the number with --write`);
    if (stale.length || (open.length !== ledger.max && !has('--write'))) process.exitCode = 1;
  }
}
