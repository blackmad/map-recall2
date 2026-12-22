// Levels for the water no AGV peilgebied covers, read from the relief beside it (src/canalRecall/elevation/bankLevels.ts
// says why and how). Runs on a water-levels.json made by build-polder-levels.ts:
//
//   npx tsx scripts/own-ground/settle-bank-levels.ts [--in=<water-levels.json>]     # ~1 min; writes the staging copy + report
//   cp artifacts/own-ground/staging/polder-levels-v1/water-levels.json public/data/extracts/amsterdam/elevation-v1/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { levelsFromBanks, percentile, type BankedWater } from '../../src/canalRecall/elevation/bankLevels.ts';
import type { ElevationIndex, WaterCell } from '../../src/canalRecall/elevation/elevationData.ts';

const ROOT = 'public/data/extracts/amsterdam', OUT = 'artifacts/own-ground/staging/polder-levels-v1';
/** Bank sample: this far outside the shore, one per BANK_STEP_M. */
const BANK_OUT_M = 2.5, BANK_STEP_M = 10;

interface Levels { defaultNap: number; cells: Record<string, { p: number | number[]; s: number | number[] }>; [k: string]: unknown }
const input = process.argv.find(a => a.startsWith('--in='))?.slice(5) ?? `${ROOT}/elevation-v1/water-levels.json`;
const levels: Levels = JSON.parse(readFileSync(input, 'utf8'));
const el: ElevationIndex = JSON.parse(readFileSync(`${ROOT}/elevation-v1/index.json`, 'utf8'));
const q = el.quantization.xy, S = el.cellSizeM, edge = S / q;

const newStore = async (): Promise<GroundStore> => {
  const store = new GroundStore(async p => { const b = readFileSync(`${ROOT}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); });
  await store.init();
  return store;
};

const waters: BankedWater[] = [], ids: { cell: string; k: number }[] = [], cells = new Map<string, WaterCell>();
const touching: [number, number][] = [], vertexOwner = new Map<string, number>();
let store = await newStore(), loaded = 0;
for (const [cx, cy] of el.cells) {
  const key = `${cx}_${cy}`, cell: WaterCell = JSON.parse(readFileSync(`${ROOT}/elevation-v1/cells/${key}.json`, 'utf8'));
  cells.set(key, cell);
  if (!cell.water.length) continue;
  if (++loaded % 25 === 0) store = await newStore(); // the relief of the cells behind us
  const ox = cx * S, oy = cy * S, p = levels.cells[key].p, datum = store.relief.sceneDatumNAP;
  await store.ensureRelief([ox - 20, oy - 20, ox + S + 20, oy + S + 20]);
  cell.water.forEach((poly, k) => {
    const banks: number[] = [], id = waters.length;
    poly.forEach((r, hole) => {
      const n = r.length / 2;
      let area = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; }
      const out = (area > 0 ? 1 : -1) * (hole ? -1 : 1);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x0 = r[2 * i], y0 = r[2 * i + 1], dx = r[2 * j] - x0, dy = r[2 * j + 1] - y0, len = Math.hypot(dx, dy) * q;
        // Polygons that meet share a vertex to within half a metre (the four half-shifted 1 m grids).
        for (const [a, b] of [[0, 0], [5, 0], [0, 5], [5, 5]]) {
          const v = `${a}${b}:${Math.floor((cx * edge + x0 + a) / 10)}:${Math.floor((cy * edge + y0 + b) / 10)}`, o = vertexOwner.get(v);
          if (o === undefined) vertexOwner.set(v, id); else if (o !== id) touching.push([o, id]);
        }
        if (len < 0.5 || (!dx && (x0 === 0 || x0 === edge)) || (!dy && (y0 === 0 || y0 === edge))) continue; // a cell cut is no bank
        for (let s = Math.min(len / 2, BANK_STEP_M / 2); s < len; s += BANK_STEP_M) {
          const z = store.surface.relief(ox + (x0 + dx * s / len) * q + dy * q / len * out * BANK_OUT_M, oy + (y0 + dy * s / len) * q - dx * q / len * out * BANK_OUT_M);
          if (Number.isFinite(z) && z !== 0) banks.push(z + datum); // 0: no relief tile there
        }
      }
    });
    waters.push({ nap: typeof p === 'number' ? p : p[k] ?? levels.defaultNap, banks }); ids.push({ cell: key, k });
  });
}

const settled = levelsFromBanks(waters, touching, levels.defaultNap);
const perCell = new Map<string, number[]>();
settled.forEach((v, i) => { const { cell, k } = ids[i]; (perCell.get(cell) ?? perCell.set(cell, []).get(cell)!)[k] = v; });
const uniform = (a: number[]): number | number[] => a.length && a.every(v => v === a[0]) ? a[0] : a;
let shoresChanged = 0;
for (const [key, p] of perCell) {
  const cell = cells.get(key)!, old = levels.cells[key].s;
  const inside = (k: number, x: number, y: number): boolean => {
    let c = false;
    for (const r of cell.water[k]) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
    return c;
  };
  const s = cell.shore.map((line, i) => {
    const was = typeof old === 'number' ? old : old[i] ?? levels.defaultNap;
    if (was !== levels.defaultNap) return was;
    // Water on the left of travel: the polygon 0.8 m left of a segment (a few tried, a sliver can miss one).
    for (let m = 0; m + 3 < line.length; m += 2) {
      const dx = line[m + 2] - line[m], dy = line[m + 3] - line[m + 1], len = Math.hypot(dx, dy) || 1;
      const x = line[m] + dx / 2 - dy / len * 0.8 / q, y = line[m + 1] + dy / 2 + dx / len * 0.8 / q;
      const k = cell.water.findIndex((_, w) => inside(w, x, y));
      if (k >= 0) { if (p[k] !== was) shoresChanged++; return p[k]; }
    }
    return was;
  });
  levels.cells[key] = { p: uniform(p), s: uniform(s) };
}
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/water-levels.json`, JSON.stringify(levels));
const over = (nap: (i: number) => number) => waters.filter((w, i) => w.banks.length && percentile(w.banks, 0.5) < nap(i)).length;
console.log(JSON.stringify({ polygons: waters.length, lowered: settled.filter((v, i) => v !== waters[i].nap).length, shoresChanged, aboveHalfTheirBanks: { before: over(i => waters[i].nap), after: over(i => settled[i]) }, steps: touching.filter(([a, b]) => Math.abs(settled[a] - settled[b]) > 0.3).length, touching: touching.length }));
