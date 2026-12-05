/**
 * Window-grid audit over the installed landmark GLBs (src/canalRecall/landmarks/windowGridAudit.ts): per model the share of
 * panes that are stickers (proud of or flush with their wall, no reveal) and the share off their facade's column grid,
 * ranked by the combined score. Report only; not wired into check:canal.
 *
 *   node --import tsx scripts/landmarks/window-grid-audit.ts [--only=<id,...>] [--json=<file>] [--md=<file>] [--top=30]
 */
import fs from 'node:fs';
import path from 'node:path';
import {measureWindowGrid, type WindowGridReport} from '../../src/canalRecall/landmarks/windowGridAudit';
import {loadMaterialSoup} from './material-soup';

const ROOT = path.resolve(import.meta.dirname, '../..');
const MODELS = path.join(ROOT, 'public/canal-drive/models');
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
/** Fewest merged panes for a model to be ranked. */
const MIN_PANES = 12;

export type Row = {id: string} & Omit<WindowGridReport, 'runs'> & {facades: number; worstFacade?: {panes: number; offGrid: number; pitch: number; normal: [number, number]}};

export function band(score: number): string {
  return score < 0.15 ? 'A good (<0.15)' : score < 0.35 ? 'B fair (0.15-0.35)' : score < 0.55 ? 'C poor (0.35-0.55)' : 'D bad (>=0.55)';
}

async function main() {
  const only = arg('only')?.split(',');
  const files = fs.readdirSync(MODELS).filter(f => f.endsWith('.glb') && !/\.lod\d\.glb$/.test(f)).filter(f => !only || only.includes(f.replace(/\.glb$/, ''))).sort();
  const rows: Row[] = [], skipped: string[] = [];
  for (const f of files) {
    const id = f.replace(/\.glb$/, '');
    try {
      const r = measureWindowGrid(await loadMaterialSoup(path.join(MODELS, f)));
      const {runs, ...rest} = r;
      const worst = runs.filter(x => x.offGrid !== undefined && x.panes.length >= 8).sort((a, b) => b.offGrid! * b.panes.length - a.offGrid! * a.panes.length)[0];
      rows.push({id, ...rest, facades: runs.length, ...(worst ? {worstFacade: {panes: worst.panes.length, offGrid: worst.offGrid!, pitch: worst.pitch!, normal: worst.normal}} : {})});
    } catch (e) { skipped.push(`${id}: ${(e as Error).message}`); }
  }
  const ranked = rows.filter(r => r.panes >= MIN_PANES).sort((a, b) => b.score - a.score || b.offGrid - a.offGrid);
  const jsonOut = arg('json'); if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({generated: new Date().toISOString(), rows}, null, 1));
  const top = Number(arg('top') ?? 30);
  const bands = new Map<string, number>();
  for (const r of ranked) bands.set(band(r.score), (bands.get(band(r.score)) ?? 0) + 1);
  const f2 = (x: number) => x.toFixed(2);
  const lines = [
    `| # | model | panes | stickers | off-grid | drift/pitch | reveal median (m) | score |`, `|---|---|---:|---:|---:|---:|---:|---:|`,
    ...ranked.slice(0, top).map((r, i) => `| ${i + 1} | ${r.id} | ${r.panes} | ${f2(r.stickerFrac)} | ${f2(r.offGrid)} | ${f2(r.driftFrac)} | ${r.revealMedian.toFixed(3)} | ${f2(r.score)} |`)];
  const md = arg('md');
  const summary = {models: files.length, measured: rows.length, ranked: ranked.length, noPanes: rows.filter(r => r.panes === 0).length,
    bands: Object.fromEntries([...bands].sort()), stickerModels: ranked.filter(r => r.stickerFrac >= 0.5).length, offGridModels: ranked.filter(r => r.offGrid >= 0.2).length};
  if (md) fs.writeFileSync(md, `${lines.join('\n')}\n`);
  console.log(JSON.stringify(summary, null, 1));
  console.log(lines.join('\n'));
  if (skipped.length) console.log(`skipped:\n${skipped.join('\n')}`);
}

if (import.meta.main ?? process.argv[1]?.endsWith('window-grid-audit.ts')) main();
