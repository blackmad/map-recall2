/**
 * A shop with several bays in a hand-made building must read as one shop (David 2026-12-22: "the bays don't look
 * continuous"): one door, one trade, one room running on behind the piers. This counts, over every open bay in the city,
 * where neighbouring bays of one business do not.
 *   node --import tsx scripts/retail-bays/one-shop-census.ts [--list]
 * src/canalRecall/retailBays/oneShop.test.ts holds the counts, which may only fall.
 */
import fs from 'node:fs';
import { bayFronts, type BayFrontIn, type BayPiece } from '../../src/canalRecall/retailBays/mesh.ts';
import type { RetailBaysExtract } from '../../src/canalRecall/retailBays/types.ts';
import { BAY_MERGE_GAP_M, BAY_STEP_M } from '../../src/canalRecall/roomKit/slots.ts';

type Shops = { templates: string[]; buildings: Record<string, [number, number, number, string?]>; units?: Record<string, Array<[number, number, number, number, number, string?]>> };
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(`public/data/extracts/amsterdam/${f}.json`, 'utf8')) as T;

/** The bays of one business on one wall line, left to right, with the wall between each and the next (m). */
export type ShopRun = { pand: string; model: string; shop: string; word: string; bays: number; gaps: number[]; doors: number; /** The shop each bay's room is furnished for: one name. */ names: string[] };
export function shopRuns(): ShopRun[] {
  const bays = read<RetailBaysExtract>('retail-bays'), x = read<Shops>('shop-templates'), out: ShopRun[] = [];
  for (const [pand, list] of Object.entries(bays.bays)) {
    const id = `NL.IMBAG.Pand.${pand}`, b = x.buildings[id]; if (!b) continue;
    const units = x.units?.[id]?.map(u => ({ template: x.templates[u[0]], s: [u[1], u[2], u[3], u[4]] as [number, number, number, number], ...(u[5] ? { word: u[5] } : {}) }));
    const front: BayFrontIn = { template: x.templates[b[0]], at: [b[1], b[2]], ...(b[3] ? { word: b[3] } : {}), ...(units ? { units } : {}) };
    const lines = new Map<string, BayPiece[]>();
    for (const p of bayFronts(list, front, { lng: b[1], lat: b[2] })) {
      const { x0, y0, nx, ny } = p.edge, off = x0 * nx + y0 * ny, dir = [nx.toFixed(1), ny.toFixed(1)].join('|');
      // Set-back entrances between the windows are the same front (roomKit/slots.ts BAY_STEP_M).
      const k = [...lines].find(([key, l]) => key.startsWith(`${dir}|`) && l.every(q => Math.abs(q.edge.x0 * q.edge.nx + q.edge.y0 * q.edge.ny - off) <= BAY_STEP_M))?.[0] ?? `${dir}|${off.toFixed(2)}`;
      (lines.get(k) ?? lines.set(k, []).get(k)!).push(p);
    }
    for (const line of lines.values()) {
      const e = line[0].edge, ux = -e.ny, uy = e.nx, at = (px: number, py: number): number => (px - e.x0) * ux + (py - e.y0) * uy;
      const row = line.map(p => { const s = [at(p.edge.x0, p.edge.y0), at(p.edge.x1, p.edge.y1)].sort((m, n) => m - n); return { p, a: s[0], b: s[1] }; }).sort((m, n) => m.a - n.a);
      for (let i = 0; i < row.length;) {
        let j = i + 1; while (j < row.length && row[j].p.shop === row[i].p.shop) j++;
        const run = row.slice(i, j); i = j;
        if (run.length < 2 || run[0].p.shop === 'vacant' || run[0].p.shop === 'legacy') continue;
        out.push({ pand, model: list[0].model, shop: run[0].p.shop, word: String(run.map(r => r.p.front.word).find(Boolean) ?? run[0].p.front.template), bays: run.length, gaps: run.slice(1).map((r, k) => r.a - run[k].b), doors: run.filter(r => r.p.front.bayWindow === undefined && !r.p.front.noDoor).length, names: [...new Set(run.map(r => String(r.p.front.shopWord ?? r.p.front.word ?? r.p.front.template)))] });
      }
    }
  }
  return out;
}

/** Over the city: shops with several bays, those with more than one door, with a room cut in two, with windows that don't know their shop. */
export function oneShopCounts(runs: readonly ShopRun[]): { shops: number; bays: number; moreThanOneDoor: number; roomSplit: number; strangers: number } {
  return { shops: runs.length, bays: runs.reduce((n, r) => n + r.bays, 0), moreThanOneDoor: runs.filter(r => r.doors > 1).length, roomSplit: runs.filter(r => r.gaps.some(g => g > BAY_MERGE_GAP_M)).length, strangers: runs.filter(r => r.names.length > 1).length };
}

if (process.argv[1]?.endsWith('one-shop-census.ts')) {
  const runs = shopRuns(), c = oneShopCounts(runs);
  console.log(`${c.shops} shops have two or more bays side by side (${c.bays} bays); ${c.moreThanOneDoor} draw more than one door; ${c.roomSplit} have a room cut in two by a wide pier; ${c.strangers} have a window that does not know its shop.`);
  if (process.argv.includes('--list')) for (const r of runs) console.log(r.pand, r.model, r.word, `${r.bays} bays, ${r.doors} doors, piers ${r.gaps.map(g => g.toFixed(1)).join(' ')}`);
}
