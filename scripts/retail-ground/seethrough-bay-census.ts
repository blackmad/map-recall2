/**
 * Census of see-through shop bays across Amsterdam (David's 18 Dec ride notes 8caeed2e Kinki/Sleutelkoning,
 * 75698eb8 L'Origine: "look systemically").
 *
 * Checks every shop pand on the requested z14 tiles for four systemic see-through failure modes:
 *   1. `cellRooms-zero-retail`: walls chunk emits `:cellpane` cuts, but `cellRooms` mode produces 0 room tris
 *      because `retail.tris.length === 0` when the template front has no 3D rooms (threeBuildingMesh.ts:1853).
 *   2. `cellRooms-span-mismatch`: walls chunk cuts `:cellpane` glass spans (built with the full tile's features),
 *      but `cellRooms` mode (built with the z20 tile's shop-only subset, as threeBuildingsBrowser.ts withRoomGroups
 *      does) produces fewer/shorter cell-room back walls, leaving part of the cut hole open onto the next street
 *      (exact cause of 8caeed2e between Kinki and Sleutelkoning).
 *   3. `rooms-missing`: walls chunk emits `:pane` (template room cuts), but `rooms` mode emits 0 triangles.
 *   4. `retailBays-empty`: custom-model open bay (`retailBays`) produces 0 triangles in `walls` mode.
 *
 * Usage:
 *   node --import tsx scripts/retail-ground/seethrough-bay-census.ts [--tiles=8414/5383,8414/5384,...]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.ts';
import { shellProfiles, shellStreets } from '../world/shellBake.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { cellRoomTilesOfFeature } from '../../src/canalRecall/shopCellRooms.ts';
import { specRoomsOn } from '../../src/canalRecall/specRooms.ts';

// Memo for the browser-math sin/cos installed above: about a quarter of the runtime is these two functions
// recomputing the same angles over and over, and a Map keyed by the input double hands back the identical double
// (SameValueZero), so results stay bit-for-bit the same; x === 0 bypasses the memo because 0 and -0 share a key.
// The rest of the time is inside buildFeatureChunk itself.
const sinMemo = new Map<number, number>();
const cosMemo = new Map<number, number>();
const rawSin = Math.sin;
const rawCos = Math.cos;
Math.sin = (x: number): number => {
  if (x === 0) return rawSin(x);
  let v = sinMemo.get(x);
  if (v === undefined) {
    v = rawSin(x);
    sinMemo.set(x, v);
    if (sinMemo.size > 1_000_000) sinMemo.clear();
  }
  return v;
};
Math.cos = (x: number): number => {
  if (x === 0) return rawCos(x);
  let v = cosMemo.get(x);
  if (v === undefined) {
    v = rawCos(x);
    cosMemo.set(x, v);
    if (cosMemo.size > 1_000_000) cosMemo.clear();
  }
  return v;
};

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const DEFAULT_TILES = ['8414/5383', '8414/5384', '8413/5384', '8415/5384', '8414/5385', '8413/5385', '8415/5383', '8415/5385'];
const tiles = arg('tiles')?.split(',').filter(Boolean) ?? DEFAULT_TILES;

const chain = gameChain();

type Issue = { kind: string; tile: string; id: string; detail: string };
const issues: Issue[] = [];
let totalShopPands = 0;
let totalCellPanePands = 0;
let totalPanePands = 0;
let totalBayPands = 0;

for (const tile of tiles) {
  sinMemo.clear();
  cosMemo.clear();
  const rows = await loadTile(tile, chain);
  const features = rows.map(r => r.styled) as Feature[];
  const streets = shellStreets(ROOT, features);
  const profiles = shellProfiles(ROOT);

  // 1. Build walls chunk (exact same feature list as z14/z16 walls chunk)
  const walls: any = buildFeatureChunk(features, 'photo', 'walls', streets, profiles, features);

  // Index walls ranges by pand id
  const paneCount = new Map<string, number>();
  const cellPaneByPand = new Map<string, Map<string, number>>();
  const bayCount = new Map<string, number>();
  for (const r of walls.ranges as Array<{ id: string; start: number; count: number }>) {
    if (r.id.endsWith(':pane')) {
      const id = r.id.slice(0, -5);
      paneCount.set(id, (paneCount.get(id) ?? 0) + r.count);
    } else if (r.id.includes(':cellpane@')) {
      const [id, ctile] = r.id.split(':cellpane@');
      const m = cellPaneByPand.get(id) ?? new Map<string, number>();
      m.set(ctile, (m.get(ctile) ?? 0) + r.count);
      cellPaneByPand.set(id, m);
    } else if (r.id.endsWith(':bay')) {
      const id = r.id.slice(0, -4);
      bayCount.set(id, (bayCount.get(id) ?? 0) + r.count);
    }
  }

  const shopFeatures = features.filter(f => {
    const p = f.properties as any;
    return !!(p.shopTemplate || (p.frontGlass && specRoomsOn()));
  });
  totalShopPands += shopFeatures.length;
  totalPanePands += paneCount.size;
  totalCellPanePands += cellPaneByPand.size;

  // Check retailBays-empty
  for (const f of features) {
    const p = f.properties as any;
    if (Array.isArray(p.retailBays) && p.retailBays.some((b: any) => b.mode === 'open')) {
      totalBayPands++;
      const id = String(p.id);
      if ((bayCount.get(id) ?? 0) === 0) {
        issues.push({ kind: 'retailBays-empty', tile, id, detail: `openBays=${p.retailBays.length} bayIndices=0` });
      }
    }
  }

  // 2. Build rooms chunk (shop-only features, as withRoomGroups does)
  const rooms: any = buildFeatureChunk(shopFeatures, 'photo', 'rooms', streets, profiles, features);
  const roomIdx = new Map<string, number>();
  for (const r of rooms.ranges as Array<{ id: string; count: number }>) {
    roomIdx.set(r.id, (roomIdx.get(r.id) ?? 0) + r.count);
  }
  for (const [id, pCnt] of paneCount) {
    if ((roomIdx.get(id) ?? 0) === 0) {
      issues.push({ kind: 'rooms-missing', tile, id, detail: `walls :pane=${pCnt} rooms=0` });
    }
  }

  // 3. Build cellRooms chunk PER z20 cellTile with the exact shop-only subset that withRoomGroups passes!
  const byCellTile = new Map<string, Feature[]>();
  for (const f of shopFeatures) {
    for (const ck of cellRoomTilesOfFeature(f)) {
      const l = byCellTile.get(ck);
      if (l) l.push(f); else byCellTile.set(ck, [f]);
    }
  }

  const featBox = (f: Feature): [number, number, number, number] | null => {
    const g: any = f.geometry;
    const ring = g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
    if (!ring?.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of ring) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  };
  const boxes = features.map(f => ({ f, b: featBox(f) })).filter((x): x is { f: Feature; b: [number, number, number, number] } => !!x.b);

  const cellRoomIdxByPandTile = new Map<string, number>();
  for (const [ctile, list] of byCellTile) {
    // Only build cellTiles that actually have at least one :cellpane in walls
    const hasPane = list.some(f => cellPaneByPand.get(String((f.properties as any).id))?.has(ctile));
    if (!hasPane) continue;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const f of list) { const b = featBox(f); if (b) { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); } }
    const padX = 0.0008, padY = 0.0005;
    const ctx = boxes.filter(o => o.b[2] >= x0 - padX && o.b[0] <= x1 + padX && o.b[3] >= y0 - padY && o.b[1] <= y1 + padY).map(o => o.f);
    const cr: any = buildFeatureChunk(list, 'photo', 'cellRooms', streets, profiles, ctx, { cellTile: ctile });
    for (const r of cr.ranges as Array<{ id: string; count: number }>) {
      cellRoomIdxByPandTile.set(`${r.id}@${ctile}`, (cellRoomIdxByPandTile.get(`${r.id}@${ctile}`) ?? 0) + r.count);
    }
  }

  // Also compare full-feature cellRooms vs shop-subset cellRooms for any pand with :cellpane
  const crFull: any = buildFeatureChunk(features, 'photo', 'cellRooms', streets, profiles, features);
  const fullCellIdx = new Map<string, number>();
  for (const r of crFull.ranges as Array<{ id: string; count: number }>) {
    fullCellIdx.set(r.id, (fullCellIdx.get(r.id) ?? 0) + r.count);
  }

  for (const [id, tileMap] of cellPaneByPand) {
    let subsetTotal = 0;
    const missingTiles: string[] = [];
    for (const [ctile, pCnt] of tileMap) {
      const crCnt = cellRoomIdxByPandTile.get(`${id}@${ctile}`) ?? 0;
      subsetTotal += crCnt;
      if (crCnt === 0) missingTiles.push(`${ctile}(pane=${pCnt})`);
    }
    const fullTotal = fullCellIdx.get(id) ?? 0;
    if (missingTiles.length && fullTotal === 0) {
      issues.push({ kind: 'cellRooms-zero-retail', tile, id, detail: `missing=${missingTiles.join(',')} fullCellRooms=0` });
    } else if (missingTiles.length) {
      issues.push({ kind: 'cellRooms-subset-missing', tile, id, detail: `missing=${missingTiles.join(',')} fullCellRooms=${fullTotal}` });
    } else if (fullTotal > 0 && subsetTotal < fullTotal * 0.85) {
      issues.push({ kind: 'cellRooms-span-mismatch', tile, id, detail: `subsetCellRooms=${subsetTotal} < fullCellRooms=${fullTotal}` });
    }
  }
  console.log(`tile ${tile}: shops=${shopFeatures.length} pane=${paneCount.size} cellPane=${cellPaneByPand.size} issuesSoFar=${issues.length}`);
}

const byKind = new Map<string, Issue[]>();
for (const i of issues) { const l = byKind.get(i.kind) ?? []; l.push(i); byKind.set(i.kind, l); }
console.log(`\n=== SEE-THROUGH BAY CENSUS (${tiles.length} tiles, ${totalShopPands} shop pands, ${totalPanePands} pane pands, ${totalCellPanePands} cellPane pands, ${totalBayPands} open-bay pands) ===`);
for (const [kind, list] of byKind) {
  console.log(`\n${kind}: ${list.length}`);
  for (const item of list.slice(0, 15)) console.log(`  [${item.tile}] ${item.id} — ${item.detail}`);
  if (list.length > 15) console.log(`  ... and ${list.length - 15} more`);
}
